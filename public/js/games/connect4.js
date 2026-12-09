// Chicken Street : Puissance 4 en 3D (1 contre 1)
import { esc, chip } from '../util.js';
import { stage, box, cyl, THREE } from './kit3d.js';

const ROWS = 6;
const COLS = 7;
const S = 1; // écart entre deux cases

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box">
        <div class="versus" id="c4-vs"></div>
        <div class="status" id="c4-status"></div>
        <div id="c4-3d"></div>
        <button class="btn primary" id="c4-reset">Rejouer</button>
      </div>`;
    root.querySelector('#c4-reset').onclick = () => api.action('reset');
    const COLOR = { A: '#e63946', B: '#ffd60a' };
    const g = stage(root.querySelector('#c4-3d'), { w: 440, h: 400, bg: '#1b263b', cam: [2.5, 3.2, 9.5], look: [0, 2.8, 0] });
    const X = (c) => (c - (COLS - 1) / 2) * S;
    const Y = (r) => (ROWS - 1 - r) * S + 0.6;
    // grille bleue : plaque du fond + cadre, anneaux autour de chaque trou
    const H2 = (Y(0) + Y(ROWS - 1)) / 2;
    const back = box(COLS * S + 0.4, ROWS * S + 0.4, 0.12, '#1d4ed8', { roughness: 0.35 });
    back.position.set(0, H2, -0.32);
    g.scene.add(back);
    for (const sx of [-1, 1]) { const b = box(0.25, ROWS * S + 0.6, 0.8, '#1e40af'); b.position.set(sx * (COLS * S / 2 + 0.3), H2, 0); g.scene.add(b); }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 8, 24), new THREE.MeshStandardMaterial({ color: '#93c5fd' }));
      ring.position.set(X(c), Y(r), 0.4);
      g.scene.add(ring);
    }
    const foot = box(COLS * S + 1.5, 0.3, 2, '#0b1d51');
    foot.position.y = -0.15;
    g.scene.add(foot);
    // colonnes cliquables + flèche de survol
    const cols = Array.from({ length: COLS }, (_, c) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(S, ROWS * S + 2, 1.2), new THREE.MeshBasicMaterial({ visible: false }));
      m.position.set(X(c), Y(0) - ROWS * S / 2 + 1, 0);
      m.userData.pick = c;
      g.scene.add(m);
      return m;
    });
    const tokens = new Map();
    let canPlay = false;
    let line = [];
    g.onPick(() => cols, (o) => { if (o && canPlay) api.action('play', { cell: o.userData.pick }); });
    g.onFrame((dt, t) => {
      for (const [i, tk] of tokens) {
        const target = Y(Math.floor(i / COLS));
        tk.vy -= 25 * dt;
        tk.m.position.y = Math.max(target, tk.m.position.y + tk.vy * dt);
        if (tk.m.position.y === target) tk.vy = Math.abs(tk.vy) > 3 ? -tk.vy * 0.3 : 0;
        tk.m.rotation.y = line.includes(i) ? t * 4 : 0;
      }
    });

    return {
      onKey(e) {
        const n = Number(e.key);
        if (n >= 1 && n <= COLS) api.action('play', { cell: n - 1 });
      },
      onState(s) {
        const mine = s.A?.id === api.me.id ? 'A' : s.B?.id === api.me.id ? 'B' : null;
        const side = (seat, p) => `<div class="side ${!s.winner && s.turn === seat && s.A && s.B ? 'turn' : ''}">
          <span class="token" style="background:${COLOR[seat]}"></span>
          ${p ? `${chip(p)} <span class="muted">(${p.wins})</span>` : '<span class="muted">en attente…</span>'}</div>`;
        root.querySelector('#c4-vs').innerHTML = `${side('A', s.A)}<span>VS</span>${side('B', s.B)}`;
        let status;
        if (!s.A || !s.B) status = "En attente d'un 2ᵉ joueur… invite un ami à entrer !";
        else if (s.winner === 'draw') status = 'Match nul 🤝';
        else if (s.winner) status = s.winner === mine ? 'Tu as gagné ! 🎉' : `${esc(s[s.winner].name)} gagne !`;
        else if (!mine) status = `Tu regardes la partie 👀 — au tour de ${esc(s[s.turn].name)}`;
        else status = s.turn === mine ? 'À toi de jouer ! Choisis une colonne.' : "Tour de l'adversaire…";
        root.querySelector('#c4-status').innerHTML = status;
        canPlay = !!(mine && !s.winner && s.turn === mine && s.A && s.B);
        line = s.line || [];
        s.board.forEach((v, i) => {
          const tk = tokens.get(i);
          if (tk && tk.v === v) return;
          if (tk) { g.scene.remove(tk.m); tokens.delete(i); }
          if (!v) return;
          const m = cyl(0.42, 0.42, 0.3, COLOR[v], 32, { roughness: 0.3, emissive: COLOR[v], emissiveIntensity: 0.25 });
          m.rotation.x = Math.PI / 2;
          const fresh = i === s.last;
          m.position.set(X(i % COLS), fresh ? Y(0) + 1.5 : Y(Math.floor(i / COLS)), 0);
          g.scene.add(m);
          tokens.set(i, { m, v, vy: 0 });
        });
        root.querySelector('#c4-reset').classList.toggle('hidden', !mine || !s.winner);
      },
      destroy() { g.destroy(); },
    };
  },
};
