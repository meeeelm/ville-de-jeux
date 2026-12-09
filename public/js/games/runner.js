// Snack Mounir : Livraison express 3D — saute par-dessus les obstacles
import { soloShell, scoreList, isTouch } from '../util.js';
import { stage, box, cyl, ball, sol, THREE } from './kit3d.js';

const U = 1 / 40;
const PX = 70; // position du scooter (unités logiques)

function scooter(color) {
  const g = new THREE.Group();
  const body = box(0.5, 0.35, 1.3, '#e63946');
  body.position.y = 0.45;
  const seat = box(0.45, 0.12, 0.6, '#222');
  seat.position.set(0, 0.68, 0.25);
  const front = box(0.4, 0.7, 0.15, '#e63946');
  front.position.set(0, 0.75, -0.55);
  const bar = box(0.8, 0.06, 0.06, '#333');
  bar.position.set(0, 1.1, -0.55);
  const crate = box(0.55, 0.45, 0.5, '#ffb703');
  crate.position.set(0, 0.95, 0.55);
  const rider = ball(0.28, color);
  rider.position.set(0, 1.35, 0.05);
  const torso = cyl(0.22, 0.26, 0.55, color);
  torso.position.set(0, 0.98, 0.05);
  g.add(body, seat, front, bar, crate, torso, rider);
  for (const z of [-0.5, 0.5]) {
    const w = cyl(0.22, 0.22, 0.14, '#111', 20);
    w.rotation.z = Math.PI / 2;
    w.position.set(0, 0.22, z);
    g.add(w);
  }
  return g;
}
const OBST = [
  () => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 16), new THREE.MeshStandardMaterial({ color: '#ff7b00' })); m.position.y = 0.4; m.castShadow = true; return m; },
  () => { const m = cyl(0.3, 0.3, 0.8, '#2a6f97'); m.position.y = 0.4; return m; },
  () => { const m = box(0.7, 0.7, 0.7, '#b08968'); m.position.y = 0.35; return m; },
  () => { const g = new THREE.Group(); const b = box(0.8, 0.5, 0.2, '#ffffff'); b.position.y = 0.6; const s = box(0.8, 0.12, 0.21, '#e63946'); s.position.y = 0.6; const l1 = box(0.08, 0.6, 0.08, '#555'); l1.position.set(-0.3, 0.3, 0); const l2 = l1.clone(); l2.position.x = 0.3; g.add(b, s, l1, l2); return g; },
];

export default {
  create(root, api) {
    const board = soloShell(root, `
      <div class="status" id="rn-status"></div>
      <div id="rn-3d"></div>
      <div class="muted">${isTouch() ? 'Touche pour sauter' : 'Espace, ↑ ou clic pour sauter'}</div>`);
    const status = root.querySelector('#rn-status');
    const g = stage(root.querySelector('#rn-3d'), { w: 520, h: 340, bg: '#ffd8a8', cam: [1.4, 2.6, 4.2], look: [0, 1, -5] });
    g.scene.fog = new THREE.Fog('#ffd8a8', 12, 32);
    g.scene.add(sol(80, 80, '#9ccc65'));
    const road = box(3, 0.05, 80, '#4a4e5a');
    road.position.set(0, 0.02, -30);
    g.scene.add(road);
    // décor qui défile : lignes, immeubles
    const deco = [];
    for (let i = 0; i < 16; i++) {
      const line = box(0.15, 0.02, 1, '#f2e8cf');
      line.position.set(0, 0.06, -i * 2.5);
      deco.push(line);
    }
    const colors = ['#f4a261', '#e9c46a', '#e76f51', '#f6bd60', '#84a59d'];
    for (let i = 0; i < 12; i++) {
      for (const side of [-1, 1]) {
        const h = 2 + ((i * 7 + (side > 0 ? 3 : 0)) % 5);
        const b = box(2.4, h, 2.6, colors[(i + (side > 0 ? 2 : 0)) % colors.length]);
        b.position.set(side * 4.2, h / 2, -i * 3.4);
        deco.push(b);
      }
    }
    deco.forEach((d) => g.scene.add(d));
    const me = scooter(api.me.color);
    g.scene.add(me);

    let st = null;
    status.textContent = isTouch() ? 'Touche le jeu pour commencer' : 'Espace pour commencer';

    function start() {
      st?.obs.forEach((o) => g.scene.remove(o.m));
      st = { y: 0, vy: 0, obs: [], dist: 0, speed: 260, next: 1.2, over: false };
    }
    function jump() {
      if (!st || st.over) return start();
      if (st.y <= 0.5) st.vy = 620;
    }
    g.onFrame((dt, t) => {
      const speed = st && !st.over ? st.speed : 0;
      for (const d of deco) {
        d.position.z += speed * U * dt;
        if (d.position.z > 6) d.position.z -= d.geometry.parameters.depth > 2 ? 40.8 : 40;
      }
      if (!st || st.over) return;
      st.speed = 260 + st.dist * 0.04;
      st.dist += st.speed * dt * 0.1;
      st.vy -= 1700 * dt;
      st.y = Math.max(0, st.y + st.vy * dt);
      if (st.y === 0) st.vy = Math.max(0, st.vy);
      me.position.y = st.y * U;
      me.rotation.x = st.y > 0 ? Math.min(0.35, st.vy / 2000) : Math.sin(t * 30) * 0.01;
      st.next -= dt;
      if (st.next <= 0) {
        const m = OBST[Math.floor(Math.random() * OBST.length)]();
        g.scene.add(m);
        st.obs.push({ x: 520 + 400, m });
        st.next = 0.8 + Math.random() * 1.1 - Math.min(0.35, st.dist / 4000);
      }
      for (const o of st.obs) { o.x -= st.speed * dt; o.m.position.z = -(o.x - PX) * U; }
      st.obs = st.obs.filter((o) => o.x > -200 || (g.scene.remove(o.m), false));
      const py = 200 - st.y;
      if (st.obs.some((o) => Math.abs(o.x - PX) < 26 && py > 200 - 26)) {
        st.over = true;
        me.rotation.z = 0.6;
        const score = Math.floor(st.dist);
        status.textContent = `Accident ! ${score} m — ${isTouch() ? 'touche' : 'Espace'} pour rejouer`;
        if (score > 0) api.action('score', { score });
        return;
      }
      me.rotation.z = 0;
      status.textContent = `🛵 ${Math.floor(st.dist)} m`;
    });
    g.canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); jump(); });
    return {
      onKey(e) { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); jump(); } },
      onState(s) { board.innerHTML = scoreList(s.scores, { unit: ' m' }); },
      destroy() { g.destroy(); },
    };
  },
};
