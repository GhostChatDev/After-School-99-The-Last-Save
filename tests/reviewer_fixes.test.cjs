/* The three reviewer findings, each with a test that would have failed before the fix:
   1. chained Undo: B pressed several times rewinds several moves, one charge each;
   2. Phase Shift can never take Pip outside the board (the outer border stays solid);
   3. the Undo shop's ad button is disabled when the stock can't take a full pack. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Logic = require('../js/logic.js');
const P = require('../js/progress.js');

test('chained undo: three presses rewind three moves, one history entry each', () => {
  const L = Logic.parse({ title: 'corridor', map: ['#########', '#P..o..E#', '#########'] });
  let s = Logic.newGame(L);
  const hist = [];
  for (let i = 0; i < 3; i++) { hist.push(s); s = Logic.step(s, 'right'); }
  assert.equal(s.body[0][0], 4);
  for (let i = 0; i < 3; i++) {
    const r = Logic.undoChain(hist, s);
    assert.ok(r, 'rewind ' + (i + 1) + ' must work');
    s = r.state; hist.length = 0; hist.push(...r.hist);
    assert.equal(s.body[0][0], 3 - i, 'head one square further back each press');
  }
  assert.equal(Logic.undoChain(hist, s), null, 'nothing left after three rewinds');
  assert.equal(Logic.stepsTaken(s), 3, 'undone steps still count so stars stay fair');
});

test('chained undo refuses a rewind into an enemy, keeping the history intact', () => {
  const L = Logic.parse({ title: 'blocked', map: ['########', '#P...oE#', '########'] });
  let s = Logic.newGame(L);
  const hist = [s];
  s = Logic.step(s, 'right');
  // a dust bunny now stands where Pip would return
  s = Object.assign({}, s, { bugs: [{ kind: 'dust', x: 1, y: 1, dx: 0, dy: 0, px: 1, py: 1 }] });
  assert.equal(Logic.undoChain(hist, s), null);
  assert.equal(hist.length, 1, 'a refused rewind does not eat the history');
});

test('phase shift cannot cross the outer border', () => {
  const L = Logic.parse({ title: 'edge', map: ['#####', '#P.o#', '#...#', '#..E#', '#####'] });
  const s = Object.assign(Logic.newGame(L), { phase: 1 });
  const out = Logic.step(s, 'up'); // phasing onto the border tile (still inside the grid) is allowed
  assert.equal(out.status, 'play');
  const out2 = Logic.step(Object.assign({}, s, { body: [[1, 0]], phase: 1 }), 'up'); // leaving the grid is not
  assert.equal(out2.status, 'dead', 'the edge of the map stays solid even with a phase armed');
  assert.equal(out2.cause, 'wall');
  assert.ok(out2.body.every(p => p[0] >= 0 && p[1] >= 0 && p[0] < L.w && p[1] < L.h), 'Pip never leaves the board');
});

test('phase shift still passes an inner wall', () => {
  const L = Logic.parse({ title: 'inner', map: ['#####', '#P#o#', '#..E#', '#####'] });
  const s = Object.assign(Logic.newGame(L), { phase: 1 });
  const t = Logic.step(s, 'right');
  assert.equal(t.status, 'play');
  assert.deepEqual(t.body[0], [2, 1]);
  assert.equal(t.phase, 0);
});

test('undoStockFull is true exactly when buyUndoPackAd would refuse', () => {
  for (const stock of [0, 50, 96, 97, 98, 99]) {
    const p = Object.assign(P.blank(), { undoStock: stock, bytes: 1000 });
    const full = P.undoStockFull(p);
    const r = P.buyUndoPackAd(p, '2026-12-12');
    assert.equal(full, !r.ok, 'stock ' + stock + ': button state matches the reward result');
  }
});

test('the shop disables the ad button when the stock is full (wiring)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
  assert.match(src, /adB\.disabled\s*=\s*PROG\.adsLeft\(bank\) < 1 \|\| PROG\.undoStockFull\(bank\)/);
  assert.match(src, /LOGIC\.undoChain\(hist, state\)/, 'B uses the chained rewind');
  assert.match(src, /hist\.push\(state\)/, 'every move is recorded for chained rewinds');
});
