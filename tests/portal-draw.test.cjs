'use strict';
// The portal glitch: after Pip goes through a portal, its head is on the exit portal while the next
// piece is still beside the entry portal. Before the fix, the game drew a joining bar between them,
// stretched across the whole board. These tests play a real mission through its portal and run the
// drawing maths the game uses (Logic.pipPose) at many moments of the move.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Logic = require('../js/logic.js');
const { missions } = require('../js/missions.js');

const FRAMES = [0, 0.1, 0.25, 0.4, 0.49, 0.5, 0.6, 0.75, 0.9, 1];

// Play mission i on its shortest route; call visit(before, after) after every move.
function play(i, visit) {
  const L = Logic.parse(missions[i]);
  let s = Logic.newGame(L);
  for (const d of Logic.solve(L)) { const n = Logic.step(s, d); visit(L, s, n); s = n; }
}

const portalMissions = missions.map((m, i) => i).filter((i) => missions[i].map.join('').includes('1'));

test('there are portal missions to test', () => assert.ok(portalMissions.length >= 3));

for (const i of portalMissions) {
  test('mission ' + (i + 1) + ': no joining bar is ever longer than one square', () => {
    let portals = 0;
    play(i, (L, a, b) => {
      if (b.events.includes('portal')) portals++;
      for (const f of FRAMES) {
        const pose = Logic.pipPose(L, a.body, b.body, f);
        assert.equal(pose.pts.length, b.body.length);
        pose.links.forEach((on, k) => {
          if (!on) return;
          const p = pose.pts[k], q = pose.pts[k + 1];
          const span = Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]));
          assert.ok(span <= 1.05, 'bar of ' + span.toFixed(2) + ' squares at f=' + f + ' after move ' + b.moves);
        });
      }
    });
    assert.ok(portals > 0, 'the route goes through a portal');
  });
}

test('through a portal: the head slides into the entry, then sits on the exit, and is not joined across', () => {
  let checked = false;
  play(portalMissions[0], (L, a, b) => {
    if (checked || !b.events.includes('portal')) return;
    checked = true;
    const exit = b.body[0], from = a.body[0];
    const entry = L.portals[Logic.cell(L, exit[0], exit[1]) === '1' ? '2' : '1'];
    const early = Logic.pipPose(L, a.body, b.body, 0.25);
    assert.deepEqual(early.pts[0], [from[0] + (entry[0] - from[0]) * 0.5, from[1] + (entry[1] - from[1]) * 0.5], 'halfway into the entry portal');
    assert.equal(early.links[0], true, 'still joined while sliding in');
    const late = Logic.pipPose(L, a.body, b.body, 0.75);
    assert.deepEqual(late.pts[0], exit, 'out of the exit portal');
    assert.equal(late.links[0], false, 'head and neck on opposite portals are not joined');
    const done = Logic.pipPose(L, a.body, b.body, 1);
    assert.equal(done.links[0], false);
  });
  assert.ok(checked);
});

test('a plain move slides every piece and keeps them all joined', () => {
  const L = Logic.parse(missions[0]);
  const a = Logic.newGame(L), b = Logic.step(a, Logic.solve(L)[0]);
  const pose = Logic.pipPose(L, a.body, b.body, 0.5);
  assert.ok(pose.links.every(Boolean));
});

test('the game draws Pip from Logic.pipPose and its joins', () => {
  const src = fs.readFileSync('js/game.js', 'utf8');
  assert.match(src, /LOGIC\.pipPose\(L, old, body, f\)/);
  assert.match(src, /if \(pose\.links\[i\]\)/);
});
