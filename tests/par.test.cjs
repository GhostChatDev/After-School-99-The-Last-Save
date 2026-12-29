'use strict';
// The star rating compares your steps with the shortest route stored in js/missions.js.
// This proves every stored number is the real shortest route found by the game's own solver.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Logic = require('../js/logic.js');
const { missions, par } = require('../js/missions.js');

test('one shortest-route number per mission', () => {
  assert.equal(par.length, missions.length);
});

missions.forEach((def, i) => {
  test('mission ' + (i + 1) + ' (' + def.title + ') shortest route is ' + par[i] + ' moves', () => {
    const path = Logic.solve(Logic.parse(def));
    assert.ok(path, 'no winning route');
    assert.equal(path.length, par[i]);
  });
});
