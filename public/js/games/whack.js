// Tasty Crousty : attrape les tenders 3D (tape-taupe)
import { soloShell, scoreList } from '../util.js';
import { stage, box, cyl, ball, THREE } from './kit3d.js';

const DURATION = 30;

function tender() {
  const g = new THREE.Group();
  const m = ball(0.38, '#d4a017');
  m.scale.set(0.75, 1.25, 0.6);
  const bone = cyl(0.07, 0.07, 0.35, '#fff8e7');
  bone.position.y = -0.55;
  g.add(m, bone);
  return g;
}
function pepper() {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.1, 16), new THREE.MeshStandardMaterial({ color: '#d00000', roughness: 0.3 }));
  m.rotation.x = Math.PI;
  m.castShadow = true;
  const stem = cyl(0.06, 0.08, 0.25, '#2d6a4f');
  stem.position.y = 0.6;
  g.add(m, stem);
  return g;
}

export default {
  create(root, api) {
    const board = soloShell(root, `
      <div class="status" id="wh-status">Tape les tenders 🍗, évite les piments 🌶️ !</div>
      <div id="wh-3d"></div>
      <button class="btn primary" id="wh-start">▶️ Jouer (30 s)</button>`);
    const status = root.querySelector('#wh-status');
    const startBtn = root.querySelector('#wh-start');
    const g = stage(root.querySelector('#wh-3d'), { w: 420, h: 400, bg: '#2b1608', cam: [0, 7.5, 6.5], look: [0, 0, 0.3] });
    const table = box(7, 0.6, 7, '#e85d04');
    table.position.y = -0.3;
    g.scene.add(table);
    const holes = [];
    for (let i = 0; i < 9; i++) {
      const x = ((i % 3) - 1) * 2;
      const z = (Math.floor(i / 3) - 1) * 2;
      const rim = cyl(0.75, 0.75, 0.12, '#ffba08');
      rim.position.set(x, 0.05, z);
      const hole = cyl(0.62, 0.62, 0.14, '#1a0d05');
      hole.position.set(x, 0.07, z);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.2, 12), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(x, 0.9, z);
      hit.userData.pick = i;
      const t = tender();
      const p = pepper();
      for (const it of [t, p]) { it.position.set(x, -1, z); it.visible = false; g.scene.add(it); }
      g.scene.add(rim, hole, hit);
      holes.push({ hit, t, p, y: -1, flash: 0, flashColor: null, rim });
    }

    let st = null;
    let timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const clear = () => { timers.forEach(clearTimeout); timers = []; };

    g.onFrame((dt, time) => {
      holes.forEach((h, i) => {
        const v = st?.items[i];
        const want = v ? 0.95 : -1;
        h.y += (want - h.y) * Math.min(1, dt * 14);
        h.t.visible = v === 'good' || (!v && h.t.visible && h.y > -0.9);
        h.p.visible = v === 'bad' || (!v && h.p.visible && h.y > -0.9);
        for (const it of [h.t, h.p]) { it.position.y = h.y; it.rotation.y = Math.sin(time * 3 + i) * 0.4; }
        h.flash -= dt;
        h.rim.material.color.set(h.flash > 0 ? h.flashColor : '#ffba08');
      });
    });

    function start() {
      clear();
      st = { score: 0, end: Date.now() + DURATION * 1000, items: Array(9).fill(null) };
      startBtn.classList.add('hidden');
      spawn();
      tick();
    }
    function tick() {
      if (!st) return;
      const left = Math.ceil((st.end - Date.now()) / 1000);
      if (left <= 0) return finish();
      status.textContent = `🍗 ${st.score}   ⏱️ ${left}s`;
      later(tick, 200);
    }
    function spawn() {
      if (!st) return;
      const free = st.items.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      if (free.length) {
        const i = free[Math.floor(Math.random() * free.length)];
        st.items[i] = Math.random() < 0.22 ? 'bad' : 'good';
        const life = Math.max(550, 1000 - (DURATION * 1000 - (st.end - Date.now())) / 40);
        later(() => { if (st && st.items[i]) st.items[i] = null; }, life);
      }
      const elapsed = DURATION - (st.end - Date.now()) / 1000;
      later(spawn, Math.max(300, 750 - elapsed * 15));
    }
    function finish() {
      const score = st.score;
      st = null;
      clear();
      status.textContent = `Fin ! ${score} tenders 🍗`;
      startBtn.classList.remove('hidden');
      startBtn.textContent = '🔁 Rejouer';
      if (score > 0) api.action('score', { score });
    }
    g.onPick(() => holes.map((h) => h.hit), (o) => {
      if (!o || !st) return;
      const i = o.userData.pick;
      if (!st.items[i]) return;
      const bad = st.items[i] === 'bad';
      st.score = Math.max(0, st.score + (bad ? -3 : 1));
      holes[i].flash = 0.2;
      holes[i].flashColor = bad ? '#d00000' : '#80ed99';
      holes[i].y = -1;
      st.items[i] = null;
    });
    startBtn.onclick = start;
    return {
      onState(s) { board.innerHTML = scoreList(s.scores, { unit: ' 🍗' }); },
      destroy() { clear(); st = null; g.destroy(); },
    };
  },
};
