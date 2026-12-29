'use strict';
// Story 2 has its own console and theme: the FC-04 POCKET handheld, a 2004 boot screen and a 2004 stylesheet.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('the 2004 stylesheet exists, is loaded by the page and cached for offline play', () => {
  const css = read('css/era04.css');
  assert.match(css, /body\.era-04 \.computer\{/, 'restyles the console frame');
  assert.match(css, /body\.era-04 \.panel\{/, 'restyles the menus');
  assert.match(read('index.html'), /href="css\/era04\.css"/);
  assert.match(read('sw.js'), /'\.\/css\/era04\.css'/);
});

test('Story 2 switches to the FC-04 POCKET and its own boot screen; the title switches back to 1999', () => {
  const g = read('js/game.js');
  const two = g.slice(g.indexOf('function storyTwo()'), g.indexOf('function storyTwoOpening()'));
  assert.match(two, /setEra\(true\)/);
  assert.match(two, /FC-04 POCKET OS/);
  const title = g.slice(g.indexOf('function title()'), g.indexOf('function title()') + 200);
  assert.match(title, /setEra\(false\)/);
  assert.match(g, /FC-99 TURBO BIOS/, 'Story 1 keeps its 1999 boot');
});

test('MENU after a loss, a clear or a mission intro keeps a Story 2 player in Story 2', () => {
  const g = read('js/game.js');
  assert.match(g, /function menu\(\) \{ if \(story2\) missionsFallback\(\); else title\(\); \}/);
  assert.doesNotMatch(g, /\['MENU', title\]/, 'no MENU button jumps straight to the 1999 title');
  assert.match(g, /'SIGNAL LOST'[^\n]*\['MENU', menu\]/);
  assert.match(g, /'MISSION CLEAR'[^\n]*\['MENU', menu\]/);
});
