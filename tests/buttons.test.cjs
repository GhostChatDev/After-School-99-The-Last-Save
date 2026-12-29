// B = back, SELECT = story picker, START = settings (it replaced PAUSE).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('B is labelled BACK and goes back in menus', () => {
  const html = read('index.html'), js = read('js/game.js');
  assert.match(html, /<small id="powerLabel">BACK ×1<\/small>/);
  assert.match(js, /l\.textContent = 'BACK ×' \+ undos/);
  assert.match(js, /function goBack\(\)/);
  assert.match(js, /\^\(BACK\|RESUME\|CLOSE\|CANCEL\)/, 'B presses the screen\'s own back button');
  assert.match(js, /if \(mode !== 'play'\) \{ if \(!goBack\(\)\)/, 'outside play B goes back');
});

test('SELECT opens a story picker with both stories', () => {
  const html = read('index.html'), js = read('js/game.js');
  assert.ok(html.includes('id="selectButton"'));
  assert.match(js, /getElementById\('selectButton'\)\.addEventListener\('click', storyPicker\)/);
  const fn = js.slice(js.indexOf('function storyPicker()'), js.indexOf('function settings()'));
  assert.ok(fn.includes("STORY 1: AFTER SCHOOL '99") && fn.includes("STORY 2: AFTER SCHOOL '04"));
  assert.ok(fn.includes('storyTwo') && fn.includes('title'), 'each story button starts its story');
  assert.ok(fn.includes('leave'), 'the picker can be closed');
});

test('START replaced PAUSE and opens settings that freeze the game', () => {
  const html = read('index.html'), js = read('js/game.js');
  assert.ok(!html.includes('pauseButton') && !html.includes('<span>PAUSE</span>'), 'PAUSE pill must be gone');
  assert.ok(html.includes('id="startButton"') && html.includes('<span>START</span>'));
  assert.match(js, /getElementById\('startButton'\)\.addEventListener\('click', settings\)/);
  const fn = js.slice(js.indexOf('function leaveButton()'), js.indexOf('const CAUSES'));
  assert.ok(fn.includes("mode = 'menu'"), 'a running game is frozen');
  for (const w of ['SOUND:', 'CRT SCREEN:', 'HOW TO PLAY', 'RESTART MISSION', 'RESUME']) assert.ok(fn.includes(w), w + ' missing from settings');
});
