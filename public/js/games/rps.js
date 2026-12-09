import { esc, chip, isTouch } from '../util.js';
import { stage, box, sprite, textTexture, THREE } from './kit3d.js';

const KEYS = ['pierre', 'feuille', 'ciseaux'];

function model(k) {
  const g = new THREE.Group();
  if (k === 'pierre') {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6, 0), new THREE.MeshStandardMaterial({ color: '#8d8d8d', roughness: 0.9, flatShading: true }));
    m.castShadow = true;
    m.scale.y = 0.8;
    g.add(m);
  } else if (k === 'feuille') {
    const m = box(1, 0.04, 1.3, '#fdfdfd');
    m.rotation.z = 0.15;
    for (let i = 0; i < 5; i++) { const l = box(0.7, 0.045, 0.03, '#9bb7d4'); l.position.set(0, 0, -0.4 + i * 0.2); m.add(l); }
    g.add(m);
  } else {
    for (const r of [1, -1]) {
      const blade = box(1.3, 0.06, 0.14, '#ced4da', { metalness: 0.8, roughness: 0.2 });
      blade.rotation.y = r * 0.35;
      blade.position.x = 0.3;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 20), new THREE.MeshStandardMaterial({ color: r > 0 ? '#e63946' : '#1d4ed8' }));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-0.45, 0, r * 0.28);
      g.add(blade, ring);
    }
  }
  return g;
}

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box">
        <div class="versus" id="rps-vs"></div>
        <div class="status" id="rps-status"></div>
        <div id="rps-3d"></div>
        <div class="muted" id="rps-queue"></div>
      </div>`;
    const g = stage(root.querySelector('#rps-3d'), { w: 440, h: 360, bg: '#22223b', cam: [0, 5.5, 6.5], look: [0, 0.6, 0] });
    const table = box(8, 0.4, 5, '#4a4e69');
    table.position.y = -0.2;
    g.scene.add(table);
    // les 3 choix sur la table (cliquables)
    const choices = KEYS.map((k, i) => {
      const m = model(k);
      m.position.set((i - 1) * 2.4, 0.6, 1.2);
      m.userData.pick = k;
      const lbl = sprite(`${i + 1}. ${k}`, 0.45, { w: 512, h: 128, color: '#f2e9e4' });
      lbl.position.set((i - 1) * 2.4, 0.25, 2.1);
      m.userData.lbl = lbl;
      g.scene.add(m, lbl);
      return m;
    });
    // la révélation : un objet de chaque côté
    const reveal = { a: null, b: null, t: 0 };
    const names = [sprite('', 0.5, { w: 512, h: 128 }), sprite('', 0.5, { w: 512, h: 128 })];
    names.forEach((n, i) => { n.position.set(i ? 2 : -2, 2.6, -1); g.scene.add(n); });
    let canPick = false;
    g.onPick(() => choices, (o) => { if (o && canPick) api.action('pick', { choice: o.userData.pick }); });
    g.onFrame((dt, t) => {
      choices.forEach((c, i) => {
        c.visible = c.userData.lbl.visible = canPick;
        c.position.y = 0.6 + Math.sin(t * 3 + i) * 0.12;
        c.rotation.y += dt * 0.8;
      });
      reveal.t = Math.min(1, reveal.t + dt * 2.5);
      const k = 1 - (1 - reveal.t) ** 3;
      if (reveal.a) { reveal.a.position.set(-4 + 2.6 * k, 1.4, -1); reveal.a.rotation.y = t; }
      if (reveal.b) { reveal.b.position.set(4 - 2.6 * k, 1.4, -1); reveal.b.rotation.y = -t; }
    });
    let lastShown = null;

    return {
      onKey(e) {
        const map = { Digit1: 'pierre', Digit2: 'feuille', Digit3: 'ciseaux' };
        if (map[e.code]) api.action('pick', { choice: map[e.code] });
      },
      onState(s) {
        const inDuo = s.duo.find((p) => p.id === api.me.id);
        root.querySelector('#rps-vs').innerHTML = s.duo.length === 2
          ? s.duo.map((p) => `<div class="side">${chip(p)} <b>${p.score}</b>${p.picked ? ' ✅' : ''}</div>`).join('<span>VS</span>')
          : '';

        const key = s.last ? `${s.last.a.id}${s.last.ca}${s.last.b.id}${s.last.cb}${s.last.winner}${s.duo.map((p) => p.score).join()}` : null;
        if (key !== lastShown) {
          lastShown = key;
          [reveal.a, reveal.b].forEach((m) => m && g.scene.remove(m));
          reveal.a = reveal.b = null;
          names.forEach((n) => (n.visible = false));
          if (s.last) {
            reveal.a = model(s.last.ca);
            reveal.b = model(s.last.cb);
            reveal.a.scale.setScalar(1.4);
            reveal.b.scale.setScalar(1.4);
            reveal.t = 0;
            g.scene.add(reveal.a, reveal.b);
            [s.last.a, s.last.b].forEach((p, i) => {
              const win = s.last.winner === p.id;
              names[i].material.map.dispose();
              names[i].material.map = textTexture(`${win ? '🏆 ' : ''}${p.name}`, { w: 512, h: 128, color: win ? '#ffd60a' : '#fff' });
              names[i].visible = true;
            });
          }
        }

        let status;
        const lastTxt = s.last
          ? (s.last.winner ? `${s.last.winner === api.me.id ? 'Tu gagnes la manche ! 🎉' : `${esc((s.last.winner === s.last.a.id ? s.last.a : s.last.b).name)} gagne la manche.`}` : 'Égalité !') + ' '
          : '';
        if (s.duo.length < 2) status = "En attente d'un adversaire… invite un ami à entrer !";
        else if (!inDuo) status = `${lastTxt}Tu es dans la file d'attente 👀`;
        else if (inDuo.picked) status = `${lastTxt}Choix fait ! En attente de l'adversaire…`;
        else status = `${lastTxt}Choisis en touchant un objet !${isTouch() ? '' : ' (ou touches 1, 2, 3)'}`;
        root.querySelector('#rps-status').innerHTML = status;

        canPick = !!(s.duo.length === 2 && inDuo && !inDuo.picked);
        root.querySelector('#rps-queue').innerHTML = s.waiting.length
          ? `File d'attente : ${s.waiting.map((p) => esc(p.name)).join(', ')}`
          : '';
      },
      destroy() { g.destroy(); },
    };
  },
};
