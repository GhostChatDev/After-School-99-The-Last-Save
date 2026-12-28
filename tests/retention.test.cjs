'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/progress.js');

function memStorage() {
  const data = {};
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem(key, value) { data[key] = String(value); }
  };
}

function skipReward(id, bytes) {
  return { id, grant(p) { return P.addBytes(p, bytes); } };
}

test('a blank save has the retention fields and an old save loads without losing progress', () => {
  const blank = P.blank();
  assert.equal(blank.skipPasses, 0);
  assert.equal(blank.gifted, false);
  assert.deepEqual(blank.quests, { bootUp: false, tinkerer: false, freshLook: false });
  assert.deepEqual(blank.skipClaims, {});

  const storage = memStorage();
  storage.setItem(P.KEY, JSON.stringify({
    bytes: 75,
    earned: 125,
    levels: { undo: 3, shield: 2, boost: 1, freeze: 4, phase: 1 },
    undoStock: 7,
    loadout: ['undo', 'phase'],
    hard: true
  }));
  const old = P.load(storage);
  assert.equal(old.bytes, 75);
  assert.equal(old.earned, 125);
  assert.equal(old.levels.undo, 3);
  assert.equal(old.levels.freeze, 4);
  assert.equal(old.undoStock, 7);
  assert.deepEqual(old.loadout, ['undo', 'phase']);
  assert.equal(old.hard, true);
  assert.equal(old.skipPasses, 0);
  assert.equal(old.gifted, false);
});

test('the welcome gift gives exactly 100 Bytes, 5 Skip Passes and 3 Undo only once', () => {
  const first = P.welcomeGift(P.blank());
  assert.equal(first.ok, true);
  assert.equal(first.bytes, 100);
  assert.equal(first.skipPasses, 5);
  assert.equal(first.undo, 3);
  assert.equal(first.p.bytes, 100);
  assert.equal(first.p.earned, 100);
  assert.equal(first.p.skipPasses, 5);
  assert.equal(first.p.undoStock, 3);
  assert.equal(first.p.gifted, true);

  const second = P.welcomeGift(first.p);
  assert.equal(second.ok, false);
  assert.deepEqual(second.p, first.p);
});

test('the welcome gift is not granted again after saving and reloading', () => {
  const storage = memStorage();
  const gifted = P.welcomeGift(P.blank()).p;
  P.save(storage, gifted);
  const loaded = P.load(storage);
  assert.equal(loaded.gifted, true);
  assert.equal(loaded.bytes, 100);
  assert.equal(loaded.skipPasses, 5);
  assert.equal(loaded.undoStock, 3);
  const again = P.welcomeGift(loaded);
  assert.equal(again.ok, false);
  P.save(storage, again.p);
  assert.deepEqual(P.load(storage), loaded);
});

test('Skip Passes spend one pass, grant the reward once, and never use a daily ad slot', () => {
  let p = P.welcomeGift(P.blank()).p;
  const result = P.useSkipPass(p, skipReward('double:mission-1', 40));
  assert.equal(result.ok, true);
  p = result.p;
  assert.equal(p.skipPasses, 4);
  assert.equal(p.bytes, 140);
  assert.equal(p.skipClaims['double:mission-1'], true);
  assert.equal(p.adCount, 0);
  assert.equal(p.adDay, '');

  let grants = 0;
  const duplicate = P.useSkipPass(p, {
    id: 'double:mission-1',
    grant(next) { grants += 1; return P.addBytes(next, 40); }
  });
  assert.equal(duplicate.ok, false);
  assert.equal(grants, 0, 'a duplicate reward callback never runs');
  assert.equal(duplicate.p.bytes, 140);
  assert.equal(duplicate.p.skipPasses, 4);
});

test('Skip Pass claims survive a reload and cannot go below zero', () => {
  const storage = memStorage();
  let p = P.welcomeGift(P.blank()).p;
  p = P.useSkipPass(p, skipReward('undo-pack:1', 30)).p;
  P.save(storage, p);
  p = P.load(storage);
  assert.equal(P.useSkipPass(p, skipReward('undo-pack:1', 30)).ok, false);
  assert.equal(p.skipPasses, 4);

  for (let i = 0; i < 4; i++) {
    const result = P.useSkipPass(p, skipReward('reward:' + i, 1));
    assert.equal(result.ok, true);
    p = result.p;
  }
  assert.equal(p.skipPasses, 0);
  const empty = P.useSkipPass(p, skipReward('reward:empty', 100));
  assert.equal(empty.ok, false);
  assert.equal(empty.p.skipPasses, 0);
  assert.equal(empty.p.bytes, p.bytes);
  assert.equal(empty.p.skipClaims['reward:empty'], undefined);
});

test('a Skip Pass is not spent when the reward is invalid or its grant fails', () => {
  const p = P.welcomeGift(P.blank()).p;
  assert.equal(P.useSkipPass(p, null).ok, false);
  assert.equal(P.useSkipPass(p, { id: 'missing-grant' }).ok, false);
  const failed = P.useSkipPass(p, { id: 'failed', grant() { return null; } });
  assert.equal(failed.ok, false);
  assert.equal(failed.p.skipPasses, 5);
  assert.equal(failed.p.skipClaims.failed, undefined);
});

test('a partial Skip reward cannot reset the gift or starter quests after a reload', () => {
  const storage = memStorage();
  let p = P.welcomeGift(P.blank()).p;
  p = P.completeStarterQuest(p, 'bootUp').p;
  const result = P.useSkipPass(p, {
    id: 'partial-reward',
    grant() { return { bytes: 999 }; }
  });
  assert.equal(result.ok, true);
  P.save(storage, result.p);
  const loaded = P.load(storage);
  assert.equal(loaded.bytes, 999);
  assert.equal(loaded.gifted, true);
  assert.equal(loaded.quests.bootUp, true);
  assert.equal(P.welcomeGift(loaded).ok, false, 'the gift stays claimed');
  assert.equal(P.completeStarterQuest(loaded, 'bootUp').ok, false, 'the quest stays complete');
});

test('Skip rewards use the existing double, Undo and reroll rules without an ad slot', () => {
  let p = P.welcomeGift(P.blank()).p;
  p.adDay = '2026-12-28';
  p.adCount = P.DAILY_AD_CAP;

  const doubled = P.useSkipPass(p, {
    id: 'double:1',
    grant(current) {
      const claim = P.claimDoubleBytes(current, 40, false, '2026-12-28', true);
      if (!claim.ok) throw new Error(claim.reason);
      return claim.p;
    }
  });
  assert.equal(doubled.ok, true);
  p = doubled.p;
  assert.equal(p.bytes, 140);
  assert.equal(p.adCount, P.DAILY_AD_CAP);

  const undo = P.useSkipPass(p, {
    id: 'undo:1',
    grant(current) {
      const pack = P.buyUndoPackAd(current, '2026-12-28', true);
      if (!pack.ok) throw new Error(pack.reason);
      return pack.p;
    }
  });
  assert.equal(undo.ok, true);
  p = undo.p;
  assert.equal(p.undoStock, 6);
  assert.equal(p.adCount, P.DAILY_AD_CAP);

  const before = P.clean(p);
  const first = P.rollFor(before, 'act1', 'all');
  p = first.p;
  const rerolled = P.useSkipPass(p, {
    id: 'reroll:1',
    grant(current) {
      const roll = P.rerollDiceFor(before, current, 'act1', 'all', first.prize, '2026-12-28', true);
      if (!roll) throw new Error('Bonus roll unavailable');
      return roll.p;
    }
  });
  assert.equal(rerolled.ok, true);
  p = rerolled.p;
  assert.equal(p.rerolled.act1, true);
  assert.equal(p.adCount, P.DAILY_AD_CAP);
});

test('a failed Skip reward callback does not spend the pass', () => {
  const p = P.welcomeGift(P.blank()).p;
  assert.throws(() => P.useSkipPass(p, {
    id: 'full:undo',
    grant() { throw new Error('Undo stock is full'); }
  }), /Undo stock is full/);
  const storage = memStorage();
  P.save(storage, p);
  assert.equal(P.load(storage).skipPasses, 5);
});

test('saved Skip Passes are capped at 9 and invalid values are cleaned safely', () => {
  assert.equal(P.clean({ skipPasses: 99 }).skipPasses, 9);
  assert.equal(P.clean({ skipPasses: -2 }).skipPasses, 0);
  assert.equal(P.clean({ skipPasses: 2.5 }).skipPasses, 0);
  assert.equal(P.MAX_SKIP_PASSES, 9);
});

test('streak bonus adds 10% per consecutive clear and caps at 50%', () => {
  assert.equal(P.streakBonus(0), 0);
  assert.equal(P.streakBonus(1), 10);
  assert.equal(P.streakBonus(3), 30);
  assert.equal(P.streakBonus(5), 50);
  assert.equal(P.streakBonus(6), 50);
  assert.equal(P.streakBonus(100), 50);
  assert.equal(P.streakBonus(-2), 0);
});

test('the three starter quests pay their listed rewards once and save their flags', () => {
  let p = P.blank();
  const boot = P.completeStarterQuest(p, 'bootUp');
  assert.equal(boot.ok, true);
  p = boot.p;
  assert.equal(p.bytes, 50);
  assert.equal(p.earned, 50);
  assert.equal(p.skipPasses, 1);
  assert.equal(p.quests.bootUp, true);

  const tinkerer = P.completeStarterQuest(p, 'tinkerer');
  assert.equal(tinkerer.ok, true);
  p = tinkerer.p;
  assert.equal(p.bytes, 80);
  assert.equal(p.skipPasses, 1);

  const fresh = P.completeStarterQuest(p, 'freshLook');
  assert.equal(fresh.ok, true);
  p = fresh.p;
  assert.equal(p.bytes, 120);
  assert.deepEqual(p.quests, { bootUp: true, tinkerer: true, freshLook: true });

  const duplicate = P.completeStarterQuest(p, 'bootUp');
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.p.bytes, 120);
  assert.equal(duplicate.p.skipPasses, 1);
  assert.equal(P.completeStarterQuest(p, 'unknown').ok, false);

  const storage = memStorage();
  P.save(storage, p);
  const loaded = P.load(storage);
  assert.deepEqual(loaded.quests, p.quests);
  assert.equal(P.completeStarterQuest(loaded, 'freshLook').ok, false);
});

test('starter quest Skip Pass rewards respect the cap of 9', () => {
  const p = Object.assign(P.blank(), { skipPasses: 9 });
  const result = P.completeStarterQuest(p, 'bootUp');
  assert.equal(result.ok, true);
  assert.equal(result.p.skipPasses, 9);
  assert.equal(result.p.bytes, 50);
  assert.equal(result.p.quests.bootUp, true);
});
