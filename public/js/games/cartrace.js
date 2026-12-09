// HDS Cash & Carry : course de chariots (clique le plus vite possible)
import { esc, isTouch } from '../util.js';

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box wide">
        <div class="status" id="cr-status"></div>
        <div class="race" id="cr-race"></div>
        <button class="btn primary big-btn" id="cr-push">🛒 POUSSE !</button>
        <button class="btn primary" id="cr-start">▶️ Lancer une course</button>
      </div>`;
    const $ = (s) => root.querySelector(s);
    let phase = 'idle';
    const push = (e) => { e?.preventDefault(); if (phase === 'race') api.action('click'); };
    $('#cr-push').addEventListener('pointerdown', push);
    $('#cr-start').onclick = () => api.action('start');
    let cdTimer = null;

    return {
      onKey(e) {
        if (e.code === 'Space') {
          e.preventDefault();
          if (e.repeat) return;
          if (phase === 'race') push();
          else if (phase === 'idle' || phase === 'done') api.action('start');
        }
      },
      onState(s) {
        phase = s.phase;
        clearInterval(cdTimer);
        const status = $('#cr-status');
        if (s.phase === 'idle') status.textContent = `Premier à livrer ses packs gagne ! ${isTouch() ? 'Tape sur POUSSE' : 'Clique sur POUSSE ou appuie sur Espace'} le plus vite possible.`;
        else if (s.phase === 'countdown') {
          const end = Date.now() + s.countdown;
          const tick = () => { status.textContent = `Prêts ? ${Math.max(1, Math.ceil((end - Date.now()) / 1000))}…`; };
          tick();
          cdTimer = setInterval(tick, 100);
        } else if (s.phase === 'race') status.textContent = '🚦 GO GO GO !';
        else status.innerHTML = s.winner.id === api.me.id ? '🏆 Tu as livré en premier !' : `🏆 ${esc(s.winner.name)} gagne la course !`;
        $('#cr-race').innerHTML = s.racers.map((r) => {
          const pct = Math.min(100, (r.progress / s.goal) * 100);
          return `<div class="lane"><div class="lane-name"><span class="dot" style="background:${r.color}"></span>${esc(r.name)} ${r.wins ? `🏆${r.wins}` : ''}</div>
            <div class="track"><div class="cart" style="left:calc(${pct}% - ${pct * 0.36}px)">🛒</div><div class="finish">📦</div></div></div>`;
        }).join('');
        $('#cr-push').disabled = s.phase !== 'race';
        $('#cr-start').classList.toggle('hidden', s.phase === 'countdown' || s.phase === 'race');
      },
      destroy() { clearInterval(cdTimer); },
    };
  },
};
