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
  let s = Logic.newGame(L), checked = false;
  assert.equal(Logic.shownTile(L, s, kx, ky), 'K', 'key visible at the start');
  for (let i = 0; i < route.length; i++) {
    const n = Logic.step(s, route[i]);
    if (n.events.indexOf('key') >= 0) {
      assert.equal(Logic.shownTile(L, n, kx, ky), '.', 'key still drawn after Sip took it');
      // Walk on with the moves that really come after the pickup: the key must stay gone.
      const rest = route.slice(i + 1, i + 4);
      assert.ok(rest.length > 0, 'the route must keep walking after the pickup');
      let later = n, moved = 0;
      for (const d of rest) { const t = Logic.step(later, d); if (t !== later) moved++; later = t; }
      assert.ok(moved > 0, 'Sip must really move after taking the key');
      assert.equal(Logic.shownTile(L, later, kx, ky), '.', 'key came back while walking');
      const back = Logic.undo(s, n);
      assert.equal(Logic.shownTile(L, back, kx, ky), 'K', 'Undo should put the key back');
      checked = true;
      break;
    }
    s = n;
  }
  assert.ok(checked, 'the route never picked up the key');
});

test('the board is drawn from shownTile, not the raw map', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
  assert.match(src, /drawTile\(LOGIC\.shownTile\(L, state, x, y\)/);
  assert.doesNotMatch(src, /drawTile\(L\.grid\[y\]\[x\]/);
});
