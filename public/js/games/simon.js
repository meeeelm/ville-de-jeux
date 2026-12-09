// Il Gusto : Simon 3D — répète la séquence
import { soloShell, scoreList, beep } from '../util.js';
import { stage, cyl, sprite, THREE } from './kit3d.js';

const PADS = [
  { e: '🍅', c: '#e63946', f: 330 },
  { e: '🧀', c: '#ffd60a', f: 392 },
  { e: '🌿', c: '#2a9d8f', f: 494 },
  { e: '🍝', c: '#f4a261', f: 587 },
];

export default {
  create(root, api) {
    const board = soloShell(root, `
      <div class="status" id="sm-status">Mémorise la séquence puis répète-la</div>
      <div id="sm-3d"></div>
      <button class="btn primary" id="sm-start">▶️ Jouer</button>`);
    const status = root.querySelector('#sm-status');
    const startBtn = root.querySelector('#sm-start');
    const g = stage(root.querySelector('#sm-3d'), { w: 400, h: 400, bg: '#1d2b1f', cam: [0, 8.2, 5.6], look: [0, 0, 0.3] });
    const base = cyl(3.4, 3.6, 0.5, '#2b2d42', 48);
    base.position.y = -0.3;
    g.scene.add(base);
    const center = cyl(1, 1, 0.5, '#111', 32);
    center.position.y = 0.2;
    g.scene.add(center);
    const pads = PADS.map((p, i) => {
      const geo = new THREE.CylinderGeometry(3, 3, 0.4, 32, 1, false, i * Math.PI / 2 + 0.06, Math.PI / 2 - 0.12);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: p.c, roughness: 0.4, emissive: p.c, emissiveIntensity: 0 }));
      m.castShadow = m.receiveShadow = true;
      m.userData.pick = i;
      const a = i * Math.PI / 2 + Math.PI / 4;
      const icon = sprite(p.e, 0.9);
      icon.position.set(Math.sin(a) * 2, 0.75, Math.cos(a) * 2);
      m.add(icon);
      g.scene.add(m);
      return { m, lit: 0 };
    });
    g.onFrame((dt) => pads.forEach((p) => {
      p.lit -= dt;
      const on = p.lit > 0;
      p.m.material.emissiveIntensity = on ? 0.9 : 0;
      p.m.position.y += ((on ? -0.12 : 0) - p.m.position.y) * Math.min(1, dt * 20);
    }));

    let seq = [];
    let pos = 0;
    let listening = false;
    let timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    function flash(i, ms = 350) {
      pads[i].lit = ms / 1000;
      beep(PADS[i].f, ms / 1000, 'triangle', 0.2);
    }
    function play() {
      listening = false;
      status.textContent = `Regarde bien… (${seq.length})`;
      const gap = Math.max(280, 650 - seq.length * 25);
      seq.forEach((i, k) => later(() => flash(i, gap * 0.7), 500 + k * gap));
      later(() => { listening = true; pos = 0; status.textContent = `À toi ! (${seq.length})`; }, 500 + seq.length * gap);
    }
    function start() {
      timers.forEach(clearTimeout);
      timers = [];
      seq = [Math.floor(Math.random() * 4)];
      startBtn.classList.add('hidden');
      play();
    }
    function press(i) {
      if (!listening) return;
      flash(i, 220);
      if (i !== seq[pos]) {
        listening = false;
        const score = seq.length - 1;
        status.textContent = `Raté ! Séquence de ${score} retenue`;
        beep(140, 0.5, 'sawtooth', 0.15);
        startBtn.classList.remove('hidden');
        startBtn.textContent = '🔁 Rejouer';
        if (score > 0) api.action('score', { score });
        return;
      }
      pos++;
      if (pos === seq.length) {
        listening = false;
        seq.push(Math.floor(Math.random() * 4));
        later(play, 500);
      }
    }
    g.onPick(() => pads.map((p) => p.m), (o) => { if (o) press(o.userData.pick); });
    startBtn.onclick = start;
    return {
      onKey(e) {
        const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
        if (n >= 0) press(n);
      },
      onState(s) { board.innerHTML = scoreList(s.scores); },
      destroy() { timers.forEach(clearTimeout); g.destroy(); },
    };
  },
};
