// Logique des mini-jeux côté serveur.
// Chaque jeu : init() → état, enter/leave(g, joueur, ctx), action(g, joueur, data, ctx), view(g, ctx) → état public.
// ctx : { present() → joueurs dans le bâtiment, player(id) → {id,name,color}, emit() → renvoie l'état à tous }

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/* ------------------------------------------------------------------ */
/*  Classement simple (jeux solo)                                       */
/* ------------------------------------------------------------------ */
function leaderboard({ lowerIsBetter = false, max = 999999 } = {}) {
  return {
    init: () => ({ scores: [] }),
    enter() {},
    leave() {},
    action(g, p, d) {
      if (d.type !== 'score') return;
      const score = Math.floor(Number(d.score) || 0);
      if (score <= 0 || score > max) return;
      g.scores.push({ name: p.name, color: p.color, score });
      g.scores.sort((a, b) => (lowerIsBetter ? a.score - b.score : b.score - a.score));
      g.scores.length = Math.min(g.scores.length, 10);
    },
    view: (g) => ({ scores: g.scores }),
  };
}

/* ------------------------------------------------------------------ */
/*  Jeux à 2 places (Morpion, Puissance 4)                              */
/* ------------------------------------------------------------------ */
function twoSeats({ cells, play }) {
  return {
    init: () => ({ board: Array(cells).fill(null), A: null, B: null, turn: 'A', first: 'A', winner: null, line: null, wins: {} }),
    reset(g) {
      g.board = Array(cells).fill(null);
      g.first = g.first === 'A' ? 'B' : 'A';
      g.turn = g.first;
      g.winner = null;
      g.line = null;
    },
    fill(g, present) {
      for (const p of present) {
        if (g.A === p.id || g.B === p.id) continue;
        if (!g.A) g.A = p.id;
        else if (!g.B) g.B = p.id;
      }
    },
    enter(g, p, ctx) { this.fill(g, ctx.present()); },
    leave(g, p, ctx) {
      if (g.A !== p.id && g.B !== p.id) return;
      if (g.A === p.id) g.A = null;
      if (g.B === p.id) g.B = null;
      this.reset(g);
      this.fill(g, ctx.present());
    },
    action(g, p, d) {
      const seat = g.A === p.id ? 'A' : g.B === p.id ? 'B' : null;
      if (!seat) return;
      if (d.type === 'reset') return this.reset(g);
      if (d.type !== 'play' || !g.A || !g.B || g.winner || g.turn !== seat) return;
      const res = play(g.board, seat, Number(d.cell));
      if (!res) return;
      if (res.line) {
        g.winner = seat;
        g.line = res.line;
        g.wins[p.id] = (g.wins[p.id] || 0) + 1;
      } else if (g.board.every(Boolean)) g.winner = 'draw';
      else g.turn = seat === 'A' ? 'B' : 'A';
      g.last = res.index;
    },
    view(g, ctx) {
      const who = (id) => (id ? { ...ctx.player(id), wins: g.wins[id] || 0 } : null);
      return { board: g.board, A: who(g.A), B: who(g.B), turn: g.turn, winner: g.winner, line: g.line, last: g.last };
    },
  };
}

const TTT_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const ttt = twoSeats({
  cells: 9,
  play(board, seat, i) {
    if (!Number.isInteger(i) || i < 0 || i > 8 || board[i]) return null;
    board[i] = seat;
    return { index: i, line: TTT_LINES.find((l) => l.every((k) => board[k] === seat)) };
  },
});

const C4_ROWS = 6;
const C4_COLS = 7;
const connect4 = twoSeats({
  cells: C4_ROWS * C4_COLS,
  play(board, seat, col) {
    if (!Number.isInteger(col) || col < 0 || col >= C4_COLS) return null;
    let row = -1;
    for (let r = C4_ROWS - 1; r >= 0; r--) if (!board[r * C4_COLS + col]) { row = r; break; }
    if (row < 0) return null;
    const index = row * C4_COLS + col;
    board[index] = seat;
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const line = [index];
      for (const s of [1, -1]) {
        let r = row + dr * s;
        let c = col + dc * s;
        while (r >= 0 && r < C4_ROWS && c >= 0 && c < C4_COLS && board[r * C4_COLS + c] === seat) {
          line.push(r * C4_COLS + c);
          r += dr * s;
          c += dc * s;
        }
      }
      if (line.length >= 4) return { index, line };
    }
    return { index };
  },
});

/* ------------------------------------------------------------------ */
/*  Réflexes                                                            */
/* ------------------------------------------------------------------ */
const reflex = {
  init: () => ({ phase: 'idle', scores: {}, winner: null, time: null, falseStarts: [], timer: null, goAt: 0 }),
  enter() {},
  leave(g, p, ctx) {
    if (ctx.present().length === 0) { clearTimeout(g.timer); g.phase = 'idle'; }
  },
  action(g, p, d, ctx) {
    if (d.type === 'start' && (g.phase === 'idle' || g.phase === 'done')) {
      Object.assign(g, { phase: 'wait', winner: null, time: null, falseStarts: [] });
      clearTimeout(g.timer);
      g.timer = setTimeout(() => {
        if (g.phase !== 'wait') return;
        g.phase = 'go';
        g.goAt = Date.now();
        ctx.emit();
      }, 1500 + Math.random() * 3500);
    } else if (d.type === 'click') {
      if (g.phase === 'wait') {
        if (!g.falseStarts.includes(p.id)) g.falseStarts.push(p.id);
        if (ctx.present().every((q) => g.falseStarts.includes(q.id))) { clearTimeout(g.timer); g.phase = 'done'; }
      } else if (g.phase === 'go' && !g.falseStarts.includes(p.id)) {
        g.phase = 'done';
        g.winner = p.id;
        g.time = Date.now() - g.goAt;
        g.scores[p.id] = (g.scores[p.id] || 0) + 1;
      }
    }
  },
  view(g, ctx) {
    return {
      phase: g.phase,
      winner: g.winner ? ctx.player(g.winner) : null,
      time: g.time,
      falseStarts: g.falseStarts.map((id) => ctx.player(id)),
      scores: ctx.present().map((p) => ({ ...ctx.player(p.id), score: g.scores[p.id] || 0 })).sort((a, b) => b.score - a.score),
    };
  },
};

/* ------------------------------------------------------------------ */
/*  Pierre-Feuille-Ciseaux                                              */
/* ------------------------------------------------------------------ */
const BEATS = { pierre: 'ciseaux', feuille: 'pierre', ciseaux: 'feuille' };
const rps = {
  init: () => ({ queue: [], picks: {}, scores: {}, last: null }),
  enter(g, p) { if (!g.queue.includes(p.id)) g.queue.push(p.id); },
  leave(g, p) {
    const i = g.queue.indexOf(p.id);
    if (i < 0) return;
    g.queue.splice(i, 1);
    if (i < 2) { g.picks = {}; g.last = null; }
  },
  action(g, p, d) {
    if (d.type !== 'pick' || !Object.hasOwn(BEATS, d.choice)) return;
    const duo = g.queue.slice(0, 2);
    if (duo.length < 2 || !duo.includes(p.id) || g.picks[p.id]) return;
    g.picks[p.id] = d.choice;
    if (!duo.every((id) => g.picks[id])) return;
    const [a, b] = duo;
    const ca = g.picks[a];
    const cb = g.picks[b];
    let winner = null;
    if (ca !== cb) winner = BEATS[ca] === cb ? a : b;
    if (winner) g.scores[winner] = (g.scores[winner] || 0) + 1;
    g.last = { a, b, ca, cb, winner };
    g.picks = {};
    if (winner && g.queue.length > 2) {
      const loser = winner === a ? b : a;
      g.queue.splice(g.queue.indexOf(loser), 1);
      g.queue.push(loser);
    }
  },
  view(g, ctx) {
    const pl = (id) => ({ ...ctx.player(id), score: g.scores[id] || 0, picked: !!g.picks[id] });
    return {
      duo: g.queue.slice(0, 2).map(pl),
      waiting: g.queue.slice(2).map(pl),
      last: g.last && { a: ctx.player(g.last.a), b: ctx.player(g.last.b), ca: g.last.ca, cb: g.last.cb, winner: g.last.winner },
    };
  },
};

/* ------------------------------------------------------------------ */
/*  Jeux en manches (Quiz, Juste Prix)                                  */
/* ------------------------------------------------------------------ */
function rounds({ total, roundTime, revealTime, makeRounds, validate, score, publicRound, revealRound }) {
  return {
    init: () => ({ phase: 'idle', list: [], index: 0, answers: {}, deadline: 0, scores: {}, gains: {}, timer: null }),
    enter() {},
    leave(g, p, ctx) {
      if (ctx.present().length === 0) { clearTimeout(g.timer); g.phase = 'idle'; }
    },
    next(g, ctx) {
      if (g.index >= g.list.length) { g.phase = 'end'; return; }
      g.phase = 'play';
      g.answers = {};
      g.gains = {};
      g.deadline = Date.now() + roundTime;
      clearTimeout(g.timer);
      g.timer = setTimeout(() => { this.reveal(g, ctx); ctx.emit(); }, roundTime);
    },
    reveal(g, ctx) {
      if (g.phase !== 'play') return;
      g.phase = 'reveal';
      g.gains = score(g.list[g.index], g.answers, roundTime);
      for (const [id, pts] of Object.entries(g.gains)) g.scores[id] = (g.scores[id] || 0) + pts;
      clearTimeout(g.timer);
      g.timer = setTimeout(() => { g.index++; this.next(g, ctx); ctx.emit(); }, revealTime);
    },
    action(g, p, d, ctx) {
      if (d.type === 'start' && (g.phase === 'idle' || g.phase === 'end')) {
        g.list = makeRounds(total, d);
        g.index = 0;
        g.scores = {};
        this.next(g, ctx);
      } else if (d.type === 'answer' && g.phase === 'play' && !g.answers[p.id]) {
        const v = validate(d.value, g.list[g.index], ctx, p);
        if (v === null) return;
        g.answers[p.id] = { v, left: g.deadline - Date.now() };
        if (ctx.present().every((q) => g.answers[q.id])) this.reveal(g, ctx);
      }
    },
    view(g, ctx) {
      const r = g.list[g.index];
      const ids = new Set([...ctx.present().map((p) => p.id), ...Object.keys(g.scores)]);
      return {
        phase: g.phase,
        index: g.index + 1,
        total: g.list.length || total,
        round: r && g.phase !== 'end' ? publicRound(r) : null,
        reveal: g.phase === 'reveal' ? revealRound(r) : null,
        remaining: g.phase === 'play' ? Math.max(0, g.deadline - Date.now()) : 0,
        answered: Object.keys(g.answers),
        answers: g.phase === 'reveal' ? Object.entries(g.answers).map(([id, a]) => ({ ...ctx.player(id), v: a.v, gain: g.gains[id] || 0 })) : [],
        scores: [...ids].map((id) => ({ ...ctx.player(id), score: g.scores[id] || 0 })).sort((a, b) => b.score - a.score),
      };
    },
  };
}

const QUESTIONS = [
  ["Quelle est la capitale de l'Italie ?", ['Rome', 'Milan', 'Naples', 'Turin']],
  ['Combien de pattes a une araignée ?', ['8', '6', '10', '12']],
  ['Quelle planète est la plus proche du Soleil ?', ['Mercure', 'Vénus', 'Mars', 'La Terre']],
  ['Quel est le plus grand océan du monde ?', ['Pacifique', 'Atlantique', 'Indien', 'Arctique']],
  ["En quelle année l'homme a-t-il marché sur la Lune pour la première fois ?", ['1969', '1959', '1979', '1989']],
  ['Quelle langue parle-t-on au Brésil ?', ['Le portugais', "L'espagnol", "L'anglais", 'Le français']],
  ["Combien de joueurs une équipe de foot a-t-elle sur le terrain ?", ['11', '10', '9', '12']],
  ['Quel est l’animal terrestre le plus rapide ?', ['Le guépard', 'Le lion', 'Le cheval', "L'antilope"]],
  ['Quelle est la capitale du Maroc ?', ['Rabat', 'Casablanca', 'Marrakech', 'Fès']],
  ["Quel gaz les plantes absorbent-elles pour vivre ?", ['Le dioxyde de carbone', "L'oxygène", "L'azote", "L'hélium"]],
  ["Combien de piliers compte l'islam ?", ['5', '4', '6', '7']],
  ['Quel est le plus long fleuve de France ?', ['La Loire', 'La Seine', 'Le Rhône', 'La Garonne']],
  ['Combien de côtés a un hexagone ?', ['6', '5', '7', '8']],
  ["Quelle est la formule chimique de l'eau ?", ['H2O', 'CO2', 'O2', 'NaCl']],
  ["Quelle est la capitale de l'Algérie ?", ['Alger', 'Oran', 'Constantine', 'Annaba']],
  ['De quel pays vient la pizza ?', ["L'Italie", "L'Espagne", 'La Grèce', 'La France']],
  ['Combien de jours compte une année bissextile ?', ['366', '365', '364', '367']],
  ['Quelle est la plus haute montagne du monde ?', ["L'Everest", 'Le K2', 'Le mont Blanc', 'Le Kilimandjaro']],
  ['Quelle est la monnaie du Japon ?', ['Le yen', 'Le yuan', 'Le won', 'La roupie']],
  ['Combien d’os compte le corps d’un adulte ?', ['206', '106', '306', '406']],
  ['Quelle est la capitale de la Tunisie ?', ['Tunis', 'Sfax', 'Sousse', 'Bizerte']],
  ["Quel animal est l'emblème de l'Australie ?", ['Le kangourou', 'Le panda', 'Le lion', 'Le zèbre']],
  ['Qui a écrit « Les Misérables » ?', ['Victor Hugo', 'Émile Zola', 'Molière', 'Balzac']],
  ['Combien de couleurs compte un arc-en-ciel ?', ['7', '5', '6', '8']],
  ['Quel pays a gagné la Coupe du monde de football 2018 ?', ['La France', 'La Croatie', 'Le Brésil', "L'Allemagne"]],
  ['Quel organe pompe le sang dans le corps ?', ['Le cœur', 'Les poumons', 'Le foie', 'Les reins']],
  ["Quelle est la capitale de l'Espagne ?", ['Madrid', 'Barcelone', 'Séville', 'Valence']],
  ['Quel est le plus grand désert chaud du monde ?', ['Le Sahara', 'Le Gobi', 'Le Kalahari', "L'Atacama"]],
  ['De quelle couleur est une émeraude ?', ['Verte', 'Rouge', 'Bleue', 'Jaune']],
  ['Combien de secondes dans une minute ?', ['60', '30', '100', '90']],
  ['Quel est le plus grand pays du monde par la superficie ?', ['La Russie', 'Le Canada', 'La Chine', 'Les États-Unis']],
  ['Quel est le mois du jeûne ?', ['Ramadan', 'Chaabane', 'Rajab', 'Muharram']],
  ["Dans quelle ville se trouve la tour Eiffel ?", ['Paris', 'Lyon', 'Marseille', 'Bruxelles']],
  ['Quel est le plus petit nombre premier ?', ['2', '1', '3', '0']],
];

function mathQuestion() {
  const op = pick(['+', '−', '×']);
  let a;
  let b;
  let res;
  if (op === '×') { a = 2 + Math.floor(Math.random() * 11); b = 2 + Math.floor(Math.random() * 11); res = a * b; }
  else if (op === '+') { a = 10 + Math.floor(Math.random() * 90); b = 10 + Math.floor(Math.random() * 90); res = a + b; }
  else { a = 30 + Math.floor(Math.random() * 70); b = 5 + Math.floor(Math.random() * (a - 5)); res = a - b; }
  const wrong = new Set();
  while (wrong.size < 3) {
    const w = res + pick([-10, -2, -1, 1, 2, 10, op === '×' ? a : 3, op === '×' ? -b : -3]);
    if (w !== res && w >= 0) wrong.add(w);
  }
  return [`Combien font ${a} ${op} ${b} ?`, [String(res), ...[...wrong].map(String)]];
}

const quiz = rounds({
  total: 10,
  roundTime: 15000,
  revealTime: 4000,
  makeRounds(n) {
    const culture = shuffle(QUESTIONS).slice(0, n - 4);
    const all = shuffle([...culture, mathQuestion(), mathQuestion(), mathQuestion(), mathQuestion()]);
    return all.map(([q, choices]) => {
      const order = shuffle(choices.map((c, i) => ({ c, ok: i === 0 })));
      return { q, choices: order.map((o) => o.c), answer: order.findIndex((o) => o.ok) };
    });
  },
  validate: (v, r) => (Number.isInteger(v) && v >= 0 && v < r.choices.length ? v : null),
  score(r, answers, time) {
    const gains = {};
    for (const [id, a] of Object.entries(answers)) gains[id] = a.v === r.answer ? 100 + Math.round((a.left / time) * 100) : 0;
    return gains;
  },
  publicRound: (r) => ({ q: r.q, choices: r.choices }),
  revealRound: (r) => ({ answer: r.answer }),
});

const PRICES = [
  ["Pack de 6 bouteilles d'eau (1,5 L)", '💧', 3.2], ['Une baguette de pain', '🥖', 1.1], ['1 kg de tomates', '🍅', 2.9],
  ['1 litre de lait', '🥛', 1.15], ['Paquet de pâtes (500 g)', '🍝', 1.2], ['Pot de pâte à tartiner (750 g)', '🍫', 5.5],
  ['Boîte de 12 œufs', '🥚', 3.9], ['1 kg de bananes', '🍌', 2.0], ["Bouteille d'huile d'olive (1 L)", '🫒', 9.5],
  ['Paquet de café moulu (250 g)', '☕', 3.5], ['1 kg de riz', '🍚', 2.2], ['Canette de soda (33 cl)', '🥤', 0.9],
  ['Pack de 6 canettes de soda', '🥤', 4.6], ['1 kg de pommes de terre', '🥔', 1.6], ['Boîte de thé vert à la menthe', '🍵', 2.8],
  ['1 kg de dattes', '🌴', 8.0], ['Pot de miel (500 g)', '🍯', 7.5], ['Sachet de fromage râpé (200 g)', '🧀', 2.4],
  ['1 kg de pommes', '🍎', 2.6], ['Bouteille de jus d’orange (1 L)', '🧃', 2.3], ['Paquet de 4 yaourts', '🥄', 1.9],
];

const justeprix = rounds({
  total: 5,
  roundTime: 20000,
  revealTime: 5000,
  makeRounds: (n) => shuffle(PRICES).slice(0, n).map(([name, icon, price]) => ({ name, icon, price })),
  validate(v) {
    const n = Math.round(Number(v) * 100) / 100;
    return Number.isFinite(n) && n >= 0 && n <= 1000 ? n : null;
  },
  score(r, answers) {
    const ranked = Object.entries(answers).sort((a, b) => Math.abs(a[1].v - r.price) - Math.abs(b[1].v - r.price));
    const gains = {};
    ranked.forEach(([id, a], i) => {
      gains[id] = Math.abs(a.v - r.price) < 0.005 ? 200 : [100, 50, 25][i] || 0;
    });
    return gains;
  },
  publicRound: (r) => ({ name: r.name, icon: r.icon }),
  revealRound: (r) => ({ price: r.price }),
});

/* ------------------------------------------------------------------ */
/*  Course de chariots (clics rapides)                                  */
/* ------------------------------------------------------------------ */
const RACE_GOAL = 50;
const cartrace = {
  init: () => ({ phase: 'idle', progress: {}, lastClick: {}, winner: null, wins: {}, timer: null, startAt: 0 }),
  enter() {},
  leave(g, p, ctx) {
    delete g.progress[p.id];
    if (ctx.present().length === 0) { clearTimeout(g.timer); g.phase = 'idle'; }
  },
  action(g, p, d, ctx) {
    if (d.type === 'start' && (g.phase === 'idle' || g.phase === 'done')) {
      g.phase = 'countdown';
      g.progress = {};
      g.winner = null;
      g.startAt = Date.now() + 3000;
      clearTimeout(g.timer);
      g.timer = setTimeout(() => { g.phase = 'race'; ctx.emit(); }, 3000);
    } else if (d.type === 'click' && g.phase === 'race') {
      const now = Date.now();
      if (now - (g.lastClick[p.id] || 0) < 55) return; // max ~18 clics/s
      g.lastClick[p.id] = now;
      g.progress[p.id] = (g.progress[p.id] || 0) + 1;
      if (g.progress[p.id] >= RACE_GOAL) {
        g.phase = 'done';
        g.winner = p.id;
        g.wins[p.id] = (g.wins[p.id] || 0) + 1;
      }
    }
  },
  view(g, ctx) {
    return {
      phase: g.phase,
      goal: RACE_GOAL,
      countdown: g.phase === 'countdown' ? Math.max(0, g.startAt - Date.now()) : 0,
      winner: g.winner ? ctx.player(g.winner) : null,
      racers: ctx.present().map((p) => ({ ...ctx.player(p.id), progress: g.progress[p.id] || 0, wins: g.wins[p.id] || 0 })),
    };
  },
};

/* ------------------------------------------------------------------ */
/*  Le Pendu (coopératif)                                               */
/* ------------------------------------------------------------------ */
const WORDS = ['PIZZA', 'BURGER', 'TACOS', 'CAFTAN', 'ECOLE', 'CHOCOLAT', 'BOULANGERIE', 'ORDINATEUR', 'TELEPHONE', 'FOOTBALL',
  'VACANCES', 'PAPILLON', 'GIRAFE', 'ELEPHANT', 'CROISSANT', 'SANDWICH', 'FROMAGE', 'TOMATE', 'CASQUETTE', 'BICYCLETTE',
  'MONTAGNE', 'PARAPLUIE', 'CHAMPION', 'TENDERS', 'MERGUEZ', 'COUSCOUS', 'TAJINE', 'CITRON', 'ARDOISE', 'TROTTINETTE',
  'AVENTURE', 'DINOSAURE', 'LANTERNE', 'PLANETE', 'TOBOGGAN', 'BALEINE', 'CAMION', 'SMARTPHONE', 'BASKETS', 'ANANAS'];
const MAX_ERRORS = 7;
const pendu = {
  init() { const g = { contrib: {} }; this.newWord(g); return g; },
  newWord(g) { Object.assign(g, { word: pick(WORDS), letters: [], wrong: [], status: 'play', lastBy: null }); },
  enter() {},
  leave() {},
  action(g, p, d) {
    if (d.type === 'new') { if (g.status !== 'play') this.newWord(g); return; }
    if (d.type !== 'guess' || g.status !== 'play') return;
    const l = String(d.letter || '').toUpperCase();
    if (!/^[A-Z]$/.test(l) || g.letters.includes(l) || g.wrong.includes(l)) return;
    g.lastBy = { name: p.name, letter: l };
    if (g.word.includes(l)) {
      g.letters.push(l);
      g.contrib[p.id] = (g.contrib[p.id] || 0) + 1;
      if ([...g.word].every((c) => g.letters.includes(c))) g.status = 'won';
    } else {
      g.wrong.push(l);
      if (g.wrong.length >= MAX_ERRORS) g.status = 'lost';
    }
  },
  view(g, ctx) {
    return {
      mask: [...g.word].map((c) => (g.letters.includes(c) || g.status !== 'play' ? c : null)),
      letters: g.letters,
      wrong: g.wrong,
      max: MAX_ERRORS,
      status: g.status,
      lastBy: g.lastBy,
      contrib: ctx.present().map((p) => ({ ...ctx.player(p.id), score: g.contrib[p.id] || 0 })).sort((a, b) => b.score - a.score),
    };
  },
};

/* ------------------------------------------------------------------ */
/*  Askus : « Qui est le plus… ? » (vote entre joueurs)                 */
/* ------------------------------------------------------------------ */
const ASKUS = {
  general: ['Qui est le plus gentil ?', 'Qui survivrait le plus longtemps sur une île déserte ?', 'Qui est le plus drôle ?',
    'Qui est toujours en retard ?', 'Qui deviendra le plus riche ?', 'Qui mange le plus ?', 'Qui est le plus intelligent ?',
    'Qui dort le plus ?', 'Qui est le plus sportif ?', 'Qui serait le meilleur prof ?', 'Qui est le plus généreux ?',
    'Qui garde le mieux un secret ?', 'Qui est le plus bavard ?', 'Qui cuisine le mieux ?', 'Qui serait le meilleur président ?',
    'Qui a le meilleur style ?', 'Qui est le plus calme ?', 'Qui rigole le plus fort ?'],
  drole: ['Qui se perdrait dans son propre quartier ?', 'Qui parle tout seul ?', 'Qui rate toujours ses photos ?',
    'Qui pleurerait devant un dessin animé ?', 'Qui a peur des araignées ?', 'Qui envoie les pires blagues ?',
    'Qui oublie toujours son téléphone ?', 'Qui finirait dans une vidéo virale ?', 'Qui mange au McDo tous les jours ?',
    'Qui tomberait dans une piscine tout habillé ?', 'Qui serait le pire chauffeur ?', 'Qui s\'endort devant un film ?',
    'Qui met trois heures à se préparer ?', 'Qui perd toujours ses clés ?', 'Qui rigole à ses propres blagues ?'],
  qualites: ['Qui est le plus patient ?', 'Qui aide le plus les autres ?', 'Qui est le plus respectueux envers ses parents ?',
    'Qui donne les meilleurs conseils ?', 'Qui est le plus courageux ?', 'Qui est le plus honnête ?', 'Qui partage le plus ?',
    'Qui pardonne le plus facilement ?', 'Qui est le plus organisé ?', 'Qui est l’ami le plus fidèle ?',
    'Qui remonte le moral de tout le monde ?', 'Qui se lève le plus tôt pour la prière du Fajr ?', 'Qui lit le plus ?',
    'Qui est le plus motivé ?', 'Qui tient toujours ses promesses ?', 'Qui est le plus serviable avec les voisins ?'],
  futur: ['Qui sera célèbre ?', 'Qui se mariera en premier ?', 'Qui aura le plus d’enfants ?', 'Qui habitera à l’étranger ?',
    'Qui deviendra millionnaire ?', 'Qui ouvrira son propre restaurant ?', 'Qui sera encore chez ses parents à 30 ans ?',
    'Qui fera le Hajj en premier ?', 'Qui sera influenceur ?', 'Qui fera le tour du monde ?', 'Qui deviendra patron ?',
    'Qui apprendra le plus de sourates par cœur ?', 'Qui deviendra médecin ?', 'Qui créera la meilleure entreprise ?'],
};
ASKUS.mix = Object.values(ASKUS).flat();

const askus = rounds({
  total: 10,
  roundTime: 20000,
  revealTime: 6000,
  makeRounds: (n, d) => shuffle(ASKUS[d?.category] || ASKUS.general).slice(0, n).map((q) => ({ q, cat: ASKUS[d?.category] ? d.category : 'general' })),
  // On vote pour un autre joueur présent dans le bâtiment
  validate: (v, r, ctx, p) => (v !== p.id && ctx.present().some((q) => q.id === v) ? v : null),
  score(r, answers) {
    const gains = {};
    for (const a of Object.values(answers)) gains[a.v] = (gains[a.v] || 0) + 1;
    r.tally = Object.entries(gains).map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n);
    return gains;
  },
  publicRound: (r) => ({ q: r.q, cat: r.cat }),
  revealRound: (r) => ({ tally: r.tally }),
});

/* ------------------------------------------------------------------ */
//  Bâtiment → jeu
/* ------------------------------------------------------------------ */
module.exports = {
  ttt,
  reflex,
  rps,
  snake: leaderboard({ max: 400 }),
  ecole: quiz,
  bcaftan: leaderboard({ lowerIsBetter: true, max: 500 }), // Memory : nombre de coups
  fabbrica: leaderboard({ max: 5000 }),
  mysmash: leaderboard({ max: 500 }),
  halles: justeprix,
  hds: cartrace,
  chickenstreet: connect4,
  tastycrousty: leaderboard({ max: 1000 }),
  ardoise: pendu,
  ilgusto: leaderboard({ max: 200 }),
  snackmounir: leaderboard({ max: 1000000 }),
  askus,
};
