import { esc, chip } from '../util.js';
import { stage, box, cyl, ball } from './kit3d.js';

const LIGHT = { idle: '#6c757d', wait: '#e63946', go: '#2ecc71', done: '#ffd60a' };

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box">
        <div class="status reflex-text" id="rx-zone"></div>
        <div id="rx-3d"></div>
        <button class="btn primary" id="rx-start">Lancer une manche</button>
        <ul class="scores" id="rx-scores"></ul>
      </div>`;
    const zone = root.querySelector('#rx-zone');
    const startBtn = root.querySelector('#rx-start');
    const g = stage(root.querySelector('#rx-3d'), { w: 420, h: 340, bg: '#111827', cam: [0, 4.2, 6.5], look: [0, 1, 0] });
    const desk = box(6, 0.5, 3.5, '#374151');
    desk.position.y = -0.25;
    const ped = cyl(1.4, 1.6, 0.6, '#1f2937');
    ped.position.y = 0.3;
    const btn = cyl(1.1, 1.1, 0.5, LIGHT.idle, 40, { roughness: 0.25, emissive: '#000' });
    btn.position.y = 0.8;
    // feu de signalisation
    const pole = box(0.25, 3, 0.25, '#4b5563');
    pole.position.set(-2.4, 1.5, -1);
    const lamps = ['#e63946', '#2ecc71'].map((c, i) => {
      const l = ball(0.32, c, { emissive: c, emissiveIntensity: 0 });
      l.position.set(-2.4, 3.3 - i * 0.75, -0.8);
      return l;
    });
    const housing = box(0.9, 1.7, 0.5, '#111');
    housing.position.set(-2.4, 2.95, -1.05);
    g.scene.add(desk, ped, btn, pole, housing, ...lamps);
    let phase = 'idle';
    let clicked = false;
    let press = 0;
    g.onFrame((dt, t) => {
      press -= dt;
      btn.position.y = press > 0 ? 0.62 : 0.8;
      const c = LIGHT[phase];
      btn.material.color.set(c);
      btn.material.emissive.set(phase === 'go' ? c : '#000');
      btn.material.emissiveIntensity = phase === 'go' ? 0.6 + Math.sin(t * 20) * 0.3 : 0;
      lamps[0].material.emissiveIntensity = phase === 'wait' ? 1.2 : 0;
      lamps[1].material.emissiveIntensity = phase === 'go' ? 1.5 : 0;
    });

    const click = () => {
      press = 0.15;
      if ((phase === 'wait' || phase === 'go') && !clicked) {
        clicked = true;
        api.action('click');
      }
    };
    g.canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); click(); });
    startBtn.onclick = () => api.action('start');

    return {
      onKey(e) {
        if (e.code === 'Space') {
          e.preventDefault();
          if (phase === 'idle' || phase === 'done') api.action('start');
          else click();
        }
      },
      onState(s) {
        if (s.phase === 'wait' && phase !== 'wait') clicked = false;
        phase = s.phase;
        const iFalse = s.falseStarts.some((p) => p.id === api.me.id);
        let html;
        if (s.phase === 'idle') html = `Prêt ?<small>Lance une manche${document.body.classList.contains('touch') ? '' : ' (ou Espace)'}, puis appuie sur le gros bouton dès qu'il passe au vert. Tout le monde dans le bâtiment joue !</small>`;
        else if (s.phase === 'wait') html = iFalse ? '😬 Trop tôt !<small>Tu es éliminé·e pour cette manche</small>' : 'Attends le vert…';
        else if (s.phase === 'go') html = iFalse ? '😬 Trop tôt !' : 'APPUIE !';
        else if (s.winner) {
          const me = s.winner.id === api.me.id;
          html = `${me ? '🏆 Tu gagnes !' : `🏆 ${esc(s.winner.name)} gagne !`}<small>${s.time} ms</small>`;
        } else html = 'Tout le monde est parti trop tôt 😅<small>Relance une manche</small>';
        if (s.phase === 'done' && s.falseStarts.length) {
          html += `<small>Faux départ : ${s.falseStarts.map((p) => esc(p.name)).join(', ')}</small>`;
        }
        zone.innerHTML = html;
        startBtn.disabled = s.phase === 'wait' || s.phase === 'go';
        root.querySelector('#rx-scores').innerHTML = s.scores
          .map((p) => `<li>${chip(p)}<b>${p.score} 🏆</b></li>`)
          .join('');
      },
      destroy() { g.destroy(); },
    };
  },
};
