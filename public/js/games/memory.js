// B Caftan : Memory 3D — retrouve les paires en un minimum de coups
import { soloShell, scoreList } from '../util.js';
import { stage, box, textTexture, THREE } from './kit3d.js';

const CARDS = ['👗', '💍', '👠', '👜', '🧕', '✨', '🪡', '🎀'];

export default {
  create(root, api) {
    const board = soloShell(root, `
      <div class="status" id="mm-status"></div>
      <div id="mm-3d"></div>
      <button class="btn primary" id="mm-new">Nouvelle partie</button>`, '🏆 Moins de coups = meilleur');
    const status = root.querySelector('#mm-status');
    const g = stage(root.querySelector('#mm-3d'), { w: 420, h: 420, bg: '#3c1642', cam: [0, 9.5, 5], look: [0, 0, 0.4] });
    const table = box(8, 0.3, 8, '#6a1b4d');
    table.position.y = -0.2;
    g.scene.add(table);
    const backTex = textTexture('✦', { bg: '#b5179e', color: '#ffd60a', px: 150 });
    const faces = Object.fromEntries(CARDS.map((e) => [e, textTexture(e, { bg: '#fff8f0', px: 170 })]));
    const side = new THREE.MeshStandardMaterial({ color: '#ffd60a' });
    const meshes = Array.from({ length: 16 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.5), [side, side, null, null, side, side]);
      m.castShadow = true;
      m.position.set(((i % 4) - 1.5) * 1.8, 0.05, (Math.floor(i / 4) - 1.5) * 1.8);
      m.userData.pick = i;
      g.scene.add(m);
      return m;
    });
    let cards;
    let open;
    let moves;
    let found;
    let lock;

    g.onFrame((dt) => meshes.forEach((m, i) => {
      const c = cards?.[i];
      if (!c) return;
      const want = c.open || c.found ? Math.PI : 0;
      m.rotation.z += (want - m.rotation.z) * Math.min(1, dt * 12);
      m.position.y = 0.05 + Math.sin(m.rotation.z) * 0.7 + (c.found ? 0 : 0);
      m.scale.setScalar(c.found ? 0.9 : 1);
    }));

    function start() {
      const deck = [...CARDS, ...CARDS].sort(() => Math.random() - 0.5);
      cards = deck.map((e) => ({ e, open: false, found: false }));
      meshes.forEach((m, i) => {
        // face du dessus = dos de carte ; face du dessous = motif (visible une fois retournée)
        m.material[2] = new THREE.MeshStandardMaterial({ map: backTex });
        m.material[3] = new THREE.MeshStandardMaterial({ map: faces[cards[i].e] });
        m.material[3].map.rotation = Math.PI;
        m.material[3].map.center.set(0.5, 0.5);
        m.rotation.z = 0;
      });
      open = [];
      moves = 0;
      found = 0;
      lock = false;
      render();
    }
    function render() {
      status.textContent = found === CARDS.length ? `🎉 Bravo ! Terminé en ${moves} coups` : `Coups : ${moves}`;
    }
    function flip(i) {
      const c = cards[i];
      if (lock || c.open || c.found) return;
      c.open = true;
      open.push(i);
      if (open.length === 2) {
        moves++;
        const [a, b] = open.map((k) => cards[k]);
        if (a.e === b.e) {
          a.found = b.found = true;
          a.open = b.open = false;
          open = [];
          found++;
          if (found === CARDS.length) api.action('score', { score: moves });
        } else {
          lock = true;
          setTimeout(() => { a.open = b.open = false; open = []; lock = false; render(); }, 850);
        }
      }
      render();
    }
    g.onPick(() => meshes, (o) => { if (o) flip(o.userData.pick); });
    root.querySelector('#mm-new').onclick = start;
    start();
    return {
      onState(s) { board.innerHTML = scoreList(s.scores, { unit: ' coups' }); },
      destroy() { g.destroy(); },
    };
  },
};
