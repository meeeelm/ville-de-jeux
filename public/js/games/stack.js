// My Smash : Smash Tower 3D — empile les steaks
import { soloShell, scoreList, isTouch } from '../util.js';
import { stage, box, cyl, sprite, THREE } from './kit3d.js';

const W = 360;      // largeur de jeu (unités logiques)
const U = 1 / 40;   // unités logiques → mètres 3D
const LH = 0.45;    // hauteur d'un étage
const D = 3;        // profondeur des étages
const COLORS = ['#6b3e26', '#ffc300', '#6b3e26', '#80b918', '#6b3e26', '#ffc300', '#e63946'];

export default {
  create(root, api) {
    const board = soloShell(root, `
      <div class="status" id="sk-status"></div>
      <div id="sk-3d"></div>
      <div class="muted">${isTouch() ? 'Touche pour poser le steak' : 'Clic ou Espace pour poser le steak'}</div>`);
    const status = root.querySelector('#sk-status');
    const g = stage(root.querySelector('#sk-3d'), { w: 380, h: 520, bg: '#2a1a14', cam: [7, 6.5, 10], look: [0, 1.5, 0] });
    const world = new THREE.Group();
    g.scene.add(world);
    const plate = cyl(3.2, 3.2, 0.3, '#ffb703');
    plate.position.y = -0.15;
    g.scene.add(plate);
    const msg = sprite('PARFAIT !', 1.4, { w: 512, h: 128, color: '#ffd60a', font: '900' });
    msg.visible = false;
    g.scene.add(msg);

    let st = null;
    status.textContent = isTouch() ? 'Touche le jeu pour commencer' : 'Clique ou appuie sur Espace pour commencer';
    const toX = (x, w) => (x + w / 2 - W / 2) * U;

    function layerMesh(l, i, color) {
      const m = i === 0
        ? new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 32), new THREE.MeshStandardMaterial({ color: '#e9a23b', roughness: 0.7 }))
        : box(1, 1, 1, color, { roughness: 0.5 });
      if (i === 0) { m.scale.set(l.w * U / 2, LH * 1.3, D / 2); m.castShadow = true; }
      else m.scale.set(l.w * U, LH * 0.92, D);
      m.position.set(toX(l.x, l.w), i * LH + LH / 2, 0);
      world.add(m);
      return m;
    }

    function start() {
      world.clear();
      st = { layers: [{ x: W / 2 - 100, w: 200 }], cur: null, curMesh: null, dir: 1, speed: 170, over: false, msgT: 0, falling: [] };
      layerMesh(st.layers[0], 0);
      next();
    }
    function next() {
      const top = st.layers[st.layers.length - 1];
      st.dir = Math.random() < 0.5 ? 1 : -1;
      st.cur = { x: st.dir > 0 ? -top.w : W, w: top.w };
      st.speed = 170 + st.layers.length * 9;
      st.curMesh = layerMesh(st.cur, st.layers.length, COLORS[(st.layers.length - 1) % COLORS.length]);
    }
    function fall(piece, i) {
      const m = box(piece.w * U, LH * 0.92, D, '#6b3e26');
      m.position.set(toX(piece.x, piece.w), i * LH + LH / 2, 0);
      world.add(m);
      st.falling.push({ m, vy: 0, spin: (Math.random() - 0.5) * 4 });
    }
    function drop() {
      if (!st || st.over) return start();
      const top = st.layers[st.layers.length - 1];
      const c = st.cur;
      let left = Math.max(c.x, top.x);
      let right = Math.min(c.x + c.w, top.x + top.w);
      world.remove(st.curMesh);
      if (right - left <= 0) {
        fall(c, st.layers.length);
        st.over = true;
        const score = st.layers.length - 1;
        status.textContent = `Tour de ${score} étage${score > 1 ? 's' : ''} ! ${isTouch() ? 'Touche' : 'Espace'} pour rejouer`;
        if (score > 0) api.action('score', { score });
        return;
      }
      if (Math.abs(c.x - top.x) < 5) { left = top.x; right = top.x + top.w; st.msgT = 0.8; }
      else fall(c.x < top.x ? { x: c.x, w: top.x - c.x } : { x: top.x + top.w, w: c.x + c.w - top.x - top.w }, st.layers.length);
      const l = { x: left, w: right - left };
      st.layers.push(l);
      layerMesh(l, st.layers.length - 1, COLORS[(st.layers.length - 2) % COLORS.length]);
      next();
    }

    g.onFrame((dt) => {
      if (!st) return;
      if (!st.over) {
        st.cur.x += st.dir * st.speed * dt;
        if (st.cur.x > W) st.dir = -1;
        if (st.cur.x + st.cur.w < 0) st.dir = 1;
        st.curMesh.position.x = toX(st.cur.x, st.cur.w);
        status.textContent = `🍔 ${st.layers.length - 1} étage${st.layers.length > 2 ? 's' : ''}`;
      }
      for (const f of st.falling) { f.vy += 18 * dt; f.m.position.y -= f.vy * dt; f.m.rotation.z += f.spin * dt; }
      st.falling = st.falling.filter((f) => (f.m.position.y > -12 ? true : (world.remove(f.m), false)));
      st.msgT -= dt;
      const topY = st.layers.length * LH;
      msg.visible = st.msgT > 0;
      msg.position.set(0, topY + 1.6, 0);
      const camY = Math.max(6.5, topY + 5);
      g.camera.position.y += (camY - g.camera.position.y) * Math.min(1, dt * 4);
      g.camera.lookAt(0, camY - 5, 0);
    });
    g.canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); drop(); });

    return {
      onKey(e) { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) drop(); } },
      onState(s) { board.innerHTML = scoreList(s.scores, { unit: ' 🍔' }); },
      destroy() { g.destroy(); },
    };
  },
};
