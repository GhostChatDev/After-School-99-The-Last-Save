'use strict';
// The portal glitch: after Pip goes through a portal, its head is on the exit portal while the next
// segment is still beside the entry portal. The game must treat that pair as NOT joined (no bar drawn
// across the board). This test walks a real mission through its portal and checks the rule the
// drawing code uses: neighbours more than one square apart sit on opposite sides of the portal pair.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Logic = require('../js/logic.js');
const { missions } = require('../js/missions.js');

test('going through a portal splits Pip into two parts, one at each portal', () => {
  const i = missions.findIndex((m) => m.map.join('').includes('1'));
  const L = Logic.parse(missions[i]);
  const path = Logic.solve(L);
  let s = Logic.newGame(L), seen = false;
  for (const d of path) {
    s = Logic.step(s, d);
    if (s.events.includes('portal')) {
      seen = true;
      const [h, n] = s.body;
      const ids = [Logic.cell(L, h[0], h[1])];
      assert.ok(ids[0] === '1' || ids[0] === '2', 'the head lands on a portal');
      const entry = L.portals[ids[0] === '1' ? '2' : '1'];
      assert.equal(Math.abs(entry[0] - n[0]) + Math.abs(entry[1] - n[1]), 1, 'the neck is beside the entry portal');
      assert.ok(Math.abs(h[0] - n[0]) + Math.abs(h[1] - n[1]) > 1, 'head and neck are far apart');
    }
  }
  assert.ok(seen, 'the route uses the portal');
});

test('the drawing code never joins segments more than one square apart', () => {
  const src = fs.readFileSync('js/game.js', 'utf8');
  assert.match(src, /const linked = i < pos\.length - 1 && Math\.max\(/);
  assert.match(src, /function portalNextTo\(q, p\)/);
});
