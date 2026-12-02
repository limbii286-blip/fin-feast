import type { SettingsData } from '../types/game';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private musicTimer: number | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private stepIdx = 0;
  private intensity: 'calm' | 'boss' = 'calm';
  private initialized = false;

  private settings: SettingsData;

  constructor(settings: SettingsData) {
    this.settings = settings;
  }

  updateSettings(settings: SettingsData): void {
    this.settings = settings;
    this.applyVolumes();
  }

  unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.ambienceGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.initialized = true;
      this.applyVolumes();
      this.startAmbience();
      this.startMusicLoop();
    } catch {
      // Gracefully ignore audio errors in restricted environments
    }
  }

  setIntensity(mode: 'calm' | 'boss'): void {
    this.intensity = mode;
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.ambienceGain || !this.sfxGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const m = this.settings.masterMuted ? 0 : this.settings.masterVolume;
    const mu = this.settings.musicMuted ? 0 : this.settings.musicVolume;
    const am = this.settings.ambienceMuted ? 0 : this.settings.ambienceVolume;
    const sf = this.settings.sfxMuted ? 0 : this.settings.sfxVolume;

    this.masterGain.gain.setTargetAtTime(m, now, 0.04);
    this.musicGain.gain.setTargetAtTime(mu * 0.35, now, 0.08);
    this.ambienceGain.gain.setTargetAtTime(am * 0.22, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(sf * 0.7, now, 0.03);
  }

  private startAmbience(): void {
    if (!this.ctx || !this.ambienceGain || this.ambienceSource) return;
    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 1.4;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.7;

    src.connect(filter);
    filter.connect(this.ambienceGain);
    src.start();
    this.ambienceSource = src;
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    const calmNotes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 392.0, 329.63];
    const bossNotes = [220.0, 261.63, 293.66, 329.63, 392.0, 329.63, 293.66, 246.94];

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      if (this.settings.masterMuted || this.settings.musicMuted) return;

      const scale = this.intensity === 'boss' ? bossNotes : calmNotes;
      const freq = scale[this.stepIdx % scale.length];
      const interval = this.intensity === 'boss' ? 0.55 : 0.75;

      if (this.stepIdx % 2 === 0 || Math.random() < 0.65) {
        this.playTone(freq, interval * 0.9, 'sine', 0.14, this.musicGain);
      }
      if (this.stepIdx % 4 === 0) {
        this.playTone(freq * 0.5, 1.8, 'triangle', 0.1, this.musicGain);
      }
      this.stepIdx++;
    }, 620);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    dest: AudioNode,
    endFreq?: number
  ): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playEat(combo = 0): void {
    if (!this.sfxGain) return;
    const pitch = 390 + Math.min(combo, 6) * 42;
    this.playTone(pitch, 0.11, 'sine', 0.22, this.sfxGain, pitch * 1.42);
  }

  playShell(): void {
    if (!this.sfxGain) return;
    this.playTone(660, 0.12, 'triangle', 0.18, this.sfxGain, 990);
  }

  playDash(): void {
    if (!this.sfxGain) return;
    this.playTone(260, 0.16, 'sine', 0.2, this.sfxGain, 110);
  }

  playDamage(): void {
    if (!this.sfxGain) return;
    this.playTone(190, 0.24, 'triangle', 0.28, this.sfxGain, 75);
  }

  playShellBlock(): void {
    if (!this.sfxGain) return;
    this.playTone(440, 0.18, 'triangle', 0.24, this.sfxGain, 260);
  }

  playTelegraph(): void {
    if (!this.sfxGain) return;
    this.playTone(520, 0.14, 'sine', 0.13, this.sfxGain, 640);
  }

  playRegionEnter(): void {
    if (!this.sfxGain) return;
    this.playTone(330, 0.25, 'sine', 0.16, this.sfxGain, 440);
    setTimeout(() => {
      if (this.sfxGain) this.playTone(523.25, 0.35, 'sine', 0.15, this.sfxGain, 659.25);
    }, 110);
  }

  playUpgrade(): void {
    if (!this.sfxGain) return;
    const notes = [440, 554.37, 659.25];
    notes.forEach((n, i) => {
      setTimeout(() => {
        if (this.sfxGain) this.playTone(n, 0.22, 'triangle', 0.18, this.sfxGain);
      }, i * 70);
    });
  }

  playObjectiveComplete(): void {
    if (!this.sfxGain) return;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      setTimeout(() => {
        if (this.sfxGain) this.playTone(n, 0.24, 'sine', 0.2, this.sfxGain);
      }, i * 80);
    });
  }

  playGuardianStun(): void {
    if (!this.sfxGain) return;
    this.playTone(240, 0.32, 'triangle', 0.25, this.sfxGain, 120);
  }

  playVictory(): void {
    if (!this.sfxGain) return;
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => {
      setTimeout(() => {
        if (this.sfxGain) this.playTone(n, 0.36, 'triangle', 0.2, this.sfxGain);
      }, i * 110);
    });
  }

  playUiClick(): void {
    if (!this.sfxGain) return;
    this.playTone(520, 0.06, 'sine', 0.12, this.sfxGain, 610);
  }

  dispose(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
      } catch {
        // ignore
      }
      this.ambienceSource = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
