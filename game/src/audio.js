// Lullock — the sound: everything is synthesised in the browser, no files.
// A soft pad hums underneath; a settled light rings one quiet pentatonic note;
// a breath swells a low tone. As the scene dims, the sound quiets with it.
// Audio only starts after the player's first gesture, as browsers require.

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0]; // C5 D5 E5 G5 A5

export class LullockAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.padGain = null;
    this.started = false;
    this.dim = 0;
  }

  /** Create the audio graph on the player's first gesture. Safe to call twice. */
  start() {
    if (this.started) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
      this.startPad();
      this.started = true;
    } catch {
      // No audio on this machine: the game plays silent, which is fine.
      this.ctx = null;
    }
  }

  /** The pad: two detuned sines through a slow, breathing low-pass filter. */
  startPad() {
    const ctx = this.ctx;
    this.padGain = ctx.createGain();
    this.padGain.gain.value = 0.05;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.6;
    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.value = 110;
    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.value = 164.81;
    oscB.detune.value = 4;
    // The filter opens and closes over 24 seconds, like slow breathing.
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 1 / 24;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(this.padGain);
    this.padGain.connect(this.master);
    oscA.start();
    oscB.start();
    lfo.start();
  }

  /** Follow the scene's dim: quieter as the night deepens. */
  setDim(dim) {
    this.dim = dim;
    if (!this.ctx || !this.master) return;
    const target = 0.9 * (1 - 0.6 * dim);
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 1.2);
  }

  /** One soft chime when a light settles; higher motes ring higher. */
  chime(index) {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const freq = PENTATONIC[index % PENTATONIC.length];
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 3.4);
    // A faint fifth above it, for warmth.
    const fifth = ctx.createOscillator();
    fifth.type = 'sine';
    fifth.frequency.value = freq * 1.5;
    const fifthGain = ctx.createGain();
    fifthGain.gain.setValueAtTime(0.0001, now);
    fifthGain.gain.exponentialRampToValueAtTime(0.05, now + 0.05);
    fifthGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    fifth.connect(fifthGain);
    fifthGain.connect(this.master);
    fifth.start(now);
    fifth.stop(now + 2.6);
  }

  /** A low swell that rises with each breath in and falls with each breath out. */
  breath(inPhase) {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 98;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    const seconds = inPhase ? 4 : 6;
    if (inPhase) {
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.07, now + seconds);
    } else {
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.linearRampToValueAtTime(0.0001, now + seconds);
    }
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + seconds + 0.2);
  }
}
