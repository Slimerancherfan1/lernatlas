import React, { useEffect, useRef, useState } from 'react';
import { Check, Coins, Crown, Sparkles, Timer, Trophy, X } from 'lucide-react';
import { useLearningStore } from '../store/useLearningStore';
import { soundFx } from '../utils/sounds';
import { ModalPortal } from './ModalPortal';

interface ParticleBurst {
  id: string;
  particles: Array<{
    tx: string;
    ty: string;
    rot: string;
    color: string;
    size: number;
    delay: number;
  }>;
}

const BURST_COLORS = ['#7c3aed', '#fbbf24', '#f59e0b', '#a855f7', '#fde047', '#10b981'];

function createBurstParticles(count = 16) {
  return Array.from({ length: count }, (_, idx) => {
    const angle = (Math.PI * 2 * idx) / count + (Math.random() * 0.35 - 0.17);
    const dist = 48 + Math.random() * 78;
    return {
      tx: `${Math.round(Math.cos(angle) * dist)}px`,
      ty: `${Math.round(Math.sin(angle) * dist - 14)}px`,
      rot: `${Math.round(Math.random() * 320 - 160)}deg`,
      color: BURST_COLORS[idx % BURST_COLORS.length],
      size: 6 + (idx % 3) * 2,
      delay: (idx % 4) * 25,
    };
  });
}

export const GameJuiceOverlay: React.FC = () => {
  const { state, toasts, dismissToast, clearActiveRewardTimer } = useLearningStore();
  const seenToastIdsRef = useRef<Set<string>>(new Set());
  const [bursts, setBursts] = useState<ParticleBurst[]>([]);
  const [levelUpBanner, setLevelUpBanner] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [timerFinishedTitle, setTimerFinishedTitle] = useState<string | null>(null);

  const activeTimer = state.profile.activeRewardTimer ?? null;

  useEffect(() => {
    if (!activeTimer) {
      setRemainingSeconds(null);
      return;
    }

    const updateRemaining = () => {
      const diffSec = Math.max(
        0,
        Math.ceil((new Date(activeTimer.endsAt).getTime() - Date.now()) / 1000)
      );
      setRemainingSeconds(diffSec);
      if (diffSec <= 0) {
        soundFx.playQuestComplete(state.profile.soundEnabled);
        setTimerFinishedTitle(activeTimer.title);
        clearActiveRewardTimer();
      }
    };

    updateRemaining();
    const interval = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(interval);
  }, [activeTimer, clearActiveRewardTimer, state.profile.soundEnabled]);

  useEffect(() => {
    for (const t of toasts) {
      if (seenToastIdsRef.current.has(t.id)) continue;
      seenToastIdsRef.current.add(t.id);

      if (t.amount > 0 || (t.coins && t.coins > 0) || t.leveledUp) {
        const burstId = `burst-${t.id}`;
        setBursts((prev) => [
          ...prev.slice(-2),
          { id: burstId, particles: createBurstParticles(t.leveledUp ? 22 : 14) },
        ]);
        window.setTimeout(() => {
          setBursts((prev) => prev.filter((b) => b.id !== burstId));
        }, 1050);
      }

      if (t.leveledUp) {
        setLevelUpBanner(t.leveledUp);
      }
    }
  }, [toasts]);

  return (
    <>
      {/* Reward Toasts + Particle Bursts (Top-Right, below sticky header) */}
      <div
        style={{ top: 'calc(var(--cockpit-header-height, 72px) + 12px)' }}
        className="pointer-events-none fixed right-4 z-50 flex flex-col items-end gap-2.5"
      >
        {bursts.map((burst) => (
          <div
            key={burst.id}
            className="pointer-events-none absolute top-4 right-14 h-0 w-0"
            aria-hidden="true"
          >
            {burst.particles.map((p, i) => (
              <span
                key={i}
                className="animate-confetti-piece absolute block rounded-sm"
                style={
                  {
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    backgroundColor: p.color,
                    animationDelay: `${p.delay}ms`,
                    '--tx': p.tx,
                    '--ty': p.ty,
                    '--rot': p.rot,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        ))}

        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-card-pop pointer-events-auto flex max-w-xs items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-md ${
              t.isCrit
                ? 'border-2 border-amber-400 bg-gradient-to-r from-amber-50 via-white to-violet-50 shadow-amber-500/25 dark:border-amber-300 dark:from-[#2e1e0f]/95 dark:via-[#22163b]/95 dark:to-[#1d1436]/95'
                : 'border-amber-300/90 bg-white/95 shadow-violet-900/15 dark:border-amber-400/50 dark:bg-[#1d1436]/95 dark:shadow-black/50'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-amber-500 text-white shadow-md">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="text-xs">
                {t.isCrit && (
                  <div className="mb-1 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-950">
                    ⚡ KRITISCHER TREFFER!
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-1.5 font-extrabold text-violet-800 dark:text-amber-200">
                  {t.amount > 0 && (
                    <span className="rounded-md bg-violet-100 px-1.5 py-0.5 text-violet-700 dark:bg-violet-500/25 dark:text-violet-200">
                      +{t.amount} XP
                    </span>
                  )}
                  {(t.coins ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200">
                      <Coins className="h-3 w-3 text-amber-500" />+{t.coins}
                    </span>
                  )}
                  {(t.wisdomSparks ?? 0) > 0 && (
                    <span className="rounded-md bg-purple-100 px-1.5 py-0.5 text-purple-800 dark:bg-purple-500/25 dark:text-purple-200">
                      +{t.wisdomSparks} ✨
                    </span>
                  )}
                  {(t.skillPoints ?? 0) > 0 && (
                    <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200">
                      +{t.skillPoints} SP
                    </span>
                  )}
                  {(t.streakShields ?? 0) > 0 && (
                    <span className="rounded-md bg-sky-100 px-1.5 py-0.5 text-sky-800 dark:bg-sky-500/25 dark:text-sky-200">
                      +{t.streakShields} 🛡️
                    </span>
                  )}
                  {(t.comboCount ?? 0) >= 3 && (
                    <span className="rounded-md bg-fuchsia-100 px-1.5 py-0.5 text-fuchsia-800 dark:bg-fuchsia-500/25 dark:text-fuchsia-200">
                      🔥 ×{t.comboCount}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 font-medium text-slate-700 dark:text-violet-100/90">
                  {t.label}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Hinweis schliessen"
              className="rounded-lg p-1 text-slate-400 transition hover:bg-violet-100 hover:text-violet-800 dark:hover:bg-violet-500/20 dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Floating Active Real-Life Reward Timer Pill (Bottom-Left) */}
      {activeTimer && remainingSeconds !== null && remainingSeconds > 0 && (
        <div className="pointer-events-auto fixed bottom-4 left-4 z-40 flex items-center gap-3 rounded-2xl border border-emerald-300/90 bg-white/95 px-3.5 py-2.5 shadow-xl shadow-emerald-900/15 backdrop-blur-md dark:border-emerald-400/50 dark:bg-[#161c2e]/95 dark:shadow-black/50 sm:bottom-6 sm:left-6">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-base text-white shadow-xs">
            <span aria-hidden="true">{activeTimer.icon}</span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <Timer className="h-3 w-3 animate-pulse" />
              <span>Genuss-Timer läuft</span>
            </div>
            <div className="max-w-[170px] truncate text-xs font-extrabold text-slate-900 dark:text-white">
              {activeTimer.title}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-100 px-2.5 py-1 font-mono-code text-sm font-black text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200">
            {String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:
            {String(remainingSeconds % 60).padStart(2, '0')}
          </div>
          <button
            type="button"
            onClick={clearActiveRewardTimer}
            title="Timer beenden"
            aria-label="Timer beenden"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-500/20 dark:hover:text-rose-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {timerFinishedTitle && (
        <div className="pointer-events-auto fixed bottom-4 left-4 z-40 flex max-w-xs items-center gap-3 rounded-2xl border-2 border-amber-300 bg-white/96 px-4 py-3 shadow-2xl backdrop-blur-md dark:border-amber-400/60 dark:bg-[#19122d]/96 sm:bottom-6 sm:left-6">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-emerald-500 text-white">
            <Check className="h-5 w-5" />
          </div>
          <div className="text-xs">
            <div className="font-extrabold text-amber-800 dark:text-amber-300">
              Auszeit beendet!
            </div>
            <div className="font-medium text-slate-700 dark:text-violet-100">
              {timerFinishedTitle} — bereit für die nächste Etappe?
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTimerFinishedTitle(null)}
            aria-label="Hinweis schliessen"
            className="rounded-lg p-1 text-slate-400 hover:bg-violet-100 hover:text-slate-700 dark:hover:bg-violet-500/20"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Epic Level-Up Celebration Modal */}
      {levelUpBanner !== null && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-violet-950/45 p-4 backdrop-blur-sm"
            onClick={() => setLevelUpBanner(null)}
          >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-level-up relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-amber-300 bg-white p-7 text-center shadow-2xl shadow-violet-950/35 dark:border-amber-400/70 dark:bg-[#19122d]"
          >
            <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-gradient-to-br from-violet-500/25 via-amber-400/30 to-transparent blur-2xl" />

            <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-600 via-purple-600 to-amber-500 text-white shadow-xl shadow-violet-600/35">
              <Crown className="h-10 w-10 text-amber-200" />
              <span className="animate-pulse-ring pointer-events-none absolute -inset-2 rounded-3xl border-2 border-amber-400" />
            </div>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200">
              <Trophy className="h-3.5 w-3.5" />
              <span>Level Up!</span>
            </div>

            <h2 className="mt-3 font-display text-3xl font-black tracking-tight text-violet-950 dark:text-white">
              Level {levelUpBanner} erreicht!
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-violet-200">
              Du hast einen neuen Rang erklommen und <strong>+1 Skillpoint (SP)</strong> für deinen
              Skilltree freigeschaltet!
            </p>

            <button
              type="button"
              onClick={() => setLevelUpBanner(null)}
              className="game-btn-gold animate-shimmer mt-6 w-full rounded-2xl px-6 py-3.5 text-sm font-extrabold"
            >
              Weiter ins Abenteuer!
            </button>
          </div>
        </div>
        </ModalPortal>
      )}
    </>
  );
};
