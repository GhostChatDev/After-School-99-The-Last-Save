/* Progress: Bytes earned by playing, Sip's three powers (level 1-5) and the Three Dice of Fortune.
   Plain functions with no screen code, so the tests can check every rule. Nothing here is ever sold for money. */
(function (root) {
  'use strict';
  const KEY = 'afterSchool99.progress.v1';
  const MAX_LEVEL = 5;
  const CONTINUE_COST = 40;
  const DAILY_AD_CAP = 5;
  // The Undo shop: 30 Bytes (or one rewarded ad) buys 3 extra Undo charges, kept in the bank (max 99).
  const UNDO_PACK = 3;
  const UNDO_PACK_COST = 30;
  const MAX_UNDO_STOCK = 99;
  // Retention step 1: one welcome gift per save, and Skip Passes capped at 9.
  const WELCOME_BYTES = 100;
  const WELCOME_SKIP_PASSES = 5;
  const WELCOME_UNDO = UNDO_PACK;
  const MAX_SKIP_PASSES = 9;
  const STARTER_QUESTS = [
    { id: 'bootUp', name: 'Boot Up', bytes: 50, skipPasses: 1 },
    { id: 'tinkerer', name: 'Tinkerer', bytes: 30, skipPasses: 0 },
    { id: 'freshLook', name: 'Fresh Look', bytes: 40, skipPasses: 0 }
  ];
  // The five skills. Equip up to 3 before a mission; each active skill works 3 times per mission
  // (Undo instead spends its charges: level charges + bought stock, so grinding buys more).
  const SKILL_USES = 3;
  const MAX_EQUIPPED = 3;
  const SKILLS = [
    { id: 'undo', name: 'Rewind', kind: 'active', what: 'B: rewind Pip up to 3 moves in a burst. B again stops it. Enemies keep their moves.' },
    { id: 'shield', name: 'Antivirus', kind: 'passive', what: 'Blocks fatal hits automatically (level 2+).' },
    { id: 'boost', name: 'Byte Boost', kind: 'passive', what: '+25% Bytes per level above 1.' },
    { id: 'freeze', name: 'Deep Freeze', kind: 'active', what: 'Freeze every enemy for your next 3 steps.' },
    { id: 'phase', name: 'Phase Shift', kind: 'active', what: 'Pass through the next wall you touch.' }
  ];
  const DEFAULT_LOADOUT = ['undo', 'shield', 'boost'];
  // Bytes to reach level 2, 3, 4 and 5 (level 1 is free). Tuned so the first upgrade comes after 1-2 missions.
  const PRICES = [60, 150, 350, 700];
  const POWERS = [
    { id: 'undo', name: 'Rewind', what: function (lv) { return lv + ' free Rewind charge' + (lv > 1 ? 's' : '') + ' per mission + your bought stock'; } },
    { id: 'shield', name: 'Antivirus', what: function (lv) { return lv <= 1 ? 'Locked: level 2 blocks 1 hit per mission' : (lv - 1) + ' hit(s) blocked per mission'; } },
    { id: 'boost', name: 'Byte Boost', what: function (lv) { return '+' + (lv - 1) * 25 + '% Bytes per mission'; } },
    { id: 'freeze', name: 'Deep Freeze', what: function (lv) { return 'Freeze all enemies for ' + (2 + lv) + ' steps (3 uses per mission)'; } },
    { id: 'phase', name: 'Phase Shift', what: function (lv) { return 'Pass through ' + (lv >= 3 ? '2 walls' : '1 wall') + ' per use (3 uses per mission)'; } }
  ];
  function blank() { return { bytes: 0, earned: 0, levels: { undo: 1, shield: 1, boost: 1, freeze: 1, phase: 1 }, rolled: {}, rerolled: {}, rolls: 0, adDay: '', adCount: 0, undoStock: 0, loadout: DEFAULT_LOADOUT.slice(), hard: false, skipPasses: 0, gifted: false, skipClaims: {}, quests: { bootUp: false, tinkerer: false, freshLook: false } }; }
  function clean(v) {
    const b = blank();
    if (!v || typeof v !== 'object') return b;
    if (Number.isSafeInteger(v.bytes) && v.bytes >= 0) b.bytes = v.bytes;
    if (Number.isSafeInteger(v.earned) && v.earned >= 0) b.earned = v.earned;
    if (Number.isSafeInteger(v.rolls) && v.rolls >= 0) b.rolls = v.rolls;
    if (Number.isSafeInteger(v.skipPasses) && v.skipPasses >= 0) b.skipPasses = Math.min(MAX_SKIP_PASSES, v.skipPasses);
    b.gifted = v.gifted === true;
    if (v.skipClaims && typeof v.skipClaims === 'object') for (const k in v.skipClaims) if (v.skipClaims[k] === true) b.skipClaims[k] = true;
    STARTER_QUESTS.forEach(function (q) { b.quests[q.id] = !!(v.quests && v.quests[q.id] === true); });
    POWERS.forEach(function (p) {
      const lv = v.levels && v.levels[p.id];
      if (Number.isSafeInteger(lv)) b.levels[p.id] = Math.max(1, Math.min(MAX_LEVEL, lv));
    });
    if (v.rolled && typeof v.rolled === 'object') for (const k in v.rolled) if (v.rolled[k] === true) b.rolled[k] = true;
    if (v.rerolled && typeof v.rerolled === 'object') for (const r in v.rerolled) if (v.rerolled[r] === true) b.rerolled[r] = true;
    if (typeof v.adDay === 'string') b.adDay = v.adDay;
    if (Number.isSafeInteger(v.adCount) && v.adCount >= 0) b.adCount = Math.min(DAILY_AD_CAP, v.adCount);
    if (Number.isSafeInteger(v.undoStock) && v.undoStock >= 0) b.undoStock = Math.min(MAX_UNDO_STOCK, v.undoStock);
    if (Array.isArray(v.loadout)) {
      const seen = [];
      let hadValid = false;
      v.loadout.forEach(function (id) {
        if (SKILLS.some(function (s) { return s.id === id; })) {
          hadValid = true;
          if (seen.indexOf(id) < 0 && seen.length < MAX_EQUIPPED) seen.push(id);
        }
      });
      if (v.loadout.length === 0 || hadValid) b.loadout = seen;
    }
    b.hard = v.hard === true;
    return b;
  }
  function load(storage) { try { return clean(JSON.parse(storage.getItem(KEY) || 'null')); } catch (_) { return blank(); } }
  function save(storage, p) { try { storage.setItem(KEY, JSON.stringify(clean(p))); } catch (_) { /* private mode: play on */ } }

  /* ---------- Retention step 1: welcome gift, Skip Passes, streaks and starter quests ---------- */
  // Claim once per save. Calling it again, including after a reload, changes nothing.
  function welcomeGift(p) {
    const c = clean(p);
    if (c.gifted) return { ok: false, reason: 'Welcome gift already claimed', p: c };
    c.bytes += WELCOME_BYTES;
    c.earned += WELCOME_BYTES;
    c.skipPasses = Math.min(MAX_SKIP_PASSES, c.skipPasses + WELCOME_SKIP_PASSES);
    c.undoStock = Math.min(MAX_UNDO_STOCK, c.undoStock + WELCOME_UNDO);
    c.gifted = true;
    return { ok: true, p: c, bytes: WELCOME_BYTES, skipPasses: WELCOME_SKIP_PASSES, undo: WELCOME_UNDO };
  }
  // Spend one pass for reward = { id, grant }. The claim ID is saved before the reward
  // callback runs, so the same reward cannot be granted twice, even after a reload.
  function useSkipPass(p, reward) {
    const c = clean(p);
    const rewardId = reward && typeof reward.id === 'string' ? reward.id : '';
    if (!rewardId || typeof reward.grant !== 'function') return { ok: false, reason: 'A reward ID and grant are required', p: c };
    if (c.skipClaims[rewardId]) return { ok: false, reason: 'Skip reward already claimed', p: c };
    if (c.skipPasses < 1) return { ok: false, reason: 'No Skip Passes left', p: c };
    c.skipPasses -= 1;
    c.skipClaims[rewardId] = true;
    const granted = reward.grant(c);
    if (!granted || typeof granted !== 'object') return { ok: false, reason: 'Reward grant must return progress', p: clean(p) };
    // A partial callback result changes only the fields it returns; one-time flags stay claimed.
    const rewarded = clean(Object.assign({}, c, granted));
    rewarded.gifted = c.gifted || rewarded.gifted;
    STARTER_QUESTS.forEach(function (q) { rewarded.quests[q.id] = c.quests[q.id] || rewarded.quests[q.id]; });
    // A callback must not be able to restore the spent pass or clear this claim.
    rewarded.skipPasses = c.skipPasses;
    rewarded.skipClaims = Object.assign({}, rewarded.skipClaims, c.skipClaims);
    return { ok: true, p: rewarded, rewardId: rewardId };
  }
  // Consecutive clears add 10% each: streak 0 = +0%, streak 1 = +10%, cap = +50%.
  function streakBonus(n) {
    const streak = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
    return Math.min(50, streak * 10);
  }
  // Complete one starter quest once. Its Bytes and Skip Pass are granted with the flag.
  function completeStarterQuest(p, id) {
    const c = clean(p);
    const quest = STARTER_QUESTS.find(function (q) { return q.id === id; });
    if (!quest) return { ok: false, reason: 'Unknown starter quest', p: c };
    if (c.quests[id]) return { ok: false, reason: quest.name + ' already complete', p: c };
    c.bytes += quest.bytes;
    c.earned += quest.bytes;
    c.skipPasses = Math.min(MAX_SKIP_PASSES, c.skipPasses + quest.skipPasses);
    c.quests[id] = true;
    return { ok: true, p: c, quest: quest };
  }

  // What the powers do at a level.
  function undoCharges(p) { return p.levels.undo + (p.undoStock || 0); }
  function shieldCharges(p) { return p.levels.shield - 1; }
  // Is a skill in the equipped loadout? (Only equipped skills work in a mission.)
  function has(p, id) { return clean(p).loadout.indexOf(id) >= 0; }
  function skill(id) { return SKILLS.find(function (s) { return s.id === id; }) || null; }
  // Toggle a skill in the loadout, at most 3 equipped. Removing is always allowed.
  function toggleSkill(p, id) {
    const c = clean(p);
    if (!skill(id)) return { ok: false, reason: 'Unknown skill', p: c };
    const i = c.loadout.indexOf(id);
    if (i >= 0) { c.loadout.splice(i, 1); return { ok: true, p: c, on: false }; }
    if (c.loadout.length >= MAX_EQUIPPED) return { ok: false, reason: 'Only ' + MAX_EQUIPPED + ' skills fit: remove one first', p: c };
    c.loadout.push(id);
    return { ok: true, p: c, on: true };
  }
  // Pure REWIND burst state machine: rew = { active, left }.
  // rewindStart toggles a burst (B while running stops it); returns whether to run a step now and spend 1 charge.
  function rewindStart(rew, canStep, totalSteps) {
    if (rew && rew.active) return { run: false, charge: false, done: false, rew: { active: false, left: 0 } };
    if (!canStep) return { run: false, charge: false, done: false, rew: { active: false, left: 0 } };
    const n = Math.max(1, Math.min(3, totalSteps || 3));
    return { run: true, charge: true, done: false, rew: { active: true, left: n - 1 } };
  }
  // One timed REWIND tick (~90 ms apart). canStep=false stops cleanly without spending anything extra.
  function rewindTick(rew, canStep) {
    if (!rew || !rew.active) return { run: false, charge: false, done: true, rew: { active: false, left: 0 } };
    if ((rew.left || 0) <= 0) return { run: false, charge: false, done: true, rew: { active: false, left: 0 } };
    if (!canStep) return { run: false, charge: false, done: true, rew: { active: false, left: 0 } };
    const left = Math.max(0, (rew.left || 0) - 1);
    return { run: true, charge: false, done: left === 0, rew: { active: left > 0, left: left } };
  }

  // Buy a pack of Rewind charges with Bytes; they wait in the bank for the next mission.
  function buyUndoPack(p) {
    const c = clean(p);
    if (c.bytes < UNDO_PACK_COST) return { ok: false, reason: 'Need ' + (UNDO_PACK_COST - c.bytes) + ' more Bytes', p: c };
    if (c.undoStock + UNDO_PACK > MAX_UNDO_STOCK) return { ok: false, reason: 'Rewind stock is full (' + MAX_UNDO_STOCK + ')', p: c };
    c.bytes -= UNDO_PACK_COST; c.undoStock += UNDO_PACK;
    return { ok: true, p: c };
  }
  // Same pack after a rewarded ad (one daily ad slot).
  function buyUndoPackAd(p, day, skipAd) {
    const c = clean(p);
    if (c.undoStock + UNDO_PACK > MAX_UNDO_STOCK) return { ok: false, reason: 'Rewind stock is full (' + MAX_UNDO_STOCK + ')', p: c };
    const slot = skipAd ? { ok: true, p: c, left: adsLeft(c, day) } : useAdSlot(c, day);
    if (!slot.ok) return slot;
    const n = slot.p; n.undoStock += UNDO_PACK;
    return { ok: true, p: n, left: slot.left };
  }
  // The stock can't take another full pack: the shop's ad button must be disabled too (an ad must never pay nothing).
  function undoStockFull(p) { return clean(p).undoStock + UNDO_PACK > MAX_UNDO_STOCK; }
  function price(p, id) { const lv = p.levels[id]; return lv >= MAX_LEVEL ? null : PRICES[lv - 1]; }
  function upgrade(p, id) {
    const cost = price(p, id);
    if (!(id in p.levels)) return { ok: false, reason: 'Unknown power', p: p };
    if (cost === null) return { ok: false, reason: 'Already level 5', p: p };
    if (p.bytes < cost) return { ok: false, reason: 'Need ' + (cost - p.bytes) + ' more Bytes', p: p };
    const n = clean(p); n.bytes -= cost; n.levels[id] += 1;
    return { ok: true, p: n };
  }
  // Bytes for a cleared mission: a base, 2 per spark, a bonus for a near-perfect route and for a first clear, then Byte Boost.
  function missionBytes(p, sparks, perfect, first) {
    const base = 10 + 2 * sparks + (perfect ? 10 : 0) + (first ? 20 : 0);
    return Math.round(base * (1 + (p.levels.boost - 1) * 0.25));
  }
  function addBytes(p, n) { const c = clean(p); const k = Math.max(0, n | 0); c.bytes += k; c.earned += k; return c; }
  // The cheapest upgrade you can't afford yet: shown after each mission so there is always a next goal.
  function nextGoal(p) {
    let best = null;
    POWERS.forEach(function (pw) {
      const c = price(p, pw.id);
      if (c !== null && (!best || c < best.cost)) best = { id: pw.id, name: pw.name, level: p.levels[pw.id] + 1, cost: c };
    });
    return best;
  }

  /* ---------- the Three Dice of Fortune ---------- */
  // A small seeded random generator, so a roll is fixed by its seed and a reload can't change it.
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seedFor(trigger, rollsSoFar) {
    let h = 2166136261;
    const s = trigger + '#' + rollsSoFar;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function roll(seed) { const r = rng(seed); return [1 + Math.floor(r() * 6), 1 + Math.floor(r() * 6), 1 + Math.floor(r() * 6)]; }
  // SAFE table: the worst result is "nothing", no progress is ever lost.
  // floor: 'all' means the roll can't give less than +1 level to every power (the first Act I clear).
  function prize(dice, floor) {
    const total = dice[0] + dice[1] + dice[2];
    const triple = dice[0] === dice[1] && dice[1] === dice[2];
    let pz;
    if (total <= 5) pz = { kind: 'none', label: 'Nothing this time' };
    else if (total <= 8) pz = { kind: 'bytes', bytes: 50, label: '+50 Bytes' };
    else if (total <= 12) pz = { kind: 'bytes', bytes: 150, label: '+150 Bytes' };
    else if (total <= 15) pz = { kind: 'level', levels: 1, undo: UNDO_PACK, label: '+1 level to a power and +' + UNDO_PACK + ' Rewind' };
    else if (total <= 17) pz = { kind: 'level', levels: 2, undo: UNDO_PACK, label: '+2 levels to a power and +' + UNDO_PACK + ' Rewind' };
    else pz = { kind: 'all', levels: 1, bytes: 300, undo: UNDO_PACK * 2, label: 'Every power +1 level, +300 Bytes and +' + (UNDO_PACK * 2) + ' Rewind' };
    if (floor === 'all' && (pz.kind === 'none' || pz.kind === 'bytes' || pz.kind === 'level')) {
      pz = { kind: 'all', levels: 1, bytes: pz.bytes || 0, undo: UNDO_PACK, label: 'Every power +1 level, +' + UNDO_PACK + ' Rewind' + (pz.bytes ? ' and +' + pz.bytes + ' Bytes' : '') };
    }
    if (triple && pz.kind !== 'none') {
      pz = Object.assign({}, pz, { levels: (pz.levels || 0) * 2, bytes: (pz.bytes || 0) * 2, undo: (pz.undo || 0) * 2, label: 'TRIPLE! ' + pz.label + ', doubled' });
    } else if (triple) pz = { kind: 'bytes', bytes: 100, label: 'TRIPLE! +100 Bytes' };
    return Object.assign({ total: total, triple: triple }, pz);
  }
  // The power a "+N levels to a power" prize goes to: the lowest one (ties: the order in POWERS).
  function lowestPower(p) {
    let best = null;
    POWERS.forEach(function (pw) { if (p.levels[pw.id] < MAX_LEVEL && (!best || p.levels[pw.id] < p.levels[best])) best = pw.id; });
    return best;
  }
  function applyPrize(p, pz) {
    const n = clean(p);
    if (pz.bytes) { n.bytes += pz.bytes; n.earned += pz.bytes; }
    if (pz.undo) n.undoStock = Math.min(MAX_UNDO_STOCK, n.undoStock + pz.undo);
    if (pz.kind === 'level') {
      for (let i = 0; i < pz.levels; i++) {
        const id = lowestPower(n);
        if (id) n.levels[id] += 1; else { n.bytes += 200; n.earned += 200; } // everything maxed: Bytes instead
      }
    }
    if (pz.kind === 'all') POWERS.forEach(function (pw) { n.levels[pw.id] = Math.min(MAX_LEVEL, n.levels[pw.id] + pz.levels); });
    return n;
  }
  // One roll per trigger, ever: returns null if this trigger was already rolled.
  function rollFor(p, trigger, floor) {
    if (p.rolled[trigger]) return null;
    const dice = roll(seedFor(trigger, p.rolls));
    const pz = prize(dice, floor);
    const n = applyPrize(p, pz);
    n.rolled[trigger] = true; n.rolls += 1;
    return { dice: dice, prize: pz, p: n };
  }
  // Odds of each line of the table with 3 fair dice (shown on screen before rolling).
  function odds() {
    const c = { none: 0, b50: 0, b150: 0, l1: 0, l2: 0, all: 0 };
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let d = 1; d <= 6; d++) {
      const t = a + b + d;
      c[t <= 5 ? 'none' : t <= 8 ? 'b50' : t <= 12 ? 'b150' : t <= 15 ? 'l1' : t <= 17 ? 'l2' : 'all']++;
    }
    for (const k in c) c[k] = Math.round(c[k] / 216 * 1000) / 10;
    return c;
  }

  /* ---------- Continue, 2x Bytes Claim, Bonus Dice Roll & Daily Ad Cap ---------- */
  function todayKey(day) {
    if (typeof day === 'string' && day.length > 0) return day;
    const d = new Date();
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  }
  function adsLeft(p, day) {
    const c = clean(p), tk = todayKey(day);
    return c.adDay === tk ? Math.max(0, DAILY_AD_CAP - c.adCount) : DAILY_AD_CAP;
  }
  function useAdSlot(p, day) {
    const c = clean(p), tk = todayKey(day);
    if (c.adDay !== tk) { c.adDay = tk; c.adCount = 0; }
    if (c.adCount >= DAILY_AD_CAP) return { ok: false, reason: 'Daily ad limit reached (' + DAILY_AD_CAP + '/day)', p: c };
    c.adCount += 1;
    return { ok: true, p: c, left: DAILY_AD_CAP - c.adCount };
  }
  // Whether Sip can Continue on SIGNAL LOST: needs a previous step and must not have continued in this attempt yet.
  function canContinue(attempt, p, day) {
    if (!attempt || !attempt.prev || attempt.continued) return { ad: false, bytes: false };
    const c = clean(p);
    return { ad: adsLeft(c, day) > 0, bytes: c.bytes >= CONTINUE_COST };
  }
  // Rewinds the fatal move (counting the undone step so stars stay fair), grants +1 Antivirus shield (no extra Undo), and marks continued.
  function applyContinue(prev, now, shields) {
    if (!prev || !now || prev === now) return null;
    const spent = (now.spent || 0) + Math.max(1, (now.moves || 0) - (prev.moves || 0));
    const state = Object.assign({}, prev, { status: 'play', cause: '', events: ['continue'], spent: spent, continued: true });
    return { state: state, shields: Math.max(0, shields | 0) + 1 };
  }
  // Spend 40 Bytes to Continue instead of watching an ad.
  function spendContinueBytes(p, cost) {
    const c = clean(p), need = cost === undefined ? CONTINUE_COST : (cost | 0);
    if (c.bytes < need) return { ok: false, reason: 'Need ' + (need - c.bytes) + ' more Bytes', p: c };
    c.bytes -= need;
    return { ok: true, p: c };
  }
  // Claim 2x Bytes on MISSION CLEAR (once per mission clear attempt, uses 1 daily ad slot).
  function claimDoubleBytes(p, baseBytes, claimedFlag, day, skipAd) {
    if (claimedFlag) return { ok: false, reason: '2x Bytes already claimed for this clear', p: clean(p) };
    const slot = skipAd ? { ok: true, p: clean(p) } : useAdSlot(p, day);
    if (!slot.ok) return slot;
    const bonus = Math.max(0, baseBytes | 0);
    const next = addBytes(slot.p, bonus);
    return { ok: true, bonus: bonus, p: next };
  }
  // Compare two dice prizes so a Bonus Roll never downgrades the first roll.
  function prizeRank(pz) {
    if (!pz || pz.kind === 'none') return 0;
    const undoVal = (pz.undo || 0) * 10;
    if (pz.kind === 'bytes') return (pz.bytes || 0) + undoVal;
    if (pz.kind === 'level') return (pz.levels || 1) * 400 + (pz.bytes || 0) + undoVal;
    if (pz.kind === 'all') return (pz.levels || 1) * 1500 + (pz.bytes || 0) + undoVal;
    return 0;
  }
  // One optional Bonus Roll per Act trigger: rolls deterministic ad seed and applies any improvement over firstResult.
  function rerollDiceFor(beforeRollBank, currentBank, trigger, floor, firstPrize, day, skipAd) {
    const cur = clean(currentBank);
    if (!cur.rolled[trigger] || cur.rerolled[trigger]) return null;
    const slot = skipAd ? { ok: true, p: cur } : useAdSlot(cur, day);
    if (!slot.ok) return null;
    const dice = roll(seedFor(trigger + '#ad', cur.rolls));
    const pz = prize(dice, floor);
    const improved = prizeRank(pz) > prizeRank(firstPrize);
    let next;
    if (improved && beforeRollBank) {
      next = applyPrize(beforeRollBank, pz);
      next.rolled = Object.assign({}, slot.p.rolled);
      next.rerolled = Object.assign({}, slot.p.rerolled);
      next.adDay = slot.p.adDay;
      next.adCount = slot.p.adCount;
      next.rolls = slot.p.rolls + 1;
    } else {
      next = slot.p;
      next.rolls += 1;
    }
    next.rerolled[trigger] = true;
    return { dice: dice, prize: improved ? pz : firstPrize, rolledPrize: pz, improved: improved, p: next };
  }
  // Cap stars at 2 when a run used Continue, so 3-star PERFECT ROUTE medals are always earned cleanly.
  function capContinueStars(earnedStars, maxStars, continued) {
    if (!continued) return earnedStars;
    return Math.min(earnedStars, maxStars);
  }

  const api = { KEY: KEY, MAX_LEVEL: MAX_LEVEL, CONTINUE_COST: CONTINUE_COST, DAILY_AD_CAP: DAILY_AD_CAP, PRICES: PRICES, POWERS: POWERS,
    SKILLS: SKILLS, SKILL_USES: SKILL_USES, MAX_EQUIPPED: MAX_EQUIPPED, UNDO_PACK: UNDO_PACK, UNDO_PACK_COST: UNDO_PACK_COST, MAX_UNDO_STOCK: MAX_UNDO_STOCK, DEFAULT_LOADOUT: DEFAULT_LOADOUT,
    WELCOME_BYTES: WELCOME_BYTES, WELCOME_SKIP_PASSES: WELCOME_SKIP_PASSES, WELCOME_UNDO: WELCOME_UNDO, MAX_SKIP_PASSES: MAX_SKIP_PASSES, STARTER_QUESTS: STARTER_QUESTS,
    welcomeGift: welcomeGift, useSkipPass: useSkipPass, streakBonus: streakBonus, completeStarterQuest: completeStarterQuest,
    has: has, skill: skill, toggleSkill: toggleSkill, rewindStart: rewindStart, rewindTick: rewindTick, buyUndoPack: buyUndoPack, buyUndoPackAd: buyUndoPackAd, undoStockFull: undoStockFull,
    blank: blank, clean: clean, load: load, save: save,
    undoCharges: undoCharges, shieldCharges: shieldCharges, price: price, upgrade: upgrade, missionBytes: missionBytes, addBytes: addBytes,
    nextGoal: nextGoal, roll: roll, seedFor: seedFor, prize: prize, applyPrize: applyPrize, rollFor: rollFor, odds: odds, lowestPower: lowestPower,
    todayKey: todayKey, adsLeft: adsLeft, useAdSlot: useAdSlot, canContinue: canContinue, applyContinue: applyContinue,
    spendContinueBytes: spendContinueBytes, claimDoubleBytes: claimDoubleBytes, prizeRank: prizeRank, rerollDiceFor: rerollDiceFor, capContinueStars: capContinueStars };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Progress = api;
})(typeof window !== 'undefined' ? window : globalThis);
