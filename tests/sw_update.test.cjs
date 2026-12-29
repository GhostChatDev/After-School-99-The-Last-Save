// A new service worker taking control of an already-open game reloads it once so it runs the new code.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('service worker update reloads an already-controlled page once so it runs the new game code', () => {
  const game = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
  const swBlock = game.slice(game.lastIndexOf("if ('serviceWorker' in navigator"));
  assert.ok(swBlock.includes("navigator.serviceWorker.addEventListener('controllerchange'"), 'listens for a new service worker taking control');
  assert.ok(swBlock.includes('window.location.reload()'), 'reloads the open page when controller changes');
  assert.ok(swBlock.includes('if (navigator.serviceWorker.controller)'), 'only auto-reloads when the page was already controlled (no reload loop on first visit)');
  assert.ok(swBlock.includes('if (reloadedForSW) return;'), 'reloads at most once');
  assert.ok(swBlock.includes('if (pausedGame()) { setTimeout(reloadWhenSafe, 2000); return; }'), 'never reloads mid-mission while a game is in progress');
});
