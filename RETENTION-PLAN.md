# Retention plan: the first 5 minutes of Story 1 (draft, nothing built yet)

Goal: a new player gets a reward in their first 60 seconds, always has a next goal on
screen, and reaches the "one more mission" loop before minute 5. Everything here is
earned by playing. Nothing is sold for money, no casino look, no loot boxes.

Built on what already exists (no new systems where an old one fits):
- Bytes per clear: `missionBytes` = 10 base + 2 per spark + 10 perfect + 20 first clear, × Byte Boost (js/progress.js).
- First upgrade costs 60 Bytes (`PRICES[0]`), so 1-2 missions buy it.
- 5 rewarded-ad slots per day (`DAILY_AD_CAP`), Continue = ad or 40 Bytes, 2x Bytes claim, Bonus Dice roll (js/progress.js, js/ads.js).
- Three Dice of Fortune: one roll per act trigger, safe table, first Act I roll floored to "+1 level to every power" (js/progress.js `rollFor`, floor 'all').
- Skins: Mint 200 Bytes, Dotted Trail 150; faces from 3 stars (js/skins.js, js/shop.js).
- `nextGoal(p)` already shows the cheapest upgrade you can't afford yet after each clear.

## 1. The welcome gift (minute 0)

One screen after the story text, once per save (a `gifted` flag in progress, saved):

    WELCOME TO THE COMPUTER CLUB
    ◆ 100 Bytes        (enough to see the shop is real)
    ⏭ 5 SKIP PASSES    (claim any ad reward instantly, no sponsor break)
    ↩ +3 Undo stock    (so the first mistake is never fatal)
    [CLAIM & PLAY]

Why these numbers:
- 100 Bytes: first upgrade (60) is affordable after ONE mission clear (~40-50 Bytes).
  The player levels a power in minute 2, not minute 20.
- +3 Undo stock: B shows "UNDO ×4" on mission 1 (level 1 + 3). New players experiment
  instead of fearing death; the stock runs out naturally and the shop becomes the refill.
- One tap to claim, then straight into mission 1. No shop tour, no tutorial wall.

## 2. The 5 Skip Passes (your "skip ads 5x")

A new counter `skipPasses` in progress (max 9 to stop hoarding). Where an ad button
appears (Continue, 2x Bytes, Undo pack, Bonus Dice), a second button shows:

    [WATCH SPONSOR (1.8s)]   [⏭ SKIP ×5]

- Tapping SKIP spends one pass and grants exactly the ad reward, instantly. It does NOT
  use a daily ad slot (the pass replaces the watch; the 5/day cap still guards real ads).
- Rules live in js/progress.js as `useSkipPass(p, reward)` — pure, tested: never below 0,
  never grants twice, and every reward path (continue, double, undo pack, reroll) goes
  through the same function so a pass can't duplicate a prize.
- Refill: +1 pass per act clear (max 3 per story), +1 from the daily quest. Never sold.
- Why it hooks: the first 5 rewards are friction-free, so the player learns what ads pay
  (2x Bytes feels great) before ever waiting. When passes run out, the sponsor break is
  a known 1.8s trade, not a surprise wall.

## 3. First dice after mission 1, not after Act I (your earlier note)

Today the first roll fires when Act I is finished (mission 4). Move the first trigger to
**mission 1 clear** with the same floor 'all': every power +1 level guaranteed. Minute ~2,
the player watches three dice land and every power levels up at once. The Act I trigger
stays as a second, normal roll. Triggers are per-save flags already (`rolled`), so old
saves keep their earned rolls; a new key 'boot' is added, not renamed.

## 4. Minute-by-minute: the first session

| Time | What happens | Reward |
|---|---|---|
| 0:00 | Story screen (skippable), welcome gift | 100 ◆, 5 ⏭, +3 ↩ |
| 0:20 | Mission 1 "Boot Sector": short, no enemies, 3 sparks | ~46 ◆ first clear |
| 1:00 | Clear screen: NEXT MISSION is the big button (one tap, no menu) | next goal line: "Undo Lv 2 at ◆ 60: you have 146" |
| 1:10 | THREE DICE (floored) | every power +1, fanfare |
| 1:30 | Player opens Upgrades, buys Undo Lv 2 (or Antivirus Lv 2) | first real choice |
| 2:00 | Mission 2-3, first enemy, first death maybe | Continue offer: SKIP pass = free revive |
| 3:30 | 3 missions cleared → first quest done (see §5) | +50 ◆ and +1 ⏭ |
| 4:30 | ~250 ◆ total: Mint skin (200) or 2 more upgrades | first cosmetic, visible on Sip |
| 5:00 | Act I finish line in sight (1 mission away), dice #2 waiting | "one more" |

Design rules that keep time invisible:
- **Never a dead end:** clear screen leads with NEXT MISSION; death screen leads with
  RETRY (or SKIP revive). Menus are secondary buttons.
- **Every screen shows the next goal** (`nextGoal`): a number the player can almost reach.
- **Fast loop:** a mission is 30-90 seconds; restart is one tap; no loading, no confirm.

## 5. Streaks and first quests (small, tested rules)

- **Clear streak:** consecutive mission clears without a death: +10% Bytes per streak
  step, capped +50%, shown as "STREAK ×3" on the HUD. A death resets it (Continue keeps
  it: you paid). Pure function `streakBonus(n)` in js/progress.js.
- **3 starter quests** (one-time, saved flags, toast + Bytes when done):
  1. "Boot Up": clear your first mission → +50 ◆, +1 ⏭
  2. "Tinkerer": buy any upgrade → +30 ◆
  3. "Fresh Look": equip any skin or face → +40 ◆
  These teach the three loops (play → upgrade → dress) inside the first 5 minutes.
- **Daily bonus (later step):** first clear of the day +25 ◆ and +1 ⏭ (uses `todayKey`).

## 6. Honest limits (so it stays fair)

- Skip passes and gifts are one-time or earned; a refresh never re-grants them (flags saved).
- The streak rewards planning, not spending; no reward is random except the dice, whose
  odds are printed before rolling and whose worst case is "nothing", never a loss.
- No timers that punish leaving, no energy system, no FOMO countdowns.

## 7. Build order (each = one session / one pull request)

1. **js/progress.js + tests:** `skipPasses`, `gifted`, `useSkipPass`, `welcomeGift`,
   `streakBonus`, starter-quest flags. Pure rules first, all tested.
2. **js/game.js:** welcome gift screen, SKIP buttons on the four ad paths, gift on new save.
3. **Dice trigger 'boot'** after mission 1 + clear-screen NEXT MISSION button + streak HUD.
4. **Quests:** toasts, a QUESTS panel in the menu, daily bonus.
5. **Tune from play:** watch where a real first session stalls; change one number at a time
   and log it in BUILD-LOG.md.

## 8. Decisions for Paul

1. Welcome gift numbers OK (100 ◆ / 5 ⏭ / +3 ↩), or richer?
2. First dice after mission 1 — confirm (you hinted this earlier; Act I keeps a second roll).
3. Skip pass refill: +1 per act clear and +1 per daily quest — OK, or earn them another way?
4. Streak cap +50% Bytes — OK, or should streaks give Undo stock instead?
5. Build steps 1-3 as the next session?
