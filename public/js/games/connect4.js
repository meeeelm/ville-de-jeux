// Chicken Street : Puissance 4 (1 contre 1)
import { esc, chip } from '../util.js';

const ROWS = 6;
const COLS = 7;

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box">
        <div class="versus" id="c4-vs"></div>
        <div class="status" id="c4-status"></div>
        <div class="c4-board" id="c4-board">${Array.from({ length: ROWS * COLS }, (_, i) => `<button class="c4-cell" data-col="${i % COLS}"></button>`).join('')}</div>
        <button class="btn primary" id="c4-reset">Rejouer</button>
      </div>`;
    const cells = [...root.querySelectorAll('.c4-cell')];
    cells.forEach((c) => (c.onclick = () => api.action('play', { cell: +c.dataset.col })));
    root.querySelector('#c4-reset').onclick = () => api.action('reset');
    const COLOR = { A: '#e63946', B: '#ffd60a' };

    return {
      onKey(e) {
        const n = Number(e.key);
        if (n >= 1 && n <= COLS) api.action('play', { cell: n - 1 });
      },
      onState(s) {
        const mine = s.A?.id === api.me.id ? 'A' : s.B?.id === api.me.id ? 'B' : null;
        const side = (seat, p) => `<div class="side ${!s.winner && s.turn === seat && s.A && s.B ? 'turn' : ''}">
          <span class="token" style="background:${COLOR[seat]}"></span>
          ${p ? `${chip(p)} <span class="muted">(${p.wins})</span>` : '<span class="muted">en attente…</span>'}</div>`;
        root.querySelector('#c4-vs').innerHTML = `${side('A', s.A)}<span>VS</span>${side('B', s.B)}`;
        let status;
        if (!s.A || !s.B) status = "En attente d'un 2ᵉ joueur… invite un ami à entrer !";
        else if (s.winner === 'draw') status = 'Match nul 🤝';
        else if (s.winner) status = s.winner === mine ? 'Tu as gagné ! 🎉' : `${esc(s[s.winner].name)} gagne !`;
        else if (!mine) status = `Tu regardes la partie 👀 — au tour de ${esc(s[s.turn].name)}`;
        else status = s.turn === mine ? 'À toi de jouer ! Choisis une colonne.' : "Tour de l'adversaire…";
        root.querySelector('#c4-status').innerHTML = status;
        const canPlay = mine && !s.winner && s.turn === mine && s.A && s.B;
        cells.forEach((c, i) => {
          const v = s.board[i];
          c.innerHTML = v ? `<span class="token ${i === s.last ? 'drop' : ''}" style="background:${COLOR[v]}"></span>` : '';
          c.classList.toggle('win', !!s.line?.includes(i));
          c.disabled = !canPlay;
        });
        root.querySelector('#c4-reset').classList.toggle('hidden', !mine || !s.winner);
      },
    };
  },
};
