import { esc, chip } from '../util.js';
import { stage, box, THREE } from './kit3d.js';

function piece(sign) {
  if (sign === 'O') {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.17, 16, 40), new THREE.MeshStandardMaterial({ color: '#4dd4ff', roughness: 0.3 }));
    m.rotation.x = Math.PI / 2;
    m.castShadow = true;
    return m;
  }
  const g = new THREE.Group();
  for (const r of [1, -1]) {
    const b = box(1.5, 0.3, 0.32, '#ff6b6b', { roughness: 0.3 });
    b.rotation.y = r * Math.PI / 4;
    g.add(b);
  }
  return g;
}

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box">
        <div class="versus" id="ttt-vs"></div>
        <div class="status" id="ttt-status"></div>
        <div id="ttt-3d"></div>
        <button class="btn primary" id="ttt-reset">Rejouer</button>
      </div>`;
    const resetBtn = root.querySelector('#ttt-reset');
    resetBtn.onclick = () => api.action('reset');
    const g = stage(root.querySelector('#ttt-3d'), { w: 400, h: 380, bg: '#16213e', cam: [0, 8, 5.5], look: [0, 0, 0.2] });
    const base = box(7, 0.4, 7, '#0f3460');
    base.position.y = -0.4;
    g.scene.add(base);
    const cells = Array.from({ length: 9 }, (_, i) => {
      const tile = box(2, 0.2, 2, '#1f4b8e');
      tile.position.set(((i % 3) - 1) * 2.2, -0.1, (Math.floor(i / 3) - 1) * 2.2);
      tile.userData.pick = i;
      g.scene.add(tile);
      return { tile, sign: null, obj: null, drop: 0 };
    });
    let canClick = () => false;
    g.onPick(() => cells.map((c) => c.tile), (o) => { if (o && canClick(o.userData.pick)) api.action('play', { cell: o.userData.pick }); });
    let line = [];
    g.onFrame((dt, t) => cells.forEach((c, i) => {
      if (!c.obj) return;
      c.drop += (0 - c.drop) * Math.min(1, dt * 10);
      const win = line.includes(i);
      c.obj.position.y = 0.3 + c.drop + (win ? 0.4 + Math.sin(t * 6) * 0.15 : 0);
      if (win) c.obj.rotation.y += dt * 3;
    }));

    return {
      onState(s) {
        // le serveur appelle les places A et B ; on les affiche X et O
        const SIGN = { A: 'X', B: 'O' };
        s = { ...s, X: s.A, O: s.B, turn: SIGN[s.turn], winner: SIGN[s.winner] || s.winner, board: s.board.map((c) => SIGN[c] || null) };
        const mySign = s.X?.id === api.me.id ? 'X' : s.O?.id === api.me.id ? 'O' : null;
        const side = (sign, p) => `<div class="side ${!s.winner && s.turn === sign && s.X && s.O ? 'turn' : ''}">
            <b style="color:${sign === 'X' ? '#ff6b6b' : '#4dd4ff'}">${sign}</b>
            ${p ? `${chip(p)} <span class="muted">(${p.wins})</span>` : '<span class="muted">en attente…</span>'}</div>`;
        root.querySelector('#ttt-vs').innerHTML = `${side('X', s.X)}<span>VS</span>${side('O', s.O)}`;

        let status;
        if (!s.X || !s.O) status = "En attente d'un 2ᵉ joueur… invite un ami à entrer !";
        else if (s.winner === 'draw') status = 'Match nul 🤝';
        else if (s.winner) status = s.winner === mySign ? 'Tu as gagné ! 🎉' : `${esc((s.winner === 'X' ? s.X : s.O).name)} gagne !`;
        else if (!mySign) status = `Tu regardes la partie 👀 — au tour de ${esc((s.turn === 'X' ? s.X : s.O).name)}`;
        else status = s.turn === mySign ? 'À toi de jouer !' : "Tour de l'adversaire…";
        root.querySelector('#ttt-status').innerHTML = status;

        line = s.line || [];
        cells.forEach((c, i) => {
          const v = s.board[i];
          if (v !== c.sign) {
            if (c.obj) g.scene.remove(c.obj);
            c.obj = v ? piece(v) : null;
            c.sign = v;
            if (c.obj) { c.obj.position.copy(c.tile.position); c.drop = 3; g.scene.add(c.obj); }
          }
          if (c.obj && !line.includes(i)) c.obj.rotation.y = 0;
          c.tile.material.color.set(line.includes(i) ? '#ffd166' : '#1f4b8e');
        });
        canClick = (i) => mySign && !s.winner && s.turn === mySign && !s.board[i] && s.X && s.O;
        resetBtn.classList.toggle('hidden', !mySign || !s.winner);
      },
      destroy() { g.destroy(); },
    };
  },
};
