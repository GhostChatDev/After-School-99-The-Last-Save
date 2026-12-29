/* Pure game rules (no DOM): used by the game and by the solvability tests.
   Map legend: # wall . floor P start o memory K key D door E exit 1 2 portals x corrupt sector
   Enemies:  h v  dust bunnies: patrol a straight line, turn round at walls (every move)
             g    glitch: hunts Sip. Every second move it steps one square toward Sip's head; Sip's body blocks it
             r    virus: crawls along the walls (keeps a wall on its left), every move
             m n  hall monitor (Story 2): patrols like a dust bunny; steps toward Sip when Sip is in its line of sight
   Every enemy is predictable (no randomness), so the tests can prove each mission can be won. */
(function (root) {
  'use strict';
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const ORDER = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // clockwise: up, right, down, left

  function parse(def) {
    const rows = def.map;
    const L = { title: def.title, w: rows[0].length, h: rows.length, grid: [], frags: [], portals: {}, bugs: [], start: null, exit: null, def: def };
    rows.forEach(function (row, y) {
      if (row.length !== L.w) throw new Error(def.title + ': row ' + y + ' has the wrong width');
      const cells = [];
      for (let x = 0; x < row.length; x++) {
        let c = row[x];
        if (c === 'P') { L.start = [x, y]; c = '.'; }
        else if (c === 'h') { L.bugs.push({ kind: 'dust', x: x, y: y, dx: 1, dy: 0 }); c = '.'; }
        else if (c === 'v') { L.bugs.push({ kind: 'dust', x: x, y: y, dx: 0, dy: 1 }); c = '.'; }
        else if (c === 'g') { L.bugs.push({ kind: 'glitch', x: x, y: y, dx: 0, dy: 0 }); c = '.'; }
        else if (c === 'r') { L.bugs.push({ kind: 'virus', x: x, y: y, dx: 1, dy: 0 }); c = '.'; }
        else if (c === 'm') { L.bugs.push({ kind: 'monitor', x: x, y: y, dx: 1, dy: 0 }); c = '.'; }
        else if (c === 'n') { L.bugs.push({ kind: 'monitor', x: x, y: y, dx: 0, dy: 1 }); c = '.'; }
        else if (c === 'o') L.frags.push([x, y]);
        else if (c === '1' || c === '2') L.portals[c] = [x, y];
        else if (c === 'E') L.exit = [x, y];
        cells.push(c);
      }
      L.grid.push(cells);
    });
    if (!L.start || !L.exit) throw new Error(def.title + ': needs P and E');
    if (('1' in L.portals) !== ('2' in L.portals)) throw new Error(def.title + ': portals come in pairs');
    return L;
  }

  function cell(L, x, y) {
    return x < 0 || y < 0 || x >= L.w || y >= L.h ? '#' : L.grid[y][x];
  }

  function newGame(L, opts) {
    return { L: L, body: [L.start.slice()], mask: 0, got: 0, total: L.frags.length, hasKey: false,
      bugs: L.bugs.map(function (b) { return { kind: b.kind, x: b.x, y: b.y, dx: b.dx, dy: b.dy, px: b.x, py: b.y }; }),
      status: 'play', cause: '', events: [], moves: 0, hard: !!(opts && opts.hard) };
  }

  // Squares no enemy enters: walls, corrupt sectors, doors, the exit, portals and the key.
  function blockedForBug(L, x, y) { const c = cell(L, x, y); return c === '#' || c === 'x' || c === 'D' || c === 'E' || c === '1' || c === '2' || c === 'K'; }
  function onBody(body, x, y, from) { for (let i = from || 0; i < body.length; i++) if (body[i][0] === x && body[i][1] === y) return true; return false; }

  function moveDust(L, b) {
    const o = { kind: b.kind, x: b.x, y: b.y, dx: b.dx, dy: b.dy };
    let tx = o.x + o.dx, ty = o.y + o.dy;
    if (blockedForBug(L, tx, ty)) {
      o.dx = -o.dx; o.dy = -o.dy; tx = o.x + o.dx; ty = o.y + o.dy;
      if (blockedForBug(L, tx, ty)) { tx = o.x; ty = o.y; }
    }
    o.x = tx; o.y = ty;
    return o;
  }

  // The virus keeps a wall on its left: turn left if it can, else straight on, else right, else back.
  function moveVirus(L, b) {
    const o = { kind: b.kind, x: b.x, y: b.y, dx: b.dx, dy: b.dy };
    let i = ORDER.findIndex(function (d) { return d[0] === b.dx && d[1] === b.dy; });
    if (i < 0) i = 1;
    for (const turn of [3, 0, 1, 2]) {
      const d = ORDER[(i + turn) % 4];
      if (!blockedForBug(L, b.x + d[0], b.y + d[1])) { o.dx = d[0]; o.dy = d[1]; o.x = b.x + d[0]; o.y = b.y + d[1]; return o; }
    }
    return o;
  }

  // Hall Monitor (Story 2): patrols like a dust bunny, but if Sip's head is in a straight line within
  // MONITOR_SIGHT squares with nothing in between (no wall, door, spike, Sip's body), it steps one square toward Sip.
  const MONITOR_SIGHT = 3;
  function monitorSees(L, b, head, body) {
    const ddx = head[0] - b.x, ddy = head[1] - b.y;
    if ((ddx !== 0 && ddy !== 0) || (ddx === 0 && ddy === 0)) return null;
    const dist = Math.abs(ddx) + Math.abs(ddy);
    if (dist > MONITOR_SIGHT) return null;
    const sx = Math.sign(ddx), sy = Math.sign(ddy);
    for (let k = 1; k < dist; k++) {
      const x = b.x + sx * k, y = b.y + sy * k;
      if (blockedForBug(L, x, y) || onBody(body, x, y, 1)) return null;
    }
    return [sx, sy];
  }
  function moveMonitor(L, b, head, body, taken) {
    const d = monitorSees(L, b, head, body);
    if (d && !taken.has((b.x + d[0]) + ',' + (b.y + d[1]))) {
      return { kind: b.kind, x: b.x + d[0], y: b.y + d[1], dx: b.dx, dy: b.dy, alert: true };
    }
    const o = moveDust(L, b);
    o.alert = false;
    return o;
  }

  // The glitch steps toward Sip's head, along the longer gap first; Pip's body and other enemies block it.
  function moveGlitch(L, b, head, body, taken) {
    const o = { kind: b.kind, x: b.x, y: b.y, dx: 0, dy: 0 };
    const gx = head[0] - b.x, gy = head[1] - b.y;
    const sx = Math.sign(gx), sy = Math.sign(gy);
    const tries = Math.abs(gx) >= Math.abs(gy) ? [[sx, 0], [0, sy]] : [[0, sy], [sx, 0]];
    for (const d of tries) {
      if (!d[0] && !d[1]) continue;
      const tx = b.x + d[0], ty = b.y + d[1];
      if (blockedForBug(L, tx, ty) || onBody(body, tx, ty, 1) || taken.has(tx + ',' + ty)) continue;
      o.dx = d[0]; o.dy = d[1]; o.x = tx; o.y = ty;
      return o;
    }
    return o;
  }

  // One move. Returns a NEW state; returns the same object when the move is ignored (reversing into the neck).
  function step(s, dirName) {
    if (s.status !== 'play') return s;
    const L = s.L, d = DIRS[dirName], head = s.body[0];
    let nx = head[0] + d[0], ny = head[1] + d[1];
    if (s.body.length > 1 && s.body[1][0] === nx && s.body[1][1] === ny) return s;
    const n = Object.assign({}, s, { events: [], moves: s.moves + 1 });
    const die = function (cause) { n.status = 'dead'; n.cause = cause; n.events.push('die'); return n; };
    const c = cell(L, nx, ny);
    // Phase skill: an armed phase lets Pip pass through ONE interior wall (the charge is spent on use).
    // The outer border stays solid, so Pip can never step onto the frame or leave the map.
    const inner = nx > 0 && ny > 0 && nx < L.w - 1 && ny < L.h - 1;
    if (c === '#' && (s.phase || 0) > 0 && inner) { n.phase = s.phase - 1; n.events.push('phase'); }
    else if (c === '#') return die('wall');
    if (c === 'x') return die('spike');
    if (c === 'D' && !s.hasKey) return die('door');
    if (c === 'E' && s.got < s.total) return die('gate');
    if (c === '1' || c === '2') { const o = L.portals[c === '1' ? '2' : '1']; nx = o[0]; ny = o[1]; n.events.push('portal'); }
    if (c === 'D' && s.hasKey && !s.opened) { n.opened = true; n.events.push('door'); }
    const fi = L.frags.findIndex(function (f) { return f[0] === nx && f[1] === ny; });
    const ate = fi >= 0 && !(s.mask & (1 << fi));
    const last = s.body.length - (ate ? 1 : 2); // the tail moves away unless Pip grows
    for (let i = 0; i <= last; i++) if (s.body[i][0] === nx && s.body[i][1] === ny) return die('self');
    n.body = [[nx, ny]].concat(s.body);
    if (!ate) n.body.pop();
    if (ate) { n.mask = s.mask | (1 << fi); n.got = s.got + 1; n.events.push(n.got === n.total ? 'last' : 'frag'); }
    if (cell(L, nx, ny) === 'K' && !s.hasKey) { n.hasKey = true; n.events.push('key'); }
    if (cell(L, nx, ny) === 'E') { n.status = 'won'; n.events.push('win'); return n; }
    // Hard Mode: the glitch hunts on EVERY step, not every second one.
    const glitchTurn = s.hard || n.moves % 2 === 0;
    const taken = new Set();
    // Freeze skill: while frozen steps remain, no enemy moves at all.
    const frozen = (s.frozen || 0) > 0;
    if (frozen) n.frozen = s.frozen - 1;
    n.bugs = s.bugs.map(function (b) {
      let o;
      if (frozen) o = { kind: b.kind, x: b.x, y: b.y, dx: b.dx, dy: b.dy, alert: false };
      else if (b.kind === 'glitch') o = glitchTurn ? moveGlitch(L, b, [nx, ny], n.body, taken) : { kind: b.kind, x: b.x, y: b.y, dx: 0, dy: 0 };
      else if (b.kind === 'virus') o = moveVirus(L, b);
      else if (b.kind === 'monitor') o = moveMonitor(L, b, [nx, ny], n.body, taken);
      else o = moveDust(L, b);
      o.px = b.x; o.py = b.y;
      taken.add(o.x + ',' + o.y);
      return o;
    });
    for (const b of n.bugs) {
      if (b.x === nx && b.y === ny) return die(b.kind);
      if (b.px === nx && b.py === ny && b.x === head[0] && b.y === head[1]) return die(b.kind);
    }
    if (n.bugs.some(function (b) { return b.kind === 'glitch' && Math.abs(b.x - nx) + Math.abs(b.y - ny) <= 2; })) n.events.push('near');
    return n;
  }

  function key(s) {
    return s.body.map(function (p) { return p[0] + ',' + p[1]; }).join(';') + '|' + s.mask + (s.hasKey ? 'k' : '') + (s.moves % 2) +
      '|' + s.bugs.map(function (b) { return b.x + ',' + b.y + ',' + b.dx + b.dy; }).join(';');
  }

  // Breadth-first search for a winning list of moves (used by the tests to prove every mission can be won).
  function solve(L, limit) {
    limit = limit || 600000;
    const start = newGame(L), seen = new Set([key(start)]), queue = [[start, -1, null]];
    for (let i = 0; i < queue.length && queue.length < limit; i++) {
      const s = queue[i][0];
      for (const dn of Object.keys(DIRS)) {
        const t = step(s, dn);
        if (t === s || t.status === 'dead') continue;
        if (t.status === 'won') {
          const path = [dn];
          for (let j = i; queue[j][1] !== -1; j = queue[j][1]) path.push(queue[j][2]);
          return path.reverse();
        }
        const k = key(t);
        if (!seen.has(k)) { seen.add(k); queue.push([t, i, dn]); }
      }
    }
    return null;
  }

  // Where to draw each piece of Pip, in squares, partway (f from 0 to 1) through a move from oldBody to body,
  // and which neighbouring pieces are joined. A piece that went through a portal slides into the entry portal
  // for the first half of the move, then appears on the exit portal. Pieces more than one square apart
  // (one on each side of the portal pair) are never joined, so no bar is drawn across the board.
  function pipPose(L, oldBody, body, f) {
    const pts = body.map(function (p, i) {
      const q = oldBody[Math.min(i, oldBody.length - 1)] || p;
      if (Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) <= 1) return [q[0] + (p[0] - q[0]) * f, q[1] + (p[1] - q[1]) * f];
      const id = cell(L, p[0], p[1]);
      const e = (id === '1' || id === '2') ? L.portals[id === '1' ? '2' : '1'] : null;
      if (e && f < 0.5 && Math.abs(e[0] - q[0]) + Math.abs(e[1] - q[1]) === 1) {
        const k = f * 2;
        return [q[0] + (e[0] - q[0]) * k, q[1] + (e[1] - q[1]) * k];
      }
      return [p[0], p[1]];
    });
    const links = pts.slice(0, -1).map(function (a, i) {
      const b = pts[i + 1];
      return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) <= 1.05;
    });
    return { pts: pts, links: links };
  }

  // B-button Undo: go back to the state before the last move (board, sparks, enemies, length),
  // but the undone step still counts, so an Undo never makes stars cheaper. Returns null if nothing to undo.
  function undo(before, now) {
    if (!before || !now || before === now) return null;
    return Object.assign({}, before, { events: ['undo'], spent: (now.spent || 0) + (now.moves - before.moves) });
  }
  // Steps the player really took, undone ones included: used for the HUD, stars and best routes.
  function stepsTaken(s) { return s.moves + (s.spent || 0); }

  // Pip-only Undo: rewinds Pip (body, length, sparks, key) to the step before, but the enemies
  // KEEP their moves and the enemy rhythm keeps ticking. Steps already taken still count.
  // Returns null when there is nothing to undo or an enemy now stands where Pip would return.
  function undoPip(before, now) {
    if (!before || !now || before === now) return null;
    const body = before.body.map(function (p) { return p.slice(); });
    for (const b of now.bugs) for (const p of body) if (b.x === p[0] && b.y === p[1]) return null;
    return Object.assign({}, now, { body: body, mask: before.mask, got: before.got,
      hasKey: before.hasKey, opened: before.opened, status: 'play', cause: '', events: ['undo'] });
  }

  // Chained Undo: rewind one entry of the move history (Pip only; enemies keep their moves).
  // history holds the states BEFORE each move, oldest first. Returns { state, hist } or null.
  function undoChain(history, now) {
    if (!history || !history.length || !now) return null;
    const back = undoPip(history[history.length - 1], now);
    if (!back) return null;
    return { state: back, hist: history.slice(0, -1) };
  }

  // REWIND plan: walk up to maxSteps entries of the move history (Pip only; enemies keep their moves).
  // Stops one step before an enemy that blocks a return square. Returns [{ state, hist }, ...].
  function rewindPlan(history, now, maxSteps) {
    const out = [];
    let cur = now, h = Array.isArray(history) ? history.slice() : [];
    for (let i = 0; i < (maxSteps || 0) && h.length; i++) {
      const next = undoChain(h, cur);
      if (!next) break;
      cur = next.state; h = next.hist;
      out.push({ state: cur, hist: h });
    }
    return out;
  }

  // What a square looks like right now: the key is gone once Sip has it (an Undo puts it back).
  function shownTile(L, s, x, y) {
    const c = cell(L, x, y);
    return (c === 'K' && s && s.hasKey) ? '.' : c;
  }

  const api = { DIRS: DIRS, parse: parse, cell: cell, shownTile: shownTile, newGame: newGame, step: step, undo: undo, undoPip: undoPip, undoChain: undoChain, rewindPlan: rewindPlan, stepsTaken: stepsTaken, solve: solve, key: key, pipPose: pipPose, monitorSees: monitorSees, MONITOR_SIGHT: MONITOR_SIGHT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Logic = api;
})(typeof self !== 'undefined' ? self : this);
