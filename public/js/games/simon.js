// Il Gusto : Simon — répète la séquence
import { soloShell, scoreList, beep } from '../util.js';

const PADS = [
  { e: '🍅', c: '#e63946', f: 330 },
  { e: '🧀', c: '#ffd60a', f: 392 },
  { e: '🌿', c: '#2a9d8f', f: 494 },
  { e: '🍝', c: '#f4a261', f: 587 },
];

export default {
  create(root, api) {
    const board = soloShell(root, `
      <div class="status" id="sm-status">Mémorise la séquence puis répète-la</div>
      <div class="simon" id="sm-pads">${PADS.map((p, i) => `<button class="pad" data-i="${i}" style="--c:${p.c}">${p.e}</button>`).join('')}</div>
      <button class="btn primary" id="sm-start">▶️ Jouer</button>`);
    const pads = [...root.querySelectorAll('.pad')];
    const status = root.querySelector('#sm-status');
    const startBtn = root.querySelector('#sm-start');
    let seq = [];
    let pos = 0;
    let listening = false;
    let timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    function flash(i, ms = 350) {
      pads[i].classList.add('lit');
      beep(PADS[i].f, ms / 1000, 'triangle', 0.2);
      later(() => pads[i].classList.remove('lit'), ms);
    }
    function play() {
      listening = false;
      status.textContent = `Regarde bien… (${seq.length})`;
      const gap = Math.max(280, 650 - seq.length * 25);
      seq.forEach((i, k) => later(() => flash(i, gap * 0.7), 500 + k * gap));
      later(() => { listening = true; pos = 0; status.textContent = `À toi ! (${seq.length})`; }, 500 + seq.length * gap);
    }
    function start() {
      timers.forEach(clearTimeout);
      timers = [];
      seq = [Math.floor(Math.random() * 4)];
      startBtn.classList.add('hidden');
      play();
    }
    function press(i) {
      if (!listening) return;
      flash(i, 220);
      if (i !== seq[pos]) {
        listening = false;
        const score = seq.length - 1;
        status.textContent = `Raté ! Séquence de ${score} retenue`;
        beep(140, 0.5, 'sawtooth', 0.15);
        startBtn.classList.remove('hidden');
        startBtn.textContent = '🔁 Rejouer';
        if (score > 0) api.action('score', { score });
        return;
      }
      pos++;
      if (pos === seq.length) {
        listening = false;
        seq.push(Math.floor(Math.random() * 4));
        later(play, 500);
      }
    }
    pads.forEach((p) => p.addEventListener('pointerdown', (e) => { e.preventDefault(); press(+p.dataset.i); }));
    startBtn.onclick = start;
    return {
      onKey(e) {
        const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
        if (n >= 0) press(n);
      },
      onState(s) { board.innerHTML = scoreList(s.scores); },
      destroy() { timers.forEach(clearTimeout); },
    };
  },
};
