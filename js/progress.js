/* Progress: Bytes earned by playing, Sip's three powers (level 1-5) and the Three Dice of Fortune.
   Plain functions with no screen code, so the tests can check every rule. Nothing here is ever sold for money. */
(function (root) {
  'use strict';
  const KEY = 'afterSchool99.progress.v1';
  const MAX_LEVEL = 5;
  const CONTINUE_COST = 40;
  const DAILY_AD_CAP = 5;
  // Bytes to reach level 2, 3, 4 and 5 (level 1 is free). Tuned so the first upgrade comes after 1-2 missions.
  const PRICES = [60, 150, 350, 700];
  const POWERS = [
    { id: 'undo', name: 'Undo', what: function (lv) { return lv + ' Undo per mission (B)'; } },
    { id: 'shield', name: 'Antivirus', what: function (lv) { return lv <= 1 ? 'Locked: level 2 blocks 1 hit per mission' : (lv - 1) + ' hit(s) blocked per mission'; } },
    { id: 'boost', name: 'Byte Boost', what: function (lv) { return '+' + (lv - 1) * 25 + '% Bytes per mission'; } }
  ];
  function blank() { return { bytes: 0, earned: 0, levels: { undo: 1, shield: 1, boost: 1 }, rolled: {}, rerolled: {}, rolls: 0, adDay: '', adCount: 0 }; }
  function clean(v) {
    const b = blank();
    if (!v || typeof v !== 'object') return b;
    if (Number.isSafeInteger(v.bytes) && v.bytes >= 0) b.bytes = v.bytes;
    if (Number.isSafeInteger(v.earned) && v.earned >= 0) b.earned = v.earned;
    if (Number.isSafeInteger(v.rolls) && v.rolls >= 0) b.rolls = v.rolls;
    POWERS.forEach(function (p) {
      const lv = v.levels && v.levels[p.id];
      if (Number.isSafeInteger(lv)) b.levels[p.id] = Math.max(1, Math.min(MAX_LEVEL, lv));
    });
    if (v.rolled && typeof v.rolled === 'object') for (const k in v.rolled) if (v.rolled[k] === true) b.rolled[k] = true;
    if (v.rerolled && typeof v.rerolled === 'object') for (const r in v.rerolled) if (v.rerolled[r] === true) b.rerolled[r] = true;
    if (typeof v.adDay === 'string') b.adDay = v.adDay;
    if (Number.isSafeInteger(v.adCount) && v.adCount >= 0) b.adCount = Math.min(DAILY_AD_CAP, v.adCount);
    return b;
  }
  function load(storage) { try { return clean(JSON.parse(storage.getItem(KEY) || 'null')); } catch (_) { return blank(); } }
  function save(storage, p) { try { storage.setItem(KEY, JSON.stringify(clean(p))); } catch (_) { /* private mode: play on */ } }

  // What the powers do at a level.
  function undoCharges(p) { return p.levels.undo; }
  function shieldCharges(p) { return p.levels.shield - 1; }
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
    else if (total <= 15) pz = { kind: 'level', levels: 1, label: '+1 level to a power' };
    else if (total <= 17) pz = { kind: 'level', levels: 2, label: '+2 levels to a power' };
    else pz = { kind: 'all', levels: 1, bytes: 300, label: 'Every power +1 level and +300 Bytes' };
    if (floor === 'all' && (pz.kind === 'none' || pz.kind === 'bytes' || pz.kind === 'level')) {
      pz = { kind: 'all', levels: 1, bytes: pz.bytes || 0, label: 'Every power +1 level' + (pz.bytes ? ' and +' + pz.bytes + ' Bytes' : '') };
    }
    if (triple && pz.kind !== 'none') {
      pz = Object.assign({}, pz, { levels: (pz.levels || 0) * 2, bytes: (pz.bytes || 0) * 2, label: 'TRIPLE! ' + pz.label + ', doubled' });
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
  function claimDoubleBytes(p, baseBytes, claimedFlag, day) {
    if (claimedFlag) return { ok: false, reason: '2x Bytes already claimed for this clear', p: clean(p) };
    const slot = useAdSlot(p, day);
    if (!slot.ok) return slot;
    const bonus = Math.max(0, baseBytes | 0);
    const next = addBytes(slot.p, bonus);
    return { ok: true, bonus: bonus, p: next };
  }
  // Compare two dice prizes so a Bonus Roll never downgrades the first roll.
  function prizeRank(pz) {
    if (!pz || pz.kind === 'none') return 0;
    if (pz.kind === 'bytes') return pz.bytes || 0;
    if (pz.kind === 'level') return (pz.levels || 1) * 400 + (pz.bytes || 0);
    if (pz.kind === 'all') return (pz.levels || 1) * 1500 + (pz.bytes || 0);
    return 0;
  }
  // One optional Bonus Roll per Act trigger: rolls deterministic ad seed and applies any improvement over firstResult.
  function rerollDiceFor(beforeRollBank, currentBank, trigger, floor, firstPrize, day) {
    const cur = clean(currentBank);
    if (!cur.rolled[trigger] || cur.rerolled[trigger]) return null;
    const slot = useAdSlot(cur, day);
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
    blank: blank, clean: clean, load: load, save: save,
    undoCharges: undoCharges, shieldCharges: shieldCharges, price: price, upgrade: upgrade, missionBytes: missionBytes, addBytes: addBytes,
    nextGoal: nextGoal, roll: roll, seedFor: seedFor, prize: prize, applyPrize: applyPrize, rollFor: rollFor, odds: odds, lowestPower: lowestPower,
    todayKey: todayKey, adsLeft: adsLeft, useAdSlot: useAdSlot, canContinue: canContinue, applyContinue: applyContinue,
    spendContinueBytes: spendContinueBytes, claimDoubleBytes: claimDoubleBytes, prizeRank: prizeRank, rerollDiceFor: rerollDiceFor, capContinueStars: capContinueStars };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Progress = api;
})(typeof window !== 'undefined' ? window : globalThis);
