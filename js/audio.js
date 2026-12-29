// Procedural Arcade Fighting Sound Engine (Web Audio API — zero external assets)
window.GAME = window.GAME || {};

const SoundFX = {
  ctx: null,
  sfxEnabled: true,
  bgmEnabled: true,
  bgmTimer: null,
  bgmStep: 0,

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  },

  noiseBuffer(dur = 0.2) {
    const ctx = this.ensure();
    if (!ctx) return null;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  },

  playWhoosh(pitch = 1.0) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.16);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900 * pitch, t);
    filter.frequency.exponentialRampToValueAtTime(220 * pitch, t + 0.14);
    filter.Q.value = 2.5;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.22, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.16);
  },

  playHit(heavy = false) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Punchy low thud
    const osc = ctx.createOscillator();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 180 : 240, t);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 36 : 55, t + (heavy ? 0.22 : 0.12));
    const og = ctx.createGain();
    og.gain.setValueAtTime(heavy ? 0.48 : 0.34, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.24 : 0.13));
    osc.connect(og).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + (heavy ? 0.25 : 0.14));

    // Crisp slap noise
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(heavy ? 0.18 : 0.09);
    const flt = ctx.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.value = heavy ? 600 : 1100;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(heavy ? 0.35 : 0.24, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.16 : 0.08));
    src.connect(flt).connect(ng).connect(ctx.destination);
    src.start(t);
    src.stop(t + (heavy ? 0.18 : 0.09));
  },

  playBlock() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(190, t + 0.09);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.11);
  },

  playJump() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.14);
  },

  playSpecial() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    [220, 330, 440, 660].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t + i * 0.04);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.6, t + i * 0.04 + 0.18);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, t + i * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.04 + 0.22);
      osc.connect(g).connect(ctx.destination);
      osc.start(t + i * 0.04);
      osc.stop(t + i * 0.04 + 0.23);
    });
  },

  playGong() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    [110, 165, 224, 311, 442].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, t + 1.1);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18 / (idx + 1), t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 1.15);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.2);
    });
  },

  playPoint(full = false) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = full ? [523.25, 659.25, 783.99, 1046.5] : [440, 587.33];
    notes.forEach((n, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(n, t + i * 0.08);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, t + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.16);
      osc.connect(g).connect(ctx.destination);
      osc.start(t + i * 0.08);
      osc.stop(t + i * 0.08 + 0.18);
    });
  },

  playUI() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.05);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.07);
  },

  // Energetic oriental/arcade synth fighting loop (inspired by International Karate's iconic C64/Atari theme!)
  startBGM() {
    this.stopBGM();
    if (!this.bgmEnabled) return;
    const ctx = this.ensure();
    if (!ctx) return;

    // Pentatonic martial-arts melody + driving bass
    const melody = [
      293.66, 329.63, 392.00, 440.00, 523.25, 440.00, 392.00, 329.63,
      293.66, 0,      392.00, 440.00, 587.33, 523.25, 440.00, 392.00,
      329.63, 392.00, 440.00, 523.25, 659.25, 587.33, 523.25, 440.00,
      392.00, 329.63, 293.66, 0,      261.63, 293.66, 329.63, 0
    ];
    const bass = [
      146.83, 146.83, 110.00, 146.83, 130.81, 130.81, 98.00, 130.81
    ];

    this.bgmStep = 0;
    this.bgmTimer = setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const m = melody[this.bgmStep % melody.length];
      const b = bass[Math.floor(this.bgmStep / 2) % bass.length];

      if (m > 0) {
        const osc = this.ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(m, t);
        const flt = this.ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 1800;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.032, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(flt).connect(g).connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.15);
      }

      if (this.bgmStep % 2 === 0) {
        const bosc = this.ctx.createOscillator();
        bosc.type = 'triangle';
        bosc.frequency.setValueAtTime(b, t);
        const bg = this.ctx.createGain();
        bg.gain.setValueAtTime(0.06, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        bosc.connect(bg).connect(this.ctx.destination);
        bosc.start(t);
        bosc.stop(t + 0.24);
      }

      this.bgmStep++;
    }, 165);
  },

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
};

window.GAME.SoundFX = SoundFX;
