export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function chip(p) {
  return `<span class="dot" style="background:${p.color}"></span>${esc(p.name)}`;
}

export const isTouch = () => document.body.classList.contains('touch');

// Liste de scores (classement)
export function scoreList(scores, { unit = '', empty = "Aucun score pour l'instant" } = {}) {
  return scores.length
    ? scores.map((r) => `<li>${chip(r)}<b>${r.score}${unit}</b></li>`).join('')
    : `<li class="muted">${empty}</li>`;
}

// Mise en page « jeu solo + classement de la session »
export function soloShell(root, gameHTML, title = '🏆 Meilleurs scores de la session') {
  root.innerHTML = `
    <div class="snake-layout">
      <div class="game-box">${gameHTML}</div>
      <div class="board-col"><h3>${title}</h3><ol class="scores" data-board></ol></div>
    </div>`;
  return root.querySelector('[data-board]');
}

// Petit bip (Simon, etc.)
let actx;
export function beep(freq, dur = 0.18, type = 'sine', vol = 0.15) {
  try {
    actx ??= new AudioContext();
    if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
    o.connect(g).connect(actx.destination);
    o.start();
    o.stop(actx.currentTime + dur);
  } catch { /* pas de son */ }
}

// Compte à rebours local à partir d'un temps restant envoyé par le serveur
export function countdown(el, ms, format = (s) => `⏱️ ${s}s`) {
  const end = Date.now() + ms;
  const tick = () => {
    const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    el.textContent = format(s);
  };
  tick();
  const id = setInterval(tick, 200);
  return () => clearInterval(id);
}
