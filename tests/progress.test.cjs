// Bytes, power levels and the Three Dice of Fortune: the rules, checked as plain functions.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/progress.js');

function memStorage() { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; }

test('a new save starts every power at level 1 with 0 Bytes, and a broken save starts fresh', () => {
  const s = memStorage();
  assert.deepEqual(P.load(s), P.blank());
  s.setItem(P.KEY, '{not json');
  assert.deepEqual(P.load(s), P.blank());
  s.setItem(P.KEY, JSON.stringify({ bytes: -5, levels: { undo: 99, shield: 'x' } }));
  const p = P.load(s);
  assert.equal(p.bytes, 0); assert.equal(p.levels.undo, 5); assert.equal(p.levels.shield, 1);
});

test('Bytes and levels survive a save and load', () => {
  const s = memStorage();
  let p = P.addBytes(P.blank(), 100);
  p = P.upgrade(p, 'undo').p;
  P.save(s, p);
  const back = P.load(s);
  assert.equal(back.bytes, 40); assert.equal(back.levels.undo, 2); assert.equal(back.earned, 100);
});

test('upgrading costs the listed price, needs enough Bytes and stops at level 5', () => {
  let p = P.blank();
  assert.equal(P.upgrade(p, 'undo').ok, false, 'no Bytes, no upgrade');
  p = P.addBytes(p, 60 + 150 + 350 + 700 + 5);
  for (let i = 0; i < 4; i++) { const r = P.upgrade(p, 'undo'); assert.ok(r.ok, r.reason); p = r.p; }
  assert.equal(p.levels.undo, 5); assert.equal(p.bytes, 5);
  assert.equal(P.upgrade(p, 'undo').ok, false);
  assert.equal(P.undoCharges(p), 5);
});

test('Antivirus is locked at level 1 and blocks level-1 hits after that', () => {
  const p = P.blank();
  assert.equal(P.shieldCharges(p), 0);
  p.levels.shield = 4;
  assert.equal(P.shieldCharges(p), 3);
});

test('mission Bytes: first clears and good routes pay more, Byte Boost multiplies', () => {
  const p = P.blank();
  assert.equal(P.missionBytes(p, 3, false, false), 16);
  assert.equal(P.missionBytes(p, 3, true, true), 46);
  p.levels.boost = 5;
  assert.equal(P.missionBytes(p, 3, false, false), 32);
  // The first upgrade is reachable after 1-2 first-clear missions (the hook comes early).
  assert.ok(P.missionBytes(P.blank(), 3, false, true) * 2 >= P.PRICES[0]);
});

test('every dice total gives the prize in the table; the SAFE roll never takes anything away', () => {
  const want = (t) => (t <= 5 ? 'none' : t <= 12 ? 'bytes' : t <= 17 ? 'level' : 'all');
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) {
    const pz = P.prize([a, b, c]);
    const triple = a === b && b === c;
    if (!triple) assert.equal(pz.kind, want(a + b + c), 'total ' + (a + b + c));
    const before = P.addBytes(P.blank(), 77);
    const after = P.applyPrize(before, pz);
    assert.ok(after.bytes >= before.bytes, 'Bytes never go down');
    for (const k in before.levels) assert.ok(after.levels[k] >= before.levels[k], 'levels never go down');
  }
});

test('the first Act I roll gives at least +1 level to every power', () => {
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) {
    const after = P.applyPrize(P.blank(), P.prize([a, b, c], 'all'));
    for (const k in after.levels) assert.ok(after.levels[k] >= 2, k + ' after ' + [a, b, c]);
  }
});

test('a roll is fixed by its seed, and each trigger rolls only once', () => {
  assert.deepEqual(P.roll(1234), P.roll(1234));
  const first = P.rollFor(P.blank(), 'act1', 'all');
  assert.ok(first);
  assert.equal(P.rollFor(first.p, 'act1', 'all'), null, 'no second roll for the same trigger');
  assert.deepEqual(P.rollFor(P.blank(), 'act1', 'all').dice, first.dice, 'a reload gives the same dice');
  first.dice.forEach((d) => assert.ok(d >= 1 && d <= 6));
});

test('the odds shown on screen add up to 100%', () => {
  const o = P.odds();
  const sum = Object.values(o).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - 100) < 0.5, 'sum ' + sum);
  assert.equal(o.b150, 48.1);
});
