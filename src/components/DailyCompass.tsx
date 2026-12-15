import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Ban,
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
  Gift,
  GraduationCap,
  Headphones,
  Layers,
  Map as MapIcon,
  MessageSquareText,
  Network,
  Play,
  RefreshCw,
  Shield,
  Sparkles,
  Square,
  Star,
  Swords,
  Trees,
  Zap,
} from 'lucide-react';
import {
  CHEST_TARGET_ACTIONS,
  getDailyDirectBounty,
  getDailyDiscoverySpot,
  getDailyMerchantState,
  getWeeklyRaidState,
} from '../data/realLifeShop';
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
  formatWorkedAt,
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
  getActiveWorkflowSteps,
  getWorkflowProgressCounts,
  isWorkflowStepSkipped,
  STUDY_WORKFLOW_STEPS,
  WORLD_ITEMS,
} from '../utils/workflow';
import { FoxSvg, OwlSvg } from './CompanionDock';
import { FocusSprintWidget } from './FocusSprintWidget';
import { SurpriseSpotWidget } from './SurpriseSpotWidget';

interface DailyCompassProps {
  activeSubjectId: string;
  focusRealm: FocusRealm;
  onSelectRealm: (realm: FocusRealm) => void;
  onSelectSubject: (subjectId: string) => void;
  onNavigate: (view: ActiveView, topicId?: string) => void;
  onNavigateToStep: (step: GuideStep, markStarted?: boolean) => void;
  onOpenVoice: () => void;
  onOpenCampfire?: () => void;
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
  onOpenCampfire,
}) => {
  const {
    state,
    allTopics,
    setPendenzStatus,
    togglePendenzSubtask,
    addPendenzSubtask,
    setPendenzActiveSubtask,
    markQuestStarted,
    toggleWorkflowStep,
    markQuestionMastered,
    claimDailyBounty,
    claimWeeklyRaid,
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
  const [heroSubtaskInput, setHeroSubtaskInput] = useState('');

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
  const activePendenz = useMemo(
    () =>
      activeStep?.kind === 'pendenz' && activeStep.pendenzId
        ? (state.pendenzen ?? []).find((p) => p.id === activeStep.pendenzId)
        : undefined,
    [activeStep, state.pendenzen]
  );
  const activeTopic = useMemo(() => {
    if (!activeStep) return undefined;
    if (activeStep.topicId) {
      return allTopics.find((t) => t.id === activeStep.topicId);
    }
    if (activePendenz?.linkedTopicIds?.[0]) {
      return allTopics.find((t) => t.id === activePendenz.linkedTopicIds?.[0]);
    }
    if (activePendenz?.subjectId) {
      return allTopics.find((t) => t.subjectId === activePendenz.subjectId);
    }
    return undefined;
  }, [activeStep, activePendenz, allTopics]);

  const isActiveStarted = Boolean(
    activePendenz
      ? activePendenz.status === 'in_progress' ||
          Boolean(state.profile.startedQuestIds?.[activeStep?.id ?? '']) ||
          (activePendenz.subtasks ?? []).some((s) => s.done)
      : activeStep &&
          (Boolean(state.profile.startedQuestIds?.[activeStep.id]) ||
            (activeStep.topicId &&
              getWorkflowProgressCounts(state.topicProgress[activeStep.topicId]).done > 0))
  );
  const activeWorkedAtLabel = formatWorkedAt(
    activePendenz
      ? activePendenz.lastWorkedAt ?? activePendenz.startedAt
      : activeStep?.topicId
      ? state.topicProgress[activeStep.topicId]?.lastWorkedAt ??
        state.profile.startedQuestIds?.[activeStep.id]
      : activeStep
      ? state.profile.startedQuestIds?.[activeStep.id]
      : null
  );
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

  const todayStr = new Date().toISOString().slice(0, 10);
  const dailyBounty = useMemo(() => getDailyDirectBounty(state, todayStr), [state, todayStr]);
  const weeklyRaid = useMemo(() => getWeeklyRaidState(state), [state]);
  const dailyComboCount =
    state.profile.dailyCombo?.date === todayStr ? state.profile.dailyCombo.count : 0;
  const fynnMood =
    dailyComboCount >= 6
      ? '🔥 Legendärer Flow!'
      : dailyComboCount >= 3
      ? '⚡ Im Lern-Flow'
      : dailyComboCount >= 1
      ? '✨ Motiviert'
      : '🦊 Bereit zum Start';
  const dailyMerchant = useMemo(() => getDailyMerchantState(todayStr), [todayStr]);
  const dailyDiscovery = useMemo(
    () => getDailyDiscoverySpot(todayStr, focusRealm),
    [todayStr, focusRealm]
  );
  const discoveryClaimed = (state.profile.claimedDiscoveryDates ?? []).includes(todayStr);
  const chestCharge =
    state.profile.dailyActionTracker?.date === todayStr
      ? state.profile.dailyActionTracker.chestCharge
      : 0;
  const chestClaimedToday = (state.profile.claimedChestDates ?? []).includes(todayStr);
  const chestReady = chestCharge >= CHEST_TARGET_ACTIONS && !chestClaimedToday;
  const activeVouchersCount = (state.profile.realLifeVouchers ?? []).length;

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
      {/* 1B. DEEP-WORK FOKUS-SPRINT & WOCHEN-RAID                          */}
      {/* ================================================================= */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <FocusSprintWidget onOpenCampfire={onOpenCampfire} />
        </div>
        <div className="glass-panel flex flex-col justify-between rounded-3xl border border-amber-300/80 p-5 shadow-lg lg:col-span-5 dark:border-amber-400/35">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                {weeklyRaid.icon} Wochen-Raid ({weeklyRaid.weekKey})
              </span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono-code text-[11px] font-extrabold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                {weeklyRaid.current}/{weeklyRaid.target}
              </span>
            </div>
            <h3 className="mt-1 font-display text-base font-black text-slate-900 dark:text-white">
              {weeklyRaid.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-violet-200/85">
              {weeklyRaid.description}
            </p>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-violet-950">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-violet-500 transition-all duration-500"
                style={{ width: `${Math.max(4, weeklyRaid.progressPct)}%` }}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-code text-[11px] font-bold text-violet-700 dark:text-amber-200">
              Beute: +{weeklyRaid.rewardXp} XP · +{weeklyRaid.rewardCoins} M · +{weeklyRaid.rewardStreakShields} 🛡️
            </span>
            {weeklyRaid.claimed ? (
              <span className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
                Abgeholt ✓
              </span>
            ) : weeklyRaid.completed ? (
              <button
                type="button"
                onClick={() => claimWeeklyRaid()}
                className="game-btn-gold animate-shimmer rounded-xl px-3.5 py-1.5 text-xs font-extrabold"
              >
                Raid-Beute abholen!
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-slate-500 dark:text-violet-300/75">
                Noch {weeklyRaid.target - weeklyRaid.current} offen
              </span>
            )}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 1. ROYAL VIOLET & GOLD HERO QUEST STAGE                           */}
      {/* ================================================================= */}
      <section className="animate-glow-breathe relative overflow-hidden rounded-3xl border border-violet-200 bg-gradient-to-br from-white via-[#faf6ff] to-[#fffbeb] p-5 shadow-xl shadow-violet-900/10 sm:p-7 dark:border-violet-500/35 dark:from-[#1d1436] dark:via-[#17102c] dark:to-[#24192b] dark:shadow-black/50">
        {/* Decorative ambient glow orbs */}
        <div
          className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-amber-300/25 blur-3xl dark:bg-amber-500/15"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-violet-400/20 blur-3xl dark:bg-violet-600/20"
          aria-hidden="true"
        />

        {/* Top Status Ribbon */}
        <div className="relative mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 pb-4 dark:border-violet-500/20">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-gradient-to-r from-amber-100 to-yellow-100 px-3 py-1 text-xs font-extrabold text-amber-900 shadow-xs dark:border-amber-400/45 dark:from-amber-500/20 dark:to-yellow-500/15 dark:text-amber-200">
              <Crown className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
              <span>
                Lv.{lvl.level} · {rpgBonuses.activeTitle}
              </span>
            </span>

            <span className="inline-flex items-center rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-800 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-200">
              {fynnMood}
            </span>

            <span className="text-xs font-semibold text-slate-600 dark:text-violet-200/90">
              {standingLabel}
            </span>

            <div className="hidden h-2.5 w-32 overflow-hidden rounded-full bg-violet-100 ring-1 ring-violet-200/80 sm:block dark:bg-violet-950 dark:ring-violet-500/30">
              <div
                className="animate-shimmer h-full rounded-full bg-gradient-to-r from-violet-600 via-purple-500 to-amber-400 transition-all duration-500"
                style={{ width: `${Math.max(4, standingPct)}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {focusRealm === 'both' && (
              <div className="flex items-center gap-1 rounded-2xl border border-violet-200 bg-violet-50/90 p-1 dark:border-violet-500/30 dark:bg-[#130d24]">
                <button
                  type="button"
                  onClick={() => {
                    setHeroGuide('study');
                    setStepOffset(0);
                  }}
                  className={`rounded-xl px-3 py-1 text-[11px] font-extrabold transition ${
                    heroGuide === 'study'
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-amber-950 shadow-xs'
                      : 'text-slate-600 hover:text-violet-800 dark:text-violet-300 dark:hover:text-white'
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
                  className={`rounded-xl px-3 py-1 text-[11px] font-extrabold transition ${
                    heroGuide === 'explore'
                      ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-violet-800 dark:text-violet-300 dark:hover:text-white'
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
                className="rounded-xl border border-violet-200 bg-white px-3 py-1.5 text-[11px] font-bold text-violet-700 transition hover:border-violet-400 hover:bg-violet-50 dark:border-violet-500/30 dark:bg-[#1e1538] dark:text-violet-200"
              >
                Auf «Beides» wechseln
              </button>
            )}
          </div>
        </div>

        {/* Hero Quest Spotlight */}
        {activeStep && (
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4 sm:gap-5">
              {/* Companion Pedestal */}
              <div className="relative shrink-0">
                <div
                  className={`animate-float-gentle flex h-18 w-18 items-center justify-center rounded-3xl border-2 shadow-lg ${
                    heroGuide === 'explore'
                      ? 'border-violet-300 bg-gradient-to-br from-violet-100 to-purple-50 shadow-violet-500/20 dark:border-violet-400/55 dark:from-violet-600/25 dark:to-purple-900/40'
                      : 'border-amber-300 bg-gradient-to-br from-amber-100 via-yellow-50 to-white shadow-amber-500/20 dark:border-amber-400/55 dark:from-amber-500/25 dark:to-orange-900/30'
                  }`}
                >
                  {heroGuide === 'explore' ? (
                    <OwlSvg className="h-12 w-12" />
                  ) : (
                    <FoxSvg className="h-13 w-13" />
                  )}
                </div>
                <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-violet-700 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-amber-200 shadow">
                  {heroGuide === 'explore' ? 'Ollie' : 'Fynn'}
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {isActiveStarted ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/70 bg-emerald-100 px-3 py-0.5 text-xs font-extrabold text-emerald-900 shadow-xs dark:border-emerald-400/55 dark:bg-emerald-500/20 dark:text-emerald-200">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                      <span>
                        In Arbeit · Gestartet
                        {activeWorkedAtLabel ? ` (${activeWorkedAtLabel})` : ''}
                      </span>
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-extrabold ${
                        heroGuide === 'explore'
                          ? 'border-violet-300 bg-violet-100 text-violet-800 dark:border-violet-400/45 dark:bg-violet-500/20 dark:text-violet-200'
                          : 'border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-400/45 dark:bg-amber-500/20 dark:text-amber-200'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />
                      <span>Aktive Haupt-Quest</span>
                    </span>
                  )}

                  <span className="rounded-full border border-violet-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-violet-700 dark:border-violet-500/30 dark:bg-[#231942] dark:text-violet-200">
                    {activeStep.badge}
                  </span>

                  {activeStep.effortLabel && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-violet-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-[#231942] dark:text-violet-200">
                      <Clock className="h-3 w-3 text-violet-600 dark:text-violet-300" />~
                      {activeStep.effortLabel}
                    </span>
                  )}

                  {activeStep.xpReward && activeStep.coinsReward && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-gradient-to-r from-amber-50 to-yellow-100 px-2.5 py-0.5 font-mono-code text-[11px] font-extrabold text-amber-900 dark:border-amber-400/40 dark:from-amber-500/20 dark:to-yellow-500/15 dark:text-amber-200">
                      +{activeStep.xpReward} XP · <Coins className="h-3 w-3 text-amber-500" />+
                      {activeStep.coinsReward}
                    </span>
                  )}
                </div>

                <h1 className="font-display text-2xl font-black tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                  {activeStep.title}
                </h1>
                <p className="text-xs font-semibold text-slate-500 dark:text-violet-300/80">
                  {activeStep.subtitle}
                </p>

                <p
                  className={`max-w-2xl rounded-2xl border px-4 py-2.5 text-sm font-medium leading-relaxed ${
                    heroGuide === 'explore'
                      ? 'border-violet-200 bg-white/85 text-violet-950 shadow-xs dark:border-violet-400/30 dark:bg-violet-500/12 dark:text-violet-100'
                      : 'border-amber-200 bg-white/90 text-slate-800 shadow-xs dark:border-amber-400/25 dark:bg-amber-500/10 dark:text-amber-100'
                  }`}
                >
                  {activeStep.fynnQuestion ?? activeStep.reason}
                </p>

                {/* Unterschritte dieser Quest */}
                {activePendenz && (
                  <div className="max-w-2xl space-y-2 rounded-2xl border border-violet-200/80 bg-white/85 p-3.5 shadow-xs dark:border-violet-500/30 dark:bg-[#140e27]/85">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-amber-300">
                        Unterschritte dieser Quest
                      </span>
                      {(activePendenz.subtasks ?? []).length > 0 && (
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-violet-100 dark:bg-violet-950">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all"
                              style={{
                                width: `${Math.round(
                                  ((activePendenz.subtasks ?? []).filter((s) => s.done).length /
                                    Math.max(1, (activePendenz.subtasks ?? []).length)) *
                                    100
                                )}%`,
                              }}
                            />
                          </div>
                          <span className="font-mono-code text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                            {(activePendenz.subtasks ?? []).filter((s) => s.done).length}/
                            {(activePendenz.subtasks ?? []).length}
                          </span>
                        </div>
                      )}
                    </div>

                    {(activePendenz.subtasks ?? []).length > 0 && (
                      <div className="space-y-1.5">
                        {(activePendenz.subtasks ?? []).map((sub) => {
                          const isActiveSub =
                            !sub.done && activePendenz.activeSubtaskId === sub.id;
                          const subWorked = formatWorkedAt(sub.workedAt);
                          return (
                            <div
                              key={sub.id}
                              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs transition ${
                                sub.done
                                  ? 'border-emerald-200 bg-emerald-50/70 text-slate-400 dark:border-emerald-500/25 dark:bg-emerald-500/10'
                                  : isActiveSub
                                  ? 'border-amber-400 bg-amber-50/90 text-slate-900 dark:border-amber-400/60 dark:bg-amber-500/15 dark:text-white'
                                  : 'border-violet-100 bg-violet-50/40 text-slate-800 dark:border-violet-500/20 dark:bg-[#1c1435] dark:text-violet-100'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => togglePendenzSubtask(activePendenz.id, sub.id)}
                                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                              >
                                {sub.done ? (
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Square className="h-4 w-4 shrink-0 text-violet-400 dark:text-violet-500" />
                                )}
                                <span
                                  className={`truncate ${
                                    sub.done ? 'line-through text-slate-400' : 'font-semibold'
                                  }`}
                                >
                                  {sub.label}
                                </span>
                              </button>

                              {!sub.done && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPendenzActiveSubtask(
                                      activePendenz.id,
                                      isActiveSub ? null : sub.id
                                    )
                                  }
                                  className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-extrabold transition ${
                                    isActiveSub
                                      ? 'bg-amber-400 text-amber-950 shadow-xs'
                                      : 'border border-violet-200 bg-white text-slate-600 hover:border-amber-400 hover:text-amber-800 dark:border-violet-500/30 dark:bg-[#231942] dark:text-violet-200'
                                  }`}
                                >
                                  {isActiveSub ? '● Daran arbeite ich' : 'Daran arbeiten'}
                                </button>
                              )}

                              {sub.done && subWorked && (
                                <span className="shrink-0 text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                                  ✓ {subWorked}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 pt-0.5">
                      <input
                        value={heroSubtaskInput}
                        onChange={(e) => setHeroSubtaskInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && heroSubtaskInput.trim()) {
                            e.preventDefault();
                            addPendenzSubtask(activePendenz.id, heroSubtaskInput);
                            setHeroSubtaskInput('');
                          }
                        }}
                        placeholder="+ Unterschritt hinzufügen..."
                        className="flex-1 rounded-xl border border-violet-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:outline-none dark:border-violet-500/30 dark:bg-[#19122d] dark:text-white dark:placeholder:text-violet-300/50"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!heroSubtaskInput.trim()) return;
                          addPendenzSubtask(activePendenz.id, heroSubtaskInput);
                          setHeroSubtaskInput('');
                        }}
                        className="rounded-xl border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-[11px] font-bold text-violet-700 hover:bg-violet-100 dark:border-violet-500/30 dark:bg-[#231942] dark:text-violet-200"
                      >
                        + Schritt
                      </button>
                    </div>
                  </div>
                )}

                {!activePendenz && activeStep.kind === 'workflow_step' && activeTopic && (
                  <div className="max-w-2xl space-y-1.5 rounded-2xl border border-violet-200/80 bg-white/85 p-3 shadow-xs dark:border-violet-500/30 dark:bg-[#140e27]/85">
                    <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-amber-300">
                      <span>Unterschritte in «{activeTopic.title}»</span>
                      <span className="font-mono-code text-emerald-700 dark:text-emerald-300">
                        {getWorkflowProgressCounts(state.topicProgress[activeTopic.id]).done}/
                        {getWorkflowProgressCounts(state.topicProgress[activeTopic.id]).total}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {getActiveWorkflowSteps(state.topicProgress[activeTopic.id]).map((st) => {
                        const prog = state.topicProgress[activeTopic.id];
                        const isDone = Boolean(prog?.workflowSteps?.[st.id]);
                        const isCurrent = activeStep.workflowStep === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => toggleWorkflowStep(activeTopic.id, st.id)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                              isDone
                                ? 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                                : isCurrent
                                ? 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-400/60 dark:bg-amber-500/20 dark:text-amber-200'
                                : 'border-violet-200 bg-white text-slate-600 hover:border-violet-400 dark:border-violet-500/25 dark:bg-[#1f163b] dark:text-violet-300'
                            }`}
                          >
                            {isDone ? <Check className="h-3 w-3" /> : <Play className="h-2.5 w-2.5" />}
                            <span>{st.shortLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Tactile 3D CTA Stack */}
            <div className="flex flex-wrap items-center gap-2.5 lg:min-w-[245px] lg:flex-col lg:items-stretch">
              <button
                onClick={() => onNavigateToStep(activeStep, true)}
                className={`animate-shimmer flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-extrabold ${
                  isActiveStarted
                    ? 'game-btn-emerald'
                    : heroGuide === 'explore'
                    ? 'game-btn-violet'
                    : 'game-btn-gold'
                }`}
              >
                <span>{isActiveStarted ? 'Weiterarbeiten' : 'Quest starten'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {activePendenz && activeTopic && (
                <button
                  type="button"
                  onClick={() => {
                    markQuestStarted(activeStep);
                    onNavigate('explorer', activeTopic.id);
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-2xl border border-violet-200 bg-white px-4 py-2 text-xs font-extrabold text-violet-800 shadow-xs transition hover:border-violet-400 hover:bg-violet-50 dark:border-violet-500/35 dark:bg-[#22183d] dark:text-amber-200"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Direkt zur Themen-Übersicht</span>
                </button>
              )}

              {(activeStep.kind === 'pendenz' || activeStep.kind === 'workflow_step') && (
                <button
                  onClick={handleCompleteCurrentStep}
                  className="game-btn-emerald flex items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-extrabold"
                >
                  <Check className="h-4 w-4" />
                  <span>Als erledigt abhaken</span>
                </button>
              )}

              <div className="flex gap-2">
                <button
                  onClick={handleLaunchHeroGemini}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-bold text-violet-800 shadow-xs transition hover:border-violet-400 hover:bg-violet-50 dark:border-violet-500/35 dark:bg-[#22183d] dark:text-violet-100 dark:hover:bg-violet-500/25"
                >
                  <Headphones className="h-3.5 w-3.5 text-violet-600 dark:text-amber-300" />
                  <span>{geminiCopied ? 'Kopiert!' : 'Mit Gemini'}</span>
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </button>
                <button
                  onClick={() => setStepOffset((n) => n + 1)}
                  className="flex items-center gap-1 rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:border-amber-400 hover:text-amber-800 dark:border-violet-500/35 dark:bg-[#22183d] dark:text-violet-200 dark:hover:text-white"
                >
                  <span>Nächste</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Campaign Trail ("Danach auf deinem Pfad") */}
        {upcomingQueue.length > 0 && (
          <div className="relative mt-6 border-t border-violet-100 pt-4 dark:border-violet-500/20">
            <div className="mb-2.5 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              <span>Danach auf deinem Abenteuer-Pfad</span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {upcomingQueue.map((step, idx) => (
                <button
                  key={step.id}
                  onClick={() => onNavigateToStep(step)}
                  className="portal-card flex items-center justify-between gap-2.5 rounded-2xl border border-violet-200/80 bg-white/90 p-3 text-left hover:border-violet-400 dark:border-violet-500/25 dark:bg-[#160f2a]/90 dark:hover:border-amber-400/50"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 font-mono-code text-[11px] font-extrabold text-amber-200 shadow-xs">
                      {idx + 2}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                        {step.badge}
                      </div>
                      <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                        {step.title}
                      </div>
                    </div>
                  </div>
                  {step.xpReward && (
                    <span className="shrink-0 rounded-lg bg-amber-100 px-2 py-0.5 font-mono-code text-[10px] font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                      +{step.xpReward} XP
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <SurpriseSpotWidget currentView="compass" onOpenShop={() => onNavigate('shop')} />

      {/* ================================================================= */}
      {/* 1B. ÜBERRASCHUNGS-KOMPASS & DIREKT-BELOHNUNGEN                    */}
      {/* ================================================================= */}
      <section className="glass-panel rounded-3xl border border-amber-300/80 p-4 shadow-md dark:border-amber-400/35">
        <div className="grid gap-3 md:grid-cols-3">
          {/* Direct Bounty Strip */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/75 px-3.5 py-2.5 dark:border-emerald-400/35 dark:bg-emerald-500/10">
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Direkt-Belohnung ({dailyBounty.current}/{dailyBounty.target})
              </div>
              <div className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                {dailyBounty.title}
              </div>
              <div className="truncate text-[11px] font-semibold text-emerald-700 dark:text-emerald-200">
                {dailyBounty.rewardPreview}
              </div>
            </div>
            {dailyBounty.completed && !dailyBounty.claimed ? (
              <button
                type="button"
                onClick={() => claimDailyBounty()}
                className="game-btn-gold shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-extrabold"
              >
                Auspacken!
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="shrink-0 rounded-xl border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-800 dark:border-emerald-400/40 dark:bg-[#19122d] dark:text-emerald-200"
              >
                {dailyBounty.claimed ? 'Verdient ✓' : 'Shop'}
              </button>
            )}
          </div>

          {/* Mystery Chest Strip */}
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition ${
              chestReady
                ? 'border-amber-400 bg-gradient-to-r from-amber-50 to-yellow-50 shadow-sm dark:border-amber-400/60 dark:from-amber-500/20 dark:to-purple-600/20'
                : 'border-amber-200 bg-amber-50/65 hover:border-amber-400 dark:border-amber-400/30 dark:bg-[#1a132e]'
            }`}
          >
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Überraschungs-Truhe
              </div>
              <div className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                {chestClaimedToday
                  ? 'Heutige Truhe schon geöffnet ✓'
                  : chestReady
                  ? 'Bereit! Wähle 1 von 3 Truhen →'
                  : `${chestCharge}/${CHEST_TARGET_ACTIONS} Lernaktionen geladen`}
              </div>
              <div className="truncate text-[11px] text-slate-600 dark:text-violet-200/80">
                {dailyMerchant.merchantName} · {activeVouchersCount} Gutschein
                {activeVouchersCount === 1 ? '' : 'e'} im Rucksack
              </div>
            </div>
            <span className="shrink-0 text-2xl">{chestReady ? '🧰' : '🎁'}</span>
          </button>

          {/* Daily Secret Hint Strip */}
          <button
            type="button"
            onClick={() => onNavigate(discoveryClaimed ? 'shop' : dailyDiscovery.view)}
            className="flex items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50/75 px-3.5 py-2.5 text-left transition hover:border-violet-400 dark:border-violet-500/30 dark:bg-[#1a132e]"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Fynns Geheim-Spur heute
              </div>
              <div className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                {discoveryClaimed
                  ? 'Tages-Fund schon eingesammelt ✓'
                  : `Geheim-Spot in: ${dailyDiscovery.viewLabel}`}
              </div>
              <div className="truncate text-[11px] text-slate-600 dark:text-violet-200/80">
                {discoveryClaimed ? 'Morgen wartet ein neuer Ort!' : dailyDiscovery.hintForCompass}
              </div>
            </div>
            <Sparkles className="h-5 w-5 shrink-0 text-amber-500 dark:text-amber-300" />
          </button>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 2. GAME WORLD PORTALS (CLEANLY GROUPED)                           */}
      {/* ================================================================= */}
      <section className="space-y-7">
        {/* Group A: Studium & Karriere */}
        {focusRealm !== 'personal' && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 text-amber-950 shadow-xs">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Studium &amp; Karriere
                </h2>
                <span className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
                  {activeSubjectName}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {subjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectSubject(s.id)}
                    className={`rounded-xl px-3 py-1 text-[11px] font-bold transition ${
                      s.id === activeSubjectId
                        ? 'border border-violet-500 bg-violet-600 text-white shadow-xs dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200'
                        : 'border border-violet-200 bg-white text-slate-600 hover:border-violet-400 hover:text-violet-800 dark:border-violet-500/25 dark:bg-[#19122d] dark:text-violet-300 dark:hover:text-white'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {/* Portal: Weltkarte & Themen */}
              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="portal-card animate-card-pop group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-violet-200/90 bg-white p-5 text-left hover:border-violet-400 dark:border-violet-500/30 dark:bg-[#19122d] dark:hover:border-amber-400/60"
              >
                <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-violet-600 via-purple-500 to-amber-400" />
                <div className="pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-100 to-purple-100 text-violet-700 ring-1 ring-violet-200 dark:from-violet-500/25 dark:to-purple-500/20 dark:text-violet-200 dark:ring-violet-400/35">
                      <MapIcon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-violet-50 px-2.5 py-0.5 font-mono-code text-xs font-extrabold text-violet-700 dark:bg-violet-500/20 dark:text-violet-200">
                      {subjectExploredCount}/{subjectTopics.length} Themen
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-extrabold text-slate-900 group-hover:text-violet-700 dark:text-white dark:group-hover:text-amber-200">
                    Weltkarte &amp; Themen
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-violet-200/75">
                    Alle Themen von aussen nach innen erkunden, Mindmaps bauen &amp; 5-Schritte-Ablauf abhaken.
                  </p>
                </div>
                <div className="mt-4 space-y-2">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-violet-100 dark:bg-violet-950">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 to-amber-400"
                      style={{
                        width: `${Math.round(
                          (subjectExploredCount / Math.max(1, subjectTopics.length)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs font-extrabold text-violet-700 dark:text-amber-300">
                    <span>Abenteuerkarte öffnen</span>
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                  </div>
                </div>
              </button>

              {/* Portal: Prüfungsreife */}
              <button
                type="button"
                onClick={() => onNavigate('tracker')}
                style={{ animationDelay: '60ms' }}
                className="portal-card animate-card-pop group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-amber-200/90 bg-white p-5 text-left hover:border-amber-400 dark:border-amber-500/30 dark:bg-[#19122d] dark:hover:border-amber-400/60"
              >
                <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-400" />
                <div className="pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 to-yellow-100 text-amber-700 ring-1 ring-amber-200 dark:from-amber-500/25 dark:to-yellow-500/15 dark:text-amber-200 dark:ring-amber-400/35">
                      <Gauge className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-xs font-extrabold text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
                      {readinessReport.overallScore}%
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-extrabold text-slate-900 group-hover:text-amber-700 dark:text-white dark:group-hover:text-amber-200">
                    Meilenstein-Karte &amp; Reife
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-violet-200/75">
                    {readinessReport.blockers[0] ?? 'Alle Hauptkriterien auf Kurs!'}
                  </p>
                </div>
                <div className="mt-4 space-y-2">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-violet-950">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-500"
                      style={{ width: `${Math.max(4, readinessReport.overallScore)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs font-extrabold text-amber-700 dark:text-emerald-300">
                    <span>{readinessReport.verdictLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                  </div>
                </div>
              </button>

              {/* Portal: Prüfungen & Pendenzen */}
              <button
                type="button"
                onClick={() => onNavigate('deadlines')}
                style={{ animationDelay: '120ms' }}
                className="portal-card animate-card-pop group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-rose-200/90 bg-white p-5 text-left hover:border-rose-400 dark:border-rose-500/30 dark:bg-[#19122d] dark:hover:border-rose-400/60"
              >
                <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-rose-500 via-pink-500 to-amber-400" />
                <div className="pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-100 to-amber-50 text-rose-600 ring-1 ring-rose-200 dark:from-rose-500/25 dark:to-amber-500/15 dark:text-rose-200 dark:ring-rose-400/35">
                      <CalendarClock className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 font-mono-code text-xs font-extrabold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
                      {prioritizedPendenzen.length} offen
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-extrabold text-slate-900 group-hover:text-rose-700 dark:text-white dark:group-hover:text-rose-200">
                    Prüfungen &amp; Pendenzen
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-violet-200/75">
                    {nextDeadline
                      ? `Als Nächstes: ${nextDeadline.item.title} (${nextDeadlineDue?.text})`
                      : 'Keine offenen Termine — einfach neue per Sprache einsprechen.'}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs font-extrabold text-rose-700 dark:text-rose-300">
                  <span>Termine &amp; Diktat öffnen</span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Group B: Persönlich · Bibelverse & Bücher */}
        {focusRealm !== 'study' && (
          <div className="space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 text-white shadow-xs">
                <BookMarked className="h-4 w-4 text-amber-200" />
              </div>
              <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                Persönlich · Bibelverse &amp; Bücher
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Portal: Bibelverse */}
              <button
                type="button"
                onClick={() => onNavigate('bible')}
                className="portal-card group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-violet-200/90 bg-white p-5 text-left hover:border-violet-400 dark:border-violet-500/30 dark:bg-[#19122d] dark:hover:border-violet-400/60"
              >
                <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-violet-600 to-indigo-500" />
                <div className="pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 ring-1 ring-violet-200 dark:bg-violet-500/20 dark:text-violet-200 dark:ring-violet-400/35">
                      <BookMarked className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 font-mono-code text-xs font-extrabold text-violet-800 dark:border-violet-400/40 dark:bg-violet-500/15 dark:text-violet-200">
                      {mission.dueVerses.length} fällig · Ø {bibleMasteryAvg}%
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-extrabold text-slate-900 group-hover:text-violet-700 dark:text-white dark:group-hover:text-violet-200">
                    Heiligtum der Bibelverse
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-violet-200/75">
                    Wortwörtliches Auswendiglernen in 4 Stufen (Sinnabschnitte, Lückentext, Anfangsbuchstaben &amp; freier Abruf).
                  </p>
                </div>
                <div className="mt-4 space-y-2">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-violet-100 dark:bg-violet-950">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 to-amber-400"
                      style={{ width: `${Math.max(4, bibleMasteryAvg)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs font-extrabold text-violet-700 dark:text-violet-300">
                    <span>{state.bibleVerses.length} Verse im Bestand</span>
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                  </div>
                </div>
              </button>

              {/* Portal: Bücher & Notizen */}
              <button
                type="button"
                onClick={() => onNavigate('books')}
                className="portal-card group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-purple-200/90 bg-white p-5 text-left hover:border-purple-400 dark:border-purple-500/30 dark:bg-[#19122d] dark:hover:border-purple-400/60"
              >
                <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-purple-600 to-amber-400" />
                <div className="pt-1">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-100 text-purple-700 ring-1 ring-purple-200 dark:bg-purple-500/20 dark:text-purple-200 dark:ring-purple-400/35">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 font-mono-code text-xs font-extrabold text-purple-800 dark:border-purple-400/40 dark:bg-purple-500/15 dark:text-purple-200">
                      {bookStats.count} Bücher · {bookStats.masteredFacts}/{bookStats.totalFacts} Facts
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-extrabold text-slate-900 group-hover:text-purple-700 dark:text-white dark:group-hover:text-purple-200">
                    Bücher &amp; Obsidian-Notizen
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-violet-200/75">
                    Kern-Erkenntnisse sammeln, im Selbsttest abrufen und direkt per Obsidian-Markdown importieren/exportieren.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs font-extrabold text-purple-700 dark:text-purple-300">
                  <span>Bibliothek öffnen</span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Group C: Trainings-Arena & RPG-Spielwelt */}
        <div className="space-y-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-amber-500 text-white shadow-xs">
              <Crown className="h-4 w-4 text-amber-200" />
            </div>
            <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              Trainings-Arena &amp; RPG-Spielwelt
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {/* Portal: Trainings-Arena */}
            <div className="portal-card relative flex flex-col justify-between overflow-hidden rounded-3xl border border-violet-200/90 bg-white p-5 dark:border-violet-500/30 dark:bg-[#19122d]">
              <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-violet-600 via-rose-500 to-amber-400" />
              <div className="pt-1">
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-100 to-amber-50 text-violet-700 ring-1 ring-violet-200 dark:from-violet-500/25 dark:to-amber-500/15 dark:text-violet-200 dark:ring-violet-400/35">
                    <Zap className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 font-mono-code text-xs font-extrabold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
                    {focusRealm === 'personal'
                      ? 'Bibel & Buch aktiv'
                      : `${bossWinsCount} Boss-Siege`}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-extrabold text-slate-900 dark:text-white">
                  Trainings-Arena
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-violet-200/75">
                  {focusRealm === 'personal'
                    ? 'Teste Bibelverse & Bücher mit Transfer-Curveballs oder erkläre sie dem Teddybär in eigenen Worten.'
                    : 'Verknüpft Studium, Bibel & Bücher: Transferfragen meistern, dem Teddy erklären & Endbosse besiegen.'}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('curveball')}
                  className="flex items-center gap-1 rounded-xl border border-violet-300 bg-violet-50 px-3 py-1.5 text-xs font-extrabold text-violet-800 transition hover:bg-violet-100 dark:border-violet-400/40 dark:bg-violet-500/20 dark:text-violet-200"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Curveballs</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('teddy')}
                  className="flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 transition hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Teddybär</span>
                </button>
                {focusRealm !== 'personal' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('boss')}
                    className="flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-extrabold text-rose-700 transition hover:bg-rose-100 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200"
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
              className="portal-card group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-violet-200/90 bg-white p-5 text-left hover:border-violet-400 dark:border-violet-500/35 dark:bg-[#19122d] dark:hover:border-amber-400/60"
            >
              <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-violet-600 to-amber-400" />
              <div className="pt-1">
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 ring-1 ring-violet-200 dark:bg-violet-500/20 dark:text-violet-200 dark:ring-violet-400/35">
                    <Network className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {claimableAchievements > 0 && (
                      <span className="rounded-full bg-emerald-500 px-2 py-0.5 font-mono-code text-[10px] font-extrabold text-white">
                        {claimableAchievements} neu!
                      </span>
                    )}
                    <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 font-mono-code text-xs font-extrabold text-amber-800 dark:border-amber-400/45 dark:bg-amber-500/15 dark:text-amber-200">
                      {rpgBonuses.availableSkillPoints} SP
                    </span>
                  </div>
                </div>
                <h3 className="mt-4 font-display text-lg font-extrabold text-slate-900 group-hover:text-violet-700 dark:text-white dark:group-hover:text-amber-200">
                  {rpgBonuses.heroClass ? rpgBonuses.heroClass.name : 'Klasse & Skilltree'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-violet-200/75">
                  {rpgBonuses.unlockedSkillCount}/{SKILL_TREE_NODES.length} Konstellations-Knoten aktiv · schalte Boni für Studium, Gedächtnis &amp; Reallife frei.
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs font-extrabold text-violet-700 dark:text-amber-300">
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
              className="portal-card group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-amber-200/90 bg-white p-5 text-left hover:border-amber-400 dark:border-amber-500/30 dark:bg-[#19122d] dark:hover:border-amber-400/60"
            >
              <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-amber-400 via-yellow-400 to-violet-500" />
              <div className="pt-1">
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-400/35">
                    <Trees className="h-5 w-5" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 font-mono-code text-xs font-extrabold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200">
                    <Coins className="h-3 w-3 text-amber-500" />
                    {state.profile.coins ?? 0}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-extrabold text-slate-900 group-hover:text-amber-700 dark:text-white dark:group-hover:text-amber-200">
                  Meine Lern-Insel
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-violet-200/75">
                  Baue mit verdienten Münzen deine Insel aus — inklusive Garten der Stille &amp; Ollies Lese-Baumhaus.
                </p>
              </div>
              <div className="mt-4 space-y-2">
                <div className="h-2 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-violet-950">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-violet-600"
                    style={{
                      width: `${Math.max(4, Math.round((unlockedWorldCount / WORLD_ITEMS.length) * 100))}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-extrabold text-amber-700 dark:text-amber-300">
                  <span>
                    {unlockedWorldCount}/{WORLD_ITEMS.length} Bauwerke errichtet
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                </div>
              </div>
            </button>

            {/* Portal: Real-Life Shop & Überraschungen */}
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="portal-card group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-emerald-200/90 bg-white p-5 text-left hover:border-emerald-400 dark:border-emerald-500/30 dark:bg-[#19122d] dark:hover:border-amber-400/60"
            >
              <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-emerald-500 via-amber-400 to-violet-500" />
              <div className="pt-1">
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:ring-emerald-400/35">
                    <Gift className="h-5 w-5" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-xs font-extrabold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
                    {activeVouchersCount} Gutschein{activeVouchersCount === 1 ? '' : 'e'}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-extrabold text-slate-900 group-hover:text-emerald-700 dark:text-white dark:group-hover:text-amber-200">
                  Real-Life Shop &amp; Überraschungen
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-violet-200/75">
                  Tausche Münzen in echte Pässe (Gaming, Barista, Feierabend), knacke Schatztruhen &amp; Direkt-Belohnungen.
                </p>
              </div>
              <div className="mt-4 space-y-2">
                <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-100 dark:bg-violet-950">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400"
                    style={{
                      width: `${Math.max(5, Math.min(100, Math.round((chestCharge / CHEST_TARGET_ACTIONS) * 100)))}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                  <span>
                    {chestReady
                      ? 'Schatztruhe bereit!'
                      : `Truhe ${Math.min(CHEST_TARGET_ACTIONS, chestCharge)}/${CHEST_TARGET_ACTIONS}`}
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
      <section className="glass-panel rounded-3xl border border-violet-200/80 p-5 sm:p-6 dark:border-violet-500/25">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 pb-4 dark:border-violet-500/20">
          <div>
            <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
              Heute im Detail
            </h2>
            <p className="text-xs font-medium text-slate-500 dark:text-violet-300/75">
              Alle Details sauber gebündelt — wähle genau den Bereich, den du gerade brauchst.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-violet-200 bg-violet-50/80 p-1 dark:border-violet-500/25 dark:bg-[#130d24]">
            <button
              type="button"
              onClick={() => setDetailTab('quests')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                detailTab === 'quests'
                  ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-violet-800 dark:text-violet-300 dark:hover:text-white'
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
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                  detailTab === 'path'
                    ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-violet-800 dark:text-violet-300 dark:hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>{focusRealm === 'personal' ? 'Bibel & Bücher' : 'Lernablauf'}</span>
              </button>
            <button
              type="button"
              onClick={() => setDetailTab('radar')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                detailTab === 'radar'
                  ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-violet-800 dark:text-violet-300 dark:hover:text-white'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Spaced Repetition</span>
            </button>
            <button
              type="button"
              onClick={() => setDetailTab('gemini')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                detailTab === 'gemini'
                  ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-violet-800 dark:text-violet-300 dark:hover:text-white'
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
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-amber-100">
                  <Flame className="h-4 w-4 text-orange-500" />
                  <span>Tages-Quests</span>
                </h3>
                <span className="text-xs font-semibold text-slate-500 dark:text-violet-300">
                  {questsCompletedCount}/{state.profile.dailyQuests.length} erledigt
                </span>
              </div>
              {state.profile.dailyQuests.map((q) => (
                <div
                  key={q.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                    q.completed
                      ? 'border-emerald-300 bg-emerald-50/80 dark:border-emerald-500/35 dark:bg-emerald-500/10'
                      : 'border-violet-200/80 bg-white hover:border-violet-400 dark:border-violet-500/25 dark:bg-[#140e27] dark:hover:border-amber-400/45'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        q.completed
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-violet-300 dark:text-violet-700'
                      }`}
                    />
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {q.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-violet-300/80">
                        {q.description}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-lg bg-amber-100 px-2 py-1 font-mono-code text-xs font-extrabold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                      +{q.xpReward} XP
                    </span>
                    {!q.completed && (
                      <button
                        onClick={() => onNavigate(q.actionView, q.topicId)}
                        className="game-btn-violet rounded-xl px-3 py-1.5 text-xs font-extrabold"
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
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-rose-200">
                    <CalendarClock className="h-4 w-4 text-rose-500" />
                    <span>Dringendste Prüfungen &amp; Pendenzen</span>
                  </h3>
                  <button
                    onClick={() => onNavigate('deadlines')}
                    className="text-xs font-bold text-violet-700 hover:text-violet-900 dark:text-amber-300 dark:hover:text-amber-200"
                  >
                    Alle verwalten →
                  </button>
                </div>

                {prioritizedPendenzen.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-violet-300 p-4 text-center text-xs text-slate-500 dark:border-violet-500/30 dark:text-violet-300">
                    Keine offenen Pendenzen! Neue Termine kannst du jederzeit per Sprache einsprechen.
                  </div>
                ) : (
                  prioritizedPendenzen.slice(0, 4).map(({ item, prio }) => {
                    const due = formatDueCountdown(item.dueDate, item.dueTime);
                    const reward = computePendenzReward(item);
                    const targetTopic = item.linkedTopicIds?.[0]
                      ? allTopics.find((t) => t.id === item.linkedTopicIds?.[0])
                      : item.subjectId
                      ? allTopics.find((t) => t.subjectId === item.subjectId)
                      : undefined;
                    const subs = item.subtasks ?? [];
                    const doneSubs = subs.filter((s) => s.done).length;
                    const workedTxt = formatWorkedAt(item.lastWorkedAt ?? item.startedAt);
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-violet-200/80 bg-white p-3.5 dark:border-violet-500/25 dark:bg-[#140e27]"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                            <span
                              className={
                                item.category === 'exam'
                                  ? 'text-rose-600 dark:text-rose-300'
                                  : 'text-violet-700 dark:text-violet-300'
                              }
                            >
                              {item.category === 'exam' && (
                                <GraduationCap className="mr-1 inline h-3.5 w-3.5" />
                              )}
                              {item.kindLabel}
                            </span>
                            {item.status === 'in_progress' && (
                              <span className="rounded-md bg-emerald-100 px-1.5 py-0.2 text-[10px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                                ● In Arbeit{workedTxt ? ` (${workedTxt})` : ''}
                              </span>
                            )}
                            <span className="text-slate-300 dark:text-violet-700">·</span>
                            <span
                              className={
                                due.isOverdue
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-amber-700 dark:text-amber-200'
                              }
                            >
                              {due.text}
                            </span>
                            <span className="text-slate-300 dark:text-violet-700">·</span>
                            <span className="text-slate-500 dark:text-violet-300/75">
                              ~{formatEffort(item.estimatedMinutes)}
                            </span>
                            {subs.length > 0 && (
                              <span className="rounded-md bg-violet-100 px-1.5 py-0.2 font-mono-code text-[10px] font-bold text-violet-800 dark:bg-violet-500/20 dark:text-violet-200">
                                {doneSubs}/{subs.length} Schritte
                              </span>
                            )}
                            <span className="rounded-md bg-emerald-100 px-1.5 py-0.2 font-mono-code text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                              +{reward.xp} XP / +{reward.coins} M
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (targetTopic) onNavigate('explorer', targetTopic.id);
                              else onNavigate('deadlines');
                            }}
                            className="mt-1 flex items-center gap-1 truncate text-left text-sm font-bold text-slate-900 hover:text-violet-700 dark:text-white dark:hover:text-amber-200"
                          >
                            <span className="truncate">{item.title}</span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-70" />
                          </button>
                          <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-violet-300/75">
                            {prio.reason}
                          </div>
                        </div>
                        <button
                          onClick={() => setPendenzStatus(item.id, 'done')}
                          title={`Als erledigt abhaken (+${reward.xp} XP, +${reward.coins} Münzen)`}
                          className="flex shrink-0 items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-700 transition hover:bg-emerald-500 hover:text-white dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-400 dark:hover:text-slate-950"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-violet-200">
                  <BookMarked className="h-4 w-4 text-violet-600 dark:text-violet-300" />
                  <span>Heute fällige Bibelverse</span>
                </h3>
                {mission.dueVerses.length === 0 ? (
                  <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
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
                      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-white p-3 text-left transition hover:border-violet-400 dark:border-violet-500/25 dark:bg-[#140e27]"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          {v.reference}
                        </div>
                        <div className="truncate text-xs text-slate-500 dark:text-violet-300/75">
                          {v.theme}
                        </div>
                      </div>
                      <span className="font-mono-code text-xs font-extrabold text-violet-700 dark:text-amber-300">
                        {v.mastery}%
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Lernablauf */}
        {detailTab === 'path' && focusRealm !== 'personal' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500 dark:text-violet-300/80">
                Pre-Study → Mindmap → Seminar &amp; Details → Mindmap skinnen → Curveballs &amp; Flashcards ({activeSubjectName})
              </p>
              <button
                onClick={() => onNavigate('map')}
                className="rounded-xl border border-violet-200 bg-white px-3 py-1.5 text-xs font-bold text-violet-700 hover:border-violet-400 hover:bg-violet-50 dark:border-violet-500/30 dark:bg-[#1e1538] dark:text-violet-200"
              >
                Zur Weltkarte
              </button>
            </div>

            <div className="grid gap-2.5 md:grid-cols-2">
              {subjectTopics.map((topic) => {
                const prog = state.topicProgress[topic.id];
                const wf = prog?.workflowSteps ?? {};
                const wfCounts = getWorkflowProgressCounts(prog);
                return (
                  <div
                    key={topic.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-violet-200/80 bg-white p-3.5 dark:border-violet-500/25 dark:bg-[#140e27]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => onNavigate('explorer', topic.id)}
                        className="truncate text-left text-sm font-extrabold text-slate-900 hover:text-violet-700 dark:text-white dark:hover:text-amber-200"
                      >
                        {topic.number}. {topic.title}
                      </button>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {wfCounts.skipped > 0 && (
                          <span className="text-[10px] font-semibold text-slate-400">
                            {wfCounts.skipped} abgewählt
                          </span>
                        )}
                        <span className="font-mono-code text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                          {wfCounts.done}/{wfCounts.total}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {STUDY_WORKFLOW_STEPS.map((step) => {
                        const isDone = Boolean(wf[step.id]);
                        const isSkipped = isWorkflowStepSkipped(prog, step.id);
                        return (
                          <button
                            key={step.id}
                            type="button"
                            onClick={() => toggleWorkflowStep(topic.id, step.id)}
                            title={
                              isSkipped
                                ? `${step.title} (abgewählt — Klick zum Reaktivieren)`
                                : `${step.title} (+${step.xp} XP, +${step.coins} M)`
                            }
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                              isSkipped
                                ? 'border border-slate-200 bg-slate-100 text-slate-400 line-through opacity-70 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-500'
                                : isDone
                                ? 'border border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                                : 'border border-violet-200 bg-violet-50 text-slate-600 hover:border-violet-400 hover:text-violet-900 dark:border-violet-500/25 dark:bg-[#1f163b] dark:text-violet-300 dark:hover:text-white'
                            }`}
                          >
                            {isSkipped ? (
                              <Ban className="h-3 w-3" />
                            ) : (
                              isDone && <Check className="h-3 w-3" />
                            )}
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
              <div className="text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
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
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-white p-3 text-left transition hover:border-violet-400 dark:border-violet-500/25 dark:bg-[#140e27]"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {v.reference}
                    </div>
                    <div className="truncate text-xs text-slate-500 dark:text-violet-300/75">
                      {v.theme}
                    </div>
                  </div>
                  <span className="font-mono-code text-xs font-extrabold text-violet-700 dark:text-amber-300">
                    {v.mastery}%
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300">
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
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-white p-3 text-left transition hover:border-purple-400 dark:border-violet-500/25 dark:bg-[#140e27]"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {b.title}
                      </div>
                      <div className="truncate text-xs text-slate-500 dark:text-violet-300/75">
                        {b.author}
                      </div>
                    </div>
                    <span className="font-mono-code text-xs font-extrabold text-purple-700 dark:text-amber-300">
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
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-amber-100">
                  <Clock className="h-4 w-4 text-amber-500" />
                  <span>Spaced-Repetition-Radar</span>
                </h3>
                <span className="text-xs font-medium text-slate-500 dark:text-violet-300">
                  Automatische Auffrischung
                </span>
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
                          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-white p-3 text-left transition hover:border-amber-400 dark:border-violet-500/25 dark:bg-[#140e27]"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-2.5 w-2.5 rounded-full ${
                                  decay === 'overdue'
                                    ? 'bg-orange-500 shadow-[0_0_8px_#f97316]'
                                    : decay === 'due_soon'
                                    ? 'bg-amber-400'
                                    : 'bg-emerald-500'
                                }`}
                              />
                              <span className="text-sm font-bold text-slate-900 dark:text-white">
                                Thema {t.number}: {t.title}
                              </span>
                            </div>
                            <div className="mt-0.5 pl-4 text-xs text-slate-500 dark:text-violet-300/75">
                              {formatRelativeDue(p?.nextReviewAt ?? null)}
                            </div>
                          </div>
                          <span className="font-mono-code text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                            {p?.mastery ?? 0}%
                          </span>
                        </button>
                      );
                    })}

                  {totalExploredCount === 0 && (
                    <div className="rounded-2xl border border-dashed border-violet-300 p-4 text-center text-xs text-slate-500 dark:border-violet-500/30 dark:text-violet-300">
                      Sobald du dein erstes Thema im 5-Schritte-Ablauf startest, plant LernAtlas hier automatisch deine Spaced-Repetition-Termine.
                    </div>
                  )}
                </>
              ) : (
                state.bibleVerses.slice(0, 5).map((v) => (
                  <button
                    key={v.id}
                    onClick={() => onNavigate('bible')}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-white p-3 text-left transition hover:border-violet-400 dark:border-violet-500/25 dark:bg-[#140e27]"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {v.reference}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-violet-300/75">
                        {formatRelativeDue(v.nextReviewAt)}
                      </div>
                    </div>
                    <span className="font-mono-code text-xs font-extrabold text-violet-700 dark:text-amber-300">
                      {v.mastery}%
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-amber-100">
                <Star className="h-4 w-4 text-amber-500" />
                <span>Nach Interesse entdecken</span>
              </h3>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {focusRealm !== 'personal' &&
                  mission.curiosityPicks.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => onNavigate('explorer', t.id)}
                      className="rounded-2xl border border-violet-200 bg-white p-3.5 text-left transition hover:border-amber-400 hover:bg-amber-50/40 dark:border-violet-500/25 dark:bg-[#140e27] dark:hover:border-amber-400/50"
                    >
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                        {t.regionName}
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                        {t.number}. {t.title}
                      </div>
                      <div className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-violet-300/75">
                        {t.bigPicture}
                      </div>
                    </button>
                  ))}
                {focusRealm !== 'study' && (
                  <>
                    <button
                      onClick={() => onNavigate('bible')}
                      className="rounded-2xl border border-violet-200 bg-violet-50/70 p-3.5 text-left transition hover:border-violet-400 dark:border-violet-500/30 dark:bg-violet-500/15"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                        <BookMarked className="h-3.5 w-3.5" />
                        <span>Bibelverse</span>
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                        {mission.dueVerses.length} Verse bereit
                      </div>
                      <div className="mt-1 text-xs text-slate-600 dark:text-violet-200/80">
                        Mit Lückentext &amp; Anfangsbuchstaben-Modus
                      </div>
                    </button>
                    <button
                      onClick={() => onNavigate('books')}
                      className="rounded-2xl border border-purple-200 bg-purple-50/70 p-3.5 text-left transition hover:border-purple-400 dark:border-purple-500/30 dark:bg-purple-500/15"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Bücher &amp; Notizen</span>
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                        {bookStats.count} Bücher
                      </div>
                      <div className="mt-1 text-xs text-slate-600 dark:text-violet-200/80">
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
              <p className="text-xs font-medium text-slate-500 dark:text-violet-300/80">
                Sieh genau, welche Fragen in deinen Sprach-/Chat-Sessions sassen, welche noch wacklig sind und was du zuletzt verdient hast.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {inboxNotice && (
                  <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                    {inboxNotice}
                  </span>
                )}
                {driveSync.status === 'synced' && (
                  <button
                    type="button"
                    onClick={() => void handleCheckInbox()}
                    disabled={checkingInbox}
                    className="flex items-center gap-1.5 rounded-xl border border-violet-300 bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-800 transition hover:bg-violet-100 disabled:opacity-50 dark:border-violet-400/35 dark:bg-violet-500/15 dark:text-violet-200"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${checkingInbox ? 'animate-spin' : ''}`} />
                    <span>Inbox prüfen</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenVoice}
                  className="game-btn-violet flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold"
                >
                  <Headphones className="h-3.5 w-3.5" />
                  <span>Abfrage starten</span>
                </button>
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              {/* Recent Gemini Sessions */}
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-violet-300">
                  Letzte Abfrage-Sessions
                </div>
                {recentSessions.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-violet-300 p-4 text-xs text-slate-500 dark:border-violet-500/30 dark:text-violet-300">
                    Noch keine Session-Zusammenfassung vorhanden.
                  </div>
                ) : (
                  recentSessions.map((sess) => (
                    <div
                      key={sess.sessionId}
                      className="rounded-2xl border border-violet-200/80 bg-white p-3 text-xs dark:border-violet-500/25 dark:bg-[#140e27]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {sess.summary}
                        </span>
                        <span className="font-mono-code text-[11px] text-slate-500 dark:text-violet-300/75">
                          {sess.timestamp.slice(0, 10)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                        {sess.totalQuestions > 0 && (
                          <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                            {sess.correctCount}/{sess.totalQuestions} gewusst
                          </span>
                        )}
                        {sess.partialCount > 0 && (
                          <span className="rounded-md bg-amber-100 px-2 py-0.5 font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">
                            {sess.partialCount} teilweise
                          </span>
                        )}
                        {sess.missedCount > 0 && (
                          <span className="rounded-md bg-rose-100 px-2 py-0.5 font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-200">
                            {sess.missedCount} offen
                          </span>
                        )}
                        <span className="font-mono-code font-bold text-violet-700 dark:text-amber-300">
                          +{sess.xpEarned} XP
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Open Weak Questions */}
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-300">
                  Noch offen / wacklig ({openWeakQuestions.length})
                </div>
                {openWeakQuestions.length === 0 ? (
                  <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                    Alles aus den letzten Sessions sitzt! Keine offenen Schwachstellen.
                  </div>
                ) : (
                  openWeakQuestions.map((q) => {
                    const topic = allTopics.find((t) => t.id === q.itemId);
                    return (
                      <div
                        key={q.id}
                        className="rounded-2xl border border-violet-200/80 bg-white p-3 text-xs dark:border-violet-500/25 dark:bg-[#140e27]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                  q.result === 'partial'
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                                    : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200'
                                }`}
                              >
                                {q.result === 'partial' ? '🟡 Teilweise' : '❌ Noch üben'}
                              </span>
                              {topic && (
                                <button
                                  type="button"
                                  onClick={() => onNavigate('explorer', topic.id)}
                                  className="rounded-md bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-800 hover:bg-violet-200 dark:bg-violet-500/20 dark:text-violet-200"
                                >
                                  Thema {topic.number}
                                </button>
                              )}
                            </div>
                            <div className="font-bold text-slate-900 dark:text-white">
                              {q.question}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => markQuestionMastered(q.id)}
                            title="Als verstanden abhaken (+8 XP, +4 Münzen)"
                            className="shrink-0 rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 text-[11px] font-extrabold text-emerald-700 transition hover:bg-emerald-500 hover:text-white dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200"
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
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <Award className="h-3.5 w-3.5" />
                  <span>Verdiente Fortschritte</span>
                </div>
                {state.profile.activityLog.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-violet-300 p-4 text-xs text-slate-500 dark:border-violet-500/30 dark:text-violet-300">
                    Alles bei 0 gestartet! Hake deinen ersten Schritt ab, um dir echte XP &amp; Münzen zu verdienen.
                  </div>
                ) : (
                  state.profile.activityLog.slice(0, 5).map((act) => (
                    <div
                      key={act.id}
                      className="flex items-center justify-between rounded-2xl border border-violet-100 bg-white px-3 py-2 text-xs dark:border-violet-500/20 dark:bg-[#140e27]"
                    >
                      <div className="flex items-center gap-2 truncate font-medium text-slate-700 dark:text-violet-100">
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                        <span className="truncate">{act.label}</span>
                      </div>
                      {act.xpEarned > 0 && (
                        <span className="shrink-0 font-mono-code font-extrabold text-emerald-700 dark:text-emerald-300">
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
