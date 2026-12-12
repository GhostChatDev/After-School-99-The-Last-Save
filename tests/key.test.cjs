// The key bug: once Sip picks up the key it must vanish from the board, and an Undo must put it back.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Logic = require('../js/logic.js');
const { missions } = require('../js/missions.js');

function keyMission() {
  for (const def of missions) {
    const L = Logic.parse(def);
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (L.grid[y][x] === 'K') return { L: L, kx: x, ky: y };
  }
  throw new Error('no mission with a key');
}

// The shortest list of moves that picks up the key (the winning route may skip it), searched with the real rules.
function routeToKey(L) {
  const start = Logic.newGame(L), seen = new Set([Logic.key(start)]), queue = [[start, []]];
  for (let i = 0; i < queue.length && i < 200000; i++) {
    const [s, p] = queue[i];
    for (const dn of Object.keys(Logic.DIRS)) {
      const t = Logic.step(s, dn);
      if (t === s || t.status !== 'play') continue;
      const q = p.concat(dn);
      if (t.hasKey) return q.concat(q.slice(-1), q.slice(-1), q.slice(-1));
      const k = Logic.key(t);
      if (!seen.has(k)) { seen.add(k); queue.push([t, q]); }
    }
  }
  return null;
}

test('the key is shown before it is taken, gone after, and back after an Undo', () => {
  const { L, kx, ky } = keyMission();
  const route = routeToKey(L);
  assert.ok(route, 'the key must be reachable');
  let s = Logic.newGame(L), before = null, checked = false;
  assert.equal(Logic.shownTile(L, s, kx, ky), 'K', 'key visible at the start');
  for (const dn of route) {
    const n = Logic.step(s, dn);
    if (n.events.indexOf('key') >= 0) {
      assert.equal(Logic.shownTile(L, n, kx, ky), '.', 'key still drawn after Sip took it');
      // Walk on: the key must stay gone while Sip's tail leaves the square.
      const later = route.slice(route.indexOf(dn) + 1, route.indexOf(dn) + 4).reduce(function (a, d) { return Logic.step(a, d); }, n);
      assert.equal(Logic.shownTile(L, later, kx, ky), '.', 'key came back while walking');
      const back = Logic.undo(s, n);
      assert.equal(Logic.shownTile(L, back, kx, ky), 'K', 'Undo should put the key back');
      checked = true;
      break;
    }
    before = s; s = n;
  }
  assert.ok(checked, 'the route never picked up the key');
  assert.ok(before !== undefined);
});

test('the board is drawn from shownTile, not the raw map', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
  assert.match(src, /drawTile\(LOGIC\.shownTile\(L, state, x, y\)/);
  assert.doesNotMatch(src, /drawTile\(L\.grid\[y\]\[x\]/);
});
