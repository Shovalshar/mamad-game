// Daily challenge: everyone gets the same run on the same Israel-local day. The date is the seed.
// No server: the run is rebuilt on each phone from the date alone.
const EPOCH = '2026-12-21'; // challenge #1
const DAY = 86400000;
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });

function parts(t) {
  const o = {};
  for (const p of fmt.formatToParts(new Date(t))) o[p.type] = p.value;
  return o;
}
// 'YYYY-MM-DD' in Israel.
export function today(t = Date.now()) { const p = parts(t); return `${p.year}-${p.month}-${p.day}`; }
const utc = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
// A real calendar date written as YYYY-MM-DD (2026-02-30 fails the round trip).
export const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(utc(v)).toISOString().slice(0, 10) === v;
export const shiftDay = (d, n) => new Date(utc(d) + n * DAY).toISOString().slice(0, 10);
export const dayNumber = (d) => Math.max(1, Math.round((utc(d) - utc(EPOCH)) / DAY) + 1);
// The games alternate: odd days the puzzle, even days the interception game.
export const gameOf = (d) => (dayNumber(d) % 2 ? 'puzzle' : 'intercept');
export const shortDate = (d) => `${+d.slice(8, 10)}.${+d.slice(5, 7)}`;

// Time left until the Israeli date changes; checks the 23- and 25-hour days around a clock change.
export function msToNext(t = Date.now()) {
  const p = parts(t), d = today(t);
  let left = DAY - ((+p.hour * 60 + +p.minute) * 60 + +p.second) * 1000 - (t % 1000);
  if (today(t + left) === d) left += 3600000;
  else if (today(t + left - 3600000) !== d) left -= 3600000;
  return Math.max(0, left);
}
export function countdown(ms) {
  const s = Math.ceil(ms / 1000), two = (n) => String(n).padStart(2, '0');
  return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}

// Seeded random numbers: FNV-1a over a string, then mulberry32.
export function hashSeed(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// One stream per day and part ('p' for the puzzle, 'i1', 'i2'... for each interception stage).
export const rngFor = (date, part) => mulberry32(hashSeed(`mamad-daily:${date}:${part}`));

// The saved daily state is one record: the latest counted day, its game and score, and the streak of
// consecutive counted days ending on it. Anything that does not check out is dropped.
export const NO_DAY = Object.freeze({ date: '', game: '', score: 0, n: 0 });
const whole = (v, min) => Number.isSafeInteger(v) && v >= min;
export function parseDay(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return NO_DAY;
  const { date, game, score, n } = v;
  if (!isDate(date) || date < EPOCH || game !== gameOf(date) || !whole(score, 0) || !whole(n, 1)) return NO_DAY;
  return { date, game, score, n };
}
// Streak as of day d: alive if the latest counted day is d or the day before (or later, if the clock went back).
export const streakNow = (s, d) => (s.date && s.date >= shiftDay(d, -1) ? s.n : 0);
// Claiming day d: counted only when d is after the latest counted day. A clock set back never counts again.
export function claim(s, d) {
  if (d < EPOCH || (s.date && d <= s.date)) return null;
  return { date: d, game: gameOf(d), score: 0, n: s.date === shiftDay(d, -1) ? s.n + 1 : 1 };
}
