// B Caftan : Memory — retrouve les paires en un minimum de coups
import { soloShell, scoreList } from '../util.js';

const CARDS = ['👗', '💍', '👠', '👜', '🧕', '✨', '🪡', '🎀'];

export default {
  create(root, api) {
    const board = soloShell(root, `
      <div class="status" id="mm-status"></div>
      <div class="memory" id="mm-grid"></div>
      <button class="btn primary" id="mm-new">Nouvelle partie</button>`, '🏆 Moins de coups = meilleur');
    const grid = root.querySelector('#mm-grid');
    const status = root.querySelector('#mm-status');
    let cards;
    let open;
    let moves;
    let found;
    let lock;

    function start() {
      const deck = [...CARDS, ...CARDS].sort(() => Math.random() - 0.5);
      cards = deck.map((e) => ({ e, open: false, found: false }));
      open = [];
      moves = 0;
      found = 0;
      lock = false;
      render();
    }
    function render() {
      status.textContent = found === CARDS.length ? `🎉 Bravo ! Terminé en ${moves} coups` : `Coups : ${moves}`;
      grid.innerHTML = cards.map((c, i) => `<button class="card ${c.open || c.found ? 'open' : ''} ${c.found ? 'found' : ''}" data-i="${i}"><span>${c.open || c.found ? c.e : ''}</span></button>`).join('');
      grid.querySelectorAll('.card').forEach((b) => (b.onclick = () => flip(+b.dataset.i)));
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
          setTimeout(() => { a.open = b.open = false; open = []; lock = false; render(); }, 750);
        }
      }
      render();
    }
    root.querySelector('#mm-new').onclick = start;
    start();
    return { onState(s) { board.innerHTML = scoreList(s.scores, { unit: ' coups' }); } };
  },
};
