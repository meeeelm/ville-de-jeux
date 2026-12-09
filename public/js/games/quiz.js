// École : quiz multijoueur (culture générale + calcul mental)
import { esc, chip, countdown } from '../util.js';

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box wide">
        <div class="round-head"><span id="qz-index"></span><span id="qz-timer" class="timer"></span></div>
        <div class="question" id="qz-q"></div>
        <div class="choices" id="qz-choices"></div>
        <div class="status" id="qz-status"></div>
        <button class="btn primary" id="qz-start">▶️ Lancer le quiz (10 questions)</button>
        <ol class="scores" id="qz-scores"></ol>
      </div>`;
    const $ = (s) => root.querySelector(s);
    let stopTimer = () => {};
    let myPick = null;
    let lastKey = '';
    $('#qz-start').onclick = () => api.action('start');

    return {
      onKey(e) {
        const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
        if (n >= 0) root.querySelectorAll('#qz-choices .choice')[n]?.click();
      },
      onState(s) {
        const key = `${s.phase}-${s.index}`;
        if (key !== lastKey) { myPick = null; stopTimer(); stopTimer = () => {}; }
        $('#qz-start').classList.toggle('hidden', s.phase === 'play' || s.phase === 'reveal');
        $('#qz-index').textContent = s.phase === 'play' || s.phase === 'reveal' ? `Question ${s.index} / ${s.total}` : '';
        if (s.phase === 'play' && key !== lastKey) stopTimer = countdown($('#qz-timer'), s.remaining);
        if (s.phase !== 'play') $('#qz-timer').textContent = '';
        lastKey = key;

        if (s.phase === 'idle') {
          $('#qz-q').innerHTML = '🏫 Bienvenue en classe !';
          $('#qz-choices').innerHTML = '';
          $('#qz-status').textContent = 'Tout le monde dans le bâtiment joue en même temps. Réponds juste et vite !';
        } else if (s.phase === 'end') {
          const w = s.scores[0];
          $('#qz-q').innerHTML = w ? `🏆 ${esc(w.name)} est premier de la classe !` : 'Fin du quiz';
          $('#qz-choices').innerHTML = '';
          $('#qz-status').textContent = 'Relance une partie quand vous voulez.';
        } else {
          $('#qz-q').textContent = s.round.q;
          const mine = s.answers.find((a) => a.id === api.me.id);
          const picked = s.phase === 'reveal' ? mine?.v : myPick;
          $('#qz-choices').innerHTML = s.round.choices.map((c, i) => {
            let cls = 'choice';
            if (s.phase === 'reveal' && i === s.reveal.answer) cls += ' good';
            else if (s.phase === 'reveal' && i === picked) cls += ' bad';
            else if (i === picked) cls += ' picked';
            const who = s.phase === 'reveal' ? s.answers.filter((a) => a.v === i).map((a) => `<span class="dot" style="background:${a.color}" title="${esc(a.name)}"></span>`).join('') : '';
            return `<button class="btn ${cls}" data-i="${i}" ${s.phase !== 'play' || myPick !== null ? 'disabled' : ''}><b>${i + 1}</b> ${esc(c)} <span class="who">${who}</span></button>`;
          }).join('');
          root.querySelectorAll('#qz-choices .choice').forEach((b) => (b.onclick = () => {
            if (myPick !== null) return;
            myPick = +b.dataset.i;
            api.action('answer', { value: myPick });
            root.querySelectorAll('#qz-choices .choice').forEach((x) => { x.disabled = true; x.classList.toggle('picked', +x.dataset.i === myPick); });
          }));
          if (s.phase === 'play') $('#qz-status').textContent = `${s.answered.length} / ${s.scores.length} ont répondu`;
          else $('#qz-status').innerHTML = mine ? (mine.gain ? `✅ Bonne réponse ! +${mine.gain} points` : '❌ Raté !') : '⏰ Pas de réponse…';
        }
        $('#qz-scores').innerHTML = s.scores.map((p) => `<li>${chip(p)}<b>${p.score} pts</b></li>`).join('');
      },
      destroy() { stopTimer(); },
    };
  },
};
