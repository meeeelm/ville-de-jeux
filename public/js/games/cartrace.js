// HDS Cash & Carry : course de chariots 3D (clique le plus vite possible)
import { esc, isTouch } from '../util.js';
import { stage, box, cyl, sprite, sol, THREE } from './kit3d.js';

const LEN = 12; // longueur de la piste

function cart(color) {
  const g = new THREE.Group();
  const basket = box(1.1, 0.6, 0.75, color, { metalness: 0.4, roughness: 0.4 });
  basket.position.y = 0.75;
  const inside = box(0.95, 0.5, 0.6, '#1b1b1b');
  inside.position.y = 0.82;
  const handle = box(0.06, 0.06, 0.8, '#ddd');
  handle.position.set(-0.75, 1.25, 0);
  const bar = box(0.3, 0.06, 0.06, '#ddd');
  bar.position.set(-0.62, 1.12, 0.35);
  const bar2 = bar.clone();
  bar2.position.z = -0.35;
  const pack = box(0.4, 0.35, 0.35, '#00a8e8');
  pack.position.set(0.1, 1.15, 0);
  g.add(basket, inside, handle, bar, bar2, pack);
  for (const [x, z] of [[-0.4, -0.3], [-0.4, 0.3], [0.4, -0.3], [0.4, 0.3]]) {
    const w = cyl(0.13, 0.13, 0.08, '#222', 14);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.15, z);
    g.add(w);
  }
  return g;
}

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box wide">
        <div class="status" id="cr-status"></div>
        <div id="cr-3d"></div>
        <button class="btn primary big-btn" id="cr-push">🛒 POUSSE !</button>
        <button class="btn primary" id="cr-start">▶️ Lancer une course</button>
      </div>`;
    const $ = (s) => root.querySelector(s);
    const g = stage($('#cr-3d'), { w: 600, h: 340, bg: '#dbeafe', cam: [0, 7, 9], look: [0, 0, 0] });
    g.scene.add(sol(40, 40, '#cbd5e1'));
    // rayons du magasin au fond
    for (let i = 0; i < 6; i++) {
      const shelf = box(2.6, 2.4, 0.8, '#1d4ed8');
      shelf.position.set(-7.5 + i * 3, 1.2, -5.5);
      g.scene.add(shelf);
      for (let r = 0; r < 3; r++) {
        const goods = box(2.3, 0.4, 0.3, ['#facc15', '#ef4444', '#22c55e'][r]);
        goods.position.set(-7.5 + i * 3, 0.5 + r * 0.75, -5.05);
        g.scene.add(goods);
      }
    }
    const finish = box(0.3, 0.03, 4.5, '#111');
    finish.position.set(LEN / 2, 0.02, 0);
    g.scene.add(finish);
    const pallet = new THREE.Group();
    for (let i = 0; i < 6; i++) { const b = box(0.7, 0.6, 0.7, '#b08968'); b.position.set(LEN / 2 + 1.2 + (i % 2) * 0.75, 0.3 + Math.floor(i / 2) * 0.62, -1 + (i % 3) * 0.2); pallet.add(b); }
    g.scene.add(pallet);
    const lanes = new Map(); // id → { group, label, x }
    let racers = [];
    let goal = 1;
    g.onFrame((dt, t) => {
      racers.forEach((r, i) => {
        const L = lanes.get(r.id);
        if (!L) return;
        const z = (i - (racers.length - 1) / 2) * 1.5;
        const want = -LEN / 2 + Math.min(1, r.progress / goal) * LEN;
        L.x += (want - L.x) * Math.min(1, dt * 10);
        L.group.position.set(L.x, 0, z);
        L.group.rotation.z = phase === 'race' ? Math.sin(t * 30 + i) * 0.03 : 0;
        L.line.position.set(0, 0.01, z);
      });
    });

    let phase = 'idle';
    const push = (e) => { e?.preventDefault(); if (phase === 'race') api.action('click'); };
    $('#cr-push').addEventListener('pointerdown', push);
    g.canvas.addEventListener('pointerdown', push);
    $('#cr-start').onclick = () => api.action('start');
    let cdTimer = null;

    return {
      onKey(e) {
        if (e.code === 'Space') {
          e.preventDefault();
          if (e.repeat) return;
          if (phase === 'race') push();
          else if (phase === 'idle' || phase === 'done') api.action('start');
        }
      },
      onState(s) {
        phase = s.phase;
        clearInterval(cdTimer);
        const status = $('#cr-status');
        if (s.phase === 'idle') status.textContent = `Premier à livrer ses packs gagne ! ${isTouch() ? 'Tape sur POUSSE' : 'Clique sur POUSSE ou appuie sur Espace'} le plus vite possible.`;
        else if (s.phase === 'countdown') {
          const end = Date.now() + s.countdown;
          const tick = () => { status.textContent = `Prêts ? ${Math.max(1, Math.ceil((end - Date.now()) / 1000))}…`; };
          tick();
          cdTimer = setInterval(tick, 100);
        } else if (s.phase === 'race') status.textContent = '🚦 GO GO GO !';
        else status.innerHTML = s.winner.id === api.me.id ? '🏆 Tu as livré en premier !' : `🏆 ${esc(s.winner.name)} gagne la course !`;
        racers = s.racers;
        goal = s.goal;
        const ids = new Set(racers.map((r) => r.id));
        for (const [id, L] of lanes) if (!ids.has(id)) { g.scene.remove(L.group, L.line); lanes.delete(id); }
        for (const r of racers) {
          let L = lanes.get(r.id);
          const text = `${r.name}${r.wins ? ` 🏆${r.wins}` : ''}`;
          if (!L) {
            const group = cart(r.color);
            const line = box(LEN + 2, 0.02, 1.2, '#94a3b8');
            g.scene.add(group, line);
            L = { group, line, x: -LEN / 2, text: null, label: null };
            lanes.set(r.id, L);
          }
          if (L.text !== text) {
            if (L.label) L.group.remove(L.label);
            L.label = sprite(text, 0.4, { w: 512, h: 128, color: r.color });
            L.label.position.y = 1.9;
            L.group.add(L.label);
            L.text = text;
          }
        }
        $('#cr-push').disabled = s.phase !== 'race';
        $('#cr-start').classList.toggle('hidden', s.phase === 'countdown' || s.phase === 'race');
      },
      destroy() { clearInterval(cdTimer); g.destroy(); },
    };
  },
};
