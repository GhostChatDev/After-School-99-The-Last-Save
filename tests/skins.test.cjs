// Skins: unlock rules, buying, equipping, saving and wiring.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../js/skins.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ctx = (earned, finished1) => ({ earned, finished1: !!finished1 });

test('player level grows with Bytes earned and stops at 30', () => {
  assert.strictEqual(S.playerLevel(0), 1);
  assert.strictEqual(S.playerLevel(49), 1);
  assert.strictEqual(S.playerLevel(50), 2);
  assert.strictEqual(S.playerLevel(S.xpFor(10)), 10);
  assert.strictEqual(S.playerLevel(1e9), 30);
  assert.strictEqual(S.levelProgress(1e9), 1);
  const p = S.levelProgress(75);
  assert.ok(p > 0 && p < 1);
});

test('buying takes exactly the price, never twice, never below zero', () => {
  const s = S.blank();
  const poor = S.buy(s, 100, 'mint');
  assert.strictEqual(poor.ok, false); assert.strictEqual(poor.bytes, 100);
  assert.match(poor.reason, /Need 100 more/);
  const ok = S.buy(s, 300, 'mint');
  assert.ok(ok.ok); assert.strictEqual(ok.bytes, 100); assert.ok(ok.s.owned.includes('mint'));
  const again = S.buy(ok.s, ok.bytes, 'mint');
  assert.strictEqual(again.ok, false); assert.strictEqual(again.bytes, 100);
  assert.strictEqual(S.buy(s, 99999, 'nope').ok, false);
});

test('epic and legend skins can never be bought', () => {
  assert.strictEqual(S.buy(S.blank(), 99999, 'floppy').ok, false);
  assert.strictEqual(S.buy(S.blank(), 99999, 'cleaninstall').ok, false);
});

test('epic skins unlock at player levels 10, 20 and 30', () => {
  let r = S.sync(S.blank(), ctx(S.xpFor(10)));
  assert.ok(r.s.owned.includes('floppy') && !r.s.owned.includes('crtglow'));
  assert.deepStrictEqual(r.fresh, ['Floppy Blue']);
  r = S.sync(r.s, ctx(S.xpFor(10)));
  assert.deepStrictEqual(r.fresh, [], 'a skin is announced only once');
  r = S.sync(S.blank(), ctx(S.xpFor(30)));
  for (const id of ['floppy', 'crtglow', 'nightshift']) assert.ok(r.s.owned.includes(id), id);
});

test('Clean Install needs Story 1 finished; Dress Up needs 5 skins', () => {
  assert.ok(!S.sync(S.blank(), ctx(0, false)).s.owned.includes('cleaninstall'));
  assert.ok(S.sync(S.blank(), ctx(0, true)).s.owned.includes('cleaninstall'));
  let s = S.blank(), bytes = 99999;
  for (const id of ['mint', 'grape', 'dots', 'spark']) { const r = S.buy(s, bytes, id); s = r.s; bytes = r.bytes; }
  assert.ok(!S.sync(s, ctx(0)).s.owned.includes('dressup'), '4 skins is not enough');
  s = S.buy(s, bytes, 'ribbon').s;
  assert.ok(S.sync(s, ctx(0)).s.owned.includes('dressup'));
});

test('equip only works on owned skins and fills the right slot', () => {
  const s = S.blank();
  assert.strictEqual(S.equip(s, 'mint').ok, false);
  const b = S.buy(s, 500, 'mint').s, t = S.buy(b, 500, 'dots').s;
  const e = S.equip(S.equip(t, 'mint').s, 'dots').s;
  assert.strictEqual(e.body, 'mint'); assert.strictEqual(e.trail, 'dots');
});

test('save and load round trip; a damaged save falls back to safe defaults', () => {
  const mem = {}, st = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = v; } };
  const s = S.equip(S.buy(S.blank(), 500, 'grape').s, 'grape').s;
  S.save(st, s);
  assert.deepStrictEqual(S.load(st), s);
  mem[S.KEY] = '{not json';
  assert.deepStrictEqual(S.load(st), S.blank());
  const bad = S.clean({ owned: ['grape', 'fake'], body: 'floppy', trail: 'mint' });
  assert.deepStrictEqual(bad.owned, ['default', 'none', 'grape']);
  assert.strictEqual(bad.body, 'default'); assert.strictEqual(bad.trail, 'none');
});

test('every skin has the fields its tier needs and draws a fill or trail', () => {
  const ids = new Set();
  for (const sk of S.ALL) {
    assert.ok(!ids.has(sk.id), 'duplicate id ' + sk.id); ids.add(sk.id);
    if (sk.tier === 'common' || sk.tier === 'rare') assert.ok(Number.isInteger(sk.cost));
    if (sk.tier === 'epic') assert.ok(sk.level >= 10);
    if (sk.tier === 'legend') assert.ok(sk.ach);
  }
  for (const b of S.BODIES.filter(x => x.id !== 'default')) assert.match(S.bodyFill(b.id, 1, 1000), /^(#|hsl)/, b.id);
  assert.strictEqual(S.bodyFill('default', 1, 0), null);
  assert.ok(S.trailMark('dots', 1, 0) && S.trailMark('rain', 3, 500) && S.trailMark('spark', 3, 0));
  assert.strictEqual(S.trailMark('none', 1, 0), null);
});

test('skins are wired into the page, the game and the offline cache', () => {
  const html = read('index.html'), js = read('js/game.js'), sw = read('sw.js');
  assert.ok(html.indexOf('src="js/skins.js"') > html.indexOf('src="js/progress.js"'));
  assert.ok(html.indexOf('src="js/skins.js"') < html.indexOf('src="js/game.js"'));
  assert.ok(sw.includes('./js/skins.js') && sw.includes('./js/progress.js'));
  assert.match(js, /function skinScreen\(\)/);
  assert.match(js, /SKN\.bodyFill\(skins\.body/);
  assert.match(js, /SKN\.trailMark\(skins\.trail/);
  assert.match(js, /'SKINS '/);
});
