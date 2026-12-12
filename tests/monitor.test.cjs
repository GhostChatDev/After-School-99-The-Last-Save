'use strict';
// Hall Monitor (Story 2): patrols, and steps toward Sip only when Sip is in a clear straight line within 3 squares.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Logic = require('../js/logic.js');

const board = (map) => Logic.parse({ title: 'test', map: map });
const monitor = (s) => s.bugs.find((b) => b.kind === 'monitor');

test('a hall monitor with no Sip in sight patrols and turns round at walls', () => {
  const L = board(['#########',
                   '#.....m.#',
                   '#.......#',
                   '#P.....E#',
                   '#########']);
  let s = Logic.newGame(L);
  s = Logic.step(s, 'right'); // Sip at (2,3): not in line with the monitor at (6,1)
  assert.deepEqual([monitor(s).x, monitor(s).y], [7, 1]);
  assert.equal(monitor(s).alert, false);
  s = Logic.step(s, 'up'); // Sip at (2,2); monitor hits the wall and turns round
  assert.deepEqual([monitor(s).x, monitor(s).y], [6, 1]);
});

test('a hall monitor steps toward Sip when Sip is in a clear line within 3 squares', () => {
  const L = board(['#########',
                   '#....P..#',
                   '#......E#',
                   '#.......#',
                   '#....m..#',
                   '#########']);
  // Sip steps down to (5,2); the monitor at (5,4) is 2 squares below with nothing between.
  const s = Logic.step(Logic.newGame(L), 'down');
  assert.equal(s.status, 'play');
  const m = monitor(s);
  assert.equal(m.alert, true, 'the monitor spotted Sip');
  assert.deepEqual([m.x, m.y], [5, 3], 'it stepped one square toward Sip');
});

test('a wall between them blocks the monitor\'s line of sight', () => {
  const L = board(['#########',
                   '#P.#.m..#',
                   '#......E#',
                   '#########']);
  const s = Logic.step(Logic.newGame(L), 'right'); // Sip at (2,1), wall at (3,1), monitor at (5,1)
  assert.equal(Logic.monitorSees(L, { x: 5, y: 1 }, [2, 1], s.body), null);
  assert.equal(monitor(s).alert, false);
});

test('Sip out of range (more than 3 squares) is not seen', () => {
  const L = board(['##########',
                   '#P.......#',
                   '#.......E#',
                   '##########']);
  assert.equal(Logic.monitorSees(L, { x: 6, y: 1 }, [2, 1], [[2, 1]]), null);
  assert.deepEqual(Logic.monitorSees(L, { x: 5, y: 1 }, [2, 1], [[2, 1]]), [-1, 0]);
  assert.equal(Logic.MONITOR_SIGHT, 3);
});

test('walking into a hall monitor ends the run', () => {
  const L = board(['#######',
                   '#P.n..#',
                   '#....E#',
                   '#######']);
  // The monitor at (3,1) sees Sip at (2,1) and steps onto that square: caught.
  const s = Logic.step(Logic.newGame(L), 'right');
  assert.equal(s.status, 'dead');
  assert.equal(s.cause, 'monitor');
});
