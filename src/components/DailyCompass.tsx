import React from 'react';
import {
  ArrowRight,
  Award,
  BookMarked,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  GraduationCap,
  Headphones,
  Sparkles,
  Star,
} from 'lucide-react';
import { ActiveView } from '../types/learning';
import { useLearningStore } from '../store/useLearningStore';
import {
  computePendenzPriority,
  formatDueCountdown,
  formatEffort,
} from '../utils/companionGuide';
import {
  computeDailyMission,
  formatRelativeDue,
  getDecayStatus,
} from '../utils/spacedRepetition';

interface DailyCompassProps {
  onNavigate: (view: ActiveView, topicId?: string) => void;
  onOpenVoice: () => void;
}

export const DailyCompass: React.FC<DailyCompassProps> = ({ onNavigate, onOpenVoice }) => {
  const { state, allTopics, setPendenzStatus } = useLearningStore();
  const mission = computeDailyMission(state, allTopics);

  const prioritizedPendenzen = (state.pendenzen ?? [])
    .filter((p) => p.status !== 'done')
    .map((item) => ({ item, prio: computePendenzPriority(item) }))
    .sort((a, b) => b.prio.score - a.prio.score);

  const exploredCount = allTopics.filter(
    (t) => (state.topicProgress[t.id]?.status ?? 'unexplored') !== 'unexplored'
  ).length;
  const masteredCount = allTopics.filter(
    (t) => state.topicProgress[t.id]?.status === 'mastered'
  ).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {/* Hero Briefing */}
      <div className="relative overflow-hidden rounded-2xl border border-amber-400/30 bg-gradient-to-br from-[#162137] via-[#11192b] to-[#0d1321] p-6 shadow-xl">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-200">
              <Compass className="h-3.5 w-3.5" />
              <span>Dein Lern-Kompass für heute</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-amber-100 sm:text-3xl">
              {mission.headline}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              {mission.reason}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate(mission.primaryAction.view, mission.primaryAction.topicId)}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110"
            >
              <span>{mission.primaryAction.label}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              onClick={onOpenVoice}
              className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-500/25"
            >
              <Headphones className="h-4 w-4 text-emerald-300" />
              <span>On-the-Go Briefing</span>
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-700/60 pt-4 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-900/60 p-3">
            <div className="text-xs text-slate-400">Gebiete erkundet</div>
            <div className="mt-0.5 font-mono-code text-lg font-bold text-amber-200">
              {exploredCount} / {allTopics.length}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/60 p-3">
            <div className="text-xs text-slate-400">Gemeistert (80%+)</div>
            <div className="mt-0.5 font-mono-code text-lg font-bold text-emerald-300">
              {masteredCount}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/60 p-3">
            <div className="text-xs text-slate-400">Fällige Bibelverse</div>
            <div className="mt-0.5 font-mono-code text-lg font-bold text-sky-300">
              {mission.dueVerses.length}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/60 p-3">
            <div className="text-xs text-slate-400">Offene Pendenzen</div>
            <div className="mt-0.5 font-mono-code text-lg font-bold text-rose-300">
              {prioritizedPendenzen.length}
            </div>
          </div>
        </div>
      </div>

      {/* Next Prüfungen & Pendenzen Overview */}
      <div className="rounded-2xl border border-rose-500/25 bg-[#121a2d] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-rose-200">
            <CalendarClock className="h-5 w-5 text-rose-400" />
            <span>Nächste Prüfungen & Pendenzen</span>
          </h2>
          <button
            onClick={() => onNavigate('deadlines')}
            className="flex items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
          >
            <span>Alle verwalten & einsprechen</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {prioritizedPendenzen.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
            Keine offenen Pendenzen! Klicke auf <strong className="text-amber-200">Prüfungen & Pendenzen</strong>, um neue Termine reinzusprechen.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {prioritizedPendenzen.slice(0, 4).map(({ item, prio }) => {
              const due = formatDueCountdown(item.dueDate, item.dueTime);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-700/70 bg-slate-900/60 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      <span
                        className={
                          item.category === 'exam' ? 'text-rose-300' : 'text-sky-300'
                        }
                      >
                        {item.category === 'exam' && (
                          <GraduationCap className="mr-1 inline h-3.5 w-3.5" />
                        )}
                        {item.kindLabel}
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className={due.isOverdue ? 'text-rose-400' : 'text-amber-200'}>
                        {due.text}
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-400">~{formatEffort(item.estimatedMinutes)}</span>
                    </div>
                    <div className="mt-1 truncate text-sm font-semibold text-white">
                      {item.title}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-slate-400">
                      {prio.reason}
                    </div>
                  </div>
                  <button
                    onClick={() => setPendenzStatus(item.id, 'done')}
                    title="Als erledigt abhaken"
                    className="flex shrink-0 items-center gap-1 rounded-xl bg-emerald-400/20 px-2.5 py-2 text-xs font-bold text-emerald-200 border border-emerald-400/40 transition hover:bg-emerald-400 hover:text-slate-950"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quests & Spaced Repetition Radar */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Daily Quests */}
        <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-amber-100">
              <Flame className="h-5 w-5 text-orange-400" />
              <span>Tages-Quests</span>
            </h2>
            <span className="text-xs text-slate-400">
              {state.profile.dailyQuests.filter((q) => q.completed).length}/
              {state.profile.dailyQuests.length} erledigt
            </span>
          </div>

          <div className="space-y-3">
            {state.profile.dailyQuests.map((q) => (
              <div
                key={q.id}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                  q.completed
                    ? 'border-emerald-500/30 bg-emerald-500/10'
                    : 'border-slate-700/70 bg-slate-900/60 hover:border-amber-400/40'
                }`}
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      q.completed ? 'text-emerald-400' : 'text-slate-600'
                    }`}
                  />
                  <div>
                    <div className="text-sm font-semibold text-slate-100">{q.title}</div>
                    <div className="text-xs text-slate-400">{q.description}</div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-md bg-amber-500/15 px-2 py-1 font-mono-code text-xs font-semibold text-amber-300">
                    +{q.xpReward} XP
                  </span>
                  {!q.completed && (
                    <button
                      onClick={() => onNavigate(q.actionView, q.topicId)}
                      className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-amber-400 hover:text-slate-950"
                    >
                      Los
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Spaced Repetition Radar */}
        <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-amber-100">
              <Clock className="h-5 w-5 text-amber-300" />
              <span>Spaced-Repetition-Radar</span>
            </h2>
            <span className="text-xs text-slate-400">Automatische Auffrischung</span>
          </div>

          <div className="space-y-2.5">
            {allTopics
              .filter((t) => (state.topicProgress[t.id]?.status ?? 'unexplored') !== 'unexplored')
              .slice(0, 5)
              .map((t) => {
                const p = state.topicProgress[t.id];
                const decay = getDecayStatus(p);
                return (
                  <button
                    key={t.id}
                    onClick={() => onNavigate('explorer', t.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-700/70 bg-slate-900/60 p-3 text-left transition hover:border-amber-400/50"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            decay === 'overdue'
                              ? 'bg-orange-400 shadow-[0_0_8px_#fb923c]'
                              : decay === 'due_soon'
                              ? 'bg-amber-300'
                              : 'bg-emerald-400'
                          }`}
                        />
                        <span className="text-sm font-semibold text-slate-100">
                          Thema {t.number}: {t.title}
                        </span>
                      </div>
                      <div className="mt-0.5 pl-4 text-xs text-slate-400">
                        {formatRelativeDue(p?.nextReviewAt ?? null)}
                      </div>
                    </div>
                    <span className="font-mono-code text-xs font-bold text-emerald-300">
                      {p?.mastery ?? 0}%
                    </span>
                  </button>
                );
              })}

            {exploredCount <= 1 && (
              <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
                Öffne weitere Gebiete auf der <strong className="text-amber-200">Weltkarte</strong>, um
                sie in deinen Spaced-Repetition-Rhythmus aufzunehmen.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Curiosity Bookmarks & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-5">
          <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-amber-100">
            <Star className="h-5 w-5 text-amber-400" />
            <span>Nach Interesse entdecken</span>
          </h2>
          <p className="mb-3 text-xs text-slate-400">
            Folge deinem eigenen Fokus – klicke direkt in markierte oder noch unentdeckte Gebiete:
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {mission.curiosityPicks.map((t) => (
              <button
                key={t.id}
                onClick={() => onNavigate('explorer', t.id)}
                className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-3 text-left transition hover:border-amber-400/60 hover:bg-slate-800/80"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  {t.regionName}
                </div>
                <div className="mt-0.5 text-sm font-bold text-white">
                  {t.number}. {t.title}
                </div>
                <div className="mt-1 line-clamp-2 text-xs text-slate-400">{t.bigPicture}</div>
              </button>
            ))}
            <button
              onClick={() => onNavigate('bible')}
              className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-left transition hover:border-sky-400/60"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                <BookMarked className="h-3.5 w-3.5" />
                <span>Bibelverse</span>
              </div>
              <div className="mt-0.5 text-sm font-bold text-white">
                {mission.dueVerses.length} Verse bereit
              </div>
              <div className="mt-1 text-xs text-slate-300">
                Mit Lückentext & Anfangsbuchstaben-Modus
              </div>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-5">
          <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-amber-100">
            <Award className="h-5 w-5 text-emerald-400" />
            <span>Letzte Abenteuer-Logs</span>
          </h2>
          <div className="space-y-2">
            {state.profile.activityLog.slice(0, 5).map((act) => (
              <div
                key={act.id}
                className="flex items-center justify-between rounded-lg bg-slate-900/60 px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2 text-slate-200">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  <span>{act.label}</span>
                </div>
                <span className="font-mono-code font-semibold text-emerald-300">
                  +{act.xpEarned} XP
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
