# Dice Power-ups: "Roll the Floppy" (add-on to GAME-PLAN.md, not built yet)

## The idea in one line
Pip eats a **Dice Box**. Three dice tumble across the screen. The **total (3 to 18)** picks one effect: a power-up or a power-down.

## Exciting, but not a slot machine
The studio rule is **no casino or slot-machine look**, so it stays exciting while looking like a 90s board game on the family computer:

| We DO (board game, 90s PC) | We DON'T (casino) |
|---|---|
| 3 chunky pixel dice that bounce and tumble on the desk | Spinning reels, a lever, coins, "JACKPOT", 777 |
| Dice land one by one (left, middle, right) and the total counts up | Flashing lights, a siren, a falling-coin sound |
| An effect card flips over: "15: SHED TAIL" | Near-miss tricks ("so close!") |
| The 3 to 18 table is always visible in the pause menu | Hidden odds |
| Dice come only from Dice Boxes on the map | Buying rolls, rerolls or dice with money or coins, ever |

The tension comes from the dice stopping one by one: after two dice you already know roughly where you'll land, and the third die decides it.

## How you get a roll
- **Dice Box** tile (a small cardboard box with a "?"). 0 to 2 per mission, from Act II.
- **It's always optional.** Every mission can be won without touching a box (the tests prove it), so a risky roll is your choice.
- Turn-based: the game waits while the dice roll. The roll takes about 1.2 s, and one tap skips to the result.

## The table (3 dice = 216 combinations)
The middle totals come up most, and the ends (3 and 18) are very rare. So I built it like this: **low = power-down, middle = small help, high = big power-up.**

| Total | Chance | Effect | Type | How long |
|---|---|---|---|---|
| 3 | 0.5% | **Blue Screen**: every enemy moves twice | ⬇ big | 3 moves |
| 4 | 1.4% | **Heavy Tail**: Pip grows by 2 pieces | ⬇ | rest of the mission |
| 5 | 2.8% | **Fog**: you only see 3 squares around Pip | ⬇ | 8 moves |
| 6 | 4.6% | **Short Fuse**: every bomb timer goes down by 2 | ⬇ | at once |
| 7 | 6.9% | **Lost Spark**: one spark you collected drops back onto its first square (Pip shrinks by 1) | ⬇ | at once |
| 8 | 9.7% | **Glitch Rush**: glitches move every move, not every 2nd | ⬇ small | 5 moves |
| 9 | 11.6% | **Trim**: lose 1 tail piece | ⬆ small | at once |
| 10 | 12.5% | **Long Fuse**: every bomb timer goes up by 2 | ⬆ small | at once |
| 11 | 12.5% | **Pause Key**: enemies skip their next 2 moves | ⬆ small | 2 moves |
| 12 | 11.6% | **Hint Arrow**: shows the best next 4 moves | ⬆ small | 4 moves |
| 13 | 9.7% | **Shield**: survive one hit from an enemy or a bomb (your body stays solid) | ⬆ | until used |
| 14 | 6.9% | **Frozen Fuses**: bomb timers stop counting | ⬆ | 6 moves |
| 15 | 4.6% | **Shed Tail**: drop 3 pieces; they become a wall for 5 moves | ⬆ | at once |
| 16 | 2.8% | **Defuse All**: every bomb on the map is defused | ⬆ big | at once |
| 17 | 1.4% | **Spark Magnet**: sparks within 2 squares fly to you | ⬆ big | 6 moves |
| 18 | 0.5% | **Perfect Roll**: enemies frozen + shield | ⬆ huge | 6 moves |

The odds are balanced: **26% power-down, 48% small help, 26% big help.**

**Triples bonus** (two of the same is too common to matter): three of the same number (1-1-1, 4-4-4...) makes the effect last twice as long, or for a down effect, it is cancelled ("Lucky triple!"). Chance: 2.8%.

## Fair play rules
1. **Each box's roll is fixed** by the mission and which box it is (box 1 or 2), and never by the move number. Eating it on a different move, after an Undo or after a restart gives the **same** dice, so there are no free rerolls. The first roll is the surprise. After that you know it and can plan around it, and the tests can still prove every mission is winnable.
2. **A power-down can never make a mission impossible.** A test rolls all 16 totals at every Dice Box and checks the mission can still be won. If one can't, the map gets fixed.
3. **Undo always works, even through a roll.** No effect switches Undo off. Undoing back past the box puts the box back, and eating it again gives the same roll (rule 1). So Undo lets you skip a bad box, but never reroll it.
4. **Your body is always solid.** No effect lets Pip pass through its own body (your rule). The Shield blocks enemies and bombs only.
5. The active effect shows as a small icon with its moves left (for example "FUSES 3") in the top bar.

## Motion and sound
| Moment | Motion | Sound |
|---|---|---|
| Eat the box | Box pops, the screen dims to 60% | cardboard "thup" |
| Dice tumble | 3 dice bounce in from the left, spin, slow down | rattle, then 3 table knocks |
| Each die lands | Squash 15%, settles in 150 ms, the dice land 150 ms apart | knock: low, mid, high pitch |
| Total counts up | The number ticks up under the dice | soft keyboard clicks |
| Effect card | Flips over in 200 ms; red edge = down, green = up, gold = 16 to 18 | down: low "bonk"; up: rising chime |
| Triple | Dice glow and wiggle once | 3-note fanfare |
| Back to play | Card shrinks into the effect icon in the HUD | whoosh |

With reduced motion on: no bounce or spin, the dice fade in already showing their numbers, and the card fades in.

## Where it fits in the build order
After Bomb + Defuse (step 2), because 6, 10 and 16 need bombs to exist:
- **Step 2b: Dice Box.** The rules and the 16 effects with tests, a "can still win" test for every total, then the dice animation and sounds, and 2 missions with a box.
It may need 2 pull requests (rules, then animation) to stay under about 400 lines each.

## Decisions for you
1. Keep the table split low = down / high = up? (my pick) Or mix them so low isn't always bad?
2. Fixed roll per box (no rerolls, testable, my pick) or truly random each time? (Truly random + Undo would hand out free rerolls, so Undo would then have to keep the rolled result.)
3. Triples: double the effect plus cancel the bad ones (my pick), or something else?
