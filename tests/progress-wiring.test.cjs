// The Bytes, Upgrades and Three Dice of Fortune code is really loaded and used by the game.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('index.html loads js/progress.js before js/game.js', () => {
  const html = read('index.html');
  const a = html.indexOf('src="js/progress.js"'), b = html.indexOf('src="js/game.js"');
  assert.ok(a > 0, 'js/progress.js must be loaded');
  assert.ok(a < b, 'js/progress.js must load before js/game.js');
});

test('the game pays Bytes on a clear, offers the dice after an act, and has an Upgrades screen', () => {
  const src = read('js/game.js');
  assert.match(src, /PROG\.missionBytes\(/, 'a cleared mission pays Bytes');
  assert.match(src, /PROG\.addBytes\(/);
  assert.match(src, /storeBank\(\)/, 'Bytes are saved');
  assert.match(src, /PROG\.rollFor\(bank, trigger, floor\)/, 'the dice roll uses the tested rules');
  assert.match(src, /'s1-act1' \? 'all'/, 'the first Act I roll is the big one');
  assert.match(src, /PROG\.upgrade\(bank, pw\.id\)/, 'the Upgrades screen spends Bytes through the tested rules');
  assert.match(src, /PROG\.undoCharges\(bank\)/, 'Undo level sets the Undo charges');
  assert.match(src, /'UPGRADES ◆ '/, 'the title screen opens Upgrades');
});

test('the end of each act is found from the act list (Act I ends at mission 4)', () => {
  const M = require('../js/missions.js');
  const ends = M.acts.map((a, k) => (M.acts[k + 1] ? M.acts[k + 1].from - 1 : M.missions.length - 1));
  assert.equal(ends[0], 3);
  ends.forEach((e) => assert.ok(e >= 0 && e < M.missions.length));
});
