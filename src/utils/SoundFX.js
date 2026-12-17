/**
 * Lightweight Web Audio API retro SFX synthesizer.
 * Zero external audio assets required; fails safely if audio is unavailable.
 */

class SoundFX {
  constructor() {
    this.muted = false;
    this.ctx = null;
  }

  ensureContext() {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration = 0.09, type = 'square', volume = 0.06, slideTo = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Ignore audio autoplay / browser restriction errors
    }
  }

  click() {
    this.playTone(520, 0.045, 'square', 0.04, 680);
  }

  hit() {
    this.playTone(190, 0.1, 'sawtooth', 0.07, 70);
  }

  crit() {
    this.playTone(320, 0.08, 'sawtooth', 0.08, 110);
    setTimeout(() => this.playTone(620, 0.12, 'square', 0.06, 220), 45);
  }

  heal() {
    this.playTone(440, 0.09, 'triangle', 0.06, 660);
    setTimeout(() => this.playTone(660, 0.12, 'triangle', 0.06, 880), 80);
  }

  defend() {
    this.playTone(260, 0.08, 'triangle', 0.06, 340);
  }

  possessExtract() {
    this.playTone(300, 0.14, 'sine', 0.05, 580);
  }

  possessMove() {
    this.playTone(460, 0.18, 'triangle', 0.04, 720);
  }

  possessImpact() {
    this.playTone(220, 0.12, 'sawtooth', 0.06, 95);
    setTimeout(() => this.playTone(540, 0.1, 'sine', 0.05, 840), 40);
  }

  possessTransform() {
    this.possessSuccess();
  }

  possessSuccess() {
    this.playTone(340, 0.12, 'sine', 0.07, 680);
    setTimeout(() => this.playTone(540, 0.14, 'triangle', 0.07, 920), 90);
    setTimeout(() => this.playTone(760, 0.2, 'sine', 0.07, 1140), 190);
  }

  possessFail() {
    this.playTone(240, 0.14, 'sawtooth', 0.07, 110);
    setTimeout(() => this.playTone(140, 0.18, 'sawtooth', 0.07, 75), 110);
  }

  victory() {
    [440, 554, 659, 880].forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 0.14, 'triangle', 0.06), idx * 95);
    });
  }

  defeat() {
    [320, 260, 200, 140].forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 0.18, 'sawtooth', 0.05), idx * 120);
    });
  }
}

export const soundFX = new SoundFX();
