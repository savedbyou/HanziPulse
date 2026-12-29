// Tactile Web Audio API Sound FX Engine (Zero external files, 100% offline, Chinese pentatonic warmth)

let audioCtx = null;
let sfxEnabled = true;

export function setSfxEnabled(enabled) {
  sfxEnabled = Boolean(enabled);
}

export function isSfxEnabled() {
  return sfxEnabled;
}

function getCtx() {
  if (!sfxEnabled || typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(ctx, { freq, endFreq = null, type = 'sine', start = 0, dur = 0.12, gain = 0.12 }) {
  const now = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
  }

  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gain, now + Math.min(0.014, dur * 0.25));
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function playNoiseBurst(ctx, { start = 0, dur = 0.04, gain = 0.08, cutoff = 1200 }) {
  const now = ctx.currentTime + start;
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.35));
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, now);

  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  src.start(now);
}

export const SFX = {
  // Petting Bao mascot — cute bouncy double chirp!
  mascotBoop() {
    const ctx = getCtx();
    if (!ctx) return;
    playTone(ctx, { freq: 523.25, endFreq: 698.46, type: 'sine', start: 0, dur: 0.11, gain: 0.11 });
    playTone(ctx, { freq: 783.99, endFreq: 987.77, type: 'triangle', start: 0.075, dur: 0.13, gain: 0.09 });
  },

  // Subtle tactile pop (opening jelly word modal, switching theme palette, onboarding next)
  pop() {
    const ctx = getCtx();
    if (!ctx) return;
    playTone(ctx, { freq: 390, endFreq: 620, type: 'sine', start: 0, dur: 0.075, gain: 0.08 });
  },

  // Crisp checklist tick
  check(isChecking = true) {
    const ctx = getCtx();
    if (!ctx) return;
    if (isChecking) {
      playTone(ctx, { freq: 660, endFreq: 880, type: 'triangle', start: 0, dur: 0.07, gain: 0.085 });
    } else {
      playTone(ctx, { freq: 520, endFreq: 380, type: 'sine', start: 0, dur: 0.06, gain: 0.06 });
    }
  },

  // Marking a flashcard as Mastered ("Hafal") — airy pentatonic lift
  mastered() {
    const ctx = getCtx();
    if (!ctx) return;
    playTone(ctx, { freq: 587.33, type: 'triangle', start: 0, dur: 0.12, gain: 0.09 }); // D5
    playTone(ctx, { freq: 880.0, type: 'sine', start: 0.065, dur: 0.18, gain: 0.10 }); // A5
  },

  // Soft muted tick for "Ragu" or "Ulangi"
  softTap() {
    const ctx = getCtx();
    if (!ctx) return;
    playTone(ctx, { freq: 330, endFreq: 270, type: 'triangle', start: 0, dur: 0.065, gain: 0.07 });
  },

  // Quiz correct — warm Chinese pentatonic sparkle (C5 -> E5 -> G5)
  correct() {
    const ctx = getCtx();
    if (!ctx) return;
    playTone(ctx, { freq: 523.25, type: 'triangle', start: 0, dur: 0.11, gain: 0.09 });
    playTone(ctx, { freq: 659.25, type: 'triangle', start: 0.06, dur: 0.12, gain: 0.09 });
    playTone(ctx, { freq: 783.99, type: 'sine', start: 0.12, dur: 0.22, gain: 0.11 });
  },

  // Quiz wrong — gentle wooden low knock (non-harsh)
  wrong() {
    const ctx = getCtx();
    if (!ctx) return;
    playTone(ctx, { freq: 240, endFreq: 195, type: 'triangle', start: 0, dur: 0.10, gain: 0.10 });
    playTone(ctx, { freq: 185, endFreq: 145, type: 'triangle', start: 0.09, dur: 0.14, gain: 0.09 });
  },

  // Physical Punch-Card / Stamp Machine ka-chunk + warm confirmation bell!
  stamp() {
    const ctx = getCtx();
    if (!ctx) return;
    // Mechanical punch thud + paper snap
    playTone(ctx, { freq: 145, endFreq: 48, type: 'sine', start: 0, dur: 0.09, gain: 0.22 });
    playNoiseBurst(ctx, { start: 0.008, dur: 0.045, gain: 0.13, cutoff: 1800 });
    // Satisfying warm confirmation chime right after the stamp lands
    playTone(ctx, { freq: 587.33, type: 'triangle', start: 0.095, dur: 0.14, gain: 0.09 });
    playTone(ctx, { freq: 880.0, type: 'sine', start: 0.16, dur: 0.28, gain: 0.11 });
  },

  // Gentle pentatonic fanfare (Onboarding complete / Quiz finish)
  fanfare() {
    const ctx = getCtx();
    if (!ctx) return;
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5]; // C5 D5 E5 G5 C6 (Chinese pentatonic!)
    notes.forEach((f, idx) => {
      playTone(ctx, {
        freq: f,
        type: idx === notes.length - 1 ? 'sine' : 'triangle',
        start: idx * 0.07,
        dur: idx === notes.length - 1 ? 0.34 : 0.13,
        gain: 0.095
      });
    });
  }
};
