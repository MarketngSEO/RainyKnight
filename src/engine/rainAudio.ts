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

  public start(mode: WeatherMode, windX: number, volume = 0.85, indoor = false) {
    if (this.active) return;
    this.indoor = indoor;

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
    bodyFilter.frequency.value = this.getBodyCutoff(mode);

    const bodyGain = this.ctx.createGain();
    bodyGain.gain.value = 0.001;
    bodyGain.gain.exponentialRampToValueAtTime(this.getBodyVol(mode), this.ctx.currentTime + 0.35);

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
    patterFilter.frequency.value = this.getPatterFreq(mode);
    patterFilter.Q.value = 0.7;

    const patterGain = this.ctx.createGain();
    patterGain.gain.value = 0.001;
    patterGain.gain.exponentialRampToValueAtTime(
      this.getPatterVol(mode),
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
      const chance = mode === 'drizzle' ? 0.35 : mode === 'steady' ? 0.55 : 0.75;
      if (Math.random() < chance) {
        if (this.indoor) {
          this.playGlassTap();
        } else {
          this.playSoftDrip(Math.random() < 0.25);
        }
      }
    }, 340);
  }

  public updateAtmosphere(mode: WeatherMode, windX: number, volume = 0.85, indoor = false) {
    this.indoor = indoor;
    if (!this.active || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(volume, now, 0.15);
    }
    if (this.rainBodyFilter && this.rainBodyGain) {
      this.rainBodyFilter.frequency.setTargetAtTime(this.getBodyCutoff(mode), now, 0.3);
      this.rainBodyGain.gain.setTargetAtTime(this.getBodyVol(mode), now, 0.3);
    }
    if (this.patterFilter && this.patterGain) {
      this.patterFilter.frequency.setTargetAtTime(this.getPatterFreq(mode), now, 0.3);
      this.patterGain.gain.setTargetAtTime(this.getPatterVol(mode), now, 0.3);
    }
    if (this.windFilter && this.windGain) {
      this.windFilter.frequency.setTargetAtTime(this.getWindFreq(windX), now, 0.25);
      this.windGain.gain.setTargetAtTime(this.getWindVol(mode, windX), now, 0.25);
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

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(metallicTin ? 0.011 : 0.017, now + 0.008);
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

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.009, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playThunder(distanceFactor = 1) {
    if (!this.active || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const muffle = this.indoor ? 0.45 : 1.0;

    const crackSrc = this.ctx.createBufferSource();
    crackSrc.buffer = this.noiseBuffer;
    const crackFilter = this.ctx.createBiquadFilter();
    crackFilter.type = 'bandpass';
    crackFilter.frequency.setValueAtTime(this.indoor ? 550 : 1400, now);
    crackFilter.frequency.exponentialRampToValueAtTime(160, now + 0.38);

    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(0.001, now);
    crackGain.gain.linearRampToValueAtTime(0.32 * distanceFactor * muffle, now + 0.02);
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
    rumbleFilter.frequency.setValueAtTime(this.indoor ? 120 : 180, now);
    rumbleFilter.frequency.exponentialRampToValueAtTime(60, now + 3.4);

    const rumbleGain = this.ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.001, now);
    rumbleGain.gain.linearRampToValueAtTime(0.65 * distanceFactor * (this.indoor ? 0.65 : 1), now + 0.16);
    rumbleGain.gain.linearRampToValueAtTime(0.28 * distanceFactor * (this.indoor ? 0.65 : 1), now + 0.9);
    rumbleGain.gain.linearRampToValueAtTime(0.42 * distanceFactor * (this.indoor ? 0.65 : 1), now + 1.35);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0008, now + 3.8);

    rumbleSrc.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(this.masterGain);
    rumbleSrc.start(now);
    rumbleSrc.stop(now + 3.9);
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

  private getBodyVol(mode: WeatherMode): number {
    const scale = this.indoor ? 0.55 : 1;
    if (mode === 'drizzle') return 0.12 * scale;
    if (mode === 'steady') return 0.24 * scale;
    if (mode === 'heavy') return 0.36 * scale;
    return 0.44 * scale;
  }

  private getBodyCutoff(mode: WeatherMode): number {
    if (this.indoor) return 580; // Cozy muffled sound behind glass wall!
    if (mode === 'drizzle') return 950;
    if (mode === 'steady') return 1550;
    if (mode === 'heavy') return 2250;
    return 2650;
  }

  private getPatterVol(mode: WeatherMode): number {
    const scale = this.indoor ? 0.38 : 1;
    if (mode === 'drizzle') return 0.06 * scale;
    if (mode === 'steady') return 0.13 * scale;
    if (mode === 'heavy') return 0.22 * scale;
    return 0.27 * scale;
  }

  private getPatterFreq(mode: WeatherMode): number {
    if (this.indoor) return 1450;
    if (mode === 'drizzle') return 2900;
    if (mode === 'steady') return 3300;
    return 3700;
  }

  private getWindFreq(windX: number): number {
    return (this.indoor ? 160 : 240) + Math.abs(windX) * (this.indoor ? 2.1 : 5.2);
  }

  private getWindVol(mode: WeatherMode, windX: number): number {
    const base = Math.min(1, Math.abs(windX) / 55);
    const stormScale = mode === 'thunderstorm' ? 0.16 : mode === 'heavy' ? 0.11 : 0.06;
    return (0.008 + base * stormScale) * (this.indoor ? 0.4 : 1);
  }
}
