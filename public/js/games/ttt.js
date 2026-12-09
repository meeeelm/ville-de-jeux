import { esc, chip } from '../util.js';

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box">
        <div class="versus" id="ttt-vs"></div>
        <div class="status" id="ttt-status"></div>
        <div class="ttt-board">${Array.from({ length: 9 }, (_, i) => `<button class="cell" data-i="${i}"></button>`).join('')}</div>
        <button class="btn primary" id="ttt-reset">Rejouer</button>
      </div>`;
    const cells = [...root.querySelectorAll('.cell')];
    cells.forEach((c) => (c.onclick = () => api.action('play', { cell: +c.dataset.i })));
    const resetBtn = root.querySelector('#ttt-reset');
    resetBtn.onclick = () => api.action('reset');

    return {
      onState(s) {
        // le serveur appelle les places A et B ; on les affiche X et O
        const SIGN = { A: 'X', B: 'O' };
        s = { ...s, X: s.A, O: s.B, turn: SIGN[s.turn], winner: SIGN[s.winner] || s.winner, board: s.board.map((c) => SIGN[c] || null) };
        const mySign = s.X?.id === api.me.id ? 'X' : s.O?.id === api.me.id ? 'O' : null;
        const side = (sign, p) => `<div class="side ${!s.winner && s.turn === sign && s.X && s.O ? 'turn' : ''}">
            <b style="color:${sign === 'X' ? '#ff6b6b' : '#4dd4ff'}">${sign}</b>
            ${p ? `${chip(p)} <span class="muted">(${p.wins})</span>` : '<span class="muted">en attente…</span>'}</div>`;
        root.querySelector('#ttt-vs').innerHTML = `${side('X', s.X)}<span>VS</span>${side('O', s.O)}`;

        let status;
        if (!s.X || !s.O) status = "En attente d'un 2ᵉ joueur… invite un ami à entrer !";
        else if (s.winner === 'draw') status = 'Match nul 🤝';
        else if (s.winner) status = s.winner === mySign ? 'Tu as gagné ! 🎉' : `${esc((s.winner === 'X' ? s.X : s.O).name)} gagne !`;
        else if (!mySign) status = `Tu regardes la partie 👀 — au tour de ${esc((s.turn === 'X' ? s.X : s.O).name)}`;
        else status = s.turn === mySign ? 'À toi de jouer !' : "Tour de l'adversaire…";
        root.querySelector('#ttt-status').innerHTML = status;

        cells.forEach((c, i) => {
          c.textContent = s.board[i] || '';
          c.className = `cell ${s.board[i] || ''} ${s.line?.includes(i) ? 'win' : ''}`;
          c.disabled = !mySign || !!s.winner || s.turn !== mySign || !!s.board[i] || !s.X || !s.O;
        });
        resetBtn.classList.toggle('hidden', !mySign || !s.winner);
      },
    };
  },
};
