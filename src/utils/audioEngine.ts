import type { AudioPresetId } from '../types/sorryflix';

interface ChordSpec {
  notes: number[];
  durationMs: number;
  wave: OscillatorType;
  brightness: number;
  tempoPulse?: boolean;
}

const PRESET_SCORES: Record<Exclude<AudioPresetId, 'custom_upload'>, ChordSpec[]> = {
  sincere_piano: [
    { notes: [220, 261.63, 329.63, 392], durationMs: 3600, wave: 'triangle', brightness: 680 },
    { notes: [174.61, 220, 261.63, 329.63], durationMs: 3600, wave: 'triangle', brightness: 620 },
    { notes: [196, 246.94, 293.66, 392], durationMs: 3600, wave: 'triangle', brightness: 700 },
    { notes: [164.81, 196, 246.94, 329.63], durationMs: 3600, wave: 'triangle', brightness: 580 },
  ],
  nature_ambient: [
    { notes: [146.83, 220, 293.66, 369.99], durationMs: 4400, wave: 'sine', brightness: 520 },
    { notes: [130.81, 196, 261.63, 329.63], durationMs: 4400, wave: 'sine', brightness: 480 },
    { notes: [164.81, 246.94, 329.63, 392], durationMs: 4400, wave: 'sine', brightness: 540 },
  ],
  written_cello: [
    { notes: [130.81, 196, 261.63, 311.13], durationMs: 4000, wave: 'sawtooth', brightness: 360 },
    { notes: [116.54, 174.61, 233.08, 293.66], durationMs: 4000, wave: 'sawtooth', brightness: 330 },
    { notes: [103.83, 155.56, 207.65, 261.63], durationMs: 4000, wave: 'sawtooth', brightness: 320 },
    { notes: [116.54, 174.61, 233.08, 311.13], durationMs: 4000, wave: 'sawtooth', brightness: 370 },
  ],
  artwork_ethereal: [
    { notes: [196, 293.66, 392, 493.88], durationMs: 4800, wave: 'sine', brightness: 920 },
    { notes: [174.61, 261.63, 329.63, 440], durationMs: 4800, wave: 'sine', brightness: 860 },
    { notes: [164.81, 246.94, 329.63, 392], durationMs: 4800, wave: 'sine', brightness: 800 },
    { notes: [146.83, 220, 293.66, 369.99], durationMs: 4800, wave: 'sine', brightness: 840 },
  ],
  heartfelt_strings: [
    { notes: [174.61, 220, 261.63, 349.23], durationMs: 3800, wave: 'triangle', brightness: 540 },
    { notes: [164.81, 196, 246.94, 329.63], durationMs: 3800, wave: 'triangle', brightness: 510 },
    { notes: [146.83, 174.61, 220, 293.66], durationMs: 3800, wave: 'triangle', brightness: 480 },
    { notes: [196, 246.94, 293.66, 392], durationMs: 3800, wave: 'triangle', brightness: 560 },
  ],
  playful_celesta: [
    { notes: [261.63, 329.63, 392, 493.88], durationMs: 2200, wave: 'sine', brightness: 1200, tempoPulse: true },
    { notes: [293.66, 349.23, 440, 523.25], durationMs: 2200, wave: 'sine', brightness: 1250, tempoPulse: true },
    { notes: [246.94, 329.63, 392, 493.88], durationMs: 2200, wave: 'sine', brightness: 1180, tempoPulse: true },
    { notes: [220, 261.63, 329.63, 440], durationMs: 2200, wave: 'sine', brightness: 1150, tempoPulse: true },
  ],
  reflective_pad: [
    { notes: [146.83, 220, 261.63, 329.63], durationMs: 4600, wave: 'sine', brightness: 440 },
    { notes: [130.81, 196, 246.94, 293.66], durationMs: 4600, wave: 'sine', brightness: 420 },
    { notes: [110, 164.81, 220, 261.63], durationMs: 4600, wave: 'sine', brightness: 400 },
  ],
  finale_orchestral: [
    { notes: [130.81, 196, 261.63, 329.63, 392], durationMs: 4200, wave: 'triangle', brightness: 680 },
    { notes: [146.83, 220, 293.66, 349.23, 440], durationMs: 4200, wave: 'triangle', brightness: 740 },
    { notes: [164.81, 246.94, 329.63, 392, 493.88], durationMs: 4200, wave: 'triangle', brightness: 780 },
    { notes: [174.61, 261.63, 329.63, 392, 523.25], durationMs: 4800, wave: 'triangle', brightness: 820 },
  ],
};

/**
 * Single-channel audio controller ensuring only one soundtrack plays at a time.
 * Supports both uploaded audio files (<audio>) and gentle procedural Web Audio textures.
 */
class SorryflixAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private customAudioEl: HTMLAudioElement | null = null;
  private customObjectUrl: string | null = null;
  private isPlaying = false;
  private muted = false;
  private ducked = false;
  private volume = 0.35;
  private chordIndex = 0;
  private activePreset: AudioPresetId | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.getEffectiveGain();
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getEffectiveGain(): number {
    if (this.muted) return 0;
    const base = Math.max(0, Math.min(1, this.volume));
    return this.ducked ? base * 0.24 : base * 0.28;
  }

  private syncGain(): void {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.getEffectiveGain(), this.ctx.currentTime, 0.25);
    }
    if (this.customAudioEl) {
      this.customAudioEl.muted = this.muted;
      this.customAudioEl.volume = this.ducked
        ? Math.max(0, Math.min(1, this.volume * 0.32))
        : Math.max(0, Math.min(1, this.volume));
    }
  }

  setVolume(val: number): void {
    this.volume = Math.max(0, Math.min(1, val));
    this.syncGain();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncGain();
  }

  setDucked(ducked: boolean): void {
    this.ducked = ducked;
    this.syncGain();
  }

  getState() {
    return {
      isPlaying: this.isPlaying,
      muted: this.muted,
      ducked: this.ducked,
      volume: this.volume,
      activePreset: this.activePreset,
    };
  }

  stop(): void {
    this.isPlaying = false;
    this.activePreset = null;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl.src = '';
      this.customAudioEl = null;
    }
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }
  }

  async playPreset(preset: AudioPresetId, customBlob?: Blob | null, customUrl?: string): Promise<void> {
    this.stop();
    this.activePreset = preset;
    this.isPlaying = true;
    this.chordIndex = 0;

    if (customBlob || customUrl) {
      const audio = new Audio();
      audio.loop = true;
      audio.muted = this.muted;
      audio.volume = this.ducked ? this.volume * 0.32 : this.volume;
      if (customBlob) {
        this.customObjectUrl = URL.createObjectURL(customBlob);
        audio.src = this.customObjectUrl;
      } else if (customUrl) {
        audio.src = customUrl;
      }
      this.customAudioEl = audio;
      try {
        await audio.play();
      } catch {
        this.isPlaying = false;
      }
      return;
    }

    const scoreKey = preset === 'custom_upload' ? 'sincere_piano' : preset;
    const score = PRESET_SCORES[scoreKey] ?? PRESET_SCORES.sincere_piano;

    const ctx = this.ensureContext();
    this.syncGain();

    const triggerChord = () => {
      if (!this.isPlaying || !this.masterGain) return;
      const chord = score[this.chordIndex % score.length];
      this.chordIndex += 1;

      const now = ctx.currentTime;
      const dur = chord.durationMs / 1000;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(chord.brightness, now);
      filter.connect(this.masterGain);

      chord.notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.type = chord.wave;
        osc.frequency.setValueAtTime(freq, now);

        const stagger = chord.tempoPulse ? idx * 0.22 : idx * 0.08;
        const peak = 0.22 / Math.max(2, chord.notes.length * 0.72);
        noteGain.gain.setValueAtTime(0.0001, now + stagger);
        noteGain.gain.exponentialRampToValueAtTime(peak, now + stagger + (chord.tempoPulse ? 0.08 : 0.7));
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.65);

        osc.connect(noteGain);
        noteGain.connect(filter);
        osc.start(now + stagger);
        osc.stop(now + dur + 0.8);
      });

      this.timerId = window.setTimeout(triggerChord, chord.durationMs);
    };

    triggerChord();
  }
}

export const audioEngine = new SorryflixAudioEngine();
