const test = require('node:test');
const assert = require('node:assert');
const { Room } = require('../server/rooms');
const games = require('../server/games');
const evm = require('../server/games/evm');
const DATA = require('../server/data/evm');

function setup(n = 4, random) {
  const room = new Room('TEST', random ? { random } : {});
  const mike = room.addPlayer('Mike');
  const crowd = Array.from({ length: n }, (_, i) => room.addPlayer(`P${i}`, { g: i % 2 ? 'girl' : 'boy', a: i }));
  room.startEvm();
  const s = () => room.game.state;
  const act = (p, action, payload) => room.gameAction('player', action, payload, p);
  const host = (action, payload) => room.gameAction('host', action, payload);
  const view = (p) => room.snapshot(p ? { role: 'player', playerId: p.id } : { role: 'tv' }).game.view;
  const begin = () => (act(mike, 'claim'), act(mike, 'begin'));
  // Jump straight into a given mini-game's play phase.
  const play = (game) => (host('play', { game }), host('next'));
  return { room, mike, crowd, s, act, host, view, begin, play };
}

test('its own section: hidden from the classic game list, starts in a lobby', () => {
  assert.ok(!games.list().some((g) => g.id === 'evm'));
  const t = setup(3);
  assert.strictEqual(t.room.snapshot().mode, 'evm');
  assert.strictEqual(t.s().phase, 'lobby');
  assert.throws(() => t.act(t.crowd[0], 'begin'), /Mike starts/);
  t.act(t.mike, 'claim');
  assert.throws(() => t.act(t.crowd[0], 'claim'), /already Mike/);
  assert.deepStrictEqual(t.view(t.crowd[1]).me.avatar, { g: 'girl', a: 1 });
  t.act(t.crowd[1], 'avatar', { g: 'boy', a: 4 });
  assert.deepStrictEqual(t.view().cast.find((c) => c.id === t.crowd[1].id).avatar, { g: 'boy', a: 4 });
  t.act(t.mike, 'begin');
  assert.strictEqual(t.s().phase, 'intro');
  assert.strictEqual(t.view(t.mike).side, 'one');
  assert.strictEqual(t.view(t.crowd[0]).side, 'crowd');
  t.room.clearTimers();
});

test('board: start, finish, every mini-game on it, no two special squares in a row', () => {
  for (const length of [20, 30, 40]) {
    const b = evm.makeBoard(length, Math.random);
    assert.strictEqual(b.length, length + 1);
    assert.strictEqual(b[0].kind, 'start');
    assert.strictEqual(b[length].kind, 'finish');
    const onBoard = b.filter((q) => q.kind === 'game').map((q) => q.id);
    // Every game shows up once before any repeats (a short board can't fit them all).
    assert.strictEqual(new Set(onBoard).size, Math.min(onBoard.length, Object.keys(evm.mini).length), `repeats too early at ${length}`);
    for (let i = 1; i < length; i++) assert.ok(!(b[i].kind === 'special' && b[i + 1].kind === 'special'));
    assert.ok(b.filter((q) => q.kind === 'special').length >= 4);
  }
});

test('trivia: nobody sees the answer early; the right side wins and rolls', () => {
  const t = setup(3);
  t.begin();
  t.play('trivia');
  const right = t.s().round.secret.correct;
  assert.ok(!JSON.stringify(t.view(t.crowd[0])).includes('"correct"'));
  t.act(t.mike, 'entry', { v: (right + 1) % 4 });
  assert.strictEqual(t.view(t.crowd[0]).round.mine, null, "can't see Mike's pick");
  for (const p of t.crowd) t.act(p, 'entry', { v: right });
  assert.strictEqual(t.s().phase, 'result', 'settles as soon as everyone is in');
  const o = t.view(t.crowd[0]).round.outcome;
  assert.strictEqual(o.winner, 'crowd');
  assert.ok(t.crowd.some((p) => p.id === o.roller.id));
  assert.throws(() => t.act(t.mike, 'roll'), /not your roll/);
  t.act(t.crowd.find((p) => p.id === o.roller.id), 'roll');
  assert.strictEqual(t.s().phase, 'moved');
  assert.ok(t.s().round.move.dice >= 1 && t.s().round.move.dice <= 6);
  assert.strictEqual(t.s().pos.one, 0);
  t.room.clearTimers();
});

test('every mini-game settles with random entries from both sides', () => {
  const t = setup(5);
  t.begin();
  const entry = (game, role, r) =>
    ({
      trivia: { v: 1 }, mind: { v: 0 }, read: { v: 1 }, hide: { v: 2 }, trap: { v: role === 'one' ? [0, 3] : 1 }, rps: { v: 'rock' },
      guess: { text: '1,950' }, count: { text: '30' }, tug: { v: 40 }, draw: { v: 310 }, memory: { v: 5 }, scramble: { text: r.secret.word },
      feud: { text: 'something' }, survey: { text: role === 'one' ? 'pizza' : 'pizzas' }, hangman: { v: role === 'one' ? 1 : 3 }, wordle: { v: role === 'one' ? 5 : 3 },
      jump: { v: role === 'one' ? 12 : 9 },
      hunt: { v: ['cat', 'zzzz'] }, never: { v: 1 }, cats: { v: r.pub.cats ? r.pub.cats.map(() => `${r.pub.letter}${role}`) : [] },
    })[game];
  for (const game of Object.keys(evm.mini)) {
    t.play(game);
    assert.strictEqual(t.s().phase, 'play', game);
    assert.ok(t.view().round.game.goal.includes('Mike') || !evm.mini[game].goal.includes('{one}'), 'goal names Mike');
    if (game === 'sketch') {
      const drawer = t.crowd.find((p) => p.id === t.s().round.drawerId);
      assert.ok(drawer && t.view(drawer).round.word, 'the drawer sees the word');
      assert.strictEqual(t.view(t.mike).round.word, undefined);
      assert.throws(() => t.act(drawer, 'entry', { text: 'x' }), /drawing/);
      t.act(t.mike, 'entry', { text: 'definitely wrong' });
      assert.strictEqual(t.view().round.pub.feed.length, 1, 'wrong guesses show up');
      t.act(t.mike, 'entry', { text: t.s().round.secret.word }); // Mike steals it
      assert.strictEqual(t.s().round.outcome.winner, 'one');
      continue;
    }
    if (game === 'shark') {
      const swim = (p, c) => t.room.gameStream({ type: 'swim', n: t.s().round.n, c }, { role: 'player', playerId: p.id });
      t.s().round.startedAt -= 20000; // well into the swim
      assert.throws(() => t.act(t.mike, 'entry', { v: 1 }), /swim/);
      swim(t.crowd[0], 200);
      const far = swim(t.mike, 60).broadcast;
      assert.ok(far.caught.length === t.crowd.length - 1, 'the shark eats everyone who did not swim');
      t.host('next'); // time runs out with one swimmer left
      assert.strictEqual(t.s().round.outcome.winner, 'crowd');
      assert.strictEqual(t.s().round.outcome.rollerId, t.crowd[0].id, 'the survivor rolls');
      t.play('shark');
      t.s().round.startedAt -= 20000;
      swim(t.mike, 300);
      assert.strictEqual(t.s().round.sea.caught.length, t.crowd.length);
      t.host('next');
      assert.strictEqual(t.s().round.outcome.winner, 'one');
      continue;
    }
    if (game === 'rex') {
      const r = t.s().round;
      assert.strictEqual(r.pub.gap, 4);
      const right = () => ({ v: r.secret.correct });
      t.act(t.crowd[0], 'entry', { v: (r.secret.correct + 1) % 4 }); // wrong: locked out
      assert.throws(() => t.act(t.crowd[0], 'entry', right()), /Locked out/);
      t.act(t.crowd[1], 'entry', right()); // the crowd gets the first one
      assert.deepStrictEqual([r.pub.gap, r.pub.reveal.side], [5, 'crowd']);
      const { rexAsk } = evm.internals;
      for (let i = 0; i < 5; i++) {
        rexAsk(r, { state: t.s(), api: t.room.api() });
        t.act(t.mike, 'entry', right());
      }
      assert.strictEqual(r.pub.gap, 0);
      rexAsk(r, { state: t.s(), api: t.room.api() }); // caught: the chase ends
      assert.strictEqual(t.s().round.outcome.winner, 'one');
      continue;
    }
    if (game === 'eggs') {
      const r = t.s().round;
      const ctx = { state: t.s(), api: t.room.api() };
      assert.throws(() => t.act(t.mike, 'entry', { text: 'zzzzz' }), /Keep trying/);
      const len1 = r.secret.word.length;
      t.act(t.crowd[0], 'entry', { text: r.secret.word }); // the crowd nets the first word
      assert.deepStrictEqual([r.pub.eggs.crowd, r.pub.reveal.side], [len1, 'crowd']);
      let mine = 0;
      for (let i = 0; i < 4; i++) {
        evm.internals.eggsDrop(r, ctx);
        mine += r.secret.word.length;
        t.act(t.mike, 'entry', { text: r.secret.word.toUpperCase() });
      }
      assert.strictEqual(r.pub.eggs.one, mine);
      evm.internals.eggsDrop(r, ctx); // five words done
      assert.strictEqual(t.s().round.outcome.winner, 'one');
      continue;
    }
    if (game === 'fool') {
      assert.throws(() => t.act(t.mike, 'entry', { v: 0 }), /crowd goes first/);
      assert.throws(() => t.act(t.crowd[0], 'entry', { text: t.s().round.secret.answer }), /real answer/);
      t.crowd.forEach((p, i) => t.act(p, 'entry', { text: `lie ${i % 2}` }));
      assert.strictEqual(t.s().round.stage, 2);
      const opts = t.view(t.mike).round.pub.options;
      assert.strictEqual(opts.length, 3, 'the truth plus two different lies');
      t.act(t.mike, 'entry', { v: t.s().round.secret.options.findIndex((o) => !o.real) });
      assert.strictEqual(t.s().round.outcome.winner, 'crowd');
      continue;
    }
    for (const p of [t.mike, ...t.crowd]) t.act(p, 'entry', entry(game, p === t.mike ? 'one' : 'crowd', t.s().round));
    assert.strictEqual(t.s().phase, 'result', game);
    const o = t.view().round.outcome;
    assert.ok(['one', 'crowd'].includes(o.winner), `${game}: somebody always rolls`);
    assert.ok(o.cmp.one && o.cmp.crowd && o.roller, game);
  }
  t.room.clearTimers();
});

test('skill games compare Mike with the crowd average; a no-show forfeits', () => {
  const t = setup(3);
  t.begin();
  t.play('tug');
  t.act(t.mike, 'entry', { v: 50 });
  [80, 30, 31].forEach((n, i) => t.act(t.crowd[i], 'entry', { v: n }));
  assert.strictEqual(t.s().round.outcome.winner, 'one', '50 beats an average of 47');
  t.play('rps');
  for (const p of t.crowd) t.act(p, 'entry', { v: 'paper' });
  t.host('next'); // time's up, Mike never threw
  assert.strictEqual(t.s().round.outcome.winner, 'crowd');
  t.play('scramble');
  assert.throws(() => t.act(t.mike, 'entry', { text: 'zzzzz' }), /Keep trying/);
  t.act(t.mike, 'entry', { text: t.s().round.secret.word.toUpperCase() });
  t.host('next');
  assert.strictEqual(t.s().round.outcome.winner, 'one');
  t.room.clearTimers();
});

test('special squares and the finish line', () => {
  const t = setup(2, () => 0.99); // every roll is a 6
  t.begin();
  const win = (side) => {
    t.play('tug');
    t.act(t.mike, 'entry', { v: side === 'one' ? 99 : 1 });
    for (const p of t.crowd) t.act(p, 'entry', { v: 50 });
    t.host('roll');
  };
  const plain = { kind: 'game', id: 'rps', name: 'x', icon: 'x' };
  t.s().board = t.s().board.map((q, i) => (i === 0 || i === 30 ? q : plain));
  t.s().board[6] = { kind: 'special', id: 'boost', name: 'Shortcut', icon: '🚀' };
  t.s().board[12] = { kind: 'special', id: 'zap', name: 'Zap', icon: '⚡' };
  win('one');
  assert.strictEqual(t.s().pos.one, 9, '6 + shortcut 3');
  t.host('next');
  assert.strictEqual(t.s().round.game, 'rps', 'the square picks the next game');
  win('crowd'); // 6 -> shortcut -> 9
  win('crowd'); // 15
  assert.deepStrictEqual(t.s().pos, { one: 9, crowd: 15 });
  t.s().pos.crowd = 6;
  win('crowd'); // lands on 12: zap
  assert.deepStrictEqual(t.s().pos, { one: 6, crowd: 12 });
  t.s().pos.one = 26;
  win('one');
  assert.strictEqual(t.s().pos.one, 30);
  assert.strictEqual(t.s().winner, 'one');
  t.host('next');
  assert.strictEqual(t.s().phase, 'over');
  t.act(t.crowd[0], 'again');
  assert.deepStrictEqual([t.s().phase, t.s().pos.one, t.s().raceNo], ['intro', 0, 2]);
  t.room.clearTimers();
});

test('content: clean shapes, no repeats, scramble words have one answer', () => {
  for (const pair of DATA.THIS_OR_THAT) assert.ok(pair.length === 2 && pair[0] !== pair[1]);
  for (const w of DATA.WOULD_YOU_RATHER) assert.ok(w.length === 3 && w[1] !== w[2]);
  for (const w of DATA.FIVE_LETTER_WORDS) assert.ok(/^[a-z]{5}$/.test(w), w);
  assert.strictEqual(new Set(DATA.FIVE_LETTER_WORDS).size, DATA.FIVE_LETTER_WORDS.length);
  assert.ok(DATA.NEVER_HAVE_I.length >= 40 && DATA.CATEGORIES.length >= 40);
  for (const [q, a] of DATA.NUMBERS) assert.ok(q.endsWith('?') && Number.isInteger(a) && a > 0, q);
  for (const list of [DATA.THIS_OR_THAT.map(String), DATA.WOULD_YOU_RATHER.map(String), DATA.NUMBERS.map((n) => n[0]), DATA.SCRAMBLE_WORDS]) assert.strictEqual(new Set(list).size, list.length);
  const sorted = DATA.SCRAMBLE_WORDS.map((w) => w.split('').sort().join(''));
  assert.strictEqual(new Set(sorted).size, sorted.length, 'two scramble words are anagrams of each other');
  for (const w of DATA.SCRAMBLE_WORDS) assert.ok(/^[a-z]{5,8}$/.test(w), w);
});

test('categories: Mike only scores answers the crowd did not also write; never have I ever counts the crowd', () => {
  const t = setup(4);
  t.begin();
  t.play('cats');
  const { letter, need } = t.s().round.pub;
  assert.strictEqual(need, 2, 'four in the crowd: Mike needs 2 originals');
  t.act(t.mike, 'entry', { v: [`${letter}one`, `${letter}two`, `${letter}three`, 'wrong letter', ''] });
  t.act(t.crowd[0], 'entry', { v: [`${letter}ONE`, '', '', '', ''] }); // blocks his first
  for (const p of t.crowd.slice(1)) t.act(p, 'entry', { v: [] });
  assert.strictEqual(t.s().round.outcome.winner, 'one', '2 originals left');
  t.play('never');
  t.act(t.mike, 'entry', { v: 3 });
  t.crowd.forEach((p, i) => t.act(p, 'entry', { v: i < 2 ? 1 : 0 }));
  assert.strictEqual(t.s().round.outcome.winner, 'crowd', 'guessed 3, it was 2');
  t.play('hunt');
  const grid = t.s().round.pub.grid.toLowerCase();
  t.act(t.mike, 'entry', { v: ['zzzzzz', grid.slice(0, 3)] });
  assert.ok(t.s().round.entries[t.mike.id].v.score <= 1, 'made-up words score nothing');
  t.room.clearTimers();
});

test('top answers: popular answers score; survey says: Mike has to match the crowd', () => {
  const t = setup(3);
  t.begin();
  t.play('feud');
  const board = t.s().round.secret.answers;
  t.act(t.mike, 'entry', { text: board[0][0].split('/')[0] });
  for (const p of t.crowd) t.act(p, 'entry', { text: 'qqqq zzzz' });
  assert.strictEqual(t.s().round.entries[t.mike.id].v.points, board[0][1]);
  assert.strictEqual(t.s().round.outcome.winner, 'one');
  t.play('survey');
  t.act(t.mike, 'entry', { text: 'Pepperoni' });
  ['pepperoni', 'peperoni', 'mushrooms'].forEach((text, i) => t.act(t.crowd[i], 'entry', { text }));
  assert.strictEqual(t.s().round.outcome.winner, 'one');
  t.play('survey');
  t.act(t.mike, 'entry', { text: 'olives' });
  ['pepperoni', 'pepperoni', 'olives'].forEach((text, i) => t.act(t.crowd[i], 'entry', { text }));
  assert.strictEqual(t.s().round.outcome.winner, 'crowd');
  t.room.clearTimers();
});

test('squares are face down until landed on; a Danger Zone benches one of the crowd if they lose', () => {
  const t = setup(3, () => 0.5); // every roll is a 4
  t.begin();
  assert.ok(t.view().board.slice(1, -1).every((q) => q.kind === 'hidden'), 'nobody can peek');
  const plain = { kind: 'game', id: 'rps', name: 'x', icon: 'x' };
  t.s().board = t.s().board.map((q, i) => (i === 0 || i === 30 ? q : plain));
  t.s().board[4] = { kind: 'special', id: 'danger', name: 'Danger Zone', icon: '☠️' };
  const win = (side) => {
    t.play('tug');
    t.act(t.mike, 'entry', { v: side === 'one' ? 99 : 1 });
    for (const p of t.crowd) if (!t.s().bench[p.id]) t.act(p, 'entry', { v: 50 });
    if (t.s().phase === 'play') t.host('next');
    t.host('roll');
  };
  win('one'); // Mike lands on the Danger Zone: nothing happens
  assert.strictEqual(t.view().board[4].id, 'danger', 'landing reveals the square');
  assert.strictEqual(t.s().danger, false);
  win('crowd'); // the crowd lands on it
  assert.strictEqual(t.s().danger, true);
  t.play('tug');
  t.act(t.mike, 'entry', { v: 99 });
  for (const p of t.crowd) t.act(p, 'entry', { v: 1 });
  const benched = t.crowd.filter((p) => t.s().bench[p.id]);
  assert.strictEqual(benched.length, 1, 'one of the crowd sits out');
  assert.strictEqual(t.view(benched[0]).benched, 2);
  t.host('roll');
  t.play('rps');
  assert.throws(() => t.act(benched[0], 'entry', { v: 'rock' }), /bench/);
  t.host('next');
  t.host('next');
  t.play('rps');
  t.host('next');
  assert.strictEqual(t.view(benched[0]).benched, 0, 'back after 2 games');
  t.room.clearTimers();
});

test('Mike wins 3 in a row: the game stops until Mike confirms the crowd was nice to each other', () => {
  const t = setup(2, () => 0.01); // every roll is a 1
  t.begin();
  t.s().board = t.s().board.map((q, i) => (i === 0 || i === 30 ? q : { kind: 'game', id: 'rps', name: 'x', icon: 'x' }));
  const mikeWins = () => {
    t.play('tug');
    t.act(t.mike, 'entry', { v: 99 });
    for (const p of t.crowd) t.act(p, 'entry', { v: 1 });
    t.host('roll');
    t.host('next');
  };
  mikeWins();
  mikeWins();
  assert.strictEqual(t.s().phase, 'intro');
  mikeWins();
  assert.strictEqual(t.s().phase, 'nice');
  assert.throws(() => t.act(t.crowd[0], 'niceDone'), /Only Mike/);
  t.act(t.mike, 'niceDone');
  assert.deepStrictEqual([t.s().phase, t.s().round.game, t.s().streak], ['intro', 'rps', 0]);
  t.room.clearTimers();
});

test('anyone can join the crowd mid-race: they watch the game in progress and play the next one', () => {
  const t = setup(2);
  t.begin();
  t.play('rps');
  const late = t.room.addPlayer('Latecomer', { g: 'girl', a: 2 });
  assert.strictEqual(t.view(late).side, 'crowd');
  assert.strictEqual(t.view(late).late, true);
  assert.throws(() => t.act(late, 'entry', { v: 'rock' }), /next game/);
  t.act(t.mike, 'entry', { v: 'rock' });
  for (const p of t.crowd) t.act(p, 'entry', { v: 'paper' });
  assert.strictEqual(t.s().phase, 'result', 'nobody waits on the latecomer');
  t.host('roll');
  t.play('rps');
  assert.strictEqual(t.view(late).late, false);
  assert.strictEqual(t.view().round.of, 4, 'counted from the next game on');
  t.act(late, 'entry', { v: 'paper' });
  t.room.clearTimers();
});
