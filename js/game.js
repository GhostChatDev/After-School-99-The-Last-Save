/* AFTER SCHOOL '99: THE LAST SAVE: the game screen (drawing, animation, menus, story, input, saves).
   Rules live in js/logic.js, the campaign and story in js/missions.js, music and sound in js/audio.js.
   Everything is drawn in code on one canvas: no image files, no fonts to download. */
(function () {
  'use strict';
  const SAVE_KEY = 'as99-save-v3';
  const W = 960, H = 576, HUD = 44;
  const M1 = window.Missions, M2 = window.Missions2 || null, LOGIC = window.Logic;
  let M = M1, story2 = false; // Story 2 swaps in its own missions, acts, colours and progress
  // Progress of the story being played: Story 1 keeps its old fields so existing saves still work.
  function prog() { return story2 ? save.s2 : save; }
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- saves: progress, stars, faces and settings survive a refresh ---------- */
  const FACES = [
    { id: 'classic', name: 'Classic Sip', glyph: ':)', cost: 0 },
    { id: 'happy', name: 'After-School Joy', glyph: '^_^', cost: 6 },
    { id: 'cool', name: 'LAN Party Legend', glyph: 'B)', cost: 12 },
    { id: 'wink', name: 'Secret Keeper', glyph: ';)', cost: 18 },
    { id: 'ghost', name: 'Screensaver Ghost', glyph: 'o_o', cost: 26 },
    { id: 'crt', name: 'CRT Glow', glyph: '@_@', cost: 36 }
  ];
  function blankSave() { return { unlocked: 1, stars: 0, face: 'classic', owned: ['classic'], sound: true, crt: false, best: {}, seenOpening: false, done: false, welcomePending: false, s2: { unlocked: 1, best: {} } }; }
  function loadSave() {
    const base = blankSave();
    let hadSave = false, hadProgress = false;
    try {
      hadProgress = !!localStorage.getItem('afterSchool99.progress.v1');
      const data = JSON.parse(localStorage.getItem(SAVE_KEY) || localStorage.getItem('as99-save-v2') || 'null');
      if (data && typeof data === 'object') {
        hadSave = true;
        for (const k in base) if (data[k] !== undefined) base[k] = data[k];
      }
    } catch (_) { /* a broken save starts fresh */ }
    // Only a genuinely new player gets the gift; old saves keep their current balance.
    if (!hadSave && !hadProgress) base.welcomePending = true;
    if (!Array.isArray(base.owned)) base.owned = ['classic'];
    if (base.owned.indexOf('classic') < 0) base.owned.push('classic');
    if (base.owned.indexOf(base.face) < 0) base.face = 'classic';
    base.unlocked = Math.max(1, Math.min(M.missions.length, base.unlocked | 0));
    base.stars = Math.max(0, base.stars | 0);
    if (!base.best || typeof base.best !== 'object') base.best = {};
    if (!base.s2 || typeof base.s2 !== 'object') base.s2 = { unlocked: 1, best: {} };
    if (!base.s2.best || typeof base.s2.best !== 'object') base.s2.best = {};
    base.s2.unlocked = Math.max(1, Math.min(M2 ? M2.missions.length : 1, base.s2.unlocked | 0));
    base.crt = base.crt === true && !reduceMotion; // the CRT effect is off for reduced-motion users
    return base;
  }
  let save = loadSave();
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) { /* private mode: play on */ } }
  // Bytes, power levels and dice rolls live in their own save (js/progress.js).
  const PROG = window.Progress || null;
  function safeStorage() { try { return window.localStorage; } catch (_) { return { getItem: function () { return null; }, setItem: function () {} }; } }
  const progressStorage = safeStorage();
  let bank = PROG ? PROG.load(progressStorage) : null;
  function storeBank() { if (PROG) PROG.save(progressStorage, bank); }
  function needsWelcomeGift() { return save.welcomePending && !!bank && !bank.gifted; }
  function nextSkipClaimId(prefix) { return prefix + ':' + (Object.keys(bank.skipClaims).length + 1); }
  let shields = 0;
  let continuedThisAttempt = false;
  let doubleClaimedThisClear = false;
  // Active skills: Freeze and Phase get 3 uses each per mission, only when equipped.
  let freezeUses = 0, phaseUses = 0;
  function skillOn(id) { return !PROG || !bank || PROG.has(bank, id); }
  const ADS = window.Ads || null;
  function runRewardedAd(placement, onDone, onAbort) {
    if (!ADS || !ADS.showRewardedAd) { if (onDone) onDone(); return; }
    ADS.showRewardedAd({
      placement: placement,
      era04: story2,
      ui: ui,
      audio: audio,
      getSound: function () { return save.sound; },
      reduceMotion: reduceMotion,
      onComplete: onDone,
      onCancel: function (msg) { toast(msg || 'Sponsor break skipped: no reward.'); if (onAbort) onAbort(); }
    });
  }
  // A Skip Pass grants the same reward without an ad or a daily ad slot.
  // rewardId must be unique per claim; grant receives the latest bank and returns it.
  function skipButton(rewardId, label, grant, onSuccess, onFailure) {
    if (!PROG || !bank || bank.skipPasses < 1) return null;
    return ['SKIP ×' + bank.skipPasses + (label ? ' · ' + label : ''), function () {
      let r;
      try {
        r = PROG.useSkipPass(bank, { id: rewardId, grant: grant });
      } catch (_) {
        toast('Reward unavailable: no Skip Pass spent.');
        if (onFailure) onFailure();
        return;
      }
      if (!r.ok) { toast(r.reason); if (onFailure) onFailure(); return; }
      bank = r.p; storeBank(); syncSkins(); sfx('buy');
      toast('Skip Pass used: reward claimed instantly.');
      if (onSuccess) onSuccess();
    }];
  }
  // Sip's skins (js/skins.js): Body and Trail, unlocked with Bytes, player level or achievements.
  const SKN = window.Skins || null;
  let skins = SKN ? SKN.load(safeStorage()) : null;
  function storeSkins() { if (SKN) SKN.save(safeStorage(), skins); }
  function skinCtx() { return { earned: bank ? bank.earned : 0, finished1: !!save.done }; }
  // Unlock every epic/legend skin whose rule is met; returns the names that just unlocked.
  function syncSkins() {
    if (!SKN || !skins) return [];
    const r = SKN.sync(skins, skinCtx());
    skins = r.s; if (r.fresh.length) storeSkins();
    return r.fresh;
  }

  /* ---------- DOM ---------- */
  const screen = document.getElementById('screen');
  const g = screen.getContext('2d');
  const ui = document.getElementById('ui');
  const toastBox = document.getElementById('toast');
  const soundButton = document.getElementById('soundButton');
  const desktopEl = document.getElementById('desktop');
  const screenWrap = document.querySelector('.screen-wrap');
  const audio = window.Chiptune ? window.Chiptune.create() : null;
  if (audio && !save.sound) audio.setEnabled(false);
  screen.width = W; screen.height = H;
  ui.hidden = false;
  if (soundButton) soundButton.textContent = save.sound ? '♪' : '♪̸';

  let toastTimer = 0;
  function toast(msg) {
    toastBox.textContent = msg;
    toastBox.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastBox.classList.remove('show'); }, 2200);
  }
  const sfx = function (n) { if (audio) audio.sfx(n); };

  /* ---------- palettes: each act has its own monitor colours ---------- */
  const PALETTES = [
    { bg: '#06120c', floor: '#0b1f15', grid: '#103022', wall: '#2f7f4f', wallTop: '#55b97a', wallDark: '#174a2c', glow: '#9fe870', text: '#c8ffd0' },
    { bg: '#140d06', floor: '#21160b', grid: '#2e1f10', wall: '#a86a2c', wallTop: '#e0a050', wallDark: '#5e3812', glow: '#ffc65c', text: '#ffe6b8' },
    { bg: '#12051a', floor: '#1c0a26', grid: '#2a0f37', wall: '#6a3ca8', wallTop: '#9c6ee0', wallDark: '#341a5a', glow: '#ff6ec7', text: '#f6d8ff' }
  ];
  const actIndex = function (i) { return M.acts.reduce(function (a, x, n) { return i >= x.from ? n : a; }, 0); };

  /* ---------- game state ---------- */
  let L = null, state = null, prev = null, missionIndex = 0;
  let hist = []; // states BEFORE each move, oldest first: chained Undo (one charge per step back)
  const HIST_MAX = 64;
  let mode = 'boot'; // boot | title | story | intro | play | over | clear | ending | menu
  let stepAt = 0;          // when the last move happened (for the slide animation)
  const STEP_MS = 120;
  let shake = 0, flash = 0, flashColor = '#fff';
  const particles = [];
  let lastMove = 0;
  // B button power-up: REWIND bursts Pip back up to 3 moves (~90 ms apart) for 1 charge; B again stops it.
  const UNDO_CHARGES = 1;
  const REW_MS = 90;
  let undos = UNDO_CHARGES;
  let rew = { active: false, left: 0 }, rewTimer = 0, rewLabelUntil = 0;
  function drawRewindOverlay(t, tailOnly) {
    if (!reduceMotion) {
      const shift = Math.floor(t / 45) * 37;
      g.fillStyle = 'rgba(255,255,255,0.42)';
      for (let i = 0; i < 5; i++) {
        const y = HUD + 40 + ((i * 97 + shift) % (H - HUD - 60));
        g.fillRect(0, y, W, i % 2 ? 3 : 6);
      }
    }
    // Rewind logo badge: cassette icon with two reels spinning backwards + twin triangles + REW.
    const bx = W - 296, by = HUD + 10;
    g.save(); g.fillStyle = 'rgba(6,8,12,0.95)'; g.fillRect(bx, by, 282, 42);
    g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(bx, by, 282, 42);
    g.strokeRect(bx + 10, by + 9, 50, 24);
    const spin = tailOnly ? 0.4 : t / 18;
    for (let r = 0; r < 2; r++) {
      const cx = bx + 23 + r * 24, cy = by + 21;
      g.beginPath(); g.arc(cx, cy, 7, 0, Math.PI * 2); g.stroke();
      for (let s = 0; s < 3; s++) {
        const a = spin + s * Math.PI * 2 / 3;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6); g.stroke();
      }
    }
    g.fillStyle = '#ffffff';
    for (let k = 0; k < 2; k++) {
      const tx = bx + 74 + k * 22;
      g.beginPath(); g.moveTo(tx + 16, by + 10); g.lineTo(tx, by + 21); g.lineTo(tx + 16, by + 32); g.closePath(); g.fill();
    }
    text('REW', bx + 270, by + 22, 26, '#ffffff', 'right');
    g.restore();
  }
  function stopRewind() {
    if (rew.active) rewLabelUntil = performance.now() + 220;
    rew = { active: false, left: 0 }; clearTimeout(rewTimer); rewTimer = 0;
    if (audio && audio.stopRewindMusic) audio.stopRewindMusic();
  }
  const par = M.par || []; // the shortest winning route per mission (precomputed in js/missions.js)

  /* ---------- drawing helpers ---------- */
  function cellSize() { return Math.floor(Math.min((W - 24) / L.w, (H - HUD - 20) / L.h)); }
  function origin(c) { return [Math.floor((W - c * L.w) / 2), HUD + Math.floor((H - HUD - c * L.h) / 2)]; }
  function text(str, x, y, size, color, align) {
    g.font = 'bold ' + size + 'px "Courier New", monospace';
    g.textAlign = align || 'left';
    g.textBaseline = 'middle';
    g.fillStyle = '#000';
    g.fillText(str, x + 2, y + 2);
    g.fillStyle = color;
    g.fillText(str, x, y);
  }
  function burst(x, y, color, n, speed) {
    if (reduceMotion) n = Math.min(n, 6);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.5 + Math.random()) * (speed || 2.2);
      particles.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 1, color: color, size: 2 + Math.random() * 3 });
    }
  }

  function drawTile(ch, x, y, c, ox, oy, t, pal) {
    const X = ox + x * c, Y = oy + y * c;
    g.fillStyle = pal.floor;
    g.fillRect(X, Y, c, c);
    g.fillStyle = pal.grid;
    g.fillRect(X, Y, c, 1); g.fillRect(X, Y, 1, c);
    if (ch === '#') {
      // A chunky bevelled block, like a 1990s folder icon wall.
      g.fillStyle = pal.wallDark; g.fillRect(X, Y, c, c);
      g.fillStyle = pal.wall; g.fillRect(X + 2, Y + 2, c - 4, c - 6);
      g.fillStyle = pal.wallTop; g.fillRect(X + 2, Y + 2, c - 4, Math.max(3, c / 6));
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X + c / 2 - 1, Y + c / 3, 2, c / 2.5);
      return;
    }
    if (ch === 'x') {
      // A corrupt sector: magenta static that never sits still.
      const n = Math.max(3, Math.floor(c / 7));
      for (let i = 0; i < n * n; i++) {
        if (((i * 7 + Math.floor(t / 90) * 13 + x * 3 + y * 5) % 5) > 1) continue;
        g.fillStyle = (i + Math.floor(t / 120)) % 3 ? '#ff2fa0' : '#8a1d78';
        g.fillRect(X + (i % n) * c / n, Y + Math.floor(i / n) * c / n, c / n, c / n);
      }
      g.strokeStyle = '#ff2fa0'; g.lineWidth = 2; g.strokeRect(X + 3, Y + 3, c - 6, c - 6);
      return;
    }
    if (ch === 'K') {
      const b = Math.sin(t / 250) * 2;
      g.fillStyle = '#ffd76e';
      g.fillRect(X + c * 0.22, Y + c * 0.34 + b, c * 0.26, c * 0.26);
      g.fillRect(X + c * 0.44, Y + c * 0.44 + b, c * 0.36, c * 0.08);
      g.fillRect(X + c * 0.66, Y + c * 0.5 + b, c * 0.06, c * 0.14);
      g.fillStyle = pal.floor; g.fillRect(X + c * 0.29, Y + c * 0.41 + b, c * 0.12, c * 0.12);
      return;
    }
    if (ch === 'D') {
      const open = state && state.hasKey;
      g.fillStyle = open ? 'rgba(201,92,158,.25)' : '#c95c9e';
      g.fillRect(X + 2, Y + 2, c - 4, c - 4);
      if (!open) { g.fillStyle = '#4a1c3c'; g.fillRect(X + c / 2 - c * 0.1, Y + c * 0.35, c * 0.2, c * 0.3); }
      return;
    }
    if (ch === '1' || ch === '2') {
      const r = c * 0.38;
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = ['#8ef', '#4ad', '#2a6'][i];
        g.lineWidth = 2;
        g.beginPath();
        g.arc(X + c / 2, Y + c / 2, r - i * (c / 9) + Math.sin(t / 200 + i) * 1.5, t / 400 + i, t / 400 + i + Math.PI * 1.5);
        g.stroke();
      }
      return;
    }
    if (ch === 'E') {
      // The floppy disk: grey and locked until every spark is in, then it glows.
      const ready = state && state.got >= state.total;
      const p = ready ? (Math.sin(t / 160) + 1) / 2 : 0;
      g.fillStyle = ready ? 'rgba(159,232,112,' + (0.25 + p * 0.35) + ')' : 'transparent';
      g.fillRect(X, Y, c, c);
      g.fillStyle = ready ? '#3b6fd8' : '#555a66';
      g.fillRect(X + c * 0.15, Y + c * 0.15, c * 0.7, c * 0.7);
      g.fillStyle = ready ? '#cfd8ea' : '#8a8f99';
      g.fillRect(X + c * 0.3, Y + c * 0.15, c * 0.38, c * 0.22);
      g.fillStyle = ready ? '#fffdf0' : '#a8acb5';
      g.fillRect(X + c * 0.24, Y + c * 0.5, c * 0.52, c * 0.3);
    }
  }

  function drawSpark(x, y, c, ox, oy, t, i) {
    const X = ox + x * c + c / 2, Y = oy + y * c + c / 2 + Math.sin(t / 280 + i) * c * 0.06;
    const r = c * (0.18 + 0.04 * Math.sin(t / 180 + i * 2));
    g.fillStyle = 'rgba(255,215,110,.25)';
    g.beginPath(); g.arc(X, Y, r * 2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd76e';
    g.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + t / 900, rr = k % 2 ? r * 0.45 : r;
      g.lineTo(X + Math.cos(a) * rr, Y + Math.sin(a) * rr);
    }
    g.closePath(); g.fill();
    g.fillStyle = '#fffbe0'; g.fillRect(X - 1.5, Y - 1.5, 3, 3);
  }

  function drawEnemy(b, c, ox, oy, t, f) {
    const x = ox + (b.px + (b.x - b.px) * f) * c + c / 2, y = oy + (b.py + (b.y - b.py) * f) * c + c / 2;
    if (b.kind === 'glitch') {
      // A knot of red static with two hungry eyes.
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4 + t / 140, r = c * 0.24 + ((i * 37 + Math.floor(t / 60)) % 7) * c * 0.035;
        g.fillStyle = i % 3 ? '#ff3b3b' : '#ffe0e0';
        g.fillRect(x + Math.cos(a) * r - c * 0.08, y + Math.sin(a) * r - c * 0.08, c * 0.16, c * 0.16);
      }
      g.fillStyle = '#2a0000'; g.fillRect(x - c * 0.26, y - c * 0.26, c * 0.52, c * 0.52);
      g.fillStyle = '#fff'; g.fillRect(x - c * 0.14, y - c * 0.08, c * 0.08, c * 0.1); g.fillRect(x + c * 0.06, y - c * 0.08, c * 0.08, c * 0.1);
      return;
    }
    if (b.kind === 'virus') {
      // A little green worm with a wiggling tail.
      for (let i = 3; i >= 0; i--) {
        const wob = Math.sin(t / 120 + i) * c * 0.06;
        g.fillStyle = i ? '#3fae4b' : '#7cf06e';
        g.beginPath(); g.arc(x - b.dx * i * c * 0.15 + wob * b.dy, y - b.dy * i * c * 0.15 + wob * b.dx, c * (0.22 - i * 0.03), 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#062'; g.fillRect(x - c * 0.08, y - c * 0.06, c * 0.05, c * 0.07); g.fillRect(x + c * 0.03, y - c * 0.06, c * 0.05, c * 0.07);
      return;
    }
    if (b.kind === 'monitor') {
      // Hall Monitor: a round guard in a navy cap with a torch. Its beam shows the squares it can see
      // (up to Logic.MONITOR_SIGHT); the beam turns red and the eyes go wide when it has spotted Sip.
      const fx = b.alert ? Math.sign(b.x - b.px) : b.dx, fy = b.alert ? Math.sign(b.y - b.py) : b.dy;
      g.globalAlpha = b.alert ? 0.32 : 0.16;
      g.fillStyle = b.alert ? '#ff5a4a' : '#ffe38a';
      for (let k = 1; k <= LOGIC.MONITOR_SIGHT; k++) {
        const bx = x + fx * k * c, by = y + fy * k * c;
        if ((fx || fy) && LOGIC.cell(L, b.x + fx * k, b.y + fy * k) === '#') break;
        if (fx || fy) g.fillRect(bx - c * 0.4, by - c * 0.4, c * 0.8, c * 0.8);
      }
      g.globalAlpha = 1;
      g.fillStyle = '#e8b06a'; g.beginPath(); g.arc(x, y, c * 0.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#20306a'; g.fillRect(x - c * 0.32, y - c * 0.34, c * 0.64, c * 0.16);
      g.fillStyle = '#ffd23a'; g.fillRect(x - c * 0.05, y - c * 0.32, c * 0.1, c * 0.1);
      g.fillStyle = '#1a1a1a';
      const e = b.alert ? c * 0.09 : c * 0.05;
      g.fillRect(x - c * 0.13, y - c * 0.06, c * 0.07, e); g.fillRect(x + c * 0.06, y - c * 0.06, c * 0.07, e);
      return;
    }
    // Dust bunny: a fluffy grey ball that bounces as it walks.
    const hop = Math.abs(Math.sin(t / 150 + b.x)) * c * 0.08;
    g.fillStyle = '#9aa0a8';
    for (let i = 0; i < 7; i++) { const a = i * 0.9; g.beginPath(); g.arc(x + Math.cos(a) * c * 0.16, y - hop + Math.sin(a) * c * 0.14, c * 0.14, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#d6dae0'; g.beginPath(); g.arc(x, y - hop, c * 0.2, 0, Math.PI * 2); g.fill();
    const blink = (t % 3000) > 2850;
    g.fillStyle = '#20232a';
    g.fillRect(x - c * 0.1, y - hop - c * 0.05, c * 0.06, blink ? 1 : c * 0.08);
    g.fillRect(x + c * 0.05, y - hop - c * 0.05, c * 0.06, blink ? 1 : c * 0.08);
  }

  function drawFace(x, y, r, t) {
    g.save(); g.translate(x, y);
    g.fillStyle = '#06110b'; g.strokeStyle = '#06110b'; g.lineWidth = Math.max(1.5, r / 8);
    const blink = (t % 3400) > 3250;
    const eye = function (dx) { g.fillRect(dx - r * 0.1, -r * 0.35, r * 0.2, blink ? 1.5 : r * 0.3); };
    const id = save.face;
    if (id === 'cool') { g.fillStyle = '#111'; g.fillRect(-r * 0.7, -r * 0.42, r * 1.4, r * 0.34); g.fillStyle = '#06110b'; }
    else if (id === 'wink') { eye(-r * 0.38); g.fillRect(r * 0.28, -r * 0.25, r * 0.24, r * 0.08); }
    else if (id === 'crt') { g.shadowColor = '#8ef'; g.shadowBlur = 6; eye(-r * 0.38); eye(r * 0.38); g.shadowBlur = 0; }
    else { eye(-r * 0.38); eye(r * 0.38); }
    g.beginPath();
    if (id === 'ghost') g.arc(0, r * 0.3, r * 0.22, 0, Math.PI * 2);
    else g.arc(0, r * 0.1, r * 0.4, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
    g.restore();
  }

  function drawPip(c, ox, oy, t, f) {
    const body = state.body, old = prev ? prev.body : body;
    // Each segment slides from where it was to where it is now (portal moves and joins: Logic.pipPose).
    const pose = LOGIC.pipPose(L, old, body, f);
    const pos = pose.pts.map(function (p) { return [ox + p[0] * c + c / 2, oy + p[1] * c + c / 2]; });
    for (let i = pos.length - 1; i >= 0; i--) {
      const w = c * (i === 0 ? 0.44 : 0.36 - Math.min(0.12, i * 0.006));
      const hue = (t / 20 + i * 18) % 360;
      const skinFill = SKN && skins ? SKN.bodyFill(skins.body, i, t) : null;
      g.fillStyle = skinFill || (i === 0 ? '#b8ff9a' : 'hsl(' + (120 + Math.sin(i / 2 + t / 400) * 30) + ',70%,' + (58 - (i % 2) * 8) + '%)');
      if (!skinFill && save.face === 'crt' && i) g.fillStyle = 'hsl(' + hue + ',80%,65%)';
      g.fillRect(pos[i][0] - w, pos[i][1] - w, w * 2, w * 2);
      const mark = SKN && skins ? SKN.trailMark(skins.trail, i, t) : null;
      if (mark && i > 0) {
        const tc = SKN.find(skins.trail).color, ms = mark[2] * c;
        g.save(); g.fillStyle = tc; g.globalAlpha = 0.85;
        g.fillRect(pos[i][0] + mark[0] * c - ms / 2, pos[i][1] + mark[1] * c - ms / 2, ms, ms);
        g.restore();
        g.fillStyle = skinFill || g.fillStyle;
      }
      // Join neighbours, but never across a portal (pose.links is false there).
      if (pose.links[i]) {
        g.fillRect(Math.min(pos[i][0], pos[i + 1][0]) - w * 0.8, Math.min(pos[i][1], pos[i + 1][1]) - w * 0.8,
          Math.abs(pos[i][0] - pos[i + 1][0]) + w * 1.6, Math.abs(pos[i][1] - pos[i + 1][1]) + w * 1.6);
      }
    }
    const headSkin = SKN && skins ? SKN.bodyFill(skins.body, 0, t) : null;
    g.shadowColor = (SKN && skins && SKN.headGlow(skins.body)) || '#9fe870'; g.shadowBlur = 14;
    g.fillStyle = headSkin || '#d4ffbe';
    const hw = c * 0.44;
    g.fillRect(pos[0][0] - hw, pos[0][1] - hw, hw * 2, hw * 2);
    g.shadowBlur = 0;
    drawFace(pos[0][0], pos[0][1], hw, t);
  }

  function drawHud(t, pal) {
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, W, HUD);
    g.fillStyle = pal.glow; g.fillRect(0, HUD - 2, W, 2);
    // One clean line, big enough to read on a phone: mission on the left, the title in the middle
    // (shrunk only if it would touch its neighbours), sparks, key and steps on the right.
    const HUD_SIZE = 24, HUD_PAD = 16, HUD_GAP = 24; // px on the 960-wide canvas
    const left = 'M ' + (missionIndex + 1) + '/' + M.missions.length;
    const keyBit = L.def.map.join('').indexOf('K') >= 0 ? (state.hasKey ? '  KEY ✓' : '  KEY ✗') : '';
    const right = '✦ ' + state.got + '/' + state.total + keyBit + '  ' + LOGIC.stepsTaken(state) + ' STEPS';
    g.font = 'bold ' + HUD_SIZE + 'px "Courier New", monospace';
    const lw = g.measureText(left).width, rw = g.measureText(right).width;
    const room = W - 2 * HUD_PAD - 2 * Math.max(lw, rw) - 2 * HUD_GAP;
    const name = L.title.toUpperCase();
    const tw = g.measureText(name).width;
    const tSize = Math.max(12, Math.min(HUD_SIZE, Math.floor(HUD_SIZE * room / tw)));
    text(left, HUD_PAD, HUD / 2, HUD_SIZE, pal.text);
    text(name, W / 2, HUD / 2, tSize, pal.glow, 'center');
    text(right, W - HUD_PAD, HUD / 2, HUD_SIZE, '#ffd76e', 'right');
    // Act III runs against the clock: one step is one second toward 00:00 01/01/2000.
    if (window.Desktop && window.Desktop.isActThree(missionIndex)) {
      const cd = window.Desktop.countdownTo2000(missionIndex, state.moves || 0);
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, HUD, 236, 30);
      g.fillStyle = cd.midnight ? '#ff6b6b' : '#8de0dc'; g.fillRect(0, HUD, 236, 2);
      text('Y2K ' + cd.clock, 12, HUD + 17, 15, cd.midnight ? '#ff6b6b' : '#8de0dc');
      text(cd.date, 228, HUD + 17, 13, '#b9afd0', 'right');
    }
    if (state.events.indexOf('near') >= 0 || nearGlitch()) {
      if (Math.floor(t / 250) % 2) text('! GLITCH NEAR !', W / 2, HUD + 18, 14, '#ff5a5a', 'center');
    }
    const status = [];
    if ((state.frozen || 0) > 0) status.push(['FROZEN ' + state.frozen, '#7fd8ff']);
    if ((state.phase || 0) > 0) status.push(['PHASE ×' + state.phase, '#ff9ad5']);
    if (bank && bank.hard) status.push(['HARD', '#ff6b6b']);
    if (status.length) {
      let rx = W - 12;
      for (let i = status.length - 1; i >= 0; i--) {
        text(status[i][0], rx, HUD + 17, 14, status[i][1], 'right');
        g.font = 'bold 14px "Courier New", monospace';
        rx -= g.measureText(status[i][0]).width + 12;
      }
    }
  }
  function nearGlitch() {
    if (!state) return false;
    const h = state.body[0];
    return state.bugs.some(function (b) { return b.kind === 'glitch' && Math.abs(b.x - h[0]) + Math.abs(b.y - h[1]) <= 2; });
  }

  // Behind the menus: a slow field of 1990s screensaver stars.
  const stars = Array.from({ length: 90 }, function () { return [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random()]; });
  function drawAttract(t) {
    g.fillStyle = '#05060d'; g.fillRect(0, 0, W, H);
    for (const s of stars) {
      s[2] -= 0.004; if (s[2] <= 0.02) { s[0] = Math.random() * 2 - 1; s[1] = Math.random() * 2 - 1; s[2] = 1; }
      const x = W / 2 + s[0] / s[2] * 220, y = H / 2 + s[1] / s[2] * 160, z = (1 - s[2]) * 3;
      g.fillStyle = 'rgba(200,230,255,' + (1 - s[2]) + ')'; g.fillRect(x, y, z, z);
    }
    // Sip curls across the screen, like the old screensaver.
    for (let i = 0; i < 18; i++) {
      const a = t / 900 - i * 0.12;
      const x = W / 2 + Math.cos(a) * 300 + Math.cos(a * 2.3) * 60, y = H / 2 + Math.sin(a * 1.3) * 150;
      g.fillStyle = i ? 'hsl(' + (120 + i * 6) + ',70%,' + (60 - i * 2) + '%)' : '#d4ffbe';
      g.fillRect(x - 9, y - 9, 18, 18);
    }
  }

  function render(t) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!L || mode === 'title' || mode === 'boot' || mode === 'story' || mode === 'ending') { drawAttract(t); return; }
    const pal = (story2 ? M.palettes : PALETTES)[actIndex(missionIndex)];
    const f = reduceMotion ? 1 : Math.min(1, (t - stepAt) / STEP_MS);
    const ease = 1 - Math.pow(1 - f, 3);
    g.fillStyle = pal.bg; g.fillRect(0, 0, W, H);
    if (shake > 0 && !reduceMotion) { g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.86; if (shake < 0.5) shake = 0; }
    const c = cellSize(), o = origin(c);
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) drawTile(LOGIC.shownTile(L, state, x, y), x, y, c, o[0], o[1], t, pal);
    L.frags.forEach(function (p, i) { if (!(state.mask & (1 << i))) drawSpark(p[0], p[1], c, o[0], o[1], t, i); });
    for (const b of state.bugs) drawEnemy(b, c, o[0], o[1], t, mode === 'play' ? ease : 1);
    drawPip(c, o[0], o[1], t, mode === 'play' ? ease : 1);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life -= 0.025;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      g.globalAlpha = p.life; g.fillStyle = p.color; g.fillRect(p.x, p.y, p.size, p.size);
    }
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
    drawHud(t, pal);
    if (rew.active) drawRewindOverlay(t);
    else if (rewLabelUntil > t) drawRewindOverlay(t, true);
    // Act III finale: the Millennium Bug, a short glitch over the same board (never in reduced-motion).
    if (!reduceMotion && window.Desktop && window.Desktop.isMillenniumBug(missionIndex, M.missions) && Math.sin(t / 520) > 0.7) {
      for (let i = 0; i < 5; i++) {
        const y = Math.random() * H, h = 2 + Math.random() * 10;
        g.globalAlpha = 0.35;
        g.fillStyle = ['#8de0dc', '#f29ab2', '#ffd477'][i % 3];
        g.fillRect(Math.random() * 60 - 30, y, W, h);
      }
      g.globalAlpha = 1;
      if (Math.floor(t / 260) % 2) text('MILLENNIUM BUG', W / 2, H - 12, 14, '#ff6b6b', 'center');
    }
    if (flash > 0) { g.globalAlpha = flash; g.fillStyle = flashColor; g.fillRect(0, 0, W, H); g.globalAlpha = 1; flash = Math.max(0, flash - 0.06); }
  }

  /* ---------- panels (title, story, menus) drawn as page elements over the screen ---------- */
  let typing = null;
  function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function panel(title, lines, buttons, opts) {
    stopTyping();
    ui.innerHTML = '';
    const p = el('div', 'panel' + (opts && opts.wide ? ' wide' : ''));
    if (title) p.appendChild(el('h2', '', title));
    const box = el('div', 'panel-text');
    p.appendChild(box);
    if (lines && lines.length) {
      if (opts && opts.type && !reduceMotion) typeLines(box, lines);
      else for (const line of lines) box.appendChild(el('p', '', line));
    }
    if (opts && opts.extra) p.appendChild(opts.extra);
    const row = el('div', 'panel-actions');
    buttons.forEach(function (b, i) {
      const btn = el('button', (i === 0 ? 'primary ' : '') + (i === 0 ? 'selected' : ''), b[0]);
      btn.type = 'button';
      btn.addEventListener('click', function () { sfx('select'); b[1](); });
      row.appendChild(btn);
    });
    p.appendChild(row);
    ui.appendChild(p);
    ui.hidden = false;
  }
  function hidePanel() { stopTyping(); ui.innerHTML = ''; ui.hidden = true; }
  // A tap anywhere on a typing screen shows all its text at once, so no tap is ever ignored.
  ui.addEventListener('pointerup', function (e) {
    if (typing && !(e.target && e.target.closest && e.target.closest('button'))) { stopTyping(); sfx('move'); }
  });
  function typeLines(box, lines) {
    let li = 0, ci = 0, p = el('p', 'typing');
    box.appendChild(p);
    typing = setInterval(function () {
      if (li >= lines.length) { stopTyping(); return; }
      ci++;
      p.textContent = lines[li].slice(0, ci);
      if (ci % 2) sfx('type');
      if (ci >= lines[li].length) { li++; ci = 0; if (li < lines.length) { p.classList.remove('typing'); p = el('p', 'typing'); box.appendChild(p); } }
    }, 28);
    box.dataset.full = JSON.stringify(lines);
  }
  function stopTyping() {
    if (!typing) return;
    clearInterval(typing); typing = null;
    const box = ui.querySelector('.panel-text');
    if (box && box.dataset.full) { box.innerHTML = ''; for (const line of JSON.parse(box.dataset.full)) box.appendChild(el('p', '', line)); }
  }
  // Arrows move the highlight between a panel's buttons; A (or Enter) presses it.
  function panelButtons() { return Array.prototype.slice.call(ui.querySelectorAll('.panel button:not(:disabled)')); }
  function moveHighlight(d) {
    const bs = panelButtons(); if (!bs.length) return false;
    let i = bs.findIndex(function (b) { return b.classList.contains('selected'); });
    bs.forEach(function (b) { b.classList.remove('selected'); });
    i = ((i < 0 ? 0 : i + d) + bs.length) % bs.length;
    bs[i].classList.add('selected'); bs[i].focus({ preventScroll: true });
    sfx('move');
    return true;
  }
  function pressHighlight() {
    if (typing) { stopTyping(); return true; }
    const b = ui.querySelector('.panel button.selected') || panelButtons()[0];
    if (b) { b.click(); return true; }
    return false;
  }

  /* ---------- screens ---------- */
  function boot() {
    mode = 'boot';
    panel('FC-99 TURBO BIOS v1.02', ['Memory test: 65536K OK', 'Detecting drives... C: 2.1 GB', 'Loading SIP.EXE', 'PRESS START'], [['START', start], ['HOW TO PLAY', help]], { type: true });
  }
  function start() {
    sfx('boot');
    if (audio) audio.play('title');
    if (!save.seenOpening) { story(); return; }
    title();
  }
  function startStory1Mission1() {
    story2 = false; M = M1; setEra(false);
    intro(0); play();
  }
  function story() {
    mode = 'story';
    save.seenOpening = true; store();
    const afterStory = function () { if (needsWelcomeGift()) welcomeGift(); else title(); };
    panel('NOV 23, 1999', M.opening, [['BEGIN', afterStory], ['SKIP', title]], { type: true, wide: true });
  }
  function welcomeGift() {
    mode = 'story';
    panel('WELCOME TO THE COMPUTER CLUB', [
      '◆ 100 Bytes', 'SKIP ×5 passes', 'REWIND +3 stock',
      'One gift for this save. Claim it and play.'
    ], [['CLAIM & PLAY', function () {
      const gift = PROG.welcomeGift(bank);
      if (gift.ok) { bank = gift.p; storeBank(); syncSkins(); sfx('buy'); }
      save.welcomePending = false; store();
      startStory1Mission1();
    }]]);
  }
  // Story 2: its one screen of story (BEGIN or SKIP), then its mission list.
  // The console and theme follow the story: FC-99 family computer (1999) or FC-04 POCKET handheld (2004).
  const ERAS = {
    '99': { brand: 'FAMILY COMPUTER', model: 'FC-99 <i>turbo</i>', date: 'NOV 23, 1999', tag: "AS '99" },
    '04': { brand: 'POCKET', model: 'FC-04 <i>pocket</i>', date: 'APR 2004', tag: "AS '04" }
  };
  function setEra(is2004) {
    const e = ERAS[is2004 ? '04' : '99'];
    document.body.classList.toggle('era-04', is2004);
    const brand = document.querySelector('.brand'), model = document.querySelector('.model'), dl = document.getElementById('dateLabel');
    const tag = document.querySelector('.masthead span:nth-child(2)');
    if (brand) brand.textContent = e.brand;
    if (model) model.innerHTML = e.model;
    if (dl) dl.textContent = e.date;
    if (tag) tag.textContent = e.tag;
    const foot = document.querySelector('footer span');
    if (foot) foot.textContent = is2004 ? '3 MISSIONS · ACT I · SPRING 2004' : '16 MISSIONS · 3 ACTS · PRESS A TO START';
    const theme = document.querySelector('meta[name="theme-color"]');
    if (theme) theme.setAttribute('content', is2004 ? '#0d1a2b' : '#151328');
  }
  function storyTwo() {
    if (!M2) return;
    story2 = true; M = M2;
    setEra(true);
    mode = 'boot';
    panel('FC-04 POCKET OS v2.4', ['Wi-Fi: LIBRARY-NET connected', 'Card slot: 1 floppy adapter found', 'Loading SIP.EXE (2004 edition)', 'PRESS START'],
      [['START', storyTwoOpening], ['BACK', title]], { type: true });
  }
  function storyTwoOpening() {
    mode = 'story';
    panel(M2.date + ': ' + M2.subtitle, M2.opening, [['BEGIN', missionsFallback], ['SKIP', missionsFallback]], { type: true, wide: true });
  }
  function title() {
    story2 = false; M = M1;
    setEra(false);
    mode = 'title';
    if (audio) audio.play('title');
    const buttons = [];
    if (needsWelcomeGift()) buttons.push(['CLAIM WELCOME GIFT', welcomeGift]);
    if (save.unlocked > 1 && !save.done) buttons.push(['CONTINUE: MISSION ' + save.unlocked, function () { intro(save.unlocked - 1); }]);
    buttons.push([save.unlocked > 1 ? 'NEW GAME' : 'START', function () { intro(0); }]);
    if (bank) buttons.push(['UPGRADES ◆ ' + bank.bytes, upgrades]);
    if (bank) buttons.push(['SKILLS (' + bank.loadout.length + '/' + PROG.MAX_EQUIPPED + ')', loadoutScreen]);
    if (skins) { syncSkins(); buttons.push(['SKINS ' + (skins.owned.length - 2) + '/' + (SKN.ALL.length - 2), skinScreen]); }
    buttons.push(['DESKTOP (LEVEL SELECT)', desktop]);
    buttons.push(['FACE CLOSET', closet]);
    buttons.push(['THE STORY', story]);
    if (M2) buttons.push(["STORY 2: AFTER SCHOOL '04", storyTwo]);
    panel("AFTER SCHOOL '99", ['THE LAST SAVE', '✦ ' + save.stars + ' stars'], buttons);
  }
  function missions() { if (story2) missionsFallback(); else desktop(); }
  // MENU inside a story: Story 2 goes back to its own mission list (and stays on the FC-04), Story 1 to the title.
  function menu() { if (story2) missionsFallback(); else title(); }
  function closet() {
    const row = el('div', 'closet-row');
    FACES.forEach(function (fc) {
      const own = save.owned.indexOf(fc.id) >= 0;
      const b = el('button', 'closet-card' + (save.face === fc.id ? ' current' : ''));
      b.type = 'button';
      b.appendChild(el('span', 'glyph', fc.glyph));
      b.appendChild(el('span', 'name', fc.name));
      b.appendChild(el('span', 'cost', own ? (save.face === fc.id ? 'WEARING' : 'OWNED') : fc.cost + ' ✦'));
      b.addEventListener('click', function () {
        if (own) { save.face = fc.id; store(); sfx('select'); toast(fc.name + ' on'); closet(); return; }
        if (save.stars < fc.cost) { sfx('back'); toast('Need ' + (fc.cost - save.stars) + ' more stars'); return; }
        save.stars -= fc.cost; save.owned.push(fc.id); save.face = fc.id; store(); sfx('buy'); toast(fc.name + ' unlocked!'); closet();
      });
      row.appendChild(b);
    });
    panel('FACE CLOSET', ['Stars: ✦ ' + save.stars + '. Earn stars by clearing missions in few steps.'], [['BACK', title]], { extra: row });
  }
  /* ---------- the FC-99 OS desktop: the level select ---------- */
  let desktopUI = null;
  function crtWanted() { return !reduceMotion && save.crt === true; }
  function applyCrt() {
    document.body.classList.toggle('crt-on', crtWanted());
  }
  function toggleCrt() {
    if (reduceMotion) { toast('This device asks for less motion: CRT stays off'); applyCrt(); return false; }
    save.crt = !save.crt; store(); applyCrt();
    sfx(save.crt ? 'select' : 'back');
    toast('CRT effect ' + (save.crt ? 'on' : 'off'));
    return save.crt;
  }
  applyCrt();
  // The power-off shrink-to-a-dot when you quit, then the action runs (or runs at once in reduced motion).
  let powering = false;
  function powerOff(done) {
    if (reduceMotion || !crtWanted() || !screenWrap || powering) { done(); return; }
    powering = true;
    sfx('die');
    screenWrap.classList.add('powering-off');
    setTimeout(function () {
      screenWrap.classList.remove('powering-off');
      powering = false;
      done();
    }, 620);
  }
  function buildDesktop() {
    if (desktopUI || !desktopEl || !window.DesktopUI) return desktopUI;
    desktopUI = window.DesktopUI.create({
      root: desktopEl,
      missions: M.missions,
      acts: M.acts,
      getSave: function () { return save; },
      hooks: {
        play: function (i) { if (desktopUI) desktopUI.hide(); sfx('select'); intro(i); },
        // SAVE & EXIT leaves the desktop and goes back to the BIOS: hide it first, or its overlay stays on
        // screen (and swallows arrows/Escape) while the player is on the title or in a mission.
        quit: function () { if (desktopUI) desktopUI.hide(); powerOff(function () { boot(); }); },
        closet: closet,
        story: story,
        toggleCrt: toggleCrt,
        toggleSound: function () { toggleSound(); return save.sound; }
      }
    });
    return desktopUI;
  }
  function desktop() {
    if (!buildDesktop()) { missionsFallback(); return; }
    hidePanel();
    mode = 'title';
    desktopUI.paint();
    desktopUI.show();
  }
  // If the desktop script is missing for any reason, the plain mission grid still works.
  function missionsFallback() {
    mode = 'title';
    const p = prog();
    const grid = el('div', 'mission-grid');
    M.missions.forEach(function (m, i) {
      const b = el('button', i === p.unlocked - 1 ? 'current' : '', (i + 1) + (p.best[i] ? ' ✓' : ''));
      b.type = 'button'; b.title = m.title; b.disabled = i >= p.unlocked;
      b.setAttribute('aria-label', 'Mission ' + (i + 1) + ': ' + m.title + (i >= p.unlocked ? ' (locked)' : ''));
      b.addEventListener('click', function () { sfx('select'); intro(i); });
      grid.appendChild(b);
    });
    panel(story2 ? M.title + ': MISSIONS' : 'MISSIONS', ['Finished missions show ✓. Pick any unlocked one.'], [['BACK', title]], { extra: grid });
  }

  function intro(i) {
    missionIndex = i;
    L = LOGIC.parse(M.missions[i]);
    stopRewind();
    state = LOGIC.newGame(L, { hard: !!(bank && bank.hard) }); prev = null; hist = [];
    undos = UNDO_CHARGES; powerLabel(); shields = 0;
    continuedThisAttempt = false; doubleClaimedThisClear = false;
    // Upgrades: a higher Undo level gives more charges, Antivirus blocks hits. Equipped skills only.
    if (bank) {
      undos = PROG.undoCharges(bank);
      shields = skillOn('shield') ? PROG.shieldCharges(bank) : 0;
      freezeUses = skillOn('freeze') ? PROG.SKILL_USES : 0;
      phaseUses = skillOn('phase') ? PROG.SKILL_USES : 0;
      powerLabel();
    }
    mode = 'intro';
    const act = M.actOf(i);
    const firstOfAct = M.acts.some(function (a) { return a.from === i; });
    if (firstOfAct) sfx('act');
    if (audio) audio.play(audio.songFor(i, M.missions.length));
    const lines = (firstOfAct ? [act.title + ': ' + act.line] : []).concat([M.missions[i].intro]);
    if (bank) lines.push('Skills: ' + bank.loadout.map(function (id) { return PROG.skill(id).name; }).join(' · ') + (bank.hard ? '   HARD MODE' : '') + '   Rewind ×' + undos);
    panel((i + 1) + '. ' + M.missions[i].title.toUpperCase(), lines, [['PLAY', play], ['SKILLS', loadoutScreen], ['MENU', menu]], { type: true });

  }
  function play() { stopRewind(); hidePanel(); mode = 'play'; powerLabel(); stepAt = performance.now(); screen.focus({ preventScroll: true }); }
  function restart() { intro(missionIndex); play(); }
  function pause() {
    if (mode !== 'play') return false;
    stopRewind();
    mode = 'menu';
    powerLabel();
    const btns = [['RESUME', play]];
    // Skill activation buttons (also F and G on a keyboard), only for equipped skills.
    if (skillOn('freeze')) btns.push(['DEEP FREEZE ×' + freezeUses + ' (F)', function () { play(); useFreeze(); }]);
    if (skillOn('phase')) btns.push(['PHASE SHIFT ×' + phaseUses + ' (G)', function () { play(); usePhase(); }]);
    btns.push(['RESTART', restart], ['MISSIONS', missions], ['SOUND: ' + (save.sound ? 'ON' : 'OFF'), function () { toggleSound(); pause(); }], ['QUIT TO TITLE', title]);
    panel('PAUSED', [(missionIndex + 1) + '. ' + L.title + '  ✦ ' + state.got + '/' + state.total + '  Rewind ×' + undos + (bank && bank.hard ? '  HARD' : '')], btns);
    return true;
  }
  // SELECT opens the story picker and START opens Settings. Both freeze a game in progress; their last button goes back to it.
  function pausedGame() { return mode === 'play' || (mode === 'menu' && !!L); }
  function leaveButton() {
    if (pausedGame()) { if (mode === 'play') mode = 'menu'; return ['RESUME', play]; }
    return ['BACK', function () { if (mode === 'boot' && !story2) boot(); else menu(); }];
  }
  function storyPicker() {
    const leave = leaveButton();
    const buttons = [["STORY 1: AFTER SCHOOL '99" + (story2 ? '' : '  ✓'), title]];
    if (M2) buttons.push(["STORY 2: AFTER SCHOOL '04" + (story2 ? '  ✓' : ''), storyTwo]);
    buttons.push(leave);
    panel('SELECT A STORY', ['Each story keeps its own progress.', 'Story 3 is still being planned: it is not playable yet.'], buttons);
  }
  function settings() {
    const leave = leaveButton();
    const inGame = pausedGame();
    const buttons = [['SOUND: ' + (save.sound ? 'ON' : 'OFF'), function () { toggleSound(); settings(); }]];
    if (!reduceMotion) buttons.push(['CRT SCREEN: ' + (save.crt ? 'ON' : 'OFF'), function () { toggleCrt(); settings(); }]);
    buttons.push(['HOW TO PLAY', help]);
    if (inGame) buttons.push(['RESTART MISSION', restart], ['QUIT TO MENU', menu]);
    buttons.push(leave);
    panel('SETTINGS', [inGame ? (missionIndex + 1) + '. ' + L.title + ': paused' : 'Press B (back) to close.'], buttons);
  }
  const CAUSES = { wall: 'Sip bumped into a folder wall.', spike: 'A corrupt sector scrambled Sip.', door: 'The door is locked: find the key first.',
    gate: 'The floppy only opens once every spark is collected.', self: 'Sip tied itself in a knot.', dust: 'A dust bunny got in the way.',
    glitch: 'The glitch caught Sip.', virus: 'The virus crawled into Sip.', monitor: 'The Hall Monitor caught Sip in the hallway.' };
  function applyContinueSuccess(msg) {
    const res = PROG.applyContinue(prev, state, shields);
    if (!res) return;
    state = res.state; prev = null; hist = []; shields = res.shields; continuedThisAttempt = true;
    sfx('portal'); flash = 0.35; flashColor = '#8ef';
    toast(msg || 'Continued! +1 Antivirus shield active.');
    play();
  }
  function renderOverPanel() {
    const opts = PROG && bank && prev && !continuedThisAttempt ? PROG.canContinue({ prev: prev, continued: continuedThisAttempt }, bank) : { ad: false, bytes: false };
    const canSkipContinue = !!(PROG && bank && prev && !continuedThisAttempt && bank.skipPasses > 0);
    const lines = [CAUSES[state.cause] || 'Sip lost the signal.', 'The last save remains. Try again?'];
    if (opts.ad || opts.bytes || canSkipContinue) {
      const left = PROG.adsLeft(bank);
      lines.push('Continue from 1 step back (+1 Antivirus shield · caps this run at 2★ · ' + left + '/' + PROG.DAILY_AD_CAP + ' ad spots left today).');
    }
    const btns = [['TRY AGAIN', restart]];
    if (opts.ad) {
      btns.push(['CONTINUE (AD · +1 SHIELD)', function () {
        runRewardedAd('continue', function () {
          const slot = PROG.useAdSlot(bank);
          if (!slot.ok) { toast(slot.reason); renderOverPanel(); return; }
          bank = slot.p; storeBank();
          applyContinueSuccess('Continued! +1 Antivirus shield (' + slot.left + ' ad spots left today)');
        }, renderOverPanel);
      }]);
    }
    if (canSkipContinue) {
      const skip = skipButton(nextSkipClaimId('continue'), '+1 SHIELD', function (current) { return current; }, function () {
        applyContinueSuccess('Continued with a Skip Pass! +1 Antivirus shield.');
      });
      if (skip) btns.push(skip);
    }
    if (opts.bytes) {
      btns.push(['CONTINUE (◆ ' + PROG.CONTINUE_COST + ')', function () {
        const sp = PROG.spendContinueBytes(bank);
        if (!sp.ok) { sfx('back'); toast(sp.reason); return; }
        bank = sp.p; storeBank();
        applyContinueSuccess('Continued for ◆ ' + PROG.CONTINUE_COST + '! +1 Antivirus shield.');
      }]);
    }
    panel('SIGNAL LOST', lines, btns.concat([['MENU', menu]]));
  }
  function over() {
    stopRewind();
    mode = 'over';
    sfx('die'); shake = 18; flash = 0.6; flashColor = '#ff2f5a';
    const h = state.body[0], c = cellSize(), o = origin(c);
    burst(o[0] + h[0] * c + c / 2, o[1] + h[1] * c + c / 2, '#ff6e6e', 40, 3.5);
    setTimeout(renderOverPanel, reduceMotion ? 0 : 650);
  }
  function clear() {
    mode = 'clear';
    sfx('win'); flash = 0.5; flashColor = '#d4ffbe';
    const i = missionIndex;
    stopRewind();
    const taken = LOGIC.stepsTaken(state); // rewound steps count too, so Rewind never buys stars
    const best = par[i] || taken;
    const rawStars = 2 + state.total + (taken <= best + 4 ? 3 : taken <= best * 1.5 ? 1 : 0);
    const earned = PROG ? PROG.capContinueStars(rawStars, 2 + state.total + 1, continuedThisAttempt) : rawStars;
    const p = prog();
    const first = !p.best[i];
    save.stars += earned;
    p.best[i] = Math.min(p.best[i] || Infinity, taken);
    if (i + 1 < M.missions.length) p.unlocked = Math.max(p.unlocked, i + 2);
    store();
    const card = el('div', 'memory-card');
    card.appendChild(el('h3', '', 'MEMORY SAVED'));
    card.appendChild(el('p', '', M.missions[i].outro));
    const starNote = continuedThisAttempt ? ' (Continue used · 2★ cap)' : (taken <= best + 4 ? '  PERFECT ROUTE!' : '');
    const lines = ['✦ +' + earned + ' stars' + starNote + '   steps ' + taken + (par[i] ? ' (shortest route ' + par[i] + ')' : '') + (first ? '' : '   best ' + p.best[i])];
    const last = i === M.missions.length - 1;
    // Bytes for this clear, and the next upgrade to aim for, so there is always one more goal.
    let trigger = null, floor = null, got = 0, byteLineIdx = -1;
    if (bank) {
      got = PROG.missionBytes(bank, state.total, !continuedThisAttempt && taken <= best + 4, first);
      bank = PROG.addBytes(bank, got); storeBank();
      const freshSkins = syncSkins();
      const goal = PROG.nextGoal(bank);
      byteLineIdx = lines.length;
      lines.push('◆ +' + got + ' Bytes  (◆ ' + bank.bytes + ')' + (goal ? (bank.bytes >= goal.cost ? '  ' + goal.name + ' Lv ' + goal.level + ' ready in UPGRADES!' : '  next: ' + goal.name + ' Lv ' + goal.level + ' at ◆ ' + goal.cost) : ''));
      if (freshSkins.length) { lines.push('NEW SKIN: ' + freshSkins.join(', ') + '! Wear it in SKINS.'); sfx('buy'); }
      // The end of an act (the first time) earns a roll of the Three Dice of Fortune. Act I's first roll is the big one.
      const actNo = M.acts.findIndex(function (a, k) { const nx = M.acts[k + 1]; return i >= a.from && (nx ? i === nx.from - 1 : last); });
      if (actNo >= 0) {
        trigger = (story2 ? 's2' : 's1') + '-act' + (actNo + 1);
        if (bank.rolled[trigger]) trigger = null;
        else floor = trigger === 's1-act1' ? 'all' : null;
      }
    }
    const goOn = last ? [story2 ? 'THE LAST BELL' : 'THE LAST SAVE', ending] : ['NEXT MISSION', function () { intro(i + 1); }];
    const first1 = trigger ? ['ROLL THE DICE OF FORTUNE', function () { dice(trigger, floor, goOn); }] : goOn;
    if (trigger) lines.push('Act finished! You earned a roll of the Three Dice of Fortune.');
    function showClearPanel() {
      const btns = [first1];
      if (PROG && bank && got > 0 && !doubleClaimedThisClear && (PROG.adsLeft(bank) > 0 || bank.skipPasses > 0)) {
        if (PROG.adsLeft(bank) > 0) btns.push(['2× BYTES (+◆ ' + got + ' · AD)', function () {
          runRewardedAd('double', function () {
            const c = PROG.claimDoubleBytes(bank, got, doubleClaimedThisClear);
            if (!c.ok) { toast(c.reason); showClearPanel(); return; }
            doubleClaimedThisClear = true;
            bank = c.p; storeBank();
            const fresh2 = syncSkins();
            const goal2 = PROG.nextGoal(bank);
            if (byteLineIdx >= 0) {
              lines[byteLineIdx] = '◆ +' + (got * 2) + ' Bytes (2× claimed! · ◆ ' + bank.bytes + ')' + (goal2 ? (bank.bytes >= goal2.cost ? '  ' + goal2.name + ' Lv ' + goal2.level + ' ready in UPGRADES!' : '  next: ' + goal2.name + ' Lv ' + goal2.level + ' at ◆ ' + goal2.cost) : '');
            }
            if (fresh2.length) lines.push('NEW SKIN: ' + fresh2.join(', ') + '! Wear it in SKINS.');
            sfx('buy'); toast('2× Bytes! +◆ ' + c.bonus);
            showClearPanel();
          }, showClearPanel);
        }]);
        const skip = skipButton(nextSkipClaimId('double'), '+◆ ' + got, function (current) {
          const claim = PROG.claimDoubleBytes(current, got, doubleClaimedThisClear, null, true);
          if (!claim.ok) throw new Error(claim.reason);
          return claim.p;
        }, function () {
          doubleClaimedThisClear = true;
          const goal2 = PROG.nextGoal(bank);
          if (byteLineIdx >= 0) lines[byteLineIdx] = '◆ +' + (got * 2) + ' Bytes (2× claimed! · ◆ ' + bank.bytes + ')' + (goal2 ? '  next: ' + goal2.name + ' Lv ' + goal2.level + ' at ◆ ' + goal2.cost : '');
          showClearPanel();
        });
        if (skip) btns.push(skip);
      }
      panel('MISSION CLEAR', lines, btns.concat(!last || trigger ? [['REPLAY', restart], ['MENU', menu]] : []), { extra: card });
    }
    setTimeout(showClearPanel, reduceMotion ? 0 : 500);
  }

  /* ---------- the Three Dice of Fortune and the Upgrades screen ---------- */
  function diceRow(values) {
    const row = el('div', 'dice-row');
    values.forEach(function (v) { const d = el('span', 'die', String(v)); d.setAttribute('aria-label', 'die showing ' + v); row.appendChild(d); });
    return row;
  }
  function dice(trigger, floor, goOn) {
    mode = 'title';
    const o = PROG.odds();
    const lines = floor === 'all'
      ? ['Act I done! Your first roll can\'t give less than +1 level to every power.']
      : ['Roll 3 dice. The total picks your prize. Nothing is ever taken away.'];
    lines.push('3-5 nothing ' + o.none + '% · 6-8 +50◆ ' + o.b50 + '% · 9-12 +150◆ ' + o.b150 + '% · 13-15 +1 level +' + PROG.UNDO_PACK + ' Rewind ' + o.l1 + '% · 16-17 +2 levels +' + PROG.UNDO_PACK + ' Rewind ' + o.l2 + '% · 18 every power +1, +300◆ +' + (PROG.UNDO_PACK * 2) + ' Rewind ' + o.all + '% · triples double it');
    panel('THREE DICE OF FORTUNE', lines, [['ROLL', function () {
      const beforeBank = PROG.clean(bank);
      const r = PROG.rollFor(bank, trigger, floor);
      if (!r) { goOn[1](); return; }
      bank = r.p; storeBank(); syncSkins();
      let currentDice = r.dice;
      let currentPrize = r.prize;
      const box = ui.querySelector('.dice-row');
      let n = 0;
      const show = function () {
        const btns = [[goOn[0], goOn[1]], ['UPGRADES', upgrades]];
        if (!bank.rerolled[trigger]) {
          if (PROG.adsLeft(bank) > 0) btns.splice(1, 0, ['BONUS ROLL (AD · KEEP HIGHER)', function () {
            runRewardedAd('reroll', function () {
              const rr = PROG.rerollDiceFor(beforeBank, bank, trigger, floor, currentPrize);
              if (!rr) { toast('Bonus roll unavailable.'); show(); return; }
              bank = rr.p; storeBank(); syncSkins();
              currentDice = rr.dice;
              currentPrize = rr.prize;
              sfx('last'); flash = 0.35; flashColor = '#ffd76e';
              toast(rr.improved ? 'Bonus Roll upgraded your prize: ' + rr.prize.label + '!' : 'Rolled ' + rr.rolledPrize.total + ': kept your higher first prize!');
              show();
            }, show);
          }]);
          let skippedRoll = null;
          const skip = skipButton(nextSkipClaimId('reroll'), 'KEEP HIGHER', function (current) {
            skippedRoll = PROG.rerollDiceFor(beforeBank, current, trigger, floor, currentPrize, null, true);
            if (!skippedRoll) throw new Error('Bonus roll unavailable');
            return skippedRoll.p;
          }, function () {
            if (skippedRoll) {
              currentDice = skippedRoll.dice;
              currentPrize = skippedRoll.prize;
            }
            show();
          });
          if (skip) btns.splice(1, 0, skip);
        }
        panel('THREE DICE OF FORTUNE', ['Total ' + currentPrize.total + ': ' + currentPrize.label + '!', lvLine()], btns, { extra: diceRow(currentDice) });
        sfx('last'); flash = 0.35; flashColor = '#ffd76e';
      };
      if (reduceMotion || !box) { show(); return; }
      sfx('move');
      const spin = setInterval(function () {
        n++;
        box.querySelectorAll('.die').forEach(function (d) { d.textContent = String(1 + Math.floor(Math.random() * 6)); });
        if (n >= 8) { clearInterval(spin); show(); }
      }, 80);
    }]], { extra: diceRow(['?', '?', '?']) });
  }
  function lvLine() { return PROG.POWERS.map(function (pw) { return pw.name + ' Lv ' + bank.levels[pw.id]; }).join(' · ') + '   ◆ ' + bank.bytes + '   Rewind stock +' + bank.undoStock; }
  // The skill loadout: pick up to 3 of the 5 skills before a mission. Rewind spends its charges; the rest get 3 uses.
  function loadoutScreen() {
    const list = el('div', 'upgrade-list');
    PROG.SKILLS.forEach(function (sk) {
      const on = PROG.has(bank, sk.id), lv = bank.levels[sk.id];
      const card = el('div', 'upgrade-card');
      card.appendChild(el('b', '', sk.name + '  Lv ' + lv + '/' + PROG.MAX_LEVEL));
      card.appendChild(el('small', '', sk.what));
      card.appendChild(el('small', '', sk.id === 'undo' ? 'Charges: ' + PROG.undoCharges(bank) : sk.kind === 'passive' ? 'Always on when equipped' : PROG.SKILL_USES + ' uses per mission'));
      const b = el('button', 'upgrade-buy', on ? 'EQUIPPED ✓' : 'EQUIP');
      b.type = 'button';
      b.addEventListener('click', function () {
        const r = PROG.toggleSkill(bank, sk.id);
        if (!r.ok) { sfx('back'); toast(r.reason); return; }
        bank = r.p; storeBank(); sfx(r.on ? 'buy' : 'select'); loadoutScreen();
      });
      card.appendChild(b);
      list.appendChild(card);
    });
    const hardBtn = ['HARD MODE: ' + (bank.hard ? 'ON' : 'OFF'), function () {
      bank.hard = !bank.hard; storeBank(); sfx(bank.hard ? 'act' : 'select');
      toast(bank.hard ? 'Hard Mode: the glitch hunts every step!' : 'Hard Mode off');
      loadoutScreen();
    }];
    const back = L && missionIndex >= 0 && mode !== 'title' ? ['BACK TO MISSION', function () { intro(missionIndex); }] : ['BACK', title];
    panel('SKILLS (' + bank.loadout.length + '/' + PROG.MAX_EQUIPPED + ')',
      ['Equip up to ' + PROG.MAX_EQUIPPED + ' of the 5 skills before you play. Hard Mode: the glitch hunts on EVERY step.'],
      [hardBtn, back], { extra: list, wide: true });
  }
  function upgrades() {
    mode = 'title';
    const list = el('div', 'upgrade-list');
    PROG.POWERS.forEach(function (pw) {
      const lv = bank.levels[pw.id], cost = PROG.price(bank, pw.id);
      const card = el('div', 'upgrade-card');
      card.appendChild(el('b', '', pw.name + '  Lv ' + lv + '/' + PROG.MAX_LEVEL));
      const pips = el('span', 'pips', '■'.repeat(lv) + '□'.repeat(PROG.MAX_LEVEL - lv));
      pips.setAttribute('aria-hidden', 'true');
      card.appendChild(pips);
      card.appendChild(el('small', '', pw.what(lv)));
      const b = el('button', 'upgrade-buy', cost === null ? 'MAXED' : 'LV ' + (lv + 1) + ' · ◆ ' + cost);
      b.type = 'button';
      b.disabled = cost === null;
      b.addEventListener('click', function () {
        const r = PROG.upgrade(bank, pw.id);
        if (!r.ok) { sfx('back'); toast(r.reason); return; }
        bank = r.p; storeBank(); sfx('buy'); toast(pw.name + ' is now level ' + bank.levels[pw.id] + '!'); upgrades();
      });
      card.appendChild(b);
      list.appendChild(card);
    });
    // The Rewind shop: buy 3 extra Rewind charges with Bytes or one rewarded ad. They stack with the level charges.
    const shop = el('div', 'upgrade-card');
    shop.appendChild(el('b', '', 'REWIND SHOP  +' + PROG.UNDO_PACK + ' charges'));
    shop.appendChild(el('small', '', 'Stock: +' + bank.undoStock + ' · every mission gives Lv charges + stock'));
    const buyB = el('button', 'upgrade-buy', 'BUY · ◆ ' + PROG.UNDO_PACK_COST);
    buyB.type = 'button';
    buyB.addEventListener('click', function () {
      const r = PROG.buyUndoPack(bank);
      if (!r.ok) { sfx('back'); toast(r.reason); return; }
      bank = r.p; storeBank(); sfx('buy'); toast('+' + PROG.UNDO_PACK + ' Rewind charges! Stock +' + bank.undoStock); upgrades();
    });
    shop.appendChild(buyB);
    const adB = el('button', 'upgrade-buy', 'AD · +' + PROG.UNDO_PACK + ' (' + PROG.adsLeft(bank) + ' left today)');
    adB.type = 'button';
    adB.disabled = PROG.adsLeft(bank) < 1 || PROG.undoStockFull(bank);
    if (PROG.undoStockFull(bank)) adB.textContent = 'AD · STOCK FULL (' + bank.undoStock + '/' + PROG.MAX_UNDO_STOCK + ')';
    adB.addEventListener('click', function () {
      runRewardedAd('undo', function () {
        const r = PROG.buyUndoPackAd(bank);
        if (!r.ok) { toast(r.reason); upgrades(); return; }
        bank = r.p; storeBank(); sfx('buy'); toast('+' + PROG.UNDO_PACK + ' Rewind charges! Stock +' + bank.undoStock); upgrades();
      }, upgrades);
    });
    shop.appendChild(adB);
    if (bank.skipPasses > 0 && !PROG.undoStockFull(bank)) {
      const skip = skipButton(nextSkipClaimId('undo'), '+' + PROG.UNDO_PACK, function (current) {
        const pack = PROG.buyUndoPackAd(current, null, true);
        if (!pack.ok) throw new Error(pack.reason);
        return pack.p;
      }, upgrades);
      if (skip) {
        const b = el('button', 'upgrade-buy', skip[0]);
        b.type = 'button';
        b.addEventListener('click', skip[1]);
        shop.appendChild(b);
      }
    }
    list.appendChild(shop);
    panel('UPGRADES', ['◆ ' + bank.bytes + ' Bytes. Earn them by clearing missions; never sold.'], [['SKILLS (' + bank.loadout.length + '/' + PROG.MAX_EQUIPPED + ')', loadoutScreen], ['BACK', title]], { extra: list, wide: true });
  }
  // The Skins screen: a player level bar, then Body and Trail cards. Buy common/rare with Bytes; epic and legend are earned.
  function skinScreen() {
    mode = 'title';
    syncSkins();
    const earnedBytes = bank ? bank.earned : 0, lv = SKN.playerLevel(earnedBytes);
    const wrap = el('div', 'skin-wrap');
    const bar = el('div', 'level-bar');
    const fill = el('i'); fill.style.width = Math.round(SKN.levelProgress(earnedBytes) * 100) + '%';
    bar.appendChild(fill); bar.setAttribute('aria-hidden', 'true');
    wrap.appendChild(bar);
    function group(label, list, slotName) {
      wrap.appendChild(el('h3', 'skin-h', label));
      const row = el('div', 'skin-list');
      list.forEach(function (sk) {
        const own = skins.owned.indexOf(sk.id) >= 0, wearing = skins[slotName] === sk.id;
        const b = el('button', 'skin-card ' + sk.tier + (wearing ? ' current' : ''));
        b.type = 'button';
        const sw = el('span', 'swatch'); sw.style.background = sk.color || '#9fe870'; sw.setAttribute('aria-hidden', 'true');
        b.appendChild(sw);
        b.appendChild(el('b', '', sk.name));
        b.appendChild(el('small', '', own ? (wearing ? 'WEARING' : 'OWNED') : (sk.tier === 'epic' || sk.tier === 'legend' ? 'EARN: ' : 'BUY: ') + sk.how));
        b.addEventListener('click', function () {
          if (own) { skins = SKN.equip(skins, sk.id).s; storeSkins(); sfx('select'); toast(sk.name + ' on'); skinScreen(); return; }
          const r = SKN.buy(skins, bank ? bank.bytes : 0, sk.id);
          if (!r.ok) { sfx('back'); toast(r.reason); return; }
          skins = SKN.equip(r.s, sk.id).s; bank.bytes = r.bytes; storeBank(); storeSkins(); syncSkins();
          sfx('buy'); toast(sk.name + ' unlocked!'); skinScreen();
        });
        row.appendChild(b);
      });
      wrap.appendChild(row);
    }
    group('BODY', SKN.BODIES, 'body');
    group('TRAIL', SKN.TRAILS, 'trail');
    panel('SKINS', ['Player level ' + lv + '/' + SKN.MAX_LEVEL + '   ◆ ' + (bank ? bank.bytes : 0) + ' Bytes', 'Level up by earning Bytes. Epic skins come with levels, legends with achievements.'], [['BACK', title]], { extra: wrap, wide: true });
  }
  function ending() {
    mode = 'ending'; if (!story2) save.done = true; store();
    const endSkins = syncSkins(); // finishing Story 1 unlocks the Clean Install skin
    if (endSkins.length) setTimeout(function () { toast('NEW SKIN: ' + endSkins.join(', ') + '!'); }, 600);
    if (audio) audio.play('ending');
    panel(story2 ? '3:29 PM' : '11:59 PM', M.ending, [['TITLE', title]], { type: true, wide: true });
  }

  /* ---------- moving ---------- */
  function move(dir) {
    if (mode !== 'play') return false;
    if (rew.active) stopRewind();
    const now = performance.now();
    if (now - lastMove < 70) return true; // one press, one step
    lastMove = now;
    const next = LOGIC.step(state, dir);
    if (next === state) { sfx('back'); return; }
    prev = state; hist.push(state); if (hist.length > HIST_MAX) hist.shift();
    state = next; stepAt = now;
    const c = cellSize(), o = origin(c), h = state.body[0];
    const hx = o[0] + h[0] * c + c / 2, hy = o[1] + h[1] * c + c / 2;
    const ev = state.events;
    if (ev.indexOf('frag') >= 0) { sfx('collect'); burst(hx, hy, '#ffd76e', 18); }
    else if (ev.indexOf('last') >= 0) { sfx('last'); burst(hx, hy, '#ffd76e', 30, 3); flash = 0.25; flashColor = '#ffd76e'; toast('All sparks! The floppy is open.'); }
    else if (ev.indexOf('key') >= 0) { sfx('key'); burst(hx, hy, '#ffd76e', 14); toast('Key found: the door opens.'); }
    else if (ev.indexOf('door') >= 0) sfx('door');
    else if (ev.indexOf('portal') >= 0) { sfx('portal'); burst(hx, hy, '#8ef', 20); flash = 0.2; flashColor = '#8ef'; }
    else sfx('step');
    if (ev.indexOf('near') >= 0) sfx('near');
    if (audio) audio.setTension(nearGlitch());
    // Antivirus power: a blocked hit puts Pip back one step, but the enemies keep their moves.
    if (state.status === 'dead' && shields > 0 && prev) {
      const back = LOGIC.undoPip(prev, state);
      if (back) {
        state = back; prev = null; hist.pop(); shields--; stepAt = now - STEP_MS;
        sfx('portal'); shake = 8; flash = 0.3; flashColor = '#8ef';
        toast('Antivirus blocked it! (' + shields + ' left)');
        return true;
      }
    }
    if (state.status === 'dead') over();
    else if (state.status === 'won') clear();
    return true;
  }

  function powerLabel() {
    const b = document.getElementById('powerButton'), l = document.getElementById('powerLabel');
    if (l) {
      if (mode === 'play') {
        // Crisp vector triangles: never rely on a font having the ◀ glyph. Label reads '◀◀ REW' to assistive tech.
        const tri = '<svg viewBox="0 0 36 16" width="20" height="9" aria-hidden="true"><path d="M14 1L2 8l12 7zM30 1L18 8l12 7z" fill="currentColor"/></svg>';
        if (rew.active) { l.innerHTML = tri + 'REW'; l.setAttribute('aria-label', '◀◀ REW'); }
        else { l.innerHTML = 'REW ×' + undos; l.setAttribute('aria-label', 'Rewind, ' + undos + ' charges'); }
      } else { l.textContent = 'BACK ×' + undos; l.removeAttribute('aria-label'); }
    }
    if (b) b.classList.toggle('empty', mode === 'play' && undos < 1);
  }
  // In a menu, B goes back: it presses the screen's own BACK / RESUME / CLOSE button.
  function goBack() {
    const b = panelButtons().filter(function (x) { return /^(BACK|RESUME|CLOSE|CANCEL)/.test(x.textContent); })[0];
    if (!ui.hidden && b) { b.click(); return true; }
    return false;
  }
  // One timed REWIND step: Pip and sparks step back, enemies keep their positions/moves, spent steps still count.
  function rewindStep() {
    const back = LOGIC.undoChain(hist, state);
    if (!back) return false;
    const now = performance.now();
    prev = state; state = back.state; hist = back.hist; stepAt = now; lastMove = now;
    if (arguments[0] !== true) sfx('rewind');
    if (audio) audio.setTension(nearGlitch());
    return true;
  }
  function tickRewind() {
    if (!rew.active || mode !== 'play') { stopRewind(); powerLabel(); return; }
    if ((rew.left || 0) <= 0) { stopRewind(); powerLabel(); return; } // burst finished cleanly (music stops here)
    if (!rewindStep(true)) {
      const ranOut = hist.length === 0;
      stopRewind(); powerLabel();
      toast(ranOut ? 'REW finished · start of run' : 'REW stopped before an enemy');
      return;
    }
    rew = PROG ? PROG.rewindTick(rew, true).rew : { active: false, left: 0 };
    powerLabel();
    if (rew.active && (rew.left || 0) > 0) rewTimer = setTimeout(tickRewind, REW_MS);
    else { rewTimer = 0; stopRewind(); powerLabel(); }
  }
  // B / U / Z / Backspace: during play REWIND bursts up to 3 moves for 1 charge (B again stops); in menus B goes back.
  function usePower() {
    if (mode !== 'play') { if (!goBack()) toast('B: Rewind while you play, or go back in menus'); return; }
    if (rew.active) { stopRewind(); powerLabel(); toast('Rewind stopped'); return; }
    if (!skillOn('undo')) { toast('Rewind is not equipped: change skills before a mission'); return; }
    if (undos < 1) { toast('No Rewind left: buy more in UPGRADES (Bytes or an ad)'); return; }
    const plan = LOGIC.rewindPlan(hist, state, 3);
    if (!hist.length) { toast('Nothing to Rewind: take a step first'); return; }
    if (!plan.length) { toast('An enemy stands where Pip would return: move first'); return; }
    rewLabelUntil = performance.now() + 500;
    if (!rewindStep()) { toast('An enemy stands where Pip would return: move first'); return; }
    // 1 charge covers the whole burst of up to 3 moves. Spend free charges first, then bought stock.
    undos--;
    if (bank && bank.undoStock > 0 && undos < bank.undoStock) { bank.undoStock = undos; storeBank(); }
    rew = PROG ? PROG.rewindStart({ active: false, left: 0 }, true, plan.length).rew : { active: false, left: 0 };
    powerLabel(); flash = 0.14; flashColor = '#ffffff';
    toast('REW ×' + plan.length + ' · ' + undos + ' charge' + (undos === 1 ? '' : 's') + ' left (B to stop)');
    // Music and timer run for every burst (including 1-move rewinds) so stripes and sound play cleanly.
    if (audio && audio.startRewindMusic) audio.startRewindMusic();
    if (rew.active && (rew.left || 0) > 0) { clearTimeout(rewTimer); rewTimer = setTimeout(tickRewind, REW_MS); }
    else { clearTimeout(rewTimer); rewTimer = setTimeout(tickRewind, 240); }
  }
  // Freeze and Phase: equipped active skills, 3 uses each per mission.
  function useFreeze() {
    if (mode !== 'play') { toast('Deep Freeze works while you play'); return; }
    if (!skillOn('freeze')) { toast('Deep Freeze is not equipped'); return; }
    if ((state.frozen || 0) > 0) { toast('Deep Freeze is already active (' + state.frozen + ' steps left)'); return; }
    if (freezeUses < 1) { toast('No Deep Freeze uses left this mission'); return; }
    freezeUses--;
    state = Object.assign({}, state, { frozen: 2 + bank.levels.freeze });
    sfx('portal'); flash = 0.3; flashColor = '#7fd8ff';
    toast('Deep Freeze! Enemies frozen for ' + state.frozen + ' steps (' + freezeUses + ' uses left)');
  }
  function usePhase() {
    if (mode !== 'play') { toast('Phase Shift works while you play'); return; }
    if (!skillOn('phase')) { toast('Phase Shift is not equipped'); return; }
    if ((state.phase || 0) > 0) { toast('Phase Shift is already armed (×' + state.phase + ' left)'); return; }
    if (phaseUses < 1) { toast('No Phase Shift uses left this mission'); return; }
    phaseUses--;
    state = Object.assign({}, state, { phase: bank.levels.phase >= 3 ? 2 : 1 });
    sfx('portal'); flash = 0.3; flashColor = '#ff9ad5';
    toast('Phase Shift armed: pass through ' + state.phase + ' wall(s) (' + phaseUses + ' uses left)');
  }

  function toggleSound() {
    save.sound = !save.sound; store();
    if (audio) { audio.setEnabled(save.sound); if (save.sound) audio.play(mode === 'play' || mode === 'intro' ? audio.songFor(missionIndex, M.missions.length) : 'title'); }
    if (soundButton) soundButton.textContent = save.sound ? '♪' : '♪̸';
    toast('Sound ' + (save.sound ? 'on' : 'off'));
  }
  function help() {
    if (mode === 'play') mode = 'menu';
    panel('HOW TO PLAY', ['Move Sip one square at a time: arrow keys, WASD, swipe, or the pad below.',
      'Collect every ✦ spark, then reach the floppy disk. Every spark makes Sip longer, and Sip cannot cross itself.',
      'Dust bunnies walk in lines. Viruses crawl along walls. Glitches hunt you every second step, but your tail blocks them.',
      'A: select. B (or U, Z, Backspace): REWIND up to 3 moves for 1 charge (B again stops); Pip rewinds but enemies keep their moves (buy more charges in UPGRADES). F: Deep Freeze. G: Phase Shift (equip them in SKILLS, 3 uses each). SELECT: pick a story. START: settings (skill buttons while paused). P or Esc: pause. R: restart the mission.'], [[mode === 'menu' && L ? 'RESUME' : 'OK', function () { if (mode === 'menu' && L) play(); else title(); }]], { wide: true });
  }

  /* ---------- input: keyboard, the pad (mouse, finger, held down), swipes ---------- */
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
  function direction(dir) {
    if (move(dir)) return;
    if (!ui.hidden) moveHighlight(dir === 'up' || dir === 'left' ? -1 : 1);
  }
  function action() {
    if (mode === 'boot' && ui.hidden) { boot(); return; }
    pressHighlight();
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (!pause() && mode === 'menu') play(); e.preventDefault(); return; }
    if ((e.key === 'r' || e.key === 'R') && mode === 'play') { restart(); return; }
    if (['b', 'B', 'u', 'U', 'z', 'Z', 'Backspace'].indexOf(e.key) >= 0) { e.preventDefault(); usePower(); return; }
    if (e.key === 'f' || e.key === 'F') { e.preventDefault(); useFreeze(); return; }
    if (e.key === 'g' || e.key === 'G') { e.preventDefault(); usePhase(); return; }
    if (e.key === 'Enter' || e.key === ' ') {
      if (document.activeElement && document.activeElement.tagName === 'BUTTON' && !ui.contains(document.activeElement)) return;
      e.preventDefault(); action(); return;
    }
    const dir = KEYS[e.key];
    if (dir) { e.preventDefault(); if (e.repeat && mode !== 'play') return; direction(dir); }
  });
  // Pad buttons: a finger or a mouse press moves at once, holding repeats; keyboard activation (click with no pointer) too.
  let holdTimer = 0, holdRepeat = 0;
  function releaseHold() { clearTimeout(holdTimer); clearInterval(holdRepeat); holdTimer = holdRepeat = 0; }
  document.querySelectorAll('[data-move]').forEach(function (b) {
    const dir = b.getAttribute('data-move');
    b.addEventListener('pointerdown', function (e) {
      e.preventDefault(); direction(dir); releaseHold();
      holdTimer = setTimeout(function () { holdRepeat = setInterval(function () { if (mode === 'play') move(dir); }, 150); }, 300);
    });
    b.addEventListener('click', function (e) { if (e.detail === 0) direction(dir); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
  ['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach(function (n) { window.addEventListener(n, releaseHold); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { stopRewind(); powerLabel(); } });
  document.getElementById('actionButton').addEventListener('click', action);
  document.getElementById('powerButton').addEventListener('click', usePower);
  document.getElementById('menuButton').addEventListener('click', function () { if (!pause()) title(); });
  // SELECT pill (handheld style): pick a story. START pill: Settings (a game in progress is paused first).
  document.getElementById('selectButton').addEventListener('click', storyPicker);
  document.getElementById('startButton').addEventListener('click', settings);
  document.getElementById('helpButton').addEventListener('click', help);
  if (soundButton) soundButton.addEventListener('click', toggleSound);
  let touchStart = null;
  screen.addEventListener('touchstart', function (e) { const t = e.touches[0]; touchStart = [t.clientX, t.clientY]; }, { passive: true });
  screen.addEventListener('touchend', function (e) {
    if (!touchStart) return;
    const t = e.changedTouches[0], dx = t.clientX - touchStart[0], dy = t.clientY - touchStart[1];
    touchStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    direction(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  }, { passive: true });

  /* ---------- the loop ---------- */
  function frame(t) { render(t); requestAnimationFrame(frame); }
  requestAnimationFrame(frame);
  const date = document.getElementById('dateLabel');
  if (date) date.textContent = 'NOV 23, 1999';
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    // If a new service worker takes control of a page that already had one, reload once so it runs the new game code.
    if (navigator.serviceWorker.controller) {
      let reloadedForSW = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (reloadedForSW) return;
        reloadedForSW = true;
        const reloadWhenSafe = function () {
          if (pausedGame()) { setTimeout(reloadWhenSafe, 2000); return; }
          window.location.reload();
        };
        reloadWhenSafe();
      });
    }
    navigator.serviceWorker.register('sw.js').then(function (r) { r.update(); }).catch(function () {});
  }
  // iPhone Safari ignores user-scalable=no: stop its pinch and double-tap zoom here.
  ['gesturestart', 'gesturechange', 'dblclick'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
  boot();
})();
