# BOARD.md — Team Work Board (DRAFT FOR REVIEW)

Status: DRAFT ONLY. Nothing is being built from this board yet.

## Missing source: TEAM.md
- `TEAM.md` does not exist on `main` (GitHub API returned 404 Not Found), nor on the other branches checked.
- The rules and role names below are **guesses** based on this repository's own plan files (`GAME-PLAN.md`, `STORY-2-PLAN.md`, `STORY-3-PLAN.md`, `PROGRESSION-PLAN.md`, `DICE-POWERUPS.md`, `CONTINUE-AND-ADS-PLAN.md`) and your settings (at most 2 helpers at once, swarm only for 3+ file-independent parts).
- If you have a specific `TEAM.md`, send it or commit it and I will rewrite both files to match before anyone builds.

## Goal (assumed until you confirm)
Pick **one** milestone slice from the existing plans, deliver it end to end on a `ghost-code/...` branch, keep every mission provably winnable, and keep `npm test` plus GitHub checks green. Do not try to build every plan at once.

Recommended first slice (small, already half-built, clear proof):
- Default guess: **Bomb + Defuse + Firewall slice** from `GAME-PLAN.md` (step 2), with Lane B on a separate non-overlapping module (e.g. memory album data or menu motion CSS) only if you want a second parallel lane.
- Alternative: Story 2 continuation (`js/missions2.js` currently has 3 missions) or a milestone from `answer.md`. Tell me which and I update both docs before building.

## Proposed roles and ownership (2 parallel lanes max)
| Role | Who | Owns (may create/edit ONLY these) | Must NOT touch |
|---|---|---|---|
| Lead (me) | Main agent | `BOARD.md`, `CONTRACT.md`, `js/logic.js`, `js/game.js`, `js/missions.js`, `index.html`, `package.json`, integration fixes, commits, CI loop | Weakening or deleting any existing test or workflow |
| Lane A: Pure rules + missions | Helper 1 | New file `js/hazards.js` (bomb/defuse/firewall pure rules), new mission data file (`js/missions3.js`), new test files ONLY (`tests/bomb.test.cjs`, `tests/missions3.test.cjs`) | `package.json` test script (Lead adds new test files to it), `js/game.js`, `index.html`, existing tests |
| Lane B: Separate small feature | Helper 2 (optional) | A single non-overlapping module such as `js/album.js` + its own NEW test file (`tests/album.test.cjs`) | `js/logic.js`, `js/progress.js`, `js/game.js`, existing tests and `.github/` |

## Sequencing gates
1. **Gate 0 (now):** You review `BOARD.md` and `CONTRACT.md`. Nobody builds before your yes.
2. **Gate 1:** Baseline `npm test` confirmed passing (111 tests, 0 fail in sandbox). Lead locks shared interfaces in `CONTRACT.md`.
3. **Gate 2:** Shared rule primitives committed by Lead if lanes need them. Lane A (and optional Lane B) run in parallel via `start_helpers` ONLY if their file lists do not overlap. Otherwise Lead builds sequentially.
4. **Gate 3:** Lead reviews every returned file, wires scripts in `index.html` and test list in `package.json`, runs `npm test` locally and `check_app`.
5. **Gate 4:** Commit, `check_ci` until passed. Update `BOARD.md` status with real proof. Stop. No polishing after green.

## Status board
| Item | Owner | Status | Proof |
|---|---|---|---|
| Review BOARD.md + CONTRACT.md | User | Waiting for you | PR #41 |
| Lock milestone scope + provide TEAM.md if separate | User / Lead | Open | Decision reply |
| Lane A implementation + new tests | Lane A | Blocked by Gate 0 | Pending |
| Optional Lane B implementation + new tests | Lane B | Blocked by Gate 0 | Pending |
| Wiring, `npm test`, `check_app`, `check_ci` | Lead | Blocked by Gate 0 | Pending |

## Hard rules
- Never edit, skip, or weaken tests or `.github/workflows` to get a pass.
- Never touch money, billing, ad network credentials, or real-money purchases. Bytes stay earned-only.
- Every new mission must be proven winnable by `Logic.solve` and replayed through `Logic.step`.
