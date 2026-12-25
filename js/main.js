import { audio } from './audio.js';
import { CHARACTERS, byId, svgChar, LEGACY, LEGACY_REFUND } from './characters.js';
import { createPuzzle } from './puzzle.js';
import { createIntercept } from './intercept.js';
import { SKYLINE, HOUSE, EARTH_TILE, WEAPONS, weaponSvg } from './art.js';
import { today, dayNumber, gameOf, shortDate, msToNext, countdown, rngFor, streakNow, claim, parseDay } from './daily.js';
import { GAMES, renderCard, shareCard } from './share.js';
import { NIGHTS, MODS, WIN, MISS, SURPRISES, reward, parse as parseCamp, fresh as freshCamp, endNight, choose, dilemmaById, pickedOption, title as campTitle } from './campaign.js';

import { FULL } from './edition.js';
import { duetFor } from './duets.js';
import { VOICES } from './voices.js';

const $ = (id) => document.getElementById(id);
// The base version shows only the two games and the characters: no daily, 5 nights, sharing or duets.
document.body.classList.toggle('basic', !FULL);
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
    bestC: count(store.get('bestC', 0)),
    music: store.get('music', true) !== false,
    sfx: store.get('sfx', true) !== false,
    voice: store.get('voice', true) !== false,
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
// The daily record lives in its own key and is read fresh each time, never kept in `save`: another tab
// or an old copy of the page can then never write back a stale day.
const readDay = () => parseDay(store.get('day', null));
const writeDay = (d) => store.set('day', d);
// Only fields that changed here are written, so a tab that hasn't heard of another tab's change yet
// (the storage event comes later) never writes back its stale copy of the rest.
const written = {};
const persist = () => Object.entries(save).forEach(([k, v]) => {
  const j = JSON.stringify(v);
  if (written[k] !== j && store.set(k, v)) written[k] = j;
});
// Another tab changed the save: take its values, so a stale copy here never writes over them.
window.addEventListener('storage', (e) => {
  if (!e.key || !e.key.startsWith('mamad2-') || !Object.hasOwn(save, e.key.slice(7))) return;
  const sel = save.sel;
  Object.assign(save, loadSave());
  Object.entries(save).forEach(([k, v]) => { written[k] = JSON.stringify(v); });
  paintCoins();
  // the character changed in another tab: an ability shown here belongs to the old one
  if (save.sel !== sel && (puzzle.targeting || puzzle.previewing)) cancelPower();
}, { passive: true });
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

audio.setFlags(save.music, save.sfx, save.voice);
// iOS Safari counts touchend/click as the unlocking gesture, not pointerdown: try on all of them.
['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach((t) =>
  document.addEventListener(t, () => audio.unlock(), { capture: true, passive: true }));
// No pinch zoom or long-press menu while playing (iOS ignores user-scalable=no).
['gesturestart', 'gesturechange'].forEach((t) => document.addEventListener(t, (e) => e.preventDefault()));
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

// ---------- shared UI ----------
function paintCoins(bump) {
  ['coinsHome', 'coinsChars', 'coinsCamp', 'pCoins', 'iCoins'].forEach((id) => {
    $(id).textContent = save.coins;
    if (bump) { const p = $(id).parentElement; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
  });
}
function addCoins(n) {
  if (!n) return;
  save.coins = Math.max(0, count(store.get('coins', save.coins)) + n); persist(); paintCoins(true); if (n > 0) audio.coin();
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
  clearTimeout(timers[where + 'd']);
  bubble.textContent = text;
  bubble.classList.remove('duet');
  bubble.classList.add('show');
  fit(bubble);
  av.innerHTML = svgChar(me(), mood === 'ability' ? 'happy' : mood);
  react(av, reaction);
  const hide = () => {
    bubble.classList.remove('show');
    if (!av.classList.contains('react-over')) av.innerHTML = svgChar(me(), 'idle');
  };
  clearTimeout(timers[where]);
  timers[where] = setTimeout(hide, ms);
  return speak(where, me().id, text, ms, hide);
}

// The character reads the line out (voices.js; lines built on the fly have no recording and stay silent), and the
// bubble stays open until the reading ends. Resolves with the speech length in ms, 0 if nothing was read.
const lineTok = {};
function speak(where, id, text, ms, hide) {
  const tok = (lineTok[where] = (lineTok[where] || 0) + 1), url = save.voice && VOICES[id + '|' + text];
  if (!url) return Promise.resolve(0);
  const t0 = performance.now();
  return audio.speak(url).then((len) => {
    if (!len || lineTok[where] !== tok) return 0;
    const left = ms - (performance.now() - t0);
    if (len + 400 > left) { clearTimeout(timers[where]); timers[where] = setTimeout(hide, len + 400); }
    return len;
  });
}
const preloadVoices = (id) => audio.preloadVoices(Object.keys(VOICES).filter((k) => k.startsWith(id + '|')).map((k) => VOICES[k]));

// The in-game bubbles have a fixed height: long lines step down the font size until they fit, instead of being cut off.
function fit(bubble) {
  bubble.style.fontSize = '';
  bubble.classList.remove('tight');
  if (!bubble.classList.contains('side')) return;
  const over = () => bubble.scrollHeight > bubble.clientHeight + 1;
  for (const size of ['.78rem', '.72rem', '.66rem', '.6rem']) {
    if (!over()) return;
    bubble.style.fontSize = size;
  }
  if (over()) bubble.classList.add('tight'); // last resort on narrow phones: drop the guest's face, keep the name
}

// Another character's line in the same bubble, with their face and name.
function guestSay(where, who, text, ms) {
  const bubble = $(where + 'Bubble'), face = document.createElement('span'), name = document.createElement('b');
  face.className = 'guest'; face.innerHTML = svgChar(who, 'happy');
  name.textContent = who.name + ': ';
  // The line gets its own direction, so an English line after a Hebrew name doesn't come out scrambled.
  const line = document.createElement('bdi');
  line.textContent = text;
  if (/^[^\u0590-\u05ff]*[a-z]/i.test(text)) line.className = 'ltr';
  bubble.replaceChildren(face, name, line);
  bubble.classList.add('show', 'duet');
  fit(bubble);
  const hide = () => bubble.classList.remove('show');
  clearTimeout(timers[where]);
  timers[where] = setTimeout(hide, ms);
  return speak(where, who.id, text, ms, hide);
}
// A duet (duets.js) for this moment, if the character has one, `chance` of the time. Returns false when
// none played, so the caller says the usual line: `duet(...) || say(...)`.
function duet(where, at, chance = 1, mood = 'happy') {
  if (!FULL || Math.random() >= chance) return false;
  const d = duetFor(save.sel, at);
  if (!d) return false;
  const mine = d.a === save.sel, other = byId(mine ? d.b : d.a), [first, second] = d.lines;
  const t0 = performance.now(), gap = mine ? 1800 : 2000;
  const read = mine ? say(where, first, mood, 2000) : guestSay(where, other, first, 2200), tok = lineTok[where];
  read.then((len) => {
    if (lineTok[where] !== tok) return; // something else took the bubble meanwhile
    // The answer waits for the first line to be read out.
    timers[where + 'd'] = setTimeout(() => {
      if (mine) guestSay(where, other, second, 2600); else say(where, second, mood, 2400);
    }, Math.max(gap - (performance.now() - t0), len + 250));
  });
  return true;
}

const SCREENS = ['home', 'chars', 'daily', 'camp', 'puzzle', 'intercept'];
const THEME = { home: '#9fd8df', chars: '#143236', daily: '#9fd8df', camp: '#143236', puzzle: '#a8dde3', intercept: '#6b421f' };
let current = 'home';
function show(name) {
  if (current === 'puzzle' && name !== 'puzzle') puzzle.stop();
  if (current === 'intercept' && name !== 'intercept') inter.stop();
  SCREENS.forEach((s) => { $(s).hidden = s !== name; });
  current = name;
  document.body.dataset.screen = name;
  document.querySelector('meta[name="theme-color"]').content = THEME[name];
  audio.setTrack(name === 'intercept' ? 'intercept' : 'home');
  window.scrollTo(0, 0);
  if (name === 'home') renderHome();
  if (name === 'chars') renderChars();
  if (name === 'daily') renderDaily();
  if (name === 'camp') renderCamp();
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
  paintCampBadge();
}
$('heroChar').addEventListener('click', () => { const c = me(); duet('hero', Math.random() < 0.5 ? 'tap' : 'start', 0.5) || say('hero', pick([c.lines.start, ...c.lines.clear, c.lines.combo, c.lines.hit]), pick(['happy', 'happy', 'shock'])); });
function paintToggles() {
  $('musicBtn').classList.toggle('off', !save.music);
  $('sfxBtn').classList.toggle('off', !save.sfx);
  $('voiceBtn').classList.toggle('off', !save.voice);
}
$('musicBtn').addEventListener('click', () => { save.music = audio.toggleMusic(); persist(); paintToggles(); });
$('sfxBtn').addEventListener('click', () => { save.sfx = audio.toggleSfx(); persist(); paintToggles(); audio.ui(); });
$('voiceBtn').addEventListener('click', () => { save.voice = audio.toggleVoice(); persist(); paintToggles(); audio.ui(); });
$('goChars').addEventListener('click', () => { audio.ui(); viewing = save.sel; show('chars'); });
$('goPuzzle').addEventListener('click', () => { audio.ui(); startPuzzle(); });
$('goIntercept').addEventListener('click', () => { audio.ui(); startIntercept(); });
$('goDaily').addEventListener('click', () => { audio.ui(); show('daily'); });
$('goCamp').addEventListener('click', () => { audio.ui(); show('camp'); });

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
  if (run.camp) show('camp');
  else if (!run.daily) start();
  else if (run.date === today()) startDaily();
  else show('daily');
}
const nightLabel = () => `לילה ${run.night + 1} מתוך ${NIGHTS.length}` + (NIGHTS[run.night].mult ? ` · ניקוד כפול` : '');
// The night's target in the score the player sees (a double night needs half).
const campNeed = () => Math.ceil(NIGHTS[run.night].target / (NIGHTS[run.night].mult || 1));
const campLeft = () => Math.max(0, campNeed() - (run.score || 0));
const campGoal = () => (campLeft() ? `עוד ${campLeft().toLocaleString('en-US')} ליעד` : 'עברתם את היעד ✓');
const runLabel = (short) => run.camp ? `לילה ${run.night + 1}/${NIGHTS.length} · ${campGoal()}`
  : `${short ? 'יומי' : 'אתגר יומי'} #${run.n}${run.counted ? '' : ' · לא נספר'}`;
// The game-over card in a campaign night: the night's tag, "to the morning" instead of another round, no share.
function paintDailyTag(id) {
  const el = $(id), game = id[0] === 'p' ? 'p' : 'i';
  el.hidden = !run.daily && !run.camp;
  if (run.daily) el.textContent = `אתגר יומי #${run.n} · ${run.counted ? 'נספר' : 'לא נספר'}`;
  if (run.camp) el.textContent = nightLabel() + ' · ' + (campLeft() ? `חסרו ${campLeft().toLocaleString('en-US')} ליעד` : 'עברתם את היעד ✓');
  el.classList.toggle('hit', !!run.camp && !campLeft());
  el.classList.toggle('off', run.daily && !run.counted);
  $(game + 'Again').textContent = run.camp ? 'לבוקר' : game === 'p' ? 'עוד סיבוב' : 'עוד סבב';
  $(game + 'Share').hidden = !FULL || !!run.camp;
}

// ---------- share ----------
// The card is drawn when the game-over card shows; the button waits until the PNG is ready, so a tap
// calls navigator.share straight away, inside the tap (iOS drops the share sheet after an await).
const cards = {};
const shareBtn = { puzzle: 'pShare', intercept: 'iShare', campaign: 'cShare' };
function prepareCard(game, score, best, prevBest, stats) {
  if (!FULL) return;
  const btn = $(shareBtn[game]);
  const c = cards[game] = { info: { game, score, best, record: score > prevBest, char: me(), stats,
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

// ---------- campaign: 5 nights ----------
// Read fresh each time, like the daily record. A night in progress is closed with the score it reached
// the next time the campaign screen opens, so leaving a bad night never replays it.
const readCamp = () => parseCamp(store.get('camp', null));
const writeCamp = (c) => store.set('camp', c);
// A night belongs to the tab that started it. That tab keeps it alive; another tab only closes it
// once it went quiet (the tab was closed or reloaded), or when the player asks to.
const TAB = Math.random().toString(36).slice(2);
const ALIVE_MS = 45000;
const mine = (c) => c && c.stage === 'playing' && c.tab === TAB && c.night === run.night;
function campScore(s) {
  if (!run.camp) return;
  const was = campLeft();
  run.score = s;
  if (was && !campLeft()) {
    audio.waveClear(); vibrate([20, 30, 20]);
    if (current === 'puzzle') toast('עברתם את היעד!', 'כל נקודה מעכשיו היא בונוס', 'clean');
    else say('i', 'עברנו את היעד! עכשיו רק ניקוד', 'happy');
  }
  if (current === 'intercept') $('iRunTag').textContent = runLabel(true);
  $('iRunTag').classList.toggle('hit', !campLeft());
  const c = readCamp();
  if (mine(c)) writeCamp({ ...c, live: s, at: Date.now() });
}
setInterval(() => {
  if (!run.camp || (current !== 'puzzle' && current !== 'intercept')) return;
  const c = readCamp();
  if (mine(c)) writeCamp({ ...c, at: Date.now() });
}, 15000);
const campFail = () => {
  $('cBody').innerHTML = `<p class="camp-result bad"><b>אי אפשר לשמור כאן</b><small>הדפדפן חוסם שמירה (אולי גלישה פרטית). בלי שמירה אין קמפיין.</small></p>
    <button class="btn btn-ghost small" id="cBack" type="button">חזרה</button>`;
  $('cBack').addEventListener('click', () => { audio.ui(); show('home'); });
};
const newCamp = () => { audio.ui(); if (writeCamp(freshCamp())) renderCamp(); else campFail(); };
function paintCampBadge() {
  const c = readCamp();
  $('campBadge').textContent = !c || c.stage === 'over' ? 'חדש' : `לילה ${c.night + 1}/${NIGHTS.length}`;
}
const signed = (n) => ltr((n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n));
const trustBar = (t) => `<div class="trust" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${t}" aria-label="אמון הבניין">
  <small>אמון הבניין</small><span class="trust-bar"><i class="${t <= 25 ? 'low' : t >= 70 ? 'high' : ''}"></i></span><b>${t}</b></div>`;
const ICON = {
  puzzle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h8v5H3zM13 6h8v5h-8zM3 13h5v5H3zM10 13h11v5H10z"/></svg>',
  intercept: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c3 3 4 7 4 11l3 3v3l-4-2h-6l-4 2v-3l3-3c0-4 1-8 4-11z"/></svg>',
};
const fmt = (n) => ltr(n.toLocaleString('en-US'));
// The five nights in a row: done (beat or missed, with the points), tonight, and the ones ahead with their target.
// just: the night that just ended, which pops in.
function campPath(c, just = -1) {
  const nodes = NIGHTS.map((n, i) => {
    const done = c && i < c.scores.length, now = c && !done && i === c.night && c.stage !== 'over';
    const hit = done && c.hits[i];
    const cls = ['node', n.game, n.iran ? 'iran' : '', done ? (hit ? 'hit' : 'miss') : now ? 'now' : '', i === just ? 'just' : ''].join(' ');
    const label = done ? (hit ? '✓' : '✗') + ' ' + fmt(c.scores[i]) : fmt(n.target);
    return `<li class="${cls}"><span class="dot">${ICON[n.game]}</span><small>${label}</small></li>`;
  });
  return `<ol class="camp-path" aria-label="5 הלילות">${nodes.join('')}</ol>`;
}
function renderCamp() {
  paintCoins();
  drawCamp();
  $('cBody').querySelectorAll('.trust').forEach((el) => { el.querySelector('i').style.width = el.getAttribute('aria-valuenow') + '%'; });
}
function drawCamp() {
  let c = readCamp();
  const body = $('cBody'), art = $('cArt');
  body.className = 'camp-card';
  if (c && c.stage === 'playing') {
    const elsewhere = c.tab !== undefined && c.tab !== TAB && Date.now() - (c.at || 0) < ALIVE_MS;
    if (elsewhere) {
      art.innerHTML = svgChar(me(), 'shock');
      body.innerHTML = `<p class="camp-night"><small>לילה ${c.night + 1} מתוך ${NIGHTS.length}</small><b>${NIGHTS[c.night].name}</b></p>
        <p class="camp-note">הלילה הזה פתוח עכשיו בלשונית אחרת. אפשר לחזור אליה, או לסגור אותו כאן עם הניקוד שהגיע אליו.</p>
        <button class="btn btn-red" id="cEnd" type="button"><b>לסגור את הלילה</b><small>${ltr((c.live || 0).toLocaleString('en-US'))}</small></button>`;
      $('cEnd').addEventListener('click', () => {
        audio.ui();
        const cur = readCamp();
        if (cur && cur.stage === 'playing' && cur.night === c.night) writeCamp({ ...cur, tab: TAB });
        renderCamp();
      });
      return;
    }
    c = endNight(c, Number.isSafeInteger(c.live) && c.live >= 0 ? c.live : 0);
    delete c.tab; delete c.at;
    if (!writeCamp(c)) { campFail(); return; }
    if (c.last.coins) { addCoins(c.last.coins); paintCoins(); }
  }
  if (!c) {
    art.innerHTML = svgChar(me(), 'happy');
    body.innerHTML = `<p class="camp-lead">שרדו 5 לילות בלי שהבניין יעיף אתכם מוועד הבית</p>` + campPath(null) +
      `<ul class="camp-rules">
        <li><b>כל לילה:</b> סבב אחד ויעד נקודות (המספר מתחת לכל לילה)</li>
        <li><b>עברתם את היעד:</b> אמון ${signed(WIN)} ומטבעות. <b>לא עברתם:</b> אמון ${signed(MISS)}</li>
        <li><b>בבוקר:</b> דילמה מהשכנים. הבחירה משנה את האמון ואת הלילה הבא</li>
        <li><b>באמצע הלילה:</b> מישהו תמיד מתפרץ לממ״ד. לטוב או לרע</li>
        <li><b>אמון 0:</b> הודחתם. <b>שרדתם 5 לילות:</b> תואר לפי האמון</li>
      </ul>
      <button class="btn btn-green" id="cGo" type="button"><b>להתחיל</b></button>`;
    $('cGo').addEventListener('click', newCamp);
    return;
  }
  if (c.stage === 'ready') {
    const n = NIGHTS[c.night], p = pickedOption(c.picked);
    art.innerHTML = svgChar(me(), n.iran ? 'shock' : 'idle');
    const why = p ? `״${p.label}״` : '';
    body.innerHTML = (p ? `<p class="camp-result">״${p.note}״<small>אמון ${signed(c.picked.delta ?? p.trust)}${p.coins ? ` · מטבעות ${signed(p.coins)}` : ''}</small></p>` : '') +
      campPath(c) +
      `<p class="camp-night${n.iran ? ' iran' : ''}"><small>לילה ${c.night + 1} מתוך ${NIGHTS.length} · ${GAMES[n.game].name}</small><b>${n.name}</b></p>
      <p class="camp-goal">היעד: ${fmt(n.target)} נקודות${n.mult ? ' · כל נקודה שווה כפול' : ''}${n.wave ? ' · מתחילים בשלב ' + n.wave : ''}</p>
      <p class="camp-note">עוברים: אמון ${signed(WIN)} ו־${fmt(reward(c.night))} מטבעות · לא עוברים: אמון ${signed(MISS)}${c.trust + MISS <= 0 ? ' <b class="warn">והדחה</b>' : ''}</p>` +
      (c.mod ? `<p class="camp-mod ${MODS[c.mod].good ? 'good' : 'bad'}">${why ? `בגלל ${why}: ` : ''}${MODS[c.mod].what[n.game]}</p>` : '') +
      trustBar(c.trust) +
      `<button class="btn btn-red" id="cGo" type="button"><b>לצאת ללילה</b><small>${ltr(c.total.toLocaleString('en-US'))}</small></button>
      <button class="btn btn-ghost small" id="cNew" type="button">להתחיל מחדש</button>`;
    $('cGo').addEventListener('click', () => { audio.ui(); startCampNight(); });
    $('cNew').addEventListener('click', newCamp);
    return;
  }
  const l = c.last, ln = NIGHTS[l.night];
  const result = `<p class="camp-result ${l.hit ? 'good' : 'bad'}"><b>${l.hit ? 'עברתם את היעד. הבניין מרוצה' : 'לא עברתם את היעד. השכנים מתלוננים בקבוצה'}</b>
    <small>${ln.name}: ${fmt(l.pts)}${ln.mult ? ` (${ltr('x' + ln.mult)})` : ''} מתוך ${fmt(l.target)} · אמון ${signed(l.delta)}${l.coins ? ` · מטבעות ${signed(l.coins)}` : ''}</small></p>` + campPath(c, l.night);
  if (c.stage === 'morning') {
    const d = dilemmaById(c.dilemma), who = byId(d.who);
    art.innerHTML = svgChar(who, 'shock');
    const nn = NIGHTS[c.night + 1];
    body.innerHTML = result + `<p class="camp-who">בוקר. ${who.name}:</p><p class="camp-dilemma">${d.text}</p>` + trustBar(c.trust) +
      `<div class="camp-choices"><button class="btn btn-orange small" id="cA" type="button">${d.a.label}</button>
      <button class="btn btn-teal small" id="cB" type="button">${d.b.label}</button></div>
      <p class="camp-note">הלילה הבא: ${nn.name} · ${GAMES[nn.game].name}</p>`;
    const short = (o) => o.coins < 0 && save.coins < -o.coins;
    [['cA', d.a], ['cB', d.b]].forEach(([id, o]) => {
      if (short(o)) { $(id).disabled = true; $(id).insertAdjacentHTML('beforeend', `<small>חסרים מטבעות</small>`); }
    });
    const pickSide = (side) => {
      const cur = readCamp();
      if (!cur || cur.stage !== 'morning' || cur.dilemma !== d.id) { renderCamp(); return; } // another tab already chose
      if (short(d[side])) { renderCamp(); return; }
      const next = choose(cur, side);
      if (!writeCamp(next)) { campFail(); return; }
      audio.ui(); addCoins(pickedOption(next.picked).coins || 0);
      renderCamp();
    };
    $('cA').addEventListener('click', () => pickSide('a'));
    $('cB').addEventListener('click', () => pickSide('b'));
    return;
  }
  // over: the career card
  const best = save.bestC, record = c.total > best;
  if (c.total > save.bestC) { save.bestC = c.total; persist(); }
  const t = campTitle(c), won = c.end === 'won';
  art.innerHTML = svgChar(me(), won ? 'happy' : 'sad');
  const p = pickedOption(c.picked); // fired by a morning choice, not by the night itself
  body.innerHTML = (p ? `<p class="camp-result bad">״${p.note}״<small>אמון ${signed(c.picked.delta ?? p.trust)}</small></p>` : result) +
    (p ? campPath(c) : '') +
    `<p class="camp-night ${won ? '' : 'iran'}"><small>${won ? 'סוף הקמפיין' : 'הודחת'}</small><b>${t}</b></p>` + trustBar(c.trust) +
    `<p class="camp-note">ניקוד כולל ${ltr(c.total.toLocaleString('en-US'))}${record ? ' · שיא חדש!' : ` · שיא ${ltr(Math.max(best, c.total).toLocaleString('en-US'))}`}</p>
    <div class="over-row"><button class="btn btn-teal small" id="cShare" type="button" disabled>שתפו</button>
    <button class="btn btn-green small" id="cNew" type="button">קמפיין חדש</button></div>`;
  $('cNew').addEventListener('click', newCamp);
  $('cShare').addEventListener('click', () => onShare('campaign'));
  const key = `${c.total}:${c.trust}:${c.scores.join(',')}:${me().id}`;
  if (cards.campaign?.key === key && cards.campaign.ready) { $('cShare').disabled = false; return; }
  const card = cards.campaign = { key, ready: false, blob: null,
    info: { game: 'campaign', score: c.total, best: Math.max(best, c.total), record, char: me(), daily: null, title: t,
      stats: { trust: c.trust, path: NIGHTS.map((n, i) => ({ game: n.game, hit: i < c.scores.length ? c.hits[i] : null })) },
      tag: `${many(c.scores.length, 'לילה אחד', 'לילות')} · אמון ${c.trust}` } };
  renderCard(card.info).catch((e) => { console.warn('share card', e); return null; }).then((blob) => {
    if (cards.campaign !== card) return;
    card.blob = blob; card.ready = true;
    if (current === 'camp' && $('cShare')) $('cShare').disabled = false;
  });
}
function startCampNight() {
  const c = readCamp();
  if (!c || c.stage !== 'ready') { renderCamp(); return; }
  if (!writeCamp({ ...c, stage: 'playing', live: 0, picked: null, tab: TAB, at: Date.now() })) { campFail(); return; }
  const n = NIGHTS[c.night], r = { camp: true, daily: false, night: c.night, mod: c.mod };
  if (n.game === 'puzzle') startPuzzle(r); else startIntercept(r);
}

// ---------- campaign: one surprise a night ----------
// A while into the night someone barges in (campaign.js SURPRISES): a card at the top of the game with
// who, their line and what it did, and the effect happens right then. Never during an ability preview.
let surprise = null;
function armSurprise() {
  surprise = null;
  if (!FULL || !run.camp) return;
  const n = NIGHTS[run.night], r = Math.floor(Math.random() * 5);
  // puzzle: after this many pieces placed; interception: after this many seconds of play
  surprise = { game: n.game, iran: !!n.iran, left: n.game === 'puzzle' ? 5 + r : 10 + 2 * r };
}
// An effect that would change nothing right now is left out of the draw.
function surpriseFits(s) {
  const p = surprise.game === 'puzzle';
  if (s.fx === 'drain') return p ? pCharge > 0 : iCharge > 0;
  if (s.fx === 'fill') return p ? pCharge < P_NEED : !iReady();
  if (s.fx === 'live') return !puzzle.state.mult && !puzzle.state.dbl;
  if (s.fx === 'heal') return inter.state.health < 100;
  if (s.fx === 'fine') return save.coins >= 10;
  return true;
}
function fireSurprise() {
  const game = surprise.game, s = surprise.iran ? SURPRISES.iran : pick(SURPRISES[game].filter(surpriseFits));
  surprise = null;
  if (['shuffle', 'live', 'clearCenter'].includes(s.fx)) puzzle.useAbility(s.fx);
  if (s.fx === 'drain') { if (game === 'puzzle') pCharge = 0; else iCharge = 0; }
  if (s.fx === 'fill') { if (game === 'puzzle') pCharge = P_NEED; else iCharge = 1; }
  if (['heal', 'shield', 'slow'].includes(s.fx)) inter.boost(s.fx);
  if (s.fx === 'fine') addCoins(-10);
  if (game === 'puzzle') { paintPower(); status(puzzle.state); } else { paintIPower(); paintHp(inter.state.health); }
  const where = game === 'puzzle' ? 'p' : 'i', el = $(where + 'Surprise'), who = byId(s.who);
  el.innerHTML = `<span class="s-face">${svgChar(who, 'happy')}</span><div><b></b><p></p><small></small></div>`;
  el.querySelector('b').textContent = who.name;
  el.querySelector('p').textContent = `״${s.line}״`;
  el.querySelector('small').textContent = s.what;
  el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  clearTimeout(timers[where + 's']);
  const hide = () => { el.hidden = true; };
  timers[where + 's'] = setTimeout(hide, 4600);
  const url = save.voice && VOICES[s.who + '|' + s.line];
  if (url) audio.speak(url).then((len) => { if (len + 800 > 4600 && !el.hidden) { clearTimeout(timers[where + 's']); timers[where + 's'] = setTimeout(hide, len + 800); } });
  audio.siren(0.6); vibrate([30, 40, 30]);
  react($(where + 'Avatar'), 'shock');
}
// After a piece lands (and its clear has played): only on a live board with nothing being aimed or previewed.
function puzzleSurprise() {
  if (!surprise || surprise.game !== 'puzzle' || --surprise.left > 0) return;
  setTimeout(() => {
    if (!surprise || !run.camp || current !== 'puzzle' || puzzleLocked() || puzzle.state.over || puzzle.targeting || puzzle.previewing) return;
    fireSurprise();
  }, 450);
}
function interceptSurprise(st) {
  if (!surprise || surprise.game !== 'intercept' || st.phase !== 'play' || --surprise.left > 0) return;
  if (inter.paused || !$('iPause').hidden || !$('iOver').hidden) return;
  fireSurprise();
}
const hideSurprise = () => { ['p', 'i'].forEach((w) => { clearTimeout(timers[w + 's']); $(w + 'Surprise').hidden = true; }); };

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
  const c = byId(viewing);
  sizeDetail();
  fillDetail(c);
  $('detailArt').innerHTML = svgChar(c, 'happy');
  react($('detailArt'), 'happy');
}
function fillDetail(c) {
  const owned = save.owned.includes(c.id), w = weapon(c);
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
// Texts wrap to different line counts per character; hold the panel at the tallest one so the grid below never jumps.
function sizeDetail() {
  const d = $('detail');
  d.style.minHeight = '';
  d.style.minHeight = Math.max(...CHARACTERS.map((c) => { fillDetail(c); return d.offsetHeight; })) + 'px';
}
addEventListener('resize', () => { if (current === 'chars') { sizeDetail(); fillDetail(byId(viewing)); } });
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
  b.classList.toggle('ready', pCharge >= P_NEED && !puzzle.targeting && !puzzle.previewing);
  b.classList.toggle('armed', puzzle.targeting || !!puzzle.previewing);
}
function status(st) {
  $('pStatus').textContent = puzzle.targeting ? 'גררו אצבע על הלוח, שחררו כדי להפעיל'
    : puzzle.previewing ? 'באדום: מה שיקרה. להפעיל?'
    : st && st.mult > 0 ? `לייב: ניקוד כפול עוד ${many(st.mult, 'מהלך אחד', 'מהלכים')}` + (run.camp ? ` · ${campGoal()}` : '')
    : st && st.dbl > 0 ? `עסקה: עוד ${many(st.dbl, 'ניקוי כפול אחד', 'ניקויים כפולים')}` + (run.camp ? ` · ${campGoal()}` : '')
    : run.daily || run.camp ? runLabel() : '';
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
  prepareCard('puzzle', st.score, save.bestP, runBest.puzzle, { lines: st.lines, top: st.top });
  $('pOver').hidden = false;
  paintLocks();
}
let lastScore = 0;
const puzzle = createPuzzle($('pCanvas'), {
  // the hint steps aside while a piece is dragged and comes back if it didn't land
  onPick: () => { audio.pick(); $('pCoach').hidden = true; },
  // the hint goes away after the first piece actually lands on the board
  onPlace: (n) => { audio.place(n); puzzleSurprise(); moveCoins = 0; bestBeforeMove = save.bestP; if (!save.hintP) { save.hintP = true; persist(); $('pCoach').hidden = true; } },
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
    if (lines >= 2 || streak >= 3 || empty) duet('p', 'clear', 0.35) || say('p', c.lines.combo, 'happy');
    else say('p', pick(c.lines.clear), 'happy', Math.random() < 0.6 ? 1800 : 900);
    paintPower();
  },
  onScore: (s, st) => {
    $('pScore').textContent = s.toLocaleString('en-US');
    if (s !== lastScore) { const p = $('pScore').parentElement; p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); lastScore = s; }
    // the best score is saved as it is beaten, so leaving mid-game keeps it
    if (s > save.bestP) { save.bestP = s; persist(); $('pBestTop').textContent = s.toLocaleString('en-US'); }
    dailyScore(s); campScore(s);
    status(st);
  },
  onOver: () => { audio.gameOver(); vibrate([60, 60, 120]); duet('p', 'over', 0.5, 'sad') || say('p', me().lines.over, 'sad', 3000); clearTimeout(overTimer); overTimer = setTimeout(showPuzzleOver, 800); },
  onRevive: () => { clearTimeout(overTimer); $('pOver').hidden = true; paintLocks(); $('pAvatar').innerHTML = svgChar(me(), 'idle'); react($('pAvatar'), ''); },
  onTargetHit: (id) => { hammerUsed = true; audio.boom(id !== 'hammer'); vibrate(30); if (id !== 'hammer') shakeStage('pStage'); },
  onTargetDone: () => { pCharge = 0; hammerUsed = false; closeAb(); say('p', me().lines.ability, 'ability'); paintPower(); status(puzzle.state); if (puzzle.state.over) showPuzzleOver(); },
});
// Abilities only work while the game is live: not behind the pause card or the game-over card.
const puzzleLocked = () => puzzle.paused || !$('pPause').hidden || !$('pOver').hidden;
function paintLocks() {
  $('pPower').disabled = puzzleLocked();
  $('iPower').disabled = inter.paused || !$('iPause').hidden || !$('iOver').hidden;
}
// Every ability shows what it will do first. Aimed ones: drag on the board and release to hit.
// Instant ones: the board shows the effect and the player confirms or cancels.
const AIMED = ['bomb', 'row', 'cross', 'hammer'];
function openAb(aimed) {
  const c = me(), p = $('pAbDesc'), name = document.createElement('b');
  name.textContent = c.ability.name + ': ';
  p.replaceChildren(name, c.ability.desc + (aimed ? '. גררו על הלוח ושחררו.' : '.'));
  $('pAb').classList.toggle('aim', aimed);
  $('pAb').hidden = false;
  document.querySelector('#puzzle .strip').classList.add('choosing');
}
function closeAb() {
  $('pAb').hidden = true;
  document.querySelector('#puzzle .strip').classList.remove('choosing');
}
function cancelPower() {
  if (puzzle.targeting) {
    puzzle.cancelTarget();
    if (hammerUsed) { pCharge = 0; hammerUsed = false; }
  }
  puzzle.preview(null);
  closeAb(); armed = null;
  // cancelling a rescue brings the game-over card back only if no piece fits anywhere
  if (puzzle.state.over) showPuzzleOver();
  else { clearTimeout(overTimer); $('pOver').hidden = true; paintLocks(); }
  paintPower(); status(puzzle.state);
}
// The ability being shown: confirming fires this one, whatever happens to the selection meanwhile.
let armed = null;
function usePuzzlePower() {
  if (puzzleLocked()) return;
  if (puzzle.targeting || puzzle.previewing) { audio.ui(); cancelPower(); return; }
  if (pCharge < P_NEED) { audio.invalid(); say('p', `עוד ${many(P_NEED - pCharge, 'שורה אחת', 'שורות')} ל״${me().ability.name}״`, 'idle', 1600, ''); return; }
  const id = me().ability.id;
  if (AIMED.includes(id)) puzzle.useAbility(id);
  else if (!puzzle.preview(id)) { audio.invalid(); say('p', 'אין מה לבטל עדיין', 'shock', 1500); return; }
  armed = id;
  clearTimeout(overTimer); // the game-over card waits until the preview is confirmed or cancelled
  audio.ui(); vibrate(15);
  openAb(AIMED.includes(id));
  paintPower(); status(puzzle.state);
}
function firePower() {
  if (puzzleLocked() || !puzzle.previewing || puzzle.previewing !== armed) return;
  const c = me(), id = armed;
  puzzle.preview(null); closeAb(); armed = null;
  const r = puzzle.useAbility(id);
  if (!r) { audio.invalid(); paintPower(); status(puzzle.state); return; }
  audio.ability(); vibrate([20, 30, 20]);
  say('p', c.lines.ability, 'ability');
  if (id === 'undo') {
    // undo also takes back what the undone move paid
    if (moveCoins) addCoins(-moveCoins);
    if (save.bestP > bestBeforeMove && puzzle.state.score <= bestBeforeMove) { save.bestP = bestBeforeMove; persist(); $('pBestTop').textContent = save.bestP.toLocaleString('en-US'); }
    moveCoins = 0;
  }
  pCharge = 0; if (puzzle.state.over) showPuzzleOver();
  paintPower(); status(puzzle.state);
}
$('pAbGo').addEventListener('click', firePower);
$('pAbNo').addEventListener('click', () => { audio.ui(); cancelPower(); });
$('pPower').addEventListener('click', usePuzzlePower);
$('pRescue').addEventListener('click', () => {
  $('pOver').hidden = true;
  if (!$('pPause').hidden || landscape.matches) { $('pOver').hidden = false; return; }
  puzzle.resume(); paintLocks(); usePuzzlePower();
  if (!puzzle.targeting && !puzzle.previewing) { $('pOver').hidden = false; paintLocks(); }
});
function startPuzzle(r = { daily: false }) {
  run = r;
  runBest.puzzle = save.bestP;
  preloadVoices(save.sel);
  show('puzzle');
  clearTimeout(overTimer);
  $('pOver').hidden = true; $('pPause').hidden = true; closeAb(); hideSurprise(); armSurprise();
  $('pCoach').hidden = save.hintP;
  const c = me();
  $('pAvatar').innerHTML = svgChar(c, 'idle'); react($('pAvatar'), '');
  $('pPowerName').textContent = c.ability.name;
  $('pBestTop').textContent = save.bestP.toLocaleString('en-US');
  pCharge = run.mod === 'charged' ? P_NEED : 2; hammerUsed = false; lastScore = 0; moveCoins = 0;
  puzzle.start(run.daily ? { deal: (n) => rngFor(run.date, 'p' + n) } : run.mod === 'crowded' ? { junk: 6 } : {}); paintPower(); paintCoins(); paintLocks();
  setTimeout(() => duet('p', 'start', 0.5) || say('p', c.lines.start, 'happy'), 250);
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
// Kills the weapon needs grow with the stage (intercept.js), so later stages can't be swept nonstop.
// iCharge is the meter's fraction (0..1): each kill adds its share at the current stage's price, so a new
// stage makes the rest slower to fill but never takes back what was earned.
const iNeed = () => inter.weaponNeed;
const iReady = () => iCharge >= 1 - 1e-9;
let iCharge = 0, lastHitSay = 0;
$('iHp').innerHTML = '<i></i>'.repeat(5);
function paintHp(h) {
  const on = Math.ceil(h / 20);
  [...$('iHp').children].forEach((el, i) => el.classList.toggle('off', i >= on));
}
function paintIPower() {
  $('iMeter').style.width = Math.min(1, iCharge) * 100 + '%';
  $('iPower').classList.toggle('ready', iReady());
}
const inter = createIntercept($('iCanvas'), {
  onWave: (n) => { audio.siren(2.2); vibrate([200, 100, 200]); $('iLvl').textContent = n; paintIPower(); const c = me(); duet('i', n === 1 ? 'start' : 'wave', n === 1 ? 0.5 : 0.35, 'shock') || say('i', n === 1 ? c.lines.start : c.lines.wave, 'shock', 2400); },
  onTick: (sec, st) => {
    interceptSurprise(st);
    $('iTimer').textContent = `00:${String(sec).padStart(2, '0')}`;
    $('iTimer').parentElement.classList.toggle('low', sec <= 5 && sec > 0);
  },
  onShot: () => { audio.launch(); if (!save.hintI) { save.hintI = true; persist(); $('iCoach').hidden = true; } },
  onBlast: () => audio.boom(false),
  // weapon kills pay coins but don't recharge the weapon
  onKill: (kind, kills, byWeapon) => { if (!byWeapon) { audio.pick(); iCharge = Math.min(1, iCharge + 1 / iNeed()); paintIPower(); } if (kills % 3 === 0) addCoins(1); },
  onHit: (h) => {
    audio.boom(true); vibrate(80); paintHp(h);
    const hp = $('iHp'); hp.classList.remove('hit'); void hp.offsetWidth; hp.classList.add('hit');
    if (performance.now() - lastHitSay > 3000) { lastHitSay = performance.now(); duet('i', 'hit', 0.35, 'shock') || say('i', me().lines.hit, 'shock', 1800); }
    else react($('iAvatar'), 'shock');
  },
  onWaveClear: (n) => { audio.waveClear(); duet('i', 'clear', 0.3) || say('i', pick(me().lines.clear), 'happy'); addCoins(2 + n); paintHp(inter.state.health); },
  onScore: (s) => { $('iScore').textContent = s; if (s > save.bestI) { save.bestI = s; persist(); } dailyScore(s); campScore(s); },
  onCoins: (n) => addCoins(n),
  onEncore: () => { if (weapon().after) say('i', weapon().after, 'shock', 2200); },
  onWeaponHit: () => { audio.boom(true); vibrate([30, 40, 60]); shakeStage('iStage'); },
  onOver: (score, wave) => {
    audio.gameOver();
    $('iPause').hidden = true;
    if (score > save.bestI) { save.bestI = score; persist(); }
    const c = me();
    duet('i', 'over', 0.5, 'sad') || say('i', c.lines.over, 'sad', 3000);
    $('iWave').textContent = wave; $('iFinal').textContent = score; $('iBest').textContent = save.bestI;
    $('iOverArt').innerHTML = svgChar(c, 'sad');
    $('iOverLine').textContent = '״' + c.lines.over + '״';
    paintDailyTag('iDTag');
    prepareCard('intercept', score, save.bestI, runBest.intercept, { wave, kills: inter.state.kills });
    paintLocks();
    setTimeout(() => { if (current === 'intercept') $('iOver').hidden = false; paintLocks(); }, 1000);
  },
});
$('iPower').addEventListener('click', () => {
  if (inter.paused || !$('iPause').hidden || !$('iOver').hidden) return;
  if (!iReady()) { audio.invalid(); say('i', `עוד ${many(Math.ceil((1 - iCharge) * iNeed() - 1e-6), 'יירוט אחד', 'יירוטים')} ל״${weapon().name}״`, 'idle', 1400, ''); return; }
  if (inter.paused || !inter.useWeapon()) return;
  iCharge = 0; audio.ability(); vibrate([20, 30, 20]);
  say('i', me().lines.weapon || me().lines.ability, 'ability');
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
  preloadVoices(save.sel);
  show('intercept');
  $('iRunTag').hidden = !run.daily && !run.camp; $('iRunTag').classList.remove('hit');
  $('iRunTag').textContent = run.daily || run.camp ? runLabel(true) : '';
  $('iOver').hidden = true; $('iPause').hidden = true; hideSurprise(); armSurprise();
  $('iCoach').hidden = save.hintI;
  const c = me(), w = weapon(c);
  $('iAvatar').innerHTML = svgChar(c, 'idle'); react($('iAvatar'), '');
  $('iWIcon').innerHTML = weaponSvg(c.weapon);
  $('iWName').textContent = w.name;
  inter.start(c.weapon, run.daily ? { rngFor: (stage) => rngFor(run.date, 'i' + stage) }
    : run.camp ? { wave: NIGHTS[run.night].wave, health: run.mod === 'crowded' ? 60 : 0 } : {});
  iCharge = run.mod === 'charged' ? 1 : 0; paintIPower(); paintCoins();
  paintHp(inter.state.health);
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
  // back upright: a game with no pause card (an open rescue) goes on by itself
  if (!landscape.matches) {
    if (current === 'puzzle' && $('pPause').hidden && !document.hidden) { puzzle.resume(); paintLocks(); }
    return;
  }
  if (current === 'intercept') pauseIntercept();
  if (current === 'puzzle') pausePuzzle();
});
document.addEventListener('visibilitychange', () => onHidden(document.hidden));
window.addEventListener('pagehide', () => onHidden(true));
window.addEventListener('pageshow', (e) => { if (e.persisted) onHidden(false); });

// ---------- boot ----------
paintToggles();
show('home');
window.__mamadDrawn = true;
window.dispatchEvent(new Event('mamad:drawn'));
setTimeout(() => say('hero', me().lines.start, 'happy', 2600), 500);
// Ask the browser not to clear the save under storage pressure. Only for the installed app: Firefox
// would otherwise show a permission prompt to someone who just opened a link.
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) navigator.storage?.persist?.().catch(() => {});
window.__mamad = { puzzle, inter, save, readDay, cards, say, guestSay, get run() { return run; } };
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
