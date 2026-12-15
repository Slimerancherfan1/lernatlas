import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CloudRain,
  Coffee,
  Eye,
  EyeOff,
  Flame,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Square,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { resolveEquippedKnightGear } from '../data/knightGear';
import { useLearningStore } from '../store/useLearningStore';
import { CampfireAmbientId } from '../types/learning';
import { ambientSoundEngine, soundFx } from '../utils/sounds';
import { KnightAvatar } from './KnightAvatar';
import { ModalPortal } from './ModalPortal';

interface CampfireFocusModalProps {
  onClose: () => void;
}

const SPRINT_PRESETS: { mins: 15 | 25 | 45; label: string; reward: string }[] = [
  { mins: 15, label: '15m Sprint', reward: '+14 XP · +5 M' },
  { mins: 25, label: '25m Pomodoro', reward: '+24 XP · +9 M' },
  { mins: 45, label: '45m Deep-Raid', reward: '+42 XP · +16 M' },
];

const AMBIENT_OPTIONS: {
  id: CampfireAmbientId;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: 'campfire', label: 'Lagerfeuer', icon: <Flame className="h-3.5 w-3.5" /> },
  { id: 'rain', label: 'Regen', icon: <CloudRain className="h-3.5 w-3.5" /> },
  { id: 'wind', label: 'Höhlenwind', icon: <Wind className="h-3.5 w-3.5" /> },
  { id: 'lofi', label: 'Lofi-Wärme', icon: <Music className="h-3.5 w-3.5" /> },
  { id: 'silence', label: 'Stille', icon: <VolumeX className="h-3.5 w-3.5" /> },
];

const CAMPFIRE_EMBERS = [
  { left: '46%', delay: '0s', duration: '4.2s', size: 4 },
  { left: '49%', delay: '1.1s', duration: '3.6s', size: 3 },
  { left: '51%', delay: '0.5s', duration: '4.8s', size: 4.5 },
  { left: '53%', delay: '2.2s', duration: '3.9s', size: 3 },
  { left: '48%', delay: '2.9s', duration: '5.1s', size: 3.5 },
  { left: '52%', delay: '1.7s', duration: '4.4s', size: 2.5 },
];

const RAIN_STREAKS = Array.from({ length: 18 }, (_, i) => ({
  left: `${(i * 6 + 3) % 98}%`,
  delay: `${(i % 7) * 0.24}s`,
  duration: `${1.1 + (i % 4) * 0.22}s`,
}));

export const CampfireFocusModal: React.FC<CampfireFocusModalProps> = ({ onClose }) => {
  const {
    state,
    isDemoMode,
    startFocusSprint,
    togglePauseFocusSprint,
    cancelFocusSprint,
    completeFocusSprint,
    toggleSound,
    setCampfirePreferences,
  } = useLearningStore();

  const [selectedMins, setSelectedMins] = useState<15 | 25 | 45>(25);
  const [sprintTitle, setSprintTitle] = useState('');
  const [remainingSec, setRemainingSec] = useState<number>(0);
  const [zenMode, setZenMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);
  const [breakRemainingSec, setBreakRemainingSec] = useState<number>(0);

  const [ambient, setAmbient] = useState<CampfireAmbientId>(
    state.profile.campfireAmbient ?? 'campfire'
  );
  const [volume, setVolume] = useState<number>(state.profile.campfireVolume ?? 0.45);

  const activeSprint = state.profile.activeFocusSprint ?? null;
  const prevSprintIdRef = useRef<string | null>(activeSprint?.id ?? null);

  const equippedGear = useMemo(
    () => resolveEquippedKnightGear(state.profile),
    [state.profile]
  );

  const openPendenzen = useMemo(
    () => (state.pendenzen ?? []).filter((p) => p.status !== 'done').slice(0, 3),
    [state.pendenzen]
  );

  // Subtle ignite sound on enter
  useEffect(() => {
    soundFx.playCampfireIgnite(state.profile.soundEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Manage procedural ambient audio lifecycle
  useEffect(() => {
    if (!state.profile.soundEnabled || ambient === 'silence') {
      ambientSoundEngine.stop();
    } else {
      ambientSoundEngine.start(ambient, volume);
    }
    return () => {
      ambientSoundEngine.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ambient, state.profile.soundEnabled]);

  useEffect(() => {
    ambientSoundEngine.setVolume(volume);
  }, [volume]);

  // Escape key closes modal (sprint keeps running in background!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Active sprint countdown sync
  useEffect(() => {
    if (prevSprintIdRef.current && !activeSprint) {
      setJustCompleted(true);
    }
    prevSprintIdRef.current = activeSprint?.id ?? null;

    if (!activeSprint) {
      setRemainingSec(0);
      return;
    }
    setJustCompleted(false);
    setBreakRemainingSec(0);

    const calc = () => {
      if (activeSprint.pausedRemainingSec != null) {
        setRemainingSec(activeSprint.pausedRemainingSec);
        return;
      }
      const diff = Math.max(
        0,
        Math.ceil((new Date(activeSprint.endsAt).getTime() - Date.now()) / 1000)
      );
      setRemainingSec(diff);
      if (diff <= 0) {
        completeFocusSprint(false);
      }
    };
    calc();
    const id = window.setInterval(calc, 1000);
    return () => window.clearInterval(id);
  }, [activeSprint, completeFocusSprint]);

  // Optional 5-minute rest break timer
  useEffect(() => {
    if (breakRemainingSec <= 0) return;
    const id = window.setInterval(() => {
      setBreakRemainingSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [breakRemainingSec]);

  const handleSelectAmbient = (next: CampfireAmbientId) => {
    setAmbient(next);
    setCampfirePreferences({ ambient: next });
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    setCampfirePreferences({ volume: nextVol });
  };

  const toggleBrowserFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if browser blocks fullscreen
    }
  };

  const formatMmSs = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  const totalSec = activeSprint ? activeSprint.durationMinutes * 60 : selectedMins * 60;
  const progressPct = activeSprint
    ? Math.min(100, Math.max(0, Math.round(((totalSec - remainingSec) / Math.max(1, totalSec)) * 100)))
    : 0;

  const ringRadius = 62;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (progressPct / 100) * ringCircumference;

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Lagerfeuer-Fokus-Modus"
        className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[#07060a] text-[#f8f3ea]"
      >
        {/* Atmospheric Night Sky & Ambient Weather Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden"
          style={{
            background:
              ambient === 'rain'
                ? 'radial-gradient(ellipse 80% 60% at 50% 72%, rgba(56, 189, 248, 0.12), rgba(7, 8, 14, 0.98) 68%)'
                : ambient === 'wind'
                ? 'radial-gradient(ellipse 80% 60% at 50% 72%, rgba(103, 232, 249, 0.12), rgba(7, 7, 13, 0.98) 68%)'
                : ambient === 'lofi'
                ? 'radial-gradient(ellipse 80% 60% at 50% 72%, rgba(245, 158, 11, 0.18), rgba(10, 7, 12, 0.98) 68%)'
                : 'radial-gradient(ellipse 80% 60% at 50% 72%, rgba(225, 29, 72, 0.16), rgba(9, 7, 11, 0.98) 68%)',
          }}
        >
          {/* Rain streaks when rain ambient is active */}
          {ambient === 'rain' &&
            RAIN_STREAKS.map((r, idx) => (
              <span
                key={idx}
                className="animate-rain-fall absolute -top-8 h-14 w-[1.5px] rounded-full bg-sky-200/35"
                style={{ left: r.left, animationDelay: r.delay, animationDuration: r.duration }}
              />
            ))}

          {/* Rising campfire embers */}
          {CAMPFIRE_EMBERS.map((e, idx) => (
            <span
              key={idx}
              className="animate-ember-rise absolute bottom-28 rounded-full bg-amber-400"
              style={{
                left: e.left,
                width: `${e.size}px`,
                height: `${e.size}px`,
                animationDelay: e.delay,
                animationDuration: e.duration,
                boxShadow: '0 0 10px rgba(251, 191, 36, 0.85)',
              }}
            />
          ))}
        </div>

        {/* Top Bar */}
        <div className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 pt-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/40 bg-rose-950/60 text-amber-300 shadow-sm">
              <Flame className="animate-flame h-4 w-4" />
            </span>
            {!zenMode && (
              <div>
                <div className="font-rpg text-sm font-bold tracking-wide text-amber-100 sm:text-base">
                  Lagerfeuer-Fokus
                </div>
                <div className="text-[11px] text-amber-200/70">
                  Ruhiger Deep-Work-Raum · {state.profile.focusSprintsCompleted ?? 0} Sprints vollendet
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setZenMode((v) => !v)}
              title={zenMode ? 'Steuerung einblenden' : 'Zen-Modus (Ablenkung ausblenden)'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-black/50 px-3 py-2 text-xs font-bold text-amber-100 transition hover:border-amber-400/70 hover:bg-amber-500/15"
            >
              {zenMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{zenMode ? 'Steuerung' : 'Zen-Modus'}</span>
            </button>
            <button
              type="button"
              onClick={() => void toggleBrowserFullscreen()}
              title={isFullscreen ? 'Vollbild verlassen' : 'Browser-Vollbild'}
              className="rounded-xl border border-amber-400/30 bg-black/50 p-2 text-amber-100 transition hover:border-amber-400/70 hover:bg-amber-500/15"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Lagerfeuer verlassen (aktiver Sprint läuft weiter)"
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-950/60 px-3 py-2 text-xs font-extrabold text-rose-100 transition hover:bg-rose-900/70"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Schliessen</span>
            </button>
          </div>
        </div>

        {/* Center: Campfire Scene + Timer */}
        <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-6 px-4 py-4">
          {/* Interactive Timer Ring / Status */}
          <div className="flex flex-col items-center text-center">
            {activeSprint ? (
              <div className="flex flex-col items-center">
                <div className="relative flex h-40 w-40 items-center justify-center">
                  <svg className="h-40 w-40 -rotate-90" viewBox="0 0 144 144">
                    <circle
                      cx="72"
                      cy="72"
                      r={ringRadius}
                      fill="none"
                      stroke="rgba(251, 191, 36, 0.14)"
                      strokeWidth="6"
                    />
                    <circle
                      cx="72"
                      cy="72"
                      r={ringRadius}
                      fill="none"
                      stroke="url(#campfireRingGrad)"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-all duration-500"
                    />
                    <defs>
                      <linearGradient id="campfireRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#f43f5e" />
                        <stop offset="100%" stopColor="#fbbf24" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono-code text-3xl font-black tracking-tight text-amber-100">
                      {formatMmSs(remainingSec)}
                    </span>
                    <span className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-300/80">
                      {activeSprint.pausedRemainingSec != null ? 'Pausiert' : `${progressPct}%`}
                    </span>
                  </div>
                </div>
                <h2 className="mt-2 font-display text-lg font-extrabold text-white">
                  {activeSprint.title}
                </h2>
                {!zenMode && (
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={togglePauseFocusSprint}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-black/50 px-3.5 py-2 text-xs font-extrabold text-amber-100 transition hover:bg-amber-500/20"
                    >
                      {activeSprint.pausedRemainingSec != null ? (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          <span>Weiter</span>
                        </>
                      ) : (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          <span>Pause</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={cancelFocusSprint}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/40 px-3.5 py-2 text-xs font-extrabold text-rose-200 transition hover:bg-rose-900/50"
                    >
                      <Square className="h-3.5 w-3.5" />
                      <span>Abbrechen</span>
                    </button>
                    {isDemoMode && (
                      <button
                        type="button"
                        onClick={() => completeFocusSprint(true)}
                        className="game-btn-gold inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold"
                      >
                        <Zap className="h-3.5 w-3.5" />
                        <span>Demo: Sofort abschliessen</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : breakRemainingSec > 0 ? (
              <div className="rpg-frame rounded-3xl bg-black/55 px-7 py-5 text-center backdrop-blur-md">
                <div className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-300">
                  Lagerfeuer-Rast · Kurze Pause
                </div>
                <div className="mt-1 font-mono-code text-4xl font-black text-amber-100">
                  {formatMmSs(breakRemainingSec)}
                </div>
                <p className="mt-1 text-xs text-amber-200/75">
                  Atme tief durch, trink einen Schluck Wasser und lass den Stoff setzen.
                </p>
                <button
                  type="button"
                  onClick={() => setBreakRemainingSec(0)}
                  className="mt-3 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-1.5 text-xs font-bold text-amber-100 hover:bg-amber-500/25"
                >
                  Rast beenden
                </button>
              </div>
            ) : (
              <div className="w-full max-w-xl space-y-3">
                {justCompleted && (
                  <div className="rounded-2xl border border-emerald-400/45 bg-emerald-950/45 px-4 py-3 text-center">
                    <div className="text-xs font-extrabold text-emerald-200">
                      Fokus-Quest am Lagerfeuer vollendet! XP und Münzen wurden gutgeschrieben.
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setJustCompleted(false);
                        setBreakRemainingSec(5 * 60);
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-xs font-extrabold text-emerald-100 hover:bg-emerald-500/30"
                    >
                      <Coffee className="h-3.5 w-3.5" />
                      <span>5 Min. Lagerfeuer-Rast starten</span>
                    </button>
                  </div>
                )}

                {!zenMode && (
                  <div className="rpg-frame rounded-3xl bg-black/55 p-4 backdrop-blur-md sm:p-5">
                    <div className="grid grid-cols-3 gap-2">
                      {SPRINT_PRESETS.map((p) => {
                        const active = selectedMins === p.mins;
                        return (
                          <button
                            key={p.mins}
                            type="button"
                            onClick={() => setSelectedMins(p.mins)}
                            className={`rounded-2xl border p-2.5 text-left transition ${
                              active
                                ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                                : 'border-amber-500/20 bg-white/5 text-slate-300 hover:border-amber-400/50'
                            }`}
                          >
                            <div className="text-xs font-extrabold text-white">{p.label}</div>
                            <div className="mt-0.5 font-mono-code text-[11px] font-bold text-amber-300">
                              {p.reward}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={sprintTitle}
                        onChange={(e) => setSprintTitle(e.target.value)}
                        placeholder="Dein Fokus-Ziel am Feuer (z. B. Mindmap Linguistik)"
                        className="min-w-[200px] flex-1 rounded-xl border border-amber-500/30 bg-black/60 px-3.5 py-2 text-xs text-amber-50 placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          startFocusSprint(selectedMins, sprintTitle);
                          setSprintTitle('');
                        }}
                        className="game-btn-crimson inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Am Feuer fokussieren</span>
                      </button>
                    </div>

                    {openPendenzen.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-left">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300/70">
                          Schnellwahl:
                        </span>
                        {openPendenzen.map((pend) => (
                          <button
                            key={pend.id}
                            type="button"
                            onClick={() => setSprintTitle(pend.title)}
                            className="rounded-lg border border-amber-500/25 bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-amber-100/90 transition hover:border-amber-400/60 hover:bg-amber-500/15"
                          >
                            {pend.title}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Hollow Knight / Spirit City Campfire Illustration */}
          <div className="relative flex w-full max-w-3xl items-end justify-center pt-2">
            {/* Warm Firelight Floor Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 h-28 w-[85%] rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(251, 146, 60, 0.34), rgba(190, 18, 60, 0.14) 55%, transparent 80%)',
              }}
            />

            <div className="relative flex items-end justify-center gap-3 sm:gap-8">
              {/* Knight resting at campfire */}
              <div className="relative -mb-2">
                <KnightAvatar
                  equippedGear={equippedGear}
                  heroClass={state.profile.heroClass}
                  size="campfire"
                  pose="campfire"
                  showAura={false}
                />
              </div>

              {/* Animated SVG Campfire */}
              <svg
                viewBox="0 0 140 130"
                className="h-32 w-32 shrink-0 sm:h-40 sm:w-40"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="fireHalo" cx="50%" cy="62%" r="50%">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.55" />
                    <stop offset="55%" stopColor="#e11d48" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#09080c" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="70" cy="78" r="56" fill="url(#fireHalo)" />
                {/* Stone ring */}
                <ellipse cx="38" cy="112" rx="12" ry="7" fill="#292524" stroke="#44403c" />
                <ellipse cx="102" cy="112" rx="12" ry="7" fill="#292524" stroke="#44403c" />
                <ellipse cx="70" cy="118" rx="16" ry="7" fill="#1c1917" stroke="#44403c" />
                {/* Crossed logs */}
                <rect x="34" y="102" width="72" height="11" rx="5" fill="#451a03" transform="rotate(-10 70 108)" />
                <rect x="36" y="101" width="68" height="11" rx="5" fill="#78350f" transform="rotate(11 70 107)" />
                {/* Outer Crimson Flame */}
                <path
                  d="M70 24 C86 48, 102 68, 94 94 C88 106, 52 106, 46 94 C38 68, 54 48, 70 24 Z"
                  fill="#e11d48"
                  className="animate-flame"
                />
                {/* Mid Amber Flame */}
                <path
                  d="M70 38 C82 58, 90 74, 84 94 C80 102, 60 102, 56 94 C50 74, 58 58, 70 38 Z"
                  fill="#f59e0b"
                  className="animate-flame"
                />
                {/* Inner Gold Core */}
                <path
                  d="M70 58 C77 72, 80 84, 76 94 C73 99, 67 99, 64 94 C60 84, 63 72, 70 58 Z"
                  fill="#fef08a"
                  className="animate-flame"
                />
              </svg>

              {/* Cozy curled-up Fynn the Fox */}
              <svg
                viewBox="0 0 110 100"
                className="hidden h-24 w-24 shrink-0 sm:block sm:h-28 sm:w-28"
                aria-hidden="true"
              >
                <ellipse cx="55" cy="86" rx="34" ry="8" fill="#000" opacity="0.45" />
                {/* Curled Fox body */}
                <ellipse cx="55" cy="72" rx="28" ry="16" fill="#ea580c" stroke="#fdba74" strokeWidth="1.5" />
                {/* Fluffy tail */}
                <path d="M76 74 C96 72, 98 54, 84 54 C76 54, 72 64, 68 72 Z" fill="#f97316" />
                <path d="M88 56 C94 55, 95 62, 88 64 Z" fill="#fef3c7" />
                {/* Sleeping head */}
                <circle cx="40" cy="63" r="14" fill="#f97316" />
                <polygon points="31,52 34,38 42,50" fill="#ea580c" />
                <polygon points="43,50 51,39 52,53" fill="#ea580c" />
                <path d="M33 65 Q37 68 41 65" fill="none" stroke="#1c1917" strokeWidth="2" strokeLinecap="round" />
                <circle cx="31" cy="69" r="2.2" fill="#1c1917" />
              </svg>
            </div>
          </div>
        </div>

        {/* Bottom Ambient Sound Bar */}
        {!zenMode && (
          <div className="relative z-10 border-t border-amber-500/20 bg-black/75 backdrop-blur-md">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <div className="flex flex-wrap items-center gap-1.5">
                {AMBIENT_OPTIONS.map((opt) => {
                  const active = ambient === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectAmbient(opt.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'border-amber-400 bg-amber-500/20 text-amber-100 shadow-xs'
                          : 'border-amber-500/20 bg-white/5 text-slate-300 hover:border-amber-400/50 hover:text-white'
                      }`}
                    >
                      {opt.icon}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3">
                {!state.profile.soundEnabled && ambient !== 'silence' && (
                  <button
                    type="button"
                    onClick={toggleSound}
                    className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-500/30"
                  >
                    Audio global einschalten
                  </button>
                )}
                <div className="flex items-center gap-2">
                  <Volume2 className="h-4 w-4 text-amber-300" />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(volume * 100)}
                    onChange={(e) => handleVolumeChange(Number(e.target.value) / 100)}
                    aria-label="Ambient-Lautstärke"
                    className="w-24 accent-amber-400"
                  />
                  <span className="w-8 font-mono-code text-[11px] text-amber-200">
                    {Math.round(volume * 100)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModalPortal>
  );
};
