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
- One ability to Lv 5: about 40 runs (2 hours).
- Everything: about 8-10 hours of play, with quests and achievements adding Bytes on the way.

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
4. **Grind length:** about 8-10 hours to unlock everything (my pick), shorter (4 h), or longer (20 h)?
