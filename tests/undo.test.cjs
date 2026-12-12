// The B-button Undo, played through the real game rules (not by reading the source).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Logic = require('../js/logic.js');
const { missions } = require('../js/missions.js');

// Plays the solver's route on the first mission that has an enemy, and checks Undo at every step.
function missionWithEnemy() {
  for (const def of missions) {
    const L = Logic.parse(def);
    if (L.bugs.length) return L;
  }
  throw new Error('no mission with an enemy');
}

test('Undo restores the board, sparks, length and enemies of the step before', () => {
  const L = missionWithEnemy();
  const route = Logic.solve(L);
  assert.ok(route && route.length > 2, 'needs a route to play');
  let s = Logic.newGame(L);
  for (let k = 0; k < route.length - 1; k++) {
    const before = s;
    const after = Logic.step(s, route[k]);
    const back = Logic.undo(before, after);
    assert.deepEqual(back.body, before.body, 'body/length after undo, step ' + k);
    assert.equal(back.got, before.got, 'sparks after undo, step ' + k);
    assert.equal(back.mask, before.mask, 'eaten sparks after undo, step ' + k);
    assert.equal(back.hasKey, before.hasKey);
    assert.deepEqual(back.bugs, before.bugs, 'enemies after undo, step ' + k);
    assert.equal(back.moves, before.moves, 'enemy rhythm (move parity) goes back too');
    assert.equal(Logic.key(back), Logic.key(before), 'same game position');
    s = after;
  }
});

test('the undone step still counts, so Undo never makes stars cheaper', () => {
  const L = missionWithEnemy();
  const route = Logic.solve(L);
  let s = Logic.newGame(L);
  s = Logic.step(s, route[0]);
  const before = s;
  const wrong = Object.keys(Logic.DIRS).map((d) => Logic.step(s, d)).find((n) => n !== s);
  s = Logic.undo(before, wrong);
  assert.equal(Logic.stepsTaken(s), 2, 'one real step + one undone step');
  for (let k = 1; k < route.length; k++) s = Logic.step(s, route[k]);
  assert.equal(s.status, 'won');
  assert.equal(Logic.stepsTaken(s), route.length + 1, 'finishing after an Undo costs one extra step');
});

test('nothing to undo returns null', () => {
  const s = Logic.newGame(missionWithEnemy());
  assert.equal(Logic.undo(null, s), null);
  assert.equal(Logic.undo(s, s), null);
});
