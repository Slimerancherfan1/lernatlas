import React, { useEffect, useState } from 'react';
import { Flame, Pause, Play, Square, Timer, Zap } from 'lucide-react';
import { useLearningStore } from '../store/useLearningStore';

const SPRINT_PRESETS: { mins: 15 | 25 | 45; label: string; reward: string }[] = [
  { mins: 15, label: '15m Sprint', reward: '+14 XP · +5 M' },
  { mins: 25, label: '25m Pomodoro', reward: '+24 XP · +9 M' },
  { mins: 45, label: '45m Deep-Raid', reward: '+42 XP · +16 M' },
];

interface FocusSprintWidgetProps {
  onOpenCampfire?: () => void;
}

export const FocusSprintWidget: React.FC<FocusSprintWidgetProps> = ({ onOpenCampfire }) => {
  const {
    state,
    isDemoMode,
    startFocusSprint,
    togglePauseFocusSprint,
    cancelFocusSprint,
    completeFocusSprint,
  } = useLearningStore();

  const [selectedMins, setSelectedMins] = useState<15 | 25 | 45>(25);
  const [sprintTitle, setSprintTitle] = useState('');
  const [remainingSec, setRemainingSec] = useState<number>(0);

  const activeSprint = state.profile.activeFocusSprint ?? null;

  useEffect(() => {
    if (!activeSprint) {
      setRemainingSec(0);
      return;
    }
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

  const totalSec = activeSprint ? activeSprint.durationMinutes * 60 : selectedMins * 60;
  const progressPct = activeSprint
    ? Math.min(100, Math.max(0, Math.round(((totalSec - remainingSec) / Math.max(1, totalSec)) * 100)))
    : 0;

  const formatMmSs = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div className="glass-panel rounded-3xl border border-violet-200/85 p-5 shadow-lg dark:border-violet-500/30">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-amber-500 text-white shadow-sm">
            <Timer className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-amber-300">
              Fokus-Quest · Deep-Work Arena
            </div>
            <h3 className="font-display text-base font-black text-slate-900 dark:text-white">
              {activeSprint ? activeSprint.title : 'Konzentrierten Lern-Sprint starten'}
            </h3>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {onOpenCampfire && (
            <button
              type="button"
              onClick={onOpenCampfire}
              title="Ablenkungsfreien Lagerfeuer-Fokus im Vollbild öffnen"
              className="game-btn-crimson inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold"
            >
              <Flame className="h-3.5 w-3.5 text-amber-200" />
              <span>Lagerfeuer-Fokus</span>
            </button>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-1 font-mono-code text-[11px] font-extrabold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200">
            <Flame className="h-3.5 w-3.5 text-orange-500" />
            <span>{state.profile.focusSprintsCompleted ?? 0} Sprints</span>
          </span>
        </div>
      </div>

      {activeSprint ? (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 dark:border-violet-500/30 dark:bg-[#1a1333]">
            <div>
              <div className="font-mono-code text-3xl font-black text-violet-900 dark:text-amber-200">
                {formatMmSs(remainingSec)}
              </div>
              <div className="text-xs font-semibold text-slate-600 dark:text-violet-300">
                {activeSprint.pausedRemainingSec != null
                  ? 'Pausiert — atme kurz durch!'
                  : 'Fynn bewacht deinen Fokus! Handy weg & durchziehen.'}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={togglePauseFocusSprint}
                className="inline-flex items-center gap-1.5 rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs font-extrabold text-violet-800 transition hover:bg-violet-100 dark:border-violet-500/40 dark:bg-[#231942] dark:text-violet-100"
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-extrabold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
              >
                <Square className="h-3.5 w-3.5" />
                <span>Abbrechen</span>
              </button>
              {isDemoMode && (
                <button
                  type="button"
                  onClick={() => completeFocusSprint(true)}
                  className="game-btn-gold inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Demo: Sofort abschliessen</span>
                </button>
              )}
            </div>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-violet-100 dark:bg-violet-950">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 via-purple-500 to-amber-400 transition-all duration-500"
              style={{ width: `${Math.max(4, progressPct)}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="grid gap-2 sm:grid-cols-3">
            {SPRINT_PRESETS.map((p) => {
              const active = selectedMins === p.mins;
              return (
                <button
                  key={p.mins}
                  type="button"
                  onClick={() => setSelectedMins(p.mins)}
                  className={`rounded-2xl border p-2.5 text-left transition ${
                    active
                      ? 'border-amber-400 bg-amber-50/90 shadow-xs dark:border-amber-400/60 dark:bg-amber-500/15'
                      : 'border-violet-200/80 bg-white/80 hover:border-violet-400 dark:border-violet-500/25 dark:bg-[#19122d]'
                  }`}
                >
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {p.label}
                  </div>
                  <div className="mt-0.5 font-mono-code text-[11px] font-bold text-violet-700 dark:text-amber-300">
                    {p.reward}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={sprintTitle}
              onChange={(e) => setSprintTitle(e.target.value)}
              placeholder="Woran arbeitest du? (z. B. Mindmap Linguistik)"
              className="min-w-[200px] flex-1 rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none dark:border-violet-500/30 dark:bg-[#140e27] dark:text-white"
            />
            <button
              type="button"
              onClick={() => {
                startFocusSprint(selectedMins, sprintTitle);
                setSprintTitle('');
              }}
              className="game-btn-violet inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Fokus-Sprint starten</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
