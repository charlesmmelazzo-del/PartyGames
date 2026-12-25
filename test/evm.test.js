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
    for (const id of Object.keys(evm.mini)) assert.ok(b.some((q) => q.kind === 'game' && q.id === id), `${id} missing at ${length}`);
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
      guess: { text: '1,950' }, count: { text: '30' }, tug: { v: 40 }, draw: { v: 310 }, memory: { v: 5 }, clock: { v: 420 }, scramble: { text: r.secret.word },
    })[game];
  for (const game of Object.keys(evm.mini)) {
    t.play(game);
    assert.strictEqual(t.s().phase, 'play', game);
    assert.ok(t.view().round.game.goal.includes('Mike') || !evm.mini[game].goal.includes('{one}'), 'goal names Mike');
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
  for (const [q, a] of DATA.NUMBERS) assert.ok(q.endsWith('?') && Number.isInteger(a) && a > 0, q);
  for (const list of [DATA.THIS_OR_THAT.map(String), DATA.WOULD_YOU_RATHER.map(String), DATA.NUMBERS.map((n) => n[0]), DATA.SCRAMBLE_WORDS]) assert.strictEqual(new Set(list).size, list.length);
  const sorted = DATA.SCRAMBLE_WORDS.map((w) => w.split('').sort().join(''));
  assert.strictEqual(new Set(sorted).size, sorted.length, 'two scramble words are anagrams of each other');
  for (const w of DATA.SCRAMBLE_WORDS) assert.ok(/^[a-z]{5,8}$/.test(w), w);
});
