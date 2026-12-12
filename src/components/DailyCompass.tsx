import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookMarked,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  ExternalLink,
  Flame,
  Gauge,
  GraduationCap,
  Headphones,
  Layers,
  MessageSquareText,
  Network,
  RefreshCw,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  buildCoachSessionPrompt,
  buildWorkflowStepPrompt,
  launchWithPrompt,
  resolveGeminiChatUrl,
} from '../services/geminiBridge';
import { useLearningStore } from '../store/useLearningStore';
import { ActiveView } from '../types/learning';
import {
  buildStudyQueue,
  computePendenzPriority,
  formatDueCountdown,
  formatEffort,
  GuideStep,
} from '../utils/companionGuide';
import { computeActiveRpgBonuses, evaluateMilestones } from '../data/rpgSystem';
import { computeSubjectReadiness } from '../utils/examReadiness';
import { computeDailyMission, formatRelativeDue, getDecayStatus } from '../utils/spacedRepetition';
import { computePendenzReward, STUDY_WORKFLOW_STEPS } from '../utils/workflow';
import { FoxSvg } from './CompanionDock';

interface DailyCompassProps {
  activeSubjectId: string;
  onNavigate: (view: ActiveView, topicId?: string) => void;
  onNavigateToStep: (step: GuideStep) => void;
  onOpenVoice: () => void;
}

export const DailyCompass: React.FC<DailyCompassProps> = ({
  activeSubjectId,
  onNavigate,
  onNavigateToStep,
  onOpenVoice,
}) => {
  const {
    state,
    allTopics,
    setPendenzStatus,
    toggleWorkflowStep,
    markQuestionMastered,
    driveSync,
  } = useLearningStore();
  const [stepOffset, setStepOffset] = useState(0);
  const [checkingInbox, setCheckingInbox] = useState(false);
  const [inboxNotice, setInboxNotice] = useState<string | null>(null);
  const [geminiCopied, setGeminiCopied] = useState(false);

  const mission = computeDailyMission(state, allTopics);
  const studyQueue = useMemo(
    () => buildStudyQueue(state, allTopics, activeSubjectId),
    [state, allTopics, activeSubjectId]
  );

  const activeFynnStep = studyQueue[stepOffset % Math.max(1, studyQueue.length)];
  const upcomingQueue = useMemo(() => {
    if (studyQueue.length <= 1) return [];
    const rotated = [
      ...studyQueue.slice((stepOffset % studyQueue.length) + 1),
      ...studyQueue.slice(0, stepOffset % studyQueue.length),
    ];
    return rotated.slice(0, 3);
  }, [studyQueue, stepOffset]);

  const subjectTopics = useMemo(
    () => allTopics.filter((t) => t.subjectId === activeSubjectId),
    [allTopics, activeSubjectId]
  );
  const activeSubjectName =
    activeSubjectId === 'ph-nms'
      ? 'Deutsch · Linguistik'
      : (state.profile.customSubjects ?? []).find((s) => s.id === activeSubjectId)?.name ??
        'Aktives Modul';

  const readinessReport = useMemo(
    () => computeSubjectReadiness(activeSubjectId, activeSubjectName, subjectTopics, state),
    [activeSubjectId, activeSubjectName, subjectTopics, state]
  );
  const rpgBonuses = useMemo(() => computeActiveRpgBonuses(state.profile), [state.profile]);
  const claimableMilestones = useMemo(
    () => evaluateMilestones(state, allTopics).filter((m) => m.claimable).length,
    [state, allTopics]
  );

  const recentSessions = (state.profile.geminiSessions ?? []).slice(0, 4);
  const openWeakQuestions = (() => {
    const latestByKey = new Map<string, (typeof state.profile.questionHistory)[number]>();
    for (const q of state.profile.questionHistory ?? []) {
      const key = `${q.itemId}::${q.question.trim().toLowerCase()}`;
      if (!latestByKey.has(key)) latestByKey.set(key, q);
    }
    return Array.from(latestByKey.values())
      .filter((q) => q.result !== 'correct')
      .slice(0, 6);
  })();

  const handleCheckInbox = async () => {
    setCheckingInbox(true);
    setInboxNotice(null);
    const count = await driveSync.checkGeminiInboxNow();
    setCheckingInbox(false);
    setInboxNotice(
      count > 0 ? `${count} neue Session${count === 1 ? '' : 's'} geladen!` : 'Alles aktuell'
    );
    window.setTimeout(() => setInboxNotice(null), 3000);
  };

  const handleCompleteCurrentStep = () => {
    if (!activeFynnStep) return;
    if (activeFynnStep.kind === 'pendenz' && activeFynnStep.pendenzId) {
      setPendenzStatus(activeFynnStep.pendenzId, 'done');
      setStepOffset(0);
    } else if (
      activeFynnStep.kind === 'workflow_step' &&
      activeFynnStep.topicId &&
      activeFynnStep.workflowStep
    ) {
      toggleWorkflowStep(activeFynnStep.topicId, activeFynnStep.workflowStep);
      setStepOffset(0);
    }
  };

  const handleLaunchFynnGemini = () => {
    if (!activeFynnStep) return;
    const url = resolveGeminiChatUrl(state.profile.geminiLinks);
    const topic = activeFynnStep.topicId
      ? allTopics.find((t) => t.id === activeFynnStep.topicId)
      : undefined;
    const prompt =
      topic && activeFynnStep.workflowStep
        ? buildWorkflowStepPrompt(state, topic, activeFynnStep.workflowStep)
        : buildCoachSessionPrompt(
            state,
            allTopics,
            'auto',
            Boolean(driveSync.status === 'synced' && driveSync.syncStatusDoc)
          );
    void launchWithPrompt(prompt, url);
    setGeminiCopied(true);
    window.setTimeout(() => setGeminiCopied(false), 2200);
  };

  const prioritizedPendenzen = (state.pendenzen ?? [])
    .filter((p) => p.status !== 'done')
    .map((item) => ({ item, prio: computePendenzPriority(item) }))
    .sort((a, b) => b.prio.score - a.prio.score);

  const exploredCount = allTopics.filter((t) => {
    const p = state.topicProgress[t.id];
    const wfDone = STUDY_WORKFLOW_STEPS.some((s) => Boolean(p?.workflowSteps?.[s.id]));
    return wfDone || (p?.status ?? 'unexplored') !== 'unexplored';
  }).length;
  const masteredCount = allTopics.filter(
    (t) => state.topicProgress[t.id]?.status === 'mastered'
  ).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {/* Fynn Command Center Hero */}
      {activeFynnStep && (
        <div className="relative overflow-hidden rounded-3xl border-2 border-amber-400/45 bg-gradient-to-br from-[#19243d] via-[#121a2d] to-[#0c1220] p-5 shadow-2xl sm:p-6">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <div className="animate-float-gentle flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-amber-400/50 bg-amber-500/20 shadow-lg">
                <FoxSvg className="h-12 w-12" />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-500/20 px-3 py-0.5 text-xs font-bold text-amber-200">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Fynn hat für dich entschieden · Schritt #1</span>
                  </span>
                  <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">
                    {activeFynnStep.badge}
                  </span>
                  {activeFynnStep.effortLabel && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800/80 px-2.5 py-0.5 text-[11px] text-slate-300">
                      <Clock className="h-3 w-3 text-sky-300" />~{activeFynnStep.effortLabel}
                    </span>
                  )}
                  {activeFynnStep.xpReward && activeFynnStep.coinsReward && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 font-mono-code text-[11px] font-bold text-emerald-200">
                      +{activeFynnStep.xpReward} XP · <Coins className="h-3 w-3 text-amber-300" />+
                      {activeFynnStep.coinsReward} Münzen
                    </span>
                  )}
                </div>

                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  {activeFynnStep.title}
                </h1>
                <p className="text-xs font-medium text-slate-400">{activeFynnStep.subtitle}</p>
                <p className="max-w-2xl rounded-xl border border-amber-400/20 bg-amber-500/10 px-3.5 py-2 text-sm leading-relaxed text-amber-100">
                  {activeFynnStep.fynnQuestion ?? activeFynnStep.reason}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 lg:flex-col lg:items-stretch">
              <button
                onClick={() => onNavigateToStep(activeFynnStep)}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110"
              >
                <span>Jetzt ausführen</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {(activeFynnStep.kind === 'pendenz' || activeFynnStep.kind === 'workflow_step') && (
                <button
                  onClick={handleCompleteCurrentStep}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow transition hover:brightness-110"
                >
                  <Check className="h-4 w-4" />
                  <span>Als erledigt abhaken</span>
                </button>
              )}

              <div className="flex gap-2">
                <button
                  onClick={handleLaunchFynnGemini}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/25"
                >
                  <Headphones className="h-3.5 w-3.5 text-emerald-300" />
                  <span>{geminiCopied ? 'Kopiert!' : 'Mit Gemini'}</span>
                  <ExternalLink className="h-3 w-3 opacity-75" />
                </button>
                <button
                  onClick={() => setStepOffset((n) => n + 1)}
                  className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-amber-400/50 hover:text-white"
                >
                  <span>Überspringen</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Upcoming steps strip */}
          {upcomingQueue.length > 0 && (
            <div className="mt-5 border-t border-slate-700/60 pt-4">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Danach auf deinem Pfad (Fynns Reihenfolge)
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {upcomingQueue.map((step, idx) => (
                  <button
                    key={step.id}
                    onClick={() => onNavigateToStep(step)}
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-left transition hover:border-amber-400/45"
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        #{idx + 2} · {step.badge}
                      </div>
                      <div className="mt-0.5 truncate text-xs font-bold text-white">
                        {step.title}
                      </div>
                    </div>
                    {step.xpReward && (
                      <span className="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono-code text-[10px] font-bold text-emerald-300">
                        +{step.xpReward} XP
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick Stats */}
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-700/60 pt-4 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-900/60 p-3">
              <div className="text-xs text-slate-400">Themen gestartet</div>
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
      )}

      {/* Prüfungsreife & Skilltree-Status Strip */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-amber-400/35 bg-[#121a2d] p-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Gauge className="h-4 w-4" />
              <span>Prüfungsreife · {activeSubjectName}</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono-code text-2xl font-bold text-white">
                {readinessReport.overallScore}%
              </span>
              <span className="text-xs font-semibold text-emerald-300">
                {readinessReport.verdictLabel}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-400">
              {readinessReport.blockers[0] ?? 'Alle Hauptkriterien auf Kurs!'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="shrink-0 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
          >
            Tracker &amp; Lernplan →
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-sky-400/35 bg-[#121a2d] p-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-sky-300">
              <Network className="h-4 w-4" />
              <span>Klasse &amp; Skilltree</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-base font-bold text-white">
                {rpgBonuses.heroClass ? rpgBonuses.heroClass.name : 'Noch keine Klasse gewählt'}
              </span>
              <span className="font-mono-code text-xs font-bold text-amber-200">
                {rpgBonuses.availableSkillPoints} SP
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-400">
              {claimableMilestones > 0
                ? `${claimableMilestones} Meilenstein-Belohnung(en) abholbereit!`
                : `${rpgBonuses.unlockedSkillCount} Knoten im Skilltree-Netz aktiv`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('skills')}
            className="shrink-0 rounded-xl border border-sky-400/50 bg-sky-500/15 px-3 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
          >
            Skilltree →
          </button>
        </div>
      </div>

      {/* 5-Schritte-Workflow Überblick für aktuelles Modul */}
      <div className="rounded-2xl border border-amber-500/25 bg-[#121a2d] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-amber-100">
              <Layers className="h-5 w-5 text-amber-400" />
              <span>5-Schritte-Ablauf · {activeSubjectName}</span>
            </h2>
            <p className="text-xs text-slate-400">
              Pre-Study → Mindmap → Seminar &amp; Details → Mindmap skinnen → Curveballs &amp; Flashcards
            </p>
          </div>
          <button
            onClick={() => onNavigate('map')}
            className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400/50 hover:text-amber-200"
          >
            Zur Weltkarte
          </button>
        </div>

        <div className="grid gap-2.5 md:grid-cols-2">
          {subjectTopics.map((topic) => {
            const prog = state.topicProgress[topic.id];
            const wf = prog?.workflowSteps ?? {};
            const doneCount = STUDY_WORKFLOW_STEPS.filter((s) => wf[s.id]).length;
            return (
              <div
                key={topic.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/65 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => onNavigate('explorer', topic.id)}
                    className="truncate text-left text-sm font-bold text-white hover:text-amber-200"
                  >
                    {topic.number}. {topic.title}
                  </button>
                  <span className="shrink-0 font-mono-code text-xs font-bold text-emerald-300">
                    {doneCount}/5
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {STUDY_WORKFLOW_STEPS.map((step) => {
                    const isDone = Boolean(wf[step.id]);
                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => toggleWorkflowStep(topic.id, step.id)}
                        title={`${step.title} (+${step.xp} XP, +${step.coins} M)`}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                          isDone
                            ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                            : 'border border-slate-700 bg-slate-800/80 text-slate-400 hover:border-amber-400/50 hover:text-white'
                        }`}
                      >
                        {isDone && <Check className="h-3 w-3" />}
                        <span>{step.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Next Prüfungen & Pendenzen Overview */}
      <div className="rounded-2xl border border-rose-500/25 bg-[#121a2d] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-rose-200">
            <CalendarClock className="h-5 w-5 text-rose-400" />
            <span>Nächste Prüfungen &amp; Pendenzen</span>
          </h2>
          <button
            onClick={() => onNavigate('deadlines')}
            className="flex items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
          >
            <span>Alle verwalten &amp; einsprechen</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {prioritizedPendenzen.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
            Keine offenen Pendenzen! Klicke auf{' '}
            <strong className="text-amber-200">Prüfungen &amp; Pendenzen</strong>, um neue Termine
            reinzusprechen.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {prioritizedPendenzen.slice(0, 6).map(({ item, prio }) => {
              const due = formatDueCountdown(item.dueDate, item.dueTime);
              const reward = computePendenzReward(item);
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
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.2 font-mono-code text-[10px] text-emerald-300">
                        +{reward.xp} XP / +{reward.coins} M
                      </span>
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
                    title={`Als erledigt abhaken (+${reward.xp} XP, +${reward.coins} Münzen)`}
                    className="flex shrink-0 items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-400/20 px-2.5 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-400 hover:text-slate-950"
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
              .filter((t) => {
                const p = state.topicProgress[t.id];
                const wfDone = STUDY_WORKFLOW_STEPS.some((s) => Boolean(p?.workflowSteps?.[s.id]));
                return wfDone || (p?.repetitions ?? 0) > 0;
              })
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

            {exploredCount === 0 && (
              <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
                Sobald du dein erstes Thema im 5-Schritte-Ablauf startest, plant LernAtlas hier automatisch deine Spaced-Repetition-Termine.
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
            Direkt in ein Thema oder deine Bibelverse einsteigen:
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
                Mit Lückentext &amp; Anfangsbuchstaben-Modus
              </div>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-5">
          <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-amber-100">
            <Award className="h-5 w-5 text-emerald-400" />
            <span>Verdiente Fortschritte</span>
          </h2>
          {state.profile.activityLog.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
              Alles bei 0 gestartet! Hake deinen ersten Schritt oder eine Pendenz ab, um dir echte XP &amp; Münzen zu verdienen.
            </div>
          ) : (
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
                  {act.xpEarned > 0 && (
                    <span className="font-mono-code font-semibold text-emerald-300">
                      +{act.xpEarned} XP
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Gemini Abfrage-Verlauf & offene Fragen */}
      <div className="rounded-2xl border border-emerald-500/25 bg-[#121a2d] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-emerald-200">
              <MessageSquareText className="h-5 w-5 text-emerald-400" />
              <span>Gemini Abfrage-Verlauf &amp; offene Fragen</span>
            </h2>
            <p className="text-xs text-slate-400">
              Sieh genau, welche Fragen in deinen Sprach-/Chat-Sessions sassen und welche noch wacklig sind.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {inboxNotice && (
              <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                {inboxNotice}
              </span>
            )}
            {driveSync.status === 'synced' && (
              <button
                type="button"
                onClick={() => void handleCheckInbox()}
                disabled={checkingInbox}
                className="flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${checkingInbox ? 'animate-spin' : ''}`} />
                <span>Inbox prüfen</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenVoice}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>Abfrage starten</span>
            </button>
          </div>
        </div>

        {recentSessions.length === 0 && openWeakQuestions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
            Noch keine Gemini-Abfragen protokolliert. Starte eine Session über{' '}
            <strong className="text-emerald-200">Gemini-Coach</strong> oder dein{' '}
            <strong className="text-emerald-200">Gemini-Projekt</strong> — am Ende zieht LernAtlas deine
            Fragen, XP und Münzen automatisch ein.
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Letzte Abfrage-Sessions
              </div>
              {recentSessions.length === 0 ? (
                <div className="rounded-xl bg-slate-900/50 p-3 text-xs text-slate-400">
                  Noch keine Session-Zusammenfassung vorhanden.
                </div>
              ) : (
                recentSessions.map((sess) => (
                  <div
                    key={sess.sessionId}
                    className="rounded-xl border border-slate-700/70 bg-slate-900/60 p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-white">{sess.summary}</span>
                      <span className="font-mono-code text-[11px] text-slate-400">
                        {sess.timestamp.slice(0, 10)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                      {sess.totalQuestions > 0 && (
                        <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                          {sess.correctCount}/{sess.totalQuestions} gewusst
                        </span>
                      )}
                      {sess.partialCount > 0 && (
                        <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-200">
                          {sess.partialCount} teilweise
                        </span>
                      )}
                      {sess.missedCount > 0 && (
                        <span className="rounded-md bg-rose-500/15 px-2 py-0.5 font-semibold text-rose-200">
                          {sess.missedCount} offen
                        </span>
                      )}
                      <span className="font-mono-code text-sky-300">+{sess.xpEarned} XP</span>
                      <span className="inline-flex items-center gap-1 font-mono-code text-amber-300">
                        <Coins className="h-3 w-3" />+{sess.coinsEarned}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
                Noch offen / wacklig ({openWeakQuestions.length})
              </div>
              {openWeakQuestions.length === 0 ? (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  Alles aus den letzten Sessions sitzt! Keine offenen Schwachstellen.
                </div>
              ) : (
                openWeakQuestions.map((q) => {
                  const topic = allTopics.find((t) => t.id === q.itemId);
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-slate-700/70 bg-slate-900/60 p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                q.result === 'partial'
                                  ? 'bg-amber-500/20 text-amber-200'
                                  : 'bg-rose-500/20 text-rose-200'
                              }`}
                            >
                              {q.result === 'partial' ? '🟡 Teilweise' : '❌ Noch üben'}
                            </span>
                            {topic ? (
                              <button
                                type="button"
                                onClick={() => onNavigate('explorer', topic.id)}
                                className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300 hover:text-sky-200"
                              >
                                Thema {topic.number}: {topic.title}
                              </button>
                            ) : (
                              <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                                {q.itemId}
                              </span>
                            )}
                          </div>
                          <div className="font-semibold text-slate-100">{q.question}</div>
                          {(q.tip || q.idealAnswer) && (
                            <div className="text-[11px] text-slate-400">
                              {q.tip ? `Tipp: ${q.tip}` : `Ziel: ${q.idealAnswer}`}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => markQuestionMastered(q.id)}
                          title="Als verstanden abhaken (+8 XP, +4 Münzen)"
                          className="shrink-0 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200 transition hover:bg-emerald-400 hover:text-slate-950"
                        >
                          ✓ Verstanden
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
