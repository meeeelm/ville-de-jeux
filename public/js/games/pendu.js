// L'Ardoise : le Pendu 3D (coopératif)
import { esc, chip } from '../util.js';
import { stage, box, cyl, ball, textTexture, THREE } from './kit3d.js';

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

// les 7 étapes du pendu
function gallows() {
  const wood = '#8b5a2b';
  const parts = [];
  const add = (...ms) => { const g = new THREE.Group(); g.add(...ms); parts.push(g); return g; };
  const base = box(3, 0.25, 1.2, wood); base.position.y = 0.12;
  add(base);
  const post = box(0.25, 4.2, 0.25, wood); post.position.set(-1, 2.3, 0);
  const beam = box(2.2, 0.25, 0.25, wood); beam.position.set(0, 4.3, 0);
  add(post, beam);
  const rope = cyl(0.04, 0.04, 0.7, '#d4b483'); rope.position.set(0.8, 3.85, 0);
  add(rope);
  const head = ball(0.32, '#f1f1f1'); head.position.set(0.8, 3.2, 0);
  add(head);
  const body = cyl(0.08, 0.08, 1.2, '#f1f1f1'); body.position.set(0.8, 2.3, 0);
  add(body);
  const armL = cyl(0.06, 0.06, 0.8, '#f1f1f1'); armL.position.set(0.55, 2.45, 0); armL.rotation.z = -0.8;
  const armR = armL.clone(); armR.position.x = 1.05; armR.rotation.z = 0.8;
  add(armL, armR);
  const legL = cyl(0.07, 0.07, 0.9, '#f1f1f1'); legL.position.set(0.6, 1.35, 0); legL.rotation.z = -0.4;
  const legR = legL.clone(); legR.position.x = 1; legR.rotation.z = 0.4;
  add(legL, legR);
  return parts;
}

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box wide chalk">
        <div id="pd-3d"></div>
        <div class="status" id="pd-status"></div>
        <div class="keyboard" id="pd-keys">${ALPHA.map((l) => `<button class="btn key" data-l="${l}">${l}</button>`).join('')}</div>
        <button class="btn primary" id="pd-new">Nouveau mot</button>
        <ul class="scores" id="pd-contrib"></ul>
      </div>`;
    const $ = (s) => root.querySelector(s);
    root.querySelectorAll('.key').forEach((k) => (k.onclick = () => api.action('guess', { letter: k.dataset.l })));
    $('#pd-new').onclick = () => api.action('new');
    const g = stage($('#pd-3d'), { w: 600, h: 340, bg: '#1f3b2c', cam: [0, 3, 8.6], look: [0, 2.4, 0] });
    const ground = box(14, 0.2, 5, '#2d4a37');
    ground.position.y = -0.1;
    g.scene.add(ground);
    const parts = gallows();
    const hang = new THREE.Group();
    hang.position.set(-4.2, 0, -0.5);
    parts.forEach((p) => { p.visible = false; hang.add(p); });
    g.scene.add(hang);
    const tiles = new THREE.Group();
    tiles.position.set(1.3, 0, 0.5);
    g.scene.add(tiles);
    const tex = {};
    const letterTex = (c) => (tex[c] ??= textTexture(c, { bg: '#f8f9fa', color: '#1f3b2c', px: 190 }));
    const side = new THREE.MeshStandardMaterial({ color: '#dee2e6' });
    const back = new THREE.MeshStandardMaterial({ color: '#495057' });
    let wordKey = 0;
    let tileMs = [];
    let lost = false;
    g.onFrame((dt, t) => {
      tileMs.forEach((m, i) => {
        m.rotation.x += ((m.userData.shown ? 0 : Math.PI) - m.rotation.x) * Math.min(1, dt * 8);
        m.position.y = 2 + Math.sin(t * 2 + i * 0.5) * 0.05;
      });
      hang.rotation.z = lost ? Math.sin(t * 2) * 0.05 : 0;
    });

    return {
      onKey(e) {
        if (/^[a-zA-Z]$/.test(e.key)) api.action('guess', { letter: e.key.toUpperCase() });
        if (e.key === 'Enter') api.action('new');
      },
      onState(s) {
        parts.forEach((p, i) => (p.visible = i < s.wrong.length));
        lost = s.status === 'lost';
        const n = s.mask.length;
        if (n !== wordKey) {
          wordKey = n;
          tiles.clear();
          const size = Math.min(1.1, 7 / n);
          tileMs = s.mask.map((_, i) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(size * 0.9, size * 0.9, 0.2), [side, side, side, side, side, back]);
            m.castShadow = true;
            m.position.set((i - (n - 1) / 2) * size, 2, 0);
            m.rotation.x = Math.PI;
            m.userData.shown = false;
            tiles.add(m);
            return m;
          });
        }
        // une lettre qui vient d'apparaître se retourne ; nouveau mot = tout se recache
        s.mask.forEach((c, i) => {
          const m = tileMs[i];
          if (c && !m.userData.shown) { m.material[4] = new THREE.MeshStandardMaterial({ map: letterTex(c) }); m.userData.shown = true; }
          if (!c && m.userData.shown) m.userData.shown = false;
        });
        let status = `Erreurs : ${s.wrong.length} / ${s.max}`;
        if (s.lastBy && s.status === 'play') status += ` — ${esc(s.lastBy.name)} a proposé ${s.lastBy.letter}`;
        if (s.status === 'won') status = '🎉 Bravo, mot trouvé !';
        if (s.status === 'lost') status = '💀 Pendu ! Le mot est affiché sur les blocs.';
        $('#pd-status').innerHTML = status;
        root.querySelectorAll('.key').forEach((k) => {
          const l = k.dataset.l;
          k.disabled = s.status !== 'play' || s.letters.includes(l) || s.wrong.includes(l);
          k.classList.toggle('good', s.letters.includes(l));
          k.classList.toggle('bad', s.wrong.includes(l));
        });
        $('#pd-new').classList.toggle('hidden', s.status === 'play');
        $('#pd-contrib').innerHTML = s.contrib.map((p) => `<li>${chip(p)}<b>${p.score} lettre${p.score > 1 ? 's' : ''}</b></li>`).join('');
      },
      destroy() { g.destroy(); },
    };
  },
};
