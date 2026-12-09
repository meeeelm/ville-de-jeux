// La Fabbrica : Pizzaiolo 3D — attrape les ingrédients, évite l'ananas
import { soloShell, scoreList, isTouch } from '../util.js';
import { stage, box, cyl, ball, sol, THREE } from './kit3d.js';

const W = 360;
const H = 480;
const U = 1 / 40;
const wx = (x) => (x - W / 2) * U;
const wy = (y) => (H - 45 - y) * U + 0.35;

// ingrédients en 3D
const MAKE = [
  () => ball(0.32, '#e63946'),                                   // tomate
  () => { const m = box(0.55, 0.3, 0.45, '#ffd60a'); return m; }, // fromage
  () => { const g = new THREE.Group(); const t = cyl(0.1, 0.12, 0.3, '#f1e3c8'); const c = ball(0.3, '#c8a27a'); c.scale.y = 0.6; c.position.y = 0.18; g.add(t, c); return g; }, // champignon
  () => ball(0.2, '#2b2d42'),                                    // olive
  () => { const m = ball(0.3, '#2a9d8f'); m.scale.set(1.2, 0.35, 0.7); return m; }, // basilic
  () => new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.08, 10, 24), new THREE.MeshStandardMaterial({ color: '#f5e6ff' })), // oignon
];
function pineapple() {
  const g = new THREE.Group();
  const body = cyl(0.3, 0.3, 0.7, '#f4b400', 12);
  const leaves = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 6), new THREE.MeshStandardMaterial({ color: '#2d6a4f' }));
  leaves.position.y = 0.6;
  g.add(body, leaves);
  return g;
}

export default {
  create(root, api) {
    const board = soloShell(root, `
      <div class="status" id="ct-status"></div>
      <div id="ct-3d"></div>
      <div class="muted">${isTouch() ? 'Glisse le doigt pour bouger la pizza' : 'Souris ou flèches ← → pour bouger la pizza'}</div>`);
    const status = root.querySelector('#ct-status');
    const g = stage(root.querySelector('#ct-3d'), { w: 380, h: 480, bg: '#3a2416', cam: [0, 6, 13], look: [0, 4, 0] });
    // four à pizza au fond + comptoir
    const counter = box(11, 0.5, 3, '#8d5a3b');
    counter.position.set(0, -0.25, 0);
    const back = box(12, 12, 0.5, '#5a3a22');
    back.position.set(0, 5, -2);
    const oven = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b5651d' }));
    oven.position.set(0, 7.5, -1.8);
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#ff7b00' }));
    mouth.position.set(0, 7.5, 0.41);
    g.scene.add(counter, back, oven, mouth, sol(30, 30, '#2b1d14'));
    // la pizza
    const pizza = new THREE.Group();
    const dough = cyl(1.1, 1.1, 0.16, '#e9c46a');
    const sauce = cyl(0.95, 0.95, 0.04, '#c1121f');
    sauce.position.y = 0.1;
    const cheese = cyl(0.8, 0.8, 0.04, '#ffe066');
    cheese.position.y = 0.13;
    pizza.add(dough, sauce, cheese);
    g.scene.add(pizza);
    pizza.position.set(0, 0.1, 0);

    let st = null;
    const keys = new Set();
    status.textContent = isTouch() ? 'Touche le jeu pour commencer' : 'Clique ou appuie sur Espace pour commencer';

    function start() {
      st?.items.forEach((it) => g.scene.remove(it.m));
      st = { x: W / 2, items: [], score: 0, lives: 3, spawn: 0, speed: 140, t: 0, over: false, stuck: [] };
      pizza.children.slice(3).forEach((c) => pizza.remove(c));
    }
    function end() {
      st.over = true;
      status.textContent = `Fin ! ${st.score} ingrédients — ${isTouch() ? 'touche' : 'Espace'} pour rejouer`;
      api.action('score', { score: st.score });
    }
    g.onFrame((dt) => {
      if (!st || st.over) { pizza.rotation.y += dt * 0.5; return; }
      st.t += dt;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) st.x -= 380 * dt;
      if (keys.has('ArrowRight') || keys.has('KeyD')) st.x += 380 * dt;
      st.x = Math.max(40, Math.min(W - 40, st.x));
      pizza.position.x += (wx(st.x) - pizza.position.x) * Math.min(1, dt * 20);
      st.speed = 140 + st.t * 6;
      st.spawn -= dt;
      if (st.spawn <= 0) {
        st.spawn = Math.max(0.35, 0.9 - st.t * 0.012);
        const bad = Math.random() < 0.18 + Math.min(0.12, st.t * 0.002);
        const k = Math.floor(Math.random() * MAKE.length);
        const m = bad ? pineapple() : MAKE[k]();
        g.scene.add(m);
        st.items.push({ x: 25 + Math.random() * (W - 50), y: -20, m, bad, k, v: st.speed * (0.8 + Math.random() * 0.5), spin: (Math.random() - 0.5) * 6 });
      }
      for (const it of st.items) {
        it.y += it.v * dt;
        it.m.position.set(wx(it.x), wy(it.y), 0);
        it.m.rotation.x += it.spin * dt;
        it.m.rotation.z += it.spin * dt * 0.7;
        if (!it.done && it.y > H - 70 && it.y < H - 30 && Math.abs(it.x - st.x) < 48) {
          it.done = true;
          if (it.bad) st.lives--;
          else {
            st.score++;
            // l'ingrédient se pose sur la pizza
            if (pizza.children.length < 40) {
              const top = MAKE[it.k]();
              top.scale.setScalar(0.45);
              const a = Math.random() * Math.PI * 2;
              const r = Math.random() * 0.7;
              top.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r);
              pizza.add(top);
            }
          }
        }
      }
      st.items = st.items.filter((it) => (!it.done && it.y < H + 30) || (g.scene.remove(it.m), false));
      if (st.lives <= 0) return end();
      status.textContent = `🍕 ${st.score}   ${'❤️'.repeat(st.lives)}`;
    });

    const tap = () => { if (!st || st.over) start(); };
    const move = (e) => {
      if (!st) return;
      const r = g.canvas.getBoundingClientRect();
      st.x = Math.max(40, Math.min(W - 40, ((e.clientX - r.left) / r.width) * W));
    };
    g.canvas.addEventListener('pointerdown', (e) => { tap(); move(e); });
    g.canvas.addEventListener('pointermove', move);

    return {
      onKey(e) {
        if (e.code === 'Space') { e.preventDefault(); tap(); }
        if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) { e.preventDefault(); keys.add(e.code); }
      },
      onKeyUp(e) { keys.delete(e.code); },
      onState(s) { board.innerHTML = scoreList(s.scores); },
      destroy() { g.destroy(); },
    };
  },
};
