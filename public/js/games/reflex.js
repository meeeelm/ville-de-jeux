import { esc, chip } from '../util.js';

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box">
        <div class="reflex-zone idle" id="rx-zone"></div>
        <button class="btn primary" id="rx-start">Lancer une manche</button>
        <ul class="scores" id="rx-scores"></ul>
      </div>`;
    const zone = root.querySelector('#rx-zone');
    const startBtn = root.querySelector('#rx-start');
    let phase = 'idle';
    let clicked = false;

    const click = () => {
      if ((phase === 'wait' || phase === 'go') && !clicked) {
        clicked = true;
        api.action('click');
      }
    };
    zone.addEventListener('pointerdown', click);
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
        zone.className = `reflex-zone ${s.phase}`;
        const iFalse = s.falseStarts.some((p) => p.id === api.me.id);
        let html;
        if (s.phase === 'idle') html = `Prêt ?<small>Lance une manche${document.body.classList.contains('touch') ? '' : ' (ou Espace)'}. Tout le monde dans le bâtiment joue !</small>`;
        else if (s.phase === 'wait') html = iFalse ? '😬 Trop tôt !<small>Tu es éliminé·e pour cette manche</small>' : 'Attends le vert…';
        else if (s.phase === 'go') html = iFalse ? '😬 Trop tôt !' : 'CLIQUE !';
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
    };
  },
};
