// Behavior tests: a new service worker refreshes open (old-code) windows on activation,
// and an already-controlled page only reloads itself when no mission is in progress.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('sw.js activate refreshes every open window client so old cached pages load the new code', async () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  const handlers = {};
  const navigated = [];
  const self = {
    location: { origin: 'https://example.test' },
    addEventListener(type, fn) { handlers[type] = fn; },
    clients: {
      claim: async () => {},
      matchAll: async () => [
        { url: 'https://example.test/game/', navigate: async (u) => { navigated.push(u); } },
        { url: 'https://example.test/game/?x=1', navigate: async (u) => { navigated.push(u); } }
      ]
    },
    skipWaiting() {}
  };
  vm.runInNewContext(src, { self, caches: { keys: async () => [], delete: async () => true, open: async () => ({}) }, fetch, Request, URL, Promise });
  let pending;
  handlers.activate({ waitUntil(p) { pending = p; } });
  await pending;
  assert.deepEqual(navigated, ['https://example.test/game/', 'https://example.test/game/?x=1']);
});

test('game.js controllerchange reload waits while a mission is in progress, then reloads once on a menu', () => {
  const game = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
  const block = game.slice(game.lastIndexOf("if ('serviceWorker' in navigator"), game.indexOf('// iPhone Safari ignores'));
  let listener = null, reloads = 0, inMission = true;
  const timers = [];
  const ctx = {
    navigator: { serviceWorker: { controller: {}, addEventListener: (ev, fn) => { if (ev === 'controllerchange') listener = fn; }, register: () => ({ then: () => ({ catch() {} }) }) } },
    location: { protocol: 'https:', reload: () => { reloads++; } },
    window: { location: { reload: () => { reloads++; } } },
    pausedGame: () => inMission,
    setTimeout: (fn) => { timers.push(fn); }
  };
  ctx.navigator.serviceWorker.addEventListener = (ev, fn) => { if (ev === 'controllerchange') listener = fn; };
  vm.runInNewContext(block, ctx);
  listener();
  assert.equal(reloads, 0, 'must NOT reload while a mission is running');
  for (let i = 0; i < 3; i++) timers.shift()();
  assert.equal(reloads, 0, 'still in mission: keeps waiting without reloading');
  inMission = false;
  timers.shift()();
  assert.equal(reloads, 1, 'reloads once back on a menu');
  listener();
  assert.equal(reloads, 1, 'never reloads a second time');
});
