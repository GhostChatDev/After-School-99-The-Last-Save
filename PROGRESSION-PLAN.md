# Progression plan: skins, ability levels, achievements (draft, nothing built yet)

Goal: the "one more run" loop from runner games, in our own turn-based game.
**Play a run → earn Bytes → level up an ability or unlock a skin → finish a quest → player level goes up → play again.**

What exists today (read in the code):
- The Face Closet (js/shop.js) has 6 text faces (`:)`, `^_^`, `B)`, `;)`, `o_o`, `<3`) costing 0-12 stars.
- Stars come only from clearing missions in few steps. Story 1 has 16 missions and Story 2 has 3.
- Problem: missions run out. Once you have every star, there is nothing left to grind for.

---

## 1. Three ways to build the loop

| | A. Grind the missions | B. Endless mode "Overtime" (my pick) | C. Daily boards only |
|---|---|---|---|
| How it plays | Replay missions for better stars and Bytes | One run with no end. Each board you clear brings a harder one. You go until Sip dies. | One new board a day |
| Feels like a runner? | No: it's still a puzzle list | Yes: score, distance, "beat my best" | A little |
| Grind lasts | Until you have all stars (a few hours) | As long as you like | Slow: 1 a day |
| Risk | Boring replays | Making boards takes code (a generator plus the solver we already have) | Too slow on its own |

**My pick: B as the main loop, with Daily Overtime (C) added later.** Story missions stay as they are: handmade puzzles with stars.

---

## 2. Overtime (the endless run)

- **Story:** after school, the network keeps running. Sip works overtime, one board after another, until the night wipe catches up.
- **Boards:** small rooms (11x7 to 13x9) built from a seed. The generator makes them and `Logic.solve` proves each one can be won before it is shown. A board that can't be won is never shown.
- **The "time runs every move" pressure:** a **Wipe Line** eats one column from the left every N moves (N starts at 6 and drops to 3 by board 20). It shows 2 moves early as a flashing outline. This gives the forward pull of a runner while the game stays turn-based.
- **Shown as "Board N":** every 5 boards brings a new enemy (dust bunny → Hall Monitor → glitch → bomb → virus).
- **Score:** boards cleared × 100, plus Bytes, plus a combo bonus. The best score is saved.
- **Game over** shows the score, the Bytes earned, quest progress and an instant **RUN AGAIN** (one tap or key).
- **First 30 seconds:** boards 1-2 have no enemies and no Wipe Line, so a new player can't lose by accident.

---

## 3. Currency: Bytes (earned only by playing)

| Where | Bytes |
|---|---|
| Spark eaten in Overtime | 1 |
| Board cleared | 5 + board number |
| Quest done | 25-100 |
| Story mission first clear / 3 stars | 20 / 40 |
| Achievement | 50-500 |

**Never sold, never bought.** No real money, no loot boxes, no random prizes for Bytes. Every unlock shows its price or goal up front.

---

## 4. Sip's abilities (level 1-5, bought with Bytes)

They work **in Overtime only**. Story missions keep plain Sip, so their stars and "winnable" tests stay fair. You can see the levels in the story but can't use them there.
The one exception, already built: the **B button Undo** (1 per mission) works in the story, because you asked for a power-up button. It never makes stars cheaper: the undone step still counts toward the step total (`Logic.undo` and `Logic.stepsTaken`, tested in tests/undo.test.cjs). Decision 2 below still decides whether the *levelled* abilities reach the story.

| Ability | Lv 1 | Lv 5 | What it feels like |
|---|---|---|---|
| **Undo** | 1 charge per run | 5 charges | Rewind one move; enemies go back too |
| **Dash** | 1 per board | 3 per board | Move 2 squares; enemies move once |
| **Shield (Antivirus)** | none (unlocks at Lv 1: 1 hit) | blocks a hit every 4 boards | Bubble pops, freezes 3 frames |
| **Magnet** | pulls sparks 1 square | 3 squares | Sparks slide to Sip |
| **Shed Tail** | drops 2 pieces, once a run | 4 pieces, twice | Tail turns into a short wall |
| **Head Start** | start at board 3 | start at board 10 | Skip the easy boards on a long grind |

**Prices per level:** 100 / 250 / 600 / 1,200 / 2,500 Bytes (4,650 per ability, about 28,000 for all six).

---

## 5. Skins (what you grind for)

Three slots, mixed freely: **Face** (the closet we already have), **Body** (colour and pattern), **Trail** (what Sip leaves behind for a moment). All are drawn in code (no picture files), so they stay crisp on every screen.

| Tier | How you get it | Examples (all original) |
|---|---|---|
| Common | 150-400 Bytes | Mint Body, Grape Body, Dotted Trail |
| Rare | 800-1,500 Bytes | Ribbon Cable (striped grey), Highlighter, Pixel Rain trail |
| Epic | a **player level** | Lv 10 "Floppy Blue" (label on the head), Lv 20 "CRT Glow" (scanlines), Lv 30 "Night Shift" (stars inside the body) |
| Legend | an **achievement** only | "Clean Install" (white, for finishing Story 1), "Somebody Wrote Back" (envelope pattern, Story 2), "Overtime 50" (gold circuit lines, board 50) |

About 24 skins at launch: 8 faces (6 now plus 2 new), 10 bodies, 6 trails.

---

## 6. Quests and player level (the runner-game "missions" loop)

- 3 quests are open at any time, for example "Eat 40 sparks in one run", "Clear board 8 without Dash", "Get past 2 Hall Monitors". Finishing one draws the next from a fixed list, so there is no randomness for money.
- Each quest gives XP. **Player level** goes up, and some levels give a skin or a free ability level.
- A level takes about 3 quests early and about 6 later. There are 30 levels at launch.

---

## 7. Achievements (24 at launch, with toasts and a screen)

| Group | Examples |
|---|---|
| Story | First Save (mission 1), The Last Save (Story 1 done), Somebody Wrote Back (Story 2 done), Perfectionist (all 3-star) |
| Overtime | Night Owl (board 10), Overtime 25, Overtime 50, No Undo (board 15 with no Undo) |
| Skill | Defused (5 bombs), Shadow (walk past a Hall Monitor's beam 20 times), Long Sip (length 30) |
| Collector | Dress Up (5 skins), Wardrobe (all common), Maxed (one ability at Lv 5) |

Each one shows a toast in the corner (180 ms in, a chime) and is saved for good.

---

## 8. How long the grind lasts (target numbers, tuned later in FEEL.json)

- A typical Overtime run is about 3 minutes and earns about 80-120 Bytes.
- First unlock (a common skin or Undo Lv 1): **1-2 runs**, so the hook comes early.
- One ability to Lv 5: 4,650 Bytes, about 47 runs (about 2.3 hours).
- Everything: **about 14-15 hours** of play. The math: abilities 27,900 Bytes (6 × 4,650) + bought skins about 9,100 (about 8 common at 275 average and 6 rare at 1,150 average; epic and legend skins are earned, not bought) = **37,000 Bytes**. Quests (about 60 at 60), achievements (24 at 150) and story clears (19 at 60) give about 8,300 of that. The other 28,700 come from runs at about 2,000 Bytes an hour (20 runs × 100).
- For 8-10 hours instead: cut ability prices to 60 / 150 / 350 / 700 / 1,400 (2,660 each, 15,960 for all six). Total 25,060, so 16,760 from runs ≈ 8.4 hours.

---

## 9. Build order (one step = one pull request, under about 400 lines each)

1. **Progress save:** Bytes, XP, player level and owned/equipped items in one tested save. Old closet saves move over safely.
2. **Overtime generator:** seeded boards, every board proven winnable, "Board N", game over, best score.
3. **Overtime pressure:** the Wipe Line with its warning, the enemy ramp, the first 30 seconds safe.
4. **Abilities:** Undo, Dash and Magnet with levels 1-5 and the upgrade screen.
5. **Skins:** Body and Trail slots drawn in code, the closet gets 3 tabs, preview on Sip.
6. **Quests, player level and achievements:** toasts and the achievements screen.
7. **Shield, Shed Tail, Head Start, legend skins, Daily Overtime.**

Each step gets tests. The browser check plays a run.

---

## 10. Decisions for you

1. **Overtime endless mode** as the grind (my pick), or grind the story missions only?
2. **Abilities in Overtime only** (my pick: keeps story stars fair), or in the story too?
3. **Currency name:** Bytes (my pick), Floppies, or Kilobytes?
4. **Grind length:** about 14-15 hours with the prices in section 4 (my pick: long enough to chase, and the first unlock still comes in 1-2 runs), or about 8-10 hours with the cheaper prices in section 8?
5. **Reward Roll (section 11):** is the downside a "nothing", a lost Bytes win, or a real level drop (only when the player picks RISK IT)?

---

## 11. Reward Roll: dice after a big win (your new idea)

Your idea: beating the first game (Story 1) is the trigger for a big reward. Either all abilities jump to level 5, or a dice roll decides: a level, Bytes, nothing, or even a step back.

**Two ways to do it:**

| | A. Fixed reward | B. Reward Roll (my pick) |
|---|---|---|
| What happens | Beat Story 1 → every ability goes to Lv 5 | Beat Story 1 → roll 3 dice; the total picks a prize |
| Good | Simple, feels huge | Exciting every time, and it reuses the dice we planned in DICE-POWERUPS.md |
| Bad | It removes about 28,000 Bytes of grind at once, so the loop dies right after | A step back can feel unfair if it's a surprise |

**My pick: B, with two safety rules.**
- **SAFE ROLL** (the default): the worst result is "nothing". No progress is ever lost.
- **RISK IT** (the player chooses, shown before the roll): better prizes, but low totals can take back **one level that this roll would have given**, or half the Bytes from this run. It never goes below what you had before you finished the game.

**When you get a roll (fixed triggers, never bought):** beating Story 1 (one big roll), beating Story 2, every 10th Overtime board, and each player level up.

**The table (3 dice, 3 to 18, odds shown on screen before rolling):**

| Total | Chance | SAFE ROLL | RISK IT |
|---|---|---|---|
| 3-5 | 4.6% | nothing | lose 1 ability level (only from this roll's gain) or half this run's Bytes |
| 6-8 | 21.3% | 50 Bytes | nothing |
| 9-12 | 48.1% | 150 Bytes | +1 level to an ability you choose |
| 13-15 | 21.3% | +1 level to an ability you choose | +2 levels |
| 16-17 | 4.2% | +2 levels | an epic skin you don't own yet |
| 18 | 0.5% | an epic skin | **every ability +1 level** |
| Triple (1-1-1, 4-4-4...) | 2.8% | doubles the prize | doubles the prize; a "lose" is cancelled |

**Beating Story 1 the first time:** one roll that can't go below "+1 level to every ability". So you always feel the big reward, but you still don't jump to Lv 5 at once.

**Not a slot machine (studio rule 8):** board-game dice on the desk, no reels, no coins or "JACKPOT", odds always visible, rolls never sold, no rerolls for Bytes, and each roll is fixed by a seed so reloading can't change it.

**Build step:** after step 4 (abilities), as step 4b: the roll screen, the table as plain functions, and tests that check each total gives its prize and SAFE ROLL never loses progress.
