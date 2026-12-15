class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.musicEnabled = false;
    this.musicInterval = null;
    this.step = 0;
  }

  initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(freq, type = 'sine', duration = 0.15, volume = 0.15) {
    if (!this.sfxEnabled) return;
    this.initContext();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playClick() {
    this.playTone(520, 'triangle', 0.08, 0.12);
  }

  playTick() {
    this.playTone(880, 'sine', 0.05, 0.06);
  }

  playCorrect() {
    this.playTone(523.25, 'triangle', 0.12, 0.18);
    setTimeout(() => this.playTone(659.25, 'triangle', 0.12, 0.18), 90);
    setTimeout(() => this.playTone(783.99, 'triangle', 0.25, 0.2), 180);
  }

  playWrong() {
    this.playTone(220, 'sawtooth', 0.18, 0.15);
    setTimeout(() => this.playTone(175, 'sawtooth', 0.28, 0.15), 140);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 'triangle', 0.22, 0.18), idx * 120);
    });
  }

  toggleSfx() {
    this.sfxEnabled = !this.sfxEnabled;
    if (this.sfxEnabled) this.playClick();
    return this.sfxEnabled;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this.startAmbientLoop();
    } else {
      this.stopAmbientLoop();
    }
    return this.musicEnabled;
  }

  startAmbientLoop() {
    this.initContext();
    const scale = [130.81, 164.81, 196.0, 246.94, 261.63, 196.0, 164.81, 146.83];
    this.musicInterval = setInterval(() => {
      if (!this.musicEnabled) return;
      const freq = scale[this.step % scale.length];
      this.step++;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, this.ctx.currentTime + 0.55);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.55);
    }, 600);
  }

  stopAmbientLoop() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

window.soundEngine = new SoundEngine();