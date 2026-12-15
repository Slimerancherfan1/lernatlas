import { CampfireAmbientId } from '../types/learning';

// Lightweight Web Audio API sound feedback & procedural ambient engine (no external audio assets required)
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  delay = 0,
  gainVal = 0.08
) {
  const ctx = getCtx();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export const soundFx = {
  playClick(enabled: boolean) {
    if (!enabled) return;
    playTone(540, 0.055, 'sine', 0, 0.035);
  },
  playHoverTick(enabled: boolean) {
    if (!enabled) return;
    playTone(680, 0.028, 'sine', 0, 0.015);
  },
  playEquip(enabled: boolean) {
    if (!enabled) return;
    playTone(587.33, 0.08, 'triangle', 0, 0.055);
    playTone(880, 0.14, 'triangle', 0.055, 0.065);
    playTone(1174.66, 0.2, 'sine', 0.11, 0.05);
  },
  playCampfireIgnite(enabled: boolean) {
    if (!enabled) return;
    playTone(220, 0.32, 'sine', 0, 0.05);
    playTone(329.63, 0.34, 'triangle', 0.06, 0.045);
    playTone(440, 0.42, 'sine', 0.14, 0.04);
  },
  playTrophyUnlock(enabled: boolean) {
    if (!enabled) return;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, idx) => playTone(n, 0.28, 'triangle', idx * 0.07, 0.07));
  },
  playCoin(enabled: boolean) {
    if (!enabled) return;
    playTone(987.77, 0.09, 'triangle', 0, 0.06);
    playTone(1318.51, 0.18, 'triangle', 0.065, 0.07);
  },
  playQuestComplete(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.14, 'triangle', 0, 0.065);
    playTone(659.25, 0.14, 'triangle', 0.05, 0.065);
    playTone(783.99, 0.24, 'triangle', 0.1, 0.075);
    playTone(1046.5, 0.3, 'sine', 0.16, 0.06);
  },
  playLevelUp(enabled: boolean) {
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => playTone(n, 0.28, 'triangle', idx * 0.075, 0.08));
  },
  playDiscovery(enabled: boolean) {
    if (!enabled) return;
    playTone(440, 0.14, 'triangle', 0, 0.07);
    playTone(554.37, 0.16, 'triangle', 0.08, 0.07);
    playTone(659.25, 0.24, 'triangle', 0.16, 0.08);
  },
  playXp(enabled: boolean) {
    if (!enabled) return;
    playTone(587.33, 0.1, 'sine', 0, 0.06);
    playTone(880, 0.18, 'sine', 0.07, 0.07);
  },
  playCorrect(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.12, 'triangle', 0, 0.07);
    playTone(659.25, 0.12, 'triangle', 0.08, 0.07);
    playTone(783.99, 0.2, 'triangle', 0.16, 0.08);
  },
  playWrong(enabled: boolean) {
    if (!enabled) return;
    playTone(260, 0.16, 'sawtooth', 0, 0.04);
    playTone(210, 0.22, 'sawtooth', 0.1, 0.04);
  },
  playBossVictory(enabled: boolean) {
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => playTone(n, 0.22, 'triangle', idx * 0.09, 0.08));
  },
  playCompanionHop(enabled: boolean) {
    if (!enabled) return;
    playTone(622.25, 0.08, 'sine', 0, 0.05);
    playTone(830.61, 0.12, 'sine', 0.06, 0.06);
  },
  playCrit(enabled: boolean) {
    if (!enabled) return;
    const notes = [659.25, 880, 1174.66, 1567.98];
    notes.forEach((n, idx) => playTone(n, 0.16, 'triangle', idx * 0.045, 0.075));
  },
  playFocusComplete(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.22, 'sine', 0, 0.07);
    playTone(659.25, 0.24, 'triangle', 0.08, 0.07);
    playTone(783.99, 0.26, 'triangle', 0.16, 0.075);
    playTone(1046.5, 0.42, 'sine', 0.24, 0.08);
  },
  playChestOpen(enabled: boolean) {
    if (!enabled) return;
    playTone(392.0, 0.14, 'triangle', 0, 0.06);
    playTone(523.25, 0.14, 'triangle', 0.09, 0.065);
    playTone(659.25, 0.16, 'triangle', 0.18, 0.07);
    playTone(1046.5, 0.34, 'sine', 0.27, 0.08);
  },
};

// =========================================================================
// Procedural Offline Ambient Sound Engine (Lagerfeuer, Regen, Wind, Lofi)
// =========================================================================

class AmbientSoundEngine {
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private stoppables: Array<{ stop: () => void }> = [];
  private timers: number[] = [];
  private currentMode: CampfireAmbientId = 'silence';

  private createNoiseBuffer(ctx: AudioContext, color: 'brown' | 'pink' | 'white', seconds = 3): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (color === 'white') {
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    if (color === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
      return buffer;
    }

    // Pink noise (Paul Kellet approximation)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  public start(mode: CampfireAmbientId, volume = 0.45) {
    this.stop();
    this.currentMode = mode;
    if (mode === 'silence') return;

    const ctx = getCtx();
    if (!ctx) return;

    const safeVol = Math.max(0, Math.min(1, volume));
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(safeVol * 0.55, ctx.currentTime + 0.45);
    master.connect(ctx.destination);
    this.masterGain = master;
    this.activeNodes.push(master);

    if (mode === 'campfire') {
      const rumbleSrc = ctx.createBufferSource();
      rumbleSrc.buffer = this.createNoiseBuffer(ctx, 'brown', 4);
      rumbleSrc.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(195, ctx.currentTime);

      const rumbleGain = ctx.createGain();
      rumbleGain.gain.setValueAtTime(0.52, ctx.currentTime);

      rumbleSrc.connect(lowpass);
      lowpass.connect(rumbleGain);
      rumbleGain.connect(master);
      rumbleSrc.start();

      this.stoppables.push(rumbleSrc);
      this.activeNodes.push(rumbleSrc, lowpass, rumbleGain);

      // Stochastic fire crackles
      const crackleBuf = this.createNoiseBuffer(ctx, 'white', 0.08);
      const timerId = window.setInterval(() => {
        if (!this.masterGain || this.currentMode !== 'campfire') return;
        if (Math.random() > 0.65) return;
        try {
          const burst = ctx.createBufferSource();
          burst.buffer = crackleBuf;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(1800 + Math.random() * 2400, ctx.currentTime);
          bp.Q.setValueAtTime(2.5, ctx.currentTime);

          const g = ctx.createGain();
          const peak = 0.05 + Math.random() * 0.14;
          const dur = 0.018 + Math.random() * 0.045;
          g.gain.setValueAtTime(0.001, ctx.currentTime);
          g.gain.exponentialRampToValueAtTime(peak, ctx.currentTime + 0.004);
          g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);

          burst.connect(bp);
          bp.connect(g);
          g.connect(this.masterGain);
          burst.start();
          burst.stop(ctx.currentTime + dur + 0.01);
        } catch {
          // ignore transient audio errors
        }
      }, 240);
      this.timers.push(timerId);
    } else if (mode === 'rain') {
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = this.createNoiseBuffer(ctx, 'pink', 4);
      rainSrc.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(980, ctx.currentTime);
      bp.Q.setValueAtTime(0.7, ctx.currentTime);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.14, ctx.currentTime);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(0.08, ctx.currentTime);

      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.62, ctx.currentTime);

      lfo.connect(lfoGain);
      lfoGain.connect(rainGain.gain);
      rainSrc.connect(bp);
      bp.connect(rainGain);
      rainGain.connect(master);

      rainSrc.start();
      lfo.start();
      this.stoppables.push(rainSrc, lfo);
      this.activeNodes.push(rainSrc, bp, lfo, lfoGain, rainGain);
    } else if (mode === 'wind') {
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.createNoiseBuffer(ctx, 'pink', 4);
      windSrc.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(340, ctx.currentTime);
      bp.Q.setValueAtTime(3.2, ctx.currentTime);

      const sweepLfo = ctx.createOscillator();
      sweepLfo.type = 'sine';
      sweepLfo.frequency.setValueAtTime(0.09, ctx.currentTime);
      const sweepGain = ctx.createGain();
      sweepGain.gain.setValueAtTime(140, ctx.currentTime);
      sweepLfo.connect(sweepGain);
      sweepGain.connect(bp.frequency);

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.45, ctx.currentTime);

      // Subtle Hollow-Knight-like distant cavern drone
      const drone = ctx.createOscillator();
      drone.type = 'sine';
      drone.frequency.setValueAtTime(110, ctx.currentTime);
      const droneGain = ctx.createGain();
      droneGain.gain.setValueAtTime(0.06, ctx.currentTime);

      windSrc.connect(bp);
      bp.connect(windGain);
      windGain.connect(master);
      drone.connect(droneGain);
      droneGain.connect(master);

      windSrc.start();
      sweepLfo.start();
      drone.start();
      this.stoppables.push(windSrc, sweepLfo, drone);
      this.activeNodes.push(windSrc, bp, sweepLfo, sweepGain, windGain, drone, droneGain);
    } else if (mode === 'lofi') {
      // Cozy warm Spirit-City lo-fi pad chords + gentle vinyl warmth
      const vinylSrc = ctx.createBufferSource();
      vinylSrc.buffer = this.createNoiseBuffer(ctx, 'pink', 3);
      vinylSrc.loop = true;
      const vinylFilter = ctx.createBiquadFilter();
      vinylFilter.type = 'lowpass';
      vinylFilter.frequency.setValueAtTime(650, ctx.currentTime);
      const vinylGain = ctx.createGain();
      vinylGain.gain.setValueAtTime(0.11, ctx.currentTime);
      vinylSrc.connect(vinylFilter);
      vinylFilter.connect(vinylGain);
      vinylGain.connect(master);
      vinylSrc.start();
      this.stoppables.push(vinylSrc);
      this.activeNodes.push(vinylSrc, vinylFilter, vinylGain);

      const chords: number[][] = [
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 349.23], // G7sus/G
        [164.81, 196.0, 246.94, 293.66], // Em7
      ];
      let chordIdx = 0;

      const playChord = () => {
        if (!this.masterGain || this.currentMode !== 'lofi') return;
        const freqs = chords[chordIdx % chords.length];
        chordIdx += 1;
        const now = ctx.currentTime;
        freqs.forEach((freq) => {
          try {
            const osc = ctx.createOscillator();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(720, now);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.055, now + 0.9);
            g.gain.linearRampToValueAtTime(0.04, now + 3.1);
            g.gain.linearRampToValueAtTime(0.0001, now + 4.3);

            osc.connect(lp);
            lp.connect(g);
            g.connect(this.masterGain!);
            osc.start(now);
            osc.stop(now + 4.4);
          } catch {
            // ignore
          }
        });
      };

      playChord();
      const chordTimer = window.setInterval(playChord, 4200);
      this.timers.push(chordTimer);
    }
  }

  public setVolume(volume: number) {
    const ctx = getCtx();
    if (!ctx || !this.masterGain) return;
    const safeVol = Math.max(0, Math.min(1, volume));
    this.masterGain.gain.setTargetAtTime(safeVol * 0.55, ctx.currentTime, 0.08);
  }

  public stop() {
    this.currentMode = 'silence';
    for (const id of this.timers) {
      window.clearInterval(id);
    }
    this.timers = [];
    for (const s of this.stoppables) {
      try {
        s.stop();
      } catch {
        // already stopped
      }
    }
    this.stoppables = [];
    for (const n of this.activeNodes) {
      try {
        n.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeNodes = [];
    this.masterGain = null;
  }
}

export const ambientSoundEngine = new AmbientSoundEngine();
