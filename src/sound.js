/**
 * Interface sounds + haptics (off by default).
 *
 * A small set of synthesised "tech UI" sounds (Web Audio API, no audio files):
 *   key()     — typing: a tiny filtered-noise tick, slightly randomised
 *   press()   — search press: short FM "thunk" with a pitch drop
 *   success() — results found: a quick rising three-note chime
 *   lock()    — a card locks into focus: two-step resonant square chirp + transient
 *
 * Browsers only allow audio after the visitor interacts with the page, so
 * nothing plays until then, and the AudioContext is created when sound is
 * switched on. Haptics use navigator.vibrate (Android browsers only).
 * The on/off choice is remembered in localStorage.
 */
const STORAGE_KEY = "hilora-sound";
const MASTER_VOLUME = 0.9; // scale everything here

let ctx = null;
let master = null;
let noiseBuffer = null;
let enabled = false;

try {
  enabled = localStorage.getItem(STORAGE_KEY) === "on";
} catch {
  enabled = false;
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    // gentle compression keeps the blips crisp without clipping
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 4;
    master = ctx.createGain();
    master.gain.value = MASTER_VOLUME;
    master.connect(comp).connect(ctx.destination);
    // 1s of white noise, reused for transients and key ticks
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

const canPlay = () =>
  enabled && !(navigator.userActivation && !navigator.userActivation.hasBeenActive);

// vibration only makes sense on touch devices (desktop Chrome logs an error otherwise)
const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
const buzz = (ms) => {
  if (isTouch) navigator.vibrate?.(ms);
};

/* ---------- building blocks ---------- */

function envelope(ac, t, peak, attack, decay) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return g;
}

function tone(ac, { type = "sine", from, to = from, t, dur, peak, attack = 0.004, filter }) {
  const osc = ac.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + dur * 0.8);
  const g = envelope(ac, t, peak, attack, dur);
  let node = osc;
  if (filter) {
    const f = ac.createBiquadFilter();
    f.type = filter.type || "bandpass";
    f.frequency.setValueAtTime(filter.freq, t);
    if (filter.to) f.frequency.exponentialRampToValueAtTime(filter.to, t + dur);
    f.Q.value = filter.Q ?? 6;
    node.connect(f);
    node = f;
  }
  node.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + attack + dur + 0.02);
}

function noise(ac, { t, dur, peak, freq, Q = 1.2, type = "bandpass" }) {
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = Q;
  const g = envelope(ac, t, peak, 0.001, dur);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

function fm(ac, { t, carrier, carrierTo, ratio, index, dur, peak }) {
  const car = ac.createOscillator();
  const mod = ac.createOscillator();
  const modGain = ac.createGain();
  car.frequency.setValueAtTime(carrier, t);
  car.frequency.exponentialRampToValueAtTime(carrierTo, t + dur);
  mod.frequency.setValueAtTime(carrier * ratio, t);
  mod.frequency.exponentialRampToValueAtTime(carrierTo * ratio, t + dur);
  modGain.gain.setValueAtTime(carrier * index, t);
  modGain.gain.exponentialRampToValueAtTime(1, t + dur);
  mod.connect(modGain).connect(car.frequency);
  const g = envelope(ac, t, peak, 0.003, dur);
  car.connect(g).connect(master);
  car.start(t);
  mod.start(t);
  car.stop(t + dur + 0.03);
  mod.stop(t + dur + 0.03);
}

/* ---------- the sound set ---------- */

let lastKey = 0;

export const sound = {
  get enabled() {
    return enabled;
  },
  setEnabled(on) {
    enabled = on;
    try {
      localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
    } catch {
      /* storage blocked: the setting just won't persist */
    }
    if (on) audio();
  },

  /** Typing: a tiny digital keystroke tick (throttled so fast typing stays light). */
  key() {
    if (!canPlay()) return;
    const ac = audio();
    if (!ac) return;
    const now = ac.currentTime;
    if (now - lastKey < 0.03) return;
    lastKey = now;
    noise(ac, { t: now, dur: 0.012, peak: 0.05, freq: 3800 + Math.random() * 1800, Q: 5 });
  },

  /** Search press: FM "thunk" with a pitch drop and a crisp transient. */
  press() {
    if (!canPlay()) return;
    buzz(12);
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime;
    noise(ac, { t, dur: 0.02, peak: 0.12, freq: 2600, Q: 0.8 });
    fm(ac, { t, carrier: 300, carrierTo: 120, ratio: 1.5, index: 2.2, dur: 0.16, peak: 0.16 });
    tone(ac, { type: "square", from: 1400, to: 900, t: t + 0.01, dur: 0.05, peak: 0.03, filter: { freq: 1800, Q: 8 } });
  },

  /** Results found: quick rising three-note chime. */
  success() {
    if (!canPlay()) return;
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime;
    [1318.5, 1760, 2349.3].forEach((f, i) => {
      tone(ac, { type: "triangle", from: f, t: t + i * 0.055, dur: 0.12, peak: 0.06 });
      tone(ac, { type: "sine", from: f * 2.01, t: t + i * 0.055, dur: 0.06, peak: 0.015 });
    });
  },

  /** A card locks into focus: two-step resonant square chirp + transient. */
  lock() {
    if (!canPlay()) return;
    buzz(8);
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime;
    noise(ac, { t, dur: 0.008, peak: 0.08, freq: 6000, type: "highpass", Q: 0.7 });
    tone(ac, { type: "square", from: 1500, to: 1900, t, dur: 0.035, peak: 0.045, filter: { freq: 2200, to: 3200, Q: 9 } });
    tone(ac, { type: "square", from: 2400, to: 2600, t: t + 0.045, dur: 0.05, peak: 0.035, filter: { freq: 3000, Q: 10 } });
    tone(ac, { type: "sine", from: 180, to: 110, t, dur: 0.08, peak: 0.05 });
  },

  /** Back-compat: generic UI click = lock. */
  click() {
    this.lock();
  },
};

/** Wire a toggle button (aria-pressed + label) to the sound setting. */
export function initSoundToggle(button) {
  if (!button) return;
  const label = button.querySelector(".sound-toggle__label");
  const render = () => {
    button.setAttribute("aria-pressed", String(sound.enabled));
    button.setAttribute("aria-label", sound.enabled ? "Turn off interface sounds" : "Turn on interface sounds");
    if (label) label.textContent = sound.enabled ? "Sound on" : "Sound off";
  };
  render();
  button.addEventListener("click", () => {
    sound.setEnabled(!sound.enabled);
    render();
    if (sound.enabled) sound.success(); // confirmation chime
  });
}
