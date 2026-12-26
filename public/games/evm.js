// Screens for Everyone Vs. Mike. See server/games/evm.js for the rules.
//
// The big screen (the host's TV) shows the board, the cast and what's happening. Phones are
// controllers: each mini-game puts its buttons there. Skill games (tapping, reactions, memory,
// stop-the-clock) run on the phone itself inside #evm-stage and send one result back.
window.GameViews = window.GameViews || {};

(() => {
  // ---------- characters (all original art, drawn as SVG) ----------

  const SKIN = ['#f6c9a0', '#e8b088', '#c98d62', '#8d5a3b', '#f3d2b3', '#b9774f'];
  // The six looks a crowd player can pick: hair color, shirt color, and one extra.
  const LOOKS = [
    { hair: '#5b3a1a', shirt: '#9bc53d', extra: 'glasses' },
    { hair: '#1d1d1d', shirt: '#e56b6f', extra: 'freckles' },
    { hair: '#d99a2b', shirt: '#6d9dc5', extra: 'tooth' },
    { hair: '#a23b1c', shirt: '#b08bd9', extra: 'bandage' },
    { hair: '#3d2a55', shirt: '#f2a65a', extra: 'glasses' },
    { hair: '#7a7a7a', shirt: '#5fb49c', extra: 'tooth' },
  ];

  const O = 'stroke="#1b1638" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

  // Mike: huge shoulders, tank top, headband, and a serious mustache.
  function mike(size = 120, pose = '') {
    return `<svg class="evm-char evm-mike ${pose}" viewBox="0 0 140 150" width="${size}" height="${(size * 150) / 140}" aria-label="Mike">
      <ellipse cx="70" cy="144" rx="44" ry="5" fill="#0003"/>
      <rect x="50" y="112" width="16" height="28" rx="6" fill="#2b3a67" ${O}/><rect x="74" y="112" width="16" height="28" rx="6" fill="#2b3a67" ${O}/>
      <rect x="44" y="134" width="24" height="10" rx="5" fill="#fff" ${O}/><rect x="72" y="134" width="24" height="10" rx="5" fill="#fff" ${O}/>
      <g class="arm-l"><path d="M34 66 Q8 62 10 36 Q12 24 24 26 Q34 30 30 44 Q40 46 44 58 Z" fill="#e8b088" ${O}/><circle cx="20" cy="24" r="10" fill="#e8b088" ${O}/></g>
      <g class="arm-r"><path d="M106 66 Q132 62 130 36 Q128 24 116 26 Q106 30 110 44 Q100 46 96 58 Z" fill="#e8b088" ${O}/><circle cx="120" cy="24" r="10" fill="#e8b088" ${O}/></g>
      <path d="M30 62 Q70 46 110 62 L98 118 Q70 126 42 118 Z" fill="#1e88e5" ${O}/>
      <path d="M52 60 Q70 76 88 60" fill="#e8b088" ${O}/>
      <path d="M58 86 l12 -8 12 8 -4 14 h-16 z" fill="#ffd23f" ${O}/>
      <circle cx="70" cy="38" r="24" fill="#e8b088" ${O}/>
      <path d="M46 34 Q70 6 94 34 Q94 22 82 14 Q70 8 58 14 Q46 22 46 34 Z" fill="#3b2412" ${O}/>
      <rect x="45" y="26" width="50" height="8" rx="4" fill="#2ec4b6" ${O}/>
      <path d="M54 34 l12 3 M86 34 l-12 3" ${O} fill="none" stroke-width="4"/>
      <circle cx="60" cy="41" r="3" fill="#1b1638"/><circle cx="80" cy="41" r="3" fill="#1b1638"/>
      <path d="M70 47 Q52 44 44 54 Q56 60 70 52 Q84 60 96 54 Q88 44 70 47 Z" fill="#3b2412" ${O}/>
      <path d="M62 57 Q70 62 78 57" fill="none" ${O}/>
      ${frankie()}
    </svg>`;
  }

  // Frankie: Mike's son and number one sidekick, a baby in a crown who sits on Mike's shoulder.
  function frankie() {
    return `<g class="frankie" transform="translate(107 31)">
      <path d="M-7 12 Q-9 26 0 26 Q9 26 7 12 Z" fill="#fff" stroke="#1b1638" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M-5 24 q-4 5 -8 3 M5 24 q4 5 8 3" fill="none" stroke="#1b1638" stroke-width="5.5" stroke-linecap="round"/><path d="M-5 24 q-4 5 -8 3 M5 24 q4 5 8 3" fill="none" stroke="#f6c9a0" stroke-width="3" stroke-linecap="round"/>
      <path d="M-7 15 q-6 0 -8 -5 M7 15 q6 0 8 -5" fill="none" stroke="#1b1638" stroke-width="5" stroke-linecap="round"/><path d="M-7 15 q-6 0 -8 -5 M7 15 q6 0 8 -5" fill="none" stroke="#f6c9a0" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="0" cy="2" r="11" fill="#f6c9a0" stroke="#1b1638" stroke-width="2.5"/>
      <path d="M-4 -8 q4 -4 8 0" fill="none" stroke="#8a5a2b" stroke-width="2" stroke-linecap="round"/>
      <circle cx="-4" cy="2" r="1.7" fill="#1b1638"/><circle cx="4" cy="2" r="1.7" fill="#1b1638"/>
      <circle cx="-7" cy="6" r="2.2" fill="#ff9b8a99"/><circle cx="7" cy="6" r="2.2" fill="#ff9b8a99"/>
      <path d="M-3 6 q3 3.5 6 0 z" fill="#fff" stroke="#1b1638" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M-9 -8 l1 -10 5 5 3 -7 3 7 5 -5 1 10 z" fill="#ffd23f" stroke="#1b1638" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="0" cy="-11" r="1.4" fill="#ff5d5d"/>
    </g>`;
  }

  // River: Mike's tiny sidekick. He never stops jumping (the bounce is in the stylesheet).
  function river(size = 46) {
    return `<svg class="evm-char evm-river" viewBox="0 0 60 80" width="${size}" height="${(size * 80) / 60}" aria-label="River">
      <rect x="20" y="58" width="8" height="14" rx="4" fill="#3a4a8a" ${O}/><rect x="32" y="58" width="8" height="14" rx="4" fill="#3a4a8a" ${O}/>
      <path d="M16 44 L4 30 M44 44 L56 30" fill="none" ${O} stroke-width="5" stroke="#1b1638"/><path d="M16 44 L4 30 M44 44 L56 30" fill="none" stroke="#f0c8a0" stroke-width="3" stroke-linecap="round"/>
      <rect x="15" y="38" width="30" height="24" rx="9" fill="#2f66d0" ${O}/>
      <path d="M16.5 47 h27 v5 h-27 z M17 55.5 h26 v4 q-13 3 -26 0 z" fill="#1b2a5c"/>
      <rect x="15" y="38" width="30" height="24" rx="9" fill="none" ${O}/>
      <path d="M22 38 l8 7 8 -7 3 3 -11 9 -11 -9 z" fill="#cdb88a" ${O} stroke-width="2.5"/>
      <circle cx="30" cy="24" r="17" fill="#f0c8a0" ${O}/>
      <path d="M12 29 Q9 4 30 4 Q51 4 48 29 L43.5 29 L43.5 19.5 Q30 17 16.5 19.5 L16.5 29 Z" fill="#17131f" ${O}/>
      <circle cx="24" cy="27" r="2.4" fill="#1b1638"/><circle cx="36" cy="27" r="2.4" fill="#1b1638"/>
      <circle cx="19" cy="32" r="3" fill="#ff9b8a88"/><circle cx="41" cy="32" r="3" fill="#ff9b8a88"/>
      <path d="M24 33 Q30 40 36 33 Z" fill="#fff" ${O} stroke-width="2.5"/>
    </svg>`;
  }

  // Everyone else: scrawny, worried, and a bit whiffy.
  function crowd(avatar, size = 70) {
    const av = avatar || { g: 'boy', a: 0 };
    const look = LOOKS[av.a] || LOOKS[0];
    const skin = SKIN[av.a % SKIN.length];
    const girl = av.g === 'girl';
    const style = av.a % 3;
    const hair = girl
      ? [
          `<circle cx="14" cy="30" r="8" fill="${look.hair}" ${O}/><circle cx="66" cy="30" r="8" fill="${look.hair}" ${O}/><path d="M20 34 Q20 10 40 10 Q60 10 60 34 Q50 20 40 22 Q30 20 20 34 Z" fill="${look.hair}" ${O}/>`,
          `<path d="M18 62 Q12 20 40 10 Q68 20 62 62 L54 60 Q58 30 40 24 Q22 30 26 60 Z" fill="${look.hair}" ${O}/>`,
          `<circle cx="40" cy="8" r="8" fill="${look.hair}" ${O}/><path d="M20 34 Q20 12 40 12 Q60 12 60 34 Q50 22 40 24 Q30 22 20 34 Z" fill="${look.hair}" ${O}/>`,
        ][style]
      : [
          `<path d="M20 32 Q22 10 40 10 Q58 10 60 32 Q50 18 40 22 Q30 18 20 32 Z" fill="${look.hair}" ${O}/>`,
          `<path d="M22 28 l4 -14 6 8 5 -12 5 12 6 -9 4 12 6 3 Q50 20 40 22 Q30 20 22 28 Z" fill="${look.hair}" ${O}/>`,
          `<path d="M20 30 Q22 14 40 12 Q52 12 58 22 L64 20 62 30 Q50 22 40 24 Q30 22 20 30 Z" fill="${look.hair}" ${O}/>`,
        ][style];
    const extra = {
      glasses: `<circle cx="32" cy="36" r="6.5" fill="#fff8" ${O} stroke-width="2.5"/><circle cx="48" cy="36" r="6.5" fill="#fff8" ${O} stroke-width="2.5"/><path d="M38.5 36 h3" ${O} stroke-width="2.5"/>`,
      freckles: `<g fill="#9a5b3c"><circle cx="27" cy="43" r="1.2"/><circle cx="31" cy="45" r="1.2"/><circle cx="49" cy="45" r="1.2"/><circle cx="53" cy="43" r="1.2"/></g>`,
      tooth: `<rect x="37" y="48" width="5" height="5" rx="1" fill="#fff" stroke="#1b1638" stroke-width="1.5"/>`,
      bandage: `<rect x="47" y="24" width="12" height="5" rx="2.5" fill="#f7e1c0" stroke="#1b1638" stroke-width="1.5" transform="rotate(20 53 26)"/>`,
    }[look.extra];
    return `<svg class="evm-char evm-crowdie" viewBox="0 0 80 120" width="${size}" height="${(size * 120) / 80}">
      <ellipse cx="40" cy="115" rx="20" ry="4" fill="#0003"/>
      <g class="stink" fill="none" stroke="#7fbf3f" stroke-width="3" stroke-linecap="round"><path d="M8 26 q-5 -6 0 -12 q5 -6 0 -12"/><path d="M72 30 q5 -6 0 -12 q-5 -6 0 -12"/></g>
      <g class="fly"><ellipse cx="68" cy="44" rx="3" ry="2" fill="#1b1638"/><ellipse cx="66" cy="41" rx="3" ry="1.6" fill="#fff9" stroke="#1b1638" stroke-width="0.8"/></g>
      <path d="M34 96 v16 M46 96 v16" ${O} stroke-width="5"/>
      <path d="M28 112 h10 M42 112 h10" ${O} stroke-width="6"/>
      <path d="M30 66 Q18 78 22 92 M50 66 Q62 78 58 92" fill="none" ${O} stroke-width="5"/>
      <path d="M30 66 Q18 78 22 92 M50 66 Q62 78 58 92" fill="none" stroke="${skin}" stroke-width="2.5" stroke-linecap="round"/>
      ${girl ? `<path d="M31 62 h18 l7 36 h-32 z" fill="${look.shirt}" ${O}/>` : `<rect x="30" y="62" width="20" height="36" rx="6" fill="${look.shirt}" ${O}/>`}
      <path d="M36 74 q4 3 8 0" fill="none" stroke="#0004" stroke-width="2"/>
      <circle cx="40" cy="36" r="20" fill="${skin}" ${O}/>
      ${hair}
      <path d="M27 29 l8 -2 M53 29 l-8 -2" ${O} stroke-width="2.5" fill="none"/>
      <circle cx="32" cy="36" r="2.6" fill="#1b1638"/><circle cx="48" cy="36" r="2.6" fill="#1b1638"/>
      <path d="M34 49 q3 -3 6 0 q3 3 6 0" fill="none" ${O} stroke-width="2.5"/>
      ${extra}
      <path d="M60 28 q2 4 0 6 q-2 -2 0 -6" fill="#7fd3ff" stroke="#1b1638" stroke-width="1"/>
    </svg>`;
  }

  // Mike in costume: some other creature, still wearing his headband and mustache.
  // (x, y) is where the face sits on the emoji, in percent.
  function mikeAs(emoji, x, y) {
    return `<span class="mike-as"><span class="creature">${emoji}</span><svg class="face" viewBox="0 0 60 40" style="left:${x}%;top:${y}%">
      <rect x="6" y="2" width="48" height="9" rx="4.5" fill="#2ec4b6" stroke="#1b1638" stroke-width="3"/>
      <path d="M30 22 Q14 18 6 29 Q18 36 30 27 Q42 36 54 29 Q46 18 30 22 Z" fill="#3b2412" stroke="#1b1638" stroke-width="3" stroke-linejoin="round"/></svg></span>`;
  }
  const SHARK_MIKE = () => mikeAs('🦈', 30, 38);
  const REX_MIKE = () => mikeAs('🦖', 36, 30);

  // ---------- small helpers ----------

  const sendAttr = (who, action, payload) =>
    who === 'host'
      ? `data-send="host" data-type="game" data-payload='${JSON.stringify({ action, payload })}'`
      : `data-send="player" data-vibrate="1" data-payload='${JSON.stringify({ action, payload })}'`;
  const DICE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const RPS = [
    ['rock', '✊', 'Rock'],
    ['paper', '✋', 'Paper'],
    ['scissors', '✌️', 'Scissors'],
  ];
  const SIMON = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4'];

  const oneName = (v) => (v.one ? v.one.name : 'Mike');
  const sideName = (v, side) => (side === 'one' ? oneName(v) : 'Everyone');
  const castOne = (v) => v.cast.find((c) => c.one);
  const castCrowd = (v) => v.cast.filter((c) => !c.one);

  // What this phone is doing inside the current round (reset when the round changes).
  let L = { n: null };
  let cur = null; // { v, ctx } of the last render, for the stage loop
  let gear = false; // big screen: host controls open?
  let picker = false; // phone: character picker open?
  const local = (v) => {
    const n = v.round ? `${v.raceNo}:${v.round.n}` : null;
    if (L.n !== n) L = { n };
    return L;
  };

  // ---------- the board ----------

  // The board: a long winding candy road. Squares are face down ("?") until someone lands on them.
  const CANDY = ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#1982c4', '#b266ff'];
  const SWEETS = ['🍭', '🍬', '🍩', '🧁', '🍪', '🍫', '🌈', '🍦'];
  function board(v) {
    const b = v.board;
    if (!b) return '';
    const W = 1600;
    const cols = 7;
    const rows = Math.ceil(b.length / cols);
    const dy = 150;
    const H = rows * dy + 110;
    const at = (i) => {
      const row = Math.floor(i / cols);
      const k = i % cols;
      const col = row % 2 ? cols - 1 - k : k;
      return [130 + col * ((W - 260) / (cols - 1)), 150 + row * dy + Math.sin(col * 1.1 + row * 2) * 34];
    };
    const pts = b.map((_, i) => at(i));
    // A smooth road through every square (each bend swings wide, like a real board).
    let road = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const turn = Math.floor((i - 1) / cols) !== Math.floor(i / cols);
      const bulge = turn ? (Math.floor(i / cols) % 2 ? 110 : -110) : 0;
      road += ` Q${(x0 + x1) / 2 + bulge},${(y0 + y1) / 2 + (turn ? 0 : 26 * (i % 2 ? 1 : -1))} ${x1},${y1}`;
    }
    const move = v.round && v.round.move;
    const tiles = b
      .map((sq, i) => {
        const [x, y] = pts[i];
        const hidden = sq.kind === 'hidden';
        const lit = v.phase === 'moved' && move && (i === move.to || i === move.landed);
        const fill = hidden ? CANDY[i % CANDY.length] : sq.kind === 'special' ? '#fff2a8' : '#fffdf5';
        return `<g class="sq ${lit ? 'lit' : ''} ${hidden ? '' : 'open'}" transform="translate(${x} ${y}) rotate(${((i * 37) % 13) - 6})">
          <rect x="-44" y="-44" width="88" height="88" rx="22" fill="${fill}" stroke="#1b1638" stroke-width="6"/>
          <text y="${hidden ? 17 : 16}" text-anchor="middle" font-size="${hidden ? 50 : 46}" ${hidden ? 'fill="#fff" font-weight="700" stroke="#1b1638" stroke-width="2"' : ''}>${hidden ? '?' : sq.icon}</text>
          ${i && i < b.length - 1 ? `<text y="-50" text-anchor="middle" font-size="18" font-weight="700" fill="#1b1638">${i}</text>` : ''}
        </g>`;
      })
      .join('');
    const sweets = Array.from({ length: rows - 1 }, (_, r) => [0, 1, 2, 3].map((k) => `<text x="${250 + k * 380 + (r % 2) * 150}" y="${150 + r * dy + 92}" font-size="40" opacity="0.85">${SWEETS[(r * 4 + k) % SWEETS.length]}</text>`).join('')).join('');
    const both = v.pos.one === v.pos.crowd;
    const token = (side, emoji) => {
      const [x, y] = pts[Math.min(b.length - 1, v.pos[side])];
      const dx = both ? (side === 'one' ? -30 : 30) : 0;
      const moved = v.phase === 'moved' && move && move.side === side;
      return `<g transform="translate(${x + dx} ${y - 62})"><g class="tok ${moved ? 'hop' : ''}"><circle r="34" fill="${v.colors[side]}" stroke="#1b1638" stroke-width="6"/><text y="14" text-anchor="middle" font-size="38">${emoji}</text></g></g>`;
    };
    return `<svg class="evm-map" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
      <path d="${road}" fill="none" stroke="#1b1638" stroke-width="64" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${road}" fill="none" stroke="#ffd9ec" stroke-width="52" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${road}" fill="none" stroke="#ff8fc7" stroke-width="52" stroke-dasharray="26 34" stroke-linecap="butt" opacity="0.7"/>
      ${sweets}${tiles}${token('crowd', '👥')}${token('one', '👑')}
    </svg>`;
  }

  // Two progress bars: a quick read of the race for the phone.
  function track(v) {
    const pct = (s) => Math.round((100 * v.pos[s]) / v.settings.length);
    const bar = (s, label) => `<div class="evm-bar ${s}"><span class="lab">${label}</span><span class="fill" style="width:${Math.max(4, pct(s))}%"></span><b>${v.pos[s]}</b></div>`;
    return `<div class="evm-track">${bar('one', `👑 ${oneName(v)}`)}${bar('crowd', '👥 Everyone')}</div>`;
  }

  const logo = (v, small) => `<div class="evm-logo ${small ? 'small' : ''}"><span>Everyone</span><i>VS.</i><span>${oneName(v).toUpperCase() === 'MIKE' || !v.one ? 'Mike' : oneName(v)}</span></div>`;

  // Mike on the left (with River bouncing beside him), the crowd lined up on the right.
  function faceOff(v, { esc }, size = 1) {
    const one = castOne(v);
    const others = castCrowd(v);
    const per = Math.max(34, Math.min(84, Math.round((520 * size) / Math.max(4, others.length))));
    return `<div class="evm-faceoff">
      <div class="evm-hero ${one ? '' : 'empty'} ${one && !one.connected ? 'away' : ''}">
        <div class="duo">${mike(150 * size)}${river(54 * size)}</div>
        <div class="tag one">${one ? `👑 ${esc(one.name)}` : 'Waiting for Mike…'}</div>
      </div>
      <div class="evm-vs">VS</div>
      <div class="evm-mob">
        ${others.map((c) => `<div class="mobber ${c.connected ? '' : 'away'} ${c.bench ? 'benched' : ''}">${crowd(c.avatar, per)}<div class="tag">${c.bench ? `🪑 ${c.bench} · ` : ''}${esc(c.name)}</div></div>`).join('') || '<div class="tag">Nobody yet. Grab your phones!</div>'}
      </div>
    </div>`;
  }

  // ---------- phone: the mini-game stages ----------

  const choiceBtn = (i, label, mine, cls = '') => `<button class="evm-opt ${cls} ${mine === i ? 'mine' : ''}" ${sendAttr('player', 'entry', { v: i })}>${label}</button>`;

  function numberBox(L, placeholder) {
    const id = `evm-in-${String(L.n).replace(':', '-')}`;
    return `<div class="evm-type"><input id="${id}" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="${placeholder}"><button class="evm-btn" data-submit="${id}" data-action="entry">Lock in</button></div>`;
  }

  // Stages the server can render as plain buttons. `one` = this phone is Mike.
  function simpleStage(v, ctx) {
    const { esc } = ctx;
    const r = v.round;
    const p = r.pub;
    const one = v.side === 'one';
    const name = esc(oneName(v));
    const Lc = local(v);
    switch (r.game.id) {
      case 'trivia':
        return `<div class="evm-q"><small>${esc(p.category)}</small>${esc(p.question)}</div><div class="evm-opts">${p.options.map((o, i) => choiceBtn(i, esc(o), r.mine)).join('')}</div>`;
      case 'mind':
        return `<div class="evm-q">${one ? 'Pick one. They have to guess which.' : `Which one did ${name} pick?`}</div><div class="evm-opts two">${p.options.map((o, i) => choiceBtn(i, esc(o), r.mine, `c${i}`)).join('')}</div>`;
      case 'read':
        return `<div class="evm-q"><small>${one ? 'Which side gets more votes?' : `Vote! ${name} is trying to predict the room.`}</small>${esc(p.prompt)}</div><div class="evm-opts two">${p.options.map((o, i) => choiceBtn(i, esc(o), r.mine, `c${i}`)).join('')}</div>`;
      case 'hide':
        return `<div class="evm-q">${one ? 'Pick a door to hide behind.' : `Open a door. Find ${name}!`}</div><div class="evm-doors">${Array.from({ length: p.doors }, (_, i) => choiceBtn(i, `🚪<b>${i + 1}</b>`, r.mine, 'door')).join('')}</div>`;
      case 'trap': {
        if (!one) return `<div class="evm-q">Two chests are rigged. Open one.</div><div class="evm-doors four">${[0, 1, 2, 3].map((i) => choiceBtn(i, `🧰<b>${i + 1}</b>`, r.mine, 'door')).join('')}</div>`;
        const picks = Lc.trap || [];
        return `<div class="evm-q">Rig 2 chests.</div><div class="evm-doors four">${[0, 1, 2, 3]
          .map((i) => `<button class="evm-opt door ${picks.includes(i) ? 'mine' : ''}" data-local="evm" data-chest="${i}">${picks.includes(i) ? '💣' : '🧰'}<b>${i + 1}</b></button>`)
          .join('')}</div><button class="evm-btn big" ${picks.length === 2 ? sendAttr('player', 'entry', { v: picks }) : 'disabled'}>${picks.length === 2 ? 'Set the traps' : `Pick ${2 - picks.length} more`}</button>`;
      }
      case 'rps':
        return `<div class="evm-q">${one ? 'Throw against everyone.' : `Throw against ${name}.`}</div><div class="evm-doors three">${RPS.map(([id, ico, label]) => `<button class="evm-opt door" ${sendAttr('player', 'entry', { v: id })}>${ico}<b>${label}</b></button>`).join('')}</div>`;
      case 'guess':
        return `<div class="evm-q">${esc(p.question)}</div>${numberBox(Lc, 'Your guess')}`;
      case 'feud':
      case 'survey': {
        const id = `evm-in-${String(Lc.n).replace(':', '-')}`;
        const feud = r.game.id === 'feud';
        return `<div class="evm-q"><small>${feud ? 'We asked 100 people' : one ? 'What will most of them say?' : 'You are the survey'}</small>${esc(feud ? p.question : p.prompt)}</div>
          <div class="evm-type"><input id="${id}" autocomplete="off" maxlength="40" placeholder="One answer"><button class="evm-btn" data-submit="${id}" data-action="entry">Lock in</button></div>`;
      }
      case 'scramble': {
        const id = `evm-in-${String(Lc.n).replace(':', '-')}`;
        return `<div class="evm-q"><small>Unscramble it</small><span class="evm-letters">${esc(p.letters).split('').join(' ')}</span></div>
          <div class="evm-type"><input id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="20" placeholder="Type the word"><button class="evm-btn" data-submit="${id}" data-action="entry">Go</button></div>`;
      }
      case 'eggs': {
        const id = `evm-in-${String(Lc.n).replace(':', '-')}-${p.n}`;
        return `${eggScene(v, p, esc)}${
          p.reveal || !p.letters
            ? ''
            : `<div class="evm-type"><input id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="20" placeholder="Unscramble it!"><button class="evm-btn" data-submit="${id}" data-action="entry">Go</button></div><p class="center small">Smashes in <span data-until="${p.qEndsAt}"></span></p>`
        }`;
      }
      case 'rex': {
        const rv = p.reveal;
        const locked = p.locked.includes(v.me.id);
        const body = rv
          ? `<div class="evm-locked"><div class="big">${rv.side === 'one' ? '🦖' : rv.side === 'crowd' ? '🚙' : '⏱️'}</div><b>${rv.side === 'one' ? `${name} got it first!` : rv.side === 'crowd' ? `${esc(rv.name)} got it first!` : 'Too slow, everybody.'}</b><p>${esc(p.question)} = ${rv.answer}</p></div>`
          : locked
            ? `<div class="evm-q">${esc(p.question)}</div><div class="evm-locked"><div class="big">🙈</div><b>Wrong! You're locked out of this one.</b></div>`
            : `<div class="evm-q"><small>Question ${p.q} of ${p.total} · <span data-until="${p.qEndsAt}"></span></small><span class="evm-math">${esc(p.question)}</span></div><div class="evm-opts two math">${p.options.map((o, i) => choiceBtn(i, o, null)).join('')}</div>`;
        return `${chase(p, one)}${body}`;
      }
      case 'never':
        return one
          ? `<div class="evm-q"><small>Never have I ever…</small>${esc(p.prompt)}</div><p class="center"><b>How many of them HAVE?</b></p><div class="evm-doors">${Array.from({ length: p.max + 1 }, (_, i) => choiceBtn(i, `<b class="n">${i}</b>`, r.mine, 'door')).join('')}</div>`
          : `<div class="evm-q"><small>Never have I ever…</small>${esc(p.prompt)}</div><div class="evm-opts two">${choiceBtn(1, '🙋 I have', r.mine, 'c0')}${choiceBtn(0, '😇 Never', r.mine, 'c1')}</div><p class="center small">Be honest. ${name} is guessing how many of you have.</p>`;
      case 'fool': {
        const q = `<div class="evm-q"><small>${esc(p.category)}</small>${esc(p.question)}</div>`;
        if (r.stage === 1) {
          if (one) return `${q}<div class="evm-locked"><div class="big">🤥</div><b>The crowd is writing lies…</b><p>Then you pick the real answer.</p></div>`;
          const id = `evm-in-${String(Lc.n).replace(':', '-')}`;
          return `${q}<p class="center"><b>Write a fake answer that ${name} will fall for.</b></p><div class="evm-type"><input id="${id}" autocomplete="off" maxlength="40" placeholder="A convincing lie"><button class="evm-btn" data-submit="${id}" data-action="entry">Send</button></div>`;
        }
        return one
          ? `${q}<p class="center"><b>One is real. Which?</b></p><div class="evm-opts">${p.options.map((o, i) => choiceBtn(i, esc(o), r.mine)).join('')}</div>`
          : `${q}<div class="evm-locked"><div class="big">🤞</div><b>${name} is choosing…</b><p>Watch the TV!</p></div>`;
      }
      case 'sketch': {
        const id = `evm-in-${String(Lc.n).replace(':', '-')}`;
        const feed = p.feed.length ? `<div class="evm-feed">${p.feed.map((f) => `<span><b>${esc(f.name)}:</b> ${esc(f.text)}</span>`).join('')}</div>` : '';
        if (r.iDraw)
          return `<div class="evm-q"><small>Draw this. No letters or numbers!</small>${esc(r.word)}</div><div id="evm-canvas-slot" class="mine"></div>
            <div class="evm-segs"><button class="evm-seg ${tool === 'pen' ? 'on' : ''}" data-local="evm" data-tool="pen">✏️ Pen</button><button class="evm-seg ${tool === 'erase' ? 'on' : ''}" data-local="evm" data-tool="erase">🧽 Eraser</button></div>${feed}`;
        return `<p class="center"><b>${esc(r.drawer.name)} is drawing.</b> ${one ? 'Guess it first to steal it!' : `Guess it before ${name} does!`}</p><div id="evm-canvas-slot"></div>
          <div class="evm-type"><input id="${id}" autocomplete="off" autocapitalize="off" maxlength="40" placeholder="What is it?"><button class="evm-btn" data-submit="${id}" data-action="entry">Guess</button></div>${feed}`;
      }
      default:
        return '<div id="evm-stage"></div>'; // the phone runs this one itself (see STAGES)
    }
  }

  // ---------- Draw It: one canvas that survives re-renders (like Pictionary's) ----------

  const SIZE = 1000;
  const PEN = { pen: 9, erase: 60 };
  let canvas = null;
  let g = null;
  let canvasN = null;
  let tool = 'pen';
  let canDraw = false;
  let penDown = false;
  let lastPt = null;
  let buffer = [];
  let flushTimer = null;

  function drawSeg(mode, pts) {
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = g.fillStyle = mode === 'erase' ? '#fff' : '#1b1638';
    g.lineWidth = PEN[mode];
    g.beginPath();
    if (pts.length === 1) {
      g.arc(pts[0][0], pts[0][1], PEN[mode] / 2, 0, Math.PI * 2);
      return g.fill();
    }
    g.moveTo(pts[0][0], pts[0][1]);
    for (const [x, y] of pts.slice(1)) g.lineTo(x, y);
    g.stroke();
  }
  const wipe = () => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, SIZE, SIZE);
  };
  function flush() {
    flushTimer = null;
    if (!buffer.length || !cur) return;
    cur.ctx.stream({ type: 'seg', n: canvasN, m: tool, p: lastPt ? [lastPt, ...buffer] : buffer });
    lastPt = buffer[buffer.length - 1];
    buffer = [];
  }
  function newCanvas() {
    canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    canvas.className = 'evm-canvas';
    g = canvas.getContext('2d');
    wipe();
    const at = (e) => {
      const b = canvas.getBoundingClientRect();
      return [Math.round(((e.clientX - b.left) / b.width) * SIZE), Math.round(((e.clientY - b.top) / b.height) * SIZE)];
    };
    const add = (e) => {
      const pt = at(e);
      const prev = buffer.length ? buffer[buffer.length - 1] : lastPt;
      drawSeg(tool, prev ? [prev, pt] : [pt]);
      buffer.push(pt);
      if (!flushTimer) flushTimer = setTimeout(flush, 40);
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (!canDraw) return;
      e.preventDefault();
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      penDown = true;
      lastPt = null;
      add(e);
    });
    canvas.addEventListener('pointermove', (e) => penDown && canDraw && (e.preventDefault(), add(e)));
    const up = () => {
      if (!penDown) return;
      penDown = false;
      flush();
      lastPt = null;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  }
  // Put the canvas back into the page after a render.
  function mountCanvas(v, ctx) {
    const slot = document.getElementById('evm-canvas-slot');
    if (!slot || !v.round) return;
    const n = v.round.n;
    if (canvasN !== n || !canvas) {
      newCanvas();
      canvasN = n;
      if (v.round.strokes) ctx.stream({ type: 'sync' }); // joined or reloaded mid-drawing
    }
    canDraw = v.round.iDraw && v.phase === 'play';
    canvas.classList.toggle('drawable', canDraw);
    if (canvas.parentNode !== slot) slot.appendChild(canvas);
  }

  // What you see after your entry is in.
  function lockedIn(v, ctx) {
    const r = v.round;
    const Lc = local(v);
    return `<div class="evm-locked"><div class="big">✅</div><b>${Lc.msg ? ctx.esc(Lc.msg) : 'Locked in!'}</b><p>Eyes on the TV. Waiting for ${r.of - r.in > 0 ? `${r.of - r.in} more` : 'the result'}…</p></div>`;
  }

  function submit(value, msg) {
    if (!cur || L.sent) return;
    L.sent = true;
    L.msg = msg;
    cur.ctx.act('entry', { v: value });
  }

  // Skill games. Each is called many times a second with the stage element, the round and a
  // clock; it redraws only when its `key` changes.
  function paint(el, key, html, wire) {
    if (el.dataset.key === key) return false;
    el.dataset.key = key;
    el.innerHTML = html;
    if (wire) wire(el);
    return true;
  }
  const onPress = (el, sel, fn) => {
    const b = el.querySelector(sel);
    if (b) b.addEventListener('pointerdown', (e) => (e.preventDefault(), fn(e)));
  };

  // A tiny seeded random, so a pile of cherries looks the same on every phone.
  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ----- T. Rex Chase -----
  // The jeep runs left; the T. rex is `gap` steps behind it.
  function chase(p) {
    const x = 12 + Math.min(10, Math.max(0, p.gap)) * 7.6;
    return `<div class="evm-chase ${p.gap <= 0 ? 'caught' : ''}"><span class="jeep">🚙</span><span class="rex" style="left:${x}%">${REX_MIKE()}</span>
      <span class="gapnote">${p.gap <= 0 ? 'CAUGHT!' : `${p.gap} step${p.gap === 1 ? '' : 's'} behind`} · 🦖 ${p.score.one} – ${p.score.crowd} 🚙</span></div>`;
  }

  // ----- Egg Scramble -----
  // A bird overhead, lettered eggs falling, and everyone below with a net. Whoever solved the
  // word leaps for the eggs.
  const net = `<svg class="net" viewBox="0 0 40 70"><line x1="20" y1="28" x2="20" y2="68" stroke="#8d5a3b" stroke-width="5" stroke-linecap="round"/><path d="M4 8 Q20 40 36 8 Z" fill="#ffffffaa" stroke="#1b1638" stroke-width="3"/><ellipse cx="20" cy="8" rx="16" ry="6" fill="none" stroke="#1b1638" stroke-width="4"/></svg>`;
  function eggScene(v, p, esc) {
    const rv = p.reveal;
    const others = castCrowd(v).filter((c) => !c.bench).slice(0, 7);
    return `<div class="evm-eggs ${rv ? `got-${rv.side || 'none'}` : ''}">
      <div class="bird">🐦</div>
      <div class="eggrow" data-n="${p.n}">${[...(rv ? rv.word : p.letters)].map((c, i) => `<span class="egg" style="animation-delay:${i * 0.12}s">${c}</span>`).join('')}</div>
      <div class="ground">
        <div class="netter one">${net}${mike(64)}<b>${p.eggs.one} 🥚</b></div>
        <div class="netters">${others.map((c) => `<div class="netter crowd">${crowd(c.avatar, 34)}${net}</div>`).join('')}<b>${p.eggs.crowd} 🥚</b></div>
      </div>
      <div class="eggnote">${rv ? (rv.side === 'one' ? `${esc(oneName(v))} swipes them all!` : rv.side === 'crowd' ? `${esc(rv.name)} got it. The crowd nets the eggs!` : `Splat. It was ${rv.word}.`) : `Word ${p.n} of ${p.total}`}</div>
    </div>`;
  }

  // ----- Shark Attack -----
  // Latest positions: from the state when a round starts or a screen reloads, then from the stream.
  let sea = { n: null };
  function seaNow(r) {
    if (sea.n !== r.n) sea = { n: r.n, ...(r.sea || { s: 0, pos: {}, caught: [] }) };
    return sea;
  }
  // One ocean: Mike as one giant shark on the left, every swimmer in the same water. How far
  // right a swimmer is shows the gap back to the shark. Built once, then moved, so they glide.
  function paintSea(el, r, v) {
    const p = r.pub;
    const s = seaNow(r);
    const key = `sea:${r.n}:${p.swimmers.map((w) => w.id).join()}`;
    if (el.dataset.sea !== key) {
      el.dataset.sea = key;
      const rows = Math.max(1, p.swimmers.length);
      el.innerHTML = `<div class="evm-ocean"><div class="waves"></div><div class="bigshark">${SHARK_MIKE()}</div>${p.swimmers
        .map((w, i) => {
          const c = v.cast.find((x) => x.id === w.id) || {};
          return `<div class="swimr" data-id="${w.id}" style="top:${8 + ((i * 5) % rows) * (74 / rows)}%"><span class="splash">💦</span><div class="body">${crowd(c.avatar, 60)}</div><span class="tag">${w.name.replace(/[<>&]/g, '')}</span><span class="chomp">💥</span></div>`;
        })
        .join('')}</div>`;
    }
    el.querySelectorAll('.swimr').forEach((d) => {
      const id = d.dataset.id;
      const eaten = s.caught.includes(id);
      const gap = Math.max(0, p.head + (s.pos[id] || 0) - p.speed * s.s);
      d.style.left = `${eaten ? 16 : 24 + Math.min(1, gap / (p.head * 1.5)) * 66}%`;
      d.classList.toggle('eaten', eaten);
    });
  }

  // ----- Jump Rope -----
  // When each swing reaches the feet (ms since the game started) and how long a jump hangs then.
  function swings(p) {
    const list = [];
    let at = p.countdown * 1000 + p.base;
    for (let k = 0; at < p.playSeconds * 1000; k++) {
      list.push({ at, air: Math.max(p.airMin, p.air - k * 7) });
      at += Math.max(p.min, p.base * Math.pow(p.decay, k + 1));
    }
    return list;
  }
  // Everybody stands in a line and the rope sweeps right round them: up behind, over the top,
  // down in front and under their feet. Two layers (behind and in front of the jumpers) fake the depth.
  function ropeScene(r, v, who) {
    const outs = r.outIds || [];
    const line = v.cast.filter((c) => !c.bench).slice(0, 11);
    return `<div class="evm-rope3d ${who}" style="--n:${line.length}">
      <svg class="rope back" viewBox="0 0 1000 400" preserveAspectRatio="none"><path fill="none" stroke="#b3541e" stroke-width="9" stroke-linecap="round"/></svg>
      <div class="line">${line
        .map((c) => `<div class="jp ${outs.includes(c.id) ? 'out' : ''} ${v.me && c.id === v.me.id ? 'me' : ''}">${c.one ? mike(120) : crowd(c.avatar, 70)}<span class="tag ${c.one ? 'one' : ''}">${outs.includes(c.id) ? '💥 ' : ''}${c.name.replace(/[<>&]/g, '')}</span></div>`)
        .join('')}</div>
      <svg class="rope front" viewBox="0 0 1000 400" preserveAspectRatio="none"><path fill="none" stroke="#ff7b2e" stroke-width="16" stroke-linecap="round"/></svg>
      <div class="rope-count"></div>
    </div>`;
  }
  // Put the rope where it is at time t, and make everyone still standing hop as it comes under.
  function swingRope(root, r, t, inAir) {
    const sw = swings(r.pub);
    const scene = root.querySelector('.evm-rope3d');
    if (!scene) return;
    const next = sw.findIndex((s) => s.at > t);
    const to = next < 0 ? sw[sw.length - 1].at : sw[next].at;
    const from = next > 0 ? sw[next - 1].at : to - r.pub.base;
    const turn = Math.min(1, Math.max(0, (t - from) / (to - from))); // 0 = just went under the feet, 1 = back at the feet
    const sag = 150 * Math.cos(turn * Math.PI * 2); // + = down at the feet, - = up over the heads
    const front = turn > 0.5;
    const d = `M30,225 Q500,${225 + sag * 2} 970,225`;
    scene.querySelector('.rope.back path').setAttribute('d', d);
    scene.querySelector('.rope.front path').setAttribute('d', d);
    scene.querySelector('.rope.back').style.opacity = front ? 0 : 1;
    scene.querySelector('.rope.front').style.opacity = front ? 1 : 0;
    const under = turn > 0.84 || turn < 0.1;
    scene.querySelectorAll('.jp').forEach((j) => j.classList.toggle('up', !j.classList.contains('out') && (j.classList.contains('me') && inAir !== null ? !!inAir : under)));
    const c = scene.querySelector('.rope-count');
    if (c) c.textContent = t < r.pub.countdown * 1000 ? `Get ready… ${Math.ceil((r.pub.countdown * 1000 - t) / 1000)}` : next < 0 ? '' : `Swing ${next + 1}`;
  }

  // An on-screen keyboard, so letters can be colored and nobody's phone autocorrects.
  const keyboard = (enter) =>
    `<div class="evm-keys">${['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']
      .map((row, i) => `<div>${i === 2 && enter ? '<button class="key wide" data-k="ENTER">GO</button>' : ''}${[...row].map((c) => `<button class="key" data-k="${c}">${c}</button>`).join('')}${i === 2 && enter ? '<button class="key wide" data-k="DEL">⌫</button>' : ''}</div>`)
      .join('')}</div>`;

  const STAGES = {
    tug(el, r, t) {
      const p = r.pub;
      const startMs = p.countdown * 1000;
      const endMs = startMs + p.tapSeconds * 1000;
      L.taps = L.taps || 0;
      if (t < startMs) return paint(el, `c${Math.ceil((startMs - t) / 1000)}`, `<div class="evm-count">${Math.ceil((startMs - t) / 1000)}</div><p class="center">Get your thumbs ready…</p>`);
      if (t >= endMs) return submit(L.taps, `${L.taps} taps!`);
      paint(el, 'go', `<button class="evm-mash" id="evm-mash">TAP!<span id="evm-taps">${L.taps}</span></button><div class="evm-fuse"><i id="evm-fuse"></i></div>`, (root) =>
        onPress(root, '#evm-mash', () => {
          L.taps++;
          root.querySelector('#evm-taps').textContent = L.taps;
        }),
      );
      const fuse = el.querySelector('#evm-fuse');
      if (fuse) fuse.style.width = `${Math.max(0, (100 * (endMs - t)) / (endMs - startMs))}%`;
    },

    draw(el, r, t, now) {
      if (!L.goAt) L.goAt = now + r.pub.minDelay + Math.random() * (r.pub.maxDelay - r.pub.minDelay);
      const go = now >= L.goAt;
      paint(el, go ? 'go' : 'wait', `<button class="evm-draw ${go ? 'go' : ''}" id="evm-draw">${go ? 'TAP!' : 'Wait for green…'}</button>`, (root) =>
        onPress(root, '#evm-draw', () => {
          const at = Date.now();
          if (at < L.goAt) submit(9999, 'False start!');
          else submit(Math.max(1, Math.round(at - L.goAt)), `${Math.max(1, Math.round(at - L.goAt))} ms`);
        }),
      );
    },

    memory(el, r, t, now) {
      const { seq, flashMs } = r.pub;
      if (!L.t0) L.t0 = now + 900;
      L.i = L.i || 0;
      const step = Math.floor((now - L.t0) / flashMs);
      const showing = step < seq.length;
      paint(
        el,
        'pads',
        `<p class="center" id="evm-simon-say"></p><div class="evm-simon">${SIMON.map((c, i) => `<button class="pad" data-pad="${i}" style="--c:${c}"></button>`).join('')}</div><div class="evm-dots">${seq.map(() => '<i></i>').join('')}</div>`,
        (root) =>
          root.querySelectorAll('.pad').forEach((pad) =>
            pad.addEventListener('pointerdown', (e) => {
              e.preventDefault();
              if (Date.now() - L.t0 < seq.length * flashMs) return; // still showing
              if (Number(pad.dataset.pad) !== seq[L.i]) return submit(L.i, `${L.i} of ${seq.length}`);
              L.i++;
              L.flash = { pad: Number(pad.dataset.pad), until: Date.now() + 180 };
              if (L.i === seq.length) submit(L.i, `Perfect! ${L.i} of ${seq.length}`);
            }),
          ),
      );
      const lit = showing ? (step >= 0 && (now - L.t0) % flashMs < flashMs * 0.7 ? seq[step] : -1) : L.flash && L.flash.until > now ? L.flash.pad : -1;
      el.querySelectorAll('.pad').forEach((pad, i) => pad.classList.toggle('lit', i === lit));
      el.querySelectorAll('.evm-dots i').forEach((d, i) => d.classList.toggle('on', i < L.i));
      el.querySelector('#evm-simon-say').textContent = showing ? 'Watch…' : 'Your turn! Tap them back in order.';
    },

    // Word Hunt: tap touching tiles to build a word, then add it to your list.
    hunt(el, r, t) {
      const p = r.pub;
      const startMs = p.countdown * 1000;
      const endMs = startMs + p.huntSeconds * 1000;
      L.words = L.words || [];
      L.path = L.path || [];
      if (t < startMs) return paint(el, `c${Math.ceil((startMs - t) / 1000)}`, `<div class="evm-count">${Math.ceil((startMs - t) / 1000)}</div><p class="center">Find words in the grid…</p>`);
      if (t >= endMs) return submit(L.words, `${L.words.length} word${L.words.length === 1 ? '' : 's'} sent`);
      const word = () => L.path.map((i) => p.grid[i]).join('');
      const refresh = (root) => {
        root.querySelectorAll('.tile').forEach((b, i) => b.classList.toggle('on', L.path.includes(i)));
        root.querySelector('#evm-word').textContent = word() || 'Tap letters';
        root.querySelector('#evm-found').textContent = L.words.length ? L.words.join(' · ') : 'No words yet';
      };
      paint(
        el,
        'grid',
        `<div class="evm-fuse"><i id="evm-fuse"></i></div><div class="evm-word" id="evm-word"></div>
         <div class="evm-grid">${[...p.grid].map((c, i) => `<button class="tile" data-i="${i}">${c}</button>`).join('')}</div>
         <div class="evm-segs"><button class="evm-seg" id="evm-clear">✗ Clear</button><button class="evm-seg on" id="evm-add">✓ Add word</button></div>
         <p class="center small" id="evm-found"></p>`,
        (root) => {
          root.querySelectorAll('.tile').forEach((b) =>
            b.addEventListener('pointerdown', (e) => {
              e.preventDefault();
              const i = Number(b.dataset.i);
              const last = L.path[L.path.length - 1];
              if (last === i) L.path.pop(); // tap the last tile again to take it back
              else if (!L.path.includes(i) && (last === undefined || (Math.abs((last % 4) - (i % 4)) <= 1 && Math.abs(Math.floor(last / 4) - Math.floor(i / 4)) <= 1))) L.path.push(i);
              else L.path = [i]; // not touching: start a new word here
              refresh(root);
            }),
          );
          onPress(root, '#evm-clear', () => ((L.path = []), refresh(root)));
          onPress(root, '#evm-add', () => {
            const w = word();
            if (w.length >= 3 && !L.words.includes(w)) L.words.push(w);
            L.path = [];
            refresh(root);
          });
          refresh(root);
        },
      );
      const fuse = el.querySelector('#evm-fuse');
      if (fuse) fuse.style.width = `${Math.max(0, (100 * (endMs - t)) / (endMs - startMs))}%`;
    },

    // Jump Rope: the rope comes round faster and faster; be in the air when it reaches your feet.
    jump(el, r, t) {
      const sw = swings(r.pub);
      L.cleared = L.cleared || 0;
      if (L.jumpAt === undefined) L.jumpAt = -9999;
      // Judge every swing that has gone by since the last look.
      while (L.cleared < sw.length && sw[L.cleared].at <= t) {
        const s = sw[L.cleared];
        if (L.jumpAt <= s.at && s.at <= L.jumpAt + s.air) L.cleared++;
        else return submit(L.cleared, `Tripped after ${L.cleared} jump${L.cleared === 1 ? '' : 's'}!`);
      }
      if (L.cleared >= sw.length) return submit(L.cleared, `Unbeatable! ${L.cleared} jumps`);
      const air = sw[L.cleared].air;
      paint(el, `jump:${(r.outIds || []).join()}`, `${ropeScene(r, cur.v, 'me')}<button class="evm-actbtn" id="evm-jump">JUMP! <span id="evm-jumps">0</span></button>`, (root) =>
        onPress(root, '#evm-jump', () => {
          const at = cur.ctx.now() - cur.v.round.startedAt;
          if (at > L.jumpAt + air) L.jumpAt = at; // can't jump again until you land
        }),
      );
      el.querySelector('#evm-jumps').textContent = L.cleared;
      swingRope(el, r, t, t <= L.jumpAt + air);
    },

    // Shark Attack: alternate the two paddles to swim. Strokes go to the server a few times a second.
    shark(el, r, t) {
      const p = r.pub;
      const me = cur.v.me.id;
      const isShark = cur.v.side === 'one';
      const s = seaNow(r);
      L.c = L.c || 0;
      const state = !isShark && s.caught.includes(me) ? 'eaten' : isShark || p.swimmers.some((x) => x.id === me) ? 'swim' : 'watch';
      if (state !== 'swim')
        return paint(el, state, `<div id="evm-sea"></div><div class="evm-locked"><div class="big">${state === 'eaten' ? '🦈' : '👀'}</div><b>${state === 'eaten' ? 'CHOMP! You got eaten.' : 'Watch from the beach.'}</b><p>${state === 'eaten' ? 'Cheer on whoever is left!' : 'You swim in the next one.'}</p></div>`);
      paint(el, 'swim', `<div id="evm-sea"></div><p class="center" id="evm-swim-say"></p><div class="evm-paddles"><button class="paddle" data-side="L">◀ LEFT</button><button class="paddle" data-side="R">RIGHT ▶</button></div>`, (root) =>
        root.querySelectorAll('.paddle').forEach((b) =>
          b.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (cur.ctx.now() - cur.v.round.startedAt < p.countdown * 1000) return;
            if (L.last === b.dataset.side) return; // same side twice doesn't count
            L.last = b.dataset.side;
            L.c++;
          }),
        ),
      );
      el.querySelectorAll('.paddle').forEach((b) => b.classList.toggle('next', L.last !== b.dataset.side));
      const say = el.querySelector('#evm-swim-say');
      if (say) say.textContent = t < p.countdown * 1000 ? `Get ready… ${Math.ceil((p.countdown * 1000 - t) / 1000)}` : isShark ? 'Left, right, left, right! Eat them all!' : 'Left, right, left, right! SWIM!';
      const now = Date.now();
      if (L.c !== L.sentC && now - (L.sentAt || 0) > 150) {
        L.sentC = L.c;
        L.sentAt = now;
        cur.ctx.stream({ type: 'swim', n: r.n, c: L.c });
      }
    },

    // Hangman: the same word on every phone; count the misses.
    hangman(el, r, t) {
      const p = r.pub;
      L.tried = L.tried || [];
      const misses = () => L.tried.filter((c) => !p.word.includes(c)).length;
      const solved = () => [...p.word].every((c) => L.tried.includes(c));
      if (t >= p.playSeconds * 1000) return submit(solved() ? misses() : 7, solved() ? 'Solved!' : `Out of time. It was ${p.word}`);
      const refresh = (root) => {
        root.querySelector('#evm-hang').textContent = [...p.word].map((c) => (L.tried.includes(c) ? c : '_')).join(' ');
        root.querySelector('#evm-lives').textContent = '❤️'.repeat(p.misses - misses()) + '🖤'.repeat(misses());
        root.querySelectorAll('.key').forEach((k) => {
          k.classList.toggle('hit', L.tried.includes(k.dataset.k) && p.word.includes(k.dataset.k));
          k.classList.toggle('miss', L.tried.includes(k.dataset.k) && !p.word.includes(k.dataset.k));
        });
      };
      paint(el, 'hang', `<div class="evm-lives" id="evm-lives"></div><div class="evm-hang" id="evm-hang"></div>${keyboard()}`, (root) => {
        root.querySelectorAll('.key').forEach((k) =>
          k.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const c = k.dataset.k;
            if (c.length !== 1 || L.tried.includes(c)) return;
            L.tried.push(c);
            refresh(root);
            if (solved()) submit(misses(), `Solved with ${misses()} miss${misses() === 1 ? '' : 'es'}!`);
            else if (misses() >= p.misses) submit(7, `Out! It was ${p.word}`);
          }),
        );
        refresh(root);
      });
    },

    // Word of the Day: six tries at a five-letter word, with green and yellow hints.
    wordle(el, r, t) {
      const p = r.pub;
      L.rows = L.rows || [];
      L.typing = L.typing || '';
      if (t >= p.playSeconds * 1000) return submit(7, `Out of time. It was ${p.word}`);
      const marks = (guess) => {
        const out = Array(5).fill('no');
        const left = [...p.word];
        [...guess].forEach((c, i) => c === p.word[i] && ((out[i] = 'yes'), (left[i] = null)));
        [...guess].forEach((c, i) => {
          const at = out[i] === 'yes' ? -1 : left.indexOf(c);
          if (at >= 0) ((out[i] = 'near'), (left[at] = null));
        });
        return out;
      };
      const refresh = (root) => {
        const best = {};
        const rows = Array.from({ length: p.tries }, (_, i) => {
          const done = L.rows[i];
          const text = done || (i === L.rows.length ? L.typing : '');
          const m = done ? marks(done) : [];
          if (done) [...done].forEach((c, k) => (best[c] = best[c] === 'yes' || m[k] === 'yes' ? 'yes' : best[c] === 'near' || m[k] === 'near' ? 'near' : 'no'));
          return `<div class="wrow">${Array.from({ length: 5 }, (_, k) => `<i class="${m[k] || ''}">${text[k] || ''}</i>`).join('')}</div>`;
        });
        root.querySelector('#evm-wgrid').innerHTML = rows.join('');
        root.querySelectorAll('.key').forEach((k) => (k.className = `key ${k.dataset.k.length > 1 ? 'wide' : ''} ${{ yes: 'hit', near: 'near', no: 'miss' }[best[k.dataset.k]] || ''}`));
      };
      paint(el, 'wordle', `<div class="evm-wgrid" id="evm-wgrid"></div>${keyboard(true)}`, (root) => {
        root.querySelectorAll('.key').forEach((k) =>
          k.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const c = k.dataset.k;
            if (c === 'DEL') L.typing = L.typing.slice(0, -1);
            else if (c === 'ENTER') {
              if (L.typing.length !== 5) return;
              L.rows.push(L.typing);
              const guess = L.typing;
              L.typing = '';
              refresh(root);
              if (guess === p.word) return submit(L.rows.length, `Got it in ${L.rows.length}!`);
              if (L.rows.length >= p.tries) return submit(7, `It was ${p.word}`);
            } else if (L.typing.length < 5) L.typing += c;
            refresh(root);
          }),
        );
        refresh(root);
      });
    },

    // Categories: five boxes; whatever is typed when time runs out is sent.
    cats(el, r, t) {
      const p = r.pub;
      const read = () => [...el.querySelectorAll('input')].map((i) => i.value);
      if (el.dataset.key === 'form') L.answers = read();
      if (t >= p.typeSeconds * 1000) return submit(L.answers || [], 'Answers sent!');
      paint(
        el,
        'form',
        `<div class="evm-letter">${p.letter}</div><p class="center small">Every answer starts with <b>${p.letter}</b>.</p>
         ${p.cats.map((c, i) => `<label class="evm-cat">${c}<input data-cat="${i}" autocomplete="off" maxlength="30" placeholder="${p.letter}…" value="${((L.answers || [])[i] || '').replace(/"/g, '&quot;')}"></label>`).join('')}
         <button class="evm-btn go" id="evm-done">Done</button>`,
        (root) => onPress(root, '#evm-done', () => submit(read(), 'Answers sent!')),
      );
    },

    count(el, r, t) {
      const p = r.pub;
      if (t < p.showMs) {
        const rnd = seeded(p.seed);
        return paint(el, 'show', `<p class="center">How many? Count fast!</p><div class="evm-pile">${Array.from({ length: p.n }, () => `<span style="left:${4 + rnd() * 82}%;top:${4 + rnd() * 80}%;transform:rotate(${Math.round(rnd() * 60 - 30)}deg)">${p.icon}</span>`).join('')}</div>`);
      }
      paint(el, 'ask', `<div class="evm-q">How many ${p.icon} were there?</div>${numberBox(L, 'How many?')}`);
    },
  };

  // Run the current skill stage. Called on a timer and after every render.
  function tick() {
    if (!cur) return;
    const seaEl = document.getElementById('evm-sea');
    if (seaEl && cur.v.round && cur.v.round.sea) paintSea(seaEl, cur.v.round, cur.v);
    // The TV swings the same rope as the phones.
    const tvRope = document.getElementById('evm-tvrope');
    if (tvRope && cur.v.round && cur.v.phase === 'play') swingRope(tvRope, cur.v.round, cur.ctx.now() - cur.v.round.startedAt, null);
    const el = document.getElementById('evm-stage');
    const { v, ctx } = cur;
    if (!el || v.phase !== 'play' || !v.round || v.round.done) return;
    local(v);
    const stage = STAGES[v.round.game.id];
    if (!stage || L.sent) return;
    const now = Date.now();
    stage(el, v.round, ctx.now() - v.round.startedAt, now);
  }
  setInterval(tick, 40);

  // ---------- phone screens ----------

  function lookPicker(v) {
    const av = v.me.avatar;
    const seg = (g, label) => `<button class="evm-seg ${av.g === g ? 'on' : ''}" ${sendAttr('player', 'avatar', { g, a: av.a })}>${label}</button>`;
    return `<div class="evm-card"><div class="evm-segs">${seg('boy', '👦 Boy')}${seg('girl', '👧 Girl')}</div>
      <div class="evm-looks">${LOOKS.map((_, a) => `<button class="look ${av.a === a ? 'on' : ''}" ${sendAttr('player', 'avatar', { g: av.g, a })}>${crowd({ g: av.g, a }, 58)}</button>`).join('')}</div>
      <button class="evm-btn ghost" data-local="evm" data-picker="0">Done</button></div>`;
  }

  function phoneLobby(v, ctx) {
    const { esc } = ctx;
    const one = castOne(v);
    const iAmOne = v.side === 'one';
    const me = iAmOne
      ? `<div class="evm-me">${mike(170)}<div class="sidekick">${river(60)}</div></div><h2>You are ${esc(v.me.name)}</h2><p class="center">Big. Strong. Mustache. With Frankie on your shoulder and River bouncing beside you.</p>`
      : `<div class="evm-me">${crowd(v.me.avatar, 130)}</div><h2>${esc(v.me.name)}</h2><p class="center">Team Everyone. Weak, smelly, and there are a lot of you.</p>`;
    let action;
    if (iAmOne)
      action = `<button class="evm-btn big go" ${v.crowdSize ? sendAttr('player', 'begin') : 'disabled'}>${v.crowdSize ? `Start the race! (${v.crowdSize} vs. you)` : 'Waiting for challengers…'}</button>
        <button class="evm-btn ghost" ${sendAttr('player', 'unclaim')}>Actually, I'm not Mike</button>`;
    else
      action = `${picker ? lookPicker(v) : '<button class="evm-btn ghost" data-local="evm" data-picker="1">Change my character</button>'}
        ${one ? `<p class="center">Waiting for ${esc(one.name)} to start the race. Watch the TV!</p>` : `<button class="evm-btn big" ${sendAttr('player', 'claim')}>💪 I'm Mike</button><p class="center small">Nobody is Mike yet.</p>`}`;
    return `${logo(v, true)}${me}${action}`;
  }

  function resultCard(v, ctx) {
    const { esc } = ctx;
    const o = v.round.outcome;
    const head = o.winner === 'draw' ? 'Nobody played!' : o.tie ? `It's a tie! ${esc(sideName(v, o.winner))} ${o.winner === 'one' ? 'gets' : 'get'} the roll.` : `${esc(sideName(v, o.winner))} ${o.winner === 'one' ? 'wins' : 'win'} it!`;
    return `<div class="evm-result ${o.winner}">
      <div class="confetti">${['🎉', '⭐', '🎊', '✨', '🎉', '⭐', '🎊', '✨'].map((c, i) => `<i style="left:${6 + i * 12.5}%;animation-delay:${(i % 4) * 0.12}s">${c}</i>`).join('')}</div>
      <div class="head">${head}</div>
      <div class="cmp"><div class="one"><small>👑 ${esc(oneName(v))}</small>${esc(o.cmp.one)}</div><div class="crowd"><small>👥 Everyone</small>${esc(o.cmp.crowd)}</div></div>
      ${o.notes.map((n) => `<p class="note">${esc(n)}</p>`).join('')}
    </div>`;
  }

  function moveCard(v, ctx) {
    const { esc } = ctx;
    const m = v.round.move;
    const who = esc(sideName(v, m.side));
    return `<div class="evm-move ${m.side}"><div class="evm-die">${DICE[m.dice]}</div>
      <div class="head">${who} rolled a ${m.dice}!</div>
      ${m.effect ? `<div class="fx">${m.effect.icon} ${esc(m.effect.text)}</div>` : ''}
      ${m.finished ? `<div class="fx">🏆 ${esc(sideName(v, v.winner))} crossed the finish line!</div>` : ''}
    </div>`;
  }

  function phone(v, ctx) {
    const { esc } = ctx;
    const r = v.round;
    const Lc = local(v);
    if (v.phase === 'lobby') return phoneLobby(v, ctx);
    if (v.phase === 'waiting')
      return `${logo(v, true)}<div class="evm-card center"><div class="big">⏸️</div><p>${v.one && !v.one.connected ? `Waiting for ${esc(v.one.name)} to come back…` : 'Waiting for a challenger…'}</p><button class="evm-btn" ${sendAttr('player', 'start')}>Keep going</button></div>`;
    if (v.phase === 'over') {
      const iWon = v.winner === v.side;
      return `${logo(v, true)}<div class="evm-over ${v.winner}"><div class="big">${iWon ? '🏆' : '😭'}</div><h2>${esc(sideName(v, v.winner))} ${v.winner === 'one' ? 'wins' : 'win'} the race!</h2>
        <p>Games won: 👑 ${v.wins.one} · 👥 ${v.wins.crowd} · draws ${v.wins.draw}</p></div>
        <button class="evm-btn big go" ${sendAttr('player', 'again')}>Rematch!</button>`;
    }
    if (v.phase === 'nice')
      return `${track(v)}<div class="evm-nice"><div class="big">🥰</div><h2>Time out!</h2>
        ${v.side === 'one'
          ? `<p>You won 3 in a row. Everyone in the crowd has to say something nice to each other. Don't let them off easy.</p><button class="evm-btn big go" ${sendAttr('player', 'niceDone')}>✅ They were nice. Carry on!</button>`
          : `<p>${esc(oneName(v))} won 3 in a row. Say something nice to someone else in the crowd. Out loud. The game waits until ${esc(oneName(v))} says you were nice enough.</p>`}</div>`;
    const head = `<div class="evm-ghead"><span class="gi">${r.game.icon}</span><b>${esc(r.game.name)}</b>${v.phase === 'play' && !['rex', 'eggs'].includes(r.game.id) ? `<span class="timer" data-until="${r.endsAt}"></span>` : ''}</div>`;
    if (v.phase === 'intro')
      return `${track(v)}${head}<div class="evm-card intro"><div class="huge-ico">${r.game.icon}</div><p>${esc(r.game.goal)}</p><div class="evm-ready">Starts in <span data-until="${r.playAt}"></span></div></div>`;
    if (v.benched && ['intro', 'play'].includes(v.phase))
      return `${track(v)}${head}<div class="evm-locked"><div class="big">🪑</div><b>You're on the bench!</b><p>The crowd lost in the Danger Zone and you got picked. Back in ${v.benched === 1 ? 'after this game' : `${v.benched} games`}.</p></div>`;
    if (v.late) return `${track(v)}${head}<div class="evm-locked"><div class="big">👋</div><b>You're in, ${esc(v.me.name)}!</b><p>This game is already going. Watch the TV, you play in the next one.</p></div>`;
    if (v.phase === 'play') return `${head}${(r.done || Lc.sent) && !(r.game.id === 'fool' && r.stage === 2) ? lockedIn(v, ctx) : simpleStage(v, ctx)}`;
    if (v.phase === 'result') {
      const o = r.outcome;
      const rollLine = !o.roller
        ? `<p class="center">Nobody moves. Next game in <span data-until="${r.nextAt}"></span></p>`
        : o.myRoll
          ? `<button class="evm-btn big go roll" ${sendAttr('player', 'roll')}>🎲 ${o.bonus ? 'Roll again!' : 'Roll the dice!'}</button><p class="center small">Rolls by itself in <span data-until="${r.rollAt}"></span></p>`
          : `<p class="center">🎲 ${esc(o.roller.name)} is rolling${o.winner === 'crowd' ? ' for Everyone' : ''}…</p>`;
      return `${track(v)}${o.bonus ? '<div class="evm-card center"><b>🎲 Bonus roll!</b></div>' : resultCard(v, ctx)}${rollLine}`;
    }
    // moved
    return `${moveCard(v, ctx)}${track(v)}<p class="center">${r.move.finished ? '' : r.move.again ? 'Bonus roll coming up…' : 'Next game in'} <span data-until="${r.nextAt}"></span></p>`;
  }

  // ---------- big screen ----------

  // What the room looks at while phones are busy.
  function tvPrompt(v, { esc }) {
    const p = v.round.pub;
    const name = esc(oneName(v));
    switch (v.round.game.id) {
      case 'trivia':
        return `<div class="evm-q"><small>${esc(p.category)}</small>${esc(p.question)}</div><div class="evm-opts tvopts">${p.options.map((o) => `<div class="evm-opt">${esc(o)}</div>`).join('')}</div>`;
      case 'mind':
        return `<div class="evm-q">What is ${name} picking?</div><div class="evm-opts two"><div class="evm-opt c0">${esc(p.options[0])}</div><div class="evm-opt c1">${esc(p.options[1])}</div></div>`;
      case 'read':
        return `<div class="evm-q">${esc(p.prompt)}</div><div class="evm-opts two"><div class="evm-opt c0">${esc(p.options[0])}</div><div class="evm-opt c1">${esc(p.options[1])}</div></div>`;
      case 'hide':
        return `<div class="evm-q">${name} is hiding behind one of ${p.doors} doors…</div><div class="evm-doors tvdoors">${Array.from({ length: p.doors }, (_, i) => `<div class="evm-opt door">🚪<b>${i + 1}</b></div>`).join('')}</div>`;
      case 'guess':
        return `<div class="evm-q">${esc(p.question)}</div>`;
      case 'scramble':
        return `<div class="evm-q"><small>Unscramble it</small><span class="evm-letters">${esc(p.letters).split('').join(' ')}</span></div>`;
      case 'rex': {
        const rv = p.reveal;
        return `${chase(p)}${
          rv
            ? `<div class="evm-q">${esc(p.question)} = ${rv.answer}<small>${rv.side === 'one' ? `🦖 ${name} got it first. The T. rex closes in!` : rv.side === 'crowd' ? `🚙 ${esc(rv.name)} got it first. The jeep pulls away!` : 'Nobody got it in time.'}</small></div>`
            : p.question
              ? `<div class="evm-q"><small>Question ${p.q} of ${p.total} · <span data-until="${p.qEndsAt}"></span></small><span class="evm-math">${esc(p.question)}</span></div><div class="evm-opts tvopts">${p.options.map((o) => `<div class="evm-opt">${o}</div>`).join('')}</div>`
              : ''
        }<p class="center">First right answer moves. A wrong answer locks you out of that question.</p>`;
      }
      case 'eggs':
        return `${eggScene(v, p, esc)}<p class="center">Unscramble the eggs on your phone. First to solve it grabs them all.${p.qEndsAt ? ` Smashes in <span data-until="${p.qEndsAt}"></span>` : ''}</p>`;
      case 'shark':
        return `<div id="evm-sea"></div><p class="center">🦈 ${name} is the shark. Swimmers: tap LEFT, RIGHT, LEFT, RIGHT on your phone to get away!</p>`;
      case 'jump': {
        const outs = v.round.outIds || [];
        return `<div id="evm-tvrope">${ropeScene(v.round, v, 'tv')}</div><p class="center">Tap JUMP on your phone as the rope comes down to your feet. It keeps getting faster! ${v.cast.length - outs.length} still standing.</p>`;
      }
      case 'feud':
        return `<div class="evm-q"><small>We asked 100 people</small>${esc(p.question)}</div><p class="center">Type one answer. The more popular it is, the more points.</p>`;
      case 'survey':
        return `<div class="evm-q"><small>The crowd is the survey</small>${esc(p.prompt)}</div><p class="center">${name} has to match the crowd's most popular answer.</p>`;
      case 'never':
        return `<div class="evm-q"><small>Never have I ever…</small>${esc(p.prompt)}</div><p class="center">Crowd: answer honestly. ${name}: how many of them have?</p>`;
      case 'fool':
        return `<div class="evm-q"><small>${esc(p.category)}</small>${esc(p.question)}</div>${
          v.round.stage === 1 ? `<p class="center">The crowd is writing lies…</p>` : `<p class="center"><b>${name}, one of these is real:</b></p><div class="evm-opts tvopts">${p.options.map((o) => `<div class="evm-opt">${esc(o)}</div>`).join('')}</div>`
        }`;
      case 'sketch':
        return `<p class="center"><b>${esc(v.round.drawer.name)} is drawing.</b> Crowd guesses to keep it. ${name} guesses to steal it.</p><div id="evm-canvas-slot"></div>
          ${p.feed.length ? `<div class="evm-feed">${p.feed.map((f) => `<span><b>${esc(f.name)}:</b> ${esc(f.text)}</span>`).join('')}</div>` : ''}`;
      case 'hunt':
        return `<div class="evm-grid tvgrid">${[...p.grid].map((c) => `<div class="tile">${c}</div>`).join('')}</div><p class="center">Spell words on your phone by tapping touching letters.</p>`;
      case 'cats':
        return `<div class="evm-letter">${p.letter}</div><div class="evm-catlist">${p.cats.map((c) => `<span>${esc(c)}</span>`).join('')}</div><p class="center">${name} needs <b>${p.need}</b> answers nobody in the crowd also wrote.</p>`;
      default:
        return `<div class="evm-q">📱 Look at your phone!</div>`;
    }
  }

  function tvPanel(v, ctx) {
    const { esc } = ctx;
    const r = v.round;
    const host = ctx.role === 'host';
    if (v.phase === 'waiting') return `<div class="evm-card center"><div class="big">⏸️</div><h2>${v.one && !v.one.connected ? `Waiting for ${esc(v.one.name)} to come back…` : 'Waiting for a challenger…'}</h2></div>`;
    if (v.phase === 'over')
      return `<div class="evm-over ${v.winner}"><div class="big">🏆</div><h2>${esc(sideName(v, v.winner))} ${v.winner === 'one' ? 'wins' : 'win'} the race!</h2>
        <p>Games won: 👑 ${v.wins.one} · 👥 ${v.wins.crowd} · draws ${v.wins.draw}</p>
        ${v.mvps && v.mvps.length ? `<p>Crowd heroes: ${v.mvps.map((m) => `${esc(m.name)} (${m.n})`).join(' · ')}</p>` : ''}
        ${host ? `<button class="evm-btn big go" ${sendAttr('host', 'newRace')}>Rematch!</button>` : '<p>Tap Rematch on any phone.</p>'}</div>`;
    if (v.phase === 'nice')
      return `<div class="evm-nice"><div class="big">🥰</div><h2>Time out! ${esc(oneName(v))} won 3 in a row.</h2>
        <p>Everyone in the crowd has to say something nice to each other. Out loud.</p>
        <p class="small">The game doesn't go on until ${esc(oneName(v))} taps the button on their phone to confirm you did.</p></div>`;
    const head = `<div class="evm-ghead"><span class="gi">${r.game.icon}</span><b>${esc(r.game.name)}</b>${v.phase === 'play' && !['rex', 'eggs'].includes(r.game.id) ? `<span class="timer" data-until="${r.endsAt}"></span>` : ''}</div>`;
    if (v.phase === 'intro') return `${head}<div class="evm-card intro"><div class="huge-ico">${r.game.icon}</div><p>${esc(r.game.goal)}</p><div class="evm-ready">Starts in <span data-until="${r.playAt}"></span></div></div>`;
    if (v.phase === 'play') return `${ctx.now() - r.startedAt < 1400 ? '<div class="evm-splash">START!</div>' : ''}${head}<div class="evm-card">${tvPrompt(v, ctx)}${['sketch', 'shark', 'jump', 'rex', 'eggs'].includes(r.game.id) ? '' : `<div class="evm-in">${r.oneUp ? `${r.oneIn ? '👑 ✅' : '👑 …'} &nbsp; ` : ''}${r.of - (r.oneUp ? 1 : 0) > 0 ? `👥 ${r.in - (r.oneIn ? 1 : 0)} of ${r.of - (r.oneUp ? 1 : 0)} in` : ''}</div>`}</div>`;
    if (v.phase === 'result') {
      const o = r.outcome;
      return `${head}${resultCard(v, ctx)}${o.roller ? `<div class="evm-rolling">🎲 ${esc(o.roller.name)}, ${o.bonus ? 'roll again' : 'roll the dice'}! <span data-until="${r.rollAt}"></span></div>` : `<div class="evm-rolling">Nobody moves. Next game in <span data-until="${r.nextAt}"></span></div>`}`;
    }
    return `${moveCard(v, ctx)}`;
  }

  function hostPanel(v, { esc, state }) {
    const pill = (on, attrs, label) => `<button class="evm-seg ${on ? 'on' : ''}" ${attrs}>${label}</button>`;
    return `<div class="evm-gear-panel">
      <h3>Game controls</h3>
      <div class="row"><span>Who is Mike?</span>${v.cast.map((c) => pill(c.one, sendAttr('host', 'setOne', { playerId: c.id }), esc(c.name))).join('') || '<i>nobody has joined</i>'}</div>
      <div class="row"><span>Look</span>${pill(v.settings.look !== 'cartoon', sendAttr('host', 'settings', { look: 'arcade' }), '🕹️ Arcade')}${pill(v.settings.look === 'cartoon', sendAttr('host', 'settings', { look: 'cartoon' }), '🎈 Cartoon')}</div>
      <div class="row"><span>Board length</span>${v.lengths.map((n) => pill(v.settings.length === n, sendAttr('host', 'settings', { length: n }), `${n} squares`)).join('')}</div>
      <div class="row"><span>Keep it moving</span><button class="evm-seg" ${sendAttr('host', 'next')}>⏭ Skip the wait</button><button class="evm-seg" ${sendAttr('host', 'skip')}>🔁 Different game</button><button class="evm-seg" ${sendAttr('host', 'newRace')}>🏁 Restart race</button></div>
      <div class="row"><span>Play now</span>${(v.minis || []).map((m) => `<button class="evm-seg" ${sendAttr('host', 'play', { game: m.id })}>${m.icon} ${esc(m.name)}</button>`).join('')}</div>
      <div class="row"><span>Remove</span>${v.cast.map((c) => `<button class="evm-seg" data-remove="${c.id}" data-name="${esc(c.name)}">✕ ${esc(c.name)}</button>`).join('')}</div>
      <div class="row"><button class="evm-seg danger" data-act="end-game">End the game for everyone</button><button class="evm-seg" data-local="evm" data-gear="0">Close</button></div>
    </div>`;
  }

  function tv(v, ctx) {
    const { esc, state } = ctx;
    const host = ctx.role === 'host';
    const join = `<div class="evm-join"><img src="/qr/${esc(state.code)}.svg" alt=""><div><small>Join any time on your phone</small><b>${esc(location.host)}</b><small>code</small><strong>${esc(state.code)}</strong></div></div>`;
    // Full screen is for the big screen (host TV or an extra TV); hidden where the browser can't do it.
    const fsBtn = canFullscreen() ? `<button class="evm-gear evm-fs" data-evm-fullscreen title="Full screen">⛶</button>` : '';
    const gearBtn = `${fsBtn}${host ? `<button class="evm-gear" data-local="evm" data-gear="1" title="Game controls">⚙️</button>` : ''}`;
    if (v.phase === 'lobby') {
      const ready = v.one && v.crowdSize > 0;
      return `<section class="evm-tv lobby">${gearBtn}
        <header>${logo(v)}${join}</header>
        ${faceOff(v, ctx, 1.25)}
        <div class="evm-start">${
          host
            ? `<button class="evm-btn big go" ${ready ? sendAttr('host', 'begin') : 'disabled'}>${ready ? 'Start the race!' : !v.one ? 'Waiting for someone to be Mike…' : 'Waiting for challengers…'}</button>`
            : `<p>${ready ? `${esc(v.one.name)} starts the race from their phone.` : 'Waiting for players…'}</p>`
        }</div>
        ${gear && host ? hostPanel(v, ctx) : ''}
      </section>`;
    }
    // Between rounds the board takes over the screen: the dice, the move, and what was under the square.
    if (v.phase === 'moved')
      return `<section class="evm-tv onboard">${gearBtn}
        <header>${logo(v, true)}${track(v)}${join}</header>
        <div class="evm-mapwrap">${board(v)}<div class="evm-overlay">${moveCard(v, ctx)}<p class="center">${v.round.move.finished ? '' : v.round.move.again ? 'Bonus roll coming up…' : 'Next game in'} <span data-until="${v.round.nextAt}"></span></p></div></div>
        ${gear && host ? hostPanel(v, ctx) : ''}
      </section>`;
    const action = v.phase === 'play' && ['jump', 'shark', 'eggs', 'rex'].includes(v.round.game.id);
    return `<section class="evm-tv ${action ? 'action' : ''}">${gearBtn}
      <header>${logo(v, true)}${track(v)}${join}</header>
      <div class="evm-main">
        <div class="evm-right">${v.danger && ['intro', 'play'].includes(v.phase) ? '<div class="evm-danger">☠️ Danger Zone! If the crowd loses this one, somebody gets benched.</div>' : ''}${tvPanel(v, ctx)}</div>
        <div class="evm-left">${faceOff(v, ctx, 0.95)}</div>
      </div>
      ${gear && host ? hostPanel(v, ctx) : ''}
    </section>`;
  }

  // Full screen button: fills the TV with the game, tap again (or press Esc) to leave.
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  function canFullscreen() {
    const d = document.documentElement;
    return !!(d.requestFullscreen || d.webkitRequestFullscreen);
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-evm-fullscreen]')) return;
    const d = document.documentElement;
    const done = fsEl() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (d.requestFullscreen || d.webkitRequestFullscreen).call(d);
    if (done && done.catch) done.catch(() => {});
  });

  window.GameViews.evm = {
    art: { mike, river, crowd, LOOKS },
    local(data, v) {
      if (data.local !== 'evm') return;
      if (data.gear !== undefined) gear = data.gear === '1';
      if (data.picker !== undefined) picker = data.picker === '1';
      if (data.tool) tool = data.tool === 'erase' ? 'erase' : 'pen';
      if (data.chest !== undefined && v.round) {
        const Lc = local(v);
        const i = Number(data.chest);
        const picks = Lc.trap || [];
        Lc.trap = picks.includes(i) ? picks.filter((x) => x !== i) : picks.length < 2 ? [...picks, i] : picks;
      }
    },
    player(v, ctx) {
      cur = { v, ctx };
      return `<section class="evm-phone side-${v.side}">${phone(v, ctx)}</section>`;
    },
    host: (v, ctx) => tv(v, ctx),
    tv: (v, ctx) => tv(v, ctx),
    mounted(v, ctx) {
      cur = { v, ctx };
      mountCanvas(v, ctx);
      tick();
    },
    onStream(msg) {
      if (msg.type === 'swim') {
        sea = { n: msg.n, s: msg.s, pos: msg.pos, caught: msg.caught };
        return;
      }
      if (!canvas || msg.n !== canvasN) return;
      if (msg.type === 'sync') {
        wipe();
        for (const s of msg.segments) drawSeg(s.m, s.p);
      } else if (msg.type === 'seg') drawSeg(msg.m, msg.p);
    },
  };
})();
