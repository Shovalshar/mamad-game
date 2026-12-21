import { audio } from './audio.js';
import { CHARACTERS, byId, svgChar, LEGACY, LEGACY_REFUND } from './characters.js';
import { createPuzzle } from './puzzle.js';
import { createIntercept } from './intercept.js';
import { SKYLINE, HOUSE, EARTH_TILE, WEAPONS, weaponSvg } from './art.js';
import { today, dayNumber, gameOf, shortDate, msToNext, countdown, rngFor, streakNow, claim, parseDay } from './daily.js';
import { GAMES, renderCard, shareCard } from './share.js';

const $ = (id) => document.getElementById(id);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const store = {
  get(k, d) { try { const v = localStorage.getItem('mamad2-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mamad2-' + k, JSON.stringify(v)); return true; } catch { return false; } },
};
// Saves are read defensively: any missing, corrupt or old-format field falls back to a default,
// and ids of characters from the first POC are mapped to their new counterparts (or refunded).
const IDS = new Set(CHARACTERS.map((c) => c.id));
const count = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
function loadSave() {
  const s = {
    coins: count(store.get('coins', 0)),
    owned: [],
    sel: store.get('sel', 'savta'),
    bestP: count(store.get('bestP', 0)),
    bestI: count(store.get('bestI', 0)),
    music: store.get('music', true) !== false,
    sfx: store.get('sfx', true) !== false,
    hintP: store.get('hintP', false) === true,
    hintI: store.get('hintI', false) === true,
  };
  const raw = store.get('owned', null);
  (Array.isArray(raw) ? raw : []).forEach((id) => {
    if (typeof id !== 'string') return;
    const to = IDS.has(id) ? id : Object.hasOwn(LEGACY, id) ? LEGACY[id] : null;
    if (to && !s.owned.includes(to)) s.owned.push(to);
    else if (!to && Object.hasOwn(LEGACY_REFUND, id)) s.coins += LEGACY_REFUND[id];
  });
  CHARACTERS.filter((c) => !c.price).forEach((c) => { if (!s.owned.includes(c.id)) s.owned.push(c.id); });
  if (typeof s.sel !== 'string') s.sel = 'savta';
  if (!IDS.has(s.sel)) s.sel = Object.hasOwn(LEGACY, s.sel) ? LEGACY[s.sel] : 'savta';
  if (!s.owned.includes(s.sel)) s.sel = 'savta';
  return s;
}
const save = loadSave();
// Progress carried over from another copy of the game (the old tailnet link, or Safari vs the home-screen
// app, which keep separate storage on iOS): #import=<base64url JSON>. It is merged, never overwritten:
// the higher coins and records win and characters are only added, so opening the same link twice changes
// nothing and nobody's link can take progress away.
const CAP = 1e7;
function importFromHash() {
  const m = /^#import=([A-Za-z0-9_-]{1,4000})$/.exec(location.hash);
  if (!m) return null;
  history.replaceState(null, '', location.pathname + location.search);
  let d;
  try { d = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return null; }
  if (!d || typeof d !== 'object') return null;
  const before = { coins: save.coins, owned: save.owned.length };
  save.coins = Math.max(save.coins, Math.min(count(d.coins), CAP));
  save.bestP = Math.max(save.bestP, Math.min(count(d.bestP), CAP));
  save.bestI = Math.max(save.bestI, Math.min(count(d.bestI), CAP));
  save.hintP = save.hintP || d.hintP === true;
  save.hintI = save.hintI || d.hintI === true;
  (Array.isArray(d.owned) ? d.owned.slice(0, 50) : []).forEach((id) => {
    const to = typeof id !== 'string' ? null : IDS.has(id) ? id : Object.hasOwn(LEGACY, id) ? LEGACY[id] : null;
    if (to && !save.owned.includes(to)) save.owned.push(to);
  });
  if (typeof d.sel === 'string' && save.owned.includes(d.sel)) save.sel = d.sel;
  return { coins: save.coins - before.coins, owned: save.owned.length - before.owned };
}
const imported = importFromHash();
// The daily record lives in its own key and is read fresh each time, never kept in `save`: another tab
// or an old copy of the page can then never write back a stale day.
const readDay = () => parseDay(store.get('day', null));
const writeDay = (d) => store.set('day', d);
const persist = () => Object.entries(save).forEach(([k, v]) => store.set(k, v));
const me = () => byId(save.sel);
persist(); // writes back the migrated save once, so old ids are never refunded twice
const weapon = (c = me()) => WEAPONS[c.weapon] || WEAPONS.interceptor;
$('homeSkyline').innerHTML = SKYLINE;
$('puzzleHouse').innerHTML = HOUSE;
document.documentElement.style.setProperty('--earth-tile', `url("data:image/svg+xml,${encodeURIComponent(EARTH_TILE)}")`);
// Hebrew number agreement: one is written out and the noun is singular.
const many = (n, one, plural) => (n === 1 ? one : `${n} ${plural}`);
const ltr = (t) => `<bdi dir="ltr">${t}</bdi>`;
const vibrate = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };

audio.setFlags(save.music, save.sfx);
// iOS Safari counts touchend/click as the unlocking gesture, not pointerdown: try on all of them.
['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach((t) =>
  document.addEventListener(t, () => audio.unlock(), { capture: true, passive: true }));
// No pinch zoom or long-press menu while playing (iOS ignores user-scalable=no).
['gesturestart', 'gesturechange'].forEach((t) => document.addEventListener(t, (e) => e.preventDefault()));
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

// ---------- shared UI ----------
function paintCoins(bump) {
  ['coinsHome', 'coinsChars', 'pCoins', 'iCoins'].forEach((id) => {
    $(id).textContent = save.coins;
    if (bump) { const p = $(id).parentElement; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
  });
}
function addCoins(n) {
  if (!n) return;
  save.coins = Math.max(0, save.coins + n); persist(); paintCoins(true); if (n > 0) audio.coin();
}
const timers = {};
const REACT = { happy: 'react-happy', shock: 'react-hit', sad: 'react-over', ability: 'react-ability' };
function react(av, kind) {
  av.classList.remove('react-happy', 'react-hit', 'react-over', 'react-ability');
  void av.offsetWidth;
  if (REACT[kind]) av.classList.add(REACT[kind]);
}
// Speech bubble + mood face + a body reaction. The face goes back to idle when the bubble closes.
function say(where, text, mood = 'happy', ms = 2200, reaction = mood) {
  const bubble = $(where + 'Bubble'), av = where === 'hero' ? $('heroChar') : $(where + 'Avatar');
  bubble.textContent = text;
  bubble.classList.add('show');
  av.innerHTML = svgChar(me(), mood === 'ability' ? 'happy' : mood);
  react(av, reaction);
  clearTimeout(timers[where]);
  timers[where] = setTimeout(() => {
    bubble.classList.remove('show');
    if (!av.classList.contains('react-over')) av.innerHTML = svgChar(me(), 'idle');
  }, ms);
}

const SCREENS = ['home', 'chars', 'daily', 'puzzle', 'intercept'];
const THEME = { home: '#9fd8df', chars: '#143236', daily: '#9fd8df', puzzle: '#a8dde3', intercept: '#6b421f' };
let current = 'home';
function show(name) {
  if (current === 'puzzle' && name !== 'puzzle') puzzle.stop();
  if (current === 'intercept' && name !== 'intercept') inter.stop();
  SCREENS.forEach((s) => { $(s).hidden = s !== name; });
  current = name;
  document.body.dataset.screen = name;
  document.querySelector('meta[name="theme-color"]').content = THEME[name];
  audio.setTempo(name === 'intercept' ? 132 : 112);
  window.scrollTo(0, 0);
  if (name === 'home') renderHome();
  if (name === 'chars') renderChars();
  if (name === 'daily') renderDaily();
}
document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => { audio.ui(); show('home'); }));

// ---------- home ----------
function renderHome() {
  const c = me();
  $('heroChar').innerHTML = svgChar(c, 'idle');
  $('heroName').textContent = c.name;
  $('heroTag').textContent = c.tag;
  $('bestP').textContent = save.bestP;
  $('bestI').textContent = save.bestI;
  paintCoins();
  paintDailyBadge();
}
$('heroChar').addEventListener('click', () => { const c = me(); say('hero', pick([c.lines.start, ...c.lines.clear, c.lines.combo, c.lines.hit]), pick(['happy', 'happy', 'shock'])); });
function paintToggles() {
  $('musicBtn').classList.toggle('off', !save.music);
  $('sfxBtn').classList.toggle('off', !save.sfx);
}
$('musicBtn').addEventListener('click', () => { save.music = audio.toggleMusic(); persist(); paintToggles(); });
$('sfxBtn').addEventListener('click', () => { save.sfx = audio.toggleSfx(); persist(); paintToggles(); audio.ui(); });
$('goChars').addEventListener('click', () => { audio.ui(); viewing = save.sel; show('chars'); });
$('goPuzzle').addEventListener('click', () => { audio.ui(); startPuzzle(); });
$('goIntercept').addEventListener('click', () => { audio.ui(); startIntercept(); });
$('goDaily').addEventListener('click', () => { audio.ui(); show('daily'); });

// ---------- daily challenge ----------
// run: what the current game counts as. A daily run is seeded by the Israeli date; only the day's first counts.
let run = { daily: false };
function paintDailyBadge() {
  const d = today(), n = streakNow(readDay(), d);
  $('dailyBadge').textContent = `#${dayNumber(d)}` + (n ? ` · רצף ${n}` : '');
}
let dailyShown = '';
function renderDaily() {
  const d = today(), day = readDay(), n = streakNow(day, d), counted = day.date === d, done = !claim(day, d);
  dailyShown = d;
  $('dNum').textContent = '#' + dayNumber(d);
  $('dGame').textContent = GAMES[gameOf(d)].name;
  $('dNote').textContent = counted ? 'הסיבוב של היום כבר נספר. אפשר לשחק שוב, בלי לשנות את התוצאה היומית.'
    : done ? 'השעון של המכשיר מאחור, אז הסיבוב לא ייספר.' : 'אותו סבב לכולם היום. רק הסיבוב הראשון נספר.';
  $('dScore').textContent = counted ? day.score.toLocaleString('en-US') : '—';
  $('dStreak').textContent = n; $('dStreakTop').textContent = n;
  $('dPlayLabel').textContent = done ? 'שוב, לא נספר' : 'לשחק';
  $('dArt').innerHTML = svgChar(me(), done ? 'idle' : 'happy');
  tickDaily();
}
function tickDaily() {
  if (current === 'daily') {
    if (today() !== dailyShown) renderDaily(); // midnight passed while the screen was open
    else $('dCount').textContent = countdown(msToNext());
  }
  if (current === 'home') paintDailyBadge();
}
setInterval(tickDaily, 1000);
function startDaily() {
  const date = today(), game = gameOf(date), next = claim(readDay(), date);
  const counted = !!next && writeDay(next); // storage full or blocked: the run is played but not counted
  const r = { daily: true, date, game, n: dayNumber(date), label: shortDate(date), counted };
  if (game === 'puzzle') startPuzzle(r); else startIntercept(r);
}
$('dPlay').addEventListener('click', () => { audio.ui(); startDaily(); });
// The counted run's score is kept as it changes, so leaving mid-game still counts what was scored.
function dailyScore(s) {
  if (!run.daily || !run.counted) return;
  const day = readDay();
  if (day.date === run.date && day.score !== s) writeDay({ ...day, score: s });
}
// Play again: a daily run goes to the daily screen once its day is over, so it never claims the next day.
function again(start) {
  if (!run.daily) start();
  else if (run.date === today()) startDaily();
  else show('daily');
}
const runLabel = (short) => `${short ? 'יומי' : 'אתגר יומי'} #${run.n}${run.counted ? '' : ' · לא נספר'}`;
function paintDailyTag(id) {
  const el = $(id);
  el.hidden = !run.daily;
  if (run.daily) el.textContent = `אתגר יומי #${run.n} · ${run.counted ? 'נספר' : 'לא נספר'}`;
  el.classList.toggle('off', run.daily && !run.counted);
}

// ---------- share ----------
// The card is drawn when the game-over card shows; the button waits until the PNG is ready, so a tap
// calls navigator.share straight away, inside the tap (iOS drops the share sheet after an await).
const cards = {};
const shareBtn = { puzzle: 'pShare', intercept: 'iShare' };
function prepareCard(game, score, best, prevBest) {
  const btn = $(shareBtn[game]);
  const c = cards[game] = { info: { game, score, best, record: score > prevBest, char: me(),
    daily: run.daily ? { n: run.n, label: run.label, counted: run.counted } : null }, blob: null, ready: false };
  btn.disabled = true; btn.textContent = 'שתפו';
  renderCard(c.info).catch((e) => { console.warn('share card', e); return null; }).then((blob) => {
    if (cards[game] !== c) return; // a newer game over replaced this card
    c.blob = blob; c.ready = true; btn.disabled = false;
  });
}
function onShare(game) {
  const c = cards[game], btn = $(shareBtn[game]);
  if (!c || !c.ready || btn.disabled) return;
  audio.ui(); btn.disabled = true;
  shareCard(c.blob, c.info).then((how) => {
    if (cards[game] !== c) return;
    btn.disabled = false;
    if (how === 'download' || how === 'failed') {
      btn.textContent = how === 'download' ? 'נשמר' : 'לא הצליח';
      setTimeout(() => { if (cards[game] === c) btn.textContent = 'שתפו'; }, 2000);
    }
  });
}
$('pShare').addEventListener('click', () => onShare('puzzle'));
$('iShare').addEventListener('click', () => onShare('intercept'));
// The best before this game started: a game only sets a new record by beating it, not by tying it.
const runBest = { puzzle: 0, intercept: 0 };

// ---------- characters ----------
let viewing = save.sel;
function renderChars() {
  paintCoins();
  const grid = $('charGrid'), top = grid.scrollTop;
  grid.innerHTML = '';
  CHARACTERS.forEach((c) => {
    const owned = save.owned.includes(c.id);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'card' + (owned ? ' mine' : ' locked') + (c.id === viewing ? ' sel' : '') + (c.id === save.sel ? ' active' : '');
    b.setAttribute('aria-label', c.name);
    b.innerHTML = `<div class="art">${svgChar(c, c.id === viewing ? 'happy' : 'idle')}</div><b>${c.name}</b>` +
      (c.invented ? '<span class="invented">המצאת POC</span>' : '') +
      (owned ? '' : `<span class="price"><span class="coin"></span>${c.price}</span>`);
    b.addEventListener('click', () => {
      audio.ui(); viewing = c.id; renderChars();
      // on short phones the whole screen scrolls: bring the take/buy button back into view
      // the sticky top bar covers the top of the screen, so the button must sit below it
      const btn = $('detailBtn').getBoundingClientRect(), bar = $('chars').querySelector('.topbar').getBoundingClientRect().bottom;
      if (btn.top < bar || btn.bottom > innerHeight) { const sc = $('chars'); sc.scrollBy({ top: btn.top - bar - 12, behavior: 'smooth' }); }
    });
    grid.append(b);
  });
  grid.scrollTop = top;
  const c = byId(viewing), owned = save.owned.includes(c.id), w = weapon(c);
  $('detailArt').innerHTML = svgChar(c, 'happy');
  react($('detailArt'), 'happy');
  $('detailName').textContent = c.name;
  $('detailTag').textContent = c.tag;
  if (c.invented) $('detailTag').insertAdjacentHTML('beforeend', '<span class="invented">דמות שהמצאנו ל־POC, לא מהסרטון</span>');
  $('detailPower').textContent = c.ability.name;
  $('detailDesc').textContent = c.ability.desc;
  $('detailWIcon').innerHTML = weaponSvg(c.weapon);
  $('detailWeapon').textContent = w.name;
  $('detailWDesc').textContent = w.desc;
  const btn = $('detailBtn');
  btn.disabled = false;
  if (owned && c.id === save.sel) { btn.textContent = 'כבר איתך בממ״ד'; btn.disabled = true; }
  else if (owned) btn.textContent = 'לקחת לממ״ד';
  else if (save.coins >= c.price) btn.textContent = `לפתוח ב־${many(c.price, 'מטבע אחד', 'מטבעות')}`;
  else { const n = c.price - save.coins; btn.textContent = n === 1 ? 'חסר מטבע אחד' : `חסרים ${n} מטבעות`; btn.disabled = true; }
}
$('detailBtn').addEventListener('click', () => {
  const c = byId(viewing);
  if (!save.owned.includes(c.id)) {
    if (save.coins < c.price) return;
    save.coins -= c.price; save.owned.push(c.id);
    audio.ability(); vibrate([20, 40, 20]);
  } else audio.ui();
  save.sel = c.id; persist(); renderChars();
});

// ---------- puzzle ----------
const P_NEED = 4;
let pCharge = 2, hammerUsed = false, overTimer = 0, moveCoins = 0, bestBeforeMove = 0;
// The line-clear cheer: "סבבה!" first, bigger words for bigger clears.
const PRAISE = ['', 'סבבה!', 'אחלה!', 'וואלה!!', 'פצצה!!!'];
function toast(main, sub, cls = '') {
  const t = $('pToast');
  t.className = 'sababa ' + cls;
  t.textContent = main;
  if (sub) { const s = document.createElement('small'); s.innerHTML = sub; t.append(s); }
  void t.offsetWidth; t.classList.add('go');
}
function shakeStage(id) { const el = $(id); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
function paintPower() {
  const b = $('pPower');
  $('pMeter').style.width = (pCharge / P_NEED) * 100 + '%';
  b.classList.toggle('ready', pCharge >= P_NEED && !puzzle.targeting);
  b.classList.toggle('armed', puzzle.targeting);
}
function status(st) {
  $('pStatus').textContent = puzzle.targeting ? 'בחר מקום על הלוח. נגיעה ביכולת מבטלת.'
    : st && st.mult > 0 ? `לייב: ניקוד כפול עוד ${many(st.mult, 'מהלך אחד', 'מהלכים')}`
    : st && st.dbl > 0 ? `עסקה: עוד ${many(st.dbl, 'ניקוי כפול אחד', 'ניקויים כפולים')}`
    : run.daily ? runLabel() : '';
}
const NO_RESCUE = ['double', 'live'];
function showPuzzleOver() {
  const c = me(), st = puzzle.state;
  if (st.score > save.bestP) { save.bestP = st.score; persist(); }
  $('pFinal').textContent = st.score; $('pBest').textContent = save.bestP; $('pBestTop').textContent = save.bestP;
  $('pOverArt').innerHTML = svgChar(c, 'sad');
  $('pOverLine').textContent = '״' + c.lines.over + '״';
  const r = $('pRescue');
  r.hidden = !(pCharge >= P_NEED && !NO_RESCUE.includes(c.ability.id));
  r.textContent = `להציל עם ״${c.ability.name}״`;
  paintDailyTag('pDTag');
  prepareCard('puzzle', st.score, save.bestP, runBest.puzzle);
  $('pOver').hidden = false;
  paintLocks();
}
let lastScore = 0;
const puzzle = createPuzzle($('pCanvas'), {
  // the hint steps aside while a piece is dragged and comes back if it didn't land
  onPick: () => { audio.pick(); $('pCoach').hidden = true; },
  // the hint goes away after the first piece actually lands on the board
  onPlace: (n) => { audio.place(n); moveCoins = 0; bestBeforeMove = save.bestP; if (!save.hintP) { save.hintP = true; persist(); $('pCoach').hidden = true; } },
  onInvalid: () => audio.invalid(),
  onClear: ({ lines, streak, gain, coins, empty }) => {
    audio.clear(lines, streak);
    vibrate(lines > 1 ? [25, 40, 35] : 25);
    const lvl = Math.min(lines, 4);
    toast(empty ? 'לוח נקי!' : PRAISE[lvl], (streak > 1 ? `קומבו ${ltr('x' + streak)} · ` : '') + ltr('+' + gain), empty ? 'clean' : lvl > 1 ? 'v' + lvl : '');
    if (lines >= 2 || streak >= 3 || empty) shakeStage('pStage');
    moveCoins = coins + (empty ? 10 : 0);
    addCoins(moveCoins);
    pCharge = Math.min(P_NEED, pCharge + lines);
    const c = me();
    if (lines >= 2 || streak >= 3 || empty) say('p', c.lines.combo, 'happy');
    else say('p', pick(c.lines.clear), 'happy', Math.random() < 0.6 ? 1800 : 900);
    paintPower();
  },
  onScore: (s, st) => {
    $('pScore').textContent = s.toLocaleString('en-US');
    if (s !== lastScore) { const p = $('pScore').parentElement; p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); lastScore = s; }
    // the best score is saved as it is beaten, so leaving mid-game keeps it
    if (s > save.bestP) { save.bestP = s; persist(); $('pBestTop').textContent = s.toLocaleString('en-US'); }
    dailyScore(s);
    status(st);
  },
  onOver: () => { audio.gameOver(); vibrate([60, 60, 120]); say('p', me().lines.over, 'sad', 3000); clearTimeout(overTimer); overTimer = setTimeout(showPuzzleOver, 800); },
  onRevive: () => { clearTimeout(overTimer); $('pOver').hidden = true; paintLocks(); $('pAvatar').innerHTML = svgChar(me(), 'idle'); react($('pAvatar'), ''); },
  onTargetHit: (id) => { hammerUsed = true; audio.boom(id !== 'hammer'); vibrate(30); if (id !== 'hammer') shakeStage('pStage'); },
  onTargetDone: () => { pCharge = 0; hammerUsed = false; paintPower(); status(puzzle.state); if (puzzle.state.over) showPuzzleOver(); },
});
// Abilities only work while the game is live: not behind the pause card or the game-over card.
const puzzleLocked = () => puzzle.paused || !$('pPause').hidden || !$('pOver').hidden;
function paintLocks() {
  $('pPower').disabled = puzzleLocked();
  $('iPower').disabled = inter.paused || !$('iPause').hidden || !$('iOver').hidden;
}
function usePuzzlePower() {
  if (puzzleLocked()) return;
  if (puzzle.targeting) {
    puzzle.cancelTarget();
    if (hammerUsed) { pCharge = 0; hammerUsed = false; }
    // cancelling a rescue brings the game-over card back only if no piece fits anywhere
    if (puzzle.state.over) showPuzzleOver();
    else { clearTimeout(overTimer); $('pOver').hidden = true; paintLocks(); }
    paintPower(); status(puzzle.state); return;
  }
  if (pCharge < P_NEED) { audio.invalid(); say('p', `עוד ${many(P_NEED - pCharge, 'שורה אחת', 'שורות')} ל״${me().ability.name}״`, 'idle', 1600, ''); return; }
  const c = me(), r = puzzle.useAbility(c.ability.id);
  if (!r) { audio.invalid(); say('p', 'אין מה לבטל עדיין', 'shock', 1500); return; }
  audio.ability(); vibrate([20, 30, 20]);
  say('p', c.lines.ability, 'ability');
  if (r === true && c.ability.id === 'undo') {
    // undo also takes back what the undone move paid
    if (moveCoins) addCoins(-moveCoins);
    if (save.bestP > bestBeforeMove && puzzle.state.score <= bestBeforeMove) { save.bestP = bestBeforeMove; persist(); $('pBestTop').textContent = save.bestP.toLocaleString('en-US'); }
    moveCoins = 0;
  }
  if (r === true) { pCharge = 0; if (puzzle.state.over) showPuzzleOver(); }
  paintPower(); status(puzzle.state);
}
$('pPower').addEventListener('click', usePuzzlePower);
$('pRescue').addEventListener('click', () => { $('pOver').hidden = true; paintLocks(); usePuzzlePower(); });
function startPuzzle(r = { daily: false }) {
  run = r;
  runBest.puzzle = save.bestP;
  show('puzzle');
  clearTimeout(overTimer);
  $('pOver').hidden = true; $('pPause').hidden = true;
  $('pCoach').hidden = save.hintP;
  const c = me();
  $('pAvatar').innerHTML = svgChar(c, 'idle'); react($('pAvatar'), '');
  $('pPowerName').textContent = c.ability.name;
  $('pBestTop').textContent = save.bestP.toLocaleString('en-US');
  pCharge = 2; hammerUsed = false; lastScore = 0; moveCoins = 0;
  puzzle.start(run.daily ? { deal: (n) => rngFor(run.date, 'p' + n) } : {}); paintPower(); paintCoins(); paintLocks();
  setTimeout(() => say('p', c.lines.start, 'happy'), 250);
}
// a second finger lifting mid-drag must not bring the hint back over the held piece
const restoreCoach = () => setTimeout(() => { if (!save.hintP && current === 'puzzle' && !puzzle.dragging) $('pCoach').hidden = false; });
$('pCanvas').addEventListener('pointerup', restoreCoach);
$('pCanvas').addEventListener('pointercancel', restoreCoach);
$('pAgain').addEventListener('click', () => { audio.ui(); again(startPuzzle); });
function pausePuzzle() {
  if (current !== 'puzzle' || !puzzle.state || puzzle.state.over || !$('pOver').hidden) return;
  puzzle.pause();
  $('pPause').hidden = false;
  paintLocks();
}
$('pResume').addEventListener('click', () => { audio.ui(); $('pPause').hidden = true; puzzle.resume(); paintLocks(); });

// ---------- interception ----------
const I_NEED = 10;
let iCharge = 0, lastHitSay = 0;
$('iHp').innerHTML = '<i></i>'.repeat(10);
function paintHp(h) {
  const on = Math.ceil(h / 10);
  [...$('iHp').children].forEach((el, i) => el.classList.toggle('off', i >= on));
}
function paintIPower() {
  $('iMeter').style.width = (iCharge / I_NEED) * 100 + '%';
  $('iPower').classList.toggle('ready', iCharge >= I_NEED);
}
const inter = createIntercept($('iCanvas'), {
  onWave: (n) => { audio.siren(2.2); vibrate([200, 100, 200]); $('iLvl').textContent = n; const c = me(); say('i', n === 1 ? c.lines.start : c.lines.wave, 'shock', 2400); },
  onTick: (sec) => {
    $('iTimer').textContent = `00:${String(sec).padStart(2, '0')}`;
    $('iTimer').parentElement.classList.toggle('low', sec <= 5 && sec > 0);
  },
  onShot: () => { audio.launch(); if (!save.hintI) { save.hintI = true; persist(); $('iCoach').hidden = true; } },
  onBlast: () => audio.boom(false),
  onKill: (kind, kills) => { audio.pick(); iCharge = Math.min(I_NEED, iCharge + 1); paintIPower(); if (kills % 3 === 0) addCoins(1); },
  onHit: (h) => {
    audio.boom(true); vibrate(80); paintHp(h);
    const hp = $('iHp'); hp.classList.remove('hit'); void hp.offsetWidth; hp.classList.add('hit');
    if (performance.now() - lastHitSay > 3000) { lastHitSay = performance.now(); say('i', me().lines.hit, 'shock', 1800); }
    else react($('iAvatar'), 'shock');
  },
  onWaveClear: (n) => { audio.waveClear(); say('i', pick(me().lines.clear), 'happy'); addCoins(2 + n); paintHp(inter.state.health); },
  onScore: (s) => { $('iScore').textContent = s; if (s > save.bestI) { save.bestI = s; persist(); } dailyScore(s); },
  onCoins: (n) => addCoins(n),
  onWeaponHit: () => { audio.boom(true); vibrate([30, 40, 60]); shakeStage('iStage'); },
  onOver: (score, wave) => {
    audio.gameOver();
    $('iPause').hidden = true;
    if (score > save.bestI) { save.bestI = score; persist(); }
    const c = me();
    say('i', c.lines.over, 'sad', 3000);
    $('iWave').textContent = wave; $('iFinal').textContent = score; $('iBest').textContent = save.bestI;
    $('iOverArt').innerHTML = svgChar(c, 'sad');
    $('iOverLine').textContent = '״' + c.lines.over + '״';
    paintDailyTag('iDTag');
    prepareCard('intercept', score, save.bestI, runBest.intercept);
    paintLocks();
    setTimeout(() => { if (current === 'intercept') $('iOver').hidden = false; paintLocks(); }, 1000);
  },
});
$('iPower').addEventListener('click', () => {
  if (inter.paused || !$('iPause').hidden || !$('iOver').hidden) return;
  if (iCharge < I_NEED) { audio.invalid(); say('i', `עוד ${many(I_NEED - iCharge, 'יירוט אחד', 'יירוטים')} ל״${weapon().name}״`, 'idle', 1400, ''); return; }
  if (inter.paused || !inter.useWeapon()) return;
  iCharge = 0; audio.ability(); vibrate([20, 30, 20]);
  say('i', me().lines.ability, 'ability');
  paintIPower();
});
function pauseIntercept() {
  if (current !== 'intercept' || !inter.state || inter.state.phase === 'over' || !$('iOver').hidden) return;
  inter.pause();
  $('iPause').hidden = false;
  paintLocks();
}
$('iPauseBtn').addEventListener('click', () => { audio.ui(); pauseIntercept(); });
$('iResume').addEventListener('click', () => { audio.ui(); $('iPause').hidden = true; inter.resume(); paintLocks(); });
function startIntercept(r = { daily: false }) {
  run = r;
  runBest.intercept = save.bestI;
  show('intercept');
  $('iRunTag').hidden = !run.daily;
  $('iRunTag').textContent = run.daily ? runLabel(true) : '';
  $('iOver').hidden = true; $('iPause').hidden = true;
  $('iCoach').hidden = save.hintI;
  const c = me(), w = weapon(c);
  $('iAvatar').innerHTML = svgChar(c, 'idle'); react($('iAvatar'), '');
  $('iWIcon').innerHTML = weaponSvg(c.weapon);
  $('iWName').textContent = w.name;
  iCharge = 0; paintIPower(); paintCoins(); paintHp(100);
  inter.start(c.weapon, run.daily ? { rngFor: (stage) => rngFor(run.date, 'i' + stage) } : {});
  paintLocks();
}
$('iAgain').addEventListener('click', () => { audio.ui(); again(startIntercept); });
// Leaving the app: the puzzle just freezes; the interception game waits behind the pause card
// so the player is never dropped back into falling rockets.
function onHidden(h) {
  audio.setHidden(h);
  if (current === 'intercept' && h) pauseIntercept();
  if (current === 'puzzle') h ? puzzle.pause() : $('pPause').hidden && !landscape.matches && puzzle.resume();
}
// Turning the phone sideways covers the game with the rotate overlay: pause both games behind their pause card.
const landscape = matchMedia('(orientation: landscape) and (max-height: 520px)');
landscape.addEventListener('change', () => {
  if (!landscape.matches) return;
  if (current === 'intercept') pauseIntercept();
  if (current === 'puzzle') pausePuzzle();
});
document.addEventListener('visibilitychange', () => onHidden(document.hidden));
window.addEventListener('pagehide', () => onHidden(true));
window.addEventListener('pageshow', (e) => { if (e.persisted) onHidden(false); });

// ---------- boot ----------
paintToggles();
show('home');
setTimeout(() => say('hero', imported
  ? `ההתקדמות הועברה! יש לך ${many(save.coins, 'מטבע אחד', 'מטבעות')} ו־${many(save.owned.length, 'דמות אחת', 'דמויות')}.`
  : me().lines.start, 'happy', imported ? 4200 : 2600), 500);
// Ask the browser not to clear the save under storage pressure. Only for the installed app: Firefox
// would otherwise show a permission prompt to someone who just opened a link.
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) navigator.storage?.persist?.().catch(() => {});
window.__mamad = { puzzle, inter, save, readDay, cards, get run() { return run; } };
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
