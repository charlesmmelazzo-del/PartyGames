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

  clock: {
    name: 'Stop the Clock',
    icon: '⏱️',
    seconds: 14,
    goal: "The clock hides after 2 seconds. Stop it as close to the target as you can. {one} against the crowd's middle miss.",
    setup(api) {
      return { pub: { target: pickFrom([4, 5, 6, 7], api.random), hideAfter: 2 } };
    },
    parse: (p) => int(p.v, 0, 60000, 'Bad time'),
    resolve: (r, one, crowd) => versus({ one, crowd, lower: true, middle: median, show: (ms) => `off by ${(ms / 1000).toFixed(2)}s`, crowdLabel: 'middle miss', bestNote: 'Closest' }),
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
};
// How often each one shows up, relative to the others.
const SPECIAL_MIX = ['boost', 'boost', 'boost', 'slip', 'slip', 'slip', 'again', 'again', 'zap', 'zap', 'trapdoor', 'swap'];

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
const crowdOnline = (state, api) => crowdOf(state, api).filter((p) => p.connected);
const other = (side) => (side === 'one' ? 'crowd' : 'one');

function newRace(state, api) {
  state.raceNo++;
  state.board = makeBoard(state.settings.length, api.random);
  state.pos = { one: 0, crowd: 0 };
  state.wins = { one: 0, crowd: 0, draw: 0 };
  state.mvp = {};
  state.winner = null;
  state.lastGame = null;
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
  if (!MINI[id]) {
    const choices = MINI_IDS.filter((g) => g !== state.lastGame);
    id = pickFrom(choices, api.random);
  }
  const def = MINI[id];
  const made = def.setup(api, { crowd: crowdOnline(state, api).length });
  state.roundNo++;
  state.lastGame = id;
  state.round = { n: state.roundNo, game: id, pub: made.pub || {}, secret: made.secret || {}, entries: {}, playAt: now() + INTRO_MS, startedAt: null, endsAt: null, outcome: null, move: null, rollAt: null, nextAt: null };
  state.phase = 'intro';
  later(state, api, INTRO_MS, 'intro', () => beginPlay(state, api));
}

function beginPlay(state, api) {
  const r = state.round;
  const def = MINI[r.game];
  r.startedAt = now();
  r.endsAt = r.startedAt + def.seconds * 1000;
  state.phase = 'play';
  later(state, api, def.seconds * 1000 + GRACE_MS, 'play', () => settle(state, api));
}

function addEntry(state, player, payload, api) {
  const r = state.round;
  if (state.phase !== 'play') throw new Error('Too late');
  if (r.entries[player.id]) return; // one entry each; a repeat tap changes nothing
  const role = player.id === state.oneId ? 'one' : 'crowd';
  const v = MINI[r.game].parse(payload || {}, role, r);
  r.entries[player.id] = { v, at: now() - r.startedAt };
  const waitingOn = [theOne(state, api), ...crowdOnline(state, api)].filter((p) => p && p.connected && !r.entries[p.id]);
  if (!waitingOn.length) settle(state, api);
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
    move.to = state.pos[side];
  }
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
  startRound(state, api, sq.kind === 'game' ? sq.id : null);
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
  timing: { INTRO_MS, ROLL_MS, MOVED_MS, DRAW_MS, GRACE_MS },

  init(api) {
    const state = { phase: 'lobby', oneId: null, settings: { length: DEFAULT_LENGTH }, raceNo: 0, roundNo: 0, round: null, board: null, pos: { one: 0, crowd: 0 }, wins: { one: 0, crowd: 0, draw: 0 }, mvp: {}, winner: null, lastGame: null, queued: null, started: false };
    // Everyone gathers in the lobby: one player claims Mike, the rest are the crowd.
    return state;
  },

  onPlayerJoined(state, player, api) {
    if (state.phase === 'waiting') startRound(state, api);
  },

  onPlayerRemoved(state, player, api) {
    if (state.round) delete state.round.entries[player.id];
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
        if (state.phase === 'play') return settle(state, api);
        if (state.phase === 'result') return r.outcome.rollerId ? roll(state, api) : startRound(state, api);
        if (state.phase === 'moved') return afterMove(state, api);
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
      board: state.board,
      pos: state.pos,
      wins: state.wins,
      winner: state.winner,
      crowdSize: crowdOf(state, api).length,
      // Everyone in the room and their character, for drawing the cast on every screen.
      cast: api.players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, connected: p.connected, one: p.id === state.oneId })),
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
    const waiting = [one, ...crowdOnline(state, api)].filter((p) => p && p.connected);
    v.round = {
      n: r.n,
      game: { id: def.id, name: def.name, icon: def.icon, goal: text(def.goal), seconds: def.seconds },
      pub: r.pub,
      playAt: r.playAt,
      startedAt: r.startedAt,
      endsAt: r.endsAt,
      done: !!(me && r.entries[me.id]),
      // Your own entry comes back to you (to show what you locked in); nobody else's does.
      mine: me && r.entries[me.id] ? r.entries[me.id].v : null,
      in: waiting.filter((p) => r.entries[p.id]).length,
      of: waiting.length,
      oneIn: !!(one && r.entries[one.id]),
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
