// Tasty Crousty : attrape les tenders (tape-taupe)
import { soloShell, scoreList } from '../util.js';

const DURATION = 30;

export default {
  create(root, api) {
    const board = soloShell(root, `
      <div class="status" id="wh-status">Tape les 🍗, évite les 🌶️ !</div>
      <div class="whack" id="wh-grid">${Array.from({ length: 9 }, (_, i) => `<button class="hole" data-i="${i}"></button>`).join('')}</div>
      <button class="btn primary" id="wh-start">▶️ Jouer (30 s)</button>`);
    const holes = [...root.querySelectorAll('.hole')];
    const status = root.querySelector('#wh-status');
    const startBtn = root.querySelector('#wh-start');
    let st = null;
    let timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const clear = () => { timers.forEach(clearTimeout); timers = []; };

    function start() {
      clear();
      st = { score: 0, end: Date.now() + DURATION * 1000, items: Array(9).fill(null) };
      startBtn.classList.add('hidden');
      spawn();
      tick();
    }
    function tick() {
      if (!st) return;
      const left = Math.ceil((st.end - Date.now()) / 1000);
      if (left <= 0) return finish();
      status.textContent = `🍗 ${st.score}   ⏱️ ${left}s`;
      later(tick, 200);
    }
    function spawn() {
      if (!st) return;
      const free = st.items.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      if (free.length) {
        const i = free[Math.floor(Math.random() * free.length)];
        const bad = Math.random() < 0.22;
        st.items[i] = bad ? 'bad' : 'good';
        render();
        const life = Math.max(550, 1000 - (DURATION * 1000 - (st.end - Date.now())) / 40);
        later(() => { if (st && st.items[i]) { st.items[i] = null; render(); } }, life);
      }
      const elapsed = DURATION - (st.end - Date.now()) / 1000;
      later(spawn, Math.max(300, 750 - elapsed * 15));
    }
    function render() {
      holes.forEach((h, i) => {
        const v = st?.items[i];
        h.innerHTML = v ? `<span class="pop">${v === 'bad' ? '🌶️' : '🍗'}</span>` : '';
      });
    }
    function finish() {
      const score = st.score;
      st = null;
      clear();
      render();
      status.textContent = `Fin ! ${score} tenders 🍗`;
      startBtn.classList.remove('hidden');
      startBtn.textContent = '🔁 Rejouer';
      if (score > 0) api.action('score', { score });
    }
    holes.forEach((h, i) => h.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!st || !st.items[i]) return;
      st.score = Math.max(0, st.score + (st.items[i] === 'bad' ? -3 : 1));
      h.classList.add(st.items[i] === 'bad' ? 'ouch' : 'hit');
      setTimeout(() => h.classList.remove('hit', 'ouch'), 200);
      st.items[i] = null;
      render();
    }));
    startBtn.onclick = start;
    return {
      onState(s) { board.innerHTML = scoreList(s.scores, { unit: ' 🍗' }); },
      destroy() { clear(); st = null; },
    };
  },
};
