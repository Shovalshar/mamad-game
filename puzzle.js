import { watchDpr } from './art.js';

// Brick puzzle: 8x8 board, three pieces per tray, full rows and columns clear.
const N = 8;
// The reel's bricks are mostly blues; a few accents keep pieces readable.
export const COLORS = ['#5b93c7', '#7db4dc', '#3f75ad', '#94c9e4', '#4f9fb0', '#d9544d', '#e8b931', '#6aae4f'];
const BLUES = 5;
const S = (s) => s.split('/').flatMap((row, y) => [...row].map((c, x) => (c === '#' ? [x, y] : null)).filter(Boolean));
const SHAPES = [
  '#', '##', '#/#', '###', '#/#/#', '####', '#/#/#/#', '#####', '#/#/#/#/#',
  '##/##', '###/###/###', '###/###', '##/##/##',
  '#./##', '.#/##', '##/#.', '##/.#',
  '#../#../###', '..#/..#/###', '###/#../#..', '###/..#/..#',
  '###/.#.', '.#./###', '#./##/#.', '.#/##/.#',
  '##./.##', '.##/##.', '#./##/.#', '.#/##/#.',
].map(S);

const dims = (cells) => [Math.max(...cells.map((c) => c[0])) + 1, Math.max(...cells.map((c) => c[1])) + 1];
const rotate = (cells) => { const [, h] = dims(cells); return cells.map(([x, y]) => [h - 1 - y, x]); };
const clone = (o) => JSON.parse(JSON.stringify(o));

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

const DRAG_MIN = 10; // CSS px a finger must travel before a release counts as a drop

export function createPuzzle(cv, hooks) {
  const ctx = cv.getContext('2d');
  let st, prev = null, W, H, cs, m, bx, by, trayY, dpr = 1, drag = null, fx = [], chips = [], pops = new Map(), target = null, hover = null, aim = null, pv = null, raf = 0, shake = 0;
  let bgC = null, sprites = [], comboT = 0;
  // deal(n) gives the seeded stream for the n-th tray of the daily challenge; null in normal play.
  let deal = null, rnd = Math.random;

  const fresh = () => ({ grid: Array(N * N).fill(-1), tray: [null, null, null], score: 0, streak: 0, over: false, mult: 0, dbl: 0, hammer: 0, deals: 0, lines: 0, top: 0 });

  // Fit shaft + board + tray (11.8 cells tall) into the stage box, both ways.
  function resize() {
    dpr = window.devicePixelRatio || 1;
    const box = cv.parentElement;
    const bw = box.clientWidth || 360, bh = box.clientHeight || 640;
    if (!box.clientWidth) return;
    cs = Math.max(16, Math.min((bw - 4) / (N + 1), (bh - 4) / (N + 4.1)));
    m = cs * 0.5;
    W = Math.floor(cs * N + 2 * m); bx = m; by = m;
    trayY = by + cs * N + m * 0.6;
    H = Math.round(trayY + cs * 3);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildArt();
  }

  // Static art, drawn once per size: the rock shaft, the dark board and its grid; one sprite per brick colour.
  function buildArt() {
    bgC = document.createElement('canvas');
    bgC.width = cv.width; bgC.height = Math.round((by + cs * N + m) * dpr);
    const g = bgC.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.fillStyle = '#030303'; g.fillRect(m * .4, m * .4, W - m * .8, W - m * .8);
    // Layered outcrops fade into the cut face, with a broken seam along the rim.
    g.save();
    g.translate(W / 2, W / 2); g.lineJoin = 'round';
    for (let side = 0; side < 4; side++) {
      g.rotate(Math.PI / 2); g.save(); g.translate(-W / 2, -W / 2);
      for (const [i, color] of ['#100d0d', '#211b18', '#332b25', '#392f28'].entries()) {
        g.fillStyle = color;
        g.beginPath(); g.moveTo(0, m * .4);
        for (let x = 0; x < W;) {
          const w = m * (.4 + rnd() * 1.3);
          const y = m * (.97 - i * .19 + rnd() * .18);
          g.quadraticCurveTo(x + w * .45, y + m * .3, x + w, y - m * rnd() * .4);
          x += w;
        }
        for (let x = W; x >= 0; x -= m * .5) g.lineTo(x, rnd() * m * .36);
        g.closePath(); g.fill();
      }
      for (let i = 0; i < 20; i++) {
        const x = rnd() * W, y = m * (.12 + rnd() * .54);
        g.beginPath(); g.moveTo(x, y);
        for (let j = 0; j < 5; j++) g.lineTo(x + j * m * .22, y + m * (rnd() - .5) * .28);
        g.strokeStyle = '#191210a8'; g.lineWidth = .7 + rnd(); g.stroke();
        g.beginPath(); g.ellipse(x, y + m * .19, m * (.1 + rnd() * .26), m * .13, rnd(), 0, 7);
        g.fillStyle = i % 2 ? '#584b3c70' : '#100c0a66'; g.fill();
      }
      g.restore();
    }
    g.restore();
    g.fillStyle = '#020203'; g.fillRect(bx - 2, by - 2, cs * N + 4, cs * N + 4);
    g.strokeStyle = '#0d0c0d'; g.lineWidth = 1.4;
    for (let i = 0; i < 15; i++) {
      let x = bx + rnd() * cs * N, y = by + rnd() * cs * N;
      g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 5; j++) {
        const cx = x + rnd() * m, cy = y - rnd() * m;
        x += (rnd() - .5) * cs; y += (rnd() - .5) * cs;
        g.quadraticCurveTo(cx, cy, x, y);
      }
      g.stroke();
    }
    g.strokeStyle = '#353337'; g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i <= N; i++) { g.moveTo(bx + i * cs, by); g.lineTo(bx + i * cs, by + cs * N); g.moveTo(bx, by + i * cs); g.lineTo(bx + cs * N, by + i * cs); }
    g.stroke();
    sprites = COLORS.map((c) => brickSprite(c, cs));
  }
  // A brick tile like the reel's: two courses with offset mortar joints, a light top edge, a dark outline.
  function brickSprite(color, s) {
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(s * dpr);
    const g = c.getContext('2d');
    g.scale(c.width / 60, c.height / 60);
    g.fillStyle = '#10141b'; g.fillRect(0, 0, 60, 60);
    // The two half bricks join the neighbouring cells without another vertical joint.
    for (const [x, y] of [[0, 0], [-30, 30], [30, 30]]) {
      g.save(); g.translate(x, y);
      const face = g.createLinearGradient(0, 0, 0, 30);
      face.addColorStop(0, shade(color, -.22)); face.addColorStop(.23, shade(color, -.08));
      face.addColorStop(.48, color); face.addColorStop(.77, shade(color, -.055));
      face.addColorStop(1, shade(color, -.26));
      g.beginPath(); g.roundRect(1, 1, 58, 28, 3);
      g.fillStyle = face; g.fill();
      const sides = g.createLinearGradient(0, 0, 60, 0);
      sides.addColorStop(0, '#0a0c1770'); sides.addColorStop(.13, 'transparent');
      sides.addColorStop(.88, 'transparent'); sides.addColorStop(1, '#0a0c1770');
      g.fillStyle = sides; g.fill();
      g.strokeStyle = '#dcfaff22'; g.lineWidth = 1;
      g.stroke(new Path2D('M8 17l7-5 3 1 4-3m-3 7 8-4 2 1 6-2m7 7 4-3'));
      g.restore();
    }
    g.fillStyle = '#11151b45'; g.fillRect(0, 0, 60, 60);
    return c;
  }

  const canPlace = (cells, gx, gy, grid = st.grid) => cells.every(([x, y]) => {
    const X = gx + x, Y = gy + y;
    return X >= 0 && Y >= 0 && X < N && Y < N && grid[Y * N + X] < 0;
  });
  function fitsAnywhere(cells, grid = st.grid) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (canPlace(cells, x, y, grid)) return true;
    return false;
  }
  const randomColor = () => (rnd() < 0.78 ? Math.floor(rnd() * BLUES) : BLUES + Math.floor(rnd() * (COLORS.length - BLUES)));
  const randomPiece = () => ({ cells: SHAPES[Math.floor(rnd() * SHAPES.length)], color: randomColor() });
  // Bricks already on the board when the game starts (a crowded night in the campaign). At most two per
  // row and column, so they never complete a line by themselves.
  function junk(n) {
    const rows = Array(N).fill(0), cols = Array(N).fill(0);
    for (let tries = 0; n > 0 && tries < 500; tries++) {
      const k = Math.floor(Math.random() * N * N), x = k % N, y = Math.floor(k / N);
      if (st.grid[k] >= 0 || rows[y] >= 2 || cols[x] >= 2) continue;
      st.grid[k] = Math.floor(Math.random() * COLORS.length); rows[y]++; cols[x]++; n--;
    }
  }
  // Daily: the n-th tray is three pieces from its own seeded stream, 3 draws per piece, never looking at
  // the board, so every player gets the same trays in the same order whatever they did on the board.
  // Normal play retries until one piece fits.
  function refill() {
    if (deal) {
      rnd = deal(st.deals++);
      st.tray = [randomPiece(), randomPiece(), randomPiece()];
      rnd = Math.random;
      return;
    }
    let set;
    for (let i = 0; i < 30; i++) {
      set = [randomPiece(), randomPiece(), randomPiece()];
      if (set.some((p) => fitsAnywhere(p.cells))) break;
    }
    st.tray = set;
  }
  // Abilities that bring new pieces stay off the daily sequence.
  function reroll() {
    const d = deal; deal = null;
    refill();
    deal = d;
  }
  function fullLines(grid) {
    const rows = [], cols = [];
    for (let i = 0; i < N; i++) {
      let r = true, c = true;
      for (let j = 0; j < N; j++) { if (grid[i * N + j] < 0) r = false; if (grid[j * N + i] < 0) c = false; }
      if (r) rows.push(i);
      if (c) cols.push(i);
    }
    return { rows, cols };
  }
  function clearCells(keys) {
    const now = performance.now();
    let n = 0;
    keys.forEach((k) => {
      if (st.grid[k] < 0) return;
      fx.push({ k, color: st.grid[k], t0: now + (n % 8) * 18 });
      if (chips.length < 220) for (let i = 0; i < 3; i++) chips.push({ x: bx + (k % N + 0.5) * cs, y: by + (Math.floor(k / N) + 0.5) * cs, vx: (Math.random() - 0.5) * cs * 9, vy: -Math.random() * cs * 9 - cs * 2, r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, c: COLORS[st.grid[k]], s: cs * (0.14 + Math.random() * 0.14), t0: now });
      st.grid[k] = -1; n++;
    });
    return n;
  }
  function checkOver() {
    const stuck = !st.tray.some((t) => t && fitsAnywhere(t.cells));
    if (stuck && !st.over) { st.over = true; hooks.onOver?.(st.score); }
    else if (!stuck && st.over) { st.over = false; hooks.onRevive?.(); }
  }

  function place(i, gx, gy) {
    prev = clone({ grid: st.grid, tray: st.tray, score: st.score, streak: st.streak, mult: st.mult, dbl: st.dbl, deals: st.deals });
    const p = st.tray[i];
    const pnow = performance.now();
    p.cells.forEach(([x, y]) => { const k = (gy + y) * N + gx + x; st.grid[k] = p.color; pops.set(k, pnow); });
    const boost = st.mult > 0 ? 2 : 1;
    st.score += p.cells.length * boost;
    if (st.mult > 0) st.mult--;
    st.tray[i] = null;
    hooks.onPlace?.(p.cells.length);
    const { rows, cols } = fullLines(st.grid);
    const lines = rows.length + cols.length;
    if (lines) {
      st.streak++; comboT = performance.now();
      const keys = new Set();
      rows.forEach((r) => { for (let x = 0; x < N; x++) keys.add(r * N + x); });
      cols.forEach((c) => { for (let y = 0; y < N; y++) keys.add(y * N + c); });
      clearCells(keys);
      let gain = lines * 10 * lines + (st.streak - 1) * 10;
      let coinMul = 1;
      gain *= boost;
      if (st.dbl > 0) { gain *= 2; coinMul = 2; st.dbl--; }
      st.score += gain;
      st.lines += lines; st.top = Math.max(st.top, st.streak);
      shake = Math.min(12, 3 + lines * 3);
      hooks.onClear?.({ lines, streak: st.streak, gain, coins: lines * coinMul, empty: st.grid.every((v) => v < 0) });
    } else st.streak = 0;
    if (st.tray.every((t) => !t)) refill();
    hooks.onScore?.(st.score, st);
    checkOver();
  }

  // Abilities. Returns 'target' when the player must tap a cell next, true when done, false when not possible.
  function useAbility(id) {
    switch (id) {
      case 'bomb': case 'row': case 'cross': target = { id }; return 'target';
      case 'hammer': st.hammer = 3; target = { id }; return 'target';
      case 'shuffle': reroll(); break;
      case 'singles': st.tray = [0, 1, 2].map(() => ({ cells: [[0, 0]], color: randomColor() })); break;
      case 'undo':
        if (!prev) return false;
        Object.assign(st, clone(prev)); prev = null; break;
      case 'clearCenter': { const k = []; for (let y = 2; y < 6; y++) for (let x = 2; x < 6; x++) k.push(y * N + x); clearCells(k); shake = 8; break; }
      case 'double': st.dbl = 3; break;
      case 'live': st.mult = 5; break;
      case 'bottom': { const k = []; for (let y = 6; y < 8; y++) for (let x = 0; x < N; x++) k.push(y * N + x); clearCells(k); shake = 8; break; }
      case 'rotate': st.tray = st.tray.map((p) => p && { ...p, cells: rotate(p.cells) }); break;
      default: return false;
    }
    hooks.onScore?.(st.score, st);
    checkOver();
    return true;
  }
  function targetCells(id, cx, cy) {
    const k = [];
    if (id === 'bomb') { for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) if (x >= 0 && y >= 0 && x < N && y < N) k.push(y * N + x); }
    if (id === 'row' || id === 'cross') for (let x = 0; x < N; x++) k.push(cy * N + x);
    if (id === 'cross') for (let y = 0; y < N; y++) k.push(y * N + cx);
    if (id === 'hammer') k.push(cy * N + cx);
    return k;
  }
  // What an instant ability is about to do, drawn before the player confirms it.
  const PREVIEW_TRAY = ['shuffle', 'singles', 'rotate'];
  function previewCells(id) {
    const k = [];
    if (id === 'clearCenter') for (let y = 2; y < 6; y++) for (let x = 2; x < 6; x++) k.push(y * N + x);
    if (id === 'bottom') for (let y = 6; y < 8; y++) for (let x = 0; x < N; x++) k.push(y * N + x);
    if (id === 'undo' && prev) for (let i = 0; i < N * N; i++) if (st.grid[i] >= 0 && prev.grid[i] < 0) k.push(i);
    return k;
  }
  function applyTarget(cx, cy) {
    const id = target.id;
    if (id === 'hammer' && st.grid[cy * N + cx] < 0) { hooks.onInvalid?.(); return; }
    clearCells(targetCells(id, cx, cy));
    shake = id === 'hammer' ? 4 : 9;
    hooks.onTargetHit?.(id);
    if (id === 'hammer' && --st.hammer > 0) { hooks.onScore?.(st.score, st); checkOver(); return; }
    target = null; hover = null; aim = null;
    hooks.onTargetDone?.();
    hooks.onScore?.(st.score, st);
    checkOver();
  }

  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function brick(x, y, s, color, alpha = 1) {
    const img = sprites[color];
    if (!img) return;
    ctx.globalAlpha = alpha;
    const left = Math.round(x * dpr), top = Math.round(y * dpr);
    ctx.drawImage(img, left / dpr, top / dpr, (Math.round((x + s) * dpr) - left) / dpr, (Math.round((y + s) * dpr) - top) / dpr);
    ctx.globalAlpha = 1;
  }
  function dragGeom() {
    const [pw, ph] = dims(drag.p.cells);
    const left = drag.x - (pw * cs) / 2;
    const top = drag.touch ? drag.y - ph * cs - cs * 1.2 : drag.y - (ph * cs) / 2;
    const gx = Math.round((left - bx) / cs), gy = Math.round((top - by) / cs);
    return { left, top, gx, gy, ok: canPlace(drag.p.cells, gx, gy) };
  }

  function draw(now) {
    raf = requestAnimationFrame(draw);
    try { frame(now); } catch (e) { console.error(e); }
  }
  function frame(now) {
    if ((window.devicePixelRatio || 1) !== dpr) resize(); // backup for browsers that miss the media query change
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (shake > 0.2) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.86; }
    if (bgC) ctx.drawImage(bgC, 0, 0, W, bgC.height / dpr);
    if (target) {
      ctx.save(); ctx.setLineDash([10, 8]); ctx.lineDashOffset = -now / 30; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
      ctx.strokeRect(bx - 3, by - 3, cs * N + 6, cs * N + 6); ctx.restore();
    }

    let ghost = null; const tint = new Set(); const danger = new Set();
    if (drag) {
      const g = dragGeom();
      if (g.ok) {
        ghost = g;
        const tmp = st.grid.slice();
        drag.p.cells.forEach(([x, y]) => { tmp[(g.gy + y) * N + g.gx + x] = drag.p.color; });
        const { rows, cols } = fullLines(tmp);
        rows.forEach((r) => { for (let x = 0; x < N; x++) tint.add(r * N + x); });
        cols.forEach((c) => { for (let y = 0; y < N; y++) tint.add(y * N + c); });
      }
    }
    const bad = target && hover && target.id === 'hammer' && st.grid[hover[1] * N + hover[0]] < 0;
    if (target && hover && !bad) targetCells(target.id, hover[0], hover[1]).forEach((k) => danger.add(k));
    if (pv) previewCells(pv).forEach((k) => danger.add(k));
    if (target && hover) {
      // guides along the row and column, so the aim shows past the finger
      ctx.fillStyle = bad ? 'rgba(255,255,255,.12)' : 'rgba(255,210,63,.16)';
      ctx.fillRect(bx, by + hover[1] * cs, cs * N, cs); ctx.fillRect(bx + hover[0] * cs, by, cs, cs * N);
    }

    for (let k = 0; k < N * N; k++) {
      const v = st.grid[k];
      if (v < 0 && !danger.has(k)) continue;
      const px = bx + (k % N) * cs, py = by + Math.floor(k / N) * cs;
      if (v >= 0) {
        const pt = pops.get(k);
        if (pt != null) {
          const t = (now - pt) / 170;
          if (t >= 1) pops.delete(k);
          else { const s = cs * (1 + 0.18 * Math.sin(t * Math.PI)); brick(px + (cs - s) / 2, py + (cs - s) / 2, s, tint.has(k) ? drag.p.color : v); continue; }
        }
        brick(px, py, cs, tint.has(k) ? drag.p.color : v);
        if (tint.has(k)) { ctx.fillStyle = 'rgba(255,255,255,' + (0.18 + 0.12 * Math.sin(now / 90)) + ')'; ctx.fillRect(px, py, cs, cs); }
      }
      if (danger.has(k)) { ctx.fillStyle = `rgba(255,80,60,${0.42 + 0.14 * Math.sin(now / 110)})`; ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2); }
    }
    if (pv === 'undo' && prev) prev.grid.forEach((v, i) => { if (v >= 0 && st.grid[i] < 0) brick(bx + (i % N) * cs, by + Math.floor(i / N) * cs, cs, v, 0.45); });
    if (ghost) drag.p.cells.forEach(([x, y]) => brick(bx + (ghost.gx + x) * cs, by + (ghost.gy + y) * cs, cs, drag.p.color, 0.35));

    fx = fx.filter((f) => now - f.t0 < 320);
    fx.forEach((f) => {
      const t = Math.max(0, (now - f.t0) / 320), s = cs * (1 + t * 0.5);
      const x = bx + (f.k % N) * cs + (cs - s) / 2, y = by + Math.floor(f.k / N) * cs + (cs - s) / 2;
      brick(x, y, s, f.color, 1 - t);
      if (t < 0.35) { ctx.fillStyle = `rgba(255,255,255,${0.7 - t * 2})`; ctx.fillRect(x, y, s, s); }
    });
    if (chips.length) {
      const g = cs * 26;
      chips = chips.filter((c) => now - c.t0 < 900);
      for (const c of chips) {
        const t = (now - c.t0) / 1000;
        const x = c.x + c.vx * t, y = c.y + c.vy * t + 0.5 * g * t * t;
        ctx.save(); ctx.translate(x, y); ctx.rotate(c.r + c.vr * t); ctx.globalAlpha = Math.max(0, 1 - t / 0.9);
        ctx.fillStyle = '#141a22'; ctx.fillRect(-c.s / 2 - 1, -c.s / 2 - 1, c.s + 2, c.s * 0.7 + 2);
        ctx.fillStyle = c.c; ctx.fillRect(-c.s / 2, -c.s / 2, c.s, c.s * 0.7);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    // combo multiplier, bottom corner of the shaft like the reel
    const mul = Math.max(1, st.streak);
    const bump = Math.max(0, 1 - (now - comboT) / 300);
    ctx.save();
    ctx.translate(bx + cs * N - 2, by + cs * N + m * 0.55);
    ctx.scale(1 + bump * 0.6, 1 + bump * 0.6);
    ctx.font = `700 ${Math.round(m * 0.95)}px Fredoka, Rubik, sans-serif`;
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr';
    ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.strokeText('x' + mul, 0, 0);
    ctx.fillStyle = mul > 1 ? '#ffd23f' : '#fff'; ctx.fillText('x' + mul, 0, 0);
    ctx.restore();

    const slotW = W / 3;
    // A preview shows the tray the ability leaves: undo brings back the old one (playable on the old board),
    // singles and shuffle fill all three slots, empty ones too.
    const undoing = pv === 'undo' && prev, grid = undoing ? prev.grid : st.grid;
    [0, 1, 2].forEach((i) => {
      const p0 = (undoing ? prev.tray : st.tray)[i];
      if (drag && drag.i === i) return;
      const p = pv === 'singles' ? { cells: [[0, 0]], color: p0 ? p0.color : 0 } : pv === 'shuffle' && !p0 ? { cells: [], color: 0 }
        : !p0 ? null : pv === 'rotate' ? { ...p0, cells: rotate(p0.cells) } : p0;
      if (!p) return;
      const [pw, ph] = p.cells.length ? dims(p.cells) : [1, 1];
      const sc = Math.min(0.55, (slotW * 0.8) / (pw * cs), 2.6 / ph);
      const s = cs * sc, cx = W - slotW * (i + 0.5), cy = trayY + cs * 1.4;
      const ok = fitsAnywhere(p.cells, grid), fade = pv === 'shuffle' ? 0.25 : 1;
      p.cells.forEach(([x, y]) => brick(cx - (pw * s) / 2 + x * s, cy - (ph * s) / 2 + y * s, s, p.color, (ok ? 1 : 0.3) * fade));
      if (pv === 'shuffle') {
        ctx.save(); ctx.font = `700 ${Math.round(cs * 0.9)}px Fredoka, Rubik, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.strokeText('?', cx, cy); ctx.fillStyle = '#ffd23f'; ctx.fillText('?', cx, cy); ctx.restore();
      }
    });
    if (PREVIEW_TRAY.includes(pv) || pv === 'undo') {
      ctx.save(); ctx.setLineDash([8, 6]); ctx.lineDashOffset = -now / 30; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
      ctx.strokeRect(6, trayY + cs * 0.1, W - 12, cs * 2.6); ctx.restore();
    }
    if (drag) {
      const g = dragGeom();
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      drag.p.cells.forEach(([x, y]) => ctx.fillRect(g.left + x * cs + cs * 0.12, g.top + y * cs + cs * 0.16, cs, cs));
      drag.p.cells.forEach(([x, y]) => brick(g.left + x * cs, g.top + y * cs, cs, drag.p.color, 1));
    }
  }

  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const cellAt = (x, y) => { const cx = Math.floor((x - bx) / cs), cy = Math.floor((y - by) / cs); return cx >= 0 && cy >= 0 && cx < N && cy < N ? [cx, cy] : null; };
  cv.addEventListener('pointerdown', (e) => {
    if (!st) return;
    const [x, y] = pos(e);
    e.preventDefault();
    if (!raf) return; // paused
    if (drag) return; // a second finger never steals the piece
    if (pv) return; // the player confirms or cancels the preview first
    if (target) {
      // Aim with the finger down; the hit lands on release, and releasing off the board cancels.
      if (aim != null) return;
      aim = e.pointerId; hover = cellAt(x, y);
      try { cv.setPointerCapture(e.pointerId); } catch {}
      hooks.onAim?.(!!hover);
      return;
    }
    if (st.over || y < trayY - cs * 0.3) return;
    const i = 2 - Math.min(2, Math.floor(x / (W / 3)));
    if (!st.tray[i]) return;
    drag = { i, p: st.tray[i], x, y, sx: x, sy: y, moved: false, id: e.pointerId, touch: e.pointerType !== 'mouse' };
    hooks.onPick?.();
    try { cv.setPointerCapture(e.pointerId); } catch {}
  });
  cv.addEventListener('pointermove', (e) => {
    const [x, y] = pos(e);
    if (drag) { if (e.pointerId === drag.id) { drag.x = x; drag.y = y; if (Math.hypot(x - drag.sx, y - drag.sy) >= DRAG_MIN) drag.moved = true; } }
    else if (target && (aim === e.pointerId || (aim == null && e.pointerType === 'mouse'))) hover = cellAt(x, y);
  });
  cv.addEventListener('pointerup', (e) => {
    if (!raf) { aim = null; hover = null; return; } // paused: a held aim never fires behind the pause card
    if (target && aim === e.pointerId) {
      aim = null;
      const c = cellAt(...pos(e));
      if (e.pointerType !== 'mouse') hover = null;
      if (c) applyTarget(c[0], c[1]); else hooks.onAim?.(false);
      return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    const [x, y] = pos(e); drag.x = x; drag.y = y;
    if (Math.hypot(x - drag.sx, y - drag.sy) >= DRAG_MIN) drag.moved = true;
    const g = dragGeom(), i = drag.i, moved = drag.moved;
    drag = null;
    if (!moved) return; // a tap is not a drop: the piece goes back to the tray
    if (g.ok) place(i, g.gx, g.gy);
    else if (g.top < by + cs * N) hooks.onInvalid?.();
  });
  const cancel = (e) => {
    if (drag && (!e || e.pointerId === drag.id)) drag = null;
    if (aim != null && (!e || e.pointerId === aim)) { aim = null; hover = null; }
  };
  cv.addEventListener('pointercancel', cancel);
  cv.addEventListener('lostpointercapture', cancel);
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  new ResizeObserver(() => { if (st) resize(); }).observe(cv.parentElement);
  watchDpr(() => { if (st) resize(); });

  return {
    start(opts = {}) { deal = opts.deal || null; rnd = Math.random; st = fresh(); junk(opts.junk || 0); prev = null; target = null; aim = null; pv = null; fx = []; chips = []; pops.clear(); refill(); resize(); hooks.onScore?.(0, st); if (!raf) raf = requestAnimationFrame(draw); },
    stop() { cancelAnimationFrame(raf); raf = 0; drag = null; aim = null; hover = null; },
    pause() { cancelAnimationFrame(raf); raf = 0; drag = null; aim = null; hover = null; },
    resume() { if (!raf && st) raf = requestAnimationFrame(draw); },
    useAbility,
    // Cancelling re-checks the board: hits already made may have opened room for a piece.
    cancelTarget() { target = null; hover = null; aim = null; if (st) { st.hammer = 0; checkOver(); } },
    // Show (id) or hide (null) what an instant ability would do. Undo with nothing to undo has no preview.
    preview(id) { if (id === 'undo' && !prev) return false; pv = id; drag = null; return true; },
    get previewing() { return pv; },
    get paused() { return !raf; },
    get state() { return st; },
    get targeting() { return !!target; },
    get dragging() { return !!drag; },
    // board geometry in CSS px, for tests that drag pieces like a player
    get geom() { return { bx, by, cs, trayY, W }; },
  };
}
