/**
 * Procedural cinematic audio (WebAudio) — no asset downloads, so it works on
 * slow mobile connections behind a QR code.
 */
type Ctx = AudioContext & { _spaceMaster?: GainNode };

let ctx: Ctx | null = null;
let master: GainNode | null = null;
let ambient: { stop: () => void } | null = null;
let musicTimer: ReturnType<typeof setInterval> | null = null;
let enabled = false;
let voiceEnabled = true;

function ac(): Ctx | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor() as Ctx;
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
  }
  void ctx.resume();
  return ctx;
}

function noiseBuffer(c: AudioContext, seconds = 4) {
  const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    d[i] = last * 3.2;
  }
  return buf;
}

function startAmbient() {
  const c = ac();
  if (!c || !master || ambient) return;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, 6);
  src.loop = true;
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 220;
  const g = c.createGain();
  g.gain.value = 0.5;
  src.connect(lp).connect(g).connect(master);
  src.start();

  // slow evolving pad
  const pad = c.createGain();
  pad.gain.value = 0.12;
  pad.connect(master);
  const oscs = [55, 82.5, 110, 164.8].map((f, i) => {
    const o = c.createOscillator();
    o.type = i % 2 ? "sine" : "triangle";
    o.frequency.value = f;
    const og = c.createGain();
    og.gain.value = 0.25;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.03 + i * 0.017;
    const lg = c.createGain();
    lg.gain.value = 0.2;
    lfo.connect(lg).connect(og.gain);
    lfo.start();
    o.connect(og).connect(pad);
    o.start();
    return { o, lfo };
  });

  ambient = {
    stop: () => {
      try {
        src.stop();
        oscs.forEach(({ o, lfo }) => {
          o.stop();
          lfo.stop();
        });
      } catch {
        /* already stopped */
      }
    },
  };
}

const SCALE = [0, 3, 5, 7, 10, 12, 15];

function pluck(freq: number, when: number, dur = 3.2, gain = 0.16) {
  const c = ac();
  if (!c || !master) return;
  const o = c.createOscillator();
  o.type = "sine";
  o.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(gain, when + 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  o.connect(g).connect(master);
  o.start(when);
  o.stop(when + dur + 0.05);
}

function pick(): number {
  return SCALE[Math.floor(Math.random() * SCALE.length)] ?? 0;
}

function startMusic() {
  if (musicTimer) return;
  const step = () => {
    const c = ac();
    if (!c) return;
    const root = 110;
    pluck(root * Math.pow(2, pick() / 12), c.currentTime + 0.05, 4.5, 0.1);
    if (Math.random() > 0.5) pluck(root * 2 * Math.pow(2, pick() / 12), c.currentTime + 1.2, 3.4, 0.06);
  };
  step();
  musicTimer = setInterval(step, 3400);
}

export const spaceAudio = {
  get enabled() {
    return enabled;
  },
  setVoiceEnabled(next: boolean) {
    voiceEnabled = next;
    if (!next && typeof window !== "undefined") {
      window.speechSynthesis?.cancel();
    }
  },
  speak(text: string, options: { interrupt?: boolean; rate?: number; pitch?: number; volume?: number } = {}) {
    if (!voiceEnabled || !text.trim() || typeof window === "undefined") return;
    const synth = window.speechSynthesis;
    if (!synth) return;
    if (options.interrupt) synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = options.rate ?? 1;
    utterance.pitch = options.pitch ?? 1;
    utterance.volume = options.volume ?? 0.8;
    try {
      synth.speak(utterance);
    } catch {
      /* browsers may reject if speech is not allowed */
    }
  },
  start() {
    const c = ac();
    if (!c || !master) return;
    enabled = true;
    startAmbient();
    startMusic();
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.setValueAtTime(master.gain.value, c.currentTime);
    master.gain.linearRampToValueAtTime(0.5, c.currentTime + 3.5);
  },
  setMuted(muted: boolean) {
    const c = ac();
    if (!c || !master) return;
    enabled = !muted;
    if (muted && typeof window !== "undefined") {
      window.speechSynthesis?.cancel();
    }
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.setValueAtTime(master.gain.value, c.currentTime);
    master.gain.linearRampToValueAtTime(muted ? 0 : 0.5, c.currentTime + 1.2);
    if (!muted) {
      startAmbient();
      startMusic();
    }
  },
  /** long cinematic whoosh for stage transitions */
  travelCue(strength = 1) {
    const c = ac();
    if (!c || !master || !enabled) return;
    const o = c.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(50, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(160, c.currentTime + 1.4);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.18 * strength, c.currentTime + 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 1.8);
    o.connect(g).connect(master);
    o.start();
    o.stop(c.currentTime + 2);
  },
  /** soft interface blip */
  blip(freq = 880) {
    const c = ac();
    if (!c || !master || !enabled) return;
    const o = c.createOscillator();
    o.type = "sine";
    o.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.12, c.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.35);
    o.connect(g).connect(master);
    o.start();
    o.stop(c.currentTime + 0.4);
  },
  /** brighter click for menu interactions */
  interfacePulse(freq = 640) {
    this.blip(freq);
    const c = ac();
    if (!c || !master || !enabled) return;
    const o = c.createOscillator();
    o.type = "triangle";
    o.frequency.value = freq * 1.7;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.06, c.currentTime + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.2);
    o.connect(g).connect(master);
    o.start();
    o.stop(c.currentTime + 0.25);
  },
  /** tracking ping for ISS and telemetry */
  trackingPing() {
    const c = ac();
    if (!c || !master || !enabled) return;
    const o = c.createOscillator();
    o.type = "square";
    o.frequency.setValueAtTime(210, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(1200, c.currentTime + 0.7);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.09, c.currentTime + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.75);
    o.connect(g).connect(master);
    o.start();
    o.stop(c.currentTime + 0.78);
  },
  /** low rumble — launches and stage transitions */
  rumble(strength = 1) {
    const c = ac();
    if (!c || !master || !enabled) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 3);
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(90, c.currentTime);
    lp.frequency.exponentialRampToValueAtTime(400, c.currentTime + 1.4);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.7 * strength, c.currentTime + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 4);
    src.connect(lp).connect(g).connect(master);
    src.start();
    src.stop(c.currentTime + 4.2);
  },
  /** satellite flyby whoosh */
  flyby() {
    const c = ac();
    if (!c || !master || !enabled) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 2);
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 3;
    bp.frequency.setValueAtTime(400, c.currentTime);
    bp.frequency.exponentialRampToValueAtTime(2200, c.currentTime + 0.9);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.18, c.currentTime + 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 1.6);
    src.connect(bp).connect(g).connect(master);
    src.start();
    src.stop(c.currentTime + 1.8);
  },
};
