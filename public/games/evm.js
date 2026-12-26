// Screens for Everyone Vs. Mike. See server/games/evm.js for the rules.
//
// The big screen (the host's TV) shows the board, the cast and what's happening. Phones are
// controllers: each mini-game puts its buttons there. Skill games (tapping, reactions, memory,
// stop-the-clock) run on the phone itself inside #evm-stage and send one result back.
window.GameViews = window.GameViews || {};

(() => {
  // ---------- characters (all original art, drawn as SVG) ----------
  //
  // One style for the whole cast: thick navy outlines, two-tone cel shading (every shape gets
  // a darker rim on its lower right), big readable eyes, and a silhouette you can tell apart
  // from across the room. Mike is a prize-fighter built like a fridge. The crowd are six
  // different kinds of out-of-shape, each with their own body, props and bad habits.

  const INK = '#1b1638';
  const SKIN = ['#f6c9a0', '#e8b088', '#c98d62', '#8d5a3b', '#f3d2b3', '#b9774f'];
  // The six crowd characters a player can pick (the picker shows one of each).
  const LOOKS = ['nerd', 'slob', 'noodle', 'sleepy', 'elder', 'gremlin'];
  const O = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

  let uid = 0;
  // Mix a color toward navy: the shade side of a shape.
  function dark(hex, by = 0.28) {
    const n = parseInt(hex.slice(1), 16);
    const mix = (c, t) => Math.round(c + (t - c) * by);
    return `#${[mix(n >> 16, 27), mix((n >> 8) & 255, 22), mix(n & 255, 70)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
  }
  // A filled, outlined shape with a cel-shaded rim: the dark tone underneath, the main color
  // slid up and left on top of it, clipped to the shape.
  function blob(d, fill, { sw = 3.5, dx = 3.5, dy = 3, extra = '' } = {}) {
    const id = `evmc${++uid}`;
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark(fill)}"/><path d="${d}" fill="${fill}" transform="translate(${-dx} ${-dy})" clip-path="url(#${id})"/>${extra ? `<g clip-path="url(#${id})">${extra}</g>` : ''}<path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  const circ = (cx, cy, rx, ry = rx) => `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${rx * 2},0 a${rx},${ry} 0 1,0 ${-rx * 2},0 Z`;
  const rrect = (x, y, w, h, r) => `M${x + r},${y} h${w - 2 * r} a${r},${r} 0 0 1 ${r},${r} v${h - 2 * r} a${r},${r} 0 0 1 ${-r},${r} h${-(w - 2 * r)} a${r},${r} 0 0 1 ${-r},${-r} v${-(h - 2 * r)} a${r},${r} 0 0 1 ${r},${-r} Z`;
  const line = (d, w = 3.5, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // A limb: a fat colored stroke with an outline.
  const limb = (d, color, w = 7) => `${line(d, w + 5)}${line(d, w, color)}`;
  // A big cartoon eye: white, pupil looking (lx, ly), a shine. `lid` 0-1 drops a sleepy eyelid.
  function eye(cx, cy, r, { lx = 0, ly = 0, lid = 0, skin = '#eee' } = {}) {
    const id = `evmc${++uid}`;
    return `<clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.5"/>
      <g clip-path="url(#${id})"><circle cx="${cx + lx}" cy="${cy + ly}" r="${r * 0.52}" fill="${INK}"/><circle cx="${cx + lx - r * 0.2}" cy="${cy + ly - r * 0.22}" r="${r * 0.18}" fill="#fff"/>
      ${lid ? `<rect x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2 * lid}" fill="${dark(skin, 0.15)}" stroke="${INK}" stroke-width="2"/>` : ''}</g>`;
  }
  const stink = (x1, x2, y) => `<g class="stink" fill="none" stroke="#7fbf3f" stroke-width="3.5" stroke-linecap="round"><path d="M${x1} ${y} q-5 -6 0 -12 q5 -6 0 -12"/><path d="M${x2} ${y + 4} q5 -6 0 -12 q-5 -6 0 -12"/></g>`;
  const fly = (x, y) => `<g class="fly" style="transform-origin:${x - 8}px ${y}px"><ellipse cx="${x}" cy="${y}" rx="3" ry="2.2" fill="${INK}"/><ellipse cx="${x - 2}" cy="${y - 3}" rx="3.2" ry="1.8" fill="#fffc" stroke="${INK}" stroke-width="0.8"/></g>`;
  const shadow = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.16}" fill="#0003"/>`;

  // Frankie: Mike's son and number one sidekick, a baby in a crown who sits on Mike's shoulder.
  function frankie(x, y, s = 1) {
    const skin = '#f8d3b0';
    return `<g class="frankie" transform="translate(${x} ${y}) scale(${s})">
      ${limb('M-5 23 q-3 7 -10 5', skin, 4)}${limb('M5 23 q3 7 10 5', skin, 4)}
      ${blob('M-9 10 Q-11 27 0 27 Q11 27 9 10 Z', '#ffffff', { sw: 2.5, dx: 2, dy: 2 })}
      ${limb('M-8 14 q-7 -1 -10 -7', skin, 3.5)}${limb('M8 14 q7 -1 10 -7', skin, 3.5)}
      ${blob(circ(0, 0, 13), skin, { sw: 2.5, dx: 2.5, dy: 2 })}
      <path d="M-3 -11 q3 -5 7 -1" fill="none" stroke="#8a5a2b" stroke-width="2.2" stroke-linecap="round"/>
      ${eye(-5, 0, 3.6, { lx: 0.6 })}${eye(5, 0, 3.6, { lx: 0.6 })}
      <circle cx="-9" cy="5" r="2.6" fill="#ff8f7a" opacity="0.6"/><circle cx="9" cy="5" r="2.6" fill="#ff8f7a" opacity="0.6"/>
      <path d="M-3.5 5 q3.5 5 7 0 z" fill="#b5334a" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      ${blob('M-11 -9 l1 -13 6 6 4 -9 4 9 6 -6 1 13 z', '#ffd23f', { sw: 2.5, dx: 1.5, dy: 1.5 })}
      <circle cx="0" cy="-13" r="1.8" fill="#ff4d6d" stroke="${INK}" stroke-width="1"/><circle cx="-7" cy="-12" r="1.2" fill="#3ec5ff"/><circle cx="7" cy="-12" r="1.2" fill="#3ec5ff"/>
    </g>`;
  }

  // Mike: a champion built like a fridge. Square jaw, flat-top, handlebar mustache, headband
  // with tails, a tank top with a star and a title belt. Frankie rides on his shoulder.
  function mike(size = 120, pose = '') {
    const skin = '#eab38a';
    // The right arm is the left one mirrored; the flex animation lives on the inner group.
    const arm = (flip) => `<g ${flip ? 'transform="translate(170 0) scale(-1 1)"' : ''}><g class="arm-${flip ? 'r' : 'l'}">
      ${blob('M44 86 Q18 88 12 62 Q10 50 20 46 Q20 36 30 38 Q36 30 42 40 Q52 44 48 58 Q58 62 58 76 Z', skin)}
      ${line('M24 60 q8 -6 14 2', 2.5)}
      ${blob(circ(27, 34, 12), skin)}${line('M20 31 h12 M21 36 h11', 2)}
      ${blob(rrect(15, 43, 26, 8, 3), '#2ec4b6', { sw: 3 })}
    </g></g>`;
    return `<svg class="evm-char evm-mike ${pose}" viewBox="0 0 170 190" width="${size}" height="${(size * 190) / 170}" aria-label="Mike">
      ${shadow(85, 182, 52)}
      ${blob(rrect(62, 140, 19, 30, 6), skin)}${blob(rrect(89, 140, 19, 30, 6), skin)}
      ${blob('M52 166 h30 q4 0 4 5 v7 h-38 v-6 q0 -6 4 -6 Z', '#ff4d4d')}${blob('M88 166 h30 q4 0 4 5 v7 h-38 v-6 q0 -6 4 -6 Z', '#ff4d4d')}
      ${line('M50 174 h34 M86 174 h34', 3, '#fff')}
      ${blob('M56 126 h58 l4 24 q-16 6 -31 -4 q-17 10 -35 4 Z', '#27306b')}
      ${arm(false)}${arm(true)}
      ${blob('M36 76 Q85 52 134 76 L120 134 Q85 144 50 134 Z', '#1e88e5', { dx: 5, dy: 4 })}
      ${blob('M62 68 Q85 100 108 68 Q85 60 62 68 Z', skin, { sw: 3 })}
      ${line('M85 84 v8 M72 80 q6 6 13 4 M98 80 q-6 6 -13 4', 2.2)}
      ${blob('M85 98 l5 10 11 1.5 -8 8 2 11 -10 -5.5 -10 5.5 2 -11 -8 -8 11 -1.5 Z', '#ffd23f', { sw: 3, dx: 2, dy: 2 })}
      ${blob(rrect(48, 124, 74, 15, 5), '#ffd23f')}${blob(rrect(73, 119, 24, 24, 6), '#ffe98a', { sw: 3 })}
      <text x="85" y="137" text-anchor="middle" font-size="15" font-weight="900" fill="${INK}" font-family="system-ui, sans-serif">M</text>
      ${blob(rrect(72, 58, 26, 16, 6), skin)}
      ${blob(circ(54, 44, 7), skin)}${blob(circ(116, 44, 7), skin)}
      ${blob('M58 22 Q58 12 85 12 Q112 12 112 22 L114 50 Q114 72 85 74 Q56 72 56 50 Z', skin, { dx: 4, dy: 3 })}
      ${blob('M56 30 Q54 4 85 4 Q116 4 114 30 L108 24 Q85 17 62 24 Z', '#3b2412')}
      ${blob('M54 24 Q85 15 116 24 L116 33 Q85 24 54 33 Z', '#2ec4b6', { sw: 3 })}
      <g class="tails">${blob('M54 26 l-16 -5 3 8 -8 3 z', '#2ec4b6', { sw: 3, dx: 1.5, dy: 1.5 })}${blob('M54 31 l-14 6 6 4 -3 7 z', '#2ec4b6', { sw: 3, dx: 1.5, dy: 1.5 })}</g>
      ${line('M61 36 l18 4 M109 36 l-18 4', 5.5, '#3b2412')}
      ${eye(72, 47, 6.5, { lx: 1, ly: 0.5, lid: 0.18, skin })}${eye(98, 47, 6.5, { lx: -1, ly: 0.5, lid: 0.18, skin })}
      ${blob('M80 50 q5 -3 10 0 q2 6 -5 7 q-7 -1 -5 -7 Z', dark(skin, 0.12), { sw: 2.5, dx: 1.5, dy: 1.5 })}
      ${blob('M70 66 Q85 76 100 66 Q85 70 70 66 Z', '#fff', { sw: 2.5, dx: 0, dy: 0 })}
      ${blob('M85 57 Q66 52 54 62 Q46 68 50 56 Q42 70 54 72 Q72 72 85 63 Q98 72 116 72 Q128 70 120 56 Q124 68 116 62 Q104 52 85 57 Z', '#3b2412', { dx: 2, dy: 2 })}
      ${frankie(133, 58, 0.95)}
    </svg>`;
  }

  // River: Mike's tiny sidekick. Bowl haircut, striped polo, and he never stops jumping
  // (the bounce is in the stylesheet).
  function river(size = 46) {
    const skin = '#f0c8a0';
    return `<svg class="evm-char evm-river" viewBox="0 0 70 92" width="${size}" height="${(size * 92) / 70}" aria-label="River">
      ${blob(rrect(23, 66, 10, 16, 4), '#3a4a8a', { sw: 3 })}${blob(rrect(37, 66, 10, 16, 4), '#3a4a8a', { sw: 3 })}
      ${blob(rrect(19, 79, 15, 8, 4), '#fff', { sw: 3 })}${blob(rrect(36, 79, 15, 8, 4), '#fff', { sw: 3 })}
      ${limb('M20 50 L6 34', skin, 5)}${limb('M50 50 L64 34', skin, 5)}
      ${blob(rrect(18, 44, 34, 26, 10), '#2f66d0', { extra: '<path d="M14 53 h42 v6 h-42 z M14 63 h42 v5 h-42 z" fill="#1b2a5c"/>' })}
      ${blob('M26 44 l9 8 9 -8 3 3 -12 10 -12 -10 z', '#d9c59a', { sw: 2.5, dx: 1, dy: 1 })}
      ${blob(circ(35, 27, 20), skin)}
      ${blob('M14 33 Q10 4 35 4 Q60 4 56 33 L51 33 L51 21 Q35 18 19 21 L19 33 Z', '#17131f', { dx: 3, dy: 3 })}
      <path d="M22 12 q10 -6 22 -2" fill="none" stroke="#4a4560" stroke-width="2.5" stroke-linecap="round"/>
      ${eye(28, 30, 4.6, { lx: 0.5 })}${eye(42, 30, 4.6, { lx: 0.5 })}
      <circle cx="21" cy="37" r="3.4" fill="#ff8f7a" opacity="0.55"/><circle cx="49" cy="37" r="3.4" fill="#ff8f7a" opacity="0.55"/>
      <path d="M28 38 Q35 47 42 38 Z" fill="#b5334a" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M31 39 h8 v2.5 h-8 z" fill="#fff"/>
    </svg>`;
  }

  // ----- the crowd: six kinds of weak and smelly -----
  // Each builder gets the skin tone and whether the player picked boy or girl (hair and a few
  // details change; the body type is the character).
  const BODIES = {
    // The Nerd: all neck and glasses. High-water pants, pocket protector, bow tie, buck teeth.
    nerd(skin, girl) {
      return `${shadow(50, 143, 20)}
        ${limb('M43 104 v30', skin, 4)}${limb('M57 104 v30', skin, 4)}
        ${blob(rrect(38, 96, 11, 26, 3), '#7a5230', { sw: 3 })}${blob(rrect(51, 96, 11, 26, 3), '#7a5230', { sw: 3 })}
        ${blob('M36 134 h14 v7 h-18 q0 -7 4 -7 Z', INK, { sw: 2 })}${blob('M52 134 h12 q4 0 4 7 h-16 Z', INK, { sw: 2 })}
        ${limb('M38 70 Q26 84 34 98', skin, 4)}${limb('M62 70 Q76 80 70 92', skin, 4)}
        ${blob(rrect(63, 84, 16, 20, 2), '#e63946', { sw: 2.5, dx: 2, dy: 2 })}${line('M67 90 h8 M67 95 h8', 1.8, '#fff')}
        ${blob(rrect(36, 64, 28, 36, 6), '#f4f6ff')}
        ${blob(rrect(52, 74, 9, 10, 1.5), '#dfe6ff', { sw: 2, dx: 1, dy: 1 })}${line('M54 72 v5 M57 71 v6', 1.8, '#1e88e5')}
        ${blob('M50 66 l-8 -4 v9 Z M50 66 l8 -4 v9 Z', '#e63946', { sw: 2.5, dx: 1, dy: 1 })}
        ${blob(rrect(46, 52, 8, 14, 3), skin, { sw: 3 })}
        ${blob(circ(50, 34, 17, 21), skin)}
        ${girl ? `${blob('M33 30 Q32 10 50 10 Q68 10 67 30 Q58 20 50 22 Q42 20 33 30 Z', '#5b3a1a')}${limb('M34 34 q-8 12 -4 26', '#5b3a1a', 6)}${limb('M66 34 q8 12 4 26', '#5b3a1a', 6)}` : blob('M33 28 Q30 8 52 10 Q70 12 67 28 Q60 18 46 20 L40 24 Z', '#5b3a1a')}
        ${blob(circ(42, 34, 9), '#dff3ff', { sw: 3, dx: 2, dy: 2 })}${blob(circ(60, 34, 9), '#dff3ff', { sw: 3, dx: 2, dy: 2 })}${line('M51 34 h1', 3)}
        <circle cx="43" cy="35" r="3" fill="${INK}"/><circle cx="59" cy="35" r="3" fill="${INK}"/><circle cx="38" cy="30" r="2" fill="#fff"/><circle cx="56" cy="30" r="2" fill="#fff"/>
        ${line('M44 48 q6 4 12 0', 2.5)}<rect x="47" y="48" width="3.5" height="5" fill="#fff" stroke="${INK}" stroke-width="1.5"/><rect x="50.5" y="48" width="3.5" height="5" fill="#fff" stroke="${INK}" stroke-width="1.5"/>
        ${stink(22, 80, 30)}${fly(82, 50)}`;
    },
    // The Slob: mostly belly. Stained tank top, stubble or curlers, never without a pizza slice.
    slob(skin, girl) {
      return `${shadow(50, 143, 28)}
        ${blob(rrect(34, 118, 13, 20, 5), skin, { sw: 3 })}${blob(rrect(53, 118, 13, 20, 5), skin, { sw: 3 })}
        ${blob('M28 134 h20 v8 h-24 q0 -8 4 -8 Z', '#8ecae6', { sw: 2.5 })}${blob('M52 134 h20 q4 0 4 8 h-24 Z', '#8ecae6', { sw: 2.5 })}
        ${blob(circ(50, 98, 29, 26), skin)}
        ${blob('M27 84 Q50 74 73 84 L76 108 Q50 122 24 108 Z', '#f2f0e6', { extra: '<circle cx="42" cy="100" r="5" fill="#e0a52c"/><circle cx="60" cy="92" r="3.5" fill="#c9543a"/><circle cx="55" cy="106" r="2.5" fill="#e0a52c"/>' })}
        ${line('M47 119 q3 3 6 0', 2.2)}
        ${limb('M26 88 Q14 98 20 110', skin, 8)}${limb('M74 88 Q88 92 84 76', skin, 8)}
        ${blob('M78 56 l16 6 -14 18 Z', '#f6b23c', { sw: 2.5, dx: 1.5, dy: 1.5, extra: '<circle cx="85" cy="64" r="2.6" fill="#c9302c"/><circle cx="82" cy="71" r="2" fill="#c9302c"/>' })}
        ${blob(circ(50, 52, 21, 19), skin)}
        ${line('M36 64 q14 9 28 0', 2.5, dark(skin, 0.3))}
        ${girl ? `${blob(circ(36, 34, 7), '#ff8fab', { sw: 2.5 })}${blob(circ(50, 30, 7), '#ff8fab', { sw: 2.5 })}${blob(circ(64, 34, 7), '#ff8fab', { sw: 2.5 })}${line('M33 34 h6 M47 30 h6 M61 34 h6', 1.8)}` : `${line('M36 36 q4 -8 8 -2 q3 -9 8 -2 q4 -8 8 0 q4 -5 6 2', 4, '#4a3524')}<g fill="${dark(skin, 0.45)}"><circle cx="40" cy="62" r="1"/><circle cx="45" cy="65" r="1"/><circle cx="55" cy="65" r="1"/><circle cx="60" cy="62" r="1"/><circle cx="50" cy="66" r="1"/></g>`}
        ${eye(42, 50, 5.5, { ly: 1.5, lid: 0.5, skin })}${eye(58, 50, 5.5, { ly: 1.5, lid: 0.5, skin })}
        ${blob(circ(50, 56, 4, 3), dark(skin, 0.15), { sw: 2, dx: 1, dy: 1 })}
        ${line('M44 62 q6 3 12 -1', 2.5)}
        ${stink(14, 88, 44)}${fly(22, 30)}${fly(86, 40)}`;
    },
    // The Noodle: seven feet of nothing. Knock knees, a jersey three sizes too big, and a
    // dumbbell that is winning.
    noodle(skin, girl) {
      return `${shadow(50, 143, 22)}
        ${limb('M44 92 L47 116 L41 136', skin, 4.5)}${limb('M56 92 L53 116 L59 136', skin, 4.5)}
        ${blob('M32 134 h14 v7 h-18 q0 -7 4 -7 Z', '#fff', { sw: 2.5 })}${blob('M54 134 h14 q4 0 4 7 h-18 Z', '#fff', { sw: 2.5 })}
        ${blob('M38 86 h24 l2 12 h-28 Z', '#222a5c', { sw: 3 })}
        ${limb('M36 60 Q22 80 28 108', skin, 4)}${limb('M64 60 Q78 80 72 108', skin, 4)}
        ${blob(rrect(60, 106, 26, 7, 3), '#8d99ae', { sw: 2.5, dx: 1, dy: 1 })}${blob(rrect(58, 102, 7, 15, 2), '#4a4e69', { sw: 2.5, dx: 1, dy: 1 })}${blob(rrect(81, 102, 7, 15, 2), '#4a4e69', { sw: 2.5, dx: 1, dy: 1 })}
        ${blob('M34 54 Q50 48 66 54 L64 90 Q50 94 36 90 Z', '#ff9f1c', { extra: '<path d="M30 62 h40 v4 h-40 z" fill="#fff"/>' })}
        <text x="50" y="84" text-anchor="middle" font-size="15" font-weight="900" fill="#fff" stroke="${INK}" stroke-width="0.8" font-family="system-ui, sans-serif">7</text>
        ${blob(rrect(46.5, 36, 7, 20, 3), skin, { sw: 3 })}
        ${blob(circ(50, 24, 13, 14), skin)}
        ${girl ? `${blob('M37 22 Q36 8 50 8 Q64 8 63 22 Q56 15 50 16 Q44 15 37 22 Z', '#c1440e')}${limb('M60 10 q14 -6 14 12', '#c1440e', 6)}` : blob('M36 22 q0 -8 4 -8 q0 -7 6 -5 q3 -6 8 -1 q6 -3 6 5 q5 0 4 9 Q56 14 50 16 Q44 14 36 22 Z', '#c1440e')}
        ${blob('M37 18 Q50 13 63 18 L63 23 Q50 18 37 23 Z', '#ff4d6d', { sw: 2.5, dx: 1, dy: 1 })}
        ${eye(45, 27, 4.2, { ly: -0.8 })}${eye(55, 27, 4.2, { ly: -0.8 })}
        ${line('M40 21 l6 2 M60 21 l-6 2', 2)}
        <ellipse cx="50" cy="34" rx="3" ry="2" fill="#b5334a" stroke="${INK}" stroke-width="2"/>
        <path d="M64 24 q3 5 0 8 q-3 -3 0 -8" fill="#7fd3ff" stroke="${INK}" stroke-width="1.2"/><path d="M34 30 q2 4 0 6 q-2 -2 0 -6" fill="#7fd3ff" stroke="${INK}" stroke-width="1.2"/>
        ${stink(24, 78, 22)}${fly(80, 60)}`;
    },
    // The Sleepyhead: hoodie up, bags under the eyes, coffee in hand, slippers on.
    sleepy(skin, girl) {
      return `${shadow(50, 143, 24)}
        ${blob(rrect(38, 110, 11, 24, 4), '#5c5f7a', { sw: 3 })}${blob(rrect(51, 110, 11, 24, 4), '#5c5f7a', { sw: 3 })}
        ${blob('M32 132 h18 v9 h-22 q0 -9 4 -9 Z', '#ffafcc', { sw: 2.5 })}${blob('M50 132 h18 q4 0 4 9 h-22 Z', '#ffafcc', { sw: 2.5 })}
        ${blob(circ(50, 44, 27, 26), '#7b5ea7')}
        ${blob('M28 70 Q50 60 72 70 L76 112 Q50 120 24 112 Z', '#7b5ea7', { dx: 4, dy: 3 })}
        ${blob('M38 94 h24 v12 q-12 4 -24 0 Z', dark('#7b5ea7', 0.18), { sw: 2.5, dx: 1, dy: 1 })}
        ${line('M45 70 v14 M55 70 v12', 2.2, '#fff')}<circle cx="45" cy="85" r="2" fill="#fff" stroke="${INK}" stroke-width="1"/><circle cx="55" cy="83" r="2" fill="#fff" stroke="${INK}" stroke-width="1"/>
        ${limb('M28 76 Q18 94 26 106', '#7b5ea7', 8)}${limb('M72 76 Q84 86 80 96', '#7b5ea7', 8)}
        ${blob('M72 90 h16 l-2 18 h-12 Z', '#fff', { sw: 2.5, dx: 1.5, dy: 1.5, extra: '<path d="M70 96 h20 v6 h-20 z" fill="#b08968"/>' })}${line('M78 86 q-3 -5 0 -9 M83 86 q3 -5 0 -9', 2, '#b8b8c8')}
        ${blob(circ(50, 46, 18, 17), skin)}
        ${girl ? `${blob('M33 44 Q32 28 50 28 Q68 28 67 44 Q60 34 50 36 Q40 34 33 44 Z', '#2b2118')}${blob(rrect(35, 26, 30, 9, 4), '#3a86ff', { sw: 2.5, dx: 1, dy: 1 })}${line('M40 30 q3 3 6 0 M54 30 q3 3 6 0', 1.8, '#fff')}` : `${blob('M32 40 Q32 22 50 22 Q68 22 68 40 Q50 32 32 40 Z', '#ef476f')}${blob(circ(50, 21, 4), '#fff', { sw: 2.5, dx: 1, dy: 1 })}`}
        ${eye(42, 47, 5.2, { ly: 2, lid: 0.62, skin })}${eye(58, 47, 5.2, { ly: 2, lid: 0.62, skin })}
        ${line('M37 54 q5 3 10 0 M53 54 q5 3 10 0', 2.2, dark(skin, 0.4))}
        <ellipse cx="50" cy="59" rx="4.5" ry="3.5" fill="#7a2338" stroke="${INK}" stroke-width="2.2"/>
        <text x="76" y="40" font-size="12" font-weight="900" fill="#fff" stroke="${INK}" stroke-width="2.5" paint-order="stroke" font-family="system-ui, sans-serif">z</text><text x="84" y="30" font-size="9" font-weight="900" fill="#fff" stroke="${INK}" stroke-width="2.2" paint-order="stroke" font-family="system-ui, sans-serif">z</text>
        ${stink(16, 84, 62)}${fly(20, 44)}`;
    },
    // The Elder: tiny, bent double, armed with a cane. Cardigan, slippers, and opinions.
    elder(skin, girl) {
      return `${shadow(52, 143, 24)}
        ${line('M80 86 q6 -8 10 -2 M84 84 L86 140', 4.5, '#7a5230')}
        ${blob(rrect(40, 116, 10, 20, 4), '#6b705c', { sw: 3 })}${blob(rrect(54, 116, 10, 20, 4), '#6b705c', { sw: 3 })}
        ${blob('M34 133 h18 v8 h-22 q0 -8 4 -8 Z', '#b56576', { sw: 2.5 })}${blob('M52 133 h18 q4 0 4 8 h-22 Z', '#b56576', { sw: 2.5 })}
        ${blob('M34 86 Q54 70 72 84 L70 120 Q52 126 36 120 Z', '#8ab17d', { dx: 4, dy: 3, extra: '<path d="M52 76 v50" stroke="#fff" stroke-width="2"/>' })}
        <g fill="#fff" stroke="${INK}" stroke-width="1.2"><circle cx="52" cy="94" r="2"/><circle cx="52" cy="104" r="2"/><circle cx="52" cy="114" r="2"/></g>
        ${limb('M66 90 Q78 92 84 98', '#8ab17d', 7)}${blob(circ(85, 99, 5), skin, { sw: 2.5, dx: 1, dy: 1 })}
        ${limb('M38 92 Q30 102 36 110', '#8ab17d', 7)}
        ${blob(circ(40, 68, 19, 18), skin)}
        ${girl ? `${blob(circ(48, 46, 9), '#d9d9e3')}${blob('M22 66 Q20 48 40 48 Q60 48 58 66 Q52 56 40 57 Q28 56 22 66 Z', '#d9d9e3')}<g fill="#fff" stroke="${INK}" stroke-width="1.3"><circle cx="31" cy="87" r="2.3"/><circle cx="37" cy="89" r="2.3"/><circle cx="43" cy="89" r="2.3"/><circle cx="49" cy="87" r="2.3"/></g>` : `${blob(circ(23, 66, 6), '#d9d9e3', { sw: 2.5, dx: 1, dy: 1 })}${blob(circ(57, 66, 6), '#d9d9e3', { sw: 2.5, dx: 1, dy: 1 })}${line('M34 54 q6 -4 12 0', 2, dark(skin, 0.3))}`}
        ${line('M28 60 l9 3 M52 60 l-9 3', 4, '#d9d9e3')}${line('M28 60 l9 3 M52 60 l-9 3', 1.5)}
        ${blob(circ(33, 68, 5.5), '#eaf6ff', { sw: 2.2, dx: 1, dy: 1 })}${blob(circ(47, 68, 5.5), '#eaf6ff', { sw: 2.2, dx: 1, dy: 1 })}${line('M38.5 68 h3', 2)}
        <circle cx="33.5" cy="68.5" r="2" fill="${INK}"/><circle cx="46.5" cy="68.5" r="2" fill="${INK}"/>
        ${blob(circ(40, 74, 3.5, 3), dark(skin, 0.18), { sw: 2, dx: 1, dy: 1 })}
        ${line('M33 80 q7 -4 14 0', 2.5)}
        ${stink(14, 66, 44)}${fly(72, 58)}`;
    },
    // The Gremlin: half the size, twice the head. Propeller cap or giant bow, runny nose,
    // one tooth missing, lollipop stuck to everything.
    gremlin(skin, girl) {
      return `${shadow(50, 143, 22)}
        ${blob(rrect(40, 122, 9, 14, 3), skin, { sw: 3 })}${blob(rrect(51, 122, 9, 14, 3), skin, { sw: 3 })}
        ${blob('M32 133 h18 v8 h-22 q0 -8 4 -8 Z', '#ff4d6d', { sw: 2.5 })}${blob('M50 133 h18 q4 0 4 8 h-22 Z', '#ff4d6d', { sw: 2.5 })}${line('M30 136 q-6 2 -4 6', 1.8, '#fff')}
        ${blob(rrect(36, 100, 28, 28, 8), '#3a86ff', { extra: '<path d="M30 106 h40 v5 h-40 z M30 117 h40 v5 h-40 z" fill="#ffd23f"/>' })}
        ${limb('M36 106 Q24 110 20 98', skin, 5)}${limb('M64 106 Q76 112 82 104', skin, 5)}
        ${line('M18 96 V78', 3, '#fff')}${blob(circ(18, 72, 9), '#ff70a6', { sw: 2.5, dx: 2, dy: 2, extra: '<path d="M18 72 m-5 0 a5 5 0 1 0 10 0 a3 3 0 1 0 -6 0" fill="none" stroke="#fff" stroke-width="2"/>' })}
        ${blob(circ(50, 72, 27, 25), skin, { dx: 4, dy: 3 })}
        ${girl ? `${blob('M23 70 Q22 46 50 46 Q78 46 77 70 Q66 56 50 58 Q34 56 23 70 Z', '#f4a261')}${blob('M50 46 l-20 -12 q-4 12 0 22 Z M50 46 l20 -12 q4 12 0 22 Z', '#ff4d6d')}${blob(circ(50, 46, 5), '#ff8fa3', { sw: 2.5, dx: 1, dy: 1 })}` : `${blob('M24 66 Q24 44 50 44 Q76 44 76 66 Q50 54 24 66 Z', '#2ec4b6')}${blob('M24 64 q26 -10 52 0 l8 4 q-34 -8 -60 2 Z', '#ffd23f', { sw: 2.5, dx: 1, dy: 1 })}${line('M50 44 v-8', 3)}${blob('M50 36 q-14 -8 -18 0 q4 6 18 0 Z M50 36 q14 -8 18 0 q-4 6 -18 0 Z', '#ff4d6d', { sw: 2.5, dx: 1, dy: 1 })}`}
        ${eye(40, 74, 7.5, { lx: 1.5, ly: -1 })}${eye(60, 74, 7.5, { lx: -1.5, ly: -1 })}
        <g fill="${dark(skin, 0.4)}"><circle cx="30" cy="82" r="1.2"/><circle cx="34" cy="85" r="1.2"/><circle cx="66" cy="85" r="1.2"/><circle cx="70" cy="82" r="1.2"/></g>
        <path d="M50 82 q-1 7 -1 9 q0 3 2.5 3 q2.500 0 2.500 -3 q0 -4 -2 -9 Z" fill="#9be564" stroke="${INK}" stroke-width="1.5"/>
        <path d="M38 88 Q50 100 62 88 Z" fill="#7a2338" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/><path d="M42 89 h6 v4 h-6 z M52 89 h6 v4 h-6 z" fill="#fff"/>
        ${stink(18, 84, 46)}${fly(84, 66)}`;
    },
  };

  // Everyone else. avatar = { g: 'boy' | 'girl', a: 0-5 }.
  function crowd(avatar, size = 70) {
    const av = avatar || { g: 'boy', a: 0 };
    const kind = LOOKS[av.a] || LOOKS[0];
    const skin = SKIN[(av.a * 2 + (av.g === 'girl' ? 3 : 0)) % SKIN.length];
    return `<svg class="evm-char evm-crowdie ${kind}" viewBox="0 0 100 148" width="${size}" height="${(size * 148) / 100}">${BODIES[kind](skin, av.g === 'girl')}</svg>`;
  }

  // ----- sprites for the big-screen action scenes (drawn here, animated by evm-stage.js) -----
  const MUSTACHE = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${blob('M0 0 Q-19 -5 -31 5 Q-39 11 -35 -1 Q-43 13 -31 15 Q-13 15 0 6 Q13 15 31 15 Q43 13 35 -1 Q39 11 31 5 Q19 -5 0 0 Z', '#3b2412', { sw: 3, dx: 2, dy: 2 })}</g>`;

  // Mike as a shark (facing right): still the headband, still the mustache, Frankie on the fin.
  function sharkMike() {
    const c = '#7f93ad';
    return `<svg viewBox="-20 -30 340 230">
      ${blob('M22 95 L-14 40 Q22 62 44 92 Q24 120 -12 152 Z', c)}
      ${blob('M112 44 Q128 -6 178 2 Q156 26 166 46 Z', c)}
      ${blob('M18 95 Q80 22 200 38 Q276 52 304 98 Q270 138 200 146 Q90 160 18 95 Z', c, { dx: 6, dy: 6, extra: '<path d="M30 110 Q120 150 210 142 Q270 134 300 104 L300 170 L20 170 Z" fill="#f2f6fb"/>' })}
      ${blob('M150 128 Q150 168 118 176 Q124 150 122 132 Z', dark(c, 0.15), { sw: 3 })}
      ${line('M168 72 q-6 14 0 28 M180 72 q-6 14 0 28 M192 74 q-6 13 0 26', 3, dark(c, 0.45))}
      ${blob('M214 112 Q258 122 298 102 Q272 142 226 138 Z', '#7a1f33', { sw: 3, dx: 0, dy: 0 })}
      <path d="M222 114 l6 10 6 -9 6 10 6 -9 6 10 6 -10 6 9 6 -10 6 8 6 -10 2 8" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      ${blob('M196 44 Q236 40 272 62 L268 74 Q232 54 194 58 Z', '#2ec4b6', { sw: 3 })}
      ${blob('M196 50 l-20 -8 4 10 -10 4 z', '#2ec4b6', { sw: 3, dx: 1, dy: 1 })}
      ${line('M226 66 l22 8', 6, '#3b2412')}${eye(240, 84, 9, { lx: 2, ly: 1, lid: 0.3, skin: c })}
      ${MUSTACHE(266, 98, 0.8)}
      ${frankie(140, 6, 0.95)}
    </svg>`;
  }

  // Mike as a T. rex (facing left).
  function rexMike() {
    const c = '#5fb76b';
    return `<svg viewBox="-10 -30 290 290">
      ${blob('M176 158 Q246 150 272 104 Q262 186 186 204 Z', c)}
      ${blob(rrect(118, 186, 30, 52, 10), c)}${blob(rrect(154, 190, 28, 48, 10), dark(c, 0.12))}
      ${blob('M100 232 h50 q6 0 6 8 v6 h-62 q0 -14 6 -14 Z', c, { sw: 3 })}${blob('M140 234 h46 q6 0 6 8 v4 h-58 q0 -12 6 -12 Z', dark(c, 0.12), { sw: 3 })}
      ${blob(circ(146, 148, 60, 54), c, { dx: 6, dy: 5, extra: '<ellipse cx="120" cy="170" rx="40" ry="34" fill="#e7f5c9"/>' })}
      ${blob('M92 92 Q118 110 108 160 L160 112 Q140 70 118 62 Z', c)}
      ${blob('M16 66 Q26 22 92 26 Q138 30 134 80 Q130 106 100 108 L28 108 Q8 96 16 66 Z', c, { dx: 5, dy: 4 })}
      ${blob('M32 112 L106 112 Q112 138 86 140 L46 138 Q28 130 32 112 Z', dark(c, 0.1), { sw: 3 })}
      <path d="M30 108 l5 9 5 -9 5 9 5 -9 5 9 5 -9 5 9 5 -9 5 9 5 -9 5 9 5 -9 5 9 5 -9" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      ${limb('M102 150 q-16 2 -22 14', c, 7)}${limb('M112 162 q-14 4 -18 16', dark(c, 0.12), 6)}
      ${blob('M34 34 Q84 20 132 44 L132 58 Q84 34 30 48 Z', '#2ec4b6', { sw: 3 })}
      ${blob('M132 48 l20 -8 -3 11 11 4 z', '#2ec4b6', { sw: 3, dx: 1, dy: 1 })}
      ${line('M40 56 l24 6', 6, '#3b2412')}${eye(54, 72, 10, { lx: -2, ly: 1, lid: 0.3, skin: c })}
      <circle cx="22" cy="78" r="2.5" fill="${INK}"/>
      ${MUSTACHE(52, 98, 0.85)}
      ${frankie(150, 78, 1.1)}
    </svg>`;
  }

  // The crowd's getaway jeep (facing left), with three terrified passengers.
  function jeep() {
    const head = (x, skin) => `${blob(circ(x, 40, 17), skin, { sw: 3 })}${eye(x - 6, 38, 5, { lx: 2 })}${eye(x + 6, 38, 5, { lx: 2 })}<ellipse cx="${x}" cy="50" rx="4" ry="5" fill="#7a2338" stroke="${INK}" stroke-width="2"/>`;
    return `<svg viewBox="0 0 260 170">
      ${head(92, SKIN[0])}${head(132, SKIN[3])}${head(172, SKIN[1])}
      ${blob('M24 78 L60 54 H210 Q236 54 240 84 V124 H18 V96 Q18 82 24 78 Z', '#ff8a3d', { dx: 6, dy: 5 })}
      ${blob('M66 60 H112 V84 H44 Z', '#bfe9ff', { sw: 3, dx: 2, dy: 2 })}
      ${blob(rrect(8, 108, 244, 16, 6), '#5c5f7a', { sw: 3 })}
      ${blob(circ(26, 96, 7), '#fff3a6', { sw: 3, dx: 1, dy: 1 })}
      ${blob(circ(70, 132, 28), '#2b2d42')}${blob(circ(70, 132, 12), '#d9d9e3', { sw: 3 })}
      ${blob(circ(194, 132, 28), '#2b2d42')}${blob(circ(194, 132, 12), '#d9d9e3', { sw: 3 })}
    </svg>`;
  }

  function bird() {
    return `<svg viewBox="0 0 140 110">
      ${blob('M96 60 l34 -14 -8 26 Z', '#2f7fd6', { sw: 3 })}
      ${blob(circ(64, 58, 40, 34), '#4aa8ff', { dx: 5, dy: 4, extra: '<ellipse cx="54" cy="74" rx="26" ry="18" fill="#dff1ff"/>' })}
      <g>${blob('M58 50 Q84 8 110 24 Q96 40 84 62 Z', '#2f7fd6', { sw: 3 })}</g>
      ${blob('M26 52 L2 60 L26 68 Z', '#ffb703', { sw: 3, dx: 1, dy: 1 })}
      ${eye(40, 48, 9, { lx: -2 })}
    </svg>`;
  }
  const eggArt = () => `<svg viewBox="0 0 100 124">${blob('M50 6 Q88 40 88 80 Q88 116 50 118 Q12 116 12 80 Q12 40 50 6 Z', '#fffdf5', { sw: 5, dx: 6, dy: 6 })}</svg>`;
  const netArt = () => `<svg viewBox="0 0 60 150"><line x1="30" y1="46" x2="30" y2="146" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><line x1="30" y1="46" x2="30" y2="146" stroke="#b07a45" stroke-width="6" stroke-linecap="round"/><path d="M6 14 Q30 70 54 14 Z" fill="#ffffffb0" stroke="${INK}" stroke-width="4"/><ellipse cx="30" cy="14" rx="25" ry="9" fill="none" stroke="${INK}" stroke-width="6"/></svg>`;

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

  // The animated big-screen scenes (Phaser, in evm-stage.js). False until the engine has loaded,
  // and on phones, where the plain scenes are used instead.
  const stageOn = () => !!(window.EvmStage && window.EvmStage.ok());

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
        return `${stageOn() ? '<div id="evm-phaser" class="half"></div>' : chase(p)}${
          rv
            ? `<div class="evm-q">${esc(p.question)} = ${rv.answer}<small>${rv.side === 'one' ? `🦖 ${name} got it first. The T. rex closes in!` : rv.side === 'crowd' ? `🚙 ${esc(rv.name)} got it first. The jeep pulls away!` : 'Nobody got it in time.'}</small></div>`
            : p.question
              ? `<div class="evm-q"><small>Question ${p.q} of ${p.total} · <span data-until="${p.qEndsAt}"></span></small><span class="evm-math">${esc(p.question)}</span></div><div class="evm-opts tvopts">${p.options.map((o) => `<div class="evm-opt">${o}</div>`).join('')}</div>`
              : ''
        }<p class="center">First right answer moves. A wrong answer locks you out of that question.</p>`;
      }
      case 'eggs':
        if (stageOn()) return `<div id="evm-phaser"></div><p class="center">${p.reveal ? (p.reveal.side === 'one' ? `<b>${name} swipes them all!</b>` : p.reveal.side === 'crowd' ? `<b>${esc(p.reveal.name)} got it. The crowd nets the eggs!</b>` : `<b>Splat. It was ${p.reveal.word}.</b>`) : `Word ${p.n} of ${p.total}. Unscramble the eggs on your phone! Smashes in <span data-until="${p.qEndsAt}"></span>`}</p>`;
        return `${eggScene(v, p, esc)}<p class="center">Unscramble the eggs on your phone. First to solve it grabs them all.${p.qEndsAt ? ` Smashes in <span data-until="${p.qEndsAt}"></span>` : ''}</p>`;
      case 'shark':
        if (stageOn()) return `<div id="evm-phaser"></div><p class="center">${name} is the shark. Swimmers: tap LEFT, RIGHT, LEFT, RIGHT on your phone to get away!</p>`;
        return `<div id="evm-sea"></div><p class="center">🦈 ${name} is the shark. Swimmers: tap LEFT, RIGHT, LEFT, RIGHT on your phone to get away!</p>`;
      case 'jump': {
        const outs = v.round.outIds || [];
        if (stageOn()) return `<div id="evm-phaser"></div><p class="center">Tap JUMP on your phone as the rope comes down to your feet. It keeps getting faster! ${v.cast.length - outs.length} still standing.</p>`;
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
    if (window.EvmStage) window.EvmStage.preload(); // get the game engine loading while people join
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
    art: { mike, river, crowd, LOOKS, sharkMike, rexMike, jeep, bird, eggArt, netArt },
    swings,
    seaNow,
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
      if (window.EvmStage && ctx.role !== 'player') window.EvmStage.mount(document.getElementById('evm-phaser'), v, ctx);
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
