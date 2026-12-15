// Synthesizes gentle, low-volume ambient textures per theme using Web Audio API.
const THEME_PRESETS = {
  dreamy: { freqs: [261.63, 329.63, 392.0], filterHz: 680, lfoHz: 0.14, gain: 0.028 },
  japanese: { freqs: [293.66, 440.0, 587.33], filterHz: 760, lfoHz: 0.18, gain: 0.026 },
  cute: { freqs: [349.23, 440.0, 523.25], filterHz: 840, lfoHz: 0.22, gain: 0.025 },
  vintage: { freqs: [196.0, 293.66, 392.0], filterHz: 460, lfoHz: 0.11, gain: 0.03 },
  pinterest: { freqs: [220.0, 329.63, 493.88], filterHz: 620, lfoHz: 0.16, gain: 0.028 },
};

class AmbientSoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.filter = null;
    this.oscillators = [];
    this.lfo = null;
    this.enabled = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 680;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;

      this.filter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Slow breathing modulation so the pad feels alive rather than static
      this.lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      this.lfo.frequency.value = 0.15;
      lfoGain.gain.value = 140;
      this.lfo.connect(lfoGain);
      lfoGain.connect(this.filter.frequency);
      this.lfo.start();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  applyTheme(theme, immediate = false) {
    if (!this.ctx || !this.enabled) return;
    const preset = THEME_PRESETS[theme] || THEME_PRESETS.dreamy;
    const now = this.ctx.currentTime;

    // Clear previous voices
    this.oscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already stopped oscillators
      }
    });
    this.oscillators = [];

    preset.freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const voiceGain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      voiceGain.gain.setValueAtTime(1 / preset.freqs.length, now);

      osc.connect(voiceGain);
      voiceGain.connect(this.filter);
      osc.start(now);
      this.oscillators.push(osc);
    });

    this.filter.frequency.setTargetAtTime(preset.filterHz, now, 0.35);
    this.lfo.frequency.setTargetAtTime(preset.lfoHz, now, 0.35);

    if (immediate) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(0.0001, now);
      this.masterGain.gain.exponentialRampToValueAtTime(preset.gain, now + 0.8);
    } else {
      this.masterGain.gain.setTargetAtTime(preset.gain, now, 0.3);
    }
  }

  setEnabled(nextEnabled, theme) {
    this.enabled = nextEnabled;
    if (!nextEnabled) {
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.18);
      }
      return;
    }

    this.ensureContext();
    this.applyTheme(theme, true);
  }
}

export const ambientSound = new AmbientSoundEngine();