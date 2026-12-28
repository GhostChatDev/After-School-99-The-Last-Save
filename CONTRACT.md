# CONTRACT.md — Shared Interfaces and Rules (DRAFT FOR REVIEW)

Status: DRAFT ONLY, paired with `BOARD.md`. Effective only after you approve scope and confirm the missing `TEAM.md` rules.

## 1. Existing contracts (verified by reading code — do not break)
- **Pure rules module** (`js/logic.js`, CommonJS `module.exports` and browser `root.Logic`):
  - `Logic.parse(def)` -> board `L` (`w`, `h`, `grid`, `frags`, `portals`, `bugs`, `start`, `exit`, `def`). Row width mismatch throws.
  - `Logic.newGame(defOrL)` -> state `s`.
  - `Logic.step(L, s, dir)` -> next state `s` (never mutate old state in place in ways that break Undo snapshots). Events live in `s.events`.
  - `Logic.undo(before, now)` -> rewound state with `spent` increased so `Logic.stepsTaken(s)` (`s.moves + (s.spent || 0)`) never drops from Undo.
  - `Logic.solve(...)` -> shortest winning route or failure; every authored mission must pass `tests/missions.test.cjs` and Story 2 equivalents.
  - `Logic.shownTile(L, s, x, y)` -> display char so picked-up keys and consumed tiles draw correctly.
  - Map legend already used: `# . P o K D E 1 2 x` plus `h v` dust, `g` glitch, `r` virus, `m n` hall monitor.
- **Progress/save module** (`js/progress.js`, `root.Progress` / `module.exports`):
  - Save key `Progress.KEY`, sanitized through `Progress.clean` / `Progress.load`.
  - Undo and Continue already charge steps/limits: `Progress.canContinue`, `Progress.applyContinue`, `Progress.capContinueStars` (continued runs cap stars so PERFECT ROUTE is earned cleanly).
- **Determinism:** no `Math.random()` or `Date.now()` inside pure movement or hazard rules. Timed turns count player moves only.

## 2. Proposed new interfaces for Lane A (Bomb / Defuse / Firewall slice from GAME-PLAN.md)
If you pick a different milestone, this section is replaced before building.

- **New pure module:** `js/hazards.js` exporting `Hazards` (browser global `window.Hazards` and `module.exports`), OR pure functions added to `js/logic.js` by Lead. Default choice to avoid cross-lane conflict: `js/logic.js` stays Lead-only, so Lane A writes `js/hazards.js` with:
  - `Hazards.newBomb(x, y, fuse)` -> `{ kind: 'bomb', x, y, fuse }`
  - `Hazards.tickBombs(bombs, state, board)` -> `{ bombs, blasts, events, scoreDelta }` where `blasts` is a list of `{x, y}` cells in the `+` shape (2 cells each cardinal direction, stopped by `#` walls), bombs at `fuse <= 0` explode, chain blasts set hit bombs' fuse to `1`.
  - `Hazards.canDefuse(s)` -> true only when bomb `fuse >= 3` and Sip's head steps onto it; defusing removes the bomb and emits event `'defuse'`.
  - `Hazards.firewallOpen(moveCount)` -> boolean, deterministic cycle of 3 moves, with warning dots from remaining count.
- **Map symbols (proposed, must not collide with `js/logic.js` legend):**
  - `b` bomb (initial fuse from `def.bombFuse` default `8`, or `def.bombs` table by coordinate for custom fuses — coordinate table preferred so row strings stay readable).
  - `=` firewall tile (open/closed by `Hazards.firewallOpen(s.moves)`).
- **Mission shape** (same as `js/missions.js` and `js/missions2.js`): `{ title, intro, outro, map: [strings], ... }`, exported as an array on browser global and CommonJS so tests can load it without a DOM.
- **Tests Lane A writes (NEW files only):**
  - `tests/bomb.test.cjs`: fuse decrements once per Sip move; `+` blast stops at walls; fuse 3+ head touch defuses; fuse 2 touch fails/explodes per rule; chain bomb becomes 1 not instant 0; firewall open/close cycle deterministic; Undo restores bomb fuse/positions while keeping `Logic.stepsTaken` unchanged-or-higher.
  - `tests/missions3.test.cjs`: for each new mission, run the same solver proof pattern as `tests/missions.test.cjs` and replay move-by-move through real rules to the exit with all sparks.

## 3. Integration contract (Lead owns wiring)
- Lead alone edits `index.html` script tags, `js/game.js` drawing/input hooks, and `package.json` `scripts.test` to append the new `tests/*.test.cjs` files.
- Save format changes must stay backward compatible with old localStorage data (`Progress.clean` fallback, no crashes on missing fields).
- Touch/phone: 44px+ targets, no sideways scroll at 390px width, `prefers-reduced-motion` disables shake/flashes.

## 4. Proof required before any item is marked done
- `npm test` passes in sandbox (17 existing files + new files added to script).
- Browser check (`check_app`) passes with no dead buttons and saved state surviving refresh.
- GitHub `check_ci` state = `passed` on the final commit.
