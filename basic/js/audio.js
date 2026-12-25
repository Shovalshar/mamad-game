// Music and effects are recorded files (sfx/, generated with Codex); the characters' lines are in voice/.
// Graph: sfx ───┐
//        voice ─┤
//               ├─ master ─ compressor ─ out
// music ─ duck ─┘      (duck dips the music under sirens, big booms and voices)
let ac = null, master, comp, sfx, voice, music, duck;
let musicOn = true, sfxOn = true, voiceOn = true, hidden = false;
const MUSIC_VOL = 0.45;
const FX = ['ui', 'pick', 'place', 'invalid', 'clear1', 'clear2', 'clear3', 'coin', 'ability', 'gameover', 'wave-clear',
  'siren', 'launch', 'boom-small', 'boom-big'];
const TRACKS = { home: 'sfx/music-home.mp3', intercept: 'sfx/music-intercept.mp3' };
const rnd = (a, b) => a + Math.random() * (b - a);

function ensure() {
  if (ac) { if (ac.state !== 'running' && !hidden) ac.resume().catch(() => {}); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ac = new AC();
  // iOS Safari only unlocks output once a sound starts inside the gesture: play one silent sample.
  const blip = ac.createBufferSource(); blip.buffer = ac.createBuffer(1, 1, 22050); blip.connect(ac.destination); blip.start(0);
  comp = ac.createDynamicsCompressor();
  comp.threshold.value = -10; comp.knee.value = 8; comp.ratio.value = 4;
  comp.attack.value = 0.003; comp.release.value = 0.2;
  comp.connect(ac.destination);
  master = ac.createGain(); master.gain.value = 0.9; master.connect(comp);
  sfx = ac.createGain(); sfx.gain.value = sfxOn ? 1 : 0; sfx.connect(master);
  voice = ac.createGain(); voice.gain.value = voiceOn ? 1.1 : 0; voice.connect(master);
  duck = ac.createGain(); duck.gain.value = 1; duck.connect(master);
  music = ac.createGain(); music.gain.value = musicOn ? MUSIC_VOL : 0; music.connect(duck);
  FX.forEach((n) => load(`sfx/${n}.mp3`));
  return true;
}

// ───────────────────────── Files ─────────────────────────
// Each file is fetched and decoded once; a sound asked for before it is ready is skipped, not queued late.
const bufs = new Map(), ready = new Map();
function load(url) {
  if (!bufs.has(url)) {
    bufs.set(url, fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((raw) => raw && new Promise((res, rej) => ac.decodeAudioData(raw, res, rej)))
      .then((b) => { if (b) ready.set(url, b); return b; })
      .catch(() => { bufs.delete(url); return null; }));
  }
  return bufs.get(url);
}
// Plays an effect now. rate shifts pitch and speed together; returns the source so a caller can cut it short.
function play(name, { vol = 1, rate = 1, out = sfx } = {}) {
  if (!ac || !sfxOn || hidden) return null;
  const b = ready.get(`sfx/${name}.mp3`);
  if (!b) { load(`sfx/${name}.mp3`); return null; }
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g); g.connect(out); s.start();
  s.g = g;
  return s;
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
// One looping track per mood (home and puzzle share one; intercept has its own), crossfaded on change.
let track = 'home', song = null; // song: { name, src, g }
async function playTrack() {
  if (!ac || !musicOn || hidden) return;
  if (song && song.name === track) return;
  const name = track, b = await load(TRACKS[name]);
  if (!b || name !== track || !musicOn || hidden || (song && song.name === name)) return;
  fadeOut(song);
  const src = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime;
  src.buffer = b; src.loop = true;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + 0.6);
  src.connect(g); g.connect(music); src.start(t);
  song = { name, src, g };
}
function fadeOut(s) {
  if (!s) return;
  const t = ac.currentTime;
  s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0.0001, t, 0.15);
  s.src.stop(t + 0.8);
  if (song === s) song = null;
}

export const audio = {
  // Called from every user gesture until the context runs; cheap once it does.
  unlock() { if (ac && ac.state === 'running') return; ensure(); if (musicOn) this.startMusic(); },
  get running() { return !!ac && ac.state === 'running'; },
  // Tab hidden: suspend the context (music pauses where it is); back: resume (iOS may need the next tap).
  setHidden(h) {
    hidden = h;
    if (!ac) return;
    if (h) { voiceTok++; stopVoice(); ac.suspend().catch(() => {}); }
    else { ac.resume().catch(() => {}); if (musicOn) this.startMusic(); }
  },
  // 'home' or 'intercept'.
  setTrack(name) {
    if (!TRACKS[name] || name === track) return;
    track = name;
    if (ac && musicOn) playTrack();
  },
  startMusic() { if (ensure()) playTrack(); },
  stopMusic() { if (ac) fadeOut(song); },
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

  ui() { play('ui', { vol: 0.7 }); },
  pick() { play('pick', { rate: rnd(0.97, 1.03) }); },
  // Bigger pieces land a little lower.
  place(n = 4) { play('place', { rate: 1.08 - Math.min(n, 9) * 0.02 }); },
  invalid() { play('invalid'); },
  // Climbs a semitone per streak step.
  clear(lines = 1, streak = 1) {
    const k = Math.max(0, Math.min(streak - 1, 7));
    play(lines >= 3 ? 'clear3' : lines === 2 ? 'clear2' : 'clear1', { rate: Math.pow(2, k / 12) });
  },
  coin() { play('coin', { vol: 0.8 }); },
  ability() { play('ability'); },
  gameOver() { duckMusic(0.2, 2.2); play('gameover'); },
  siren(dur = 2.4) {
    duckMusic(0.35, dur);
    const s = play('siren');
    if (s && dur < s.buffer.duration) {
      const t = ac.currentTime + dur;
      s.g.gain.setTargetAtTime(0.0001, t - 0.2, 0.08); s.stop(t + 0.3);
    }
  },
  launch() { play('launch', { vol: 0.8, rate: rnd(0.95, 1.06) }); },
  boom(big = false) {
    if (big) duckMusic(0.45, 0.6);
    play(big ? 'boom-big' : 'boom-small', { rate: rnd(0.9, 1.1), vol: big ? 1 : 0.8 });
  },
  waveClear() { duckMusic(0.4, 1); play('wave-clear'); },
};
