import { DEFAULT_SUBJECT_EXAM_CONFIGS } from '../data/starterData';
import {
  ActiveView,
  BossFightAttempt,
  ExamOutcome,
  LearningState,
  MindmapSkinningCriterionId,
  SpickerStatus,
  SubjectExamConfig,
  TopicProgress,
  TopicRegion,
} from '../types/learning';
import { formatDueCountdown } from './companionGuide';
import { getDecayStatus } from './spacedRepetition';
import { isWorkflowStepSkipped } from './workflow';

export interface SkinningCriterionDef {
  id: MindmapSkinningCriterionId;
  letter: string;
  title: string;
  shortTitle: string;
  description: string;
}

export const MINDMAP_SKINNING_CRITERIA: SkinningCriterionDef[] = [
  {
    id: 'grouped',
    letter: 'G',
    title: 'Grouped',
    shortTitle: 'Grouped',
    description: 'Verwandte Konzepte sind klar geclustert & hierarchisch geordnet.',
  },
  {
    id: 'reflective',
    letter: 'R',
    title: 'Reflective',
    shortTitle: 'Reflective',
    description:
      'Spiegelt dein eigenes Verständnis & mentales Modell wider (nicht 1:1 von Folien abgeschrieben).',
  },
  {
    id: 'interconnected',
    letter: 'I',
    title: 'Interconnected',
    shortTitle: 'Interconnected',
    description: 'Querverbindungen & Pfeile zeigen Zusammenhänge zwischen Ästen.',
  },
  {
    id: 'non_verbal',
    letter: 'N',
    title: 'Non-verbal',
    shortTitle: 'Non-verbal',
    description: 'Visuelle Elemente, Symbole & Skizzen statt Textwände.',
  },
  {
    id: 'directional',
    letter: 'D',
    title: 'Directional',
    shortTitle: 'Directional',
    description:
      'Klarer Startpunkt & eindeutiger Lesepfad (man weiss sofort, wo man startet und wohin es geht).',
  },
  {
    id: 'emphasized',
    letter: 'E',
    title: 'Emphasized',
    shortTitle: 'Emphasized',
    description: 'Wichtigstes ist unterstrichen, farblich hervorgehoben & klar gewichtet.',
  },
];

export const SPICKER_STATUS_OPTIONS: Array<{
  id: SpickerStatus;
  label: string;
  hint: string;
  scoreRatio: number;
}> = [
  { id: 'none', label: 'Noch nicht gestartet', hint: 'Spicker noch offen', scoreRatio: 0 },
  { id: 'draft', label: 'Entwurf / Rohfassung', hint: 'Erste Themen gesammelt', scoreRatio: 0.4 },
  { id: 'ready', label: 'Fertig gestaltet', hint: 'Sauber & vollständig aufgebaut', scoreRatio: 0.8 },
  { id: 'tested', label: 'Im Probe-Test erprobt', hint: 'Damit blind & unter Zeitdruck geübt', scoreRatio: 1 },
];

export function getSkinningProgress(progress?: TopicProgress): {
  done: number;
  total: number;
  isPerfect: boolean;
} {
  const total = MINDMAP_SKINNING_CRITERIA.length;
  const checklist = progress?.skinningChecklist;
  const checklistCount = checklist
    ? MINDMAP_SKINNING_CRITERIA.reduce((sum, c) => sum + (checklist[c.id] ? 1 : 0), 0)
    : 0;
  const done =
    checklistCount > 0 ? checklistCount : progress?.workflowSteps?.skin_mindmap ? total : 0;
  return {
    done,
    total,
    isPerfect: done >= total,
  };
}

export function getSubjectExamConfig(state: LearningState, subjectId: string): SubjectExamConfig {
  const fallback: SubjectExamConfig = DEFAULT_SUBJECT_EXAM_CONFIGS[subjectId] ?? {
    subjectId,
    examFormat: 'Prüfung',
    targetGrade: '5.0',
    spickerAllowed: false,
    spickerStatus: 'none',
  };
  const saved = state.profile.subjectExamConfigs?.[subjectId];
  return {
    ...fallback,
    ...(saved ?? {}),
    subjectId,
  };
}

export interface TopicReadinessBreakdown {
  topic: TopicRegion;
  score: number;
  stage: 'not_started' | 'foundation' | 'skinning' | 'testing' | 'ready';
  preStudyDone: boolean;
  mindmapDone: boolean;
  seminarDone: boolean;
  preStudySkipped: boolean;
  mindmapSkipped: boolean;
  seminarSkipped: boolean;
  skinningSkipped: boolean;
  curveballsSkipped: boolean;
  skinningDone: number;
  skinningTotal: number;
  isMindmapPerfect: boolean;
  srStatus: 'none' | 'overdue' | 'due_soon' | 'fresh';
  repetitions: number;
  curveballPassed: number;
  curveballAttempted: number;
  curveballRate: number | null;
  bossAttempts: number;
  lastBossRatio: number | null;
  avgBossRatio: number | null;
  confidence: 1 | 2 | 3 | 4 | 5 | 0;
  memorized: boolean;
  lernzieleDone: number;
  lernzieleTotal: number;
  flashcardsDone: number;
  flashcardsTotal: number;
  illusionWarning: boolean;
  nextStepLabel: string;
  nextStepView: ActiveView;
}

export function computeTopicReadiness(
  topic: TopicRegion,
  progress: TopicProgress | undefined,
  state: LearningState
): TopicReadinessBreakdown {
  const wf = progress?.workflowSteps ?? {};
  const preStudySkipped = isWorkflowStepSkipped(progress, 'pre_study');
  const mindmapSkipped = isWorkflowStepSkipped(progress, 'mindmap');
  const seminarSkipped = isWorkflowStepSkipped(progress, 'seminar_details');
  const skinningSkipped = isWorkflowStepSkipped(progress, 'skin_mindmap') || mindmapSkipped;
  const curveballsSkipped = isWorkflowStepSkipped(progress, 'curveballs_flashcards');

  const preStudyDone = Boolean(wf.pre_study);
  const mindmapDone = Boolean(wf.mindmap);
  const seminarDone = Boolean(wf.seminar_details);
  const skinning = getSkinningProgress(progress);

  const repetitions = progress?.repetitions ?? 0;
  const decay = getDecayStatus(progress);
  const srStatus: TopicReadinessBreakdown['srStatus'] =
    repetitions === 0 && !progress?.lastReviewedAt
      ? 'none'
      : decay === 'overdue'
      ? 'overdue'
      : decay === 'due_soon'
      ? 'due_soon'
      : 'fresh';

  // Combine explicit curveball counters + Gemini questionHistory for this topic
  const topicQ = (state.profile.questionHistory ?? []).filter(
    (q) => q.itemType === 'topic' && q.itemId === topic.id
  );
  const qPassed = topicQ.filter((q) => q.result === 'correct').length;
  const qAttempted = topicQ.length;
  const curveballPassed = (progress?.curveballsPassed ?? 0) + qPassed;
  const curveballAttempted = (progress?.curveballsAttempted ?? 0) + qAttempted;
  const curveballRate =
    curveballAttempted > 0 ? Math.min(1, curveballPassed / curveballAttempted) : null;

  // Boss attempts covering this topic
  const bossRuns = (state.profile.bossHistory ?? []).filter((b) =>
    b.topicIds.includes(topic.id)
  );
  const bossAttempts = bossRuns.length;
  const lastBossRatio = bossAttempts > 0 ? bossRuns[0].ratio : null;
  const avgBossRatio =
    bossAttempts > 0
      ? bossRuns.reduce((sum, b) => sum + b.ratio, 0) / bossAttempts
      : null;

  const confidence = (progress?.confidence ?? 0) as TopicReadinessBreakdown['confidence'];
  const memorized = Boolean(progress?.memorized);

  const lernzieleTotal = topic.lernziele.length;
  const lernzieleDone = (progress?.completedLernziele ?? []).length;
  const flashcardsTotal =
    topic.primitives.length + (progress?.personalPrimitives?.length ?? 0);
  const flashcardsDone = (progress?.masteredPrimitives ?? []).length;

  // Weighted realistic score (0..100), normalized across non-skipped steps
  const foundationPts =
    (!preStudySkipped && preStudyDone ? 8 : 0) +
    (!mindmapSkipped && mindmapDone ? 10 : 0) +
    (!seminarSkipped && seminarDone ? 4 : 0);
  const foundationMax =
    (preStudySkipped ? 0 : 8) + (mindmapSkipped ? 0 : 10) + (seminarSkipped ? 0 : 4);
  const skinningMax = skinningSkipped ? 0 : 18;
  const skinningPts = skinningSkipped ? 0 : (skinning.done / skinning.total) * 18;

  let srPts = 0;
  if (srStatus === 'fresh') srPts = repetitions >= 2 ? 15 : 11;
  else if (srStatus === 'due_soon') srPts = 10;
  else if (srStatus === 'overdue') srPts = 5;

  let recallPts = 0;
  if (curveballRate !== null) {
    const sampleWeight = Math.min(1, curveballAttempted / 3);
    recallPts += curveballRate * 14 * (0.5 + 0.5 * sampleWeight);
  } else if (wf.curveballs_flashcards) {
    recallPts += 7;
  }
  if (memorized) recallPts += 8;
  if (lernzieleTotal > 0) {
    recallPts += (lernzieleDone / lernzieleTotal) * 3;
  } else if (flashcardsTotal > 0) {
    recallPts += (flashcardsDone / flashcardsTotal) * 3;
  }
  recallPts = Math.min(25, recallPts); // max 25

  let bossPts = 0;
  if (lastBossRatio !== null && avgBossRatio !== null) {
    bossPts = ((lastBossRatio * 0.65 + avgBossRatio * 0.35) / 1) * 12;
  }

  const confPts = confidence > 0 ? (confidence / 5) * 8 : 0; // max 8

  const rawPts = foundationPts + skinningPts + srPts + recallPts + bossPts + confPts;
  const maxPossible = foundationMax + skinningMax + 15 + 25 + 12 + 8;
  const score = Math.min(
    100,
    Math.round(maxPossible > 0 ? (rawPts / maxPossible) * 100 : 0)
  );

  const hasActiveProof =
    curveballAttempted > 0 || bossAttempts > 0 || repetitions >= 2 || memorized;
  const illusionWarning =
    (confidence >= 4 && !hasActiveProof) ||
    (lastBossRatio !== null && lastBossRatio < 0.6);

  const foundationComplete =
    (preStudySkipped || preStudyDone) && (mindmapSkipped || mindmapDone);
  const anyFoundationStarted =
    preStudyDone || mindmapDone || seminarDone || (!skinningSkipped && skinning.done > 0);

  let stage: TopicReadinessBreakdown['stage'] = 'not_started';
  if (!anyFoundationStarted && repetitions === 0 && curveballAttempted === 0 && !memorized) {
    stage = 'not_started';
  } else if (!foundationComplete) {
    stage = 'foundation';
  } else if (!skinningSkipped && !skinning.isPerfect) {
    stage = 'skinning';
  } else if (score >= 78 && !illusionWarning && srStatus !== 'overdue') {
    stage = 'ready';
  } else {
    stage = 'testing';
  }

  let nextStepLabel = 'Pre-Study starten';
  let nextStepView: ActiveView = 'explorer';
  if (!preStudySkipped && !preStudyDone) {
    nextStepLabel = 'Pre-Study machen';
    nextStepView = 'explorer';
  } else if (!mindmapSkipped && !mindmapDone) {
    nextStepLabel = 'Mindmap erstellen';
    nextStepView = 'explorer';
  } else if (!skinningSkipped && !skinning.isPerfect) {
    nextStepLabel = `GRINDE-Skinning (${skinning.done}/${skinning.total})`;
    nextStepView = 'explorer';
  } else if (srStatus === 'overdue' || srStatus === 'none') {
    nextStepLabel = 'Spaced Repetition auffrischen';
    nextStepView = 'curveball';
  } else if (
    !curveballsSkipped &&
    (curveballAttempted === 0 || (curveballRate !== null && curveballRate < 0.7))
  ) {
    nextStepLabel = 'Curveballs knacken';
    nextStepView = 'curveball';
  } else if (bossAttempts === 0 || (lastBossRatio !== null && lastBossRatio < 0.7)) {
    nextStepLabel = 'Boss-Fight bestehen';
    nextStepView = 'boss';
  } else if (!memorized) {
    nextStepLabel = 'Auswendig-Check bestätigen';
    nextStepView = 'tracker';
  } else {
    nextStepLabel = 'Sitzt · Kurze Wiederholung';
    nextStepView = 'teddy';
  }

  return {
    topic,
    score,
    stage,
    preStudyDone,
    mindmapDone,
    seminarDone,
    preStudySkipped,
    mindmapSkipped,
    seminarSkipped,
    skinningSkipped,
    curveballsSkipped,
    skinningDone: skinning.done,
    skinningTotal: skinning.total,
    isMindmapPerfect: skinningSkipped ? false : skinning.isPerfect,
    srStatus,
    repetitions,
    curveballPassed,
    curveballAttempted,
    curveballRate,
    bossAttempts,
    lastBossRatio,
    avgBossRatio,
    confidence,
    memorized,
    lernzieleDone,
    lernzieleTotal,
    flashcardsDone,
    flashcardsTotal,
    illusionWarning,
    nextStepLabel,
    nextStepView,
  };
}

export interface ReadinessPillar {
  id: string;
  label: string;
  pct: number;
  detail: string;
  status: 'good' | 'warn' | 'bad';
}

export interface StudyPlanItem {
  id: string;
  title: string;
  detail: string;
  effortMinutes: number;
  done: boolean;
  topicId?: string;
  targetView: ActiveView;
}

export interface StudyPlanPhase {
  id: string;
  title: string;
  subtitle: string;
  items: StudyPlanItem[];
}

export interface SubjectReadinessReport {
  subjectId: string;
  subjectName: string;
  config: SubjectExamConfig;
  overallScore: number;
  verdict: 'ready' | 'almost' | 'building' | 'not_ready';
  verdictLabel: string;
  verdictSubtext: string;
  pillars: ReadinessPillar[];
  blockers: string[];
  daysUntilExam: number | null;
  examCountdownLabel: string | null;
  bossSummary: {
    attempts: number;
    passedCount: number;
    avgPct: number | null;
    lastAttempt: BossFightAttempt | null;
  };
  topicBreakdowns: TopicReadinessBreakdown[];
  studyPlan: {
    dailyRoutine: StudyPlanItem[];
    phases: StudyPlanPhase[];
    remainingMinutes: number;
    recommendedDailyMinutes: number;
  };
}

export function computeSubjectReadiness(
  subjectId: string,
  subjectName: string,
  subjectTopics: TopicRegion[],
  state: LearningState
): SubjectReadinessReport {
  const config = getSubjectExamConfig(state, subjectId);
  const breakdowns = subjectTopics.map((t) =>
    computeTopicReadiness(t, state.topicProgress[t.id], state)
  );
  const count = Math.max(1, breakdowns.length);

  // Exam countdown: prefer explicit examDate, else nearest open exam pendenz for subject
  let examDate = config.examDate?.trim() || '';
  if (!examDate) {
    const matchingExams = (state.pendenzen ?? [])
      .filter((p) => p.status !== 'done' && p.category === 'exam' && p.subjectId === subjectId)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    if (matchingExams[0]) {
      examDate = matchingExams[0].dueDate;
    }
  }
  let daysUntilExam: number | null = null;
  let examCountdownLabel: string | null = null;
  if (examDate) {
    const cd = formatDueCountdown(examDate);
    daysUntilExam = cd.days;
    examCountdownLabel = cd.text;
  }

  // Boss history for this subject
  const topicIdSet = new Set(subjectTopics.map((t) => t.id));
  const bossRuns = (state.profile.bossHistory ?? []).filter(
    (b) => b.subjectId === subjectId || b.topicIds.some((tid) => topicIdSet.has(tid))
  );
  const passedBossCount = bossRuns.filter((b) => b.passed).length;
  const avgBossPct =
    bossRuns.length > 0
      ? Math.round((bossRuns.reduce((sum, b) => sum + b.ratio, 0) / bossRuns.length) * 100)
      : null;
  const lastAttempt = bossRuns[0] ?? null;

  // Pillar 1: Foundation (Pre-Study + Mindmap + Seminar) -> 20% (over non-skipped steps)
  let foundationApplicableCount = 0;
  const foundationSum = breakdowns.reduce((s, b) => {
    const wPre = b.preStudySkipped ? 0 : 0.4;
    const wMind = b.mindmapSkipped ? 0 : 0.45;
    const wSem = b.seminarSkipped ? 0 : 0.15;
    const wTotal = wPre + wMind + wSem;
    if (wTotal <= 0) return s;
    foundationApplicableCount += 1;
    const earned =
      (b.preStudyDone && !b.preStudySkipped ? wPre : 0) +
      (b.mindmapDone && !b.mindmapSkipped ? wMind : 0) +
      (b.seminarDone && !b.seminarSkipped ? wSem : 0);
    return s + earned / wTotal;
  }, 0);
  const allFoundationSkipped = breakdowns.length > 0 && foundationApplicableCount === 0;
  const foundationPct =
    foundationApplicableCount > 0
      ? Math.round((foundationSum / foundationApplicableCount) * 100)
      : 100;

  // Pillar 2: GRINDE Skinning -> 15% (over topics where skinning is not skipped)
  const skinningApplicable = breakdowns.filter((b) => !b.skinningSkipped);
  const allSkinningSkipped = breakdowns.length > 0 && skinningApplicable.length === 0;
  const skinningSum = skinningApplicable.reduce(
    (s, b) => s + b.skinningDone / Math.max(1, b.skinningTotal),
    0
  );
  const skinningPct =
    skinningApplicable.length > 0
      ? Math.round((skinningSum / skinningApplicable.length) * 100)
      : 100;
  const perfectMindmaps = skinningApplicable.filter((b) => b.isMindmapPerfect).length;

  // Pillar 3: Spaced Repetition & Freshness -> 15%
  const srSum = breakdowns.reduce((s, b) => {
    if (b.srStatus === 'fresh') return s + (b.repetitions >= 2 ? 1 : 0.75);
    if (b.srStatus === 'due_soon') return s + 0.65;
    if (b.srStatus === 'overdue') return s + 0.35;
    return s;
  }, 0);
  const srPct = Math.round((srSum / count) * 100);
  const overdueCount = breakdowns.filter((b) => b.srStatus === 'overdue').length;

  // Pillar 4: Active Recall (Curveballs + Auswendig + Lernziele/Flashcards) -> 22%
  const recallSum = breakdowns.reduce((s, b) => {
    const cbPart =
      b.curveballRate !== null
        ? b.curveballRate * 0.55
        : 0;
    const memPart = b.memorized ? 0.3 : 0;
    const goalPart =
      b.lernzieleTotal > 0
        ? (b.lernzieleDone / b.lernzieleTotal) * 0.15
        : b.flashcardsTotal > 0
        ? (b.flashcardsDone / b.flashcardsTotal) * 0.15
        : b.mindmapDone
        ? 0.08
        : 0;
    return s + Math.min(1, cbPart + memPart + goalPart);
  }, 0);
  const recallPct = Math.round((recallSum / count) * 100);

  // Pillar 5: Boss-Fights -> 18%
  let bossPct = 0;
  if (lastAttempt) {
    const lastPct = lastAttempt.ratio * 100;
    const avg = avgBossPct ?? lastPct;
    const volumeBonus = bossRuns.length >= 2 ? 10 : 0;
    bossPct = Math.min(100, Math.round(lastPct * 0.6 + avg * 0.3 + volumeBonus));
  }

  // Pillar 6: Confidence, Spicker & Exam Readiness Extras -> 10%
  const avgConf =
    breakdowns.reduce((s, b) => s + (b.confidence > 0 ? b.confidence / 5 : 0), 0) / count;
  const spickerOpt =
    SPICKER_STATUS_OPTIONS.find((o) => o.id === config.spickerStatus) ??
    SPICKER_STATUS_OPTIONS[0];
  const spickerPart = config.spickerAllowed ? spickerOpt.scoreRatio : 1;
  const extraPart =
    (config.pastExamDone ? 0.5 : 0) + (config.oralPracticeDone ? 0.5 : 0);
  const safetyPct = Math.round(
    (avgConf * 0.45 + spickerPart * 0.35 + extraPart * 0.2) * 100
  );

  const activeScoreTerms: Array<{ pct: number; weight: number }> = [
    ...(!allFoundationSkipped ? [{ pct: foundationPct, weight: 0.2 }] : []),
    ...(!allSkinningSkipped ? [{ pct: skinningPct, weight: 0.15 }] : []),
    { pct: srPct, weight: 0.15 },
    { pct: recallPct, weight: 0.22 },
    { pct: bossPct, weight: 0.18 },
    { pct: safetyPct, weight: 0.1 },
  ];
  const totalWeight = activeScoreTerms.reduce((sum, item) => sum + item.weight, 0);
  const overallScore = Math.min(
    100,
    Math.round(
      totalWeight > 0
        ? activeScoreTerms.reduce((sum, item) => sum + item.pct * item.weight, 0) / totalWeight
        : 0
    )
  );

  // Honest blockers (only count non-skipped steps)
  const blockers: string[] = [];
  const requiredPreStudy = breakdowns.filter((b) => !b.preStudySkipped);
  const missingPreStudy = requiredPreStudy.filter((b) => !b.preStudyDone).length;
  const requiredMindmaps = breakdowns.filter((b) => !b.mindmapSkipped);
  const missingMindmaps = requiredMindmaps.filter((b) => !b.mindmapDone).length;
  const unskinnedCount = skinningApplicable.filter(
    (b) => b.mindmapDone && !b.isMindmapPerfect
  ).length;
  const unmemorizedCount = breakdowns.filter((b) => !b.memorized).length;
  const illusionTopics = breakdowns.filter((b) => b.illusionWarning);
  const testedCurveballsCount = breakdowns.filter((b) => b.curveballAttempted > 0).length;

  if (missingPreStudy > 0) {
    blockers.push(`${missingPreStudy}/${requiredPreStudy.length} Themen noch ohne Pre-Study`);
  }
  if (missingMindmaps > 0) {
    blockers.push(`${missingMindmaps}/${requiredMindmaps.length} Mindmaps noch nicht erstellt`);
  }
  if (unskinnedCount > 0) {
    blockers.push(
      `${unskinnedCount} Mindmap(s) noch nicht komplett geskinnt (${MINDMAP_SKINNING_CRITERIA.length}/${MINDMAP_SKINNING_CRITERIA.length} GRINDE)`
    );
  }
  if (overdueCount > 0) {
    blockers.push(`${overdueCount} Thema/Themen in Spaced Repetition überfällig`);
  }
  if (testedCurveballsCount === 0) {
    blockers.push('Noch keine Curveball-/Abfrage-Runden nachgewiesen');
  }
  if (bossRuns.length === 0) {
    blockers.push('Noch kein Boss-Fight (Zeitdruck-Test) für dieses Fach absolviert');
  } else if (lastAttempt && !lastAttempt.passed) {
    blockers.push(
      `Letzter Boss-Fight nur ${Math.round(lastAttempt.ratio * 100)}% (unter 60%-Bestehensgrenze)`
    );
  }
  if (config.spickerAllowed && (config.spickerStatus === 'none' || config.spickerStatus === 'draft')) {
    blockers.push(
      config.spickerStatus === 'none'
        ? 'Erlaubter Spicker noch nicht erstellt'
        : 'Erlaubter Spicker erst im Entwurf (noch nicht fertig & geprobt)'
    );
  }
  if (unmemorizedCount > Math.ceil(subjectTopics.length / 2)) {
    blockers.push(`${unmemorizedCount}/${subjectTopics.length} Themen noch nicht als auswendig geprüft`);
  }
  if (illusionTopics.length > 0) {
    blockers.push(
      `Illusion-of-Competence-Warnung bei ${illusionTopics.length} Thema/Themen (hohes Gefühl, aber fehlender Testbeweis)`
    );
  }

  const criticalBlockerExists =
    missingMindmaps > 0 ||
    overdueCount > 0 ||
    bossRuns.length === 0 ||
    (lastAttempt !== null && !lastAttempt.passed) ||
    (config.spickerAllowed && (config.spickerStatus === 'none' || config.spickerStatus === 'draft'));

  let verdict: SubjectReadinessReport['verdict'] = 'not_ready';
  let verdictLabel = 'Noch nicht ready';
  let verdictSubtext = 'Es fehlen noch zentrale Bausteine oder echte Abruf-/Boss-Beweise.';

  if (overallScore >= 80 && !criticalBlockerExists) {
    verdict = 'ready';
    verdictLabel = 'Prüfungsreif';
    verdictSubtext = 'Starkes Fundament, geskinnte Mindmaps und bestandene Stress-Tests sitzen.';
  } else if (overallScore >= 60) {
    verdict = 'almost';
    verdictLabel = 'Fast bereit';
    verdictSubtext = 'Gute Basis — räum die offenen Blocker unten gezielt ab, dann bist du sicher.';
  } else if (overallScore >= 32) {
    verdict = 'building';
    verdictLabel = 'Im Aufbau';
    verdictSubtext = 'Fundament wächst. Fokus auf Mindmap-Skinning, Spaced Repetition & Curveballs.';
  }

  const toStatus = (pct: number): 'good' | 'warn' | 'bad' =>
    pct >= 75 ? 'good' : pct >= 45 ? 'warn' : 'bad';

  const pillars: ReadinessPillar[] = [
    {
      id: 'foundation',
      label: 'Pre-Study & Mindmaps',
      pct: foundationPct,
      detail: allFoundationSkipped
        ? 'Für dieses Fach abgewählt'
        : requiredMindmaps.length > 0
        ? `${requiredMindmaps.length - missingMindmaps}/${requiredMindmaps.length} Mindmaps`
        : `${requiredPreStudy.length - missingPreStudy}/${requiredPreStudy.length} Pre-Study`,
      status: allFoundationSkipped ? 'good' : toStatus(foundationPct),
    },
    {
      id: 'skinning',
      label: 'Mindmap-Skinning (GRINDE)',
      pct: skinningPct,
      detail: allSkinningSkipped
        ? 'Für dieses Fach abgewählt'
        : `${perfectMindmaps}/${skinningApplicable.length} perfekt (${MINDMAP_SKINNING_CRITERIA.length}/${MINDMAP_SKINNING_CRITERIA.length})`,
      status: allSkinningSkipped ? 'good' : toStatus(skinningPct),
    },
    {
      id: 'sr',
      label: 'Spaced Repetition',
      pct: srPct,
      detail: overdueCount > 0 ? `${overdueCount} überfällig` : 'Im Rhythmus',
      status: overdueCount > 0 ? 'bad' : toStatus(srPct),
    },
    {
      id: 'recall',
      label: 'Curveballs & Auswendig',
      pct: recallPct,
      detail: `${subjectTopics.length - unmemorizedCount}/${subjectTopics.length} auswendig`,
      status: toStatus(recallPct),
    },
    {
      id: 'boss',
      label: 'Bosskämpfe (Zeitdruck)',
      pct: bossPct,
      detail: lastAttempt
        ? `Letzter: ${Math.round(lastAttempt.ratio * 100)}% (${bossRuns.length}×)`
        : 'Noch 0 Läufe',
      status: lastAttempt && lastAttempt.passed ? toStatus(bossPct) : 'bad',
    },
    {
      id: 'safety',
      label: config.spickerAllowed ? 'Sicherheit & Spicker' : 'Sicherheit & Praxis',
      pct: safetyPct,
      detail: config.spickerAllowed
        ? `Spicker: ${spickerOpt.label}`
        : `Sicherheit ${Math.round(avgConf * 5 * 10) / 10}/5`,
      status: toStatus(safetyPct),
    },
  ];

  // Build System-Based Study Plan
  const dailyRoutine: StudyPlanItem[] = [];
  const overdueOrDueTopics = breakdowns.filter(
    (b) => b.srStatus === 'overdue' || b.srStatus === 'due_soon'
  );
  if (overdueOrDueTopics.length > 0) {
    for (const b of overdueOrDueTopics.slice(0, 3)) {
      dailyRoutine.push({
        id: `sr-${b.topic.id}`,
        title: `Spaced Repetition: ${b.topic.title}`,
        detail:
          b.srStatus === 'overdue'
            ? 'Heute fällig/überfällig — 10 Min. aktiver Abruf hält die Gedächtnisspur frisch.'
            : 'Bald fällig — kurz auffrischen bevor es absackt.',
        effortMinutes: 15,
        done: false,
        topicId: b.topic.id,
        targetView: 'curveball',
      });
    }
  } else {
    dailyRoutine.push({
      id: `sr-ok-${subjectId}`,
      title: 'Spaced Repetition Routine',
      detail: 'Alle fälligen Wiederholungen sind aktuell im grünen Bereich.',
      effortMinutes: 0,
      done: true,
      targetView: 'curveball',
    });
  }

  const nextPreStudy = breakdowns.find((b) => !b.preStudySkipped && !b.preStudyDone);
  dailyRoutine.push({
    id: `prestudy-base-${subjectId}`,
    title: nextPreStudy
      ? `Pre-Study Basis: ${nextPreStudy.topic.title}`
      : 'Pre-Study Basis komplett abgeschlossen',
    detail: nextPreStudy
      ? 'Vor dem Vertiefen kurz Unterlagen & Grobstruktur überfliegen.'
      : 'Alle aktiven Themen dieses Fachs sind vorab gesichtet.',
    effortMinutes: nextPreStudy ? 20 : 0,
    done: !nextPreStudy,
    topicId: nextPreStudy?.topic.id,
    targetView: 'explorer',
  });

  const phase1Items: StudyPlanItem[] = breakdowns
    .filter((b) => !(b.preStudySkipped && b.mindmapSkipped))
    .map((b) => {
      const preDoneOrSkipped = b.preStudySkipped || b.preStudyDone;
      const mindDoneOrSkipped = b.mindmapSkipped || b.mindmapDone;
      const bothDone = preDoneOrSkipped && mindDoneOrSkipped;
      return {
        id: `p1-${b.topic.id}`,
        title: `Thema ${b.topic.number}: ${b.topic.title}`,
        detail: bothDone
          ? 'Basis-Schritte stehen'
          : !preDoneOrSkipped
          ? b.mindmapSkipped
            ? 'Pre-Study noch offen'
            : 'Pre-Study fehlt → dann eigene Mindmap zeichnen'
          : 'Eigene Mindmap von aussen nach innen fertigstellen',
        effortMinutes: bothDone ? 0 : !preDoneOrSkipped && !b.mindmapSkipped ? 45 : !preDoneOrSkipped ? 20 : 30,
        done: bothDone,
        topicId: b.topic.id,
        targetView: 'explorer',
      };
    });

  const phase2Items: StudyPlanItem[] = skinningApplicable.map((b) => ({
    id: `p2-${b.topic.id}`,
    title: `GRINDE-Skinning: ${b.topic.title} (${b.skinningDone}/${b.skinningTotal})`,
    detail: b.isMindmapPerfect
      ? 'Mindmap ist perfekt geskinnt (G·R·I·N·D·E erfüllt)'
      : 'Prüfe Grouped, Reflective, Interconnected, Non-verbal, Directional & Emphasized',
    effortMinutes: b.isMindmapPerfect
      ? 0
      : Math.max(10, (b.skinningTotal - b.skinningDone) * 6),
    done: b.isMindmapPerfect,
    topicId: b.topic.id,
    targetView: 'explorer',
  }));

  const phase3Items: StudyPlanItem[] = breakdowns.map((b) => {
    const hasRecall =
      (b.curveballAttempted > 0 && (b.curveballRate ?? 0) >= 0.7) || b.memorized;
    return {
      id: `p3-${b.topic.id}`,
      title: `Tiefen-Check: ${b.topic.title}`,
      detail: hasRecall
        ? `${b.memorized ? 'Auswendig bestätigt' : 'Curveballs bestanden'}`
        : 'Curveball-Fragen lösen & Kernkonzepte frei auswendig prüfen',
      effortMinutes: hasRecall ? 0 : 25,
      done: hasRecall,
      topicId: b.topic.id,
      targetView: 'curveball',
    };
  });

  if (config.spickerAllowed) {
    const spickerDone = config.spickerStatus === 'ready' || config.spickerStatus === 'tested';
    phase3Items.push({
      id: `p3-spicker-${subjectId}`,
      title: `Spicker für ${subjectName} erstellen & testen`,
      detail:
        config.spickerStatus === 'tested'
          ? 'Spicker ist fertig & im Probe-Test erprobt'
          : 'Kompakt zusammenstellen und beim Lösen testen, ob du alles sofort findest',
      effortMinutes: spickerDone ? 0 : 40,
      done: spickerDone,
      targetView: 'tracker',
    });
  }

  const phase4Items: StudyPlanItem[] = [
    {
      id: `p4-boss-${subjectId}`,
      title: `${subjectName} Boss-Fight bestehen (≥ 60%)`,
      detail:
        lastAttempt && lastAttempt.passed
          ? `Zuletzt bestanden mit ${Math.round(lastAttempt.ratio * 100)}% (${lastAttempt.score}/${lastAttempt.total})`
          : 'Simulation unter echtem Zeitdruck starten und Lücken aufdecken',
      effortMinutes: lastAttempt && lastAttempt.passed ? 0 : 20,
      done: Boolean(lastAttempt && lastAttempt.passed),
      targetView: 'boss',
    },
    {
      id: `p4-past-${subjectId}`,
      title: 'Altklausur / Probefragen unter Realbedingungen',
      detail: config.pastExamDone
        ? 'Probeklausur / Musterfragen abgehakt'
        : 'Einmal komplett ohne Unterlagen (bzw. nur mit erlaubtem Spicker) durchspielen',
      effortMinutes: config.pastExamDone ? 0 : 45,
      done: Boolean(config.pastExamDone),
      targetView: 'tracker',
    },
  ];

  const phases: StudyPlanPhase[] = [
    ...(phase1Items.length > 0
      ? [
          {
            id: 'phase-1',
            title: 'Phase 1 · Fundament (Pre-Study & Mindmap)',
            subtitle: 'Immer zuerst: Überblick gewinnen & Grundstruktur von aussen nach innen bauen.',
            items: phase1Items,
          },
        ]
      : []),
    ...(phase2Items.length > 0
      ? [
          {
            id: 'phase-2',
            title: 'Phase 2 · Mindmap-Skinning (GRINDE)',
            subtitle: `Erst wenn alle ${MINDMAP_SKINNING_CRITERIA.length} Punkte sitzen, stimmt die Mindmap wirklich für den Langzeitabruf.`,
            items: phase2Items,
          },
        ]
      : []),
    {
      id: 'phase-3',
      title: 'Phase 3 · Curveballs, Auswendig & Spicker',
      subtitle: 'Tiefe testen, Kernpunkte auswendig verankern und (falls erlaubt) Spicker schärfen.',
      items: phase3Items,
    },
    {
      id: 'phase-4',
      title: 'Phase 4 · Bosskampf & Prüfungssimulation',
      subtitle: 'Unter Zeitdruck beweisen, dass Wissen auch bei kniffligen Fragen abrufbar bleibt.',
      items: phase4Items,
    },
  ];

  const remainingMinutes = [...phases.flatMap((p) => p.items), ...dailyRoutine].reduce(
    (sum, item) => sum + (item.done ? 0 : item.effortMinutes),
    0
  );
  const effectiveDays = daysUntilExam !== null && daysUntilExam > 0 ? daysUntilExam : 14;
  const recommendedDailyMinutes =
    remainingMinutes === 0 ? 15 : Math.min(180, Math.max(20, Math.ceil(remainingMinutes / effectiveDays)));

  return {
    subjectId,
    subjectName,
    config,
    overallScore,
    verdict,
    verdictLabel,
    verdictSubtext,
    pillars,
    blockers,
    daysUntilExam,
    examCountdownLabel,
    bossSummary: {
      attempts: bossRuns.length,
      passedCount: passedBossCount,
      avgPct: avgBossPct,
      lastAttempt,
    },
    topicBreakdowns: breakdowns,
    studyPlan: {
      dailyRoutine,
      phases,
      remainingMinutes,
      recommendedDailyMinutes,
    },
  };
}

export type SubjectMilestoneId =
  | 'foundation'
  | 'skinning'
  | 'spaced_rep'
  | 'recall_spicker'
  | 'boss_gate'
  | 'exam_ready'
  | 'exam_outcome';

export interface SubjectMilestoneNode {
  id: SubjectMilestoneId;
  index: number;
  shortTitle: string;
  title: string;
  subtitle: string;
  detail: string;
  status: 'done' | 'active' | 'locked' | 'failed';
  progressPct: number;
  progressText: string;
  rewardXp: number;
  rewardCoins: number;
  rewardSp: number;
  claimed: boolean;
  claimable: boolean;
  rewardKey: string;
  actionLabel: string;
  actionView: ActiveView;
}

export interface SubjectMilestoneTrack {
  subjectId: string;
  milestones: SubjectMilestoneNode[];
  completedCount: number;
  totalCount: number;
  claimableCount: number;
  heroFloatIndex: number;
  examOutcome: ExamOutcome;
}

export function computeSubjectMilestones(
  report: SubjectReadinessReport,
  state: LearningState
): SubjectMilestoneTrack {
  const claimedSet = new Set(state.profile.claimedSubjectMilestoneIds ?? []);
  const totalTopics = Math.max(1, report.topicBreakdowns.length);

  const foundationApplicable = report.topicBreakdowns.filter(
    (b) => !(b.preStudySkipped && b.mindmapSkipped)
  );
  const foundationTopicsDone = foundationApplicable.filter(
    (b) => (b.preStudySkipped || b.preStudyDone) && (b.mindmapSkipped || b.mindmapDone)
  ).length;
  const foundationPct = report.pillars.find((p) => p.id === 'foundation')?.pct ?? 0;
  const foundationDone =
    foundationApplicable.length > 0 &&
    foundationTopicsDone === foundationApplicable.length &&
    foundationPct >= 85;

  const skinningApplicable = report.topicBreakdowns.filter((b) => !b.skinningSkipped);
  const perfectSkinningCount = skinningApplicable.filter((b) => b.isMindmapPerfect).length;
  const skinningPct = report.pillars.find((p) => p.id === 'skinning')?.pct ?? 0;
  const skinningDone = skinningApplicable.length > 0 && skinningPct >= 80;

  const overdueCount = report.topicBreakdowns.filter((b) => b.srStatus === 'overdue').length;
  const freshOrDueSoonCount = report.topicBreakdowns.filter(
    (b) => b.srStatus === 'fresh' || b.srStatus === 'due_soon'
  ).length;
  const srPct = report.pillars.find((p) => p.id === 'sr')?.pct ?? 0;
  const srDone = srPct >= 70 && overdueCount === 0;

  const recallPct = report.pillars.find((p) => p.id === 'recall')?.pct ?? 0;
  const spickerReady =
    !report.config.spickerAllowed ||
    report.config.spickerStatus === 'ready' ||
    report.config.spickerStatus === 'tested';
  const recallProgressPct = report.config.spickerAllowed
    ? Math.min(100, Math.round(recallPct * 0.65 + (spickerReady ? 35 : report.config.spickerStatus === 'draft' ? 15 : 0)))
    : Math.min(100, Math.round((recallPct / 65) * 100));
  const recallDone = recallPct >= 65 && spickerReady;

  const bossPassed =
    report.bossSummary.passedCount >= 1 && Boolean(report.bossSummary.lastAttempt?.passed);
  const bossProgressPct = bossPassed
    ? 100
    : report.bossSummary.lastAttempt
    ? Math.min(90, Math.round((report.bossSummary.lastAttempt.ratio / 0.6) * 90))
    : 0;

  const readyDone = report.verdict === 'ready';
  const readyProgressPct = readyDone
    ? 100
    : Math.min(95, Math.round((report.overallScore / 80) * 95));

  const examOutcome: ExamOutcome = report.config.examOutcome ?? 'upcoming';
  const examPassed = examOutcome === 'passed';
  const examFailed = examOutcome === 'failed';

  const keyFor = (id: SubjectMilestoneId) => `subjms:${report.subjectId}:${id}`;

  const rawDefs: Array<{
    id: SubjectMilestoneId;
    shortTitle: string;
    title: string;
    subtitle: string;
    detail: string;
    isDone: boolean;
    isFailed?: boolean;
    progressPct: number;
    progressText: string;
    rewardXp: number;
    rewardCoins: number;
    rewardSp: number;
    actionLabel: string;
    actionView: ActiveView;
  }> = [
    {
      id: 'foundation',
      shortTitle: 'Basislager',
      title: '1. Basislager · Fundament',
      subtitle: 'Pre-Study & eigene Mindmaps',
      detail: `Erledige Pre-Study und eigene Mindmap-Grundstruktur für alle aktiven Themen in ${report.subjectName}.`,
      isDone: foundationDone,
      progressPct:
        foundationApplicable.length > 0
          ? Math.min(100, Math.round((foundationTopicsDone / foundationApplicable.length) * 100))
          : 0,
      progressText:
        foundationApplicable.length > 0
          ? `${foundationTopicsDone}/${foundationApplicable.length} Themen`
          : 'Abgewählt',
      rewardXp: 35,
      rewardCoins: 20,
      rewardSp: 0,
      actionLabel: 'Zur Weltkarte & Themen',
      actionView: 'map',
    },
    {
      id: 'skinning',
      shortTitle: 'GRINDE',
      title: '2. Schmiede · GRINDE-Skinning',
      subtitle: 'Mindmaps visuell schärfen',
      detail:
        'Bringe die Mindmaps in diesem Fach auf mindestens 80% GRINDE-Qualität (Grouped, Reflective, Interconnected, Non-verbal, Directional, Emphasized).',
      isDone: skinningDone,
      progressPct:
        skinningApplicable.length > 0
          ? Math.min(100, Math.round((skinningPct / 80) * 100))
          : 0,
      progressText:
        skinningApplicable.length > 0
          ? `${perfectSkinningCount}/${skinningApplicable.length} perfekt (${skinningPct}%)`
          : 'Abgewählt',
      rewardXp: 45,
      rewardCoins: 25,
      rewardSp: 0,
      actionLabel: 'GRINDE-Checkliste öffnen',
      actionView: 'explorer',
    },
    {
      id: 'spaced_rep',
      shortTitle: 'Spaced Rep',
      title: '3. Quelle · Spaced Repetition',
      subtitle: 'Langzeitgedächtnis im Rhythmus',
      detail: 'Wiederhole Themen aktiv, bis keine Themen mehr überfällig sind und mindestens 70% Gedächtnisfrische erreicht ist.',
      isDone: srDone,
      progressPct: srDone ? 100 : Math.min(95, Math.round((srPct / 70) * 100)),
      progressText: overdueCount > 0 ? `${overdueCount} überfällig` : `${freshOrDueSoonCount}/${totalTopics} frisch`,
      rewardXp: 45,
      rewardCoins: 25,
      rewardSp: 0,
      actionLabel: 'Wiederholung starten',
      actionView: 'curveball',
    },
    {
      id: 'recall_spicker',
      shortTitle: report.config.spickerAllowed ? 'Tiefe & Spicker' : 'Tiefen-Check',
      title: report.config.spickerAllowed
        ? '4. Prüfstein · Tiefe & Spicker'
        : '4. Prüfstein · Curveballs & Auswendig',
      subtitle: report.config.spickerAllowed
        ? 'Aktiver Abruf & Spicker bereit'
        : 'Transferfragen & Auswendig-Kern',
      detail: report.config.spickerAllowed
        ? 'Erreiche ≥65% im aktiven Abruf (Curveballs/Auswendig) und stelle deinen erlaubten Spicker fertig.'
        : 'Knacke Curveballs und bestätige deinen Auswendig-Kern (≥65% im Abruf-Pfeiler).',
      isDone: recallDone,
      progressPct: recallProgressPct,
      progressText: report.config.spickerAllowed
        ? `${recallPct}% · Spicker ${spickerReady ? 'ready' : 'offen'}`
        : `${recallPct}% Abruf`,
      rewardXp: 55,
      rewardCoins: 30,
      rewardSp: 0,
      actionLabel: 'In die Curveball-Arena',
      actionView: 'curveball',
    },
    {
      id: 'boss_gate',
      shortTitle: 'Bosskampf',
      title: '5. Arena-Tor · Bosskampf',
      subtitle: 'Wissen unter Zeitdruck beweisen',
      detail: 'Bestehe mindestens einen Boss-Fight für dieses Fach mit ≥60% (und halte den letzten Versuch bestanden).',
      isDone: bossPassed,
      progressPct: bossProgressPct,
      progressText: report.bossSummary.lastAttempt
        ? `Letzter: ${Math.round(report.bossSummary.lastAttempt.ratio * 100)}%`
        : 'Noch 0 Läufe',
      rewardXp: 65,
      rewardCoins: 35,
      rewardSp: 0,
      actionLabel: 'Boss-Fight starten',
      actionView: 'boss',
    },
    {
      id: 'exam_ready',
      shortTitle: 'Prüfungsreif',
      title: '6. Gipfel · Prüfungsreif!',
      subtitle: 'Bereit für den Prüfungstag',
      detail: 'Mindestens 80% Prüfungsreife ohne offene kritische Blocker — deine Figur steht ready vor dem Prüfungstor!',
      isDone: readyDone,
      progressPct: readyProgressPct,
      progressText: `${report.overallScore}% / 80%`,
      rewardXp: 90,
      rewardCoins: 50,
      rewardSp: 1,
      actionLabel: 'Blocker unten prüfen',
      actionView: 'tracker',
    },
    {
      id: 'exam_outcome',
      shortTitle: 'Prüfungstag',
      title: '7. Ziel · Prüfungstag & Ergebnis',
      subtitle:
        examOutcome === 'passed'
          ? `Bestanden${report.config.achievedGrade ? ` (Note ${report.config.achievedGrade})` : ''}!`
          : examOutcome === 'failed'
          ? 'Nicht bestanden · Nächster Anlauf'
          : examOutcome === 'taken_waiting'
          ? 'Geschrieben · Warte auf Ergebnis'
          : report.examCountdownLabel ?? 'Prüfungstag eintragen',
      detail:
        examOutcome === 'passed'
          ? 'Du hast die echte Prüfung bestanden! Hol dir deine grosse Fach-Siegesbelohnung ab.'
          : examOutcome === 'failed'
          ? 'Kopf hoch: Trag deine Erkenntnis ein, schärfe gezielt die schwachen Äste und starte gestärkt in den zweiten Anlauf.'
          : 'Am Prüfungstag trittst du an. Sobald du dein Resultat hast, trägst du hier ein, ob du bestanden hast!',
      isDone: examPassed,
      isFailed: examFailed,
      progressPct: examPassed ? 100 : examOutcome === 'taken_waiting' ? 75 : readyDone ? 50 : 0,
      progressText:
        examPassed
          ? report.config.achievedGrade
            ? `Note ${report.config.achievedGrade}`
            : 'Bestanden!'
          : examFailed
          ? '2. Anlauf'
          : examOutcome === 'taken_waiting'
          ? 'Wartet auf Note'
          : report.examCountdownLabel ?? 'Offen',
      rewardXp: 150,
      rewardCoins: 80,
      rewardSp: 1,
      actionLabel: 'Ergebnis eintragen',
      actionView: 'tracker',
    },
  ];

  // Determine active station (first non-done milestone; if station 6 done, station 7 is active)
  let foundFirstActive = false;
  const milestones: SubjectMilestoneNode[] = rawDefs.map((def, index) => {
    const rewardKey = keyFor(def.id);
    const claimed = claimedSet.has(rewardKey);
    const claimable = def.isDone && !claimed;

    let status: SubjectMilestoneNode['status'];
    if (def.isFailed) {
      status = 'failed';
      foundFirstActive = true;
    } else if (def.isDone) {
      status = 'done';
    } else if (!foundFirstActive) {
      status = 'active';
      foundFirstActive = true;
    } else {
      status = 'locked';
    }

    return {
      id: def.id,
      index,
      shortTitle: def.shortTitle,
      title: def.title,
      subtitle: def.subtitle,
      detail: def.detail,
      status,
      progressPct: def.progressPct,
      progressText: def.progressText,
      rewardXp: def.rewardXp,
      rewardCoins: def.rewardCoins,
      rewardSp: def.rewardSp,
      claimed,
      claimable,
      rewardKey,
      actionLabel: def.actionLabel,
      actionView: def.actionView,
    };
  });

  // Compute continuous heroFloatIndex (0..6) along the trail
  let heroFloatIndex = 0;
  if (examPassed) {
    heroFloatIndex = 6;
  } else if (examOutcome === 'taken_waiting' || examFailed || readyDone) {
    heroFloatIndex = readyDone ? 5.65 : 5.85;
  } else {
    let consecutiveDone = 0;
    for (let i = 0; i < 6; i++) {
      if (milestones[i].status === 'done') consecutiveDone = i + 1;
      else break;
    }
    if (consecutiveDone === 0) {
      heroFloatIndex = (milestones[0].progressPct / 100) * 0.75;
    } else if (consecutiveDone < 6) {
      const nextFrac = (milestones[consecutiveDone].progressPct / 100) * 0.75;
      heroFloatIndex = Math.min(5.5, consecutiveDone - 1 + 0.25 + nextFrac);
    } else {
      heroFloatIndex = 5.65;
    }
  }

  return {
    subjectId: report.subjectId,
    milestones,
    completedCount: milestones.filter((m) => m.status === 'done').length,
    totalCount: milestones.length,
    claimableCount: milestones.filter((m) => m.claimable).length,
    heroFloatIndex,
    examOutcome,
  };
}
