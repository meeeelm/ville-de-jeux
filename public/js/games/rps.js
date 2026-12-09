import { esc, chip } from '../util.js';

const EMOJI = { pierre: '🪨', feuille: '📄', ciseaux: '✂️' };

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box">
        <div class="versus" id="rps-vs"></div>
        <div class="reveal" id="rps-reveal"></div>
        <div class="status" id="rps-status"></div>
        <div class="rps-choices" id="rps-choices">
          ${Object.entries(EMOJI).map(([k, e]) => `<button class="btn" data-c="${k}">${e}<span>${k}</span></button>`).join('')}
        </div>
        <div class="muted" id="rps-queue"></div>
      </div>`;
    const btns = [...root.querySelectorAll('[data-c]')];
    btns.forEach((b) => (b.onclick = () => api.action('pick', { choice: b.dataset.c })));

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

        const reveal = root.querySelector('#rps-reveal');
        if (s.last) {
          const l = s.last;
          reveal.innerHTML = `<div>${EMOJI[l.ca]}<div class="who">${esc(l.a.name)}</div></div>
            <div style="font-size:1.4rem">vs</div>
            <div>${EMOJI[l.cb]}<div class="who">${esc(l.b.name)}</div></div>`;
        } else reveal.innerHTML = '';

        let status;
        const lastTxt = s.last
          ? (s.last.winner ? `${s.last.winner === api.me.id ? 'Tu gagnes la manche ! 🎉' : `${esc((s.last.winner === s.last.a.id ? s.last.a : s.last.b).name)} gagne la manche.`}` : 'Égalité !') + ' '
          : '';
        if (s.duo.length < 2) status = "En attente d'un adversaire… invite un ami à entrer !";
        else if (!inDuo) status = `${lastTxt}Tu es dans la file d'attente 👀`;
        else if (inDuo.picked) status = `${lastTxt}Choix fait ! En attente de l'adversaire…`;
        else status = `${lastTxt}Choisis !${document.body.classList.contains('touch') ? '' : ' (touches 1, 2, 3)'}`;
        root.querySelector('#rps-status').innerHTML = status;

        const canPick = s.duo.length === 2 && inDuo && !inDuo.picked;
        root.querySelector('#rps-choices').classList.toggle('hidden', !inDuo || s.duo.length < 2);
        btns.forEach((b) => (b.disabled = !canPick));
        root.querySelector('#rps-queue').innerHTML = s.waiting.length
          ? `File d'attente : ${s.waiting.map((p) => esc(p.name)).join(', ')}`
          : '';
      },
    };
  },
};
