'use strict';
// Story 2: every mission can be won (the solver finds a route, and the route is replayed through the real rules),
// the stored shortest routes are right, and the opening is one short screen.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Logic = require('../js/logic.js');
const S2 = require('../js/missions2.js');
const S1 = require('../js/missions.js');

test('Story 2 has an opening screen, unique boards and one shortest-route number per mission', () => {
  assert.ok(S2.opening.length > 0 && S2.opening.length <= 6, 'one screen of story');
  assert.equal(S2.par.length, S2.missions.length);
  const all = S1.missions.concat(S2.missions).map((m) => m.map.join('\n'));
  assert.equal(new Set(all).size, all.length, 'no board is copied from Story 1');
  assert.equal(S2.palettes.length, S2.acts.length, 'one 2004 colour set per act');
  for (const m of S2.missions) assert.ok(m.intro && m.outro, m.title + ' has an intro and an outro');
});

test('Story 2 brings in the Hall Monitor from mission 2', () => {
  const kinds = (def) => Logic.parse(def).bugs.map((b) => b.kind);
  assert.ok(kinds(S2.missions[1]).includes('monitor'));
  assert.ok(kinds(S2.missions[2]).filter((k) => k === 'monitor').length >= 2);
});

S2.missions.forEach((def, i) => {
  test('Story 2 mission ' + (i + 1) + ' (' + def.title + ') can be won in ' + S2.par[i] + ' moves', () => {
    const L = Logic.parse(def);
    const path = Logic.solve(L);
    assert.ok(path, 'no winning route');
    assert.equal(path.length, S2.par[i]);
    let s = Logic.newGame(L);
    for (const d of path) s = Logic.step(s, d);
    assert.equal(s.status, 'won');
  });
});
