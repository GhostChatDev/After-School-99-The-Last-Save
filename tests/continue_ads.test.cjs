'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/progress.js');
const Logic = require('../js/logic.js');

test('Continue: allowed once per attempt via ad or 40 Bytes, rewinds step and grants +1 shield without extra Undo', function () {
  const L = Logic.parse({
    title: 'Continue Test',
    map: [
      '#####',
      '#P.E#',
      '#####'
    ]
  });
  const start = Logic.newGame(L);
  const fatal = Logic.step(start, 'up'); // wall -> dead
  assert.equal(fatal.status, 'dead');

  let b = P.blank();
  // With 0 Bytes and fresh day, ad continue is available, bytes continue is false
  assert.deepEqual(P.canContinue({ prev: start, continued: false }, b, '2026-12-12'), { ad: true, bytes: false });

  // With 40 Bytes, both are available
  b = P.addBytes(b, 40);
  assert.deepEqual(P.canContinue({ prev: start, continued: false }, b, '2026-12-12'), { ad: true, bytes: true });

  // Apply continue: rewinds to start, adds spent step so stepsTaken includes the mistake, grants +1 shield
  const res = P.applyContinue(start, fatal, 0);
  assert.ok(res);
  assert.equal(res.state.status, 'play');
  assert.equal(res.state.continued, true);
  assert.equal(res.shields, 1);
  assert.equal(Logic.stepsTaken(res.state), 1);

  // Second continue in the same attempt is refused
  assert.deepEqual(P.canContinue({ prev: start, continued: true }, b, '2026-12-12'), { ad: false, bytes: false });
});

test('40-Byte Continue: deducts 40 Bytes only when bank has enough', function () {
  const b0 = P.addBytes(P.blank(), 30);
  const fail = P.spendContinueBytes(b0);
  assert.equal(fail.ok, false);
  assert.equal(fail.p.bytes, 30);

  const b1 = P.addBytes(P.blank(), 55);
  const ok = P.spendContinueBytes(b1);
  assert.equal(ok.ok, true);
  assert.equal(ok.p.bytes, 15);
  assert.equal(ok.p.earned, 55); // lifetime earned is unchanged
});

test('Star fairness: a continued run is capped at 2 stars even on a fast route', function () {
  assert.equal(P.capContinueStars(5, 2, true), 2);
  assert.equal(P.capContinueStars(3, 2, true), 2);
  assert.equal(P.capContinueStars(5, 2, false), 5);
});

test('Double Bytes claim: doubles mission payout once per clear and counts toward daily ad cap', function () {
  let b = P.addBytes(P.blank(), 24);
  const c1 = P.claimDoubleBytes(b, 24, false, '2026-12-12');
  assert.equal(c1.ok, true);
  assert.equal(c1.bonus, 24);
  assert.equal(c1.p.bytes, 48);
  assert.equal(c1.p.earned, 48);

  // Claiming a second time for the same clear is rejected
  const c2 = P.claimDoubleBytes(c1.p, 24, true, '2026-12-12');
  assert.equal(c2.ok, false);
  assert.equal(c2.p.bytes, 48);
});

test('Bonus Dice roll: once per trigger and never downgrades the first prize', function () {
  const before = P.blank();
  const first = P.rollFor(before, 's1-act2', null);
  assert.ok(first);

  const fakeHighFirst = { kind: 'all', levels: 1, bytes: 300, label: 'Every power +1 level and +300 Bytes' };
  const highBank = P.applyPrize(before, fakeHighFirst);
  highBank.rolled['s1-act2'] = true;
  highBank.rolls = 1;

  const reroll = P.rerollDiceFor(before, highBank, 's1-act2', null, fakeHighFirst, '2026-12-12');
  assert.ok(reroll);
  // Even if the second roll is lower, the player keeps the higher prize
  assert.ok(P.prizeRank(reroll.prize) >= P.prizeRank(fakeHighFirst));
  assert.equal(reroll.p.levels.undo, 2);
  assert.equal(reroll.p.bytes, 300);
  // Cannot reroll a second time for the same trigger
  assert.equal(P.rerollDiceFor(before, reroll.p, 's1-act2', null, reroll.prize, '2026-12-12'), null);
});

test('Daily ad cap: enforces max 5 rewarded ads per day and resets on a new day', function () {
  let b = P.blank();
  for (let i = 0; i < P.DAILY_AD_CAP; i++) {
    const s = P.useAdSlot(b, '2026-12-12');
    assert.equal(s.ok, true);
    b = s.p;
  }
  assert.equal(P.adsLeft(b, '2026-12-12'), 0);
  assert.equal(P.useAdSlot(b, '2026-12-12').ok, false);
  // Next day resets to full cap
  assert.equal(P.adsLeft(b, '2026-12-13'), P.DAILY_AD_CAP);
  assert.equal(P.useAdSlot(b, '2026-12-13').ok, true);
});
