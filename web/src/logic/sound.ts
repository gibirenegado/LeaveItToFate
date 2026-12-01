export interface OscillatorNodeLike {
  type: OscillatorType;
  frequency: {setValueAtTime(value: number, startTime: number): void};
  connect(destination: unknown): void;
  start(when?: number): void;
  stop(when?: number): void;
}

export interface GainNodeLike {
  gain: {
    setValueAtTime(value: number, startTime: number): void;
    exponentialRampToValueAtTime(value: number, endTime: number): void;
  };
  connect(destination: unknown): void;
}

export interface AudioContextLike {
  readonly currentTime: number;
  readonly state: string;
  readonly destination: unknown;
  resume(): Promise<void>;
  createOscillator(): OscillatorNodeLike;
  createGain(): GainNodeLike;
}

export type AudioContextFactory = () => AudioContextLike | null;

function defaultAudioContextFactory(): AudioContextLike | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    AudioContext?: new () => AudioContextLike;
    webkitAudioContext?: new () => AudioContextLike;
  };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export class SoundEngine {
  private muted: boolean;
  private ctx: AudioContextLike | null = null;
  private readonly factory: AudioContextFactory;

  constructor(muted = false, factory: AudioContextFactory = defaultAudioContextFactory) {
    this.muted = muted;
    this.factory = factory;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  private ensureContext(): AudioContextLike | null {
    if (this.muted) {
      return null;
    }
    if (!this.ctx) {
      this.ctx = this.factory();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    try {
      const start = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + durationSec);
    } catch {
      // Ignore Web Audio errors when blocked or unsupported.
    }
  }

  playTick(): void {
    this.playTone(620, 0.035, 'triangle', 0.08);
  }

  playFlip(): void {
    this.playTone(380, 0.06, 'sine', 0.1);
    this.playTone(540, 0.07, 'sine', 0.08, 0.045);
  }

  playRoll(): void {
    this.playTone(210, 0.05, 'square', 0.05);
    this.playTone(260, 0.05, 'square', 0.05, 0.06);
  }

  playGallop(): void {
    this.playTone(140, 0.045, 'triangle', 0.08, 0);
    this.playTone(175, 0.045, 'triangle', 0.07, 0.065);
  }

  playChime(): void {
    this.playTone(587.33, 0.14, 'sine', 0.11, 0);
    this.playTone(880, 0.22, 'sine', 0.11, 0.09);
  }

  playWin(): void {
    this.playTone(523.25, 0.14, 'triangle', 0.12, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.12, 0.09);
    this.playTone(783.99, 0.24, 'triangle', 0.14, 0.18);
  }
}
