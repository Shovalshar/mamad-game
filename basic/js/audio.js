// Music and effects are synthesized with WebAudio; the only audio files are the characters' voiced lines.
// Graph: sfx ───┐
//        voice ─┤
//               ├─ master ─ compressor ─ out
// music ─ duck ─┘      (duck dips the music under sirens, big booms and voices)
let ac = null, master, comp, sfx, voice, music, duck, noiseBuf, crackleBuf;
let musicOn = true, sfxOn = true, voiceOn = true, musicTimer = null, tempo = 112, step = 0, nextT = 0;
let hidden = false;
const MUSIC_VOL = 0.2;
// Shared music instruments, built once: each hit only adds a source and a gain.
let takBus, doumBus, clapBus, padBus, bassBus, echo, echoSend, lead = null;

const semis = (base, n) => base * Math.pow(2, n / 12);
const rnd = (a, b) => a + Math.random() * (b - a);

function filter(type, f, q = 0.7, out = null) {
  const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  if (out) fl.connect(out);
  return fl;
}

function ensure() {
  if (ac) { if (ac.state !== 'running' && !hidden) ac.resume().catch(() => {}); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ac = new AC();
  // iOS Safari only unlocks output once a sound starts inside the gesture: play one silent sample.
  const blip = ac.createBufferSource(); blip.buffer = ac.createBuffer(1, 1, 22050); blip.connect(ac.destination); blip.start(0);
  comp = ac.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 5;
  comp.attack.value = 0.003; comp.release.value = 0.2;
  comp.connect(ac.destination);
  master = ac.createGain(); master.gain.value = 0.9; master.connect(comp);
  sfx = ac.createGain(); sfx.gain.value = sfxOn ? 1 : 0; sfx.connect(master);
  voice = ac.createGain(); voice.gain.value = voiceOn ? 1.1 : 0; voice.connect(master);
  duck = ac.createGain(); duck.gain.value = 1; duck.connect(master);
  music = ac.createGain(); music.gain.value = musicOn ? MUSIC_VOL : 0; music.connect(duck);

  const sr = ac.sampleRate;
  noiseBuf = ac.createBuffer(1, sr * 2, sr);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Explosion crackle: sparse little bursts that thin out over 1.4 s.
  crackleBuf = ac.createBuffer(1, Math.floor(sr * 1.4), sr);
  const c = crackleBuf.getChannelData(0);
  for (let i = 0; i < c.length; i++) {
    const env = Math.pow(1 - i / c.length, 1.6);
    if (Math.random() < 0.0016 * (0.3 + env)) {
      const len = 20 + Math.floor(Math.random() * 90), a = rnd(0.4, 1) * env;
      for (let k = 0; k < len && i + k < c.length; k++) c[i + k] += (Math.random() * 2 - 1) * a * (1 - k / len);
    }
  }

  takBus = filter('highpass', 1700, 0.7); const takPeak = filter('peaking', 4200, 1.5, music); takPeak.gain.value = 5; takBus.connect(takPeak);
  doumBus = filter('lowpass', 520, 0.9, music);
  clapBus = filter('bandpass', 1350, 0.9, music);
  padBus = filter('lowpass', 1500, 0.6, music);
  bassBus = filter('lowpass', 420, 2.5, music);
  // Dotted-eighth echo on the lead, inside the music bus so muting music mutes it too.
  echo = ac.createDelay(1.2); echo.delayTime.value = Math.min(60 / tempo / 4 * 3, 1.1);
  const fb = ac.createGain(); fb.gain.value = 0.3;
  const echoLp = filter('lowpass', 2400, 0.7);
  echo.connect(echoLp); echoLp.connect(fb); fb.connect(echo); echoLp.connect(music);
  echoSend = ac.createGain(); echoSend.gain.value = 0.22; echoSend.connect(echo);
  return true;
}

// One oscillator with an exponential envelope, optional pitch glide and a lowpass (swept or fixed).
function tone(f, dur, o = {}) {
  if (!ac) return null;
  const { type = 'triangle', vol = 0.15, at = 0, to = null, attack = 0.005, out = sfx, lp = 0, lpTo = 0, q = 0.7, t0 = null, detune = 0 } = o;
  const t = t0 ?? ac.currentTime + at;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(f, t); if (detune) osc.detune.value = detune;
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.5));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = osc;
  if (lp) {
    const fl = filter('lowpass', lp, q); fl.frequency.setValueAtTime(lp, t);
    if (lpTo) fl.frequency.exponentialRampToValueAtTime(lpTo, t + dur);
    osc.connect(fl); node = fl;
  }
  node.connect(g); g.connect(out);
  osc.start(t); osc.stop(t + dur + 0.03);
  return osc;
}

// Filtered noise burst from the shared buffer. With out = a shared bus, pass type = null for no filter.
function nz(dur, o = {}) {
  if (!ac) return;
  const { vol = 0.2, f = 1200, to = null, type = 'lowpass', q = 0.7, at = 0, attack = 0.002, out = sfx, t0 = null, buf = noiseBuf, rate = 1 } = o;
  const t = t0 ?? ac.currentTime + at;
  const s = ac.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur * 0.5));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (type) {
    const fl = filter(type, f, q); fl.frequency.setValueAtTime(f, t);
    if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
    s.connect(fl); fl.connect(g);
  } else s.connect(g);
  g.connect(out);
  if (buf === noiseBuf) { s.loop = true; s.start(t, Math.random() * 1.5); } else s.start(t);
  s.stop(t + dur + 0.03);
}

function duckMusic(level, hold) {
  if (!ac || !sfxOn) return; // muted effects must not dip the music
  const t = ac.currentTime;
  duck.gain.cancelScheduledValues(t);
  duck.gain.setTargetAtTime(level, t, 0.03);
  duck.gain.setTargetAtTime(1, t + hold, 0.35);
}

// ───────────────────────── Voices ─────────────────────────
// A line's file is fetched once (preloadVoices fetches a character's lines ahead), decoded on first use, and
// trimmed to the speech: the voice files carry silence at both ends. One voice at a time.
const voiceRaw = new Map(), voiceDec = new Map();
let voiceSrc = null, voiceTok = 0;
function fetchVoice(url) {
  if (!voiceRaw.has(url)) voiceRaw.set(url, fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
  return voiceRaw.get(url);
}
function decodeVoice(url) {
  if (!voiceDec.has(url)) {
    voiceDec.set(url, fetchVoice(url)
      .then((raw) => raw && new Promise((res, rej) => ac.decodeAudioData(raw.slice(0), res, rej)))
      .then((buf) => {
        if (!buf) return null;
        const d = buf.getChannelData(0), sr = buf.sampleRate;
        let a = 0, z = d.length - 1;
        while (a < z && Math.abs(d[a]) < 0.015) a++;
        while (z > a && Math.abs(d[z]) < 0.015) z--;
        return { buf, off: Math.max(0, a / sr - 0.03), len: (z - a) / sr + 0.1 };
      })
      .catch(() => { voiceDec.delete(url); return null; }));
  }
  return voiceDec.get(url);
}
function stopVoice() {
  if (!voiceSrc) return;
  try { voiceSrc.stop(); } catch {}
  voiceSrc = null;
}

// ───────────────────────── Music ─────────────────────────
// Hijaz on D (D Eb F# G A Bb C), maqsum groove, darbuka + bass + chord stabs + a nasal mizmar lead.
const D2 = 73.42, D4 = 293.66;
const CH = { D: [0, [0, 4, 7]], Eb: [1, [1, 5, 8]], Gm: [5, [5, 8, 12]], Cm: [-2, [-2, 1, 5]] };
const R = null, H = 'h'; // rest, hold
// Lead in eighths, semitones above D4.
const MEL = {
  A: [[7, 7, 8, 7, 4, H, 1, 0], [4, H, 5, 4, 1, 0, R, R], [8, H, 7, 5, 4, 5, 1, H], [0, H, H, R, 7, 8, 10, 12],
      [12, H, 10, 8, 10, H, 8, 7], [10, H, 8, 7, 8, H, 7, 5], [8, 7, 5, 4, 5, 4, 1, H], [0, H, H, H, R, R, R, R]],
  B: [[17, H, 17, 16, 13, 12, H, R], [17, 16, 13, 12, 10, H, 12, H], [12, 13, 16, 13, 12, 10, 8, 7], [12, H, H, R, R, R, 7, 8],
      [10, 10, 10, 8, 10, 12, 13, H], [13, 12, 10, 8, 7, 8, 7, 5], [4, 5, 7, 8, 7, 5, 4, 1], [0, H, H, H, R, R, R, R]],
};
// One cycle is 36 bars (about 77 s at 112 BPM); odd cycles switch lead timbre and add a qanun double.
const SONG = [
  { mel: 'A', chords: ['D', 'D', 'Eb', 'D', 'Gm', 'Cm', 'Eb', 'D'] },
  { mel: 'B', chords: ['Gm', 'Gm', 'D', 'D', 'Cm', 'Eb', 'D', 'D'], clap: true },
  { mel: 'A', chords: ['D', 'D', 'Eb', 'D', 'Gm', 'Cm', 'Eb', 'D'], orn: true },
  { mel: 'B', chords: ['Gm', 'Gm', 'D', 'D', 'Cm', 'Eb', 'D', 'D'], clap: true, orn: true },
  { mel: null, chords: ['D', 'Eb', 'D', 'Eb'], brk: true },
];
const CYCLE = SONG.reduce((n, s) => n + s.chords.length, 0);
function where(bar) {
  let b = bar % CYCLE;
  for (const s of SONG) { if (b < s.chords.length) return [s, b]; b -= s.chords.length; }
  return [SONG[0], 0];
}
const leadAt = (sec, bar, e) => {
  if (!sec || !sec.mel) return R;
  return MEL[sec.mel][bar][e];
};

function doum(t, v = 1) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.14);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6 * v, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
  o.connect(g); g.connect(music); o.start(t); o.stop(t + 0.35);
  nz(0.06, { vol: 0.35 * v, type: null, out: doumBus, t0: t });
}
function tak(t, v = 1) {
  nz(0.05, { vol: 0.32 * v, type: null, out: takBus, t0: t });
  tone(rnd(1050, 1150), 0.035, { type: 'sine', vol: 0.06 * v, to: 760, t0: t, out: music });
}
const ka = (t, v = 1) => nz(0.03, { vol: 0.16 * v, type: null, out: takBus, t0: t });
function clap(t) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  for (const k of [0, 0.011, 0.022]) { g.gain.setValueAtTime(0.32, t + k); g.gain.exponentialRampToValueAtTime(0.05, t + k + 0.009); }
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  s.connect(g); g.connect(clapBus); s.start(t, Math.random()); s.stop(t + 0.16);
}
function bass(t, semi, dur, v = 1) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(semis(D2, semi), t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.42 * v, t + 0.006);
  g.gain.setTargetAtTime(0.0001, t + 0.03, dur / 2.5);
  o.connect(g); g.connect(bassBus); o.start(t); o.stop(t + dur * 1.6);
}
function stab(t, chord, dur, vol) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.012, dur / 4));
  g.gain.setTargetAtTime(0.0001, t + dur * 0.3, dur / 3);
  g.connect(padBus);
  chord.forEach((s, i) => {
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = semis(D4, s); o.detune.value = (i - 1) * 7;
    o.connect(g); o.start(t); o.stop(t + dur * 1.5);
  });
}

function makeLead(t) {
  const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = D4;
  const lfo = ac.createOscillator(); lfo.frequency.value = 5.6;
  const depth = ac.createGain(); depth.gain.value = 0;
  lfo.connect(depth); depth.connect(o.detune);
  const nasal = filter('peaking', 1300, 1.3); nasal.gain.value = 7;
  const lp = filter('lowpass', 2600, 0.8);
  const g = ac.createGain(); g.gain.value = 0;
  o.connect(nasal); nasal.connect(lp); lp.connect(g); g.connect(music); g.connect(echoSend);
  o.start(t); lfo.start(t);
  return { o, lfo, depth, lp, g, f: D4, on: false };
}
function leadNote(t, semi, spb, orn, glide = 0) {
  const L = lead, f = semis(D4, semi);
  if (L.on) L.g.gain.setTargetAtTime(0.035, t - 0.025, 0.008); // tiny gap so repeated notes articulate
  const from = glide ? f / 2 : L.on ? L.f : f * 0.95; // legato slide, or a small scoop up into the note
  L.o.frequency.setValueAtTime(from, t);
  L.o.frequency.exponentialRampToValueAtTime(f, t + (glide || 0.045));
  L.g.gain.setTargetAtTime(0.17, t, 0.006);
  L.g.gain.setTargetAtTime(0.11, t + 0.05, 0.14);
  L.depth.gain.setTargetAtTime(0, t, 0.01);
  L.depth.gain.setTargetAtTime(24, t + 0.16, 0.12); // delayed vibrato on held notes
  if (orn) { // trill flick to the next scale step on held notes
    const up = f * Math.pow(2, (semi % 12 === 1 || semi % 12 === 4 ? 1 : 2) / 12);
    L.o.frequency.setValueAtTime(up, t + spb); L.o.frequency.setValueAtTime(f, t + spb * 1.5);
  }
  L.f = f; L.on = true;
}
function leadOff(t) { if (lead.on) { lead.g.gain.setTargetAtTime(0, t, 0.03); lead.on = false; } }

function schedule() {
  const spb = 60 / tempo / 4; // seconds per 16th
  if (nextT < ac.currentTime - 0.05) nextT = ac.currentTime + 0.02; // timer was throttled: skip, don't burst
  while (nextT < ac.currentTime + 0.15) {
    const t = nextT, s16 = step % 16, gbar = Math.floor(step / 16), pass = Math.floor(gbar / CYCLE);
    const [sec, bar] = where(gbar), last = bar === sec.chords.length - 1;
    const [root, chord] = CH[sec.chords[bar]];
    const alt = pass % 2 === 1;

    if (s16 === 0 && bar === 0 && lead) { // section start: pick the lead's colour
      lead.o.type = alt ? 'square' : 'sawtooth';
      lead.lp.frequency.setTargetAtTime(alt ? 1900 : 2600, t, 0.05);
    }
    // Darbuka. Maqsum: DUM tek . tek DUM . tek . (in eighths), ghosts and fills on top.
    if (sec.brk) {
      if (s16 === 0 || s16 === 6 || s16 === 10) doum(t, s16 ? 0.8 : 1);
      if (s16 === 4 || s16 === 12) tak(t);
      if (last && s16 >= 8) tak(t, 0.5 + (s16 - 8) * 0.07);
      else if (s16 % 2 && Math.random() < 0.5) ka(t, rnd(0.5, 1));
    } else {
      if (s16 === 0 || s16 === 8) doum(t);
      if (s16 === 2 || s16 === 6 || s16 === 12) tak(t);
      if (last && s16 >= 12) tak(t, 0.6 + (s16 - 12) * 0.12);
      else if ((s16 === 4 || s16 === 10 || s16 === 14 || s16 % 2) && Math.random() < (sec.clap ? 0.55 : 0.3)) ka(t, rnd(0.4, 0.9));
      if (sec.clap && (s16 === 4 || s16 === 12)) clap(t);
    }
    // Bass: bouncy root / octave / fifth locked to the dum.
    if (sec.brk) {
      const riff = { 0: 0, 3: 0, 6: 1, 8: 4, 10: 1, 12: 0, 14: -2 };
      if (s16 in riff) bass(t, root + riff[s16], spb * 2);
    } else if ([0, 6, 8, 11, 14].includes(s16)) {
      bass(t, root + (s16 === 11 ? 12 : s16 === 14 ? 7 : 0), spb * (s16 === 0 ? 3 : 2), s16 === 0 || s16 === 8 ? 1 : 0.8);
    }
    // Chord stabs on the off-beats; a soft swell under B.
    if (s16 === 6 || s16 === 14) stab(t, chord, spb * 1.5, sec.brk ? 0.05 : 0.07);
    if (sec.mel === 'B' && s16 === 0) stab(t, chord.map((n) => n - 12), spb * 14, 0.035);
    // Lead on eighths.
    if (lead && s16 % 2 === 0) {
      const e = s16 / 2, n = leadAt(sec, bar, e);
      if (sec.brk) {
        if (last && s16 === 12) leadNote(t, 12, spb, false, spb * 3); // slide up into the next A
        else if (bar === 0 && s16 === 0) leadOff(t);
      } else if (n === R) leadOff(t);
      else if (n !== H) {
        const held = leadAt(sec, bar, e + 1) === H;
        leadNote(t, n, spb, sec.orn && held && Math.random() < 0.6);
        if (alt) tone(semis(D4, n + 12), 0.3, { type: 'triangle', vol: 0.05, t0: t, out: music, attack: 0.003 });
      }
    }
    nextT += spb; step++;
  }
}

export const audio = {
  // Called from every user gesture until the context runs; cheap once it does.
  unlock() { if (ac && ac.state === 'running') return; ensure(); if (musicOn) this.startMusic(); },
  get running() { return !!ac && ac.state === 'running'; },
  // Tab hidden: stop the music clock and the context; back: resume (iOS may need the next tap).
  setHidden(h) {
    hidden = h;
    if (!ac) return;
    // Pause only the scheduler clock: the arrangement (lead, step, nextT) resumes where it froze.
    if (h) { voiceTok++; stopVoice(); clearInterval(musicTimer); musicTimer = null; ac.suspend().catch(() => {}); }
    else { ac.resume().catch(() => {}); if (musicOn) this.startMusic(); }
  },
  setTempo(t) {
    if (t === tempo) return;
    tempo = t;
    if (echo) echo.delayTime.setTargetAtTime(Math.min(60 / t / 4 * 3, 1.1), ac.currentTime, 0.1);
  },
  startMusic() {
    if (!ensure() || musicTimer) return;
    if (!lead) { nextT = ac.currentTime + 0.05; step = 0; lead = makeLead(ac.currentTime); }
    musicTimer = setInterval(schedule, 30);
  },
  stopMusic() {
    clearInterval(musicTimer); musicTimer = null;
    if (lead) {
      const t = ac.currentTime;
      lead.g.gain.cancelScheduledValues(t); lead.g.gain.setTargetAtTime(0, t, 0.02);
      lead.o.stop(t + 0.2); lead.lfo.stop(t + 0.2); lead = null;
    }
  },
  get musicOn() { return musicOn; },
  get sfxOn() { return sfxOn; },
  toggleMusic() {
    musicOn = !musicOn;
    if (ensure()) { music.gain.setTargetAtTime(musicOn ? MUSIC_VOL : 0, ac.currentTime, 0.05); if (musicOn) this.startMusic(); else this.stopMusic(); }
    return musicOn;
  },
  toggleSfx() {
    sfxOn = !sfxOn;
    if (ensure()) {
      const t = ac.currentTime;
      sfx.gain.setTargetAtTime(sfxOn ? 1 : 0, t, 0.02);
      if (!sfxOn) { duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(1, t, 0.05); }
    }
    return sfxOn;
  },
  get voiceOn() { return voiceOn; },
  toggleVoice() {
    voiceOn = !voiceOn;
    if (!voiceOn) { voiceTok++; stopVoice(); }
    if (ensure()) voice.gain.setTargetAtTime(voiceOn ? 1.1 : 0, ac.currentTime, 0.02);
    return voiceOn;
  },
  setFlags(m, s, v = true) { musicOn = m; sfxOn = s; voiceOn = v; },
  preloadVoices(urls) { urls.forEach(fetchVoice); },
  // Plays a voiced line, cutting off the one before. Resolves with how long the speech runs, in ms (0 if nothing plays).
  async speak(url) {
    if (!voiceOn || hidden || !ac) return 0;
    const tok = ++voiceTok;
    // A context resumed by this very tap may take a moment (iOS); one still locked after that skips the line.
    if (ac.state !== 'running') await Promise.race([ac.resume().catch(() => {}), new Promise((r) => setTimeout(r, 300))]);
    if (ac.state !== 'running') return 0;
    stopVoice();
    const v = await decodeVoice(url);
    if (!v || tok !== voiceTok || !voiceOn || hidden) return 0;
    const src = ac.createBufferSource(), t = ac.currentTime;
    src.buffer = v.buf; src.connect(voice);
    src.onended = () => { if (voiceSrc === src) voiceSrc = null; };
    src.start(t, v.off, v.len);
    voiceSrc = src;
    duck.gain.cancelScheduledValues(t);
    duck.gain.setTargetAtTime(0.4, t, 0.05);
    duck.gain.setTargetAtTime(1, t + v.len, 0.3);
    return v.len * 1000;
  },
  stopVoice() { voiceTok++; stopVoice(); },

  // Soft tick.
  ui() { tone(1500, 0.04, { type: 'sine', vol: 0.2, to: 1000 }); nz(0.02, { vol: 0.14, f: 5000, type: 'highpass' }); },
  // Bloop up as a piece leaves the tray.
  pick() { tone(380, 0.09, { type: 'triangle', vol: 0.3, to: 820 }); tone(1250, 0.05, { type: 'sine', vol: 0.1, at: 0.025 }); },
  // Thud + wooden knock + click; bigger pieces knock a little higher.
  place(n = 4) {
    const k = 250 + n * 14;
    tone(150, 0.17, { type: 'sine', vol: 0.6, to: 52, attack: 0.002 });
    tone(k, 0.07, { type: 'triangle', vol: 0.3, to: k * 0.8, attack: 0.002 });
    nz(0.018, { vol: 0.4, f: 4500, type: 'highpass' });
    nz(0.1, { vol: 0.18, f: 800, to: 200, type: 'lowpass', at: 0.004 });
  },
  // "Nuh-uh": two muffled buzzes, falling.
  invalid() {
    tone(233, 0.09, { type: 'square', vol: 0.11, lp: 1000 });
    tone(185, 0.16, { type: 'square', vol: 0.11, lp: 900, at: 0.1, to: 165 });
  },
  // Arpeggio that climbs a semitone per streak step, a sub whump, a shimmer, and a darbuka roll on streaks.
  clear(lines = 1, streak = 1) {
    const k = Math.max(0, Math.min(streak - 1, 12)), base = semis(523.25, k);
    const notes = [0, 4, 7, 12].concat(lines >= 2 ? [16, 19] : [], lines >= 3 ? [24] : []);
    notes.forEach((n, i) => {
      const f = semis(base, n), at = i * 0.05;
      tone(f, 0.24, { type: 'triangle', vol: 0.14, at });
      tone(f * 2, 0.1, { type: 'square', vol: 0.025, at, lp: 6000 });
    });
    tone(semis(base, -24), 0.26, { type: 'sine', vol: 0.3, to: semis(base, -36), attack: 0.003 });
    nz(0.3 + 0.15 * lines, { vol: 0.05 + 0.025 * lines, f: 3000, to: 11000, type: 'highpass', attack: 0.05 });
    for (let i = 0; i < Math.min(streak, 6) && streak >= 2; i++) nz(0.04, { vol: 0.09 + i * 0.015, f: 3500, type: 'highpass', at: i * 0.045 });
    if (lines >= 3) {
      tone(semis(base, -12), 0.45, { type: 'sawtooth', vol: 0.06, to: semis(base, 12), lp: 900, lpTo: 5000 });
      [0, 4, 7].forEach((n) => tone(semis(base, n + 12), 0.6, { type: 'triangle', vol: 0.07, at: 0.38, attack: 0.02 }));
    }
  },
  // Two-note chime with a bell partial and a few sparkles.
  coin() {
    tone(988, 0.07, { type: 'square', vol: 0.1, lp: 4000 });
    tone(1319, 0.24, { type: 'square', vol: 0.1, at: 0.065, lp: 4000 });
    tone(2637, 0.3, { type: 'sine', vol: 0.08, at: 0.065 });
    for (let i = 0; i < 3; i++) tone(rnd(3000, 5200), 0.06, { type: 'sine', vol: 0.03, at: 0.11 + i * 0.045 });
  },
  // Resonant riser, rising arpeggio, then a soft impact with shimmer.
  ability() {
    tone(180, 0.55, { type: 'sawtooth', vol: 0.08, to: 1200, lp: 400, lpTo: 4000, q: 6 });
    nz(0.6, { f: 400, to: 5000, type: 'bandpass', q: 2, vol: 0.2, attack: 0.35 });
    [0, 4, 7, 11, 14, 19].forEach((n, i) => {
      tone(semis(440, n), 0.28, { type: 'triangle', vol: 0.1, at: 0.32 + i * 0.045 });
      tone(semis(880, n), 0.12, { type: 'sine', vol: 0.04, at: 0.32 + i * 0.045 });
    });
    tone(100, 0.35, { type: 'sine', vol: 0.32, to: 45, at: 0.6, attack: 0.003 });
    nz(0.7, { vol: 0.08, f: 4000, to: 12000, type: 'highpass', at: 0.6, attack: 0.03 });
  },
  // Sad-trombone "wah wah wah waaah" down the Hijaz scale, last note drooping with vibrato.
  gameOver() {
    duckMusic(0.25, 2.2);
    [392, 369.99, 311.13].forEach((f, i) => tone(f, 0.3, { type: 'sawtooth', vol: 0.11, at: i * 0.32, lp: 1800, lpTo: 450, q: 3, attack: 0.03 }));
    if (!ac) return;
    const t = ac.currentTime + 0.96;
    const o = tone(293.66, 1.1, { type: 'sawtooth', vol: 0.12, t0: t, to: 270, lp: 1600, lpTo: 350, q: 3, attack: 0.03 });
    const lfo = ac.createOscillator(), dg = ac.createGain();
    lfo.frequency.value = 5; dg.gain.setValueAtTime(0, t); dg.gain.linearRampToValueAtTime(40, t + 0.5);
    lfo.connect(dg); dg.connect(o.detune); lfo.start(t); lfo.stop(t + 1.15);
    tone(73.42, 0.5, { type: 'sine', vol: 0.3, t0: t + 0.9, to: 40 });
  },
  // Air-raid wail: a motor-like rise and fall, two detuned voices and a slow vibrato.
  siren(dur = 2.4) {
    if (!ac) return;
    duckMusic(0.35, dur);
    const t = ac.currentTime, end = t + dur, lo = 300, hi = 780;
    const g = ac.createGain(), lp = filter('lowpass', 2400, 0.9), lfo = ac.createOscillator(), dg = ac.createGain();
    lfo.frequency.value = 6.2; dg.gain.value = 22; lfo.connect(dg);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.3);
    g.gain.setTargetAtTime(0.0001, end - 0.45, 0.13);
    lp.connect(g); g.connect(sfx);
    [['sawtooth', 5, 1], ['triangle', -8, 1.003]].forEach(([type, det, mul]) => {
      const o = ac.createOscillator(); o.type = type; o.detune.value = det;
      o.frequency.setValueAtTime(160 * mul, t);
      for (let s = t, first = true; s < end; s += 1.5, first = false) {
        o.frequency.setTargetAtTime(hi * mul, s, first ? 0.3 : 0.25);
        o.frequency.setTargetAtTime(lo * mul, s + 0.85, 0.3);
      }
      dg.connect(o.detune); o.connect(lp); o.start(t); o.stop(end + 0.1);
    });
    lfo.start(t); lfo.stop(end + 0.1);
  },
  // Whoosh up and away, with a small kick at the start.
  launch() {
    tone(115, 0.12, { type: 'sine', vol: 0.4, to: 55, attack: 0.002 });
    nz(0.5, { type: 'bandpass', f: 350, to: 3500, q: 1.4, vol: 0.55, attack: 0.06 });
    nz(0.35, { type: 'highpass', f: 3000, to: 7000, vol: 0.06, attack: 0.03 });
    tone(220, 0.35, { type: 'sawtooth', vol: 0.025, to: 880, lp: 1500 });
  },
  // Low thump + body + crackle tail; big adds a rumble and dips the music.
  boom(big = false) {
    if (!ac) return;
    if (big) duckMusic(0.45, 0.6);
    tone(big ? 95 : 130, big ? 0.9 : 0.4, { type: 'sine', vol: big ? 0.75 : 0.45, to: big ? 28 : 40, attack: 0.003 });
    nz(0.03, { vol: 0.3, f: 2000, type: 'highpass' });
    nz(big ? 1.2 : 0.5, { type: 'lowpass', f: big ? 2600 : 3200, to: 90, vol: big ? 0.6 : 0.4, q: 0.9 });
    nz(big ? 1.4 : 0.6, { buf: crackleBuf, type: 'highpass', f: 1800, vol: big ? 0.45 : 0.28, attack: 0.04, at: 0.03, rate: rnd(0.85, 1.15) });
    if (big) nz(0.8, { type: 'lowpass', f: 300, to: 60, vol: 0.35, at: 0.08, attack: 0.05 });
  },
  // Cheeky fanfare: Hijaz run up to a held D major with a tak-tak-doum.
  waveClear() {
    [0, 4, 7, 8, 7, 12].forEach((n, i) => {
      tone(semis(587.33, n), i === 5 ? 0.5 : 0.13, { type: 'square', vol: 0.06, at: i * 0.085, lp: 3500 });
      tone(semis(587.33, n), i === 5 ? 0.5 : 0.13, { type: 'triangle', vol: 0.08, at: i * 0.085 });
    });
    [0, 4, 7].forEach((n) => tone(semis(293.66, n), 0.6, { type: 'triangle', vol: 0.07, at: 0.43, attack: 0.02 }));
    nz(0.04, { vol: 0.14, f: 3500, type: 'highpass', at: 0.26 });
    nz(0.04, { vol: 0.14, f: 3500, type: 'highpass', at: 0.34 });
    tone(130, 0.3, { type: 'sine', vol: 0.4, to: 50, at: 0.43, attack: 0.003 });
    nz(0.5, { vol: 0.05, f: 4000, to: 11000, type: 'highpass', at: 0.43, attack: 0.03 });
  },
};
