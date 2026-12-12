# After School '99: The Last Save — Gameplay Plan (draft, nothing built yet)

What the game is today (from the code I read):
- The hero is now called **Sip** (renamed from Pip).
- Turn-based: Sip moves one square for each key, swipe or button press.
- Turning straight back into your neck is already ignored (js/logic.js line 95).
- Running into your own body already ends the run (js/logic.js line 108).
- Enemies right now: dust bunny (walks back and forth), glitch (chases you every 2nd move), virus (follows the walls).
- There is already a sound file (js/audio.js). I haven't read it yet, so I don't know how much sound is in it.

---

## 1. The core rule: "Sip only moves forward"

Two ways to build it. Pick one:

| | A. Forward-only, turn-based (my pick) | B. Real-time snake |
|---|---|---|
| How it plays | Sip goes one square per press, forward, left or right. Never back. | Sip moves on its own every 0.15 s. You only steer. |
| Feeling | Chess puzzle: plan, then commit | Arcade panic, reflexes |
| Bomb timer | Ticks once per move: fair and readable | Ticks on a clock: hard to plan |
| Fits the 16 missions | Yes, every mission stays winnable (the tests prove it) | No, most maps need a redesign |

**Why I'd pick A:** your bomb idea ("time runs every move you make") only works when time = moves. Every map stays solvable and tested.
**Optional extra:** a "Turbo" mode for later where Sip moves on its own (option B), as a challenge mode only.

### Body rule
- Your body is a wall. Hitting it ends the run (as today).
- New: the tail square **is safe** on the move it leaves (already true in the code), and the game shows it with a small blink so players learn it.
- New: a short red outline (0.3 s) on the square you'd hit, before the run ends, so you always see **why** you lost.

---

## 2. New enemies and hazards

Every enemy moves only when you move. No randomness, so the tests can still prove every mission can be won.

| # | Name | What it does | Warning sign | First mission |
|---|---|---|---|---|
| 1 | **Bomb (cherry bomb .exe)** | Shows a number (for example 8). Goes down by 1 every move you make. At 0 it blows a + shape (2 squares each way, the same bomb in Story 1 and Story 2). Walls stop the blast. | Number on top; at 2 the blast area glows; at 1 it flashes and ticks loudly | Act II |
| 2 | **Defuse** | Touching a bomb with Sip's **head** while the number is 3 or more defuses it (bonus spark). At 2 or lower it's too late. | Number turns red at 2 | Same as bomb |
| 3 | **Chain bomb** | A blast that touches another bomb sets it to 1 | Line drawn between linked bombs | Act III |
| 4 | **Copycat worm** | Copies your exact path, 6 moves behind you. Its body is a wall too. | Ghost trail of your path | Act II |
| 5 | **Firewall** | A wall that switches on/off every 3 moves | Dots count down 3-2-1 on the tile | Act I end |
| 6 | **Pop-up ad** | Every 5 moves a window pops up and blocks 1 square for 3 moves | Outline shows 1 move before | Act II |
| 7 | **Sleeper (screensaver)** | Sleeps. Wakes if you're in a straight line with it, then dashes 3 squares | Eye opens 1 move before | Act III |
| 8 | **Defrag block** | A block you can push with your head. Use it to block enemies or press a switch. | Arrows on the block | Act II |
| 9 | **Magnet cursor** | An old mouse cursor. Pulls Sip 1 square toward it every 4 moves | Rings grow around it | Act III, late |

**Start with:** Bomb + Defuse, Firewall, Copycat worm. They give the most new puzzles for the least code.

---

## 3. New mechanics for Sip

1. **Undo** (back 1 move, as many times as you like). Bombs, enemies and score go back too. Biggest quality-of-life win.
2. **Dash (spend 1 spark)**: move 2 squares in one turn; enemies only move once. Limited, so it's a choice, not spam.
3. **Shed tail**: once per mission, drop the last 3 body pieces. They stay as a wall for 5 moves. Saves you from boxing yourself in.
4. **Save points (floppy icons)**: touch one, and a death sends you back there instead of to the start.
5. **Combo**: eat sparks on back-to-back moves, and the bonus grows (x2, x3). Shown, never forced.
6. **Move budget bonus**: finish under the shortest route + 5 for a gold floppy (uses the par numbers we just fixed).

---

## 4. Feel and motion (game feel)

All numbers become named settings in FEEL.json.

| Moment | What you see | Numbers |
|---|---|---|
| Each move | Sip slides square to square, head leans into the turn | 110 ms slide, ease-out |
| Turn | Head squashes 10% sideways | 80 ms |
| Eat a spark | Spark pops into 6 pixels, body piece bulges down the snake like a gulp | pop 120 ms, gulp travels 40 ms per piece |
| Bomb tick | Bomb pulses on every move; at 1 the screen edges pulse red | pulse 150 ms |
| Bomb blast | 3-frame freeze, screen shake, + shaped flash, scorch marks stay | freeze 50 ms, shake fades in 300 ms |
| Death | Freeze, Sip's pieces fall apart one by one, cause shown ("bombed", "bit your tail") | freeze 80 ms, 30 ms per piece |
| Portal | Swirl on entry, pop on exit, short whoosh | 200 ms |
| Door/key | Key flies to the door, door slides open | 250 ms |
| Win | Sip curls into the floppy, disk clicks, stars drop in one by one | stars 150 ms apart |
| Camera | On big maps it eases toward Sip, never snaps | 0.15 smoothing |
| Menus | Buttons press down within 80 ms, screens slide 200 ms | |

**Reduced motion setting** (from the device): no shake, no flashes, slides become fades.

---

## 5. Music (all original, made in code with Web Audio)

No downloaded songs: the music is written note by note in code, so it's 100% ours.

| Track | Where | Feel |
|---|---|---|
| "Boot Up" | Title screen | Warm 90s PC beeps, slow |
| "Homework" | Act I | Bouncy chiptune, 100 BPM |
| "Folders" | Act II | Fuller, bass line added, 112 BPM |
| "Glitch" | Act III | Minor key, faster (124 BPM), crackle layer |
| "The Last Save" | Final mission + ending | The title melody, slow and soft |

**Smart music:**
- A drum layer fades in when a glitch or bomb is close.
- Music ducks (goes quieter) for 300 ms on big sound effects.
- In Act III the tempo goes up a little as the clock nears midnight.

Music starts only after the first tap. Separate volume for music and sound, and a mute button.

---

## 6. Sound effects list

Must have: move tick (3 versions so it doesn't repeat), turn, eat spark, last spark (rising chime), key, door open, portal in/out, bomb tick, bomb last tick, explosion, defuse, die, win, menu select, menu back.

Nice: firewall hum on/off, pop-up ad "ding", copycat footsteps, sleeper wake, combo rising notes, undo rewind sound, modem screech on the Dial-Up mission.

---

## 7. Extra game ideas (later, after the core is fun)

1. **Daily Floppy**: one new mission a day from a date seed, always proven winnable by the solver.
2. **Ghost race**: a faint Sip replays your best route.
3. **Level editor**: build your own floppy, share it as a short code.
4. **Memory album**: every finished mission unlocks its memory picture (the photo, the essay, the treehouse...) in a scrapbook.
5. **Hard mode**: same maps, bombs start 2 lower, glitch moves every move.

---

## 8. Build order (one step = one pull request, under ~400 lines each)

1. Forward-only rule + clear death warning + Undo
2. Bomb + Defuse (rules, tests, 2 new missions)
3. Feel pass: slides, squash, gulp, shake, freeze, death animation (+ FEEL.json)
4. Sound effects (full must-have list)
5. Music: 5 tracks + smart layers + volume settings
6. Firewall + Copycat worm + 2 missions each
7. Menu motion + win screen + memory album
8. Daily Floppy (optional)

Each step: rules get tests, every mission must still be proven winnable, browser check passes.

---

## 9. Decisions I need from you

1. **Forward-only:** DECIDED: A, one square per press, turn-based puzzle (Paul's call). Story 2 is in STORY-2-PLAN.md.
2. **Hitting your body:** end the run (today), or just block the move (the press does nothing)?
3. **Bomb blast (shared by both stories):** + shape, 2 squares each way (my pick, used in both plans), or a 3x3 square?
4. **Which enemies** from the table go in first? My pick: Bomb, Firewall, Copycat worm.
