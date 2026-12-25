import { AmbientSoundId } from '@/types';

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private stopCurrentNodes: (() => void) | null = null;
  private currentSound: AmbientSoundId | null = null;
  private playing = false;
  private volume = 0.45;
  private loop = true;
  private loopTimeout: number | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private createNoiseBuffer(
    ctx: AudioContext,
    seconds = 3,
    color: 'white' | 'pink' | 'brown' = 'white'
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    if (color === 'white') {
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * 0.45;
      }
    } else if (color === 'pink') {
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0,
        b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 1.8;
      }
    }

    return buffer;
  }

  public play(soundId: AmbientSoundId, volume: number, loop = true, onAutoStop?: () => void): void {
    this.stop();
    const ctx = this.ensureContext();
    this.volume = volume;
    this.loop = loop;
    this.currentSound = soundId;
    this.playing = true;

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.08);
    }

    const cleanups: Array<() => void> = [];
    const destination = this.masterGain!;

    const startLoopNoise = (
      color: 'white' | 'pink' | 'brown',
      filterType: BiquadFilterType,
      freq: number,
      q = 0.7
    ) => {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 4, color);
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;
      filter.Q.value = q;

      source.connect(filter);
      filter.connect(destination);
      source.start();
      cleanups.push(() => {
        try {
          source.stop();
          source.disconnect();
          filter.disconnect();
        } catch {
          // ignore already stopped
        }
      });
      return { filter };
    };

    if (soundId === 'rain') {
      startLoopNoise('pink', 'bandpass', 1100, 0.45);
      startLoopNoise('brown', 'lowpass', 420, 0.7);
    } else if (soundId === 'whiteNoise') {
      startLoopNoise('white', 'lowpass', 3800, 0.5);
    } else if (soundId === 'ocean') {
      const { filter } = startLoopNoise('brown', 'lowpass', 500, 0.8);
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      cleanups.push(() => {
        try {
          lfo.stop();
          lfo.disconnect();
          lfoGain.disconnect();
        } catch {
          // ignore
        }
      });
    } else if (soundId === 'forest') {
      startLoopNoise('pink', 'bandpass', 650, 0.6);
      const chirpInterval = window.setInterval(() => {
        if (!this.playing || !this.ctx || !this.masterGain) return;
        if (Math.random() > 0.55) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const now = this.ctx.currentTime;
        const baseFreq = 1800 + Math.random() * 1400;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.28, now + 0.08);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, now + 0.16);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.06, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.2);
      }, 1900);
      cleanups.push(() => window.clearInterval(chirpInterval));
    } else if (soundId === 'cafe') {
      startLoopNoise('brown', 'lowpass', 360, 0.9);
      startLoopNoise('pink', 'bandpass', 850, 1.2);
    } else if (soundId === 'fireplace') {
      startLoopNoise('brown', 'lowpass', 280, 0.8);
      const crackleInterval = window.setInterval(() => {
        if (!this.playing || !this.ctx || !this.masterGain) return;
        if (Math.random() > 0.72) return;
        const buf = this.createNoiseBuffer(this.ctx, 0.04, 'white');
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1800 + Math.random() * 1600;
        const g = this.ctx.createGain();
        const now = this.ctx.currentTime;
        g.gain.setValueAtTime(0.14 * Math.random() + 0.03, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        src.connect(hp);
        hp.connect(g);
        g.connect(this.masterGain);
        src.start(now);
      }, 160);
      cleanups.push(() => window.clearInterval(crackleInterval));
    } else if (soundId === 'keyboard') {
      const keyInterval = window.setInterval(() => {
        if (!this.playing || !this.ctx || !this.masterGain) return;
        if (Math.random() > 0.76) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const pitch = 240 + Math.random() * 160;
        osc.frequency.setValueAtTime(pitch, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.028);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.035);
      }, 145);
      cleanups.push(() => window.clearInterval(keyInterval));
    }

    if (!this.loop) {
      this.loopTimeout = window.setTimeout(() => {
        this.stop();
        onAutoStop?.();
      }, 120_000);
    }

    this.stopCurrentNodes = () => {
      cleanups.forEach((fn) => fn());
    };
  }

  public setVolume(volume: number): void {
    this.volume = volume;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.05);
    }
  }

  public stop(): void {
    this.playing = false;
    if (this.loopTimeout !== null) {
      window.clearTimeout(this.loopTimeout);
      this.loopTimeout = null;
    }
    if (this.stopCurrentNodes) {
      this.stopCurrentNodes();
      this.stopCurrentNodes = null;
    }
  }

  public playCompletionChime(): void {
    try {
      const ctx = this.ensureContext();
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const now = ctx.currentTime + idx * 0.12;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.58);
      });
    } catch {
      // Audio playback blocked before user gesture
    }
  }

  public getIsPlaying(): boolean {
    return this.playing;
  }

  public getCurrentSound(): AmbientSoundId | null {
    return this.currentSound;
  }
}

export const soundEngine = new AmbientSoundEngine();
