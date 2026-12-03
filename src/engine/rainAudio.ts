import type { WeatherMode } from '../types/simulator';

export class RainAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainBodyFilter: BiquadFilterNode | null = null;
  private rainBodyGain: GainNode | null = null;
  private patterFilter: BiquadFilterNode | null = null;
  private patterGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private dripInterval: number | null = null;
  private active = false;
  private indoor = false;
  private currentMode: WeatherMode = 'steady';
  private currentDensity = 1.0;

  public start(
    mode: WeatherMode,
    windX: number,
    volume = 0.85,
    indoor = false,
    rainDensityScale = 1.0
  ) {
    if (this.active) return;
    this.indoor = indoor;
    this.currentMode = mode;
    this.currentDensity = rainDensityScale;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const master = this.ctx.createGain();
    master.gain.value = volume;
    master.connect(this.ctx.destination);
    this.masterGain = master;

    const sampleRate = this.ctx.sampleRate;
    const bufferSize = sampleRate * 4;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = noiseBuffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.153852;
      b3 = 0.86650 * b3 + white * 0.3104856;
      data[i] = (b0 + b1 + b2 + b3 + white * 0.18) * 0.095;
    }
    this.noiseBuffer = noiseBuffer;

    const bodySrc = this.ctx.createBufferSource();
    bodySrc.buffer = noiseBuffer;
    bodySrc.loop = true;

    const bodyFilter = this.ctx.createBiquadFilter();
    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.value = this.getBodyCutoff(mode, rainDensityScale);

    const bodyGain = this.ctx.createGain();
    bodyGain.gain.value = 0.001;
    bodyGain.gain.exponentialRampToValueAtTime(
      this.getBodyVol(mode, rainDensityScale),
      this.ctx.currentTime + 0.35
    );

    bodySrc.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(master);
    bodySrc.start();

    const patterSrc = this.ctx.createBufferSource();
    patterSrc.buffer = noiseBuffer;
    patterSrc.loop = true;
    patterSrc.playbackRate.value = 1.12;

    const patterFilter = this.ctx.createBiquadFilter();
    patterFilter.type = 'bandpass';
    patterFilter.frequency.value = this.getPatterFreq(mode, rainDensityScale);
    patterFilter.Q.value = 0.7;

    const patterGain = this.ctx.createGain();
    patterGain.gain.value = 0.001;
    patterGain.gain.exponentialRampToValueAtTime(
      this.getPatterVol(mode, rainDensityScale),
      this.ctx.currentTime + 0.35
    );

    patterSrc.connect(patterFilter);
    patterFilter.connect(patterGain);
    patterGain.connect(master);
    patterSrc.start();

    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;
    windSrc.playbackRate.value = 0.78;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = this.getWindFreq(windX);
    windFilter.Q.value = 3.2;

    const windGain = this.ctx.createGain();
    windGain.gain.value = this.getWindVol(mode, windX);

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();

    this.rainBodyFilter = bodyFilter;
    this.rainBodyGain = bodyGain;
    this.patterFilter = patterFilter;
    this.patterGain = patterGain;
    this.windFilter = windFilter;
    this.windGain = windGain;
    this.active = true;

    this.dripInterval = window.setInterval(() => {
      if (!this.active) return;
      const m = this.currentMode;
      const baseChance = m === 'drizzle' ? 0.32 : m === 'steady' ? 0.55 : m === 'deluge' ? 0.94 : 0.78;
      const chance = Math.min(0.98, baseChance * (0.65 + this.currentDensity * 0.38));
      if (Math.random() < chance) {
        if (this.indoor) {
          this.playGlassTap();
        } else {
          this.playSoftDrip(Math.random() < 0.28);
        }
      }
    }, 260);
  }

  public updateAtmosphere(
    mode: WeatherMode,
    windX: number,
    volume = 0.85,
    indoor = false,
    rainDensityScale = 1.0
  ) {
    this.indoor = indoor;
    this.currentMode = mode;
    this.currentDensity = rainDensityScale;
    if (!this.active || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(volume, now, 0.12);
    }
    if (this.rainBodyFilter && this.rainBodyGain) {
      this.rainBodyFilter.frequency.setTargetAtTime(
        this.getBodyCutoff(mode, rainDensityScale),
        now,
        0.2
      );
      this.rainBodyGain.gain.setTargetAtTime(
        this.getBodyVol(mode, rainDensityScale),
        now,
        0.2
      );
    }
    if (this.patterFilter && this.patterGain) {
      this.patterFilter.frequency.setTargetAtTime(
        this.getPatterFreq(mode, rainDensityScale),
        now,
        0.2
      );
      this.patterGain.gain.setTargetAtTime(
        this.getPatterVol(mode, rainDensityScale),
        now,
        0.2
      );
    }
    if (this.windFilter && this.windGain) {
      this.windFilter.frequency.setTargetAtTime(this.getWindFreq(windX), now, 0.2);
      this.windGain.gain.setTargetAtTime(this.getWindVol(mode, windX), now, 0.2);
    }
  }

  public playSoftDrip(metallicTin = false) {
    if (!this.active || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    const baseFreq = metallicTin ? 960 + Math.random() * 640 : 480 + Math.random() * 440;
    osc.type = metallicTin ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(
      metallicTin ? baseFreq * 0.92 : baseFreq * 1.42,
      now + 0.045
    );

    const volBoost = Math.min(1.8, 0.7 + this.currentDensity * 0.45);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime((metallicTin ? 0.012 : 0.018) * volBoost, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + (metallicTin ? 0.12 : 0.085));

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playGlassTap() {
    if (!this.active || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    const freq = 1400 + Math.random() * 900;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.025);

    const volBoost = Math.min(1.8, 0.7 + this.currentDensity * 0.45);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.009 * volBoost, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playCoffeeSlurp() {
    if (!this.active || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Gentle warm sipping / slurp breath through bandpass filter
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 1.25;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.6;
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + 0.16);
    filter.frequency.exponentialRampToValueAtTime(780, now + 0.42);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.095, now + 0.07);
    env.gain.linearRampToValueAtTime(0.068, now + 0.24);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.52);

    // Subtle soft ceramic saucer set-down clink after sipping
    const clink = this.ctx.createOscillator();
    const clinkEnv = this.ctx.createGain();
    clink.type = 'triangle';
    clink.frequency.setValueAtTime(1840, now + 0.58);
    clink.frequency.exponentialRampToValueAtTime(1280, now + 0.65);

    clinkEnv.gain.setValueAtTime(0.0001, now + 0.58);
    clinkEnv.gain.linearRampToValueAtTime(0.016, now + 0.59);
    clinkEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    clink.connect(clinkEnv);
    clinkEnv.connect(this.masterGain);
    clink.start(now + 0.58);
    clink.stop(now + 0.74);
  }

  public playThunder(distanceFactor = 1) {
    if (!this.active || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const muffle = this.indoor ? 0.45 : 1.0;

    // Pure realistic thunder crack & deep rolling rumble (no strike-button zap)
    const crackSrc = this.ctx.createBufferSource();
    crackSrc.buffer = this.noiseBuffer;
    const crackFilter = this.ctx.createBiquadFilter();
    crackFilter.type = 'bandpass';
    crackFilter.frequency.setValueAtTime(this.indoor ? 550 : 1450, now);
    crackFilter.frequency.exponentialRampToValueAtTime(160, now + 0.38);

    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(0.001, now);
    crackGain.gain.linearRampToValueAtTime(0.36 * distanceFactor * muffle, now + 0.02);
    crackGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);

    crackSrc.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(this.masterGain);
    crackSrc.start(now);
    crackSrc.stop(now + 0.6);

    const rumbleSrc = this.ctx.createBufferSource();
    rumbleSrc.buffer = this.noiseBuffer;
    rumbleSrc.playbackRate.value = 0.45;

    const rumbleFilter = this.ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.setValueAtTime(this.indoor ? 120 : 190, now);
    rumbleFilter.frequency.exponentialRampToValueAtTime(58, now + 3.5);

    const rumbleGain = this.ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.001, now);
    rumbleGain.gain.linearRampToValueAtTime(0.7 * distanceFactor * (this.indoor ? 0.65 : 1), now + 0.16);
    rumbleGain.gain.linearRampToValueAtTime(0.32 * distanceFactor * (this.indoor ? 0.65 : 1), now + 0.9);
    rumbleGain.gain.linearRampToValueAtTime(0.48 * distanceFactor * (this.indoor ? 0.65 : 1), now + 1.35);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0008, now + 3.9);

    rumbleSrc.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(this.masterGain);
    rumbleSrc.start(now);
    rumbleSrc.stop(now + 4.0);
  }

  /**
   * Long rolling background thunder cracks & distant echoes for default Thunderstorm / Max Deluge mode
   * (distinct from manual targeted lightning strikes).
   */
  public playBackgroundThunder(intensity = 0.78) {
    if (!this.active || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const muffle = this.indoor ? 0.48 : 1.0;

    // Initial distant sky crack
    const crackSrc = this.ctx.createBufferSource();
    crackSrc.buffer = this.noiseBuffer;
    crackSrc.playbackRate.value = 0.85;
    const crackFilter = this.ctx.createBiquadFilter();
    crackFilter.type = 'bandpass';
    crackFilter.frequency.setValueAtTime(this.indoor ? 420 : 880, now);
    crackFilter.frequency.exponentialRampToValueAtTime(110, now + 0.65);

    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(0.001, now);
    crackGain.gain.linearRampToValueAtTime(0.24 * intensity * muffle, now + 0.06);
    crackGain.gain.linearRampToValueAtTime(0.14 * intensity * muffle, now + 0.35);
    crackGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.15);

    crackSrc.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(this.masterGain);
    crackSrc.start(now);
    crackSrc.stop(now + 1.25);

    // Long multi-wave rolling background rumble (up to 6.2s)
    const rumbleSrc = this.ctx.createBufferSource();
    rumbleSrc.buffer = this.noiseBuffer;
    rumbleSrc.playbackRate.value = 0.36;

    const rumbleFilter = this.ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.setValueAtTime(this.indoor ? 115 : 175, now);
    rumbleFilter.frequency.exponentialRampToValueAtTime(48, now + 5.6);

    const rumbleGain = this.ctx.createGain();
    const peak = 0.56 * intensity * (this.indoor ? 0.68 : 1.0);
    rumbleGain.gain.setValueAtTime(0.001, now);
    rumbleGain.gain.linearRampToValueAtTime(peak * 0.72, now + 0.28);
    rumbleGain.gain.linearRampToValueAtTime(peak * 0.35, now + 1.1);
    rumbleGain.gain.linearRampToValueAtTime(peak * 0.92, now + 1.85);
    rumbleGain.gain.linearRampToValueAtTime(peak * 0.42, now + 3.1);
    rumbleGain.gain.linearRampToValueAtTime(peak * 0.55, now + 3.9);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0008, now + 6.1);

    rumbleSrc.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(this.masterGain);
    rumbleSrc.start(now);
    rumbleSrc.stop(now + 6.2);
  }

  public stop() {
    this.active = false;
    if (this.dripInterval !== null) {
      clearInterval(this.dripInterval);
      this.dripInterval = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.rainBodyFilter = null;
      this.rainBodyGain = null;
      this.patterFilter = null;
      this.patterGain = null;
      this.windFilter = null;
      this.windGain = null;
      this.noiseBuffer = null;
    }
  }

  private getBodyVol(mode: WeatherMode, densityScale: number): number {
    const scale = (this.indoor ? 0.55 : 1) * Math.pow(Math.max(0.4, densityScale), 0.85);
    if (mode === 'drizzle') return Math.min(0.85, 0.11 * scale);
    if (mode === 'steady') return Math.min(0.85, 0.24 * scale);
    if (mode === 'heavy') return Math.min(0.88, 0.42 * scale);
    if (mode === 'thunderstorm') return Math.min(0.92, 0.52 * scale);
    return Math.min(0.96, 0.64 * scale);
  }

  private getBodyCutoff(mode: WeatherMode, densityScale: number): number {
    if (this.indoor) return 520 + Math.min(340, densityScale * 120);
    const boost = (densityScale - 1) * 420;
    if (mode === 'drizzle') return Math.max(600, 920 + boost);
    if (mode === 'steady') return Math.max(900, 1550 + boost);
    if (mode === 'heavy') return Math.max(1400, 2400 + boost);
    if (mode === 'thunderstorm') return Math.max(1800, 2950 + boost);
    return Math.max(2200, 3500 + boost);
  }

  private getPatterVol(mode: WeatherMode, densityScale: number): number {
    const scale = (this.indoor ? 0.38 : 1) * Math.pow(Math.max(0.4, densityScale), 0.9);
    if (mode === 'drizzle') return Math.min(0.75, 0.055 * scale);
    if (mode === 'steady') return Math.min(0.75, 0.13 * scale);
    if (mode === 'heavy') return Math.min(0.8, 0.25 * scale);
    if (mode === 'thunderstorm') return Math.min(0.85, 0.33 * scale);
    return Math.min(0.9, 0.42 * scale);
  }

  private getPatterFreq(mode: WeatherMode, densityScale: number): number {
    if (this.indoor) return 1350 + densityScale * 180;
    const shift = (densityScale - 1) * 320;
    if (mode === 'drizzle') return 2800 + shift;
    if (mode === 'steady') return 3300 + shift;
    if (mode === 'heavy') return 3750 + shift;
    if (mode === 'thunderstorm') return 4050 + shift;
    return 4400 + shift;
  }

  private getWindFreq(windX: number): number {
    return (this.indoor ? 160 : 240) + Math.abs(windX) * (this.indoor ? 2.1 : 5.5);
  }

  private getWindVol(mode: WeatherMode, windX: number): number {
    const base = Math.min(1, Math.abs(windX) / 55);
    const stormScale =
      mode === 'deluge' ? 0.26 : mode === 'thunderstorm' ? 0.19 : mode === 'heavy' ? 0.12 : 0.06;
    return (0.008 + base * stormScale) * (this.indoor ? 0.4 : 1);
  }
}
