// L'Ardoise : le Pendu (coopératif)
import { esc, chip } from '../util.js';

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function drawHangman(n) {
  const parts = [
    '<line x1="10" y1="140" x2="110" y2="140"/>',
    '<line x1="30" y1="140" x2="30" y2="10"/><line x1="30" y1="10" x2="85" y2="10"/>',
    '<line x1="85" y1="10" x2="85" y2="28"/>',
    '<circle cx="85" cy="40" r="12"/>',
    '<line x1="85" y1="52" x2="85" y2="92"/>',
    '<line x1="85" y1="62" x2="68" y2="80"/><line x1="85" y1="62" x2="102" y2="80"/>',
    '<line x1="85" y1="92" x2="70" y2="118"/><line x1="85" y1="92" x2="100" y2="118"/>',
  ];
  return `<svg viewBox="0 0 120 150" class="hangman">${parts.slice(0, n).join('')}</svg>`;
}

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box wide chalk">
        <div class="pendu-top"><div id="pd-draw"></div><div><div class="word" id="pd-word"></div><div class="status" id="pd-status"></div></div></div>
        <div class="keyboard" id="pd-keys">${ALPHA.map((l) => `<button class="btn key" data-l="${l}">${l}</button>`).join('')}</div>
        <button class="btn primary" id="pd-new">Nouveau mot</button>
        <ul class="scores" id="pd-contrib"></ul>
      </div>`;
    const $ = (s) => root.querySelector(s);
    root.querySelectorAll('.key').forEach((k) => (k.onclick = () => api.action('guess', { letter: k.dataset.l })));
    $('#pd-new').onclick = () => api.action('new');

    return {
      onKey(e) {
        if (/^[a-zA-Z]$/.test(e.key)) api.action('guess', { letter: e.key.toUpperCase() });
        if (e.key === 'Enter') api.action('new');
      },
      onState(s) {
        $('#pd-draw').innerHTML = drawHangman(s.wrong.length);
        $('#pd-word').innerHTML = s.mask.map((c) => `<span>${c ?? '_'}</span>`).join('');
        let status = `Erreurs : ${s.wrong.length} / ${s.max}`;
        if (s.lastBy && s.status === 'play') status += ` — ${esc(s.lastBy.name)} a proposé ${s.lastBy.letter}`;
        if (s.status === 'won') status = '🎉 Bravo, mot trouvé !';
        if (s.status === 'lost') status = '💀 Pendu ! Le mot était affiché ci-dessus.';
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
    };
  },
};
