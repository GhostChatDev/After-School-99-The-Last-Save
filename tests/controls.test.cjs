// The B power button and the new handheld layout are wired up.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('index has the B power button and loads controls.css', () => {
  const html = read('index.html');
  assert.ok(html.includes('id="powerButton"'), 'B button missing');
  assert.ok(html.includes('id="powerLabel"'), 'B label missing');
  assert.ok(html.includes('css/controls.css'), 'controls.css not loaded');
});

test('game wires B to Undo with a key and a tap', () => {
  const js = read('js/game.js');
  assert.match(js, /function usePower\(\)/);
  assert.match(js, /getElementById\('powerButton'\)\.addEventListener\('click', usePower\)/);
  assert.match(js, /'b', 'B', 'u', 'U', 'z', 'Z', 'Backspace'/);
  assert.match(js, /undos = UNDO_CHARGES; powerLabel\(\)/, 'charges must reset each mission');
});

test('controls.css has portrait and landscape phone layouts and is cached offline', () => {
  const css = read('css/controls.css');
  assert.match(css, /orientation:portrait/);
  assert.match(css, /orientation:landscape/);
  assert.ok(read('sw.js').includes('./css/controls.css'));
});
