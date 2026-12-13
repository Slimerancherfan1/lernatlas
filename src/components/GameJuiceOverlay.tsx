import React, { useEffect, useRef, useState } from 'react';
import { Coins, Crown, Sparkles, Trophy, X } from 'lucide-react';
import { useLearningStore } from '../store/useLearningStore';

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
  const { toasts, dismissToast } = useLearningStore();
  const seenToastIdsRef = useRef<Set<string>>(new Set());
  const [bursts, setBursts] = useState<ParticleBurst[]>([]);
  const [levelUpBanner, setLevelUpBanner] = useState<number | null>(null);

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
      {/* Reward Toasts + Particle Bursts (Top-Right) */}
      <div className="pointer-events-none fixed top-20 right-4 z-50 flex flex-col items-end gap-2.5">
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
            className="animate-card-pop pointer-events-auto flex max-w-xs items-center justify-between gap-3 rounded-2xl border border-amber-300/90 bg-white/95 px-4 py-3 shadow-xl shadow-violet-900/15 backdrop-blur-md dark:border-amber-400/50 dark:bg-[#1d1436]/95 dark:shadow-black/50"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-amber-500 text-white shadow-md">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="text-xs">
                <div className="flex flex-wrap items-center gap-1.5 font-extrabold text-violet-800 dark:text-amber-200">
                  {t.amount > 0 && (
                    <span className="rounded-md bg-violet-100 px-1.5 py-0.5 text-violet-700 dark:bg-violet-500/25 dark:text-violet-200">
                      +{t.amount} XP
                    </span>
                  )}
                  {t.coins && t.coins > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200">
                      <Coins className="h-3 w-3 text-amber-500" />+{t.coins}
                    </span>
                  )}
                  {t.wisdomSparks && t.wisdomSparks > 0 && (
                    <span className="rounded-md bg-purple-100 px-1.5 py-0.5 text-purple-800 dark:bg-purple-500/25 dark:text-purple-200">
                      +{t.wisdomSparks} ✨
                    </span>
                  )}
                  {t.skillPoints && t.skillPoints > 0 && (
                    <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200">
                      +{t.skillPoints} SP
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

      {/* Epic Level-Up Celebration Modal */}
      {levelUpBanner !== null && (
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
      )}
    </>
  );
};
