// Komodo Clash — synthesized WebAudio sound effects. No audio files, no network.
// Every sound is a tiny oscillator / noise burst created on demand after the
// first user gesture (browser autoplay rules), with a mute toggle on M.

let ctx = null;
let master = null;
export let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type = "sine", vol = 0.25, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.2, filterFreq = 1200, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = "bandpass";
  filter.frequency.value = filterFreq; filter.Q.value = 0.7;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t0);
}

export const sfx = {
  kick(power = 0.5) { tone(120 + power * 60, 0.12, "sine", 0.35, 45); noise(0.05, 0.1, 900); },
  pass() { tone(180, 0.08, "sine", 0.18, 80); },
  tackle() { noise(0.14, 0.22, 500); tone(90, 0.12, "triangle", 0.2, 50); },
  post() { tone(1240, 0.35, "square", 0.06); tone(1860, 0.25, "sine", 0.08); },
  board() { tone(140, 0.07, "triangle", 0.12, 90); },
  whistle(times = 1) {
    for (let i = 0; i < times; i++) {
      tone(2350, times > 1 && i === times - 1 ? 0.45 : 0.16, "square", 0.045, null, i * 0.22);
    }
  },
  goal() {
    noise(1.1, 0.3, 1000); noise(0.9, 0.2, 1800, 0.08);
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, "triangle", 0.16, null, i * 0.11));
  },
  concede() {
    noise(0.7, 0.16, 700);
    [392, 330, 262].forEach((f, i) => tone(f, 0.3, "triangle", 0.14, null, i * 0.14));
  },
  ui() { tone(660, 0.07, "triangle", 0.12); },
  turbo() { noise(0.25, 0.08, 2400); },
};
