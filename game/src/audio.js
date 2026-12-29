// All sound is synthesised with Web Audio: granite clicks, brush
// hiss, ice rumble and little UI chimes. No audio files, no network.

let ctx = null;
let master = null;
let muted = false;
let rumble = null;
let brush = null;

export function initAudio() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function resumeAudio() {
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function noiseBuffer(seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function burst({ freq, q, gain, dur, type = 'bandpass' }) {
  if (!ctx || muted) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.05);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = ctx.createGain();
  const t = ctx.currentTime;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(master);
  src.start();
  src.stop(t + dur + 0.05);
}

function tone({ freq, end, gain, dur, type = 'sine', delay = 0 }) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  osc.type = type;
  const t = ctx.currentTime + delay;
  osc.frequency.setValueAtTime(freq, t);
  if (end) osc.frequency.exponentialRampToValueAtTime(end, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function stoneClick(strength) {
  // Granite on granite: a bright tick over a woody knock.
  burst({ freq: 3200, q: 6, gain: 0.25 + strength * 0.5, dur: 0.07 });
  tone({
    freq: 190 + strength * 90,
    end: 90,
    gain: 0.12 + strength * 0.3,
    dur: 0.14,
    type: 'triangle',
  });
}

export function deliverWhoosh() {
  burst({ freq: 700, q: 1.2, gain: 0.16, dur: 0.5 });
}

export function uiClick() {
  tone({ freq: 880, end: 660, gain: 0.06, dur: 0.07, type: 'triangle' });
}

export function scoreChime(points) {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  for (let i = 0; i < Math.min(points + 1, notes.length); i++) {
    tone({ freq: notes[i], gain: 0.11, dur: 0.5, delay: i * 0.11 });
  }
}

export function faultBuzz() {
  tone({ freq: 160, end: 110, gain: 0.14, dur: 0.35, type: 'sawtooth' });
}

function loopNoise(freq, q, type = 'lowpass') {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(2);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = 0;
  src.connect(filter).connect(g).connect(master);
  src.start();
  return { src, filter, gain: g };
}

// Ice rumble follows the delivered stone's speed; brush hiss layers on
// top while sweeping. Both are driven once per frame from main.
export function setSlide(speed01, sweeping) {
  if (!ctx || muted) return;
  if (!rumble) rumble = loopNoise(240, 0.8);
  if (!brush) brush = loopNoise(2600, 0.7, 'bandpass');
  const t = ctx.currentTime;
  rumble.gain.gain.setTargetAtTime(speed01 * 0.14, t, 0.08);
  rumble.filter.frequency.setTargetAtTime(160 + speed01 * 320, t, 0.08);
  brush.gain.gain.setTargetAtTime(sweeping && speed01 > 0.02 ? 0.12 : 0, t, 0.05);
}

export function stopSlide() {
  if (!ctx) return;
  const t = ctx.currentTime;
  if (rumble) rumble.gain.gain.setTargetAtTime(0, t, 0.06);
  if (brush) brush.gain.gain.setTargetAtTime(0, t, 0.04);
}
