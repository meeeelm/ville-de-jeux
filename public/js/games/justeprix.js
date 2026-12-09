// Les Halles du Sud : Le Juste Prix (multijoueur)
import { esc, chip, countdown } from '../util.js';
import { stage, box, cyl, label, sprite, textTexture, sol } from './kit3d.js';

const euros = (n) => `${Number(n).toFixed(2).replace('.', ',')} €`;

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box wide">
        <div class="round-head"><span id="jp-index"></span><span id="jp-timer" class="timer"></span></div>
        <div id="jp-3d"></div>
        <div class="item" id="jp-item"></div>
        <form class="row" id="jp-form">
          <input id="jp-input" type="number" inputmode="decimal" step="0.01" min="0" max="1000" placeholder="Ton prix en €">
          <button class="btn primary">Valider</button>
        </form>
        <div class="status" id="jp-status"></div>
        <ul class="scores" id="jp-answers"></ul>
        <button class="btn primary" id="jp-start">▶️ Lancer une partie (5 articles)</button>
        <p class="muted small">Les prix sont inventés pour le jeu.</p>
        <ol class="scores" id="jp-scores"></ol>
      </div>`;
    const $ = (s) => root.querySelector(s);
    let stopTimer = () => {};
    let lastKey = '';
    let sent = false;
    $('#jp-start').onclick = () => api.action('start');
    // vitrine 3D : l'article tourne sur un présentoir, l'étiquette affiche le prix
    const g = stage($('#jp-3d'), { w: 560, h: 320, bg: '#e8f5e9', cam: [0, 2.6, 6], look: [0, 1.3, 0] });
    g.scene.add(sol(30, 30, '#cfd8dc'));
    for (let i = -2; i <= 2; i++) {
      if (!i) continue;
      const shelf = box(1.8, 2.6, 0.9, '#2e7d32');
      shelf.position.set(i * 2.2, 1.3, -1.6);
      g.scene.add(shelf);
      for (let r = 0; r < 3; r++) {
        const goods = box(1.5, 0.45, 0.4, ['#ffb703', '#e63946', '#8ecae6'][(r + i + 6) % 3]);
        goods.position.set(i * 2.2, 0.45 + r * 0.8, -1.1);
        g.scene.add(goods);
      }
    }
    const stand = cyl(0.9, 1, 0.8, '#43a047', 40);
    stand.position.y = 0.4;
    g.scene.add(stand);
    const product = sprite('🛒', 2.1);
    product.position.y = 1.95;
    g.scene.add(product);
    const tag = label(2.2, 0.7, { bg: '#ffd60a', color: '#1b1b1b', font: '800', px: 150 });
    tag.position.set(0, 0.45, 1.02);
    g.scene.add(tag);
    let shownIcon = '';
    g.onFrame((dt, t) => { product.position.y = 1.95 + Math.sin(t * 2) * 0.08; product.material.rotation = Math.sin(t * 1.5) * 0.15; });
    const show3d = (icon, price) => {
      if (icon !== shownIcon) { shownIcon = icon; product.material.map.dispose(); product.material.map = textTexture(icon); product.material.needsUpdate = true; }
      tag.set(price);
    };
    $('#jp-form').onsubmit = (e) => {
      e.preventDefault();
      const v = parseFloat(String($('#jp-input').value).replace(',', '.'));
      if (!Number.isFinite(v) || sent) return;
      sent = true;
      api.action('answer', { value: v });
      $('#jp-form').classList.add('hidden');
      $('#jp-status').textContent = `Tu as proposé ${euros(v)}. En attente des autres…`;
    };

    return {
      onState(s) {
        const key = `${s.phase}-${s.index}`;
        const changed = key !== lastKey;
        if (changed) { stopTimer(); stopTimer = () => {}; }
        lastKey = key;
        $('#jp-start').classList.toggle('hidden', s.phase === 'play' || s.phase === 'reveal');
        $('#jp-index').textContent = s.phase === 'play' || s.phase === 'reveal' ? `Article ${s.index} / ${s.total}` : '';
        if (s.phase !== 'play') $('#jp-timer').textContent = '';
        if (s.phase === 'play' && changed) {
          sent = false;
          stopTimer = countdown($('#jp-timer'), s.remaining);
          $('#jp-input').value = '';
          $('#jp-form').classList.remove('hidden');
          if (!document.body.classList.contains('touch')) $('#jp-input').focus();
        }
        if (s.phase !== 'play') $('#jp-form').classList.add('hidden');
        if (s.phase === 'play' && s.answered.includes(api.me.id)) $('#jp-form').classList.add('hidden');

        if (s.phase === 'idle' || s.phase === 'end') show3d(s.phase === 'idle' ? '🛒' : '🏆', s.phase === 'idle' ? 'LE JUSTE PRIX' : 'FIN !');
        else show3d(s.round.icon, s.phase === 'reveal' ? euros(s.reveal.price) : '? €');
        if (s.phase === 'idle') {
          $('#jp-item').innerHTML = '🛒 <b>Les Halles du Sud</b><br><small>Devine le prix des articles. Le plus proche gagne !</small>';
          $('#jp-status').textContent = '';
        } else if (s.phase === 'end') {
          const w = s.scores[0];
          $('#jp-item').innerHTML = w ? `🏆 ${esc(w.name)} connaît les prix par cœur !` : 'Partie terminée';
          $('#jp-status').textContent = '';
        } else {
          $('#jp-item').innerHTML = esc(s.round.name);
          if (s.phase === 'play' && !sent && !s.answered.includes(api.me.id)) $('#jp-status').textContent = `${s.answered.length} / ${s.scores.length} ont proposé un prix`;
          if (s.phase === 'reveal') $('#jp-status').innerHTML = `Le juste prix était <b>${euros(s.reveal.price)}</b>`;
        }
        $('#jp-answers').innerHTML = s.phase === 'reveal'
          ? [...s.answers].sort((a, b) => b.gain - a.gain).map((a) => `<li>${chip(a)} ${euros(a.v)}<b>${a.gain ? `+${a.gain}` : ''}</b></li>`).join('')
          : '';
        $('#jp-scores').innerHTML = s.scores.map((p) => `<li>${chip(p)}<b>${p.score} pts</b></li>`).join('');
      },
      destroy() { stopTimer(); g.destroy(); },
    };
  },
};
