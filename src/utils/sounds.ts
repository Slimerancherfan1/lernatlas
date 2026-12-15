// Lightweight Web Audio API sound feedback (no external audio assets required)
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
