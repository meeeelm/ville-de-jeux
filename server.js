const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three/build')));

const PORT = process.env.PORT || 3000;
const WORLD = { w: 1200, h: 800 };
const SPAWN = { x: 600, y: 400 };
const MAX_PLAYERS = 16;
const SLAP_RANGE = 60;      // portée de la gifle (unités de la carte)
const SLAP_COOLDOWN = 450;  // ms entre deux gifles
const COLORS = ['#e63946', '#2a9d8f', '#f4a261', '#457b9d', '#9b5de5', '#f15bb5', '#00bbf9',
  '#8ac926', '#ff7f11', '#06d6a0', '#ef476f', '#118ab2', '#ffd166', '#6a4c93', '#43aa8b', '#577590'];
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const rooms = new Map();

const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
const pub = (p) => ({ id: p.id, name: p.name, color: p.color, x: p.x, y: p.y, h: p.h, rot: p.rot, slaps: p.slaps, location: p.location });

function makeCode() {
  let code;
  do {
    code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
  } while (rooms.has(code));
  return code;
}

/* ------------------------------------------------------------------ */
/*  Mini-jeux (logique côté serveur)                                   */
/* ------------------------------------------------------------------ */

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const BEATS = { pierre: 'ciseaux', feuille: 'pierre', ciseaux: 'feuille' };

const GAMES = {
  // ---------- Morpion ----------
  ttt: {
    init: () => ({ board: Array(9).fill(null), X: null, O: null, turn: 'X', first: 'X', winner: null, line: null, wins: {} }),
    reset(g) {
      g.board = Array(9).fill(null);
      g.first = g.first === 'X' ? 'O' : 'X';
      g.turn = g.first;
      g.winner = null;
      g.line = null;
    },
    fill(g, present) {
      for (const p of present) {
        if (g.X === p.id || g.O === p.id) continue;
        if (!g.X) g.X = p.id;
        else if (!g.O) g.O = p.id;
      }
    },
    enter(g, p, ctx) { this.fill(g, ctx.present()); },
    leave(g, p, ctx) {
      if (g.X !== p.id && g.O !== p.id) return;
      if (g.X === p.id) g.X = null;
      if (g.O === p.id) g.O = null;
      this.reset(g);
      this.fill(g, ctx.present());
    },
    action(g, p, d) {
      const sign = g.X === p.id ? 'X' : g.O === p.id ? 'O' : null;
      if (!sign) return;
      if (d.type === 'reset') return this.reset(g);
      if (d.type !== 'play') return;
      const i = Number(d.cell);
      if (!g.X || !g.O || g.winner || g.turn !== sign || !Number.isInteger(i) || i < 0 || i > 8 || g.board[i]) return;
      g.board[i] = sign;
      const line = LINES.find((l) => l.every((k) => g.board[k] === sign));
      if (line) {
        g.winner = sign;
        g.line = line;
        g.wins[p.id] = (g.wins[p.id] || 0) + 1;
      } else if (g.board.every(Boolean)) {
        g.winner = 'draw';
      } else {
        g.turn = sign === 'X' ? 'O' : 'X';
      }
    },
    view(g, ctx) {
      const who = (id) => (id ? { ...ctx.player(id), wins: g.wins[id] || 0 } : null);
      return { board: g.board, X: who(g.X), O: who(g.O), turn: g.turn, winner: g.winner, line: g.line };
    },
  },

  // ---------- Réflexes ----------
  reflex: {
    init: () => ({ phase: 'idle', scores: {}, winner: null, time: null, falseStarts: [], timer: null, goAt: 0 }),
    enter() {},
    leave(g, p, ctx) {
      if (ctx.present().length === 0) {
        clearTimeout(g.timer);
        g.phase = 'idle';
      }
    },
    action(g, p, d, ctx) {
      if (d.type === 'start' && (g.phase === 'idle' || g.phase === 'done')) {
        g.phase = 'wait';
        g.winner = null;
        g.time = null;
        g.falseStarts = [];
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
          if (ctx.present().every((q) => g.falseStarts.includes(q.id))) {
            clearTimeout(g.timer);
            g.phase = 'done';
          }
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
  },

  // ---------- Pierre-Feuille-Ciseaux ----------
  rps: {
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
      // Le gagnant reste, le perdant retourne dans la file s'il y a du monde qui attend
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
        last: g.last && {
          a: ctx.player(g.last.a), b: ctx.player(g.last.b),
          ca: g.last.ca, cb: g.last.cb,
          winner: g.last.winner,
        },
      };
    },
  },

  // ---------- Snake (solo, classement partagé) ----------
  snake: {
    init: () => ({ scores: [] }),
    enter() {},
    leave() {},
    action(g, p, d) {
      if (d.type !== 'score') return;
      const score = Math.max(0, Math.min(9999, Math.floor(Number(d.score) || 0)));
      if (!score) return;
      g.scores.push({ name: p.name, color: p.color, score });
      g.scores.sort((a, b) => b.score - a.score);
      g.scores.length = Math.min(g.scores.length, 10);
    },
    view(g) { return { scores: g.scores }; },
  },
};

function newRoom(code) {
  const games = {};
  for (const id of Object.keys(GAMES)) games[id] = GAMES[id].init();
  return { code, players: new Map(), chat: [], games, deleteTimer: null };
}

function gameCtx(room, gameId) {
  return {
    present: () => [...room.players.values()].filter((p) => p.location === gameId),
    player: (id) => {
      const p = room.players.get(id);
      return p ? { id: p.id, name: p.name, color: p.color } : { id, name: '(parti)', color: '#888' };
    },
    emit: () => emitGame(room, gameId),
  };
}

function emitGame(room, gameId) {
  const ctx = gameCtx(room, gameId);
  const state = GAMES[gameId].view(room.games[gameId], ctx);
  state.present = ctx.present().map((p) => ({ id: p.id, name: p.name, color: p.color }));
  io.to(`${room.code}:${gameId}`).emit('game:state', { game: gameId, state });
}

function pushChat(room, msg) {
  room.chat.push(msg);
  if (room.chat.length > 50) room.chat.shift();
  io.to(room.code).emit('chat', msg);
}

/* ------------------------------------------------------------------ */
/*  Connexions                                                         */
/* ------------------------------------------------------------------ */

io.on('connection', (socket) => {
  let room = null;
  let me = null;

  function joinRoom(r, name, cb) {
    clearTimeout(r.deleteTimer);
    const used = new Set([...r.players.values()].map((p) => p.color));
    const color = COLORS.find((c) => !used.has(c)) || COLORS[Math.floor(Math.random() * COLORS.length)];
    me = {
      id: socket.id,
      name: clean(name, 16) || 'Joueur',
      color,
      x: SPAWN.x + Math.random() * 120 - 60,
      y: SPAWN.y + Math.random() * 30 - 15,
      h: 0,
      rot: Math.PI,
      slaps: 0,
      lastSlap: 0,
      location: 'city',
    };
    room = r;
    r.players.set(me.id, me);
    socket.join(r.code);
    socket.to(r.code).emit('player:joined', pub(me));
    cb({ ok: true, code: r.code, you: pub(me), players: [...r.players.values()].map(pub), chat: r.chat });
    pushChat(r, { sys: true, text: `${me.name} est arrivé·e en ville` });
  }

  socket.on('room:create', (d, cb) => {
    if (room || typeof cb !== 'function') return;
    const r = newRoom(makeCode());
    rooms.set(r.code, r);
    joinRoom(r, d?.name, cb);
  });

  socket.on('room:join', (d, cb) => {
    if (room || typeof cb !== 'function') return;
    const r = rooms.get(clean(d?.code, 8).toUpperCase());
    if (!r) return cb({ ok: false, error: 'Session introuvable. Vérifie le code.' });
    if (r.players.size >= MAX_PLAYERS) return cb({ ok: false, error: 'Cette session est pleine.' });
    joinRoom(r, d?.name, cb);
  });

  socket.on('move', (d) => {
    if (!me || me.location !== 'city') return;
    const x = Number(d?.x);
    const y = Number(d?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    me.x = Math.max(0, Math.min(WORLD.w, x));
    me.y = Math.max(0, Math.min(WORLD.h, y));
    const h = Number(d.h);
    const rot = Number(d.rot);
    me.h = Number.isFinite(h) ? Math.max(0, Math.min(40, h)) : 0;
    if (Number.isFinite(rot)) me.rot = rot;
    socket.volatile.to(room.code).emit('player:moved', { id: me.id, x: me.x, y: me.y, h: me.h, rot: me.rot });
  });

  // Gifle : le serveur choisit la cible la plus proche devant le joueur
  socket.on('slap', () => {
    if (!me || me.location !== 'city') return;
    const now = Date.now();
    if (now - me.lastSlap < SLAP_COOLDOWN) return;
    me.lastSlap = now;
    const fx = Math.sin(me.rot);
    const fy = Math.cos(me.rot);
    let target = null;
    let best = SLAP_RANGE;
    for (const p of room.players.values()) {
      if (p === me || p.location !== 'city') continue;
      const dx = p.x - me.x;
      const dy = p.y - me.y;
      const d = Math.hypot(dx, dy);
      if (d > best) continue;
      if (d > 1 && (dx * fx + dy * fy) / d < 0.25) continue; // doit être devant
      target = p;
      best = d;
    }
    const payload = { from: me.id };
    if (target) {
      let dx = target.x - me.x;
      let dy = target.y - me.y;
      const d = Math.hypot(dx, dy);
      if (d < 1) { dx = fx; dy = fy; } else { dx /= d; dy /= d; }
      me.slaps++;
      Object.assign(payload, { to: target.id, dx, dy, slaps: me.slaps });
    }
    io.to(room.code).emit('slap', payload);
  });

  socket.on('chat', (text) => {
    if (!me) return;
    const t = clean(text, 200);
    if (t) pushChat(room, { name: me.name, color: me.color, text: t });
  });

  socket.on('building:enter', (gameId) => {
    if (!me || me.location !== 'city' || !Object.hasOwn(GAMES, gameId)) return;
    me.location = gameId;
    socket.join(`${room.code}:${gameId}`);
    GAMES[gameId].enter(room.games[gameId], me, gameCtx(room, gameId));
    io.to(room.code).emit('player:location', { id: me.id, location: gameId });
    emitGame(room, gameId);
  });

  function leaveBuilding(pos) {
    if (!me || me.location === 'city') return;
    const gameId = me.location;
    me.location = 'city';
    if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)) { me.x = pos.x; me.y = pos.y; }
    socket.leave(`${room.code}:${gameId}`);
    GAMES[gameId].leave(room.games[gameId], me, gameCtx(room, gameId));
    io.to(room.code).emit('player:location', { id: me.id, location: 'city', x: me.x, y: me.y });
    emitGame(room, gameId);
  }

  socket.on('building:leave', (pos) => leaveBuilding(pos));

  socket.on('game:action', (d) => {
    if (!me || !d || me.location !== d.game) return;
    GAMES[d.game].action(room.games[d.game], me, d, gameCtx(room, d.game));
    emitGame(room, d.game);
  });

  socket.on('disconnect', () => {
    if (!me) return;
    leaveBuilding();
    room.players.delete(me.id);
    io.to(room.code).emit('player:left', me.id);
    pushChat(room, { sys: true, text: `${me.name} a quitté la ville` });
    if (room.players.size === 0) {
      const r = room;
      // On garde la session 2 minutes au cas où quelqu'un recharge la page
      r.deleteTimer = setTimeout(() => {
        if (r.players.size > 0) return;
        clearTimeout(r.games.reflex.timer);
        rooms.delete(r.code);
      }, 120_000);
    }
  });
});

server.listen(PORT, () => {
  console.log(`🏙️  Ville de Jeux lancée sur http://localhost:${PORT}`);
});
