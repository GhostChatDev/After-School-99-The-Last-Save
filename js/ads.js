/* Opt-in Rewarded Ad adapter & era-themed spot.
   - Uses an external ad SDK hook (window.AfterSchoolAds.requestRewardedAd) if present.
   - Otherwise shows a short era-themed sponsor break ("1999 COMPUTER CLUB" or "2004 FC-04 NETWORK").
   - Mutes audio before starting and restores the player's sound setting on finish or cancel.
   - Awards the reward ONLY when the completed callback fires. */
(function (root) {
  'use strict';
  const SPOTS_99 = [
    { head: '1999 COMPUTER CLUB SPONSOR', title: 'FLOPPY MART · 10-PACK 3.5" DISKS', line: 'Format-ready HD disks for every after-school backup. Keep your saves safe!' },
    { head: '1999 COMPUTER CLUB SPONSOR', title: 'TURBO CRT POLISH · ZERO STATIC', line: 'Wipe away dust bunnies before they eat your homework.' }
  ];
  const SPOTS_04 = [
    { head: '2004 FC-04 POCKET NETWORK', title: 'LINK CABLE PRO · FAST SYNC', line: 'Trade hall passes and high scores between classes in seconds.' },
    { head: '2004 FC-04 POCKET NETWORK', title: 'BACKLIT CLIP-ON LAMP', line: 'Play under the library desk without the Hall Monitor spotting you.' }
  ];

  function pickSpot(era04, placement) {
    const list = era04 ? SPOTS_04 : SPOTS_99;
    const idx = placement === 'double' ? 1 : 0;
    return list[idx % list.length];
  }

  // Show an opt-in rewarded ad.
  // opts: { placement, era04, ui, audio, getSound, reduceMotion, durationMs, onComplete, onCancel }
  function showRewardedAd(opts) {
    const o = opts || {};
    const wasSound = o.getSound ? !!o.getSound() : false;
    if (o.audio && wasSound) o.audio.setEnabled(false);
    let finished = false;
    function restoreAudio() {
      if (o.audio && wasSound) o.audio.setEnabled(true);
    }
    function complete() {
      if (finished) return;
      finished = true;
      restoreAudio();
      if (o.onComplete) o.onComplete();
    }
    function cancel(reason) {
      if (finished) return;
      finished = true;
      restoreAudio();
      if (o.onCancel) o.onCancel(reason || 'Ad skipped: no reward.');
    }

    // External SDK hook if configured by a publisher (e.g. Poki / CrazyGames / AdSense H5 Games).
    const ext = root.AfterSchoolAds && typeof root.AfterSchoolAds.requestRewardedAd === 'function'
      ? root.AfterSchoolAds.requestRewardedAd
      : null;
    if (ext) {
      try {
        ext({ placement: o.placement || 'reward', onComplete: complete, onCancel: cancel });
        return;
      } catch (_) {
        cancel('Ad unavailable right now.');
        return;
      }
    }

    // Built-in era-themed sponsor break inside #ui.
    const ui = o.ui;
    if (!ui) { complete(); return; }
    const spot = pickSpot(!!o.era04, o.placement);
    const totalMs = typeof o.durationMs === 'number' ? o.durationMs : (o.reduceMotion ? 300 : 1800);
    const stepMs = 100;
    let elapsed = 0;

    ui.innerHTML = '';
    ui.hidden = false;
    const box = ui.ownerDocument.createElement('div');
    box.className = 'panel ad-panel';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', spot.head);

    const h2 = ui.ownerDocument.createElement('h2');
    h2.textContent = spot.head;
    box.appendChild(h2);

    const body = ui.ownerDocument.createElement('div');
    body.className = 'panel-text';
    const p1 = ui.ownerDocument.createElement('p');
    p1.textContent = spot.title;
    const p2 = ui.ownerDocument.createElement('p');
    p2.textContent = spot.line;
    const timerLine = ui.ownerDocument.createElement('p');
    timerLine.className = 'ad-timer';
    timerLine.textContent = 'Sponsor break · ' + Math.ceil((totalMs - elapsed) / 1000) + 's';
    body.appendChild(p1);
    body.appendChild(p2);
    body.appendChild(timerLine);
    box.appendChild(body);

    const bar = ui.ownerDocument.createElement('div');
    bar.className = 'level-bar ad-bar';
    const fill = ui.ownerDocument.createElement('i');
    fill.style.width = '0%';
    bar.appendChild(fill);
    box.appendChild(bar);

    const actions = ui.ownerDocument.createElement('div');
    actions.className = 'panel-actions';
    const claimBtn = ui.ownerDocument.createElement('button');
    claimBtn.type = 'button';
    claimBtn.className = 'primary selected';
    claimBtn.disabled = totalMs > 0;
    claimBtn.textContent = totalMs > 0 ? 'WAIT ' + Math.ceil(totalMs / 1000) + 'S…' : 'CLAIM REWARD';

    const cancelBtn = ui.ownerDocument.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = 'CANCEL';

    let iv = null;
    function clearTimer() { if (iv) { clearInterval(iv); iv = null; } }

    claimBtn.addEventListener('click', function () {
      if (claimBtn.disabled) return;
      clearTimer();
      complete();
    });
    cancelBtn.addEventListener('click', function () {
      clearTimer();
      cancel('Sponsor break cancelled: no reward.');
    });

    actions.appendChild(claimBtn);
    actions.appendChild(cancelBtn);
    box.appendChild(actions);
    ui.appendChild(box);

    if (totalMs <= 0) {
      fill.style.width = '100%';
      claimBtn.disabled = false;
      claimBtn.textContent = 'CLAIM REWARD';
      claimBtn.focus({ preventScroll: true });
      return;
    }

    iv = setInterval(function () {
      elapsed += stepMs;
      const pct = Math.min(100, Math.round((elapsed / totalMs) * 100));
      fill.style.width = pct + '%';
      const rem = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
      if (elapsed >= totalMs) {
        clearTimer();
        timerLine.textContent = 'Sponsor break complete · reward ready!';
        claimBtn.disabled = false;
        claimBtn.textContent = 'CLAIM REWARD';
        claimBtn.focus({ preventScroll: true });
      } else {
        timerLine.textContent = 'Sponsor break · ' + rem + 's';
        claimBtn.textContent = 'WAIT ' + rem + 'S…';
      }
    }, stepMs);
  }

  const api = { showRewardedAd: showRewardedAd, pickSpot: pickSpot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Ads = api;
})(typeof window !== 'undefined' ? window : globalThis);
