# Task notes

Written by Ghost Code from the task's records after each save.

## Goal

Section 7 step 1 rules are implemented in js/progress.js; old saves still load and the gift is granted only once across reloads; tests/retention.test.cjs runs through npm test and the full test command is green; js/game.js and screens are unchanged.

## Done

- Read the plan, project rules, progress code, and test setup

## Left

- js/progress.js: implement only section 7 step 1 rules (in progress: its work so far is in this save, not checked yet)
- tests/retention.test.cjs: cover gifts, reloads, old saves, and rules
- package.json: add the retention tests to npm test
- Run tests, commit the change, verify checks, and report results

## Decisions

- Keep the existing save format compatible and preserve current test behavior.
- Use the exact field names and numbers in RETENTION-PLAN.md where it defines them.

## Files touched

- js/progress.js

<!-- Ghost Code wrote: 21b8f8,fee514,3b88cb,03cb23,26c3ab,a35f69,888542,837fad,d79c6c,51c6dd,47a1b6,6c303c,866bed,b11780,4ed845,cda1c3 -->
