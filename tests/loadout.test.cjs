// The 5-skill loadout, the Undo shop (Bytes or rewarded ad) and Undo prizes from the Fortune Dice.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/progress.js');

test('five skills exist; a new save equips Undo, Antivirus and Byte Boost', () => {
  assert.equal(P.SKILLS.length, 5);
  const p = P.blank();
  assert.deepEqual(p.loadout, ['undo', 'shield', 'boost']);
  assert.ok(P.has(p, 'undo'));
  assert.ok(!P.has(p, 'freeze'));
  assert.equal(P.SKILL_USES, 3);
});

test('loadout holds at most 3 skills: swap by removing one first, never duplicates', () => {
  let p = P.blank();
  assert.equal(P.toggleSkill(p, 'freeze').ok, false, '4th skill refused');
  p = P.toggleSkill(p, 'boost').p; // remove Byte Boost
  assert.ok(!P.has(p, 'boost'));
  const on = P.toggleSkill(p, 'freeze');
  assert.ok(on.ok && on.on); p = on.p;
  assert.deepEqual(p.loadout, ['undo', 'shield', 'freeze']);
  const off = P.toggleSkill(p, 'freeze');
  assert.ok(off.ok && !off.on);
  assert.equal(P.toggleSkill(p, 'nope').ok, false);
  // A damaged loadout falls back to the default; duplicates and extras are stripped.
  const c = P.clean({ loadout: ['undo', 'undo', 'phase', 'freeze', 'shield'] });
  assert.deepEqual(c.loadout, ['undo', 'phase', 'freeze']);
  assert.deepEqual(P.clean({ loadout: ['bogus'] }).loadout, P.DEFAULT_LOADOUT);
});

test('Undo shop: 30 Bytes buys 3 charges that stack with the level charges, stock capped', () => {
  let p = P.addBytes(P.blank(), 30);
  const bad = P.buyUndoPack(P.blank());
  assert.equal(bad.ok, false, 'no Bytes, no pack');
  const r = P.buyUndoPack(p);
  assert.ok(r.ok); p = r.p;
  assert.equal(p.bytes, 0);
  assert.equal(p.undoStock, 3);
  assert.equal(P.undoCharges(p), 1 + 3, 'level 1 charge + 3 bought');
  p = P.addBytes(p, 30);
  p = P.buyUndoPack(p).p;
  assert.equal(P.undoCharges(p), 7);
  // Stock cap
  p.undoStock = P.MAX_UNDO_STOCK;
  p = P.addBytes(p, 30);
  assert.equal(P.buyUndoPack(p).ok, false);
});

test('Undo shop with an ad: one daily slot for 3 charges, respects the 5/day cap', () => {
  let p = P.blank();
  const r = P.buyUndoPackAd(p, '2026-12-12');
  assert.ok(r.ok); p = r.p;
  assert.equal(p.undoStock, 3);
  assert.equal(P.adsLeft(p, '2026-12-12'), P.DAILY_AD_CAP - 1);
  for (let i = 1; i < P.DAILY_AD_CAP; i++) p = P.buyUndoPackAd(p, '2026-12-12').p;
  assert.equal(P.buyUndoPackAd(p, '2026-12-12').ok, false);
  assert.ok(P.buyUndoPackAd(p, '2026-12-13').ok, 'new day, new slots');
});

test('Fortune Dice can award Undo charges; the stock and rank include them', () => {
  // 13-15: +1 level and +3 Undo; 18: everything and +6 Undo.
  const mid = P.prize([5, 5, 4]);
  assert.ok(mid.undo >= P.UNDO_PACK);
  const top = P.prize([6, 6, 6]); // triple 18: doubled
  assert.equal(top.undo, P.UNDO_PACK * 2 * 2);
  const after = P.applyPrize(P.blank(), mid);
  assert.equal(after.undoStock, mid.undo);
  assert.ok(after.bytes >= 0);
  // A low roll never takes anything away: triple 1 pays +100 Bytes by the triple rule.
  const none = P.applyPrize(P.addBytes(P.blank(), 50), P.prize([1, 1, 1]));
  assert.equal(none.bytes, 150);
  assert.equal(none.undoStock, 0);
  // Rank counts Undo, so a Bonus Roll with Undo can outrank plain Bytes.
  assert.ok(P.prizeRank(mid) > P.prizeRank({ kind: 'bytes', bytes: 150 }));
});

test('freeze and phase are levelable powers; hard flag survives save/load', () => {
  let p = P.addBytes(P.blank(), P.PRICES[0]);
  const up = P.upgrade(p, 'freeze');
  assert.ok(up.ok, up.reason);
  assert.equal(up.p.levels.freeze, 2);
  p = up.p; p.hard = true;
  const m = {}; const s = { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } };
  P.save(s, p);
  const back = P.load(s);
  assert.equal(back.hard, true);
  assert.equal(back.levels.freeze, 2);
  assert.equal(back.levels.phase, 1);
});
