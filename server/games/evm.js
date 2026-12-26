// Everyone Vs. Mike: a board-game race between one player ("the One", Mike by default) and
// everybody else ("the crowd").
//
// Each round is a quick mini-game played on every phone at once, always the One against the
// crowd. Whoever wins rolls a die and moves their piece along the board. The square they land
// on decides the next mini-game, or does something to the race (shortcut, banana peel, swap
// places...). First piece to the finish wins.
//
// The mini-games all have the same shape: everybody sends in exactly one entry (an answer, a
// pick, a tap count, a reaction time...), then the round is settled by comparing the One's
// entry with the crowd's. Skill games compare the One with the crowd's average or median, so
// it stays fair whether the crowd is 2 people or 20.
//
// Team scores are never touched: this game ignores the red/blue teams.

const trivia = require('./trivia');
const cleanAvatar = (a) => require('../rooms').cleanAvatar(a); // looked up late: rooms.js loads this file
const DATA = require('../data/evm');
const pictionary = require('./pictionary');

// The dictionary for Word Hunt (an-array-of-english-words, MIT license), loaded on first use.
let DICT = null;
function dict() {
  if (!DICT) {
    const mask = (w) => [...w].reduce((m, c) => m | (1 << (c.charCodeAt(0) - 97)), 0);
    const words = require('an-array-of-english-words').filter((w) => w.length >= 3 && w.length <= 10);
    DICT = { set: new Set(words), list: words.filter((w) => w.length <= 6).map((w) => [w, mask(w)]) };
  }
  return DICT;
}

const INTRO_MS = 8000; // "next game is..." before it starts
const ROLL_MS = 8000; // the winner has this long to tap Roll before the die rolls itself
const MOVED_MS = 6000; // the move stays up this long before the next game
const DRAW_MS = 8000; // a draw stays up this long
const GRACE_MS = 1500; // phones get this long past the clock to send a result in
const LENGTHS = [20, 30, 40];
const DEFAULT_LENGTH = 30;
const ONE_COLOR = '#ffb703';
const CROWD_COLOR = '#2ec4b6';

const now = () => Date.now();
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const pickFrom = (arr, random) => arr[Math.floor(random() * arr.length)];
const sum = (arr) => arr.reduce((a, b) => a + b, 0);
const avg = (arr) => (arr.length ? sum(arr) / arr.length : 0);
const round1 = (n) => Math.round(n * 10) / 10;
const secs = (ms) => `${(ms / 1000).toFixed(1)}s`;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function median(values) {
  const a = [...values].sort((x, y) => x - y);
  if (!a.length) return NaN;
  const mid = Math.floor(a.length / 2);
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
}

function shuffle(arr, random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// An item from `list` not used yet tonight (remembered on the room, so it survives game switches).
function fresh(api, key, list) {
  const seenAll = (api.memory.evmSeen = api.memory.evmSeen || {});
  const seen = (seenAll[key] = seenAll[key] || []);
  if (seen.length >= list.length) seen.length = 0;
  const left = list.map((_, i) => i).filter((i) => !seen.includes(i));
  const i = pickFrom(left, api.random);
  seen.push(i);
  return list[i];
}

function int(x, lo, hi, msg = 'Pick one of the options') {
  const n = Number(x);
  if (!Number.isInteger(n) || n < lo || n > hi) throw new Error(msg);
  return n;
}

function number(text) {
  const n = Number(String(text ?? '').replace(/[,\s]/g, ''));
  if (String(text ?? '').trim() === '' || !Number.isFinite(n) || n < 0 || n > 1e9) throw new Error('Type a number');
  return Math.round(n);
}

// Votes per option, and the single most-picked option (null when the top spot is tied or empty).
function tally(entries, size) {
  const counts = Array(size).fill(0);
  for (const e of entries) counts[e.v]++;
  const top = Math.max(...counts);
  const tops = counts.flatMap((c, i) => (c === top && top > 0 ? [i] : []));
  return { counts, pick: tops.length === 1 ? tops[0] : null };
}

const ids = (entries) => entries.map((e) => e.id);

// Closest to `answer` wins: the One's guess against the middle of the crowd's guesses.
function closest(answer, one, crowd, unit = '') {
  const crowdGuess = round1(median(crowd.map((e) => e.v)));
  const oneErr = Math.abs(one.v - answer);
  const crowdErr = Math.abs(crowdGuess - answer);
  const nearest = Math.min(...crowd.map((e) => Math.abs(e.v - answer)));
  const fmt = (n) => `${n.toLocaleString('en-US')}${unit}`;
  return {
    winner: oneErr < crowdErr ? 'one' : crowdErr < oneErr ? 'crowd' : 'draw',
    cmp: { one: fmt(one.v), crowd: `${fmt(crowdGuess)} (middle guess)` },
    notes: [`The answer: ${fmt(answer)}`],
    best: ids(crowd.filter((e) => Math.abs(e.v - answer) === nearest)),
  };
}

// Higher (or lower) number wins: the One against the crowd's average or median.
function versus({ one, crowd, lower = false, middle = avg, show, crowdLabel, bestNote }) {
  const crowdScore = round1(middle(crowd.map((e) => e.v)));
  const better = (a, b) => (lower ? a < b : a > b);
  const bestValue = crowd.map((e) => e.v).reduce((a, b) => (better(b, a) ? b : a));
  const best = crowd.filter((e) => e.v === bestValue);
  return {
    winner: better(one.v, crowdScore) ? 'one' : better(crowdScore, one.v) ? 'crowd' : 'draw',
    cmp: { one: show(one.v), crowd: `${show(crowdScore)} (${crowdLabel})` },
    notes: crowd.length > 1 ? [`${bestNote}: ${best.map((e) => e.name).join(', ')} (${show(bestValue)})`] : [],
    best: ids(best),
  };
}

const RPS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
const RPS_ICON = { rock: '✊', paper: '✋', scissors: '✌️' };
const FALSE_START = 9999;
const reaction = (ms) => (ms >= FALSE_START ? 'false start' : `${ms} ms`);

// ---------- the mini-games ----------
//
// Each one: name, icon, seconds (time to play), goal (one line, {one} is the One's name),
//   setup(api, ctx)        -> { pub, secret }: pub goes to every phone, secret stays here
//   parse(payload, role, round) -> the entry to store, or throws a friendly error
//   resolve(round, one, crowd, ctx) -> { winner: 'one'|'crowd'|'draw', cmp: {one, crowd}, notes, best }
//       one / crowd entries look like { id, name, v, at } (at = ms since the game started)
//   noForfeit: this game settles itself even if a side sent nothing in.

const MINI = {
  trivia: {
    name: 'Trivia Showdown',
    icon: '❓',
    seconds: 20,
    goal: "Same question for everyone. The crowd's answer is whatever most of them pick. Both right? The faster side wins.",
    setup(api) {
      const seen = new Set((api.memory.triviaSeen = api.memory.triviaSeen || []));
      const pool = trivia.questions.flatMap((q, i) => (q.level <= 4 ? [i] : []));
      const left = pool.filter((i) => !seen.has(i));
      const i = pickFrom(left.length ? left : pool, api.random);
      api.memory.triviaSeen.push(i);
      const q = trivia.questions[i];
      const order = shuffle([0, 1, 2, 3], api.random);
      return { pub: { category: q.category, question: q.question, options: order.map((k) => q.answers[k]) }, secret: { correct: order.indexOf(q.correct) } };
    },
    parse: (p) => int(p.v, 0, 3),
    resolve(r, one, crowd) {
      const { correct } = r.secret;
      const { counts, pick } = tally(crowd, 4);
      const oneRight = one.v === correct;
      const crowdRight = pick === correct;
      const rightOnes = crowd.filter((e) => e.v === correct).sort((a, b) => a.at - b.at);
      const crowdMs = median(rightOnes.map((e) => e.at));
      let winner = 'draw';
      if (oneRight && crowdRight) winner = one.at <= crowdMs ? 'one' : 'crowd';
      else if (oneRight) winner = 'one';
      else if (crowdRight) winner = 'crowd';
      const opt = r.pub.options;
      return {
        winner,
        cmp: {
          one: `${oneRight ? '✓' : '✗'} ${opt[one.v]}${oneRight && crowdRight ? ` (${secs(one.at)})` : ''}`,
          crowd: pick === null ? '✗ Split vote' : `${crowdRight ? '✓' : '✗'} ${opt[pick]}${oneRight && crowdRight ? ` (${secs(crowdMs)})` : ''}`,
        },
        notes: [`The answer: ${opt[correct]}`, `Crowd votes: ${opt.map((o, i) => (counts[i] ? `${o} ×${counts[i]}` : '')).filter(Boolean).join(' · ')}`],
        best: ids(rightOnes.slice(0, 1)),
      };
    },
  },

  mind: {
    name: 'Mind Reader',
    icon: '🔮',
    seconds: 15,
    goal: '{one} secretly picks one. Everyone else guesses which. The crowd wins if most of them read {one} right.',
    setup(api) {
      return { pub: { options: [...fresh(api, 'mind', DATA.THIS_OR_THAT)] } };
    },
    parse: (p) => int(p.v, 0, 1),
    resolve(r, one, crowd) {
      const { counts, pick } = tally(crowd, 2);
      const opt = r.pub.options;
      return {
        winner: pick === null ? 'draw' : pick === one.v ? 'crowd' : 'one',
        cmp: { one: opt[one.v], crowd: pick === null ? 'Split down the middle' : `Guessed ${opt[pick]}` },
        notes: [`Guesses: ${opt[0]} ×${counts[0]} · ${opt[1]} ×${counts[1]}`],
        best: ids(crowd.filter((e) => e.v === one.v)),
      };
    },
  },

  read: {
    name: 'Read the Room',
    icon: '🗳️',
    seconds: 15,
    goal: 'The crowd votes. {one} predicts which side gets more votes. Get it right and {one} wins.',
    setup(api) {
      const [prompt, a, b] = fresh(api, 'read', DATA.WOULD_YOU_RATHER);
      return { pub: { prompt, options: [a, b] } };
    },
    parse: (p) => int(p.v, 0, 1),
    resolve(r, one, crowd) {
      const { counts, pick } = tally(crowd, 2);
      const opt = r.pub.options;
      return {
        winner: pick === null ? 'draw' : pick === one.v ? 'one' : 'crowd',
        cmp: { one: `Predicted: ${opt[one.v]}`, crowd: pick === null ? 'A dead-even split' : `Voted: ${opt[pick]}` },
        notes: [`Votes: ${opt[0]} ×${counts[0]} · ${opt[1]} ×${counts[1]}`],
        best: ids(crowd.filter((e) => e.v === pick)),
      };
    },
  },

  hide: {
    name: 'Hide & Seek',
    icon: '🚪',
    seconds: 15,
    goal: '{one} hides behind a door. Everyone else opens one door each. Find {one} and the crowd wins.',
    setup(api, ctx) {
      return { pub: { doors: clamp(Math.ceil(ctx.crowd * 1.5) + 1, 4, 12) } };
    },
    parse: (p, role, r) => int(p.v, 0, r.pub.doors - 1),
    resolve(r, one, crowd) {
      const found = crowd.filter((e) => e.v === one.v);
      const opened = new Set(crowd.map((e) => e.v)).size;
      return {
        winner: found.length ? 'crowd' : 'one',
        cmp: { one: `Hid behind door ${one.v + 1}`, crowd: found.length ? `Found by ${found.map((e) => e.name).join(', ')}` : `Opened ${plural(opened, 'door')}, all empty` },
        notes: [],
        best: ids(found),
      };
    },
  },

  trap: {
    name: 'Booby Trap',
    icon: '💣',
    seconds: 15,
    goal: '{one} rigs 2 of the 4 chests. Everyone else opens one. The crowd wins if more of them stay safe than get caught.',
    setup: () => ({ pub: { chests: 4, traps: 2 } }),
    parse(p, role) {
      if (role !== 'one') return int(p.v, 0, 3);
      const picks = Array.isArray(p.v) ? [...new Set(p.v.map((x) => int(x, 0, 3)))] : [];
      if (picks.length !== 2) throw new Error('Rig exactly 2 chests');
      return picks.sort();
    },
    resolve(r, one, crowd) {
      const caught = crowd.filter((e) => one.v.includes(e.v));
      const safe = crowd.filter((e) => !one.v.includes(e.v));
      return {
        winner: safe.length > caught.length ? 'crowd' : caught.length > safe.length ? 'one' : 'draw',
        cmp: { one: `Rigged chests ${one.v.map((c) => c + 1).join(' and ')}`, crowd: `${safe.length} safe, ${caught.length} caught` },
        notes: caught.length ? [`Caught: ${caught.map((e) => e.name).join(', ')}`] : [],
        best: ids(safe),
      };
    },
  },

  rps: {
    name: 'Rock Paper Scissors',
    icon: '✊',
    seconds: 12,
    goal: "Everyone throws against {one} at once. The crowd wins if more of them beat {one} than lose.",
    setup: () => ({ pub: {} }),
    parse(p) {
      if (!RPS[p.v]) throw new Error('Pick rock, paper or scissors');
      return p.v;
    },
    resolve(r, one, crowd) {
      const won = crowd.filter((e) => RPS[e.v] === one.v);
      const lost = crowd.filter((e) => RPS[one.v] === e.v);
      return {
        winner: won.length > lost.length ? 'crowd' : lost.length > won.length ? 'one' : 'draw',
        cmp: { one: `${RPS_ICON[one.v]} ${one.v}`, crowd: `${won.length} won, ${lost.length} lost, ${crowd.length - won.length - lost.length} tied` },
        notes: [`The crowd threw: ${Object.keys(RPS).map((k) => `${RPS_ICON[k]} ×${crowd.filter((e) => e.v === k).length}`).join(' · ')}`],
        best: ids(won),
      };
    },
  },

  guess: {
    name: 'Closest Guess',
    icon: '🎯',
    seconds: 25,
    goal: "Type your best guess. {one}'s guess goes up against the crowd's middle guess. Closest wins.",
    setup(api) {
      const [question, answer] = fresh(api, 'guess', DATA.NUMBERS);
      return { pub: { question }, secret: { answer } };
    },
    parse: (p) => number(p.text ?? p.v),
    resolve: (r, one, crowd) => closest(r.secret.answer, one, crowd),
  },

  count: {
    name: "Count 'Em",
    icon: '🍒',
    seconds: 20,
    goal: "A pile flashes up for a few seconds. How many were there? Closest wins: {one} against the crowd's middle guess.",
    setup(api) {
      return { pub: { n: 17 + Math.floor(api.random() * 30), icon: pickFrom(['🍒', '🍋', '🫒', '🧊', '⭐', '🍊'], api.random), showMs: 4000, seed: Math.floor(api.random() * 1e6) } };
    },
    parse: (p) => number(p.text ?? p.v),
    resolve: (r, one, crowd) => closest(r.pub.n, one, crowd),
  },

  tug: {
    name: 'Tug of War',
    icon: '🪢',
    seconds: 16,
    goal: "Tap as fast as you can for 10 seconds. {one}'s taps go up against the crowd's average.",
    setup: () => ({ pub: { countdown: 3, tapSeconds: 10 } }),
    parse: (p) => int(p.v, 0, 400, 'Bad tap count'),
    resolve: (r, one, crowd) => versus({ one, crowd, show: (n) => plural(n, 'tap'), crowdLabel: 'average', bestNote: 'Fastest fingers' }),
  },

  draw: {
    name: 'Quick Draw',
    icon: '🤠',
    seconds: 13,
    goal: "Wait for green, then tap. Tap early and it's a false start. {one}'s time goes up against the crowd's middle time.",
    setup: () => ({ pub: { minDelay: 2000, maxDelay: 5000 } }),
    parse: (p) => int(p.v, 1, FALSE_START, 'Bad time'),
    resolve: (r, one, crowd) => versus({ one, crowd, lower: true, middle: median, show: reaction, crowdLabel: 'middle time', bestNote: 'Quickest draw' }),
  },

  memory: {
    name: 'Simon Says',
    icon: '🧠',
    seconds: 26,
    goal: "Watch the colors flash, then tap them back in order. {one}'s score goes up against the crowd's average.",
    setup(api) {
      return { pub: { seq: Array.from({ length: 7 }, () => Math.floor(api.random() * 4)), flashMs: 650 } };
    },
    parse: (p, role, r) => int(p.v, 0, r.pub.seq.length, 'Bad score'),
    resolve: (r, one, crowd) => versus({ one, crowd, show: (n) => `${n} of ${r.pub.seq.length}`, crowdLabel: 'average', bestNote: 'Best memory' }),
  },

  scramble: {
    name: 'Word Scramble',
    icon: '🔤',
    seconds: 35,
    noForfeit: true,
    goal: 'Unscramble the word. {one} wins by solving it before half the crowd does.',
    setup(api) {
      const word = fresh(api, 'scramble', DATA.SCRAMBLE_WORDS);
      let letters = word.split('');
      for (let i = 0; i < 20 && letters.join('') === word; i++) shuffle(letters, api.random);
      if (letters.join('') === word) letters = letters.reverse();
      return { pub: { letters: letters.join('').toUpperCase() }, secret: { word } };
    },
    parse(p, role, r) {
      const text = String(p.text ?? p.v ?? '').toLowerCase().replace(/[^a-z]/g, '');
      if (!text) throw new Error('Type the word');
      if (text !== r.secret.word) throw new Error('Not it. Keep trying!');
      return true;
    },
    resolve(r, one, crowd, ctx) {
      const solved = [...crowd].sort((a, b) => a.at - b.at);
      const need = Math.ceil(ctx.crowd / 2);
      const crowdMs = solved.length >= need ? solved[need - 1].at : Infinity;
      const oneMs = one ? one.at : Infinity;
      return {
        winner: oneMs < crowdMs ? 'one' : crowdMs < oneMs ? 'crowd' : 'draw',
        cmp: {
          one: one ? `Solved in ${secs(oneMs)}` : 'Never got it',
          crowd: crowdMs < Infinity ? `Half solved it by ${secs(crowdMs)}` : `${solved.length} of ${ctx.crowd} solved it (needed ${need})`,
        },
        notes: [`The word: ${r.secret.word.toUpperCase()}`, ...(solved.length ? [`First in the crowd: ${solved[0].name} (${secs(solved[0].at)})`] : [])],
        best: ids(solved.slice(0, 1)),
      };
    },
  },
};


// ----- T. Rex Chase: ten math problems, one at a time -----

const REX_QUESTION_MS = 9000; // nobody gets it in time: nobody moves
const REX_REVEAL_MS = 1700;

// Mental math that gets a little harder as the chase goes on.
function mathProblem(n, random) {
  const rnd = (lo, hi) => lo + Math.floor(random() * (hi - lo + 1));
  let text;
  let answer;
  const kind = n < 3 ? rnd(0, 1) : rnd(0, 4);
  if (kind === 0) {
    const a = rnd(12, 60 + n * 6);
    const b = rnd(8, 40 + n * 4);
    [text, answer] = [`${a} + ${b}`, a + b];
  } else if (kind === 1) {
    const a = rnd(3, 9 + Math.min(3, Math.floor(n / 3)));
    const b = rnd(3, 12);
    [text, answer] = [`${a} × ${b}`, a * b];
  } else if (kind === 2) {
    const a = rnd(40, 99 + n * 5);
    const b = rnd(11, 39);
    [text, answer] = [`${a} − ${b}`, a - b];
  } else if (kind === 3) {
    const b = rnd(3, 12);
    const q = rnd(3, 12);
    [text, answer] = [`${b * q} ÷ ${b}`, q];
  } else {
    const a = rnd(3, 9);
    const b = rnd(3, 9);
    const c = rnd(4, 20);
    [text, answer] = [`${a} × ${b} + ${c}`, a * b + c];
  }
  const options = new Set([answer]);
  for (const d of shuffle([1, -1, 2, -2, 10, -10, 3, -3], random)) if (options.size < 4 && answer + d > 0) options.add(answer + d);
  const list = shuffle([...options], random);
  return { text, options: list, correct: list.indexOf(answer) };
}

// ctx = { state, api }. Puts the next problem up, or ends the chase.
function rexAsk(r, ctx) {
  const { pub } = r;
  const { rex } = r.secret;
  if (pub.gap <= 0 || rex.asked >= pub.total) return stageDone(ctx.state, ctx.api);
  const prob = mathProblem(rex.asked, ctx.api.random);
  rex.asked++;
  r.secret.correct = prob.correct;
  Object.assign(pub, { q: rex.asked, question: prob.text, options: prob.options, qEndsAt: now() + REX_QUESTION_MS, reveal: null, locked: [] });
  const q = rex.asked;
  ctx.api.schedule(REX_QUESTION_MS, () => ctx.state.round === r && ctx.state.phase === 'play' && pub.q === q && !pub.reveal && rexClose(r, ctx, null, null));
}

// Somebody got it (side 'one' or 'crowd'), or time ran out (side null).
function rexClose(r, ctx, side, player) {
  const { pub } = r;
  const { rex } = r.secret;
  if (side) rex.score[side]++;
  if (side === 'one') pub.gap--;
  if (side === 'crowd') {
    pub.gap++;
    rex.heroes[player.id] = (rex.heroes[player.id] || 0) + 1;
  }
  pub.reveal = { side, name: player ? player.name : null, answer: pub.options[r.secret.correct] };
  pub.qEndsAt = null;
  const q = pub.q;
  ctx.api.schedule(REX_REVEAL_MS, () => ctx.state.round === r && ctx.state.phase === 'play' && pub.q === q && rexAsk(r, ctx));
}

// ----- Egg Scramble: five scrambled words, one at a time -----

const EGG_WORD_MS = 25000; // nobody solves it: the eggs smash
const EGG_REVEAL_MS = 2600;

function eggsDrop(r, ctx) {
  const { pub } = r;
  const { eggs } = r.secret;
  if (eggs.asked >= pub.total) return stageDone(ctx.state, ctx.api);
  const word = fresh(ctx.api, 'scramble', DATA.SCRAMBLE_WORDS);
  let letters = word.split('');
  for (let i = 0; i < 20 && letters.join('') === word; i++) shuffle(letters, ctx.api.random);
  if (letters.join('') === word) letters.reverse();
  eggs.asked++;
  r.secret.word = word;
  Object.assign(pub, { n: eggs.asked, letters: letters.join('').toUpperCase(), qEndsAt: now() + EGG_WORD_MS, reveal: null });
  const n = eggs.asked;
  ctx.api.schedule(EGG_WORD_MS, () => ctx.state.round === r && ctx.state.phase === 'play' && pub.n === n && !pub.reveal && eggsClose(r, ctx, null, null));
}

// Someone solved it (their side nets one egg per letter), or time ran out and the eggs smash.
function eggsClose(r, ctx, side, player) {
  const { pub } = r;
  const { eggs } = r.secret;
  if (side) pub.eggs[side] += r.secret.word.length;
  if (side === 'crowd') eggs.heroes[player.id] = (eggs.heroes[player.id] || 0) + 1;
  pub.reveal = { side, name: player ? player.name : null, word: r.secret.word.toUpperCase() };
  pub.qEndsAt = null;
  const n = pub.n;
  ctx.api.schedule(EGG_REVEAL_MS, () => ctx.state.round === r && ctx.state.phase === 'play' && pub.n === n && eggsDrop(r, ctx));
}

// Survey questions with ranked answers, from the ProtoQA dataset (CC BY 4.0, https://github.com/iesl/protoqa-data).
const SURVEYS = require('../data/evm-surveys.json');

const cleanText = (x) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
const stem = (w) => w.replace(/(ies)$/, 'y').replace(/(es|s|ing|ed)$/, '');
const words = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(' ').filter((w) => w.length > 2 && !['the', 'and', 'for', 'your', 'you', 'with', 'their'].includes(w)).map(stem);
// Loose matching for typed answers: small typos, plurals, or sharing a key word ("sun hat" / "hat").
// A board answer like "trunk/box" matches either half.
function sameAnswer(guess, answer) {
  return answer.split('/').some((alt) => {
    if (pictionary.isRight(guess, alt)) return true;
    const a = words(guess);
    const b = words(alt);
    return a.length > 0 && b.length > 0 && (a.every((w) => b.includes(w)) || b.every((w) => a.includes(w)));
  });
}

// ----- Word Hunt (a 4x4 letter grid; words run through touching tiles, each tile once) -----

const HUNT_LETTERS = 'eeeeeeeeeeeeaaaaaaaaaiiiiiiiioooooooonnnnnnrrrrrrttttttllllssssuuuuddddgggbbccmmppffhhvvwwyykx';
const HUNT_POINTS = (len) => (len <= 4 ? 1 : len === 5 ? 2 : len === 6 ? 3 : len === 7 ? 5 : 11);

function onGrid(grid, word) {
  const walk = (i, k, used) => {
    if (grid[i] !== word[k] || used & (1 << i)) return false;
    if (k === word.length - 1) return true;
    const r = Math.floor(i / 4);
    const c = i % 4;
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr;
        const cc = c + dc;
        if ((dr || dc) && rr >= 0 && rr < 4 && cc >= 0 && cc < 4 && walk(rr * 4 + cc, k + 1, used | (1 << i))) return true;
      }
    return false;
  };
  for (let i = 0; i < 16; i++) if (walk(i, 0, 0)) return true;
  return false;
}

// A few random grids; keep the one with the most words in it, so nobody stares at a dud.
function makeGrid(random) {
  const d = dict();
  let best = null;
  for (let tries = 0; tries < 4; tries++) {
    const grid = Array.from({ length: 16 }, () => pickFrom(HUNT_LETTERS, random)).join('');
    const gridMask = [...grid].reduce((m, c) => m | (1 << (c.charCodeAt(0) - 97)), 0);
    let n = 0;
    for (const [w, m] of d.list) if (!(m & ~gridMask) && onGrid(grid, w)) n++;
    if (!best || n > best.n) best = { grid, n };
  }
  return best.grid;
}

Object.assign(MINI, {
  hunt: {
    name: 'Word Hunt',
    icon: '🔠',
    seconds: 46,
    goal: "Tap touching letters to spell words. Longer words score more. {one}'s score goes up against the crowd's average.",
    setup(api) {
      return { pub: { grid: makeGrid(api.random).toUpperCase(), countdown: 3, huntSeconds: 40 } };
    },
    parse(p, role, r) {
      const grid = r.pub.grid.toLowerCase();
      const words = [...new Set((Array.isArray(p.v) ? p.v : []).slice(0, 80).map((w) => String(w).toLowerCase()))].filter((w) => /^[a-z]{3,10}$/.test(w) && dict().set.has(w) && onGrid(grid, w));
      return { score: sum(words.map((w) => HUNT_POINTS(w.length))), n: words.length, best: words.sort((a, b) => b.length - a.length)[0] || '' };
    },
    resolve(r, one, crowd) {
      const crowdScore = round1(avg(crowd.map((e) => e.v.score)));
      const top = Math.max(...crowd.map((e) => e.v.score));
      const longest = [one, ...crowd].filter((e) => e.v.best).sort((a, b) => b.v.best.length - a.v.best.length)[0];
      return {
        winner: one.v.score > crowdScore ? 'one' : crowdScore > one.v.score ? 'crowd' : 'draw',
        cmp: { one: `${plural(one.v.score, 'point')} (${plural(one.v.n, 'word')})`, crowd: `${plural(crowdScore, 'point')} (average)` },
        notes: longest ? [`Best word: ${longest.v.best.toUpperCase()} (${longest.name})`] : ['Nobody found a real word!'],
        best: ids(crowd.filter((e) => e.v.score === top)),
      };
    },
  },

  sketch: {
    name: 'Draw It',
    icon: '🎨',
    seconds: 50,
    needs: 2, // someone to draw and someone to guess
    instant: true, // over the moment anybody gets it
    noForfeit: true,
    goal: 'One of the crowd draws. Everyone types guesses. If the crowd gets it first they keep it. If {one} gets it first, {one} steals it!',
    setup(api, ctx) {
      const turns = (api.memory.evmDrew = api.memory.evmDrew || {});
      const drawer = shuffle([...ctx.players], api.random).sort((a, b) => (turns[a.id] || 0) - (turns[b.id] || 0))[0];
      turns[drawer.id] = (turns[drawer.id] || 0) + 1;
      const words = pictionary.words.filter((w) => ['Easy', 'Medium'].includes(w.category)).map((w) => w.word);
      return { pub: { drawer: { id: drawer.id, name: drawer.name }, feed: [] }, secret: { word: fresh(api, 'sketch', words) }, drawerId: drawer.id };
    },
    parse(p, role, r, player) {
      const text = String(p.text ?? p.v ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (!text) throw new Error('Type a guess');
      if (pictionary.isRight(text, r.secret.word)) return true;
      r.pub.feed = [...r.pub.feed, { name: player.name, text }].slice(-5); // wrong guesses show on every screen
      return undefined;
    },
    resolve(r, one, crowd) {
      const first = [...crowd].sort((a, b) => a.at - b.at)[0];
      const steal = one && (!first || one.at < first.at);
      return {
        winner: steal ? 'one' : first ? 'crowd' : 'draw',
        cmp: { one: steal ? `Stole it in ${secs(one.at)}!` : "Didn't get it", crowd: first && !steal ? `${first.name} got it in ${secs(first.at)}` : steal ? 'Robbed' : "Didn't get it" },
        notes: [`${r.pub.drawer.name} was drawing: ${r.secret.word.toUpperCase()}`],
        best: first ? [first.id] : [],
      };
    },
  },

  fool: {
    name: 'Fool Mike',
    icon: '🤥',
    seconds: 30,
    seconds2: 18,
    stages: 2, // first the crowd writes lies, then the One picks
    noForfeit: true,
    goal: "The crowd writes fake answers to a tough question. Then {one} has to pick the real one out of the lies. Fool {one} and the crowd wins.",
    setup(api) {
      const seen = new Set((api.memory.triviaSeen = api.memory.triviaSeen || []));
      const pool = trivia.questions.flatMap((q, i) => (q.level >= 3 ? [i] : []));
      const left = pool.filter((i) => !seen.has(i));
      const i = pickFrom(left.length ? left : pool, api.random);
      api.memory.triviaSeen.push(i);
      const q = trivia.questions[i];
      return { pub: { category: q.category, question: q.question }, secret: { answer: q.answers[q.correct] } };
    },
    parse(p, role, r) {
      if (r.stage === 2) return int(p.v, 0, r.pub.options.length - 1);
      const text = String(p.text ?? p.v ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (text.length < 1) throw new Error('Write a fake answer');
      if (pictionary.isRight(text, r.secret.answer)) throw new Error("That's the real answer! Write a lie.");
      return text;
    },
    // Up to three different lies go in with the truth, shuffled and in capitals so handwriting doesn't give them away.
    advance(r, lies, api) {
      const unique = [];
      for (const e of shuffle([...lies], api.random)) if (!unique.some((u) => u.text.toLowerCase() === e.v.toLowerCase())) unique.push({ text: e.v, by: e.id, name: e.name });
      if (!unique.length) return false;
      r.secret.options = shuffle([{ text: r.secret.answer, real: true }, ...unique.slice(0, 3)], api.random);
      r.pub = { ...r.pub, options: r.secret.options.map((o) => o.text.toUpperCase()) };
      return true;
    },
    resolve(r, one) {
      const opts = r.secret.options;
      const truth = [`The real answer: ${r.secret.answer}`];
      if (!opts) return { winner: 'one', cmp: { one: 'Nothing to fall for', crowd: 'Nobody wrote a lie' }, notes: truth, best: [] };
      if (!one) return { winner: 'crowd', cmp: { one: 'Froze up', crowd: 'Lies ready to go' }, notes: truth, best: opts.filter((o) => o.by).map((o) => o.by) };
      const pick = opts[one.v];
      return {
        winner: pick.real ? 'one' : 'crowd',
        cmp: { one: `${pick.real ? '✓' : '✗'} Picked ${pick.text.toUpperCase()}`, crowd: pick.real ? 'Not fooled' : `Fooled by ${pick.name}!` },
        notes: truth,
        best: pick.real ? [] : [pick.by],
      };
    },
  },

  cats: {
    name: 'Categories',
    icon: '🗂️',
    seconds: 48,
    goal: "One letter, five categories. Everyone writes answers that start with the letter. {one}'s answer only counts if nobody in the crowd wrote the same thing. The bigger the crowd, the fewer {one} needs.",
    setup(api, ctx) {
      const cats = shuffle([...DATA.CATEGORIES], api.random).slice(0, 5);
      // Harder for Mike, not impossible: 3 originals against a small crowd, 2 against four or more.
      return { pub: { letter: pickFrom(DATA.CATEGORY_LETTERS, api.random), cats, need: ctx.crowd >= 4 ? 2 : 3, typeSeconds: 45 } };
    },
    parse(p, role, r) {
      const list = Array.isArray(p.v) ? p.v : [];
      return r.pub.cats.map((_, i) => {
        const text = String(list[i] ?? '').replace(/\s+/g, ' ').trim().slice(0, 30);
        return text.length >= 2 && text[0].toUpperCase() === r.pub.letter ? text : '';
      });
    },
    resolve(r, one, crowd) {
      const rows = r.pub.cats.map((cat, i) => {
        const mine = one.v[i];
        const blockers = mine ? crowd.filter((e) => e.v[i] && pictionary.isRight(e.v[i], mine)) : [];
        return { cat, mine, blockers };
      });
      const originals = rows.filter((x) => x.mine && !x.blockers.length);
      const blocks = rows.flatMap((x) => x.blockers);
      return {
        winner: originals.length >= r.pub.need ? 'one' : 'crowd',
        cmp: { one: `${originals.length} original (needed ${r.pub.need})`, crowd: `Blocked ${rows.filter((x) => x.blockers.length).length}, ${rows.filter((x) => !x.mine).length} left blank` },
        notes: rows.map((x) => `${x.cat}: ${x.mine ? `${x.mine}${x.blockers.length ? ` ✗ (${x.blockers.map((e) => e.name).join(', ')} too)` : ' ✓'}` : '—'}`),
        best: blocks.length ? ids(blocks) : ids(crowd),
      };
    },
  },

  feud: {
    name: 'Top Answers',
    icon: '📋',
    seconds: 22,
    goal: "We asked 100 people. Type one answer: the more popular it was, the more points. {one}'s points go up against the crowd's average.",
    setup(api) {
      const [question, answers] = fresh(api, 'feud', SURVEYS);
      return { pub: { question }, secret: { answers } };
    },
    parse(p, role, r) {
      const text = cleanText(p.text ?? p.v);
      if (!text) throw new Error('Type an answer');
      const hit = r.secret.answers.findIndex(([a]) => sameAnswer(text, a));
      return { text, rank: hit, points: hit < 0 ? 0 : r.secret.answers[hit][1] };
    },
    resolve(r, one, crowd) {
      const crowdScore = round1(avg(crowd.map((e) => e.v.points)));
      const top = Math.max(...crowd.map((e) => e.v.points));
      const show = (v) => `"${v.text}": ${v.rank < 0 ? 'not on the board' : `${v.points} (#${v.rank + 1})`}`;
      return {
        winner: one.v.points > crowdScore ? 'one' : crowdScore > one.v.points ? 'crowd' : 'draw',
        cmp: { one: show(one.v), crowd: `${crowdScore} points (average)` },
        notes: [`The board: ${r.secret.answers.map(([a, n], i) => `${i + 1}. ${a} (${n})`).join(' · ')}`, ...(crowd.length > 1 ? [`Crowd answers: ${crowd.map((e) => `${e.v.text} ${e.v.points}`).join(' · ')}`] : [])],
        best: ids(crowd.filter((e) => e.v.points === top)),
      };
    },
  },

  survey: {
    name: 'Survey Says',
    icon: '📊',
    seconds: 20,
    goal: "The crowd is the survey! Everyone types one answer. {one} wins by matching the crowd's most popular answer.",
    setup(api) {
      return { pub: { prompt: fresh(api, 'survey', DATA.SURVEY_PROMPTS) } };
    },
    parse(p) {
      const text = cleanText(p.text ?? p.v);
      if (!text) throw new Error('Type an answer');
      return text;
    },
    resolve(r, one, crowd) {
      const groups = [];
      for (const e of crowd) {
        const g = groups.find((x) => sameAnswer(e.v, x.text));
        if (g) g.who.push(e);
        else groups.push({ text: e.v, who: [e] });
      }
      groups.sort((a, b) => b.who.length - a.who.length);
      const top = groups.filter((x) => x.who.length === groups[0].who.length);
      const hit = top.find((x) => sameAnswer(one.v, x.text));
      return {
        winner: hit ? 'one' : 'crowd',
        cmp: { one: `"${one.v}"`, crowd: `Top answer: ${top.map((x) => x.text).join(' / ')} (${groups[0].who.length})` },
        notes: [`The survey: ${groups.map((x) => `${x.text} ×${x.who.length}`).join(' · ')}`],
        best: ids(top.flatMap((x) => x.who)),
      };
    },
  },

  hangman: {
    name: 'Hangman',
    icon: '🪢',
    seconds: 43,
    goal: "Everyone gets the same secret word on their phone. Guess letters; 6 misses and you're out. {one}'s misses go up against the crowd's average. Fewer is better.",
    setup(api) {
      return { pub: { word: fresh(api, 'hangman', DATA.SCRAMBLE_WORDS).toUpperCase(), misses: 6, playSeconds: 40 } };
    },
    parse: (p) => int(p.v, 0, 7, 'Bad score'),
    resolve: (r, one, crowd) => ({
      ...versus({ one, crowd, lower: true, show: (n) => (n > 6 ? 'out' : `${n} miss${n === 1 ? '' : 'es'}`), crowdLabel: 'average', bestNote: 'Sharpest' }),
      notes: [`The word: ${r.pub.word}`],
    }),
  },

  wordle: {
    name: 'Word of the Day',
    icon: '🟩',
    seconds: 73,
    goal: "Guess the five-letter word in 6 tries. Green is the right spot, yellow is the wrong spot. {one}'s number of guesses goes up against the crowd's average.",
    setup(api) {
      return { pub: { word: fresh(api, 'wordle', DATA.FIVE_LETTER_WORDS).toUpperCase(), tries: 6, playSeconds: 70 } };
    },
    parse: (p) => int(p.v, 1, 7, 'Bad score'),
    resolve: (r, one, crowd) => ({
      ...versus({ one, crowd, lower: true, show: (n) => (n > 6 ? 'missed it' : `${n} guess${n === 1 ? '' : 'es'}`), crowdLabel: 'average', bestNote: 'Fewest guesses' }),
      notes: [`The word: ${r.pub.word}`],
    }),
  },

  jump: {
    name: 'Jump Rope',
    icon: '🤸',
    seconds: 49,
    goal: "The rope swings faster and faster. Tap JUMP as it reaches your feet. Miss once and you're out. {one} has to outlast the middle of the crowd.",
    // Every phone and the TV swing the same rope from these numbers: the gap between swings
    // starts at `base` ms and shrinks by `decay` each swing down to `min`; the hang time of a
    // jump shrinks too, so the timing gets tighter as it speeds up.
    setup: () => ({ pub: { countdown: 3, base: 1300, decay: 0.93, min: 400, air: 420, airMin: 230, playSeconds: 45 } }),
    parse: (p) => int(p.v, 0, 300, 'Bad score'),
    resolve(r, one, crowd) {
      const out = versus({ one, crowd, middle: median, show: (n) => plural(n, 'jump'), crowdLabel: 'middle of the crowd', bestNote: 'Last one standing' });
      if (crowd.every((e) => one.v > e.v)) out.notes = [`${one.name} was the last one standing!`];
      return out;
    },
  },

  shark: {
    name: 'Shark Attack',
    icon: '🦈',
    seconds: 28,
    noForfeit: true,
    goal: "{one} is the shark. Everyone else is a swimmer with a head start. Swim by tapping LEFT, RIGHT, LEFT, RIGHT. If the shark eats every swimmer before time runs out, {one} wins. One survivor and the crowd wins.",
    // Positions travel over the fast stream (see onStream): strokes per phone, a few times a second.
    // A swimmer is at `head` + strokes; the shark is at `speed` x strokes, a bit faster per stroke
    // against a bigger crowd, since it has to run down the fastest of them.
    setup(api, ctx) {
      return {
        pub: { countdown: 3, swimSeconds: 25, head: 60, speed: Math.min(1.5, 1.3 + 0.03 * (ctx.crowd - 1)), swimmers: ctx.players.map((p) => ({ id: p.id, name: p.name })) },
        sea: { s: 0, pos: Object.fromEntries(ctx.players.map((p) => [p.id, 0])), caught: [] },
      };
    },
    parse() {
      throw new Error('Just swim!');
    },
    resolve(r) {
      const all = r.pub.swimmers;
      const safe = all.filter((x) => !r.sea.caught.includes(x.id));
      return {
        winner: safe.length ? 'crowd' : 'one',
        cmp: { one: `Ate ${r.sea.caught.length} of ${all.length}`, crowd: safe.length ? `${plural(safe.length, 'survivor')}` : 'All eaten' },
        notes: safe.length ? [`Got away: ${safe.map((x) => x.name).join(', ')}`] : ['Nobody made it out of the water.'],
        best: safe.map((x) => x.id),
      };
    },
  },

  rex: {
    name: 'T. Rex Chase',
    icon: '🦖',
    seconds: 105, // an upper limit: 10 questions, each over as soon as someone gets it
    noForfeit: true,
    goal: "{one} is a T. rex chasing the crowd's jeep. 10 quick math problems. If {one} solves one before anyone in the crowd, the T. rex gets closer; if anyone in the crowd is first, the jeep pulls away. Win 7 of the 10 and {one} catches them.",
    // The T. rex starts 4 steps behind. Each question moves it one step closer or further, so
    // winning 7 of 10 (or getting 4 ahead at any point) closes the gap. A wrong answer locks
    // you out of that question, so no guessing.
    setup(api) {
      const rex = { asked: 0, score: { one: 0, crowd: 0 }, heroes: {} };
      return { pub: { total: 10, start: 4, gap: 4, q: 0, question: '', options: [], qEndsAt: null, reveal: null, locked: [], score: rex.score }, secret: { rex, correct: null } };
    },
    parse() {
      throw new Error('Tap an answer');
    },
    begin: (r, ctx) => rexAsk(r, ctx),
    answer(r, player, role, payload, ctx) {
      const { pub } = r;
      if (pub.reveal || !pub.question) return;
      if (pub.locked.includes(player.id)) throw new Error('Locked out of this one');
      if (int(payload.v, 0, 3) !== r.secret.correct) {
        pub.locked = [...pub.locked, player.id];
        return;
      }
      rexClose(r, ctx, role, player);
    },
    resolve(r) {
      const { rex } = r.secret;
      const caught = r.pub.gap <= 0;
      const top = Math.max(0, ...Object.values(rex.heroes));
      return {
        winner: caught ? 'one' : 'crowd',
        cmp: { one: `Fastest on ${rex.score.one} of ${rex.asked}`, crowd: `Fastest on ${rex.score.crowd} of ${rex.asked}` },
        notes: [caught ? 'CHOMP. The T. rex caught the jeep!' : `The jeep got away, ${plural(r.pub.gap, 'step')} ahead.`],
        best: Object.keys(rex.heroes).filter((id) => rex.heroes[id] === top),
      };
    },
  },

  eggs: {
    name: 'Egg Scramble',
    icon: '🥚',
    seconds: 150, // an upper limit: 5 words, each over as soon as someone solves it
    noForfeit: true,
    goal: "A bird drops eggs with letters on them. Unscramble the word! If anyone in the crowd solves it first, the crowd nets the eggs. If {one} is first, {one} swipes them all. 5 words; most eggs wins.",
    setup() {
      const eggs = { asked: 0, heroes: {} };
      return { pub: { total: 5, n: 0, letters: '', qEndsAt: null, reveal: null, eggs: { one: 0, crowd: 0 } }, secret: { eggs, word: null } };
    },
    parse() {
      throw new Error('Type the word');
    },
    begin: (r, ctx) => eggsDrop(r, ctx),
    answer(r, player, role, payload, ctx) {
      const { pub } = r;
      if (pub.reveal || !pub.letters) return;
      const text = String(payload.text ?? payload.v ?? '').toLowerCase().replace(/[^a-z]/g, '');
      if (!text) throw new Error('Type the word');
      if (text !== r.secret.word) throw new Error('Not it. Keep trying!');
      eggsClose(r, ctx, role, player);
    },
    resolve(r) {
      const { one, crowd } = r.pub.eggs;
      const heroes = r.secret.eggs.heroes;
      const top = Math.max(0, ...Object.values(heroes));
      return {
        winner: one > crowd ? 'one' : crowd > one ? 'crowd' : 'draw',
        cmp: { one: plural(one, 'egg'), crowd: plural(crowd, 'egg') },
        notes: [],
        best: Object.keys(heroes).filter((id) => heroes[id] === top),
      };
    },
  },

  never: {
    name: 'Never Have I Ever',
    icon: '🙈',
    seconds: 18,
    goal: 'Everyone answers honestly: have you, or never? {one} guesses how many of the crowd HAVE. Get it right and {one} wins.',
    setup(api, ctx) {
      return { pub: { prompt: fresh(api, 'never', DATA.NEVER_HAVE_I), max: ctx.crowd } };
    },
    parse: (p, role, r) => (role === 'one' ? int(p.v, 0, r.pub.max) : int(p.v, 0, 1)),
    resolve(r, one, crowd) {
      const have = crowd.filter((e) => e.v === 1);
      const slack = crowd.length >= 6 ? 1 : 0; // a big crowd is hard to call exactly
      return {
        winner: Math.abs(one.v - have.length) <= slack ? 'one' : 'crowd',
        cmp: { one: `Guessed ${one.v}`, crowd: `${have.length} of ${crowd.length} have` },
        notes: [have.length ? `Guilty: ${have.map((e) => e.name).join(', ')}` : 'Nobody has!', ...(slack ? ['With 6 or more in the crowd, one off still counts.'] : [])],
        best: ids(crowd),
      };
    },
  },
});

for (const [id, def] of Object.entries(MINI)) def.id = id;
const MINI_IDS = Object.keys(MINI);

// ---------- special squares ----------

const SPECIAL = {
  boost: { name: 'Shortcut', icon: '🚀', text: 'Shortcut! Jump ahead 3.' },
  slip: { name: 'Banana Peel', icon: '🍌', text: 'Banana peel! Slide back 2.' },
  trapdoor: { name: 'Trapdoor', icon: '🕳️', text: 'Trapdoor! Fall back 4.' },
  zap: { name: 'Zap', icon: '⚡', text: 'Zap! The other side goes back 3.' },
  swap: { name: 'Switcheroo', icon: '🔀', text: 'Switcheroo! Trade places with the other side.' },
  again: { name: 'Roll Again', icon: '🎲', text: 'Roll again!' },
  // Only bites the crowd: lose the next game and one of them sits out. Mike walks right past it.
  danger: { name: 'Danger Zone', icon: '☠️', text: 'Danger Zone! Lose the next game and one of you is benched for 2 games.' },
};
// How often each one shows up, relative to the others.
const SPECIAL_MIX = ['boost', 'boost', 'boost', 'slip', 'slip', 'slip', 'again', 'again', 'zap', 'zap', 'trapdoor', 'swap', 'danger', 'danger', 'danger'];

// Squares 0 (start) to `length` (finish). About a quarter of the rest are special squares,
// never two in a row; the others cycle through every mini-game so they all show up.
function makeBoard(length, random) {
  const board = Array.from({ length: length + 1 }, () => null);
  board[0] = { kind: 'start', name: 'Start', icon: '🏁' };
  board[length] = { kind: 'finish', name: 'Finish', icon: '🏆' };
  const want = Math.round((length - 1) * 0.27);
  const spots = shuffle(Array.from({ length: length - 3 }, (_, i) => i + 2), random); // squares 2..length-2
  const chosen = [];
  for (const s of spots) {
    if (chosen.length >= want) break;
    if (chosen.some((c) => Math.abs(c - s) <= 1)) continue;
    chosen.push(s);
  }
  const kinds = shuffle([...SPECIAL_MIX], random);
  chosen.forEach((s, k) => {
    const id = kinds[k % kinds.length];
    board[s] = { kind: 'special', id, name: SPECIAL[id].name, icon: SPECIAL[id].icon };
  });
  let bag = [];
  for (let i = 1; i < length; i++) {
    if (board[i]) continue;
    if (!bag.length) bag = shuffle([...MINI_IDS], random);
    const id = bag.pop();
    board[i] = { kind: 'game', id, name: MINI[id].name, icon: MINI[id].icon };
  }
  return board;
}

// ---------- the race ----------

const byId = (api, id) => api.players.find((p) => p.id === id) || null;
const theOne = (state, api) => (state.oneId ? byId(api, state.oneId) : null);
const crowdOf = (state, api) => api.players.filter((p) => p.id !== state.oneId);
// The crowd members playing right now: online, not sitting on the bench, and not someone who
// walked in halfway through the current game (they jump in on the next one).
const isLate = (state, p) => !!(state.round && state.round.late && state.round.late[p.id]);
const crowdOnline = (state, api) => crowdOf(state, api).filter((p) => p.connected && !(state.bench && state.bench[p.id]) && !isLate(state, p));
const other = (side) => (side === 'one' ? 'crowd' : 'one');

function newRace(state, api) {
  state.raceNo++;
  state.board = makeBoard(state.settings.length, api.random);
  state.pos = { one: 0, crowd: 0 };
  state.wins = { one: 0, crowd: 0, draw: 0 };
  state.mvp = {};
  state.winner = null;
  state.lastGame = null;
  // Squares stay face down until somebody lands on them.
  state.seen = state.board.map((sq) => sq.kind === 'start' || sq.kind === 'finish');
  state.bench = {}; // playerId -> games left to sit out
  state.danger = false; // the crowd is on a Danger Zone: the next game is for keeps
  state.streak = 0; // games Mike has won in a row
  startRound(state, api);
}

// Runs `fn` after `ms` unless the round has moved on in the meantime.
function later(state, api, ms, phase, fn) {
  const n = state.roundNo;
  const race = state.raceNo;
  api.schedule(ms, () => state.raceNo === race && state.roundNo === n && state.phase === phase && fn());
}

function startRound(state, api, gameId) {
  const one = theOne(state, api);
  if (!one || !state.started) {
    state.phase = 'lobby';
    state.started = false;
    state.round = null;
    return;
  }
  if (!one.connected || !crowdOnline(state, api).length) {
    state.phase = 'waiting';
    state.round = null;
    state.queued = gameId || state.queued || null;
    return;
  }
  let id = gameId || state.queued;
  state.queued = null;
  const online = crowdOnline(state, api);
  const fits = (g) => MINI[g] && (MINI[g].needs || 1) <= online.length;
  if (!fits(id)) id = pickFrom(MINI_IDS.filter((g) => g !== state.lastGame && fits(g)), api.random);
  const def = MINI[id];
  const made = def.setup(api, { crowd: online.length, players: online });
  state.roundNo++;
  state.lastGame = id;
  state.round = { n: state.roundNo, game: id, pub: made.pub || {}, secret: made.secret || {}, entries: {}, late: {}, stage: 1, drawerId: made.drawerId || null, segments: [], sea: made.sea || null, playAt: now() + INTRO_MS, startedAt: null, endsAt: null, outcome: null, move: null, rollAt: null, nextAt: null };
  state.phase = 'intro';
  later(state, api, INTRO_MS, 'intro', () => beginPlay(state, api));
}

// Starts the clock for the current stage of the round.
function runClock(state, api, seconds) {
  const r = state.round;
  r.startedAt = now();
  const stamp = (r.endsAt = r.startedAt + seconds * 1000);
  later(state, api, seconds * 1000 + GRACE_MS, 'play', () => r.endsAt === stamp && stageDone(state, api));
}

function beginPlay(state, api) {
  const def = MINI[state.round.game];
  state.phase = 'play';
  runClock(state, api, def.seconds);
  if (def.begin) def.begin(state.round, { state, api }); // games that run themselves question by question
}

// Who is expected to send something in right now.
function expected(state, api) {
  const r = state.round;
  const def = MINI[r.game];
  const one = theOne(state, api);
  const crowd = crowdOnline(state, api).filter((p) => p.id !== r.drawerId);
  if (def.stages === 2) return r.stage === 1 ? crowd : one && one.connected ? [one] : [];
  return [...(one && one.connected ? [one] : []), ...crowd];
}

// Everyone is in, or time is up: a two-stage game moves to its second stage, anything else is settled.
function stageDone(state, api) {
  const r = state.round;
  const def = MINI[r.game];
  if (def.stages === 2 && r.stage === 1) {
    const lies = crowdOf(state, api).filter((p) => r.entries[p.id]).map((p) => ({ id: p.id, name: p.name, ...r.entries[p.id] }));
    if (def.advance(r, lies, api)) {
      r.stage = 2;
      r.entries = {};
      return runClock(state, api, def.seconds2);
    }
  }
  settle(state, api);
}

function addEntry(state, player, payload, api) {
  const r = state.round;
  const def = MINI[r.game];
  if (state.phase !== 'play') throw new Error('Too late');
  if (player.id === r.drawerId) throw new Error("You're drawing!");
  if (state.bench[player.id]) throw new Error("You're on the bench");
  if (isLate(state, player)) throw new Error("You're in the next game");
  if (def.answer) return def.answer(r, player, player.id === state.oneId ? 'one' : 'crowd', payload || {}, { state, api });
  const role = player.id === state.oneId ? 'one' : 'crowd';
  if (def.stages === 2 && (r.stage === 1) === (role === 'one')) throw new Error(r.stage === 1 ? 'Hang on, the crowd goes first' : "It's out of your hands now");
  if (r.entries[player.id]) return; // one entry each; a repeat tap changes nothing
  const v = def.parse(payload || {}, role, r, player);
  if (v === undefined) return; // a wrong guess in a keep-guessing game
  r.entries[player.id] = { v, at: now() - r.startedAt };
  if (def.instant || !expected(state, api).some((p) => !r.entries[p.id])) stageDone(state, api);
}

function settle(state, api) {
  const r = state.round;
  const def = MINI[r.game];
  const one = theOne(state, api);
  const named = (p) => ({ id: p.id, name: p.name, ...r.entries[p.id] });
  const oneEntry = one && r.entries[one.id] ? named(one) : null;
  const crowd = crowdOf(state, api).filter((p) => r.entries[p.id]).map(named);
  const ctx = { crowd: Math.max(crowd.length, crowdOnline(state, api).length) };
  const oneName = one ? one.name : 'The One';
  let out;
  if (!def.noForfeit && !oneEntry && !crowd.length) out = { winner: 'draw', cmp: { one: 'Nothing', crowd: 'Nothing' }, notes: ['Nobody played that one.'], best: [] };
  else if (!def.noForfeit && !oneEntry) out = { winner: 'crowd', cmp: { one: 'Ran out of time', crowd: 'Showed up' }, notes: [`${oneName} didn't get an answer in.`], best: ids(crowd) };
  else if (!def.noForfeit && !crowd.length) out = { winner: 'one', cmp: { one: 'Showed up', crowd: 'Ran out of time' }, notes: ['Nobody in the crowd got an answer in.'], best: [] };
  else out = def.resolve(r, oneEntry, crowd, ctx);

  state.wins[out.winner]++;
  // No dead rounds: a tie goes to whoever is behind in the race (a coin flip if they're level),
  // so somebody always rolls.
  const tie = out.winner === 'draw';
  if (tie && (oneEntry || crowd.length)) {
    const { one: a, crowd: b } = state.pos;
    out.winner = a < b ? 'one' : b < a ? 'crowd' : api.random() < 0.5 ? 'one' : 'crowd';
    if (out.winner === 'crowd' && !crowdOnline(state, api).length) out.winner = 'one';
    out.notes = [...out.notes, a === b ? 'Tie! A coin flip decides who rolls.' : 'Tie! It goes to whoever is behind.'];
  }
  // Mike's winning streak (a tie handed to either side doesn't count). Three in a row stops the game.
  if (!tie) state.streak = out.winner === 'one' ? state.streak + 1 : 0;
  // The bench: everyone already on it is one game closer to coming back. Then, if the crowd was
  // standing on a Danger Zone and just lost, one of them (never the last one) sits out 2 games.
  for (const id of Object.keys(state.bench)) if (--state.bench[id] <= 0) delete state.bench[id];
  if (state.danger) {
    state.danger = false;
    const active = crowdOnline(state, api);
    if (out.winner === 'one' && active.length > 1) {
      const victim = pickFrom(active, api.random);
      state.bench[victim.id] = 2;
      out.notes = [...out.notes, `☠️ Danger Zone: ${victim.name} is benched for 2 games!`];
    } else if (out.winner === 'crowd') out.notes = [...out.notes, '☠️ The crowd survived the Danger Zone.'];
  }
  r.outcome = { winner: out.winner, tie, cmp: out.cmp, notes: out.notes, rollerId: null, bonus: false };
  state.phase = 'result';
  if (out.winner === 'draw') {
    r.nextAt = now() + DRAW_MS;
    later(state, api, DRAW_MS, 'result', () => startRound(state, api));
    return;
  }
  // The One rolls for themselves; the crowd's die goes to whoever did best this round.
  if (out.winner === 'one') r.outcome.rollerId = one.id;
  else {
    const online = crowdOnline(state, api);
    const stars = online.filter((p) => out.best.includes(p.id));
    const roller = pickFrom(stars.length ? stars : online.length ? online : crowdOf(state, api), api.random);
    r.outcome.rollerId = roller ? roller.id : null;
    if (roller) state.mvp[roller.id] = (state.mvp[roller.id] || 0) + 1;
  }
  armRoll(state, api);
}

function armRoll(state, api) {
  const r = state.round;
  const stamp = (r.rollAt = now() + ROLL_MS);
  later(state, api, ROLL_MS, 'result', () => r.rollAt === stamp && roll(state, api));
}

function roll(state, api) {
  const r = state.round;
  const side = r.outcome.winner;
  const length = state.settings.length;
  const dice = 1 + Math.floor(api.random() * 6);
  const from = state.pos[side];
  const landed = Math.min(length, from + dice);
  state.pos[side] = landed;
  const move = { side, dice, from, landed, to: landed, effect: null, again: false, finished: false };
  const sq = state.board[landed];
  if (sq.kind === 'special') {
    const rival = other(side);
    move.effect = { id: sq.id, name: sq.name, icon: sq.icon, text: SPECIAL[sq.id].text };
    if (sq.id === 'boost') state.pos[side] = Math.min(length, landed + 3);
    else if (sq.id === 'slip') state.pos[side] = Math.max(0, landed - 2);
    else if (sq.id === 'trapdoor') state.pos[side] = Math.max(0, landed - 4);
    else if (sq.id === 'zap') state.pos[rival] = Math.max(0, state.pos[rival] - 3);
    else if (sq.id === 'swap') [state.pos[side], state.pos[rival]] = [state.pos[rival], state.pos[side]];
    else if (sq.id === 'again') move.again = true;
    else if (sq.id === 'danger') {
      if (side === 'crowd') state.danger = true;
      else move.effect.text = 'Danger Zone… but it only bites the crowd. Nothing happens.';
    }
    move.to = state.pos[side];
  }
  state.seen[landed] = true;
  state.seen[state.pos[side]] = true;
  r.move = move;
  r.rollAt = null;
  state.phase = 'moved';
  r.nextAt = now() + MOVED_MS;
  const finisher = ['one', 'crowd'].find((s) => state.pos[s] >= length);
  if (finisher) {
    move.finished = true;
    state.winner = finisher;
  }
  later(state, api, MOVED_MS, 'moved', () => afterMove(state, api));
}

function afterMove(state, api) {
  const r = state.round;
  if (state.winner) {
    state.phase = 'over';
    return;
  }
  if (r.move.again) {
    r.outcome.bonus = true;
    r.move = null;
    state.phase = 'result';
    return armRoll(state, api);
  }
  // The square the mover ended up on picks the next game.
  const sq = state.board[state.pos[r.move.side]];
  const next = sq.kind === 'game' ? sq.id : null;
  // Mike has won three in a row: time out. The crowd has to say something nice to each other,
  // and nothing moves until Mike confirms they did.
  if (state.streak >= 3) {
    state.streak = 0;
    state.queued = next;
    state.phase = 'nice';
    return;
  }
  startRound(state, api, next);
}

// Whoever is "Mike". Mid-race, a new Mike means a new race; before the start it just fills the spot.
function setOne(state, playerId, api) {
  if (!byId(api, playerId)) throw new Error('No such player');
  state.oneId = playerId;
  if (state.started) newRace(state, api);
}

function begin(state, api) {
  if (!state.oneId) throw new Error('Someone has to be Mike first');
  if (!crowdOf(state, api).length) throw new Error('Mike needs at least one challenger');
  state.started = true;
  newRace(state, api);
}

module.exports = {
  id: 'evm',
  name: 'Everyone Vs. Mike',
  hidden: true, // has its own section of the site (see Room.startEvm)
  description: 'A board-game race: one player against everybody else. Quick phone games decide who rolls the dice. Every square is a different game.',
  mini: MINI,
  special: SPECIAL,
  makeBoard,
  internals: { rexAsk, mathProblem, eggsDrop },
  timing: { INTRO_MS, ROLL_MS, MOVED_MS, DRAW_MS, GRACE_MS },

  init(api) {
    const state = { phase: 'lobby', oneId: null, settings: { length: DEFAULT_LENGTH, look: 'arcade' }, raceNo: 0, roundNo: 0, round: null, board: null, pos: { one: 0, crowd: 0 }, wins: { one: 0, crowd: 0, draw: 0 }, mvp: {}, winner: null, lastGame: null, queued: null, started: false, seen: [], bench: {}, danger: false, streak: 0 };
    // Everyone gathers in the lobby: one player claims Mike, the rest are the crowd.
    return state;
  },

  // Pen strokes for Draw It travel here instead of through a full update of every screen.
  onStream(state, msg, viewer, api) {
    const r = state.round;
    // Shark Attack: a phone reports its stroke count; everyone gets the new positions back.
    if (r && r.sea) {
      if (msg.type !== 'swim' || state.phase !== 'play' || !viewer.player || msg.n !== r.n) return null;
      const { sea, pub } = r;
      const id = viewer.player.id;
      const swimTime = (now() - r.startedAt) / 1000 - pub.countdown;
      const strokes = Math.max(0, Math.min(Math.floor(Number(msg.c)) || 0, Math.floor(swimTime * 22) + 6)); // nobody taps faster than this
      if (id === state.oneId) sea.s = Math.max(sea.s, strokes);
      else if (id in sea.pos && !sea.caught.includes(id)) sea.pos[id] = Math.max(sea.pos[id], strokes);
      else return null;
      for (const sid of Object.keys(sea.pos)) if (!sea.caught.includes(sid) && pub.speed * sea.s >= pub.head + sea.pos[sid]) sea.caught.push(sid);
      if (sea.caught.length === Object.keys(sea.pos).length && !sea.over) {
        sea.over = true; // the shark got everyone: stop the clock
        api.schedule(0, () => state.round === r && state.phase === 'play' && stageDone(state, api));
      }
      const update = { type: 'swim', n: r.n, s: sea.s, pos: sea.pos, caught: sea.caught };
      return { broadcast: update, reply: update };
    }
    if (!r || !r.drawerId) return null;
    if (msg.type === 'sync') return { reply: { type: 'sync', n: r.n, segments: r.segments } };
    if (msg.type !== 'seg' || state.phase !== 'play' || !viewer.player || viewer.player.id !== r.drawerId || msg.n !== r.n) return null;
    const pts = Array.isArray(msg.p) ? msg.p.slice(0, 200) : [];
    if (!pts.length || pts.some((pt) => !Array.isArray(pt) || pt.length !== 2 || !pt.every((c) => Number.isFinite(c) && c >= -50 && c <= 1050))) return null;
    if (r.segments.length >= 4000) return null;
    const seg = { m: msg.m === 'erase' ? 'erase' : 'pen', p: pts.map(([x, y]) => [Math.round(x), Math.round(y)]) };
    r.segments.push(seg);
    return { broadcast: { type: 'seg', n: r.n, ...seg } };
  },

  onPlayerJoined(state, player, api) {
    if (state.phase === 'waiting') return startRound(state, api);
    // Anyone can join the crowd at any point. Someone who arrives while a game is being played
    // (or just after) watches that one and plays from the next, so a half-finished entry never
    // drags the crowd down and nobody waits on them.
    if (state.round && ['play', 'result', 'moved'].includes(state.phase)) state.round.late[player.id] = true;
  },

  onPlayerRemoved(state, player, api) {
    if (state.round) delete state.round.entries[player.id];
    // The artist left mid-drawing: call it off and play something else.
    if (state.round && state.round.drawerId === player.id && ['intro', 'play'].includes(state.phase) && player.id !== state.oneId) return startRound(state, api);
    if (player.id !== state.oneId) return;
    state.oneId = null;
    state.started = false;
    state.phase = 'lobby';
    state.round = null;
  },

  playerAction(state, action, payload, player, api) {
    const r = state.round;
    const isOne = player.id === state.oneId;
    switch (action) {
      case 'claim': // nobody is Mike yet: the first to step up is it
        if (state.oneId && state.oneId !== player.id) throw new Error(`${theOne(state, api).name} is already Mike`);
        return setOne(state, player.id, api);
      case 'unclaim': // changed their mind in the lobby
        if (isOne && state.phase === 'lobby') state.oneId = null;
        return;
      case 'avatar': // change your character
        player.avatar = cleanAvatar(payload);
        return;
      case 'begin':
        if (state.phase !== 'lobby') return;
        if (!isOne) throw new Error('Mike starts the race');
        return begin(state, api);
      case 'start': // back from a pause
        if (state.phase !== 'waiting') return;
        startRound(state, api);
        if (state.phase === 'waiting') throw new Error(theOne(state, api).connected ? 'Need at least one challenger online' : `Waiting for ${theOne(state, api).name} to come back`);
        return;
      case 'entry':
        return addEntry(state, player, payload, api);
      case 'roll':
        if (state.phase !== 'result' || !r.outcome.rollerId) return;
        if (player.id !== r.outcome.rollerId) throw new Error("It's not your roll");
        return roll(state, api);
      case 'next':
        if (state.phase === 'moved' && (isOne || player.id === r.outcome.rollerId)) return afterMove(state, api);
        return;
      case 'niceDone': // Mike confirms the crowd said something nice to each other
        if (state.phase !== 'nice') return;
        if (!isOne) throw new Error(`Only ${theOne(state, api).name} can say you were nice enough`);
        return startRound(state, api);
      case 'again': // anyone can kick off the rematch
        if (state.phase !== 'over') return;
        return newRace(state, api);
      default:
        throw new Error('Unknown action');
    }
  },

  hostAction(state, action, payload, api) {
    const r = state.round;
    switch (action) {
      case 'setOne':
        return setOne(state, payload && payload.playerId, api);
      case 'begin':
        if (state.phase !== 'lobby') return;
        return begin(state, api);
      case 'start':
        if (state.phase === 'waiting') startRound(state, api);
        return;
      case 'roll':
        if (state.phase === 'result' && r.outcome.rollerId) roll(state, api);
        return;
      case 'next': // keep things moving, whatever we're waiting on
        if (state.phase === 'intro') return beginPlay(state, api);
        if (state.phase === 'play') return stageDone(state, api);
        if (state.phase === 'result') return r.outcome.rollerId ? roll(state, api) : startRound(state, api);
        if (state.phase === 'moved') return afterMove(state, api);
        if (state.phase === 'nice') return startRound(state, api);
        return;
      case 'skip': // a different game, nobody moves
        if (!['intro', 'play'].includes(state.phase)) throw new Error('Nothing to skip right now');
        return startRound(state, api);
      case 'play': { // host picks the next game by hand
        if (!MINI[payload && payload.game]) throw new Error('Unknown game');
        if (!state.started || state.phase === 'over') throw new Error('Start the race first');
        return startRound(state, api, payload.game);
      }
      case 'newRace':
        return begin(state, api);
      case 'settings': {
        const s = payload || {};
        if (s.look !== undefined) {
          if (!['arcade', 'cartoon'].includes(s.look)) throw new Error('Unknown look');
          state.settings.look = s.look; // every screen follows the host's choice
        }
        if (s.length !== undefined) {
          if (!LENGTHS.includes(s.length)) throw new Error('Bad board length');
          state.settings.length = s.length;
          if (state.started) newRace(state, api); // a new board means a new race
        }
        return;
      }
      default:
        throw new Error('Unknown action');
    }
  },

  view(state, viewer, api) {
    const me = viewer.player;
    const one = theOne(state, api);
    const oneName = one ? one.name : 'Mike';
    const side = !me ? null : me.id === state.oneId ? 'one' : 'crowd';
    const text = (s) => s.replace(/\{one\}/g, oneName);
    const v = {
      phase: state.phase,
      title: `Everyone Vs. ${oneName}`,
      one: one && { id: one.id, name: one.name, connected: one.connected },
      side,
      colors: { one: ONE_COLOR, crowd: CROWD_COLOR },
      settings: state.settings,
      lengths: LENGTHS,
      raceNo: state.raceNo,
      // Face-down squares are sent as blanks, so nobody can peek.
      board: state.board && state.board.map((sq, i) => (state.seen && state.seen[i] ? sq : { kind: 'hidden', name: '?', icon: '?' })),
      danger: !!state.danger,
      benched: me && state.bench && state.bench[me.id] ? state.bench[me.id] : 0,
      late: !!(me && isLate(state, me) && state.phase === 'play'),
      pos: state.pos,
      wins: state.wins,
      winner: state.winner,
      crowdSize: crowdOf(state, api).length,
      // Everyone in the room and their character, for drawing the cast on every screen.
      cast: api.players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, connected: p.connected, one: p.id === state.oneId, bench: (state.bench && state.bench[p.id]) || 0 })),
      me: me ? { id: me.id, name: me.name, avatar: me.avatar } : null,
      minis: viewer.role === 'host' ? MINI_IDS.map((id) => ({ id, name: MINI[id].name, icon: MINI[id].icon })) : undefined,
    };
    if (state.phase === 'over') {
      v.mvps = Object.entries(state.mvp)
        .map(([id, n]) => ({ name: (byId(api, id) || {}).name, n }))
        .filter((m) => m.name)
        .sort((a, b) => b.n - a.n)
        .slice(0, 3);
    }
    const r = state.round;
    if (!r) return v;
    const def = MINI[r.game];
    const waiting = expected(state, api);
    const drawer = r.drawerId && byId(api, r.drawerId);
    v.round = {
      n: r.n,
      game: { id: def.id, name: def.name, icon: def.icon, goal: text(def.goal), seconds: def.seconds },
      pub: r.pub,
      stage: r.stage,
      drawer: drawer ? { id: drawer.id, name: drawer.name } : null,
      iDraw: !!(me && me.id === r.drawerId),
      // Only the person drawing sees the word.
      word: me && me.id === r.drawerId && state.phase === 'play' ? r.secret.word : undefined,
      strokes: r.segments.length,
      playAt: r.playAt,
      startedAt: r.startedAt,
      endsAt: r.endsAt,
      done: !!(me && r.entries[me.id]),
      // Your own entry comes back to you (to show what you locked in); nobody else's does.
      mine: me && r.entries[me.id] ? r.entries[me.id].v : null,
      in: waiting.filter((p) => r.entries[p.id]).length,
      of: waiting.length,
      oneIn: !!(one && r.entries[one.id]),
      oneUp: waiting.some((p) => p.id === state.oneId),
      // Jump Rope: who has tripped so far, so the TV can show who is still standing.
      outIds: r.game === 'jump' ? Object.keys(r.entries) : undefined,
      sea: r.sea ? { s: r.sea.s, pos: r.sea.pos, caught: r.sea.caught } : undefined,
    };
    if (r.outcome && state.phase !== 'intro' && state.phase !== 'play') {
      const roller = r.outcome.rollerId && byId(api, r.outcome.rollerId);
      v.round.outcome = {
        winner: r.outcome.winner,
        tie: r.outcome.tie,
        cmp: r.outcome.cmp,
        notes: r.outcome.notes,
        bonus: r.outcome.bonus,
        roller: roller ? { id: roller.id, name: roller.name } : null,
        myRoll: !!(me && roller && me.id === roller.id),
      };
      v.round.rollAt = r.rollAt;
      v.round.nextAt = r.nextAt;
      v.round.move = r.move;
    }
    return v;
  },
};
