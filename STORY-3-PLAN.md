# Story 3 plan (draft, nothing built yet)

Story 1 was 1999 (beige family computer). Story 2 is 2004 (the FC-04 POCKET, a school library).
Story 3 jumps to **2009** with a new place, a new look and **a new way to move**, so it doesn't feel like more of the same.

Kept from Stories 1 and 2: one move per press, nothing moves until you move, every board proven winnable by a test, the D-pad + A/B + SELECT/PAUSE layout, Undo on B, stars for few moves.

---

## 1. Four ideas, side by side

| | A. Cracked Phone, "slide on glass" (my pick) | B. Two Sips, "split screen" | C. Dark Network, "flashlight" | D. Arcade '89, "move to the beat" |
|---|---|---|---|---|
| Year and place | 2009, a cracked slider phone in a repair shop | 2014, a cloud server with two mirrored halves | 2007, a power cut at a gaming café | 1989, back in time inside an arcade cabinet |
| New rule | Each press **slides Sip until something stops it**. The tail you leave becomes your brake. | One press moves **two Sips** at once: the second one mirrors you (left is right). | You only see 2 squares around Sip's head. The trail stays lit for a few moves. | Sip only moves on the beat; a missed beat wastes a move. |
| Why it's fun | Every move is a small plan: "if I slide here, where do I stop?" Short, clever boards. | Big "aha" moments when both land at once | Spooky and tense | Exciting music game |
| Risk | Boards need care (the solver checks them) | Hard for new players, small screens get busy | Frustrating when you can't see why you died (breaks our "you can see why" rule) | Needs reflexes: breaks "nothing moves until you move" and is hard on a touch screen |
| Reuses our code | Grid, solver, Undo, enemies, portals | Grid, solver | Grid, the drawing changes a lot | Little |

**My pick: A, Cracked Phone.** It feels new in the first 5 seconds, stays turn-based and fair, works with one thumb on a phone, and the solver can still prove every board. B could come back later as a few bonus boards ("Twin Glass") if you like it.

---

## 2. The story (3 beats)

**SETUP.** Summer 2009. The SUMMER save was copied onto a teenager's first slide-out phone. Now the phone lies cracked on a repair shop counter, and Sip wakes up inside the broken glass.

**TROUBLE.** A paper tag on the phone says "WIPE AT CLOSING, 6 PM". The cracks have turned the screen into slippery glass: Sip can't stop where it wants and slides until something stops it. Before 6 PM Sip has to slide every photo into the memory card.

**TURN.** The photos show the family from the 1999 computer. The phone belongs to the little kid from those old pictures, now grown up. The tag was never a death sentence: she's paying for the repair with her own savings, because the glowing ribbon game is on it. Her note on the counter says it in two words:

**Title (the last line):** *Worth Fixing*
Full name: **AFTER SCHOOL '09: WORTH FIXING**

The opening screen (one screen, skippable with any key or a tap):
> JUL 2009. 4:10 PM. A cracked phone on a repair shop counter. A tag says: WIPE AT CLOSING, 6 PM. The glass is broken and slippery. Slide the photos home.

---

## 3. The new rule: Slide

- Press a direction: Sip **slides** square by square until the next square is a wall, Sip's own body, an enemy or a **grip pad**. Then it stops.
- Sparks (photos) on the way are eaten; Sip grows as before.
- **Your tail is your brake.** The body you leave behind is a wall you placed yourself, so a smart route plans where to "park".
- **Stars count presses (slides), not squares.** Undo (B) works the same: one slide back, and the undone slide still counts.
- **Fair motion:** a slide is drawn at 14 squares a second with a little stretch, then a squash on the stop (no wait over 300 ms; holding a direction doesn't skip it). With reduced motion: no stretch, just a short fade.
- Dying is clear: a slide that ends in a hazard shows the path it took, in a dotted line, on the game-over card.

---

## 4. New tiles (one new thing every 2-3 missions)

| Map letter | Tile | What it does |
|---|---|---|
| `g` | Grip pad (rubber) | Sip stops on it |
| `=` | Hairline crack | You can slide over it once; then it opens into a hole (a hazard) |
| `/` `\` | Bumper | Turns the slide 90° and keeps going |
| `>` `<` `^` `v` | Arrow tape | Pushes the slide that way when you cross it |
| `c` | Charging pad | Refills the battery (Act III only) |
| `t` / `T` | Portal pair (already in the game) | Come out the other side and keep sliding the same way |

---

## 5. New enemies (all original)

| Letter | Name | How it moves | Warning |
|---|---|---|---|
| `l` | **Lag Ghost** | Moves one square toward Sip only after Sip stops, and only if it saw Sip stop | A dotted outline on the square it will step to |
| `p` | **Pop-up** | Every 3 slides a window opens over a row for 2 slides; sliding into it hurts | The row flickers 1 slide before |
| `d` | **Dead Pixel** | Doesn't move, but stops slides like a wall and kills on touch from the side | Always drawn with a black square and a red X |
| (Act III) | **Battery** | Every slide costs 1 charge; at 0 the screen goes dark. Shown as 5 bars | The last bar blinks |

The old enemies (dust bunny, Hall Monitor, glitch) come back in a few late boards, so returning players feel at home.

---

## 6. Stages: 3 acts, 12 missions

| Act | Place | Colours | Music | New idea |
|---|---|---|---|---|
| I: THE COUNTER (1-4) | The phone's home screen, app icons as walls | Glossy white, sky blue, one coral accent | Light, plucky, 112 BPM | Slide, grip pads, the tail as a brake |
| II: THE GALLERY (5-8) | The photo album, old family pictures as tiles | Warm sepia, honey yellow | Warm keys, 96 BPM | Cracks, bumpers, Lag Ghost |
| III: FACTORY RESET (9-12) | The reset screen, a red progress bar crawling across the top | Black glass, red, then calm white at the end | Ticking layer that speeds up, 124 BPM | Battery, Pop-ups, the final reply |

12 missions (not 16), so it's finished sooner and each board is a strong one. More can come later.
Sparks look like **little photo frames**, and each act changes the step sound (a glass tick, a paper flick, a battery beep).

---

## 7. The 2009 look: the console "FC-09 SLIDE"

All our own design, drawn in code, with no real brands or logos.
- **The shell:** a glossy black slider phone. The screen half sits on top; the bottom half slides out and shows the physical **D-pad, A and B, and the SELECT and PAUSE pills**. Your phone layout from the drawing stays exactly the same, only restyled.
- **The screen:** bright and sharp, with a **crack drawn across one corner**. The crack is also in the game: the boards show it.
- **Boot:** the slider opens with a "click" (200 ms), the logo "FC-09" fades in, then "Searching for memory card... 1 found: SUMMER".
- **The menu:** an icon grid like an old phone home screen (our own icons): "SUMMER 1", "SUMMER 2", "SUMMER 3", "Closet", "Music", "Settings". A signal-bar clock counts toward 6:00 PM.
- **The repair tag:** a paper tag hanging off the phone strap with the time on it, and it changes when the story turns.

---

## 8. Build order (one step = one pull request, under about 400 lines)

1. **Slide rule:** `Logic.slide` + the solver searching by slides, grip pads, the tail as a brake, with tests (stars, Undo, winnable).
2. **Act I:** 4 missions, the opening screen, "Story 3" on the desktop, tests that prove each one winnable.
3. **The FC-09 SLIDE look:** shell, boot, home-screen menu, cracked glass, and the photo-frame sparks.
4. **Act II:** cracks, bumpers, arrow tape, Lag Ghost and 4 missions.
5. **Act III:** battery, Pop-ups, Dead Pixel, 4 missions, the twist and the ending screen.
6. **Sound and polish:** the three step sounds, the three songs, the slide stretch, achievements for Story 3.

Each step gets tests, and the browser check plays a mission.

---

## 9. Decisions for you

1. **Which idea:** A Cracked Phone (my pick), B Two Sips, C Dark Network, or D Arcade '89?
2. **Story:** keep "Worth Fixing" and the link to the Story 1 family (my pick), or a brand new cast?
3. **How many missions:** 12 (my pick) or 16 like Story 1?
4. **Battery in Act III:** a move limit (my pick: tense but fair), or leave it out?
5. **Locked until Story 2 is done** (my pick: something to chase), or open from the start?
