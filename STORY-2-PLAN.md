# Story 2 plan (draft, nothing built yet)

Locked: **one square per press, turn-based puzzle.** Nothing moves until you move. Every mission is proven winnable by the tests.

---

## 1. The story (3 beats)

**SETUP.** Spring 2004. The old floppy turns up in a donation box and gets pushed into the last computer in a school library. Sip wakes up in a network of 30 linked school computers.

**TROUBLE.** On the last day of school, at the final bell, the network wipes every student folder for the summer. Messages from one student, a shy kid who types to the library computer after class every day, are scattered through the folders. Sip has 16 bells to carry them to the floppy.

**TURN.** The messages were never for the library. The kid found the floppy's old label, "SUMMER", and has been writing to it all year, hoping someone inside would answer. Sip saved Story 1's family memories, and now Sip is the one being remembered. On the last bell, the screen types a reply.

**Title (the last line):** *Somebody Wrote Back*
Full name: **AFTER SCHOOL '04: SOMEBODY WROTE BACK**

The opening screen (one screen, skippable):
> APR 2004. 3:05 PM. The floppy wakes in the library computer. 30 machines, one network, one last school day. At the final bell, every folder is wiped. Someone has been leaving messages. Carry them home.

---

## 2. Acts and themes

| Act | Place | Colours | Music | New idea |
|---|---|---|---|---|
| I: THE LIBRARY (missions 1-5) | The library computer, card catalogue, quiet | Beige, dusty green screen, amber text | Soft chiptune with a "page turn" shaker, 96 BPM | Bell timer, lockers, the Hall Monitor |
| II: THE COMPUTER LAB (6-11) | Lab of 30 machines linked by cables | Candy-coloured see-through cases (teal, grape, tangerine), blue screens | Upbeat, a bass line, dial-up chirps, 112 BPM | Network cables, printers, copy machine, bombs, Dice Boxes |
| III: THE LAST BELL (12-16) | Every machine shutting down, hallway clocks | Orange sunset, red alarm, then a calm white ending | Minor key, ticking clock layer that speeds up, 124 BPM | Shutdown waves, the Janitor program, the final reply |

Each act changes the board's tile art, the wall pattern, the spark shape (a book, then a sticky note, then an envelope) and the sound of a step.

---

## 2b. The 2004 look: new theme and new console style

Story 1 is 1999: a beige CRT, a green BIOS boot, scanlines. Story 2 must feel five years newer. All of it is our own design, drawn in code, with no real brands or logos.

### The console: "FC-04 POCKET" (my pick)
A handheld that belongs to the kid, and the game runs inside it.
- **Shell:** see-through candy plastic (teal by default), so you can see the circuit board, screws and a blinking battery light inside. A glossy shine stripe on top.
- **Screen:** a widescreen colour LCD with no scanlines. A faint pixel grid and a little backlight bleed at the edges instead.
- **Buttons:** round, glossy and gel-looking: a D-pad, A and B, plus small START and SELECT pills. On a phone they are the real touch buttons, at least 48 px.
- **Details:** a sticker on the shell that says "SUMMER" in marker, a little charm hanging off the strap, a battery meter that drops as the bells run out.
- **Shell colours** (unlocked with stars, like the faces): teal, grape, tangerine, lime, smoke black.

### The boot screen (replaces the 1999 BIOS)
Not green text: a quick bright logo animation.
1. The screen fades up from black with a soft "bloom" chime.
2. "FC-04 POCKET" slides in with a chrome shine sweep (400 ms).
3. A progress bar fills in rounded blocks: "Loading SIP.EXE".
4. "Memory card: 1 save found... SUMMER". Press any key.

### The 2004 desktop (the menu)
- Rounded, glossy windows with a soft blue-to-green gradient title bar.
- A rolling grass-hill wallpaper drawn in code (our own scene, not a copy of any real wallpaper).
- A taskbar with a big round start button, a clock that counts toward 3:30 PM, and a "bell" icon.
- Icons: "SUMMER, PART 1", "SUMMER, PART 2", "Closet", "Music", "Settings".
- An instant-messenger-style window pops up with the kid's messages (our own chat app, "HallChat"), with a "knock knock" sound.

### Era details for the art
| 1999 (Story 1) | 2004 (Story 2) |
|---|---|
| Beige box, CRT curve, scanlines | See-through plastic, flat LCD, gloss |
| Green or amber text on black | White text on blue-green gradients |
| Chunky 8-bit pixels | Smoother 16-bit pixels, soft shading, small glows |
| BIOS beeps | Chimes, clicky menu "blips", ringtone-style tunes |
| Floppy disk exit | Floppy still the exit (it's Sip's home), but it sits inside a USB card reader |

### Music style shift
Story 1 is square-wave chiptune. Story 2 adds a polyphonic ringtone sound (bright bell tones, a soft bass, a light drum loop). It's still all made live in code, all original.

### Two other console options (if you don't like the handheld)
- **B. School lab flat-screen:** the game is shown on a library monitor with a sticker-covered bezel and a keyboard at the bottom. Calmer, and closer to the story.
- **C. Flip phone:** the game runs on a clamshell phone screen, with a number keypad as the controls. Very 2004, but the screen is small on desktop.

---

## 3. New mechanics (all turn-based)

| # | Mechanic | How it works | Why it's a good puzzle |
|---|---|---|---|
| 1 | **Bell schedule** | A bell counter goes down 1 per move. At 0 the period changes: every hallway door flips (open to closed, closed to open). Then it starts again. | You plan routes around the "time of day". |
| 2 | **Lockers** | One-way doors. You can only go in the arrow's direction. | Forces long routes; your own body becomes the problem. |
| 3 | **Network cables** | Step onto a plug, and Sip rides the cable to the other plug in one move (like a portal, but the cable is visible and enemies can block it). | Readable shortcuts. |
| 4 | **Printer belt** | A paper belt that pushes Sip 1 square along it after each move. | Lines you must enter at the right square. |
| 5 | **Copy machine** | Touch it, and a **mirror copy** of Sip's head appears and moves the opposite way (left is right). Both must reach a spark. The copy fades after 10 moves. | The signature puzzle of Story 2. |
| 6 | **Bombs + Defuse** | From the first plan. The number goes down every move. Defuse it with your head at 3 or more. | Time pressure without real time. |
| 7 | **Dice Box** | From the dice plan: 3 dice, the total picks an effect, one fixed roll per box. | Optional risk, never needed to win. |
| 8 | **Undo** | Back one move, any time, as many times as you like. | Puzzles need it. |
| 9 | **Messages** | Some sparks are **envelopes**: collecting one shows one line of the kid's message at the top of the screen. All 16 lines make the letter. | The story is told through play, not cutscenes. |

---

## 4. New enemies (all move only when you move, never random)

| # | Enemy | Behaviour | Warning sign |
|---|---|---|---|
| 1 | **Hall Monitor** | Patrols a fixed route. If Sip is in a straight line within 3 squares with nothing between, it steps toward Sip. | A torch beam shows its 3-square line of sight |
| 2 | **Cherry Bomb.exe** | A countdown bomb (see Bombs above). Blast is a + shape, 2 squares each way, stopped by walls (the same rule as GAME-PLAN.md; the shape is decision 3 there). | Number on top; the blast area glows at 2 |
| 3 | **Spam Mail** | Moves straight. When it hits a wall it splits into 2 going opposite ways (at most 4 on the board). | An envelope with "!!" on it, the split line shows 1 move before |
| 4 | **Pop-up** | Every 5 moves a window opens on a marked square and blocks it for 3 moves. | Dotted outline 1 move before |
| 5 | **Lag Spike** | A slow cloud. Any enemy inside it skips every other move. Helpful if you use it well. | Grey static ring |
| 6 | **Detention Bot** | Copies your exact path, 6 moves behind you. Its body is a wall. | Ghost trail of your path |
| 7 | **The Janitor** (Act III) | A big program that sweeps one whole row or column each bell, deleting what's there. | The row flashes yellow 2 moves before |

Every new enemy gets an intro mission where it's alone and easy to read, then a mission where it's mixed with others.

---

## 5. The 16 missions

| # | Name | New thing | Message line |
|---|---|---|---|
| 1 | Overdue Books | Moving, sparks (books) | "hi. is anyone in there?" |
| 2 | Quiet Please | Hall Monitor | "the label says SUMMER. me too." |
| 3 | The Card Catalogue | Lockers | "i sit here after school because the bus is late" |
| 4 | Fourth Period | Bell schedule | "nobody else uses this computer" |
| 5 | Late Pass | Bell + Hall Monitor + lockers | "if you can read this, blink the cursor" |
| 6 | The Lab Opens | Network cables | "the cursor blinked. i think." |
| 7 | Print Queue | Printer belt | "i printed this so i don't forget it" |
| 8 | Cherry Bomb | Bombs + Defuse | "today was bad. ok, it was fine." |
| 9 | Copy That | Copy machine | "i wish there were two of me sometimes" |
| 10 | You've Got Spam | Spam Mail + first Dice Box | "my brother says computers can't talk" |
| 11 | Lab Lockdown | Everything from Act II | "are you scared of summer?" |
| 12 | Countdown to 3:30 | Janitor sweeps, louder clock | "they wipe everything on the last day" |
| 13 | Detention | Detention Bot | "i'm saving you on a new disk tomorrow" |
| 14 | Lost & Found | Pop-ups + bombs | "if it doesn't work, thanks anyway" |
| 15 | Last Period | Every mechanic, the biggest map | "the bell is ringing" |
| 16 | Somebody Wrote Back | Sip writes the reply: the last sparks spell it out | (the screen types Sip's reply) |

Ending (one screen): the kid's new disk clicks in. The label says **"SUMMER, PART 2."** Sip's ribbon curls on the screen, like Story 1's screensaver.

---

## 6. Feel, motion and sound for Story 2

- The bell: the whole board shakes a little (trauma 0.3), doors slam in a 120 ms wave from left to right, plus a school bell "brrring".
- Lockers clank; the printer belt whirs on each push; a cable ride is a fast zip with a modem chirp.
- The copy machine: a bright scan line passes over Sip (200 ms), then the mirror head pops out.
- Envelope pickup: the envelope flips open, and the message line types out at the top (25 ms per letter, skip with any key).
- Act III: the clock layer in the music ticks faster as the bells run out.
- Reduced motion on: no shake, a door flip becomes a fade.

---

## 7. How it fits in the game

- The desktop gets a second icon, **"SUMMER, PART 2"**, unlocked after Story 1's ending (or from the start: your choice).
- Stars, the closet (faces) and settings carry over.
- The new rules (bell, lockers, cables, belts, copy machine, bombs) go into the same rules file with tests, so both stories share one engine.

---

## 8. Build order (one step = one pull request, about 400 lines at most)

1. Story 1 step 1: Undo + clear death warning (from the first plan)
2. Bombs + Defuse (shared by both stories)
3. Story 2 shell: the 2004 console frame, the boot screen, the 2004 desktop, the opening screen, the Act I theme, missions 1-2 + Hall Monitor
4. Lockers + bell schedule + missions 3-5
5. Cables + printer belts + missions 6-7
6. Copy machine + mission 9 (the hardest rule, so it gets its own step)
7. Spam Mail, Pop-up, Detention Bot, the Janitor + missions 8, 10-14
8. Dice Boxes (from the dice plan)
9. Missions 15-16, the message letter, the ending, music for the 3 acts
10. Polish: feel numbers, sound list, phone layout

---

## 9. Decisions for you

1. **The title:** "After School '04: Somebody Wrote Back". Keep it?
2. **Unlock:** Story 2 after finishing Story 1 (my pick: the ending lands better), or open from the start?
3. **Copy machine:** mirror copy (left is right, my pick) or a copy that moves the same way as Sip?
4. **First new enemy:** Hall Monitor (my pick) or Cherry Bomb?
5. **Console style:** A. FC-04 POCKET handheld (my pick), B. school lab flat-screen, or C. flip phone?
6. **Story 1 look:** keep the 1999 CRT for Story 1 (my pick: both eras side by side), or move the whole game to the 2004 look?
