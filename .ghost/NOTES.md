# Task notes

Written by Ghost Code from the task's records after each save.

## Goal

PR #42 is merged; a new save can claim the welcome gift once after the story and it stays claimed after reload; all four ad rewards offer a working Skip Pass alternative that grants the same reward without using an ad slot; existing saves and tests still pass; no step 3–5 features are added.

## Done

- Verify PR #42 checks and merge status
- Read the current story, menu, and four ad-reward paths
- Build the one-time welcome gift screen and save flow
- Wire Skip Pass buttons into all four ad rewards

## Left

- Add behavior tests, run the app checks, and commit the finished step (in progress: its work so far is in this save, not checked yet)

## Decisions

- Keep the existing save format compatible and preserve current test behavior.
- Use the exact field names and numbers in RETENTION-PLAN.md where it defines them.

## Files touched

- js/game.js
- js/progress.js
- package.json
- retention.test.cjs
- tests/retention.test.cjs

<!-- Ghost Code wrote: 21b8f8,fee514,3b88cb,d68f42,26c3ab,10ed7a,156438,ca4f65,a779e4,888542,6c65c3,6c303c,866bed,b11780,4ed845,a923dc,cda1c3,9d469e,851772,887546 -->
