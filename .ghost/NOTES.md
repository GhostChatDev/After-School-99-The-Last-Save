# Task notes

Written by Ghost Code from the task's records after each save.

## Goal

CLAIM & PLAY starts mission 1 immediately after the story; B REWIND rewinds up to 3 Pip moves at about 90 ms each for 1 charge and B stops it; blocked/no-step rules, stars, white tape stripes, ◀◀ REW, tape sound, Rewind labels, and old-save stock all work; npm test and GitHub checks pass; GIF delive

## Done

- Read project rules, retention plan, and current Undo/story/save code
- Write failing REWIND and CLAIM & PLAY tests first and run them
- Implement CLAIM & PLAY and REWIND in logic/progress/game plus cache update

## Left

- Add continuous rewind music and spinning-reel logo (tests first) and refresh GIF (in progress: its work so far is in this save, not checked yet)
- Commit, pass GitHub checks, and deliver the GIF with results

## Decisions

- The GIF is delivered as a downloadable file and not committed into the game unless needed for tests.
- Work continues on the current branch and its open pull request, without changing earlier retention features.

## Files touched

- .gitignore
- css/controls.css
- ghost-scratch/final-gif.cjs
- ghost-scratch/make-demo-gif.cjs
- js/audio.js
- js/game.js
- js/progress.js
- package.json
- retention.test.cjs
- tests/retention.test.cjs
- tests/rewind.test.cjs

<!-- Ghost Code wrote: 21b8f8,fee514,3b88cb,2bffb5,26c3ab,671516,dd50fa,3fdb39,888542,c8e229,88a489,6c303c,edb47e,3dc6bf,4ed845,0a5a96,35aa4f,fc6dfb,dde4af,c463a0,a923dc,cda1c3,9d469e,851772,887546,3c79c8 -->
