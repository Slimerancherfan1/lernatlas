import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  ExternalLink,
  Flame,
  Gauge,
  GraduationCap,
  Headphones,
  Layers,
  Map as MapIcon,
  MessageSquareText,
  Network,
  RefreshCw,
  Shield,
  Sparkles,
  Star,
  Swords,
  Trees,
  Zap,
} from 'lucide-react';
import { computeActiveRpgBonuses, evaluateAchievements, SKILL_TREE_NODES } from '../data/rpgSystem';
import {
  buildCoachSessionPrompt,
  buildWorkflowStepPrompt,
  launchWithPrompt,
  resolveGeminiChatUrl,
} from '../services/geminiBridge';
import { useLearningStore } from '../store/useLearningStore';
import { ActiveView, FocusRealm } from '../types/learning';
import {
  buildExploreQueue,
  buildStudyQueue,
  computePendenzPriority,
  formatDueCountdown,
  formatEffort,
  GuideStep,
} from '../utils/companionGuide';
import { computeSubjectReadiness } from '../utils/examReadiness';
import {
  computeDailyMission,
  formatRelativeDue,
  getDecayStatus,
  getLevelInfo,
} from '../utils/spacedRepetition';
import {
  computePendenzReward,
  STUDY_WORKFLOW_STEPS,
  WORLD_ITEMS,
} from '../utils/workflow';
import { FoxSvg, OwlSvg } from './CompanionDock';

interface DailyCompassProps {
  activeSubjectId: string;
  focusRealm: FocusRealm;
  onSelectRealm: (realm: FocusRealm) => void;
  onSelectSubject: (subjectId: string) => void;
  onNavigate: (view: ActiveView, topicId?: string) => void;
  onNavigateToStep: (step: GuideStep) => void;
  onOpenVoice: () => void;
}

type DetailTab = 'quests' | 'path' | 'radar' | 'gemini';

export const DailyCompass: React.FC<DailyCompassProps> = ({
  activeSubjectId,
  focusRealm,
  onSelectRealm,
  onSelectSubject,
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

  const [heroGuide, setHeroGuide] = useState<'study' | 'explore'>(
    focusRealm === 'personal' ? 'explore' : 'study'
  );
  const [stepOffset, setStepOffset] = useState(0);
  const [detailTab, setDetailTab] = useState<DetailTab>('quests');
  const [checkingInbox, setCheckingInbox] = useState(false);
  const [inboxNotice, setInboxNotice] = useState<string | null>(null);
  const [geminiCopied, setGeminiCopied] = useState(false);

  useEffect(() => {
    if (focusRealm === 'study') setHeroGuide('study');
    else if (focusRealm === 'personal') setHeroGuide('explore');
    setStepOffset(0);
  }, [focusRealm]);

  const lvl = useMemo(() => getLevelInfo(state.profile.xp), [state.profile.xp]);
  const mission = useMemo(() => computeDailyMission(state, allTopics), [state, allTopics]);
  const studyQueue = useMemo(
    () => buildStudyQueue(state, allTopics, activeSubjectId),
    [state, allTopics, activeSubjectId]
  );
  const exploreQueue = useMemo(() => buildExploreQueue(state), [state]);

  const activeQueue = heroGuide === 'explore' ? exploreQueue : studyQueue;
  const activeStep = activeQueue[stepOffset % Math.max(1, activeQueue.length)];
  const upcomingQueue = useMemo(() => {
    if (activeQueue.length <= 1) return [];
    const idx = stepOffset % activeQueue.length;
    const rotated = [...activeQueue.slice(idx + 1), ...activeQueue.slice(0, idx)];
    return rotated.slice(0, 3);
  }, [activeQueue, stepOffset]);

  const subjects = useMemo(
    () => [
      { id: 'ph-nms', name: 'Deutsch · Linguistik' },
      ...(state.profile.customSubjects ?? []).map((s) => ({ id: s.id, name: s.name })),
    ],
    [state.profile.customSubjects]
  );

  const subjectTopics = useMemo(
    () => allTopics.filter((t) => t.subjectId === activeSubjectId),
    [allTopics, activeSubjectId]
  );
  const activeSubjectName =
    subjects.find((s) => s.id === activeSubjectId)?.name ?? 'Aktives Modul';

  const readinessReport = useMemo(
    () => computeSubjectReadiness(activeSubjectId, activeSubjectName, subjectTopics, state),
    [activeSubjectId, activeSubjectName, subjectTopics, state]
  );

  const rpgBonuses = useMemo(() => computeActiveRpgBonuses(state.profile), [state.profile]);
  const evaluatedAchievements = useMemo(
    () => evaluateAchievements(state, allTopics),
    [state, allTopics]
  );
  const claimableAchievements = evaluatedAchievements.filter((a) => a.claimable).length;

  const prioritizedPendenzen = useMemo(
    () =>
      (state.pendenzen ?? [])
        .filter((p) => p.status !== 'done')
        .map((item) => ({ item, prio: computePendenzPriority(item) }))
        .sort((a, b) => b.prio.score - a.prio.score),
    [state.pendenzen]
  );

  const nextDeadline = prioritizedPendenzen[0];
  const nextDeadlineDue = nextDeadline
    ? formatDueCountdown(nextDeadline.item.dueDate, nextDeadline.item.dueTime)
    : null;

  const subjectExploredCount = subjectTopics.filter((t) => {
    const p = state.topicProgress[t.id];
    const wfDone = STUDY_WORKFLOW_STEPS.some((s) => Boolean(p?.workflowSteps?.[s.id]));
    return wfDone || (p?.status ?? 'unexplored') !== 'unexplored';
  }).length;

  const totalExploredCount = allTopics.filter((t) => {
    const p = state.topicProgress[t.id];
    const wfDone = STUDY_WORKFLOW_STEPS.some((s) => Boolean(p?.workflowSteps?.[s.id]));
    return wfDone || (p?.status ?? 'unexplored') !== 'unexplored';
  }).length;

  const bibleMasteryAvg = useMemo(() => {
    const verses = state.bibleVerses ?? [];
    if (verses.length === 0) return 0;
    return Math.round(verses.reduce((sum, v) => sum + v.mastery, 0) / verses.length);
  }, [state.bibleVerses]);

  const bookStats = useMemo(() => {
    const books = state.books ?? [];
    const totalFacts = books.reduce((s, b) => s + b.facts.length, 0);
    const masteredFacts = books.reduce(
      (s, b) => s + b.facts.filter((f) => f.mastered).length,
      0
    );
    return { count: books.length, totalFacts, masteredFacts };
  }, [state.books]);

  const unlockedWorldCount = WORLD_ITEMS.filter((w) =>
    (state.profile.unlockedWorldItems ?? []).includes(w.id)
  ).length;
  const bossWinsCount = (state.profile.bossHistory ?? []).filter((b) => b.passed).length;

  const recentSessions = (state.profile.geminiSessions ?? []).slice(0, 4);
  const openWeakQuestions = useMemo(() => {
    const latestByKey = new Map<string, (typeof state.profile.questionHistory)[number]>();
    for (const q of state.profile.questionHistory ?? []) {
      const key = `${q.itemId}::${q.question.trim().toLowerCase()}`;
      if (!latestByKey.has(key)) latestByKey.set(key, q);
    }
    return Array.from(latestByKey.values())
      .filter((q) => q.result !== 'correct')
      .slice(0, 6);
  }, [state.profile.questionHistory]);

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
    if (!activeStep) return;
    if (activeStep.kind === 'pendenz' && activeStep.pendenzId) {
      setPendenzStatus(activeStep.pendenzId, 'done');
      setStepOffset(0);
    } else if (
      activeStep.kind === 'workflow_step' &&
      activeStep.topicId &&
      activeStep.workflowStep
    ) {
      toggleWorkflowStep(activeStep.topicId, activeStep.workflowStep);
      setStepOffset(0);
    }
  };

  const handleLaunchHeroGemini = () => {
    if (!activeStep) return;
    const url = resolveGeminiChatUrl(state.profile.geminiLinks);
    const topic = activeStep.topicId
      ? allTopics.find((t) => t.id === activeStep.topicId)
      : undefined;
    const prompt =
      topic && activeStep.workflowStep
        ? buildWorkflowStepPrompt(state, topic, activeStep.workflowStep)
        : buildCoachSessionPrompt(
            state,
            allTopics,
            heroGuide === 'explore' ? 'bible' : 'auto',
            Boolean(driveSync.status === 'synced' && driveSync.syncStatusDoc)
          );
    void launchWithPrompt(prompt, url);
    setGeminiCopied(true);
    window.setTimeout(() => setGeminiCopied(false), 2200);
  };

  const questsCompletedCount = state.profile.dailyQuests.filter((q) => q.completed).length;

  const standingPct =
    focusRealm === 'personal' ? bibleMasteryAvg : readinessReport.overallScore;
  const standingLabel =
    focusRealm === 'personal'
      ? `Bibelverse-Mastery Ø ${bibleMasteryAvg}% · ${bookStats.masteredFacts}/${bookStats.totalFacts} Buch-Facts`
      : `Prüfungsreife ${activeSubjectName}: ${readinessReport.overallScore}% (${readinessReport.verdictLabel})`;

  return (
    <div className="mx-auto max-w-[1360px] space-y-8 p-4 sm:p-6">
      {/* ================================================================= */}
      {/* 1. GUIDED HERO: WHERE YOU STAND + YOUR EXACT NEXT QUEST           */}
      {/* ================================================================= */}
      <section
        className={`glass-panel relative overflow-hidden rounded-3xl border p-5 sm:p-7 ${
          heroGuide === 'explore'
            ? 'border-sky-400/45 shadow-sky-950/50'
            : 'animate-glow-breathe border-amber-400/45'
        }`}
      >
        {/* Top Status Strip: Where you stand + Realm/Guide Toggle */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/12 px-3 py-1 text-[11px] font-bold text-amber-200">
              <Crown className="h-3.5 w-3.5 text-amber-300" />
              <span>
                Lv.{lvl.level} · {rpgBonuses.activeTitle}
              </span>
            </span>
            <span className="text-xs font-medium text-slate-300">{standingLabel}</span>
            <div className="hidden h-2 w-28 overflow-hidden rounded-full bg-slate-800 sm:block">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  focusRealm === 'personal'
                    ? 'bg-gradient-to-r from-sky-400 to-indigo-400'
                    : 'bg-gradient-to-r from-amber-400 to-emerald-400'
                }`}
                style={{ width: `${Math.max(4, standingPct)}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {focusRealm === 'both' && (
              <div className="flex items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-900/80 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setHeroGuide('study');
                    setStepOffset(0);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    heroGuide === 'study'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Fynn · Studium
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHeroGuide('explore');
                    setStepOffset(0);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    heroGuide === 'explore'
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Ollie · Bibel &amp; Buch
                </button>
              </div>
            )}

            {focusRealm !== 'both' && (
              <button
                type="button"
                onClick={() => onSelectRealm('both')}
                className="rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-[11px] font-semibold text-slate-300 transition hover:border-emerald-400/50 hover:text-emerald-200"
              >
                Auf «Beides» wechseln
              </button>
            )}
          </div>
        </div>

        {/* Hero Quest Content */}
        {activeStep && (
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <div
                className={`animate-float-gentle flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border shadow-lg ${
                  heroGuide === 'explore'
                    ? 'border-sky-400/50 bg-sky-500/20'
                    : 'border-amber-400/50 bg-amber-500/20'
                }`}
              >
                {heroGuide === 'explore' ? (
                  <OwlSvg className="h-11 w-11" />
                ) : (
                  <FoxSvg className="h-12 w-12" />
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-bold ${
                      heroGuide === 'explore'
                        ? 'border-sky-400/45 bg-sky-500/20 text-sky-200'
                        : 'border-amber-400/45 bg-amber-500/20 text-amber-200'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      {heroGuide === 'explore'
                        ? 'Ollies Empfehlung · Nächster Schritt'
                        : 'Fynns Empfehlung · Nächster Schritt'}
                    </span>
                  </span>
                  <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">
                    {activeStep.badge}
                  </span>
                  {activeStep.effortLabel && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800/80 px-2.5 py-0.5 text-[11px] text-slate-300">
                      <Clock className="h-3 w-3 text-sky-300" />~{activeStep.effortLabel}
                    </span>
                  )}
                  {activeStep.xpReward && activeStep.coinsReward && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 font-mono-code text-[11px] font-bold text-emerald-200">
                      +{activeStep.xpReward} XP · <Coins className="h-3 w-3 text-amber-300" />+
                      {activeStep.coinsReward}
                    </span>
                  )}
                </div>

                <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {activeStep.title}
                </h1>
                <p className="text-xs font-medium text-slate-400">{activeStep.subtitle}</p>
                <p
                  className={`max-w-2xl rounded-xl border px-3.5 py-2 text-sm leading-relaxed ${
                    heroGuide === 'explore'
                      ? 'border-sky-400/25 bg-sky-500/10 text-sky-100'
                      : 'border-amber-400/20 bg-amber-500/10 text-amber-100'
                  }`}
                >
                  {activeStep.fynnQuestion ?? activeStep.reason}
                </p>
              </div>
            </div>

            {/* Primary CTA Stack */}
            <div className="flex flex-wrap items-center gap-2.5 lg:min-w-[235px] lg:flex-col lg:items-stretch">
              <button
                onClick={() => onNavigateToStep(activeStep)}
                className={`animate-shimmer flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-slate-950 shadow-lg transition hover:brightness-110 ${
                  heroGuide === 'explore'
                    ? 'bg-gradient-to-r from-sky-400 to-cyan-300 shadow-sky-500/20'
                    : 'bg-gradient-to-r from-amber-400 to-orange-400 shadow-amber-500/25'
                }`}
              >
                <span>Jetzt starten</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {(activeStep.kind === 'pendenz' || activeStep.kind === 'workflow_step') && (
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
                  onClick={handleLaunchHeroGemini}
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
                  <span>Nächster</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Upcoming Path Strip */}
        {upcomingQueue.length > 0 && (
          <div className="mt-5 border-t border-slate-800/80 pt-4">
            <div className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Danach auf deinem Pfad
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {upcomingQueue.map((step, idx) => (
                <button
                  key={step.id}
                  onClick={() => onNavigateToStep(step)}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-left transition hover:border-amber-400/45 hover:bg-slate-900"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      #{idx + 2} · {step.badge}
                    </div>
                    <div className="mt-0.5 truncate text-xs font-bold text-white">{step.title}</div>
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
      </section>

      {/* ================================================================= */}
      {/* 2. RPG MENU PORTALS (CLEARLY GROUPED BY REALM & GAME)             */}
      {/* ================================================================= */}
      <section className="space-y-6">
        {/* Group A: Studium & Karriere */}
        {focusRealm !== 'personal' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-amber-300" />
                <h2 className="font-display text-base font-bold tracking-wide text-amber-100">
                  Studium &amp; Karriere
                </h2>
                <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                  {activeSubjectName}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {subjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectSubject(s.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      s.id === activeSubjectId
                        ? 'border border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                        : 'border border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {/* Portal: Weltkarte & Themen */}
              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="portal-card group flex flex-col justify-between rounded-2xl border border-amber-400/30 bg-[#121c33]/90 p-5 text-left hover:border-amber-300/60"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
                      <MapIcon className="h-5 w-5" />
                    </div>
                    <span className="font-mono-code text-xs font-bold text-amber-200">
                      {subjectExploredCount}/{subjectTopics.length} Themen
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-base font-bold text-white group-hover:text-amber-200">
                    Weltkarte &amp; Themen
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Alle Themen von aussen nach innen erkunden, Mindmaps bauen &amp; 5-Schritte-Ablauf abhaken.
                  </p>
                </div>
                <div className="mt-4 space-y-2">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-400"
                      style={{
                        width: `${Math.round(
                          (subjectExploredCount / Math.max(1, subjectTopics.length)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold text-amber-200">
                    <span>Karte öffnen</span>
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                  </div>
                </div>
              </button>

              {/* Portal: Prüfungsreife */}
              <button
                type="button"
                onClick={() => onNavigate('tracker')}
                className="portal-card group flex flex-col justify-between rounded-2xl border border-emerald-400/30 bg-[#121c33]/90 p-5 text-left hover:border-emerald-300/60"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
                      <Gauge className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono-code text-xs font-bold text-emerald-200">
                      {readinessReport.overallScore}%
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-base font-bold text-white group-hover:text-emerald-200">
                    Meilenstein-Karte &amp; Reife
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                    {readinessReport.blockers[0] ?? 'Alle Hauptkriterien auf Kurs!'}
                  </p>
                </div>
                <div className="mt-4 space-y-2">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400"
                      style={{ width: `${readinessReport.overallScore}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold text-emerald-200">
                    <span>{readinessReport.verdictLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                  </div>
                </div>
              </button>

              {/* Portal: Prüfungen & Pendenzen */}
              <button
                type="button"
                onClick={() => onNavigate('deadlines')}
                className="portal-card group flex flex-col justify-between rounded-2xl border border-rose-400/30 bg-[#121c33]/90 p-5 text-left hover:border-rose-300/60"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-400/35 bg-rose-500/15 text-rose-300">
                      <CalendarClock className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-rose-400/40 bg-rose-500/15 px-2.5 py-0.5 font-mono-code text-xs font-bold text-rose-200">
                      {prioritizedPendenzen.length} offen
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-base font-bold text-white group-hover:text-rose-200">
                    Prüfungen &amp; Pendenzen
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                    {nextDeadline
                      ? `Als Nächstes: ${nextDeadline.item.title} (${nextDeadlineDue?.text})`
                      : 'Keine offenen Termine — einfach neue per Sprache einsprechen.'}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs font-semibold text-rose-200">
                  <span>Termine &amp; Diktat öffnen</span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Group B: Persönlich · Bibelverse & Bücher */}
        {focusRealm !== 'study' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <BookMarked className="h-4 w-4 text-sky-300" />
              <h2 className="font-display text-base font-bold tracking-wide text-sky-100">
                Persönlich · Bibelverse &amp; Bücher
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Portal: Bibelverse */}
              <button
                type="button"
                onClick={() => onNavigate('bible')}
                className="portal-card group flex flex-col justify-between rounded-2xl border border-sky-400/30 bg-[#111d35]/90 p-5 text-left hover:border-sky-300/60"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-300">
                      <BookMarked className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 font-mono-code text-xs font-bold text-sky-200">
                      {mission.dueVerses.length} fällig · Ø {bibleMasteryAvg}%
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-base font-bold text-white group-hover:text-sky-200">
                    Heiligtum der Bibelverse
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Wortwörtliches Auswendiglernen in 4 Stufen (Sinnabschnitte, Lückentext, Anfangsbuchstaben &amp; freier Abruf).
                  </p>
                </div>
                <div className="mt-4 space-y-2">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-400"
                      style={{ width: `${bibleMasteryAvg}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold text-sky-200">
                    <span>{state.bibleVerses.length} Verse im Bestand</span>
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                  </div>
                </div>
              </button>

              {/* Portal: Bücher & Notizen */}
              <button
                type="button"
                onClick={() => onNavigate('books')}
                className="portal-card group flex flex-col justify-between rounded-2xl border border-indigo-400/30 bg-[#111d35]/90 p-5 text-left hover:border-indigo-300/60"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-400/35 bg-indigo-500/15 text-indigo-300">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-indigo-400/40 bg-indigo-500/15 px-2.5 py-0.5 font-mono-code text-xs font-bold text-indigo-200">
                      {bookStats.count} Bücher · {bookStats.masteredFacts}/{bookStats.totalFacts} Facts
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-base font-bold text-white group-hover:text-indigo-200">
                    Bücher &amp; Obsidian-Notizen
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Kern-Erkenntnisse sammeln, im Selbsttest abrufen und direkt per Obsidian-Markdown importieren/exportieren.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs font-semibold text-indigo-200">
                  <span>Bibliothek öffnen</span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Group C: Trainings-Arena & RPG-Spielwelt (connects EVERYTHING around the game) */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-4 text-emerald-300" />
            <h2 className="font-display text-base font-bold tracking-wide text-emerald-100">
              Trainings-Arena &amp; RPG-Spielwelt
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {/* Portal: Trainings-Arena (Curveballs + Teddy + Boss) */}
            <div className="portal-card flex flex-col justify-between rounded-2xl border border-purple-400/30 bg-[#121c33]/90 p-5">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-400/35 bg-purple-500/15 text-purple-300">
                    <Zap className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-purple-400/40 bg-purple-500/15 px-2.5 py-0.5 font-mono-code text-xs font-bold text-purple-200">
                    {focusRealm === 'personal'
                      ? 'Bibel & Buch aktiv'
                      : `${bossWinsCount} Boss-Siege`}
                  </span>
                </div>
                <h3 className="mt-3.5 text-base font-bold text-white">Trainings-Arena</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {focusRealm === 'personal'
                    ? 'Teste Bibelverse & Bücher mit Transfer-Curveballs oder erkläre sie dem Teddybär in eigenen Worten.'
                    : 'Verknüpft Studium, Bibel & Bücher: Transferfragen meistern, dem Teddy erklären & Endbosse besiegen.'}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('curveball')}
                  className="flex items-center gap-1 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200 transition hover:bg-sky-500/25"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Curveballs</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('teddy')}
                  className="flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Teddybär</span>
                </button>
                {focusRealm !== 'personal' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('boss')}
                    className="flex items-center gap-1 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span>Boss-Fight</span>
                  </button>
                )}
              </div>
            </div>

            {/* Portal: Held & Skilltree */}
            <button
              type="button"
              onClick={() => onNavigate('skills')}
              className="portal-card group flex flex-col justify-between rounded-2xl border border-sky-400/35 bg-[#121c33]/90 p-5 text-left hover:border-sky-300/70"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-500/15 text-sky-300">
                    <Network className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {claimableAchievements > 0 && (
                      <span className="rounded-full bg-emerald-400 px-2 py-0.5 font-mono-code text-[10px] font-bold text-slate-950">
                        {claimableAchievements} neu!
                      </span>
                    )}
                    <span className="rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 font-mono-code text-xs font-bold text-amber-200">
                      {rpgBonuses.availableSkillPoints} SP
                    </span>
                  </div>
                </div>
                <h3 className="mt-3.5 text-base font-bold text-white group-hover:text-sky-200">
                  {rpgBonuses.heroClass ? rpgBonuses.heroClass.name : 'Klasse & Skilltree'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {rpgBonuses.unlockedSkillCount}/{SKILL_TREE_NODES.length} Konstellations-Knoten aktiv · schalte Boni für Studium, Gedächtnis &amp; Reallife frei.
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs font-semibold text-sky-200">
                <span className="flex items-center gap-1">
                  <Shield className="h-3.5 w-3.5" />
                  <span>Skilltree &amp; Achievements</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
              </div>
            </button>

            {/* Portal: Meine Welt */}
            <button
              type="button"
              onClick={() => onNavigate('world')}
              className="portal-card group flex flex-col justify-between rounded-2xl border border-emerald-400/35 bg-[#121c33]/90 p-5 text-left hover:border-emerald-300/70"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
                    <Trees className="h-5 w-5" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 font-mono-code text-xs font-bold text-amber-200">
                    <Coins className="h-3 w-3" />
                    {state.profile.coins ?? 0}
                  </span>
                </div>
                <h3 className="mt-3.5 text-base font-bold text-white group-hover:text-emerald-200">
                  Meine Lern-Insel
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Baue mit verdienten Münzen deine Insel aus — inklusive Garten der Stille &amp; Ollies Lese-Baumhaus.
                </p>
              </div>
              <div className="mt-4 space-y-2">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300"
                    style={{
                      width: `${Math.round((unlockedWorldCount / WORLD_ITEMS.length) * 100)}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-200">
                  <span>
                    {unlockedWorldCount}/{WORLD_ITEMS.length} Bauwerke errichtet
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 3. CLEAN TABBED DETAIL HUB ("HEUTE IM DETAIL")                    */}
      {/* ================================================================= */}
      <section className="glass-panel rounded-3xl border border-slate-800 p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Heute im Detail</h2>
            <p className="text-xs text-slate-400">
              Alle Details sauber gebündelt — wähle genau den Bereich, den du gerade brauchst.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-slate-950/60 p-1">
            <button
              type="button"
              onClick={() => setDetailTab('quests')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                detailTab === 'quests'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>
                Tages-Quests ({questsCompletedCount}/{state.profile.dailyQuests.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setDetailTab('path')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                detailTab === 'path'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{focusRealm === 'personal' ? 'Bibel & Bücher' : '5-Schritte-Ablauf'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDetailTab('radar')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                detailTab === 'radar'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Spaced Repetition</span>
            </button>
            <button
              type="button"
              onClick={() => setDetailTab('gemini')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                detailTab === 'gemini'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              <span>
                Gemini &amp; Log
                {openWeakQuestions.length > 0 ? ` (${openWeakQuestions.length})` : ''}
              </span>
            </button>
          </div>
        </div>

        {/* TAB 1: Tages-Quests + Nächste Pendenzen */}
        {detailTab === 'quests' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-amber-100">
                  <Flame className="h-4 w-4 text-orange-400" />
                  <span>Tages-Quests</span>
                </h3>
                <span className="text-xs text-slate-400">
                  {questsCompletedCount}/{state.profile.dailyQuests.length} erledigt
                </span>
              </div>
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

            {focusRealm !== 'personal' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-rose-200">
                    <CalendarClock className="h-4 w-4 text-rose-400" />
                    <span>Dringendste Prüfungen &amp; Pendenzen</span>
                  </h3>
                  <button
                    onClick={() => onNavigate('deadlines')}
                    className="text-xs font-semibold text-amber-300 hover:text-amber-200"
                  >
                    Alle verwalten →
                  </button>
                </div>

                {prioritizedPendenzen.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
                    Keine offenen Pendenzen! Neue Termine kannst du jederzeit per Sprache einsprechen.
                  </div>
                ) : (
                  prioritizedPendenzen.slice(0, 4).map(({ item, prio }) => {
                    const due = formatDueCountdown(item.dueDate, item.dueTime);
                    const reward = computePendenzReward(item);
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-700/70 bg-slate-900/60 p-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                            <span
                              className={item.category === 'exam' ? 'text-rose-300' : 'text-sky-300'}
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
                            <span className="text-slate-400">
                              ~{formatEffort(item.estimatedMinutes)}
                            </span>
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
                  })
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-bold text-sky-200">
                  <BookMarked className="h-4 w-4 text-sky-300" />
                  <span>Heute fällige Bibelverse</span>
                </h3>
                {mission.dueVerses.length === 0 ? (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
                    Alle Bibelverse sind aktuell aufgefrischt! Du kannst jederzeit weitere Verse oder Bücher vertiefen.
                  </div>
                ) : (
                  mission.dueVerses.slice(0, 4).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() =>
                        onNavigateToStep({
                          id: `verse-${v.id}`,
                          companion: 'explore',
                          kind: 'bible',
                          title: v.reference,
                          subtitle: v.theme,
                          badge: 'Fällig',
                          reason: v.theme,
                          score: 100,
                          targetView: 'bible',
                          verseId: v.id,
                        })
                      }
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-700/70 bg-slate-900/60 p-3 text-left transition hover:border-sky-400/50"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white">{v.reference}</div>
                        <div className="truncate text-xs text-slate-400">{v.theme}</div>
                      </div>
                      <span className="font-mono-code text-xs font-bold text-sky-300">
                        {v.mastery}%
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: 5-Schritte-Ablauf (or Bibel & Bücher Overview in personal mode) */}
        {detailTab === 'path' && focusRealm !== 'personal' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-400">
                Pre-Study → Mindmap → Seminar &amp; Details → Mindmap skinnen → Curveballs &amp; Flashcards ({activeSubjectName})
              </p>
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
        )}

        {detailTab === 'path' && focusRealm === 'personal' && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
                Deine Bibelverse
              </div>
              {state.bibleVerses.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() =>
                    onNavigateToStep({
                      id: `v-${v.id}`,
                      companion: 'explore',
                      kind: 'bible',
                      title: v.reference,
                      subtitle: v.theme,
                      badge: 'Bibelvers',
                      reason: v.theme,
                      score: 80,
                      targetView: 'bible',
                      verseId: v.id,
                    })
                  }
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/65 p-3 text-left transition hover:border-sky-400/50"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white">{v.reference}</div>
                    <div className="truncate text-xs text-slate-400">{v.theme}</div>
                  </div>
                  <span className="font-mono-code text-xs font-bold text-sky-300">{v.mastery}%</span>
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                Deine Bücher &amp; Notizen
              </div>
              {state.books.map((b) => {
                const done = b.facts.filter((f) => f.mastered).length;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() =>
                      onNavigateToStep({
                        id: `b-${b.id}`,
                        companion: 'explore',
                        kind: 'book',
                        title: b.title,
                        subtitle: b.author,
                        badge: 'Buch',
                        reason: b.bigPicture,
                        score: 70,
                        targetView: 'books',
                        bookId: b.id,
                      })
                    }
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/65 p-3 text-left transition hover:border-indigo-400/50"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white">{b.title}</div>
                      <div className="truncate text-xs text-slate-400">{b.author}</div>
                    </div>
                    <span className="font-mono-code text-xs font-bold text-indigo-300">
                      {done}/{b.facts.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: Spaced Repetition Radar + Nach Interesse entdecken */}
        {detailTab === 'radar' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-amber-100">
                  <Clock className="h-4 w-4 text-amber-300" />
                  <span>Spaced-Repetition-Radar</span>
                </h3>
                <span className="text-xs text-slate-400">Automatische Auffrischung</span>
              </div>

              {focusRealm !== 'personal' ? (
                <>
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

                  {totalExploredCount === 0 && (
                    <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
                      Sobald du dein erstes Thema im 5-Schritte-Ablauf startest, plant LernAtlas hier automatisch deine Spaced-Repetition-Termine.
                    </div>
                  )}
                </>
              ) : (
                state.bibleVerses.slice(0, 5).map((v) => (
                  <button
                    key={v.id}
                    onClick={() => onNavigate('bible')}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-700/70 bg-slate-900/60 p-3 text-left transition hover:border-sky-400/50"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-100">{v.reference}</div>
                      <div className="text-xs text-slate-400">
                        {formatRelativeDue(v.nextReviewAt)}
                      </div>
                    </div>
                    <span className="font-mono-code text-xs font-bold text-sky-300">
                      {v.mastery}%
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-bold text-amber-100">
                <Star className="h-4 w-4 text-amber-400" />
                <span>Nach Interesse entdecken</span>
              </h3>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {focusRealm !== 'personal' &&
                  mission.curiosityPicks.map((t) => (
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
                      <div className="mt-1 line-clamp-2 text-xs text-slate-400">
                        {t.bigPicture}
                      </div>
                    </button>
                  ))}
                {focusRealm !== 'study' && (
                  <>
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
                    <button
                      onClick={() => onNavigate('books')}
                      className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3 text-left transition hover:border-indigo-400/60"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Bücher &amp; Notizen</span>
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-white">
                        {bookStats.count} Bücher
                      </div>
                      <div className="mt-1 text-xs text-slate-300">
                        Obsidian-Import &amp; Selbsttest-Quiz
                      </div>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Gemini Abfrage-Verlauf + Verdiente Fortschritte */}
        {detailTab === 'gemini' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-400">
                Sieh genau, welche Fragen in deinen Sprach-/Chat-Sessions sassen, welche noch wacklig sind und was du zuletzt verdient hast.
              </p>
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

            <div className="grid gap-5 lg:grid-cols-3">
              {/* Recent Gemini Sessions */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Letzte Abfrage-Sessions
                </div>
                {recentSessions.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-700 p-4 text-xs text-slate-400">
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
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Open Weak Questions */}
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
                              {topic && (
                                <button
                                  type="button"
                                  onClick={() => onNavigate('explorer', topic.id)}
                                  className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300 hover:text-sky-200"
                                >
                                  Thema {topic.number}
                                </button>
                              )}
                            </div>
                            <div className="font-semibold text-slate-100">{q.question}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => markQuestionMastered(q.id)}
                            title="Als verstanden abhaken (+8 XP, +4 Münzen)"
                            className="shrink-0 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2 py-1 text-[11px] font-bold text-emerald-200 transition hover:bg-emerald-400 hover:text-slate-950"
                          >
                            ✓
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Activity Log */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  <Award className="h-3.5 w-3.5" />
                  <span>Verdiente Fortschritte</span>
                </div>
                {state.profile.activityLog.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-700 p-4 text-xs text-slate-400">
                    Alles bei 0 gestartet! Hake deinen ersten Schritt ab, um dir echte XP &amp; Münzen zu verdienen.
                  </div>
                ) : (
                  state.profile.activityLog.slice(0, 5).map((act) => (
                    <div
                      key={act.id}
                      className="flex items-center justify-between rounded-xl bg-slate-900/60 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 truncate text-slate-200">
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                        <span className="truncate">{act.label}</span>
                      </div>
                      {act.xpEarned > 0 && (
                        <span className="shrink-0 font-mono-code font-semibold text-emerald-300">
                          +{act.xpEarned} XP
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
