import React, { useState } from 'react';
import {
  BarChart3,
  Clock,
  FastForward,
  FlaskConical,
  LogOut,
  ShieldCheck,
  X,
} from 'lucide-react';
import { DemoScenarioId, ECONOMY_BENCHMARKS } from '../data/demoPresets';
import { useLearningStore } from '../store/useLearningStore';
import { ModalPortal } from './ModalPortal';

const SCENARIOS: { id: DemoScenarioId; label: string; emoji: string }[] = [
  { id: 'fresh', label: 'Tag 1', emoji: '🌱' },
  { id: 'midgame', label: 'Woche 2', emoji: '⚔️' },
  { id: 'endgame', label: 'Endspurt', emoji: '👑' },
];

export const DemoControlBar: React.FC = () => {
  const {
    isDemoMode,
    demoScenario,
    demoDayOffset,
    switchDemoScenario,
    demoSimulateStudyHour,
    demoAdvanceDay,
    exitDemoMode,
  } = useLearningStore();

  const [showEconomyModal, setShowEconomyModal] = useState(false);

  if (!isDemoMode) return null;

  return (
    <>
      <div className="relative z-20 border-b border-amber-400/60 bg-gradient-to-r from-violet-950 via-[#2a164d] to-amber-950 px-3 py-2 text-white shadow-lg">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-amber-950">
              <FlaskConical className="h-3.5 w-3.5" />
              <span>Demo-Sandbox</span>
            </span>
            <span className="hidden items-center gap-1 text-[11px] font-medium text-amber-100/90 md:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              <span>Echte Daten &amp; Drive-Sync sind 100% geschützt</span>
            </span>
            {demoDayOffset > 0 && (
              <span className="rounded-full bg-violet-500/40 px-2 py-0.5 font-mono-code text-[10px] font-bold text-violet-100">
                Tag +{demoDayOffset}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Scenario Switcher */}
            <div className="flex items-center gap-1 rounded-xl bg-white/10 p-0.5">
              {SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => switchDemoScenario(sc.id)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                    demoScenario === sc.id
                      ? 'bg-amber-400 text-amber-950 shadow-xs'
                      : 'text-violet-100 hover:bg-white/10'
                  }`}
                >
                  {sc.emoji} {sc.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={demoSimulateStudyHour}
              title="Simuliert 1 Stunde fokussiertes Lernen mit der neuen ausbalancierten Ökonomie"
              className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-100 transition hover:bg-emerald-500/35"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>+1h Lernen</span>
            </button>

            <button
              type="button"
              onClick={demoAdvanceDay}
              title="Spult in der Demo 1 Tag vor (neue Quests, Streak +1)"
              className="inline-flex items-center gap-1 rounded-xl border border-sky-400/50 bg-sky-500/20 px-2.5 py-1 text-[11px] font-bold text-sky-100 transition hover:bg-sky-500/35"
            >
              <FastForward className="h-3.5 w-3.5" />
              <span>+1 Tag</span>
            </button>

            <button
              type="button"
              onClick={() => setShowEconomyModal(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-amber-300/50 bg-amber-400/20 px-2.5 py-1 text-[11px] font-bold text-amber-100 transition hover:bg-amber-400/35"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Ökonomie-Check</span>
            </button>

            <button
              type="button"
              onClick={exitDemoMode}
              className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-2.5 py-1 text-[11px] font-extrabold text-white transition hover:bg-rose-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Demo beenden</span>
            </button>
          </div>
        </div>
      </div>

      {showEconomyModal && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
            onClick={() => setShowEconomyModal(false)}
          >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl border border-amber-400/40 bg-[#150f29] p-6 text-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-violet-500/25 pb-3">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                  LernAtlas v4 · Fair-Economy Audit
                </div>
                <h2 className="font-display text-xl font-black">
                  Ausbalancierte XP-, Münz- &amp; Shop-Ökonomie
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowEconomyModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-violet-500/20 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {ECONOMY_BENCHMARKS.map((row) => (
                <div
                  key={row.label}
                  className="rounded-2xl border border-violet-500/25 bg-[#1e1538] p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-white">{row.label}</span>
                    <div className="flex items-center gap-2 font-mono-code text-xs font-bold">
                      <span className="rounded-lg bg-violet-500/25 px-2 py-0.5 text-violet-200">
                        {row.xpRange}
                      </span>
                      <span className="rounded-lg bg-amber-500/25 px-2 py-0.5 text-amber-200">
                        {row.coinsRange}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-violet-200/85">{row.whatItBuys}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 text-xs leading-relaxed text-emerald-100">
              <strong>Anti-Inflations-Regeln aktiv:</strong> Max. Skilltree-Münzbonus auf +27% gedeckelt (12% global + 15% Kategorie, statt früher +70%), Shop-Gesamtrabatt max. 20% (statt 35%), exakte Rückbuchung beim Abhaken, und Flashcards/Lernziele füllen keine Schatztruhe mehr.
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
    </>
  );
};
