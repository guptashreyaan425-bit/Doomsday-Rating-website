/**
 * Lightweight Web Audio API sound & dynamic battle music engine.
 * Activates only after user interaction; supports mute, volume control,
 * and automatic Rage Mode intensification when Doctor Doom drops below 25% HP.
 */
class BattleAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private muted = false;
  private volume = 0.45;
  private musicRunning = false;
  private rageMode = false;
  private beatStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        this.ctx = new AudioCtor();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.min(1, Math.max(0, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  public setRageMode(rage: boolean) {
    if (this.rageMode === rage) return;
    this.rageMode = rage;
    if (this.musicRunning) {
      this.stopMusic();
      this.startMusic();
    }
  }

  public startMusic() {
    const ctx = this.ensureContext();
    if (!ctx || this.musicRunning) return;
    this.musicRunning = true;
    this.beatStep = 0;

    const tempoMs = this.rageMode ? 175 : 240;
    const bassNotes = this.rageMode
      ? [55, 55, 65.41, 55, 49, 55, 73.42, 65.41]
      : [55, 55, 55, 65.41, 49, 49, 55, 43.65];

    const tick = () => {
      if (!this.musicRunning || !this.ctx || !this.masterGain || this.muted) return;
      const now = this.ctx.currentTime;
      const freq = bassNotes[this.beatStep % bassNotes.length];

      // Dark orchestral pulse bass
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = this.rageMode ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.rageMode ? 480 : 260, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(this.rageMode ? 0.14 : 0.09, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (this.rageMode ? 0.16 : 0.22));
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.24);

      // Driving taiko percussion on beats 0 and 4 (and 2/6 in rage)
      const hitDrum = this.beatStep % 4 === 0 || (this.rageMode && this.beatStep % 2 === 0);
      if (hitDrum) {
        const drum = this.ctx.createOscillator();
        const drumGain = this.ctx.createGain();
        drum.type = 'sine';
        drum.frequency.setValueAtTime(this.rageMode ? 125 : 95, now);
        drum.frequency.exponentialRampToValueAtTime(34, now + 0.14);
        drumGain.gain.setValueAtTime(0.001, now);
        drumGain.gain.exponentialRampToValueAtTime(this.rageMode ? 0.2 : 0.14, now + 0.01);
        drumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        drum.connect(drumGain);
        drumGain.connect(this.masterGain);
        drum.start(now);
        drum.stop(now + 0.2);
      }

      this.beatStep += 1;
    };

    tick();
    this.musicTimer = window.setInterval(tick, tempoMs);
  }

  public stopMusic() {
    this.musicRunning = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playNoiseBurst(duration: number, filterFreq: number, q: number, peak: number) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = q;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start(now);
  }

  public playPunch(level: 'light' | 'medium' | 'heavy' = 'light') {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = level === 'heavy' ? 'sawtooth' : 'triangle';

    const startFreq = level === 'heavy' ? 190 : level === 'medium' ? 240 : 300;
    const endFreq = level === 'heavy' ? 36 : 58;
    const dur = level === 'heavy' ? 0.24 : level === 'medium' ? 0.16 : 0.11;
    const peak = level === 'heavy' ? 0.55 : level === 'medium' ? 0.38 : 0.28;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    this.playNoiseBurst(level === 'heavy' ? 0.18 : 0.09, level === 'heavy' ? 680 : 1100, 1.1, level === 'heavy' ? 0.35 : 0.2);
  }

  public playEnergyBlast(isDoom: boolean) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isDoom ? 160 : 520, now);
    osc.frequency.exponentialRampToValueAtTime(isDoom ? 62 : 120, now + 0.36);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isDoom ? 950 : 2200, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.36);

    gain.gain.setValueAtTime(0.38, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.4);
    this.playNoiseBurst(0.28, isDoom ? 520 : 1650, 0.8, 0.25);
  }

  public playLightning() {
    if (this.muted) return;
    this.playNoiseBurst(0.42, 1800, 0.5, 0.45);
    this.playPunch('heavy');
  }

  public playShieldBlock() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    [520, 780, 1040].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.015);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.82, now + 0.18);
      gain.gain.setValueAtTime(0.16, now + i * 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.015);
      osc.stop(now + 0.24);
    });
  }

  public playDodge() {
    if (this.muted) return;
    this.playNoiseBurst(0.14, 2400, 1.8, 0.18);
  }

  public playUltimate(isDoom: boolean) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const base = isDoom ? 73.42 : 110;
    [1, 1.5, 2].forEach((mult) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(base * mult * 0.65, now);
      osc.frequency.exponentialRampToValueAtTime(base * mult * 1.4, now + 0.22);
      osc.frequency.exponentialRampToValueAtTime(base * mult * 0.5, now + 0.72);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.78);
    });

    this.playNoiseBurst(0.55, isDoom ? 620 : 1200, 0.6, 0.42);
  }

  public playCountdown(isFight: boolean) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isFight ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isFight ? 440 : 280, now);
    if (isFight) osc.frequency.exponentialRampToValueAtTime(660, now + 0.12);
    gain.gain.setValueAtTime(isFight ? 0.34 : 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isFight ? 0.45 : 0.18));
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  public playRageRoar() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.85);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.95);
    this.playNoiseBurst(0.65, 360, 0.8, 0.32);
  }

  public playVictory(didPlayerWin: boolean) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const notes = didPlayerWin ? [261.63, 329.63, 392, 523.25] : [220, 196, 174.61, 130.81];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = didPlayerWin ? 'triangle' : 'sawtooth';
      const t = now + i * 0.12;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }
}

export const battleAudio = new BattleAudioEngine();
