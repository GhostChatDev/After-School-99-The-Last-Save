// The five-skill rules in js/logic.js: Pip-only Undo, Freeze, Phase and Hard Mode.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Logic = require('../js/logic.js');
const { missions } = require('../js/missions.js');

function missionWithEnemy() {
  for (const def of missions) {
    const L = Logic.parse(def);
    if (L.bugs.length) return L;
  }
  throw new Error('no mission with an enemy');
}
function tinyLevel(map, title) {
  return Logic.parse({ title: title || 'Skill Test', map: map });
}

test('Pip-only Undo: Pip and sparks rewind, enemies KEEP their moves, steps still count', () => {
  const L = missionWithEnemy();
  const route = Logic.solve(L);
  assert.ok(route && route.length > 2);
  let s = Logic.newGame(L);
  for (let k = 0; k < route.length - 1; k++) {
    const before = s;
    const after = Logic.step(s, route[k]);
    const back = Logic.undoPip(before, after);
    if (back === null) { s = after; continue; } // an enemy sits on the return square: refused
    assert.deepEqual(back.body, before.body, 'Pip rewinds, step ' + k);
    assert.equal(back.got, before.got);
    assert.equal(back.mask, before.mask);
    assert.equal(back.hasKey, before.hasKey);
    assert.deepEqual(back.bugs, after.bugs, 'enemies never undo, step ' + k);
    assert.equal(back.moves, after.moves, 'the enemy rhythm keeps ticking');
    assert.equal(Logic.stepsTaken(back), Logic.stepsTaken(after), 'undo does not make steps cheaper');
    assert.equal(back.status, 'play');
    s = after;
  }
});

test('Pip-only Undo works repeatedly while the caller has charges (a chain of steps)', () => {
  const L = tinyLevel(['######', '#P..o#', '#...E#', '######']);
  let s = Logic.newGame(L);
  const hist = [s];
  for (let k = 0; k < 3; k++) { s = Logic.step(s, 'right'); hist.push(s); }
  assert.equal(s.got, 1);
  // Rewind all three steps one by one, like spending 3 Undo charges.
  for (let k = 3; k > 0; k--) {
    const back = Logic.undoPip(hist[k - 1], s);
    assert.ok(back, 'undo ' + k + ' works');
    assert.deepEqual(back.body, hist[k - 1].body);
    s = back;
  }
  assert.deepEqual(s.body, hist[0].body);
  assert.equal(s.got, 0, 'sparks rewind too');
  assert.equal(Logic.stepsTaken(s), 3, 'every taken step still counts');
});

test('Pip-only Undo is refused when an enemy stands on the return square, and on a fatal step it saves Pip', () => {
  const L = tinyLevel(['#####', '#P.h#', '#..E#', '#####']); // dust bunny patrols toward Pip
  let s = Logic.newGame(L);
  s = Logic.step(s, 'right'); // Pip at (2,1); bunny moves left toward Pip
  const back = Logic.undoPip(Logic.newGame(L), s);
  if (back === null) {
    assert.ok(s.bugs.some((b) => b.x === 1 && b.y === 1), 'refusal only because the bunny is there');
  } else {
    assert.deepEqual(back.body, [[1, 1]]);
  }
  // A fatal wall step can be undone back to play.
  const L2 = tinyLevel(['###', '#P#', '#E#', '###']);
  const s0 = Logic.newGame(L2);
  const dead = Logic.step(s0, 'up');
  assert.equal(dead.status, 'dead');
  const saved = Logic.undoPip(s0, dead);
  assert.ok(saved);
  assert.equal(saved.status, 'play');
});

test('Freeze: while frozen steps remain no enemy moves; then they walk again', () => {
  const L = tinyLevel(['#######', '#P...o#', '#.....#', '#..h.E#', '#######']);
  let s = Logic.newGame(L);
  s.frozen = 2;
  const bugs0 = s.bugs.map((b) => [b.x, b.y]);
  for (let k = 0; k < 2; k++) {
    s = Logic.step(s, 'right');
    assert.deepEqual(s.bugs.map((b) => [b.x, b.y]), bugs0, 'frozen step ' + k);
  }
  assert.equal(s.frozen, 0);
  s = Logic.step(s, 'right');
  assert.equal(s.status, 'play');
  const moved = s.bugs.some((b, i) => b.x !== bugs0[i][0] || b.y !== bugs0[i][1]);
  assert.ok(moved, 'enemies walk again after the freeze ends');
});

test('Phase: an armed charge lets Pip pass through one wall, and is spent on use', () => {
  const L = tinyLevel(['#####', '#P#o#', '#..E#', '#####']);
  let s = Logic.newGame(L);
  assert.equal(Logic.step(s, 'right').status, 'dead', 'without Phase the wall kills');
  s.phase = 1;
  s = Logic.step(s, 'right');
  assert.equal(s.status, 'play');
  assert.equal(s.phase, 0, 'charge spent');
  assert.ok(s.events.indexOf('phase') >= 0);
  assert.deepEqual(s.body[0], [2, 1], 'Pip stands in the former wall square');
  // The next wall hit is fatal again.
  const s2 = Logic.step(Object.assign({}, s, { body: [[1, 1]], phase: 0 }), 'up');
  assert.equal(s2.status, 'dead');
});

test('Hard Mode: the glitch hunts on every step, not every second one; normal missions stay solvable', () => {
  const L = tinyLevel(['#######', '#P...g#', '#.....#', '#..o.E#', '#######']);
  const normal = Logic.newGame(L);
  const hard = Logic.newGame(L, { hard: true });
  const g0 = normal.bugs.find((b) => b.kind === 'glitch');
  const n1 = Logic.step(normal, 'right');
  const h1 = Logic.step(hard, 'right');
  const gn = n1.bugs.find((b) => b.kind === 'glitch');
  const gh = h1.bugs.find((b) => b.kind === 'glitch');
  assert.ok(gn.x === g0.x && gn.y === g0.y, 'normal: glitch waits on odd steps');
  const dist0 = Math.abs(g0.x - normal.body[0][0]) + Math.abs(g0.y - normal.body[0][1]);
  const distH = Math.abs(gh.x - h1.body[0][0]) + Math.abs(gh.y - h1.body[0][1]);
  assert.ok(distH < dist0, 'hard: glitch closes in on step 1');
  // Every campaign mission still has a winning route with the default rules.
  for (const def of missions) {
    const ML = Logic.parse(def);
    assert.ok(Logic.solve(ML), def.title + ' stays solvable');
  }
});
