// כיפת ממ״ד: tap the sky to send an interceptor; its blast takes out what falls inside it.
// Each stage runs on a clock; survive it and the next stage starts. The character's weapon charges on kills.
import { SKYLINE, WEAPONS, weaponSvg, svgImage, watchDpr } from './art.js';
import { mulberry32 } from './daily.js';

const OL = '#1d1a1e';
const HIT = 20; // health lost per hit, out of 100

export function createIntercept(cv, hooks) {
  const ctx = cv.getContext('2d');
  let W, H, k, ground, turret, dpr = 1, st, raf = 0, last = 0, bg = null, sprites = {}, weaponImg = null, weaponId = 'interceptor';
  const sky = svgImage(SKYLINE);
  // What falls, where and when is planned when a stage starts. The daily challenge passes rngFor(stage), a
  // seeded stream per stage, so a stage is the same for everyone however the last one went. Effects stay on Math.random.
  let rngFor = null;

  // ---------- static art (once per size) ----------
  function resize() {
    dpr = window.devicePixelRatio || 1;
    const stage = cv.closest('.stage'), frame = cv.parentElement;
    const pad = frame === stage ? 0 : 26; // frame padding + borders on both sides
    const bw = (stage.clientWidth || 360) - pad, bh = (stage.clientHeight || 600) - pad - 6;
    W = Math.floor(bw);
    H = Math.floor(Math.min(W * 1.95, bh));
    if (H < W * 1.1) W = Math.floor(H / 1.1); // very short screens: narrow the sky instead of overflowing
    k = W / 400;
    ground = H - 78 * k;           // where missiles hit: the hills line
    turret = { x: W / 2, y: H + 6 * k, r: 44 * k };
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildBg();
    buildSprites();
  }
  function paint(g, d, fill, stroke = '#100e18', width = 2) {
    const p = new Path2D(d);
    if (fill) { g.fillStyle = fill; g.fill(p); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(p); }
  }
  function buildBg() {
    bg = document.createElement('canvas');
    bg.width = cv.width; bg.height = cv.height;
    const g = bg.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#90d4df'); grd.addColorStop(1, '#a0dbe0');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    // the reel's sky: soft horizontal brush streaks
    for (let i = 0; i < 32; i++) {
      const y = i * 19 * k, x = (i * 103 % 190 - 180) * k;
      g.fillStyle = i % 3 ? 'rgba(240,255,255,.12)' : 'rgba(34,159,181,.13)';
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(W * .37, y + (i % 4 - 2) * 12 * k, x + W * 1.4, y - (i % 5) * 6 * k);
      g.lineTo(x + W * 1.4, y + (i % 3) * 9 * k);
      g.lineTo(x, y + (6 + i % 4 * 4) * k); g.fill();
    }
    const img = sky.img;
    if (img && img.complete && img.naturalWidth) {
      const sh = W * 0.65;
      g.drawImage(img, 0, H - sh, W, sh);
    }
    for (const [x, y, dx, dy] of [[0, 0, 1, 0], [W, 0, -1, 0], [0, 0, 0, 1], [0, H, 0, -1]]) {
      const edge = g.createLinearGradient(x, y, x + dx * 17 * k, y + dy * 17 * k);
      edge.addColorStop(0, 'rgba(24,18,9,.52)'); edge.addColorStop(1, 'transparent');
      g.fillStyle = edge; g.fillRect(0, 0, W, H);
    }
    g.translate(turret.x, H); g.scale(k, k); g.lineJoin = 'round';
    paint(g, 'M-65 4C-60-29-30-44 0-44Q45-44 64 4Z', '#999cb6', '#0a0911', 3);
    paint(g, 'M-61 2Q-49-38-3-43Q-42-37-53 2M6-42Q46-36 60 2H54Q43-28 6-42', '#dcdde4', null);
    paint(g, 'M1-23L32-24 36-6 2-4Z', '#dadcf2');
    paint(g, 'M-63 2Q-42-46 1-44L3 10H-64ZM39 7L40-3H59L65 7', '#a5a4a2');
    paint(g, 'M-61 0Q-48-34-9-42Q-42-31-54 0', '#deddd9', null);
    g.fillStyle = '#17161e';
    for (const [x, y] of [[-3,-20], [-2,-7], [-2,-2], [29,-21], [32,-9]]) {
      g.beginPath(); g.arc(x, y, 1.2, 0, 7); g.fill();
    }
  }
  // Draw upright in a 100-unit space, then cache facing right for sprite().
  function missileSprite(kind, len) {
    const c = document.createElement('canvas'), w = len * k, h = w * .42;
    c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    const g = c.getContext('2d');
    g.scale(c.width / 100, c.height / 42); g.translate(0, 21); g.rotate(-Math.PI / 2);
    g.lineJoin = g.lineCap = 'round';
    if (kind === 'shot') {
      paint(g, 'M-3 68l-4-4v9l4 3m6-8 4-4v9l-4 3', '#fffdf9', '#110e15', 1.3);
      paint(g, 'M-4 3V86Q-3 96 0 99Q3 96 4 86V3Q3 0-4 3Z', '#e5e2e2');
      paint(g, 'M-3 9h1.6v77H-3ZM2 8h1v78H1Z', '#fff', null);
      paint(g, 'M-4 9q4-2 8 0V3q-4-3-8 0ZM-4 87h8L0 99Z', '#14131b');
      paint(g, 'M-2 88h2v8Z', '#b9bcc5', null);
      paint(g, 'M-1 67h2v7h-2Z', '#fff', '#151018', 1);
    } else {
      const cluster = kind === 'cluster', man = kind === 'maneuver';
      paint(g, 'M-10 20L-16 26Q-19 28-17 3l3 13 5 2M10 20l6 6q3 2 1-23l-3 13-5 2', man ? '#4d5a3c' : '#c3bdc6');
      if (man) paint(g, 'M-10 66l-7-8v12l7 6M10 66l7-8v12l-7 6', '#4d5a3c'); // canards: it steers
      paint(g, 'M-10 4Q0 0 10 3L12 70Q10 85 0 99Q-11 83-12 70Z', cluster ? '#efb5ac' : man ? '#7d8c61' : '#dedadc');
      paint(g, 'M-9 5l-2 62 2 10L0 96-7 68-6 5Z', man ? '#a7b48a' : '#fff8f0', null);
      paint(g, 'M6 4L4 75 0 97Q9 83 11 70L9 4Z', cluster ? '#b37176' : man ? '#4f5a3d' : '#a59fa8', null);
      paint(g, 'M-10 5Q0 3 10 4V2Q0 0-10 3Z', '#090911');
      paint(g, 'M0 8L-3 26Q0 30 3 26Z', '#c1b9ba', '#141119', 1.4);
      paint(g, 'M-12 59q12 6 24 0v4q-12 6-24 0ZM-12 70q12 7 24 0l-1 4q-10 7-22 0Z', cluster || man ? '#de3b2b' : '#efc33e', '#171217', 1.65);
      paint(g, 'M-9 48h4m-4 3h4m-4 3h4m-4 3h4', null, '#dc3427', 1.4);
    }
    return { c, w, h };
  }
  // A delta-wing UAV seen from above, nose right, with a pusher propeller at the tail.
  function droneSprite() {
    const c = document.createElement('canvas'), s = 46 * k;
    c.width = c.height = Math.ceil(s * dpr);
    const g = c.getContext('2d'); g.scale(c.width / 50, c.height / 50); g.translate(25, 25); g.lineJoin = 'round';
    paint(g, 'M14 0L-11-20-14-19-9 0-14 19-11 20Z', '#c9c5b2', OL, 2);
    paint(g, 'M-11-20l-4-2m4 24 0 0M-11 20l-4 2', null, OL, 2);
    paint(g, 'M12-1L-10-17-9-6Z', '#e6e2cf', null);
    paint(g, 'M20 0Q17-3 4-3H-13V3H4Q17 3 20 0Z', '#8e8b7c', OL, 1.8);
    paint(g, 'M8-2l-1 4', null, '#de3b2b', 1.6);
    g.globalAlpha = .45; paint(g, 'M-16-8Q-19 0-16 8Q-13 0-16-8Z', '#3a3a3a', null); g.globalAlpha = 1;
    return { c, w: s, h: s };
  }
  function blastSprite() {
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(170 * k * dpr);
    const g = c.getContext('2d');
    g.scale(c.width / 240, c.height / 240); g.lineCap = 'round';
    const yellow = '#ffc00c', orange = '#d87016', line = '#c85719';
    paint(g, 'M78 79C51 32 97 17 128 47C184-5 239 89 182 116C220 170 130 225 89 146C-9 220-32 102 78 79Z', yellow, null);
    paint(g, 'M78 79C117 84 105 70 77 78C4 94-21 202 83 150Q116 131 113 109Q84 120 86 151C118 216 240 194 177 112Q161 113 173 119C239 102 198-2 146 44Q129 58 135 72C117 25 48 25 78 79Z', null, line, 1.8);
    paint(g, 'M92 96C62 42 131 37 133 82C184 79 190 153 147 153Q126 151 120 129C68 180 21 132 92 96Z', orange, null);
    paint(g, 'M83 151Q83 124 111 108Q121 109 99 134M160 162l25 34m-35-15 12 48M24 225l20-37M1 72l37-5m98-34 22-22', null, line, 1.45);
    for (const [x, y, r, color] of [[44,33,22,yellow],[70,199,18,yellow],[213,153,16,yellow],[25,90,10,orange],[164,56,14,orange]]) {
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = color; g.fill();
    }
    paint(g, 'M36 29C47 8 70 32 46 50C34 57 17 21 36 29ZM65 186c20-5 24 29 3 22q-12-6-3-22m146-41c-15-3-5 31 6 16q9-17-3-19M39 116q7-2 1 7t-2-5M172 66q9 5-1 17t-9-5Q163 69 172 66', null, line, 1.6);
    return c;
  }
  function launcherSprite() {
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(52 * k * dpr);
    const g = c.getContext('2d');
    g.scale(c.width / 52, c.height / 52); g.translate(26, 50); g.lineJoin = 'round';
    paint(g, 'M-21 0l1-36 8-12h24l9 12V0Z', '#30303c', '#080910', 2.6);
    paint(g, 'M-20-35l8-13h24l9 12Z', '#585867');
    paint(g, 'M-12-33l27-1', null, '#565568', 1);
    paint(g, 'M-9 0l2-20 13-1L4 0Z', '#48485a');
    paint(g, 'M-6 0l1-9h5L-1 0Z', '#dbdae7', '#13131f', 1.5);
    for (const y of [-44, -39]) for (const x of [-8, 0, 8]) {
      g.beginPath(); g.ellipse(x * (y === -44 ? .8 : 1.2), y, 3, 1.9, 0, 0, 7);
      g.fillStyle = '#070811'; g.fill(); g.strokeStyle = '#9393a4'; g.lineWidth = .65; g.stroke();
    }
    return c;
  }
  function buildSprites() {
    sprites = {
      blast: blastSprite(),
      launcher: launcherSprite(),
      rocket: missileSprite('rocket', 60),
      cluster: missileSprite('cluster', 70),
      maneuver: missileSprite('maneuver', 62),
      drone: droneSprite(),
      shot: missileSprite('shot', 62),
    };
  }
  function setWeapon(id) {
    weaponId = WEAPONS[id] ? id : 'interceptor';
    const e = svgImage(weaponSvg(weaponId));
    weaponImg = e.img;
  }
  sky.ready.then(() => { if (W) buildBg(); });

  // ---------- game state ----------
  const fresh = () => ({ wave: 0, score: 0, kills: 0, health: 100, missiles: [], shots: [], blasts: [], parts: [], smoke: [], fires: [], rings: [],
    plan: [], next: 0, playT: 0, cool: 0, phase: 'siren', phaseT: 0, time: 0, dur: 30, shake: 0, flash: 0, flashC: '255,120,60', banner: '', sub: '',
    special: null, encore: 0, bannerT: 0, overT: 0, shield: 0, auto: 0, autoT: 0, slow: 0, slowF: 1, hold: 0, holdUntil: 0, lastSec: -1, log: [] });

  function startWave(n) {
    st.wave = n;
    st.dur = 20 + Math.min(n, 5) * 3;
    st.time = st.dur;
    st.plan = planWave(n, st.dur, rngFor ? rngFor(n) : Math.random);
    st.next = 0; st.playT = 0; st.holdUntil = 0;
    st.phase = 'siren'; st.phaseT = 2.2;
    st.banner = 'צבע אדום'; st.sub = `שלב ${n}`;
    st.lastSec = -1;
    hooks.onWave?.(n);
    hooks.onTick?.(Math.ceil(st.time), st);
  }

  // The whole stage's launches, in stage time from the end of the siren: when, what, from and to where
  // (as fractions of the sky). Planned up front, so the frame rate never changes what falls.
  // Steep from stage 1: about a third more launches every stage (more after 4), drones (UAVs) from stage 1,
  // clusters from 2, maneuvering missiles from 3, and rockets that speed up sharply after stage 4.
  // A UAV crosses the sky before it dives, so none is sent in a stage's last seconds.
  function planWave(n, dur, r) {
    // Stage 1 is a little sparser: with five hits, a first-timer should still see stage 2.
    const every = n === 1 ? 1.45 : Math.max(0.16, 1.2 * 0.74 ** (n - 1) * 0.9 ** Math.max(0, n - 4)), plan = [];
    const pDrone = Math.min(0.3, 0.1 + n * 0.03), pCluster = n >= 2 ? Math.min(0.35, n * 0.05) : 0;
    const pMan = n >= 3 ? Math.min(0.3, (n - 2) * 0.08) : 0;
    for (let at = 0.4; at < dur; at += every * (0.6 + r() * 0.8)) {
      let kind = r() < pDrone ? 'drone' : r() < pCluster ? 'cluster' : r() < pMan ? 'maneuver' : 'rocket';
      if (kind === 'drone' && at > dur - 7) kind = 'rocket';
      plan.push({ at, kind, tx: r(), sx: r(), v: r(), t: r() * 6, split: r(), seed: Math.floor(r() * 4294967296) });
    }
    return plan;
  }
  const across = (f) => 20 * k + f * (W - 40 * k);
  // A cluster's rockets and a maneuvering missile's turns use their own stream (seeded in the plan), so
  // whether it was shot down first never shifts anything else.
  const streamFor = (seed) => rngFor ? mulberry32(seed) : Math.random;
  function aimAt(m, tx, speed) {
    const dx = tx - m.x, dy = ground - m.y, d = Math.hypot(dx, dy) || 1;
    m.vx = (dx / d) * speed; m.vy = (dy / d) * speed;
  }
  function launch(p, x0, y0, sub) {
    const n = st.wave, kind = p.kind;
    const tx = across(p.tx), sx = x0 ?? across(p.sx), sy = y0 ?? -20 * k;
    if (!sub && st.log.length < 400) st.log.push([st.wave, kind, +p.at.toFixed(4), +p.sx.toFixed(4), +p.tx.toFixed(4)]);
    // A UAV comes in from a side, flies level until it is over its target, then dives.
    if (kind === 'drone') {
      const left = p.sx < 0.5, speed = (40 + n * 4) * k;
      st.missiles.push({ kind, x: left ? -20 * k : W + 20 * k, y: ground * (0.08 + p.v * 0.22), vx: (left ? 1 : -1) * speed, vy: 0, tx, speed, t: p.t, puffT: 0 });
      return;
    }
    const speed = Math.min(210, 54 + n * 6 + Math.max(0, n - 4) * 32 + p.v * 16) * k * (kind === 'maneuver' ? 1.1 : 1);
    const m = { kind, x: sx, y: sy, vx: 0, vy: 0, speed, t: p.t, seed: p.seed, puffT: 0 };
    // Clusters split high up, early enough that catching one whole takes a quick eye.
    if (kind === 'cluster') m.split = ground * (0.14 + p.split * 0.14);
    if (kind === 'maneuver') { m.turns = [ground * (0.25 + p.split * 0.1), ground * (0.5 + p.split * 0.1)]; m.rng = streamFor(p.seed); }
    aimAt(m, tx, speed);
    st.missiles.push(m);
  }
  // The rockets fan out to spread targets and shrug off every shot and blast already in the sky when it split,
  // and for a moment any blast at all (weapons aside): a shot meant for the whole missile, or the blast of the first
  // rocket brought down, must not take out the lot.
  function splitCluster(m) {
    const r = streamFor(m.seed), n = st.wave >= 4 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      launch({ kind: 'rocket', tx: (i + 0.15 + r() * 0.7) / n, v: r(), t: r() * 6 }, m.x, m.y, true);
      const sub = st.missiles[st.missiles.length - 1];
      sub.immune = 0.3; sub.before = seq;
      sub.x += sub.vx * 0.12; sub.y += sub.vy * 0.12; // the pieces leave the split point already apart
    }
    st.smoke.push({ x: m.x, y: m.y, r: 14 * k, t: 0, life: 0.7, c: '255,255,255' });
  }

  // Every shot and blast gets the next number when it is made (a shot's blast keeps the shot's), so a cluster's
  // rockets can tell what was already on its way when they split.
  let seq = 0;
  function boomAt(x, y, r, chain, byWeapon, spent, n = ++seq) {
    const puffs = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + Math.random(); return [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.45 + Math.random() * 0.25]; });
    st.blasts.push({ x, y, r: 0, max: r, t: 0, chain, puffs, byWeapon, spent, n });
  }
  // What the weapon brings down (directly or through its blasts) scores but does not charge the next
  // weapon: otherwise a sweep refills its own meter and the sky never fills again. A kill's blast takes
  // out its neighbours, but theirs only look the part: one link of chain, not a sky-clearing cascade.
  function kill(m, byWeapon, byChain) {
    if (m.dead) return;
    m.dead = true;
    const pts = { drone: 25, cluster: 20, maneuver: 30 }[m.kind] || 10;
    st.score += pts * st.wave;
    st.kills++;
    for (let i = 0; i < 8; i++) st.parts.push({ x: m.x, y: m.y, vx: (Math.random() - 0.5) * 200 * k, vy: (Math.random() - 0.7) * 200 * k, t: 0, life: 0.5 + Math.random() * 0.4, c: Math.random() < 0.5 ? '#ffd23f' : '#f08a24' });
    boomAt(m.x, m.y, 26 * k, true, byWeapon, byChain);
    hooks.onKill?.(m.kind, st.kills, !!byWeapon);
    hooks.onScore?.(st.score, st);
  }
  // The city takes five hits (HIT each); a cleared stage repairs one.
  function impact(m) {
    st.health = Math.max(0, st.health - HIT);
    st.shake = 14; st.flash = 0.35; st.flashC = '255,120,60';
    boomAt(m.x, ground, 34 * k, true);
    if (st.fires.length > 9) st.fires.shift();
    st.fires.push({ x: m.x, y: ground + (Math.random() * 30 + 6) * k, t: 0 });
    hooks.onHit?.(st.health);
    hooks.onScore?.(st.score, st);
    if (st.health <= 0) { st.phase = 'over'; hooks.onOver?.(st.score, st.wave); }
  }

  // ---------- weapons ----------
  function applyWeapon(effect) {
    const w = WEAPONS[weaponId];
    if (effect === 'sweep') { st.missiles.forEach((m) => kill(m, true)); st.flash = 0.6; st.flashC = '255,240,170'; st.shake = 16; st.hold = 1.5; st.holdUntil = st.playT + 1.5; }
    // Total victory: the sky clears, the banner goes up, and the next barrage is already on its way.
    if (effect === 'victory') {
      st.missiles.forEach((m) => kill(m, true)); st.flash = 0.6; st.flashC = '190,240,150'; st.shake = 12;
      st.hold = 2.5; st.holdUntil = st.playT + 2.5; st.encore = 2.7;
      if (st.phase === 'play') { st.banner = 'ניצחון מוחלט'; st.sub = ''; st.bannerT = 2.2; }
    }
    if (effect === 'wave') { st.rings.push({ r: 0, t: 0 }); st.hold = 3; st.holdUntil = st.playT + 3; st.shake = 8; }
    if (effect === 'shield') st.shield = 8;
    if (effect === 'auto') { st.auto = 6; st.autoT = 0; }
    if (effect === 'slow') { st.slow = 7; st.slowF = 0.3; for (let i = 0; i < 14; i++) st.smoke.push({ x: Math.random() * W, y: Math.random() * ground * 0.9, r: (30 + Math.random() * 30) * k, t: 0, life: 7, c: '196,214,170' }); }
    if (effect === 'freeze') { st.slow = 3; st.slowF = 0; st.flash = 0.8; st.flashC = '255,255,255'; }
    if (w.coins) hooks.onCoins?.(w.coins);
  }
  function fireAt(x, y, free) {
    if (!free && (st.cool > 0 || st.shots.length >= 4)) return false;
    if (!free) st.cool = 0.22;
    st.shots.push({ x: turret.x, y: turret.y - turret.r, tx: x, ty: y, trail: [], free, n: ++seq });
    st.aim = Math.atan2(y - (turret.y - turret.r), x - turret.x);
    hooks.onShot?.();
    return true;
  }

  // ---------- update ----------
  function update(dt) {
    if (st.phase === 'over') {
      st.overT += dt;
      st.parts.forEach((p) => { p.t += dt; }); st.blasts.forEach((b) => { b.t += dt; });
      st.parts = st.parts.filter((p) => p.t < p.life); st.blasts = st.blasts.filter((b) => b.t < 0.8);
      st.shake *= 0.85; st.flash = Math.max(0, st.flash - dt);
      return;
    }
    st.cool -= dt;
    const mdt = dt * (st.slow > 0 ? st.slowF : 1);
    st.slow = Math.max(0, st.slow - dt);
    st.hold = Math.max(0, st.hold - dt);
    if (st.phase === 'siren') { st.phaseT -= dt; if (st.phaseT <= 0) { st.phase = 'play'; st.banner = ''; st.sub = ''; } }
    if (st.phase === 'between') { st.phaseT -= dt; if (st.phaseT <= 0) startWave(st.wave + 1); }
    if (st.phase === 'play') {
      st.time = Math.max(0, st.time - dt);
      const sec = Math.ceil(st.time);
      if (sec !== st.lastSec) { st.lastSec = sec; hooks.onTick?.(sec, st); }
      // Every launch planned up to now goes out, however long the frame was. A weapon that holds the sky
      // (sweep, shockwave) cancels the launches planned during the hold.
      st.playT += dt;
      while (st.next < st.plan.length && st.plan[st.next].at <= st.playT) {
        const p = st.plan[st.next++];
        if (p.at >= st.holdUntil) launch(p); // hold measured in stage time, so the cut is the same at any FPS
      }
      if (st.time <= 0 && st.missiles.length === 0 && !st.special) {
        st.phase = 'between'; st.phaseT = 2.8;
        const bonus = Math.round(st.health * st.wave / 2);
        st.score += bonus;
        st.health = Math.min(100, st.health + HIT);
        st.banner = 'הותר לצאת מהממ״ד'; st.sub = `בונוס \u2066+${bonus}\u2069`; // isolate keeps the plus before the number in RTL
        hooks.onWaveClear?.(st.wave, bonus);
        hooks.onScore?.(st.score, st);
      }
    }
    if (st.bannerT > 0 && (st.bannerT -= dt) <= 0 && st.phase === 'play') st.banner = '';
    if (st.encore > 0 && (st.encore -= dt) <= 0 && st.phase === 'play') {
      for (let i = 0; i < 3; i++) launch({ kind: 'rocket', tx: Math.random(), sx: Math.random(), v: Math.random(), t: Math.random() * 6 }, null, null, true);
      hooks.onEncore?.();
    }
    if (st.auto > 0) {
      st.auto -= dt; st.autoT -= dt;
      if (st.autoT <= 0) {
        const tgt = st.missiles.filter((m) => !m.dead && !m.targeted).sort((a, b) => b.y - a.y)[0];
        if (tgt) { tgt.targeted = true; fireAt(tgt.x + tgt.vx * 0.25, tgt.y + tgt.vy * 0.25, true); }
        st.autoT = 0.2;
      }
    }
    if (st.shield > 0) st.shield -= dt;
    const shieldR = turret.r * 4.2;
    for (const m of st.missiles) {
      m.t += mdt;
      if (m.immune > 0) m.immune -= mdt;
      m.x += m.vx * mdt; m.y += m.vy * mdt;
      if (m.kind === 'drone' && !m.dive) {
        m.y += Math.sin(m.t * 3) * 10 * k * mdt;
        if (m.vx > 0 ? m.x >= m.tx : m.x <= m.tx) { m.dive = true; aimAt(m, m.tx, m.speed * 1.8); }
      }
      if (m.turns?.length && m.y > m.turns[0]) {
        m.turns.shift(); aimAt(m, across(m.rng()), m.speed);
        st.smoke.push({ x: m.x, y: m.y, r: 9 * k, t: 0, life: 0.6, c: '255,255,255' });
      }
      m.puffT -= mdt;
      if (m.kind !== 'drone' && m.puffT <= 0 && st.smoke.length < 140) { m.puffT = 0.07; st.smoke.push({ x: m.x - m.vx * 0.06, y: m.y - m.vy * 0.06, r: 3 * k, t: 0, life: 0.9, c: '235,235,235' }); }
      if (m.split && m.y > m.split) {
        m.dead = true;
        splitCluster(m);
      }
      if (!m.dead && st.shield > 0 && Math.hypot(m.x - turret.x, m.y - turret.y) < shieldR) { kill(m, true); continue; }
      if (!m.dead && m.y >= ground) { m.dead = true; impact(m); if (st.phase === 'over') break; }
    }
    // A fatal hit ends the game on this frame: nothing after it may score, so the game-over card,
    // the best and the daily result all show the same number.
    if (st.phase === 'over') { st.missiles = st.missiles.filter((m) => !m.dead); return; }
    for (const s of st.shots) {
      const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), step = 760 * k * dt;
      s.a = Math.atan2(dy, dx);
      if (st.smoke.length < 160) st.smoke.push({ x: s.x, y: s.y, r: 2.5 * k, t: 0, life: 0.7, c: '250,250,250' });
      if (d <= step) { s.dead = true; boomAt(s.tx, s.ty, 44 * k, false, s.free, false, s.n); hooks.onBlast?.(); }
      else { s.x += (dx / d) * step; s.y += (dy / d) * step; }
    }
    if (st.special) {
      const p = st.special;
      p.t += dt;
      p.y = turret.y - turret.r - (turret.y - turret.r - H * 0.38) * Math.min(1, p.t / 0.6);
      if (p.t >= 0.75) { st.special = null; boomAt(W / 2, H * 0.38, 70 * k, false, true); applyWeapon(p.effect); hooks.onWeaponHit?.(p.effect); }
    }
    for (const r of st.rings) {
      r.t += dt; r.r = r.t * 520 * k;
      for (const m of st.missiles) if (!m.dead && Math.abs(Math.hypot(m.x - turret.x, m.y - turret.y) - r.r) < 30 * k) kill(m, true);
      if (r.r > H * 1.6) r.dead = true;
    }
    for (const b of st.blasts) {
      b.t += dt;
      const grow = Math.min(1, b.t / 0.16);
      b.r = b.max * (b.t < 0.45 ? 1 - Math.pow(1 - grow, 3) : Math.max(0, 1 - (b.t - 0.45) / 0.3));
      if (b.t > 0.75) b.dead = true;
      if (b.t < 0.5 && !b.spent) for (const m of st.missiles) if (!m.dead && (b.byWeapon || !(m.immune > 0 || b.n <= m.before)) && Math.hypot(m.x - b.x, m.y - b.y) < b.r + 5 * k) kill(m, b.byWeapon, b.chain);
    }
    for (const p of st.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 380 * k * dt; }
    for (const s of st.smoke) { s.t += dt; s.r += 6 * k * dt; s.y -= 4 * k * dt; }
    for (const f of st.fires) { f.t += dt; if (Math.random() < 0.08 && st.smoke.length < 160) st.smoke.push({ x: f.x, y: f.y - 20 * k, r: 5 * k, t: 0, life: 2, c: '120,120,120' }); }
    st.missiles = st.missiles.filter((m) => !m.dead);
    st.shots = st.shots.filter((s) => !s.dead);
    st.blasts = st.blasts.filter((b) => !b.dead);
    st.rings = st.rings.filter((r) => !r.dead);
    st.parts = st.parts.filter((p) => p.t < p.life);
    st.smoke = st.smoke.filter((s) => s.t < s.life);
    st.shake *= 0.88; st.flash = Math.max(0, st.flash - dt);
  }

  // ---------- render ----------
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0)); last = now;
    if ((window.devicePixelRatio || 1) !== dpr) resize(); // backup for browsers that miss the media query change
    try {
      update(dt); render(now);
      // After the end animation, settle the picture and stop drawing: nothing moves behind the card.
      if (st.phase === 'over' && st.overT > 1.4) {
        st.shake = 0; st.flash = 0; st.smoke = []; st.parts = []; st.blasts = [];
        render(now);
        cancelAnimationFrame(raf); raf = 0;
      }
    } catch (e) { console.error(e); }
  }
  function sprite(sp, x, y, a, scale = 1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(scale, scale);
    ctx.drawImage(sp.c, -sp.w * 0.85, -sp.h / 2, sp.w, sp.h);
    ctx.restore();
  }
  function puff(b) {
    const r = b.r * 1.16;
    ctx.save(); ctx.translate(b.x, b.y);
    ctx.globalAlpha = Math.min(1, Math.max(0, (.75 - b.t) / .3));
    ctx.rotate(b.puffs[0][1] - .2);
    if (b.chain) ctx.scale(-1, 1);
    ctx.drawImage(sprites.blast, -r, -r, 2 * r, 2 * r);
    ctx.restore();
  }
  function render(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (st.shake > 0.3) ctx.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
    ctx.drawImage(bg, 0, 0, W, H);
    if (st.phase === 'siren') { ctx.fillStyle = `rgba(230,40,30,${0.12 + 0.1 * Math.sin(now / 110)})`; ctx.fillRect(0, 0, W, H); }

    for (const s of st.smoke) {
      ctx.globalAlpha = .55 * (1 - s.t / s.life); ctx.fillStyle = `rgb(${s.c})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
      if (s.c === '250,250,250') {
        ctx.globalAlpha *= .55;
        const offset = Math.sin(s.x + s.y) * s.r;
        ctx.fillStyle = '#62636c'; ctx.beginPath(); ctx.arc(s.x + offset, s.y - 2 * k, s.r * .8, 0, 7); ctx.fill();
        ctx.fillStyle = '#fffcf1'; ctx.beginPath(); ctx.arc(s.x - offset, s.y + 4 * k, s.r, 0, 7); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (const f of st.fires) {
      const fl = 1 + 0.18 * Math.sin(now / 70 + f.x);
      ctx.fillStyle = '#f08a24'; ctx.strokeStyle = OL; ctx.lineWidth = 2 * k;
      ctx.beginPath(); ctx.moveTo(f.x - 8 * k, f.y); ctx.quadraticCurveTo(f.x - 9 * k, f.y - 14 * k * fl, f.x, f.y - 22 * k * fl); ctx.quadraticCurveTo(f.x + 9 * k, f.y - 14 * k * fl, f.x + 8 * k, f.y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(f.x - 4 * k, f.y); ctx.quadraticCurveTo(f.x, f.y - 14 * k * fl, f.x + 4 * k, f.y); ctx.closePath(); ctx.fill();
    }
    if (st.shield > 0) {
      const a = Math.min(1, st.shield) * (0.55 + 0.15 * Math.sin(now / 120));
      ctx.globalAlpha = a; ctx.fillStyle = 'rgba(160,220,255,.35)'; ctx.strokeStyle = '#4cc3ff'; ctx.lineWidth = 4 * k;
      ctx.beginPath(); ctx.arc(turret.x, turret.y, turret.r * 4.2, Math.PI, 0); ctx.fill(); ctx.stroke();
      if (weaponImg && weaponImg.complete) ctx.drawImage(weaponImg, turret.x - 22 * k, turret.y - turret.r * 4.2 - 22 * k, 44 * k, 44 * k);
      ctx.globalAlpha = 1;
    }
    for (const m of st.missiles) {
      const a = Math.atan2(m.vy, m.vx);
      if (m.kind === 'drone') sprite(sprites.drone, m.x, m.y, a);
      else {
        const sp = sprites[m.kind];
        ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(a); ctx.fillStyle = '#342d39';
        for (let i = 0; i < 6; i++) {
          const t = (m.t * 2 + i / 6) % 1;
          ctx.globalAlpha = .83 * (1 - t);
          ctx.beginPath(); ctx.arc(-sp.w * .85 - t * 18 * k, Math.sin(i * 5 + t * 3) * 5 * k, (4 - t * 2) * k, 0, 7); ctx.fill();
        }
        ctx.restore();
        sprite(sp, m.x, m.y, a);
      }
    }
    for (const s of st.shots) {
      sprite(sprites.shot, s.x, s.y, s.a || -Math.PI / 2);
      ctx.strokeStyle = 'rgba(29,26,30,.35)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(s.tx, s.ty, 6 * k, 0, 7); ctx.stroke();
    }
    if (st.special && weaponImg && weaponImg.complete) {
      const p = st.special, s = 64 * k * (1 + Math.min(1, p.t / 0.6) * 0.4);
      ctx.save(); ctx.translate(W / 2, p.y); ctx.rotate(Math.sin(p.t * 20) * 0.15);
      ctx.drawImage(weaponImg, -s / 2, -s / 2, s, s); ctx.restore();
    }
    for (const r of st.rings) {
      ctx.globalAlpha = Math.max(0, 1 - r.r / (H * 1.6));
      ctx.lineWidth = 8 * k; ctx.strokeStyle = OL; ctx.beginPath(); ctx.arc(turret.x, turret.y, r.r, Math.PI, 0); ctx.stroke();
      ctx.lineWidth = 4 * k; ctx.strokeStyle = '#ff5a8a'; ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (const b of st.blasts) if (b.r > 0) puff(b);
    for (const p of st.parts) { ctx.globalAlpha = 1 - p.t / p.life; ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 3.5 * k, 3.5 * k); }
    ctx.globalAlpha = 1;
    if (st.slow > 0 && st.slowF === 0) { ctx.fillStyle = `rgba(220,240,255,${0.25 * Math.min(1, st.slow)})`; ctx.fillRect(0, 0, W, H); }

    // barrel, drawn over the static dome and aimed at the last shot
    const aim = st.aim ?? -Math.PI / 2;
    ctx.save(); ctx.translate(turret.x, turret.y - turret.r); ctx.rotate(aim + Math.PI / 2);
    ctx.drawImage(sprites.launcher, -26 * k, -50 * k, 52 * k, 52 * k);
    ctx.restore();

    if (st.flash > 0) { ctx.fillStyle = `rgba(${st.flashC},${Math.min(0.7, st.flash)})`; ctx.fillRect(-20, -20, W + 40, H + 40); }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (st.banner) {
      ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      const y = H * 0.3;
      ctx.font = `700 ${Math.round(46 * k)}px Fredoka, "Secular One", Rubik, sans-serif`;
      ctx.lineWidth = 10 * k; ctx.strokeStyle = OL; ctx.strokeText(st.banner, W / 2, y);
      ctx.fillStyle = st.phase === 'siren' ? '#ff5a4a' : '#8fe04a'; ctx.fillText(st.banner, W / 2, y);
      if (st.sub) {
        ctx.font = `700 ${Math.round(24 * k)}px Fredoka, "Secular One", Rubik, sans-serif`;
        ctx.lineWidth = 6 * k; ctx.strokeText(st.sub, W / 2, y + 40 * k); ctx.fillStyle = '#fff'; ctx.fillText(st.sub, W / 2, y + 40 * k);
      }
    }
  }

  function shoot(x, y) {
    // No firing between stages or during the siren: only while there is something to hit.
    if (!st || st.phase !== 'play' || y > ground - 6 * k) return;
    fireAt(x, y, false);
  }
  // Every finger fires: multi-touch is just several taps.
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!e.isPrimary && e.pointerType === 'mouse') return;
    if (!raf) return; // paused
    const r = cv.getBoundingClientRect();
    shoot(e.clientX - r.left, e.clientY - r.top);
  });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  let lastBox = '';
  const stageEl = cv.closest('.stage');
  new ResizeObserver(() => {
    const b = stageEl, key = b.clientWidth + 'x' + b.clientHeight;
    if (!st || !b.clientWidth || key === lastBox) return;
    lastBox = key;
    const sx = W, sy = ground;
    resize();
    // keep flying objects in place relative to the new size
    const fx = W / sx, fy = ground / sy;
    [...st.missiles, ...st.shots, ...st.fires].forEach((m) => { m.x *= fx; m.y *= fy; if (m.tx != null) { m.tx *= fx; m.ty *= fy; } });
    st.smoke = [];
    if (!raf) render(performance.now());
  }).observe(stageEl);
  watchDpr(() => { if (st) { resize(); if (!raf) render(performance.now()); } });

  return {
    start(weapon, opts = {}) {
      setWeapon(weapon);
      rngFor = opts.rngFor || null;
      resize(); lastBox = stageEl.clientWidth + 'x' + stageEl.clientHeight;
      st = fresh(); if (opts.health) st.health = opts.health; last = performance.now(); startWave(opts.wave || 1); hooks.onScore?.(0, st);
      if (!raf) raf = requestAnimationFrame(frame);
    },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    // Launch the character's weapon from the dome; the effect lands when it reaches mid-sky.
    useWeapon() {
      if (!st || st.phase === 'over' || st.special) return false;
      st.special = { t: 0, y: turret.y - turret.r, effect: WEAPONS[weaponId].effect };
      return true;
    },
    pause() { cancelAnimationFrame(raf); raf = 0; },
    // A surprise from outside the game (a campaign night): a weapon's effect without the weapon, or health.
    boost(effect) {
      if (!st || st.phase === 'over') return false;
      if (effect === 'heal') st.health = Math.min(100, st.health + HIT);
      if (effect === 'shield') st.shield = 8;
      if (effect === 'slow') { st.slow = 4; st.slowF = 0.4; }
      return true;
    },
    resume() { if (!raf && st && st.phase !== 'over') { last = performance.now(); raf = requestAnimationFrame(frame); } },
    get paused() { return !raf; },
    // Kills the weapon should cost at the current stage: the sky fills faster every stage, so a fixed
    // price would make it nearly free later on.
    get weaponNeed() { return 20 + 8 * Math.max(0, (st?.wave || 1) - 1); },
    get state() { return st; },
  };
}
