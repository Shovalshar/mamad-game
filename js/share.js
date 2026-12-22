// Share card: a 1080x1920 PNG of the run (story size) with the character, score, best and a line.
// Shares the file where the phone can (WhatsApp, Instagram), else a text link, else downloads the PNG.
import { SKYLINE, svgImage } from './art.js';
import { svgChar } from './characters.js';

export const PLAY_URL = 'https://shovalshar.github.io/mamad-game/';
const OL = '#1d1a1e', MUTED = '#5d6a6e';
const W = 1080, H = 1920;
const DISPLAY = 'Fredoka, Rubik, sans-serif', BODY = 'Rubik, sans-serif';

// One line per score band: low, middle, high.
export const GAMES = {
  puzzle: { name: 'פאזל לבנים', top: '#f7a64e', bottom: '#f0913a', bands: [400, 1500],
    lines: ['נגמר המקום בממ״ד. השכנים הגיעו ראשונים', 'לבנים של קבלן מנוסה. בלי היתר בנייה', 'הממ״ד מסודר יותר מהמדינה'] },
  intercept: { name: 'כיפת ממ״ד', top: '#f0604c', bottom: '#e0412f', bands: [300, 1200],
    lines: ['אחוזי היירוט יפורסמו אחרי בדיקה', 'יירוט יפה. הדובר כבר אומר 100%', 'בכיפת ברזל ביקשו ממני טיפים'] },
  // The campaign card shows its own title (campaign.js title) instead of these.
  campaign: { name: '5 לילות בממ״ד', top: '#3d4f8f', bottom: '#28366b', bands: [2000, 5000], lines: ['', '', ''] },
};
export const band = (game, score) => GAMES[game].bands.filter((b) => score >= b).length;
// The character's own words for the band: the game-over line, a clear line, the combo line.
const quoteOf = (c, b) => [c.lines.over, c.lines.clear[0], c.lines.combo][b];

const points = (n) => (n === 1 ? 'נקודה אחת' : `${n.toLocaleString('en-US')} נקודות`);
const many = (n, one, plural) => (n === 1 ? one : `${n} ${plural}`);
const ICON = { puzzle: '🧱', intercept: '🚀' };
// The share text, like Wordle and Connections: a few emoji lines that tell how the run went without a picture,
// the funny line for the score, and a dare. stats: puzzle { lines, top }, interception { wave, kills },
// campaign { path: [{ game, hit }] (hit null for a night not played), trust }.
export function shareText({ game, score, daily, title, stats = {} }) {
  const out = [];
  if (game === 'campaign') {
    out.push(`ממ״ד · ${GAMES.campaign.name} 🌙`);
    if (stats.path) out.push(stats.path.map((n) => ICON[n.game] + (n.hit == null ? '⬛' : n.hit ? '✅' : '❌')).join(' '));
    if (stats.trust != null) {
      const on = Math.round(stats.trust / 10);
      out.push(`אמון הבניין ${(stats.trust <= 25 ? '🟥' : stats.trust >= 70 ? '🟩' : '🟨').repeat(on)}${'⬜'.repeat(10 - on)} ${stats.trust}`);
    }
    out.push(`${points(score)}`, `״${title}״`, 'נסו לשרוד');
    return out.join('\n');
  }
  out.push(`ממ״ד · ${GAMES[game].name} ${ICON[game]}`);
  if (daily) out.push(`אתגר יומי #${daily.n}${daily.counted ? '' : ' (לא נספר)'}`);
  if (game === 'intercept' && stats.wave) {
    out.push('🟩'.repeat(Math.min(stats.wave - 1, 9)) + '💥' + ` שלב ${stats.wave}`);
    out.push(`🎯 ${many(stats.kills || 0, 'יירוט אחד', 'יירוטים')} · ${points(score)}`);
  } else {
    out.push(points(score));
    if (stats.lines != null) out.push(`🧹 ${many(stats.lines, 'שורה אחת', 'שורות')}` + (stats.top > 1 ? ` · 🔥 קומבו x${stats.top}` : ''));
  }
  out.push(`״${GAMES[game].lines[band(game, score)]}״`, 'נסו לעקוף');
  return out.join('\n');
}

async function fontsReady() {
  try {
    await Promise.all([
      document.fonts.load('700 100px Fredoka', 'ממ״ד 0123456789'),
      document.fonts.load('800 60px Rubik', 'אבג abc 0123'),
      document.fonts.load('600 40px Rubik', 'אבג abc'),
    ]);
    await document.fonts.ready;
  } catch {}
}

const HEB = /[\u0590-\u05FF]/;
const setFont = (g, weight, size, fam) => { g.font = `${weight} ${size}px ${fam}`; };
// Shrinks the font until the text fits the width.
function fit(g, text, weight, size, fam, max) {
  let s = size;
  setFont(g, weight, s, fam);
  while (s > 12 && g.measureText(text).width > max) setFont(g, weight, (s -= 2), fam);
  return s;
}
function outlined(g, text, x, y, { size, fill = '#fff', weight = 700, fam = DISPLAY, max = W - 140, lw }) {
  const s = fit(g, text, weight, size, fam, max);
  g.lineJoin = 'round'; g.lineWidth = lw ?? s * 0.18; g.strokeStyle = OL; g.strokeText(text, x, y);
  g.fillStyle = fill; g.fillText(text, x, y);
  return s;
}
function wrap(g, text, max) {
  const lines = [];
  let cur = '';
  for (const w of text.split(' ')) {
    const t = cur ? cur + ' ' + w : w;
    if (cur && g.measureText(t).width > max) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
// One line if it fits at down to 80% size; otherwise two balanced lines (no lone last word).
function block(g, text, weight, size, fam, max) {
  for (let s = size; s >= size * 0.8; s -= 2) {
    setFont(g, weight, s, fam);
    if (g.measureText(text).width <= max) return { s, lines: [text] };
  }
  const words = text.split(' ');
  for (let s = size; ; s -= 2) {
    setFont(g, weight, s, fam);
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const l = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
      const w = Math.max(...l.map((x) => g.measureText(x).width));
      if (!best || w < best.w) best = { w, l };
    }
    if (!best) return { s, lines: wrap(g, text, max) };
    if (best.w <= max || s <= 20) return { s, lines: best.l };
  }
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
// A chunky comic panel: dark drop shadow, gradient or flat fill, thick outline.
function panel(g, x, y, w, h, r, fill, shadow = 12, lw = 8) {
  g.fillStyle = OL; rrect(g, x, y + shadow, w, h, r); g.fill();
  g.fillStyle = fill; rrect(g, x, y, w, h, r); g.fill();
  g.lineWidth = lw; g.strokeStyle = OL; g.stroke();
}
const grad = (g, y0, y1, stops) => { const l = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => l.addColorStop(o, c)); return l; };
function crown(g, x, y, s) {
  g.save(); g.translate(x - 15 * s, y - 11 * s); g.scale(s, s);
  const p = new Path2D('M3 19 L2 5 L9 11 L15 2 L21 11 L28 5 L27 19 Z');
  g.fillStyle = '#f2c53d'; g.fill(p); g.lineJoin = 'round'; g.lineWidth = 2.5; g.strokeStyle = OL; g.stroke(p);
  g.restore();
}
const sized = (svg, w, h) => svg.replace('<svg ', `<svg width="${w}" height="${h}" `);

export async function renderCard({ game, score, best, record, char, daily, title, tag: extra }) {
  const G = GAMES[game], b = band(game, score);
  const mood = b === 0 && !record ? 'sad' : 'happy';
  const [skyImg, heroImg] = await Promise.all([
    svgImage(sized(SKYLINE, 1440, 936)).ready,
    svgImage(sized(svgChar(char, mood), 800, 1024)).ready,
    fontsReady(),
  ]);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';

  // the home screen's sky, its brush streaks and the skyline along the bottom
  g.fillStyle = grad(g, 0, H, [[0, '#90d5df'], [0.6, '#a9e0e2'], [1, '#a9e0e2']]); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) {
    const y = i * 52, x = (i * 103 % 190 - 180) * 2.7;
    g.fillStyle = i % 3 ? 'rgba(240,255,255,.14)' : 'rgba(34,159,181,.12)';
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(W * 0.37, y + (i % 4 - 2) * 30, x + W * 1.4, y - (i % 5) * 15);
    g.lineTo(x + W * 1.4, y + (i % 3) * 22); g.lineTo(x, y + 15 + (i % 4) * 10); g.fill();
  }
  if (skyImg) g.drawImage(skyImg, 0, H - 702, W, 702);

  // logo, game name, daily tag
  g.save(); g.translate(W / 2, 190); g.rotate(-0.05);
  setFont(g, 700, 220, DISPLAY); g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = OL;
  g.fillStyle = OL; g.strokeText('ממ״ד', 0, 26); g.fillText('ממ״ד', 0, 26);
  g.fillStyle = '#e0412f'; g.fillText('ממ״ד', 0, 15);
  g.strokeText('ממ״ד', 0, 0); g.fillStyle = '#fff'; g.fillText('ממ״ד', 0, 0);
  g.restore();

  setFont(g, 700, 76, DISPLAY);
  let pw = g.measureText(G.name).width + 110;
  panel(g, (W - pw) / 2, 330, pw, 116, 58, grad(g, 330, 446, [[0, G.top], [1, G.bottom]]), 10);
  outlined(g, G.name, W / 2, 390, { size: 76 });
  let y = 446;
  if (daily || extra) {
    const tag = extra || `אתגר יומי #${daily.n} · ${daily.label}${daily.counted ? '' : ' · לא נספר'}`;
    setFont(g, 800, 46, BODY);
    pw = g.measureText(tag).width + 70;
    panel(g, (W - pw) / 2, 476, pw, 76, 38, grad(g, 476, 552, [[0, '#2d7a80'], [1, '#1f5a5f']]), 7, 6);
    g.fillStyle = '#fff'; g.fillText(tag, W / 2, 516);
    y = 552;
  }

  // the score card sits on a fixed baseline; the character fills the room above it
  const max = 860;
  const line = block(g, title || G.lines[b], 800, 64, BODY, max);
  const quote = quoteOf(char, b), rtl = HEB.test(quote);
  g.direction = rtl ? 'rtl' : 'ltr';
  const q = block(g, rtl ? `״${quote}״` : `“${quote}”`, 600, 44, BODY, max);
  g.direction = 'rtl';
  const lineH = line.s * 1.2, qH = q.s * 1.25;
  const cardH = 330 + line.lines.length * lineH + 26 + q.lines.length * qH + 56;
  const top = H - 240 - cardH;

  // the character, standing on a soft light patch
  const ch = Math.min(640, top - y - 20), cw = ch * 200 / 256, cy = top + 12 - ch;
  const glow = g.createRadialGradient(W / 2, cy + ch * 0.55, 20, W / 2, cy + ch * 0.55, ch * 0.62);
  glow.addColorStop(0, 'rgba(255,255,255,.65)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow; g.fillRect(0, cy, W, ch);
  if (heroImg) g.drawImage(heroImg, (W - cw) / 2, cy, cw, ch);

  panel(g, 70, top, W - 140, cardH, 44, '#fff8e6', 14, 8);

  setFont(g, 800, 44, BODY); g.fillStyle = MUTED; g.fillText('ניקוד', W / 2, top + 54);
  const num = score.toLocaleString('en-US');
  setFont(g, 700, 140, DISPLAY);
  pw = Math.max(380, g.measureText(num).width + 130);
  panel(g, (W - pw) / 2, top + 88, pw, 150, 75, grad(g, top + 88, top + 238, [[0, '#ffae42'], [0.28, '#d27a09'], [1, '#bc6408']]), 9);
  g.direction = 'ltr'; outlined(g, num, W / 2, top + 168, { size: 140 }); g.direction = 'rtl';

  const bestTxt = record ? 'שיא חדש!' : `שיא ${best.toLocaleString('en-US')}`;
  setFont(g, 700, 56, DISPLAY);
  const bw = g.measureText(bestTxt).width;
  crown(g, W / 2 + bw / 2 + 40, top + 290, 2.2);
  outlined(g, bestTxt, W / 2 - 18, top + 292, { size: 56, fill: record ? '#ffd23f' : '#f2c53d', lw: 10 });

  let ty = top + 330 + lineH / 2;
  setFont(g, 800, line.s, BODY); g.fillStyle = OL;
  for (const l of line.lines) { g.fillText(l, W / 2, ty); ty += lineH; }
  ty += 26 - lineH / 2 + qH / 2;
  setFont(g, 600, q.s, BODY); g.fillStyle = MUTED; g.direction = rtl ? 'rtl' : 'ltr';
  for (const l of q.lines) { g.fillText(l, W / 2, ty); ty += qH; }
  g.direction = 'rtl';
  setFont(g, 800, 34, BODY); g.fillStyle = MUTED;
  g.fillText(`— ${char.name}`, W / 2, ty + 2);

  // the play link, always left to right
  outlined(g, 'נסו לעקוף', W / 2, H - 175, { size: 64 });
  setFont(g, 700, 40, BODY);
  pw = Math.min(W - 80, g.measureText(PLAY_URL).width + 80);
  panel(g, (W - pw) / 2, H - 125, pw, 82, 41, OL, 0, 4);
  g.direction = 'ltr'; g.fillStyle = '#fff';
  fit(g, PLAY_URL, 700, 40, BODY, pw - 60); g.fillText(PLAY_URL, W / 2, H - 83);

  return new Promise((res, rej) => c.toBlob((blob) => (blob ? res(blob) : rej(new Error('toBlob failed'))), 'image/png'));
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.hidden = true;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// Call from the tap handler with the PNG already rendered (`blob`, or null if rendering failed): the
// first navigator.share or the download starts synchronously, inside the tap's user activation, which
// iOS Safari needs. Returns a promise of 'shared', 'cancel', 'download' or 'failed'.
export function shareCard(blob, info) {
  const text = shareText(info), name = `mamad-${info.game}.png`;
  const can = (data) => { try { return !!navigator.canShare?.(data); } catch { return false; } };
  const send = (data) => navigator.share(data).then(() => 'shared', (e) => (e && e.name === 'AbortError' ? 'cancel' : 'failed'));
  const withFile = blob && { files: [new File([blob], name, { type: 'image/png' })], text: `${text}\n${PLAY_URL}` };
  const textOnly = { text, url: PLAY_URL };
  if (withFile && navigator.share && can(withFile)) return send(withFile);
  // No file sharing here: share the link if the browser can, else save the picture.
  if (navigator.share && (!navigator.canShare || can(textOnly))) return send(textOnly);
  if (blob) { download(blob, name); navigator.clipboard?.writeText(`${text}\n${PLAY_URL}`).catch(() => {}); return Promise.resolve('download'); }
  return Promise.resolve('failed');
}
