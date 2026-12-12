/* Sip's skins: a Body colour/pattern and a Trail, drawn in code. Plain functions with no screen code, so tests can check every rule.
   Four ways to get one: Bytes (common, rare), a player level (epic), an achievement (legend). Nothing is ever sold for money. */
(function (root) {
  'use strict';
  const KEY = 'afterSchool99.skins.v1';
  // Player level from the Bytes you have ever earned (spending never lowers it): level n needs 25*n*(n-1) Bytes. Level 30 = 21,750.
  const MAX_LEVEL = 30;
  const BODIES = [
    { id: 'default', name: 'Classic Green', tier: 'common', cost: 0, how: 'Free' },
    { id: 'mint', name: 'Mint', tier: 'common', cost: 200, how: '200 Bytes', color: '#7ff0c8' },
    { id: 'grape', name: 'Grape', tier: 'common', cost: 250, how: '250 Bytes', color: '#b58cf0' },
    { id: 'ribbon', name: 'Ribbon Cable', tier: 'rare', cost: 900, how: '900 Bytes', color: '#aab2bd' },
    { id: 'highlighter', name: 'Highlighter', tier: 'rare', cost: 1200, how: '1,200 Bytes', color: '#f4ff5a' },
    { id: 'floppy', name: 'Floppy Blue', tier: 'epic', level: 10, how: 'Player level 10', color: '#4f86e8' },
    { id: 'crtglow', name: 'CRT Glow', tier: 'epic', level: 20, how: 'Player level 20', color: '#66f0ff' },
    { id: 'nightshift', name: 'Night Shift', tier: 'epic', level: 30, how: 'Player level 30', color: '#27306b' },
    { id: 'cleaninstall', name: 'Clean Install', tier: 'legend', ach: 'cleaninstall', how: 'Finish Story 1', color: '#ffffff' },
    { id: 'dressup', name: 'Dress Up', tier: 'legend', ach: 'dressup', how: 'Own 5 skins', color: '#ff9ad5' }
  ];
  const TRAILS = [
    { id: 'none', name: 'No Trail', tier: 'common', cost: 0, how: 'Free' },
    { id: 'dots', name: 'Dotted Trail', tier: 'common', cost: 150, how: '150 Bytes', color: '#e8f5d8' },
    { id: 'spark', name: 'Spark Trail', tier: 'common', cost: 350, how: '350 Bytes', color: '#ffd477' },
    { id: 'rain', name: 'Pixel Rain', tier: 'rare', cost: 800, how: '800 Bytes', color: '#7fd8ff' }
  ];
  const ALL = BODIES.concat(TRAILS);
  function find(id) { return ALL.find(function (s) { return s.id === id; }) || null; }
  function slot(id) { return BODIES.some(function (s) { return s.id === id; }) ? 'body' : 'trail'; }

  function blank() { return { owned: ['default', 'none'], body: 'default', trail: 'none', seen: [] }; }
  function clean(v) {
    const b = blank();
    if (!v || typeof v !== 'object') return b;
    if (Array.isArray(v.owned)) v.owned.forEach(function (id) { if (find(id) && b.owned.indexOf(id) < 0) b.owned.push(id); });
    if (typeof v.body === 'string' && b.owned.indexOf(v.body) >= 0 && slot(v.body) === 'body') b.body = v.body;
    if (typeof v.trail === 'string' && b.owned.indexOf(v.trail) >= 0 && slot(v.trail) === 'trail') b.trail = v.trail;
    return b;
  }
  function load(storage) { try { return clean(JSON.parse(storage.getItem(KEY) || 'null')); } catch (_) { return blank(); } }
  function save(storage, s) { try { storage.setItem(KEY, JSON.stringify(clean(s))); } catch (_) { /* private mode: play on */ } }

  function xpFor(level) { return 25 * level * (level - 1); }
  function playerLevel(earned) { let lv = 1; while (lv < MAX_LEVEL && earned >= xpFor(lv + 1)) lv++; return lv; }
  // Progress to the next player level, 0..1 (1 at the top level).
  function levelProgress(earned) {
    const lv = playerLevel(earned);
    if (lv >= MAX_LEVEL) return 1;
    return (earned - xpFor(lv)) / (xpFor(lv + 1) - xpFor(lv));
  }
  // ctx: { earned: lifetime Bytes, finished1: Story 1 finished }
  function achievements(s, ctx) {
    return { cleaninstall: !!ctx.finished1, dressup: s.owned.length - 2 >= 5 };
  }
  // Is an epic or legend skin earned yet? Common and rare skins are bought, so they are never "earned".
  function earned(skin, s, ctx) {
    if (skin.tier === 'epic') return playerLevel(ctx.earned) >= skin.level;
    if (skin.tier === 'legend') return !!achievements(s, ctx)[skin.ach];
    return false;
  }
  // Adds every epic/legend skin whose rule is met. Returns the new state and the names that just unlocked.
  function sync(s, ctx) {
    const n = clean(s), fresh = [];
    for (let pass = 0; pass < 2; pass++) { // a legend (Dress Up) can depend on epics unlocked in the first pass
      ALL.forEach(function (sk) { if (n.owned.indexOf(sk.id) < 0 && earned(sk, n, ctx)) { n.owned.push(sk.id); fresh.push(sk.name); } });
    }
    return { s: n, fresh: fresh };
  }
  // Buy a common or rare skin with Bytes. bytes in, bytes out: never below 0, never twice.
  function buy(s, bytes, id) {
    const sk = find(id), n = clean(s);
    if (!sk) return { ok: false, reason: 'Unknown skin', s: n, bytes: bytes };
    if (n.owned.indexOf(id) >= 0) return { ok: false, reason: 'Already yours', s: n, bytes: bytes };
    if (sk.tier === 'epic' || sk.tier === 'legend') return { ok: false, reason: 'Earn it: ' + sk.how, s: n, bytes: bytes };
    if (bytes < sk.cost) return { ok: false, reason: 'Need ' + (sk.cost - bytes) + ' more Bytes', s: n, bytes: bytes };
    n.owned.push(id);
    return { ok: true, s: n, bytes: bytes - sk.cost };
  }
  function equip(s, id) {
    const n = clean(s);
    if (n.owned.indexOf(id) < 0) return { ok: false, reason: 'Not unlocked yet', s: n };
    n[slot(id)] = id;
    return { ok: true, s: n };
  }
  // Fill colour for body segment i (0 = head), t = time in ms. Classic Green keeps the original look.
  function bodyFill(id, i, t) {
    const head = i === 0;
    switch (id) {
      case 'mint': return head ? '#d9fff0' : (i % 2 ? '#7ff0c8' : '#5cd8ae');
      case 'grape': return head ? '#e6d4ff' : (i % 2 ? '#b58cf0' : '#9468d8');
      case 'ribbon': return head ? '#e3e7ec' : (i % 2 ? '#aab2bd' : '#6f7884');
      case 'highlighter': return head ? '#fbffb0' : (i % 2 ? '#f4ff5a' : '#d6e83a');
      case 'floppy': return head ? '#a8c4ff' : (i % 3 === 2 ? '#c9d6f2' : '#4f86e8');
      case 'crtglow': return 'hsl(' + (170 + Math.sin(t / 500 + i / 2) * 25) + ',90%,' + (head ? 80 : 62) + '%)';
      case 'nightshift': return head ? '#5560b8' : (i % 4 === 0 ? '#e8e0a0' : '#27306b');
      case 'cleaninstall': return head ? '#ffffff' : (i % 2 ? '#f0f0f0' : '#dcdcdc');
      case 'dressup': return 'hsl(' + ((t / 20 + i * 18) % 360) + ',85%,72%)';
      default: return null; // the game's own green
    }
  }
  function headGlow(id) { return { crtglow: '#66f0ff', cleaninstall: '#ffffff', dressup: '#ff9ad5', floppy: '#4f86e8' }[id] || null; }
  // The trail marks to draw for one body segment: [dx, dy, size] in cell fractions, or null.
  function trailMark(id, i, t) {
    if (id === 'dots') return i % 2 ? [0, 0, 0.1] : null;
    if (id === 'spark') return i % 3 === 0 ? [0.25 * Math.sin(t / 300 + i), -0.3 + 0.1 * Math.cos(t / 200 + i), 0.12] : null;
    if (id === 'rain') { const f = ((t / 600) + i * 0.37) % 1; return [0.15 * ((i % 3) - 1), f * 0.7 - 0.1, 0.09]; }
    return null;
  }

  const api = { KEY: KEY, MAX_LEVEL: MAX_LEVEL, BODIES: BODIES, TRAILS: TRAILS, ALL: ALL, find: find, slot: slot, blank: blank, clean: clean,
    load: load, save: save, xpFor: xpFor, playerLevel: playerLevel, levelProgress: levelProgress, achievements: achievements, earned: earned,
    sync: sync, buy: buy, equip: equip, bodyFill: bodyFill, headGlow: headGlow, trailMark: trailMark };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Skins = api;
})(typeof window !== 'undefined' ? window : globalThis);
