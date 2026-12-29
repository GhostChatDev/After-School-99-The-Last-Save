// REWIND (B button): 1 charge rewinds up to 3 Pip moves one after another (~90 ms each), B again stops it.
// Also: CLAIM & PLAY starts mission 1 at once. Rules are called for real; wiring is checked on the source.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Logic = require('../js/logic.js');
const P = require('../js/progress.js');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function findRoute(L, n) {
  // Walk a route (or varied directions) to build real move history with no death.
  let s = Logic.newGame(L), hist = [];
  const dirs = Object.keys(Logic.DIRS);
  for (let i = 0; i < 200 && hist.length < n; i++) {
    const next = Logic.step(s, dirs[i % dirs.length]);
    if (next !== s && next.status === 'play') { hist.push(s); s = next; }
  }
  return { s, hist };
}

test('Logic.rewindPlan rewinds up to 3 Pip moves one by one; enemies keep their moves and steps still count', () => {
  const M = require('../js/missions.js');
  const L = Logic.parse(M.missions[0]);
  const { s, hist } = findRoute(L, 5);
  assert.ok(hist.length >= 4, 'need at least 4 steps of history');
  const steps = Logic.rewindPlan(hist, s, 3);
  assert.equal(steps.length, 3, 'exactly 3 rewind steps');
  assert.deepEqual(steps[0].state.body, hist[hist.length - 1].body, '1st step back');
  assert.deepEqual(steps[2].state.body, hist[hist.length - 3].body, '3rd step back');
  for (const st of steps) {
    assert.deepEqual(st.state.bugs, s.bugs, 'enemies never move back');
    assert.equal(st.state.moves, s.moves, 'enemy rhythm keeps its moves');
    assert.equal(Logic.stepsTaken(st.state), Logic.stepsTaken(s), 'undone steps still count for stars');
  }
  assert.equal(steps[2].hist.length, hist.length - 3, 'consumed history entries are removed');
});

test('Logic.rewindPlan stops before fewer than 3 moves when history is short, and returns [] when none possible', () => {
  const M = require('../js/missions.js');
  const L = Logic.parse(M.missions[0]);
  const { s, hist } = findRoute(L, 2);
  assert.equal(Logic.rewindPlan(hist, s, 3).length, 2, 'only 2 steps of history rewinds 2 moves');
  assert.deepEqual(Logic.rewindPlan([], s, 3), [], 'no history: no step possible');
  assert.equal(Logic.rewindPlan(hist, s, 0).length, 0);
});

test('Logic.rewindPlan stops one step before an enemy that blocks the return square', () => {
  const L = Logic.parse({
    id: 't', title: 'T', intro: '', par: 10,
    map: ['###########', '#P....f.E##', '#.........#', '#....G....#', '###########']
  });
  let s = Logic.newGame(L), hist = [];
  for (let i = 0; i < 4; i++) { hist.push(s); s = Logic.step(s, 'right'); }
  assert.equal(hist.length, 4);
  // Place an enemy on Pip's square 2 moves back (hist[1] is before move 2, body = position after move 1).
  const blockPos = hist[1].body[0];
  const blockedNow = Object.assign({}, s, { bugs: [{ x: blockPos[0], y: blockPos[1], kind: 'glitch' }] });
  const steps = Logic.rewindPlan(hist, blockedNow, 3);
  assert.equal(steps.length, 2, 'rewinds to just after the enemy square, stopping one step before the enemy');
  assert.deepEqual(steps[steps.length - 1].state.body, hist[2].body, 'lands on hist[2] and never on the blocked hist[1] square');
  // If the very first return square has an enemy, no step is possible at all.
  const firstBlock = Object.assign({}, s, { bugs: [{ x: hist[3].body[0][0], y: hist[3].body[0][1], kind: 'glitch' }] });
  assert.deepEqual(Logic.rewindPlan(hist, firstBlock, 3), []);
});

test('P.rewindStart and P.rewindTick: 1 charge per burst, up to 3 ticks, B stops, no step spends nothing', () => {
  // First press: runs a step now and schedules up to 2 more.
  let r = P.rewindStart({ active: false, left: 0 }, true);
  assert.equal(r.run, true);
  assert.equal(r.charge, true, 'a possible rewind spends 1 charge');
  assert.deepEqual(r.rew, { active: true, left: 2 });

  // B pressed while active stops it and spends no extra charge.
  const stop = P.rewindStart(r.rew, true);
  assert.equal(stop.run, false);
  assert.equal(stop.charge, false);
  assert.deepEqual(stop.rew, { active: false, left: 0 });

  // Timer ticks: second and third step run, then it finishes on its own.
  let tick = P.rewindTick(r.rew, true);
  assert.equal(tick.run, true);
  assert.deepEqual(tick.rew, { active: true, left: 1 });
  tick = P.rewindTick(tick.rew, true);
  assert.equal(tick.run, true);
  assert.deepEqual(tick.rew, { active: false, left: 0 });
  assert.equal(tick.done, true);

  // Enemy blocks or no history: nothing runs and no charge is spent.
  const blocked = P.rewindStart({ active: false, left: 0 }, false);
  assert.equal(blocked.run, false);
  assert.equal(blocked.charge, false);
  assert.deepEqual(blocked.rew, { active: false, left: 0 });
});

test('old saves keep their Rewind stock through load and save', () => {
  const data = {};
  const storage = {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); }
  };
  storage.setItem(P.KEY, JSON.stringify({ bytes: 50, undoStock: 7, levels: { undo: 3 } }));
  const loaded = P.load(storage);
  assert.equal(loaded.undoStock, 7);
  assert.equal(loaded.levels.undo, 3);
  assert.equal(P.undoCharges(loaded), 10);
  assert.equal(P.load(storage).undoStock, 7);
});

test('wiring: CLAIM & PLAY starts mission 1 at once, B runs 90 ms REWIND with tape visuals and sound, labels say Rewind', () => {
  const game = read('js/game.js'), audio = read('js/audio.js'), prog = read('js/progress.js');
  const giftFn = game.slice(game.indexOf('function welcomeGift()'), game.indexOf('// Story 2:'));
  assert.ok(giftFn.includes('startStory1Mission1()'), 'CLAIM & PLAY starts mission 1 directly');
  const starter = game.slice(game.indexOf('function startStory1Mission1()'), game.indexOf('function story()'));
  assert.ok(starter.includes('intro(0); play()'), 'startStory1Mission1 goes straight into mission 1 play');
  assert.ok(!/\btitle\(\);[\s\S]*\}\]\)/.test(giftFn.slice(giftFn.indexOf('CLAIM & PLAY'))), 'CLAIM & PLAY does not go to title menu');
  assert.ok(game.includes('REW_MS = 90'), 'rewind steps are timed at 90 ms');
  assert.ok(game.includes('PROG.rewindStart') && game.includes('PROG.rewindTick'), 'game uses tested rewind state rules');
  assert.ok(game.includes('◀◀ REW'), 'canvas shows ◀◀ REW during rewind');
  assert.ok(game.includes('REW ×'), 'B button label shows REW charges');
  assert.ok(!game.includes("'Undo is not equipped"), 'play toasts no longer say Undo');
  assert.ok(audio.includes("case 'rewind':"), 'code-made tape rewind sound exists in audio.js');
  assert.ok(audio.includes('startRewindMusic') && audio.includes('stopRewindMusic'), 'continuous rewind music start/stop in audio.js');
  assert.ok(game.includes('startRewindMusic') && game.includes('stopRewindMusic'), 'game plays rewind music only while rewinding');
  assert.ok(prog.includes("name: 'Rewind'"), 'skill/power name is Rewind');
});
