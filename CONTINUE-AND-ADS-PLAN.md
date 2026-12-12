# Continue, Try Again & Rewarded-Ad Claims Plan (draft — nothing built yet)

Goal: let players **Continue right from the mistake** when Sip loses the signal, or **claim extra progression** (Bytes or a Dice reroll) by watching a short optional ad — while keeping **TRY AGAIN 100% free and instant** and keeping every mission's 3-star puzzle rating completely fair.

---

## 1. Where the game stands today (read in `js/game.js` and `js/progress.js`)

- **On loss (`over()` at `js/game.js:677`):** the `SIGNAL LOST` panel shows two buttons: `TRY AGAIN` (restarts the mission from step 0) and `MENU`. Even if Sip was 1 square away from the floppy after 35 steps, a single bump with 0 Undo charges forces a full restart.
- **On win (`clear()` at `js/game.js:686`):** the `MISSION CLEAR` panel awards Stars (`2 + sparks + route bonus`), Bytes (`missionBytes`: 10 base + 2/spark + 10 perfect + 20 first clear, times Byte Boost), and at the end of an Act opens the `THREE DICE OF FORTUNE` (`dice()` at `js/game.js:735`).
- **The hook gap:** losing near the end of a long board is the #1 moment players quit; clearing a mission when you are 20 Bytes short of an upgrade is the #2 moment they wish they could boost their payout.

---

## 2. Four distinct options (Idea Partner comparison)

| Option | A. Rescue Continue Only | B. Rescue + Double Bytes Claim | C. Rescue + Double Bytes + Second-Chance Dice (Recommended) | D. Energy / Lives Timer Gate (Avoid) |
|---|---|---|---|---|
| **When Sip dies (`SIGNAL LOST`)** | `CONTINUE (WATCH AD)`: rewinds the fatal step + gives **+1 Antivirus shield** (1 Continue per mission attempt). `TRY AGAIN` stays free. | Same as A. | Same as A, OR spend **40 Bytes** if the player prefers not to watch an ad. | Players have 5 Hearts; when out, must wait 20 min or watch an ad to `TRY AGAIN`. |
| **When Sip wins (`MISSION CLEAR`)** | Normal Bytes only. | Adds `CLAIM 2× BYTES (WATCH AD)` right next to `NEXT MISSION`. | Same as B (+100% bonus Bytes on the mission payout). | Normal Bytes. |
| **On `THREE DICE OF FORTUNE`** | 1 roll only. | 1 roll only. | If the roll lands low (3–8), offers **1 optional `REROLL DICE (WATCH AD)`** per Act trigger. | 1 roll only. |
| **Fairness & retention** | Great safety net, low reward hook. | Strong progression speed-up for Skins & Upgrades. | **Best of all worlds:** saves near-wins, speeds up the grind, makes the Dice feel generous, and offers a Bytes fallback. | **Hurts 5-minute retention:** punishing `TRY AGAIN` makes players close the tab. |

### Why Option C is the strongest path
1. **Who it's for:** players on phones or browsers who get caught one step from the floppy disk on a tricky board, or players grinding toward their next Undo/Antivirus level or Skin.
2. **Problem it solves:** turns the worst frustration point (`SIGNAL LOST` on step 30) into a relief moment (`CONTINUE FROM LAST STEP`), and gives players who want faster progression an opt-in 2× Bytes button on `MISSION CLEAR`.
3. **Simplest first version:**
   - Pure rules in `js/progress.js` (caps, rewind state, 40-Byte Continue deduction, 2× claim math, bonus dice roll) and UI/timer adapter in `js/ads.js`.
   - 5-second in-world **"'99 Shareware TV / '04 Pocket Sponsor Break"** overlay in `js/ads.js` when no external ad SDK is configured, so the feature works offline, in tests, and on GitHub Pages today, while exposing a one-line `window.EXTERNAL_AD_PROVIDER` hook for real ad networks later.
4. **Weak spots & risks (and how we fix them):**
   - *Risk 1: Buying 3-star ratings with Continues.* **Fix:** just like `Logic.undo`, a Continue rewinds Sip to the square before the fatal move, increments `undone` steps so `Logic.stepsTaken` still counts the mistake, and caps a continued run at **2 stars max** on that attempt (players can always replay cleanly for 3 stars).
   - *Risk 2: Infinite continues making hazards meaningless.* **Fix:** hard cap of **1 Continue per mission attempt** (and max 5 rewarded ads per day).
   - *Risk 3: Ad blocker or offline failure leaving the button dead.* **Fix:** if an external ad network fails or is blocked, either fall back to the 5-second in-world Sponsor Spot or let the player pay **40 Bytes** for the Continue so the button never breaks.

---

## 3. Exact user flows for Option C

### Flow 1 — `SIGNAL LOST` (Continue vs. Try Again)
When Sip is caught and `prev` (the step before the fatal move) exists:
- **Primary rescue button:** `CONTINUE HERE (WATCH AD)` — plus a second rescue option `CONTINUE HERE (◆ 40)` when `bank.bytes >= 40`.
  - Watching the 5 s spot (or spending 40 Bytes via `PROG.spendContinueBytes(bank, 40)`) restores `state` to `prev` (right before the fatal step), increments `state.undone` so the mistake still counts toward step totals, grants **+1 Antivirus shield** for the rest of the attempt (no extra Undo charges, keeping star fairness intact), and puts the player straight back into `mode = 'play'`.
  - Shown only **once per mission attempt** (`continuedThisRun === false`). On a second death in the same attempt, only `TRY AGAIN` and `MENU` appear.
- **Always-free button:** `TRY AGAIN` — instant restart from step 0, never gated by an ad or timer.
- **Third button:** `MENU` — back to the current story's mission select.

### Flow 2 — `MISSION CLEAR` (2× Bytes Progression Claim)
When Sip clears a mission and earns `+N Bytes`:
- The panel shows the normal buttons (`NEXT MISSION`, `REPLAY`, `MENU`) plus an optional **`CLAIM 2× BYTES (+N ◆ AD)`** button.
- Pressing it plays the reward spot, awards the extra `+N Bytes` once (`claimedDouble === true`, button updates to `2× CLAIMED ✓`), and updates the "next upgrade" hint live if the bonus crosses an upgrade price threshold (e.g., `Undo Lv 2 ready in UPGRADES!`).

### Flow 3 — `THREE DICE OF FORTUNE` (Second-Chance Roll)
After rolling the 3 dice at the end of an Act:
- The first roll stays deterministic (`PROG.rollFor(bank, trigger, floor)`).
- If the player isn't on the guaranteed Act I floor and wants another shot, a **`BONUS ROLL (WATCH AD)`** button appears **once per trigger** (`bank.rerolled[trigger] !== true`).
- The bonus roll uses seed `trigger + '#ad#' + bank.rolls` and **keeps the better of the two rolls** (it never downgrades what the first roll already gave).

### Flow 4 — Daily Supply Drop on the Upgrades Screen (optional extra)
- If a player is a few Bytes short of an upgrade on the `UPGRADES` screen, a **`FREE +35 ◆ SUPPLY DROP (WATCH AD)`** button (up to 2 times per day) lets them top up without replaying a board first.

---

## 4. The Ad Adapter (`js/ads.js`): works now, ready for real networks later

Because the game runs as a static web app on GitHub Pages (and later can be wrapped for Android/iOS/CrazyGames/Poki/AdSense H5), we separate **game rules** from **ad delivery**:

```js
// Clean contract: calls onReward() only when the viewer finishes the spot, or onCancel() if closed early.
window.Ads.showRewarded({
  placement: 'continue' | 'double_bytes' | 'dice_reroll' | 'supply_drop',
  era: story2 ? '2004' : '1999',
  onReward: function () { /* grant continue or bonus Bytes */ },
  onCancel: function () { /* no reward, return cleanly to panel */ }
});
```

- **Default built-in provider (In-World Retro Commercial):**
  - Displays a 5-second skippable/completable CRT or Pocket LCD sponsor card matching the era (e.g., *"1999 TURBO FLOPPY 1.44MB — HOLDS TWO WHOLE SONGS!"* or *"2004 POCKET LINK CABLE — TRADE SPARKS AT RECESS"*).
  - Shows a clear countdown (`REWARD IN 5s… 4s…`), pauses game audio, and unlocks the `CLAIM REWARD ✓` button at `0s` (or lets the player press `CANCEL` at any time with no reward).
  - In automated browser tests (`navigator.webdriver` or reduced-motion test hook), the countdown resolves in `150 ms` so CI tests can verify the full claim flow deterministically.
- **Plugging in a real ad SDK later:** if `window.EXTERNAL_AD_PROVIDER` is defined (Google AdPlacement API, Poki `rewardedBreak`, CrazyGames `requestAd('rewarded')`, or Capacitor AdMob on Android/iOS), `window.Ads.showRewarded` delegates to it first and only falls back to the in-world spot if unavailable.

---

## 5. Studio Fair-Money & Safety Rules (Handbook Rule 8)

1. **Never block `TRY AGAIN`:** restarting a mission from the beginning is always free, instant, and ad-free. No forced interstitials on death.
2. **Star integrity:** using a Continue never buys a 3-star PERFECT ROUTE medal; the undone step still counts and a continued clear is capped at 2 stars until beat cleanly.
3. **Clear caps:**
   - Max **1 Continue per mission attempt**.
   - Max **1 Double-Bytes claim per mission clear**.
   - Max **1 Bonus Roll per Act Dice trigger**.
   - Daily cap of **5 rewarded claims per day** stored in `afterSchool99.progress.v1` so the grind stays about playing the game, not watching spots endlessly.
4. **Honest labels:** every ad button explicitly says `(WATCH AD)` and shows the exact reward (`+N ◆` or `REWIND 1 STEP + 1 SHIELD`) before the player taps it.

---

## 6. Concrete 3-step build order (once you approve)

1. **Step 1 — Pure logic & tests (`js/progress.js` + `tests/continue_ads.test.cjs`):**
   - Add `canContinue(attemptState, bank)`, `applyContinue(logicState, prev)`, `spendContinueBytes(bank, 40)`, `claimDoubleBytes(bank, baseBytes, claimKey)`, `rerollDiceFor(bank, trigger)`, and the daily counter in `js/progress.js`.
   - Add unit tests proving: Continue only works once per attempt, grants +1 Antivirus shield (no extra Undo), 40-Byte Continue deducts 40 Bytes only when `bank.bytes >= 40`, Double Bytes can't be claimed twice for the same clear, Dice reroll never downgrades the prize, and star count stays fair.
2. **Step 2 — In-world Rewarded Ad modal & adapter (`js/ads.js` + CSS):**
   - Build the era-themed 5-second sponsor break modal with keyboard/touch support, `CANCEL` button, `CLAIM REWARD` button, and external SDK hook.
3. **Step 3 — Wire into `SIGNAL LOST`, `MISSION CLEAR`, `DICE`, and `UPGRADES` (`js/game.js`):**
   - Add `CONTINUE HERE (WATCH AD)` / `CONTINUE HERE (◆ 40)` to `over()`.
   - Add `CLAIM 2× BYTES (WATCH AD)` to `clear()`.
   - Add `BONUS ROLL (WATCH AD)` to `dice()`.
   - Run `npm test`, `check_app`, and `check_ci`.

---

## 7. Quick decisions for you before I build it

1. **Which option do you want?**
   - **Option C (Recommended):** Rescue Continue on death + 2× Bytes claim on win + 1 Bonus Dice roll per Act.
   - **Option B:** Rescue Continue + 2× Bytes claim only (leave Dice at 1 roll).
   - **Option A:** Rescue Continue on death only.
2. **Bytes alternative for Continue:** should players also be allowed to spend **40 Bytes** to Continue if they don't want to watch the ad, or **ad-only** for Continue?
3. **Ad provider right now:** start with the **5-second retro 1999/2004 TV commercial spot** (works immediately on your live GitHub Pages site and ready for an ad network later), or do you already have an ad script (AdSense H5 / CrazyGames / Poki / AdMob) you want wired in?
