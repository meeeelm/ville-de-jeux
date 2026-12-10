// Askus : « Qui est le plus… ? » — chacun vote pour un joueur, le plus élu monte sur le podium
import { esc, chip, countdown } from '../util.js';
import { stage, box, cyl, ball, sprite, label, sol, textTexture, THREE } from './kit3d.js';

const CATS = [['general', '🙂 Général'], ['drole', '😂 Drôle'], ['qualites', '⭐ Qualités'], ['futur', '🚀 Dans 10 ans'], ['mix', '🔀 Mélange']];
const CAT_NAME = Object.fromEntries(CATS);

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box wide">
        <div class="round-head"><span id="ak-index"></span><span id="ak-timer" class="timer"></span></div>
        <div id="ak-3d"></div>
        <div class="status" id="ak-status"></div>
        <div class="ak-cats" id="ak-cats">${CATS.map(([id, n]) => `<button class="btn" data-cat="${id}">${n}</button>`).join('')}</div>
        <ol class="scores" id="ak-scores"></ol>
      </div>`;
    const $ = (s) => root.querySelector(s);
    const g = stage($('#ak-3d'), { w: 620, h: 400, bg: '#2b1d3a', cam: [0, 3.6, 8.6], look: [0, 1.9, 0] });
    g.scene.add(sol(30, 30, '#4a2f5e'));
    const wall = box(16, 8, 0.3, '#3b2350');
    wall.position.set(0, 4, -3);
    const screen = label(8, 2.4, { bg: '#120b1c', color: '#ffd166', font: '700', px: 80 });
    screen.position.set(0, 4.6, -2.8);
    g.scene.add(wall, screen);

    // Un pion par joueur présent
    let pawns = new Map();
    let ids = '';
    let phase = 'idle';
    let myVote = null;
    let tally = {};
    let top = null;
    const crown = cyl(0.01, 0.32, 0.4, '#ffd166', 5, { emissive: '#7a5a00', metalness: 0.5 });
    crown.visible = false;
    g.scene.add(crown);

    function buildPawns(list) {
      for (const p of pawns.values()) g.scene.remove(p);
      pawns = new Map();
      const n = list.length;
      list.forEach((pl, i) => {
        const grp = new THREE.Group();
        const ped = cyl(0.55, 0.55, 1, '#e5e7eb');
        ped.scale.y = 0.2;
        ped.position.y = 0.1;
        const body = cyl(0.28, 0.42, 0.9, pl.color);
        const head = ball(0.3, pl.color);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 32), new THREE.MeshBasicMaterial({ color: '#ffd166' }));
        ring.rotation.x = Math.PI / 2;
        ring.visible = false;
        const name = sprite(pl.name + (pl.id === api.me.id ? ' (toi)' : ''), 0.42, { w: 512, h: 96, px: 60 });
        const votes = sprite('', 0.55, { w: 256, h: 128, px: 90, color: '#ffd166' });
        grp.add(ped, body, head, ring, name, votes);
        const ang = n > 1 ? (i / (n - 1) - 0.5) * Math.min(2.4, 0.5 * n) : 0;
        grp.position.set(Math.sin(ang) * 5, 0, 1 - Math.cos(ang) * 5 + 3.2);
        grp.userData = { pick: pl.id, ped, body, head, ring, name, votes };
        g.scene.add(grp);
        pawns.set(pl.id, grp);
      });
    }

    const vote = (id) => {
      if (phase !== 'play' || myVote || id === api.me.id || !pawns.has(id)) return;
      myVote = id;
      api.action('answer', { value: id });
    };
    g.onPick(() => [...pawns.values()], (o) => { if (o) vote(o.userData.pick); });
    g.onFrame((dt, t) => {
      for (const [id, p] of pawns) {
        const u = p.userData;
        const n = phase === 'reveal' ? tally[id] || 0 : 0;
        const h = 0.2 + n * 0.6;
        u.ped.scale.y += (h - u.ped.scale.y) * Math.min(1, dt * 6);
        u.ped.position.y = u.ped.scale.y / 2;
        const base = u.ped.scale.y;
        const hop = myVote === id && phase === 'play' ? Math.abs(Math.sin(t * 6)) * 0.15 : 0;
        u.body.position.y = base + 0.45 + hop;
        u.head.position.y = base + 1.2 + hop;
        u.name.position.y = base + 2.15;
        u.votes.position.y = base + 2.65;
        u.ring.position.y = base + 0.05;
        u.ring.visible = myVote === id && phase === 'play';
        if (id === top) crown.position.set(p.position.x, base + 1.65, p.position.z);
      }
      crown.rotation.y += dt * 2;
    });

    root.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => api.action('start', { category: b.dataset.cat })));
    let stopTimer = () => {};
    let lastKey = '';

    return {
      onState(s) {
        const key = `${s.phase}-${s.index}`;
        if (key !== lastKey) { myVote = null; stopTimer(); stopTimer = () => {}; }
        phase = s.phase;
        const list = s.present || [];
        const k = list.map((p) => p.id).join();
        if (k !== ids) { ids = k; buildPawns(list); }

        const playing = s.phase === 'play' || s.phase === 'reveal';
        $('#ak-cats').classList.toggle('hidden', playing);
        $('#ak-index').textContent = playing ? `${CAT_NAME[s.round?.cat] || ''} · Question ${s.index} / ${s.total}` : '';
        if (s.phase === 'play' && key !== lastKey) stopTimer = countdown($('#ak-timer'), s.remaining);
        if (s.phase !== 'play') $('#ak-timer').textContent = '';
        lastKey = key;

        tally = {};
        (s.reveal?.tally || []).forEach((v) => (tally[v.id] = v.n));
        top = s.phase === 'reveal' ? s.reveal?.tally?.[0]?.id ?? null : null;
        crown.visible = !!top && pawns.has(top);
        for (const [id, p] of pawns) {
          const txt = tally[id] ? `${tally[id]} vote${tally[id] > 1 ? 's' : ''}` : '';
          const m = p.userData.votes.material;
          if (m.userData.txt === txt) continue;
          m.map?.dispose();
          m.map = textTexture(txt, { w: 256, h: 128, px: 90, color: '#ffd166' });
          m.userData.txt = txt;
          m.needsUpdate = true;
        }

        if (!playing) {
          const w = s.scores[0];
          screen.set(s.phase === 'end' && w?.score ? `👑 ${w.name}\nle plus élu de la partie !` : 'Qui est le plus… ?');
          $('#ak-status').textContent = list.length < 3
            ? 'Il faut au moins 3 joueurs dans le bâtiment pour bien jouer. Choisis un type de questions :'
            : 'Choisis un type de questions pour lancer 10 questions :';
        } else {
          screen.set(s.round.q);
          if (s.phase === 'play') {
            $('#ak-status').textContent = myVote
              ? `Vote envoyé ✅ (${s.answered.length} / ${list.length})`
              : `Touche le joueur qui correspond le mieux ! (${s.answered.length} / ${list.length} ont voté)`;
          } else {
            const name = (id) => list.find((p) => p.id === id)?.name || s.scores.find((p) => p.id === id)?.name || '?';
            $('#ak-status').innerHTML = top
              ? `👑 <b>${esc(name(top))}</b> avec ${tally[top]} vote${tally[top] > 1 ? 's' : ''}<br><small>${s.answers.map((a) => `${esc(a.name)} → ${esc(name(a.v))}`).join(' · ')}</small>`
              : 'Personne n’a voté…';
          }
        }
        $('#ak-scores').innerHTML = s.scores.filter((p) => p.score).map((p) => `<li>${chip(p)}<b>${p.score} 🗳️</b></li>`).join('');
      },
      destroy() { stopTimer(); g.destroy(); },
    };
  },
};
