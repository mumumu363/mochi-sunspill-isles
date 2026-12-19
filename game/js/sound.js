// Synthesised WebAudio: a puttering prop engine tied to throttle and
// speed, wind rush, and little chimes for rings, parcels and the
// touchdown. No audio files, nothing loaded from the network.

export function createSound() {
  return { ctx: null, engine: null, engineGain: null, windGain: null, muted: false };
}

export function startSound(sound) {
  if (sound.ctx || typeof window === 'undefined' || !window.AudioContext) return;
  try {
    const ctx = new window.AudioContext();
    sound.ctx = ctx;
    const engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    engine.frequency.value = 72;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    const engineGain = ctx.createGain();
    engineGain.gain.value = 0.0;
    engine.connect(engineFilter).connect(engineGain).connect(ctx.destination);
    engine.start();
    sound.engine = engine;
    sound.engineGain = engineGain;

    const noiseLength = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < noiseLength; i++) data[i] = Math.random() * 2 - 1;
    const wind = ctx.createBufferSource();
    wind.buffer = buffer;
    wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 900;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.0;
    wind.connect(windFilter).connect(windGain).connect(ctx.destination);
    wind.start();
    sound.windGain = windGain;
  } catch (err) {
    sound.ctx = null;
  }
}

export function updateSound(sound, plane, flying) {
  if (!sound.ctx) return;
  const t = sound.ctx.currentTime;
  const putter = 58 + plane.throttle * 74 + Math.sin(performance.now() * 0.03) * 3;
  sound.engine.frequency.setTargetAtTime(putter, t, 0.08);
  sound.engineGain.gain.setTargetAtTime(flying ? 0.028 + plane.throttle * 0.045 : 0, t, 0.15);
  sound.windGain.gain.setTargetAtTime(flying ? Math.min(0.05, plane.speed / 3200) : 0, t, 0.2);
}

function tone(sound, freq, at, length, type = 'sine', volume = 0.12) {
  if (!sound.ctx) return;
  const ctx = sound.ctx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

export function playChime(sound, kind) {
  if (!sound.ctx) return;
  const now = sound.ctx.currentTime;
  if (kind === 'ring') {
    tone(sound, 880, now, 0.32);
    tone(sound, 1318, now + 0.09, 0.4);
  } else if (kind === 'centre') {
    tone(sound, 880, now, 0.3);
    tone(sound, 1174, now + 0.08, 0.34);
    tone(sound, 1568, now + 0.16, 0.5);
  } else if (kind === 'drop') {
    tone(sound, 520, now, 0.5, 'sine', 0.08);
    tone(sound, 392, now + 0.16, 0.6, 'sine', 0.07);
  } else if (kind === 'delivered') {
    tone(sound, 659, now, 0.3);
    tone(sound, 988, now + 0.1, 0.45);
  } else if (kind === 'landed') {
    [523, 659, 784, 1046].forEach((f, i) => tone(sound, f, now + i * 0.13, 0.55));
  } else if (kind === 'crash') {
    tone(sound, 140, now, 0.7, 'triangle', 0.2);
    tone(sound, 92, now + 0.12, 0.9, 'triangle', 0.18);
  } else if (kind === 'click') {
    tone(sound, 740, now, 0.09, 'square', 0.05);
  }
}
