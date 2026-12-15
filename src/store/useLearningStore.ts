import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { LINGUISTIK_TOPICS } from '../data/linguistikData';
import {
  buildDefaultDailyQuests,
  buildStarterPendenzen,
  createInitialLearningState,
  DEFAULT_GEMINI_LINKS,
  DEFAULT_SUBJECT_EXAM_CONFIGS,
  LEGACY_STARTER_PENDENZ_IDS,
  STARTER_CUSTOM_SUBJECTS,
  STARTER_CUSTOM_TOPICS,
} from '../data/starterData';
import {
  computeActiveRpgBonuses,
  evaluateAchievements,
  getDiscountedWorldCost,
  HERO_CLASSES,
  LEGACY_MILESTONE_TO_ACHIEVEMENT_ID,
  SKILL_TREE_NODES,
} from '../data/rpgSystem';
import {
  CHEST_TARGET_ACTIONS,
  computeEffectiveRealLifePrice,
  getDailyDirectBounty,
  getDailyDiscoverySpot,
  getDailyMerchantState,
  getHeroClassShopAffinity,
  getIsoWeekKey,
  getRealLifePurchaseUsage,
  getWeeklyRaidState,
  REAL_LIFE_REWARD_CATALOG,
  rollMysteryBagReward,
  rollMysteryChestReward,
} from '../data/realLifeShop';
import { buildDemoState, DemoScenarioId } from '../data/demoPresets';
import {
  buildProgressSnapshotHtml,
  ImportedSessionSummary,
  parseGeminiSyncLogs,
} from '../services/geminiBridge';
import {
  clearDriveSession,
  downloadSyncFile,
  DriveAuthError,
  DriveSyncConfig,
  DriveSyncStatus,
  ensureInboxDoc,
  exportGoogleDocAsText,
  extractClientIdFromUrl,
  fetchDriveUserEmail,
  findDriveFileByName,
  findExternalGeminiLogDocs,
  findInboxDoc,
  findStatusDoc,
  findSyncFile,
  loadDriveConfig,
  loadDriveSession,
  mergeRemoteState,
  prepareStateForDrive,
  requestDriveToken,
  saveDriveConfig,
  uploadSyncFile,
  upsertStatusDoc,
} from '../services/googleDriveSync';
import {
  addResources,
  applyFarmProgressFromLearning,
  computeIslandFarmBonuses,
  computeLearningActionFarmDelta,
  formatResourceCost,
  getBuildingDef,
  getCropDef,
  getDecorDef,
  getMaxPlotsForHomestead,
  getRecipeDef,
  hasEnoughResources,
  normalizeIslandFarm,
  subtractResources,
} from '../data/islandFarm';
import {
  getKnightGearItem,
  isKnightGearUnlocked,
  resolveEquippedKnightGear,
} from '../data/knightGear';
import {
  getAbilityDef,
  getHeaderCrestDef,
  getIslandWeatherDef,
  getProfileFrameDef,
  getThemeDef,
  normalizeHeaderCrest,
  normalizeIslandWeather,
  normalizeProfileFrame,
} from '../data/skillUnlocks';
import {
  ActiveFocusSprint,
  ActiveRewardTimer,
  ActivityEntry,
  BiblePracticeStage,
  BibleVerse,
  BookEntry,
  BossFightAttempt,
  BossQuestion,
  BossTrophy,
  CampfireAmbientId,
  ClaimedRewardGrant,
  CurveballQuestion,
  CustomSubject,
  DailyActionTracker,
  DailyShopCoupon,
  FocusRealm,
  GeminiLinksConfig,
  GeminiSessionRecord,
  HeaderCrestId,
  HeroClassId,
  IslandActiveBuff,
  IslandCropId,
  IslandWeatherId,
  KnightGearSlot,
  LearningState,
  MindmapBranch,
  MindmapSkinningCriterionId,
  PendenzItem,
  PendenzStatus,
  PrimitiveCard,
  ProfileFrameId,
  QuizQuestionRecord,
  RealLifeRewardDef,
  RealLifeVoucher,
  SettlementBuildingId,
  StudyWorkflowStepId,
  SubjectExamConfig,
  ThemeMode,
  TopicProgress,
  TopicRegion,
  TopicResourceLink,
  UserProfile,
  WeeklyActionTracker,
} from '../types/learning';
import {
  computeSubjectMilestones,
  computeSubjectReadiness,
  MINDMAP_SKINNING_CRITERIA,
  SubjectMilestoneId,
} from '../utils/examReadiness';
import {
  calculateNextReview,
  calculateVerseReview,
  getBibleStageReward,
  getLevelInfo,
} from '../utils/spacedRepetition';
import { soundFx } from '../utils/sounds';
import {
  ALL_SHOP_ITEMS,
  computePendenzReward,
  getCompletedWorkflowCount,
  getWorkflowStepDef,
  STUDY_WORKFLOW_STEPS,
} from '../utils/workflow';

const STORAGE_KEY = 'lernatlas_v1_state';
const CURRENT_STATE_VERSION = 2;

export function normalizeThemeMode(raw?: string | null): ThemeMode {
  if (raw === 'light') return 'light';
  if (raw === 'gold') return 'gold';
  if (raw === 'hollow') return 'hollow';
  if (raw === 'emerald') return 'emerald';
  if (raw === 'astral') return 'astral';
  if (raw === 'crimson' || raw === 'dark') return 'crimson';
  return 'crimson';
}

function normalizeGeminiLinks(raw?: Partial<GeminiLinksConfig>): GeminiLinksConfig {
  return {
    geminiChatUrl: raw?.geminiChatUrl?.trim() || DEFAULT_GEMINI_LINKS.geminiChatUrl,
    notebookUrl: raw?.notebookUrl?.trim() || DEFAULT_GEMINI_LINKS.notebookUrl,
    subjectNotebookUrls: { ...(raw?.subjectNotebookUrls ?? {}) },
    driveFolderUrl: raw?.driveFolderUrl?.trim() || DEFAULT_GEMINI_LINKS.driveFolderUrl,
  };
}

export interface BackupPreviewInfo {
  exportedAt?: string;
  stateVersion: number;
  level: number;
  xp: number;
  coins: number;
  topicsCount: number;
  pendenzenCount: number;
  versesCount: number;
  booksCount: number;
}

export function parseBackupPreview(
  jsonStr: string
): { ok: true; preview: BackupPreviewInfo; state: LearningState } | { ok: false; error: string } {
  try {
    const raw = JSON.parse(jsonStr) as Record<string, unknown>;
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: 'Ungültige JSON-Struktur.' };
    }
    const isWrapped =
      'state' in raw &&
      raw.state !== null &&
      typeof raw.state === 'object' &&
      'profile' in (raw.state as Record<string, unknown>);
    const candidate = (isWrapped ? raw.state : raw) as LearningState;
    if (
      !candidate ||
      typeof candidate !== 'object' ||
      !candidate.profile ||
      typeof candidate.profile !== 'object' ||
      !candidate.topicProgress ||
      typeof candidate.topicProgress !== 'object'
    ) {
      return {
        ok: false,
        error: 'Ungültiges Backup-Format: Profil oder Themen-Fortschritt fehlt.',
      };
    }

    const xp = typeof candidate.profile.xp === 'number' ? candidate.profile.xp : 0;
    const coins = typeof candidate.profile.coins === 'number' ? candidate.profile.coins : 0;
    const exportedAt =
      isWrapped && typeof raw.exportedAt === 'string' ? raw.exportedAt : undefined;

    return {
      ok: true,
      state: candidate,
      preview: {
        exportedAt,
        stateVersion: typeof candidate.stateVersion === 'number' ? candidate.stateVersion : 1,
        level: getLevelInfo(xp).level,
        xp,
        coins,
        topicsCount: Object.keys(candidate.topicProgress).length,
        pendenzenCount: Array.isArray(candidate.pendenzen) ? candidate.pendenzen.length : 0,
        versesCount: Array.isArray(candidate.bibleVerses) ? candidate.bibleVerses.length : 0,
        booksCount: Array.isArray(candidate.books) ? candidate.books.length : 0,
      },
    };
  } catch {
    return {
      ok: false,
      error: 'Die Datei oder der Text enthält kein gültiges JSON.',
    };
  }
}

export interface XpToast {
  id: string;
  amount: number;
  coins?: number;
  wisdomSparks?: number;
  skillPoints?: number;
  streakShields?: number;
  isCrit?: boolean;
  comboCount?: number;
  label: string;
  leveledUp?: number;
}

export interface SessionImportResult {
  importedSessions: number;
  totalQuestions: number;
  correctCount: number;
  xpEarned: number;
  coinsEarned: number;
  logs: string[];
}

export interface DriveSyncController {
  status: DriveSyncStatus;
  clientId: string;
  syncStatusDoc: boolean;
  statusDocUrl?: string;
  lastStatusDocSyncedAt?: string;
  inboxDocUrl?: string;
  lastInboxCheckedAt?: string;
  lastInboxImportCount?: number;
  userEmail?: string;
  lastSyncedAt?: string;
  hasPendingChanges: boolean;
  errorMessage: string | null;
  setClientId: (clientId: string) => void;
  setSyncStatusDoc: (enabled: boolean) => void;
  connect: (promptMode?: '' | 'consent' | 'select_account') => Promise<void>;
  disconnect: () => void;
  syncNow: () => Promise<void>;
  syncStatusDocNow: () => Promise<void>;
  checkGeminiInboxNow: () => Promise<number>;
  pullFromDrive: () => Promise<void>;
  pushToDrive: () => Promise<void>;
}

interface LearningContextValue {
  state: LearningState;
  allTopics: TopicRegion[];
  toasts: XpToast[];
  dismissToast: (id: string) => void;
  awardXp: (amount: number, label: string, type: ActivityEntry['type'], questId?: string) => void;
  discoverTopic: (topicId: string) => void;
  markBranchExplored: (topicId: string, branchId: string) => void;
  toggleBranchStar: (topicId: string, branchId: string) => void;
  toggleLernziel: (topicId: string, index: number) => void;
  togglePrimitiveMastered: (topicId: string, primitiveId: string) => void;
  toggleWorkflowStep: (topicId: string, stepId: StudyWorkflowStepId) => void;
  toggleWorkflowStepSkipped: (topicId: string, stepId: StudyWorkflowStepId) => void;
  toggleSkinningCriterion: (topicId: string, criterionId: MindmapSkinningCriterionId) => void;
  setTopicConfidence: (topicId: string, confidence: 1 | 2 | 3 | 4 | 5) => void;
  toggleTopicMemorized: (topicId: string) => void;
  recordTopicCurveballResult: (topicId: string, passed: boolean) => void;
  updateSubjectExamConfig: (subjectId: string, patch: Partial<SubjectExamConfig>) => void;
  selectHeroClass: (classId: HeroClassId) => void;
  setFocusRealm: (realm: FocusRealm) => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
  equipKnightGear: (slot: KnightGearSlot, itemId: string) => boolean;
  setProfileFrame: (frameId: ProfileFrameId) => boolean;
  setHeaderCrest: (crestId: HeaderCrestId) => boolean;
  setIslandWeather: (weatherId: IslandWeatherId) => boolean;
  setCampfirePreferences: (prefs: { ambient?: CampfireAmbientId; volume?: number }) => void;
  unlockSkillNode: (nodeId: string) => boolean;
  claimAchievement: (achievementId: string) => boolean;
  claimSubjectMilestone: (subjectId: string, milestoneId: SubjectMilestoneId) => boolean;
  setResourceLink: (fileKey: string, url: string) => void;
  addTopicResource: (topicId: string, resource: Omit<TopicResourceLink, 'id'>) => void;
  deleteTopicResource: (topicId: string, resourceId: string) => void;
  addTopicPrimitive: (topicId: string, term: string, definition: string, example: string) => void;
  unlockWorldItem: (itemId: string) => boolean;
  plantFarmCrop: (plotId: string, cropId: IslandCropId) => { ok: boolean; message: string };
  waterFarmPlot: (plotId: string) => { ok: boolean; message: string };
  harvestFarmPlot: (plotId: string) => { ok: boolean; message: string };
  harvestAllFarmPlots: () => { ok: boolean; count: number; message: string };
  upgradeSettlementBuilding: (buildingId: SettlementBuildingId) => { ok: boolean; message: string };
  buyIslandDecor: (decorId: string) => { ok: boolean; message: string };
  placeIslandDecor: (slotId: string, decorId: string | null) => { ok: boolean; message: string };
  moveIslandCompanion: (companion: 'fynn' | 'ollie', slotId: string) => { ok: boolean; message: string };
  craftFarmRecipe: (recipeId: string) => { ok: boolean; message: string };
  buyRealLifeReward: (rewardId: string) => {
    ok: boolean;
    voucher?: RealLifeVoucher;
    message: string;
    bonusCoins?: number;
    couponGranted?: DailyShopCoupon;
  };
  redeemRealLifeVoucher: (voucherId: string, startTimer?: boolean) => boolean;
  clearActiveRewardTimer: () => void;
  addCustomRealLifeReward: (reward: Omit<RealLifeRewardDef, 'id' | 'isCustom'>) => void;
  deleteCustomRealLifeReward: (rewardId: string) => void;
  claimDailyBounty: () => { ok: boolean; title?: string; message: string };
  openMysteryChest: (choiceIndex: number) => {
    ok: boolean;
    rarity?: 'common' | 'uncommon' | 'rare';
    title: string;
    detail: string;
    voucher?: RealLifeVoucher;
    coins?: number;
    xp?: number;
    wisdomSparks?: number;
    coupon?: DailyShopCoupon;
  };
  claimDailyDiscoverySpot: () => { ok: boolean; title: string; detail: string };
  resolveDriveFileUrl: (fileName: string) => Promise<string | null>;
  addPersonalBranch: (topicId: string, title: string, summary: string, detail: string) => void;
  updatePersonalNotes: (topicId: string, notes: string) => void;
  recordTopicReview: (topicId: string, quality: 1 | 2 | 3 | 4 | 5, label: string, type: ActivityEntry['type']) => void;
  addCustomCurveball: (cb: Omit<CurveballQuestion, 'id' | 'createdAt'>) => void;
  addCustomCurveballsBatch: (items: Omit<CurveballQuestion, 'id' | 'createdAt'>[]) => void;
  addCustomBossQuestions: (questions: BossQuestion[]) => void;
  recordBossVictory: (
    title: string,
    score: number,
    total: number,
    topicIds: string[],
    subjectId?: string
  ) => void;
  reviewBibleVerse: (
    verseId: string,
    quality: 1 | 2 | 3 | 4 | 5,
    stage?: BiblePracticeStage
  ) => void;
  addBibleVerse: (reference: string, text: string, theme: string, translation?: string) => void;
  deleteBibleVerse: (verseId: string) => void;
  addBook: (book: Omit<BookEntry, 'id' | 'addedAt'>) => void;
  toggleBookFact: (bookId: string, factId: string) => void;
  addBookFact: (bookId: string, text: string, whyItMatters: string) => void;
  deleteBook: (bookId: string) => void;
  updateGeminiLinks: (patch: Partial<GeminiLinksConfig>) => void;
  setSubjectNotebookUrl: (subjectId: string, url: string) => void;
  toggleSound: () => void;
  addCustomSubjectWithTopics: (subject: Omit<CustomSubject, 'id' | 'createdAt'>, topics: Omit<TopicRegion, 'id' | 'subjectId'>[]) => string;
  addPendenz: (
    item: Omit<PendenzItem, 'id' | 'createdAt' | 'status' | 'completedAt'> & { status?: PendenzStatus }
  ) => string;
  updatePendenz: (id: string, patch: Partial<PendenzItem>) => void;
  setPendenzStatus: (id: string, status: PendenzStatus) => void;
  togglePendenzSubtask: (pendenzId: string, subtaskId: string) => void;
  addPendenzSubtask: (pendenzId: string, label: string) => void;
  setPendenzActiveSubtask: (pendenzId: string, subtaskId: string | null) => void;
  markQuestStarted: (step: { id: string; kind: string; pendenzId?: string; topicId?: string }) => void;
  deletePendenz: (id: string) => void;
  exportBackupJson: () => string;
  importBackupJson: (jsonStr: string) => boolean;
  importGeminiSessions: (
    sessions: ImportedSessionSummary[],
    sourceLabel?: string
  ) => SessionImportResult;
  markQuestionMastered: (questionId: string) => void;
  resetAllData: () => void;
  startFocusSprint: (durationMinutes: 15 | 25 | 45, title?: string) => void;
  togglePauseFocusSprint: () => void;
  cancelFocusSprint: () => void;
  completeFocusSprint: (isDemoFastForward?: boolean) => void;
  claimWeeklyRaid: () => { ok: boolean; message: string };
  petCompanion: (companion: 'fynn' | 'ollie') => boolean;
  recalibrateEconomyWallet: () => void;
  isDemoMode: boolean;
  demoScenario: DemoScenarioId;
  demoDayOffset: number;
  enterDemoMode: (scenario?: DemoScenarioId) => void;
  exitDemoMode: () => void;
  switchDemoScenario: (scenario: DemoScenarioId) => void;
  demoSimulateStudyHour: () => void;
  demoAdvanceDay: () => void;
  driveSync: DriveSyncController;
}

const LearningContext = createContext<LearningContextValue | null>(null);

function ensureTopicProgressInState(prev: LearningState, topicId: string): TopicProgress {
  return (
    prev.topicProgress[topicId] ?? {
      topicId,
      status: 'unexplored',
      mastery: 0,
      easeFactor: 2.5,
      intervalDays: 1,
      repetitions: 0,
      nextReviewAt: null,
      lastReviewedAt: null,
      exploredBranchIds: [],
      starredBranchIds: [],
      completedLernziele: [],
      personalBranches: [],
      personalNotes: '',
      masteredPrimitives: [],
    }
  );
}

function applyGeminiSessionsToState(
  baseState: LearningState,
  wrappedSessions: Array<{ session: ImportedSessionSummary; sourceDocName?: string }>,
  allTopics: TopicRegion[]
): {
  nextState: LearningState;
  importedSessions: number;
  totalQuestions: number;
  correctCount: number;
  xpEarned: number;
  coinsEarned: number;
  leveledUp?: number;
  logs: string[];
} {
  const existingProcessed = new Set(baseState.profile.processedGeminiSessionIds ?? []);
  const pending = wrappedSessions.filter(({ session }) => {
    if (existingProcessed.has(session.sessionId)) return false;
    existingProcessed.add(session.sessionId);
    return true;
  });

  if (pending.length === 0) {
    return {
      nextState: baseState,
      importedSessions: 0,
      totalQuestions: 0,
      correctCount: 0,
      xpEarned: 0,
      coinsEarned: 0,
      logs: [],
    };
  }

  let working = baseState;
  const nowIso = new Date().toISOString();
  const todayStr = nowIso.slice(0, 10);
  const oldLevel = getLevelInfo(working.profile.xp).level;
  const logs: string[] = [];

  let totalQuestions = 0;
  let totalCorrect = 0;
  let totalXpEarned = 0;
  let totalCoinsEarned = 0;

  let nextTopicProgress = { ...working.topicProgress };
  let nextBibleVerses = [...working.bibleVerses];
  let nextPendenzen = [...(working.pendenzen ?? [])];
  let nextQuestionHistory = [...(working.profile.questionHistory ?? [])];
  let nextGeminiSessions = [...(working.profile.geminiSessions ?? [])];
  let nextProcessedIds = [...(working.profile.processedGeminiSessionIds ?? [])];
  let nextActivityLog = [...working.profile.activityLog];
  let nextQuests = [...working.profile.dailyQuests];

  for (const { session, sourceDocName } of pending) {
    const stamp = Date.now();
    const sessionTimestamp = session.date ? `${session.date}T12:00:00.000Z` : nowIso;
    let sessionXp = 0;
    let sessionCoins = 0;
    let sessionWisdomSparks = 0;
    let qCorrect = 0;
    let qPartial = 0;
    let qMissed = 0;
    let personalCorrectCount = 0;
    let hasPersonalActivity = false;
    const touchedTopicIds = new Set<string>();
    const reviewedTopicIds = new Set<string>();
    const reviewedVerseIds = new Set<string>();

    const newQRecords: QuizQuestionRecord[] = [];
    session.questions.forEach((q, idx) => {
      totalQuestions += 1;
      const isPersonalQ = q.itemType === 'bible' || q.itemType === 'book';
      if (isPersonalQ) hasPersonalActivity = true;

      if (q.result === 'correct') {
        qCorrect += 1;
        totalCorrect += 1;
        if (isPersonalQ) {
          sessionXp += 3;
          sessionCoins += 1;
          personalCorrectCount += 1;
        } else {
          sessionXp += 4;
          sessionCoins += qCorrect % 2 === 0 ? 2 : 1;
        }
      } else if (q.result === 'partial') {
        qPartial += 1;
        sessionXp += 2;
      } else {
        qMissed += 1;
        sessionXp += 1;
      }
      if (q.itemType === 'topic' && allTopics.some((t) => t.id === q.itemId)) {
        touchedTopicIds.add(q.itemId);
      }
      newQRecords.push({
        id: `q-${stamp}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        sessionId: session.sessionId,
        timestamp: sessionTimestamp,
        itemType: q.itemType,
        itemId: q.itemId,
        question: q.question,
        userAnswerSummary: q.userAnswerSummary,
        result: q.result,
        idealAnswer: q.idealAnswer,
        tip: q.tip,
        source: 'gemini',
      });
    });

    if (personalCorrectCount >= 2) {
      sessionWisdomSparks += Math.floor(personalCorrectCount / 2);
    }

    if (session.questions.length >= 3) {
      sessionXp += 6;
      sessionCoins += 3;
    }

    if (newQRecords.length > 0) {
      nextQuestionHistory = [...newQRecords.reverse(), ...nextQuestionHistory].slice(0, 200);
      logs.push(
        `Session (${qCorrect}/${session.questions.length} gewusst): ${session.sessionSummary ?? session.sessionId}`
      );
    }

    // Explicit reviews
    for (const r of session.reviews) {
      if (r.itemType === 'topic' && allTopics.some((t) => t.id === r.itemId)) {
        const prevProg = ensureTopicProgressInState({ ...working, topicProgress: nextTopicProgress }, r.itemId);
        nextTopicProgress[r.itemId] = { ...prevProg, ...calculateNextReview(prevProg, r.quality) };
        reviewedTopicIds.add(r.itemId);
        touchedTopicIds.add(r.itemId);
        if (session.questions.length === 0) {
          const rXp = r.quality >= 4 ? 20 : r.quality === 3 ? 14 : 8;
          sessionXp += rXp;
          sessionCoins += Math.round(rXp * 0.45);
        }
        logs.push(`Thema ${r.itemId} (${r.quality}/5): ${r.summary}`);
      } else if (r.itemType === 'bible') {
        const idx = nextBibleVerses.findIndex((v) => v.id === r.itemId);
        if (idx !== -1) {
          hasPersonalActivity = true;
          nextBibleVerses[idx] = {
            ...nextBibleVerses[idx],
            ...calculateVerseReview(nextBibleVerses[idx], r.quality),
          };
          reviewedVerseIds.add(r.itemId);
          if (session.questions.length === 0) {
            const rXp = r.quality >= 4 ? 12 : 8;
            sessionXp += rXp;
            sessionCoins += Math.round(rXp * 0.45);
            sessionWisdomSparks += 1;
          }
          logs.push(`Bibelvers ${nextBibleVerses[idx].reference} (${r.quality}/5)`);
        }
      } else if (r.itemType === 'book') {
        hasPersonalActivity = true;
        if (session.questions.length === 0) {
          sessionXp += 12;
          sessionCoins += 5;
          sessionWisdomSparks += 1;
        }
        logs.push(`Buch-Review: ${r.summary}`);
      }
    }

    // Auto-derive SM-2 review for topics/verses in questions[] not explicitly in reviews[]
    const topicQuestionScores = new Map<string, number[]>();
    const verseQuestionScores = new Map<string, number[]>();
    for (const q of session.questions) {
      const score = q.result === 'correct' ? 5 : q.result === 'partial' ? 3 : 2;
      if (q.itemType === 'topic' && allTopics.some((t) => t.id === q.itemId) && !reviewedTopicIds.has(q.itemId)) {
        const arr = topicQuestionScores.get(q.itemId) ?? [];
        arr.push(score);
        topicQuestionScores.set(q.itemId, arr);
      } else if (q.itemType === 'bible' && !reviewedVerseIds.has(q.itemId)) {
        const arr = verseQuestionScores.get(q.itemId) ?? [];
        arr.push(score);
        verseQuestionScores.set(q.itemId, arr);
      }
    }

    for (const [tid, scores] of topicQuestionScores.entries()) {
      const avg = Math.max(1, Math.min(5, Math.round(scores.reduce((a, b) => a + b, 0) / scores.length))) as
        | 1
        | 2
        | 3
        | 4
        | 5;
      const prevProg = ensureTopicProgressInState({ ...working, topicProgress: nextTopicProgress }, tid);
      nextTopicProgress[tid] = { ...prevProg, ...calculateNextReview(prevProg, avg) };
      touchedTopicIds.add(tid);
    }

    for (const [vid, scores] of verseQuestionScores.entries()) {
      const idx = nextBibleVerses.findIndex((v) => v.id === vid);
      if (idx !== -1) {
        const avg = Math.max(1, Math.min(5, Math.round(scores.reduce((a, b) => a + b, 0) / scores.length))) as
          | 1
          | 2
          | 3
          | 4
          | 5;
        nextBibleVerses[idx] = {
          ...nextBibleVerses[idx],
          ...calculateVerseReview(nextBibleVerses[idx], avg),
        };
      }
    }

    // Completed Lernziele
    for (const lz of session.completedLernziele) {
      const topic = allTopics.find((t) => t.id === lz.topicId);
      if (!topic || lz.index < 0 || lz.index >= topic.lernziele.length) continue;
      const prevProg = ensureTopicProgressInState({ ...working, topicProgress: nextTopicProgress }, lz.topicId);
      if (!prevProg.completedLernziele.includes(lz.index)) {
        nextTopicProgress[lz.topicId] = {
          ...prevProg,
          status: prevProg.status === 'unexplored' ? 'exploring' : prevProg.status,
          completedLernziele: [...prevProg.completedLernziele, lz.index],
          mastery: Math.min(100, prevProg.mastery + 4),
        };
        touchedTopicIds.add(lz.topicId);
        logs.push(`Lernziel abgehakt: ${topic.title} [${lz.index}]`);
      }
    }

    // Personal notes
    for (const noteItem of session.notes) {
      if (!allTopics.some((t) => t.id === noteItem.topicId)) continue;
      const prevProg = ensureTopicProgressInState({ ...working, topicProgress: nextTopicProgress }, noteItem.topicId);
      const stampedNote = `[Gemini ${session.date ?? todayStr}] ${noteItem.note}`;
      if (!prevProg.personalNotes.includes(noteItem.note)) {
        nextTopicProgress[noteItem.topicId] = {
          ...prevProg,
          personalNotes: prevProg.personalNotes.trim()
            ? `${prevProg.personalNotes.trim()}\n${stampedNote}`
            : stampedNote,
        };
        touchedTopicIds.add(noteItem.topicId);
      }
    }

    // New Pendenzen
    for (const np of session.newPendenzen) {
      const duplicate = nextPendenzen.some(
        (p) => p.title.toLowerCase() === np.title.toLowerCase() && p.dueDate === np.dueDate
      );
      if (!duplicate) {
        nextPendenzen = [
          {
            id: `pend-gem-${stamp}-${Math.random().toString(36).slice(2, 6)}`,
            title: np.title,
            category: np.category,
            kindLabel: np.kindLabel,
            dueDate: np.dueDate,
            dueTime: np.dueTime,
            estimatedMinutes: np.estimatedMinutes,
            subjectId: 'ph-nms',
            notes: np.notes,
            status: 'todo',
            createdAt: nowIso,
            completedAt: null,
          },
          ...nextPendenzen,
        ];
        logs.push(`Neue Pendenz: ${np.title}`);
      }
    }

    // Completed Pendenzen
    for (const needleRaw of session.completedPendenzen) {
      const needle = needleRaw.toLowerCase();
      const idx = nextPendenzen.findIndex(
        (p) =>
          p.status !== 'done' &&
          (p.id.toLowerCase() === needle ||
            p.title.toLowerCase().includes(needle) ||
            needle.includes(p.title.toLowerCase()))
      );
      if (idx !== -1) {
        const completedItem = nextPendenzen[idx];
        nextPendenzen[idx] = {
          ...completedItem,
          status: 'done',
          completedAt: nowIso,
        };
        const reward = computePendenzReward(completedItem);
        sessionXp += reward.xp;
        sessionCoins += reward.coins;
        logs.push(`Pendenz erledigt: ${completedItem.title}`);
      }
    }

    if (sessionXp === 0) {
      sessionXp = 10;
      sessionCoins = 4;
    }

    // Progress daily quests if relevant
    const hasTopicActivity = touchedTopicIds.size > 0;
    const hasBibleActivity =
      reviewedVerseIds.size > 0 || session.questions.some((q) => q.itemType === 'bible');
    if (hasBibleActivity) hasPersonalActivity = true;

    nextQuests = nextQuests.map((q) => {
      if (q.completed) return q;
      const shouldTick =
        (q.id === 'quest-active-recall' && hasTopicActivity) ||
        (q.id === 'quest-pendenz-or-bible' && (hasBibleActivity || session.completedPendenzen.length > 0));
      if (!shouldTick) return q;
      const nextProg = Math.min(q.target, q.progress + 1);
      const nowDone = nextProg >= q.target;
      if (nowDone) {
        sessionXp += q.xpReward;
        sessionCoins += Math.round(q.xpReward * 0.45);
      }
      return { ...q, progress: nextProg, completed: nowDone };
    });

    totalXpEarned += sessionXp;
    totalCoinsEarned += sessionCoins;
    const prevTracker: DailyActionTracker =
      working.profile.dailyActionTracker?.date === todayStr
        ? working.profile.dailyActionTracker
        : {
            date: todayStr,
            workflowSteps: 0,
            pendenzenDone: 0,
            arenaDone: 0,
            personalDone: 0,
            chestCharge: 0,
          };
    const nextTracker: DailyActionTracker = {
      ...prevTracker,
      pendenzenDone: prevTracker.pendenzenDone + session.completedPendenzen.length,
      arenaDone: prevTracker.arenaDone + (touchedTopicIds.size > 0 || session.questions.length > 0 ? 1 : 0),
      personalDone: prevTracker.personalDone + (hasPersonalActivity ? 1 : 0),
      chestCharge:
        prevTracker.chestCharge +
        (session.questions.length > 0 || session.reviews.length > 0 || session.completedPendenzen.length > 0
          ? 1
          : 0),
    };

    working = {
      ...working,
      profile: {
        ...working.profile,
        wisdomSparks: (working.profile.wisdomSparks ?? 0) + sessionWisdomSparks,
        lastPersonalActivityDate: hasPersonalActivity
          ? todayStr
          : working.profile.lastPersonalActivityDate,
        dailyActionTracker: nextTracker,
      },
    };

    const summaryLabel =
      session.sessionSummary ||
      (session.questions.length > 0
        ? `Gemini-Abfrage (${qCorrect}/${session.questions.length} gewusst)`
        : 'Gemini-Coach Session');

    const sessionRecord: GeminiSessionRecord = {
      sessionId: session.sessionId,
      timestamp: sessionTimestamp,
      sourceDocName,
      summary: summaryLabel,
      totalQuestions: session.questions.length,
      correctCount: qCorrect,
      partialCount: qPartial,
      missedCount: qMissed,
      xpEarned: sessionXp,
      coinsEarned: sessionCoins,
      topicIds: Array.from(touchedTopicIds),
    };

    nextGeminiSessions = [sessionRecord, ...nextGeminiSessions].slice(0, 50);
    nextProcessedIds = [...nextProcessedIds, session.sessionId].slice(-250);
    nextActivityLog = [
      {
        id: `act-gem-${stamp}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: nowIso,
        type: 'voice' as const,
        label: summaryLabel,
        xpEarned: sessionXp,
      },
      ...nextActivityLog,
    ].slice(0, 40);
  }

  const nextXp = working.profile.xp + totalXpEarned;
  const nextCoins = (working.profile.coins ?? 0) + totalCoinsEarned;
  const newLevelInfo = getLevelInfo(nextXp);
  const leveledUp = newLevelInfo.level > oldLevel ? newLevelInfo.level : undefined;

  const nextState: LearningState = {
    ...working,
    topicProgress: nextTopicProgress,
    bibleVerses: nextBibleVerses,
    pendenzen: nextPendenzen,
    updatedAt: nowIso,
    profile: {
      ...working.profile,
      xp: nextXp,
      coins: nextCoins,
      level: newLevelInfo.level,
      streakDays: Math.max(1, working.profile.streakDays ?? 0),
      lastActiveDate: todayStr,
      dailyQuests: nextQuests,
      activityLog: nextActivityLog,
      questionHistory: nextQuestionHistory,
      geminiSessions: nextGeminiSessions,
      processedGeminiSessionIds: nextProcessedIds,
    },
  };

  return {
    nextState,
    importedSessions: pending.length,
    totalQuestions,
    correctCount: totalCorrect,
    xpEarned: totalXpEarned,
    coinsEarned: totalCoinsEarned,
    leveledUp,
    logs,
  };
}

function migrateStateToV2(parsed: LearningState): LearningState {
  const todayStr = new Date().toISOString().slice(0, 10);
  const currentVersion = parsed.stateVersion ?? 1;

  if (currentVersion < CURRENT_STATE_VERSION) {
    // One-time v2 reset: clear unearned starter XP/coins/progress & install real deadlines/subjects
    const { quests, date } = buildDefaultDailyQuests(todayStr);
    const customNonLegacyPendenzen = (Array.isArray(parsed.pendenzen) ? parsed.pendenzen : []).filter(
      (p) => !LEGACY_STARTER_PENDENZ_IDS.includes(p.id)
    );
    const starterPendenzen = buildStarterPendenzen();
    const starterIds = new Set(starterPendenzen.map((p) => p.id));
    const mergedPendenzen = [
      ...starterPendenzen,
      ...customNonLegacyPendenzen.filter((p) => !starterIds.has(p.id)),
    ];

    const existingSubjs = Array.isArray(parsed.profile?.customSubjects)
      ? parsed.profile.customSubjects
      : [];
    const existingSubjIds = new Set(existingSubjs.map((s) => s.id));
    const mergedSubjects = [
      ...existingSubjs,
      ...STARTER_CUSTOM_SUBJECTS.filter((s) => !existingSubjIds.has(s.id)),
    ];

    const existingCustomTopics = Array.isArray(parsed.profile?.customTopics)
      ? parsed.profile.customTopics
      : [];
    const existingTopicIds = new Set(existingCustomTopics.map((t) => t.id));
    const mergedCustomTopics = [
      ...existingCustomTopics,
      ...STARTER_CUSTOM_TOPICS.filter((t) => !existingTopicIds.has(t.id)),
    ];

    const resetVerses = (Array.isArray(parsed.bibleVerses) ? parsed.bibleVerses : []).map((v) => ({
      ...v,
      mastery: 0,
      intervalDays: 1,
      easeFactor: 2.5,
      repetitions: 0,
      lastReviewedAt: null,
      streak: 0,
    }));

    const resetBooks = (Array.isArray(parsed.books) ? parsed.books : []).map((b) => ({
      ...b,
      lastReviewedAt: null,
      facts: (b.facts ?? []).map((f) => ({ ...f, mastered: false })),
    }));

    return {
      stateVersion: CURRENT_STATE_VERSION,
      profile: {
        xp: 0,
        coins: 0,
        level: 1,
        streakDays: 0,
        lastActiveDate: todayStr,
        soundEnabled: parsed.profile?.soundEnabled ?? true,
        geminiLinks: normalizeGeminiLinks(parsed.profile?.geminiLinks),
        dailyQuests: quests,
        questsDate: date,
        customSubjects: mergedSubjects,
        customTopics: mergedCustomTopics,
        customCurveballs: Array.isArray(parsed.profile?.customCurveballs)
          ? parsed.profile.customCurveballs
          : [],
        customBossQuestions: Array.isArray(parsed.profile?.customBossQuestions)
          ? parsed.profile.customBossQuestions
          : [],
        bossTrophies: [],
        activityLog: [],
        questionHistory: [],
        geminiSessions: [],
        processedGeminiSessionIds: [],
        claimedRewardIds: [],
        resourceLinks:
          parsed.profile?.resourceLinks && typeof parsed.profile.resourceLinks === 'object'
            ? parsed.profile.resourceLinks
            : {},
        unlockedWorldItems: [],
        subjectExamConfigs: { ...DEFAULT_SUBJECT_EXAM_CONFIGS },
        bossHistory: [],
        heroClass: null,
        focusRealm: 'both',
        unlockedSkillIds: [],
        claimedMilestoneIds: [],
        claimedAchievementIds: [],
        claimedSubjectMilestoneIds: [],
        wisdomSparks: 0,
        dailyReviewCounts: {},
        bonusSkillPoints: 0,
        spentSkillPoints: 0,
        startedQuestIds: {},
        realLifeVouchers: [],
        redeemedVoucherHistory: [],
        customRealLifeRewards: [],
        realLifePurchaseLog: [],
        dailyActionTracker: {
          date: todayStr,
          workflowSteps: 0,
          pendenzenDone: 0,
          arenaDone: 0,
          personalDone: 0,
          chestCharge: 0,
        },
        claimedBountyDates: [],
        claimedChestDates: [],
        claimedDiscoveryDates: [],
        dailyShopCoupon: null,
        surpriseEventsCompleted: 0,
        activeRewardTimer: null,
      },
      topicProgress: {},
      bibleVerses: resetVerses.length > 0 ? resetVerses : createInitialLearningState().bibleVerses,
      books: resetBooks.length > 0 ? resetBooks : createInitialLearningState().books,
      pendenzen: mergedPendenzen,
      updatedAt: new Date().toISOString(),
    };
  }

  // Refresh daily quests & streak if a new day started
  if (parsed.profile.questsDate !== todayStr) {
    const { quests, date } = buildDefaultDailyQuests(todayStr);
    const lastDate = parsed.profile.lastActiveDate;
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    let streakDays =
      (parsed.profile.streakDays ?? 0) === 0
        ? 0
        : lastDate === todayStr || lastDate === yesterdayStr
        ? parsed.profile.streakDays
        : 0;
    if (streakDays === 0 && (parsed.profile.streakDays ?? 0) > 0 && (parsed.profile.streakFreezes ?? 0) > 0) {
      streakDays = parsed.profile.streakDays;
      parsed.profile.streakFreezes = Math.max(0, (parsed.profile.streakFreezes ?? 1) - 1);
    }
    parsed.profile.dailyQuests = quests;
    parsed.profile.questsDate = date;
    parsed.profile.streakDays = streakDays;
    parsed.profile.lastActiveDate = todayStr;
  }

  if (!Array.isArray(parsed.pendenzen)) {
    parsed.pendenzen = buildStarterPendenzen();
  }
  if (!parsed.updatedAt) {
    parsed.updatedAt = parsed.profile?.activityLog?.[0]?.timestamp ?? new Date().toISOString();
  }

  parsed.stateVersion = CURRENT_STATE_VERSION;
  parsed.profile.geminiLinks = normalizeGeminiLinks(parsed.profile?.geminiLinks);
  if (!Array.isArray(parsed.profile.customBossQuestions)) {
    parsed.profile.customBossQuestions = [];
  }
  if (typeof parsed.profile.coins !== 'number') {
    parsed.profile.coins = 0;
  }
  if (!Array.isArray(parsed.profile.questionHistory)) {
    parsed.profile.questionHistory = [];
  }
  if (!Array.isArray(parsed.profile.geminiSessions)) {
    parsed.profile.geminiSessions = [];
  }
  if (!Array.isArray(parsed.profile.processedGeminiSessionIds)) {
    parsed.profile.processedGeminiSessionIds = [];
  }
  if (!Array.isArray(parsed.profile.claimedRewardIds)) {
    parsed.profile.claimedRewardIds = [];
  }
  if (!parsed.profile.resourceLinks || typeof parsed.profile.resourceLinks !== 'object') {
    parsed.profile.resourceLinks = {};
  }
  if (!Array.isArray(parsed.profile.unlockedWorldItems)) {
    parsed.profile.unlockedWorldItems = [];
  }

  // Non-destructively append new starter subjects & topics (e.g. Bildungssoziologie)
  const existingSubjIds = new Set((parsed.profile.customSubjects ?? []).map((s) => s.id));
  const missingSubjs = STARTER_CUSTOM_SUBJECTS.filter((s) => !existingSubjIds.has(s.id));
  if (missingSubjs.length > 0) {
    parsed.profile.customSubjects = [...(parsed.profile.customSubjects ?? []), ...missingSubjs];
  }
  const existingTopicIds = new Set((parsed.profile.customTopics ?? []).map((t) => t.id));
  const missingTopics = STARTER_CUSTOM_TOPICS.filter((t) => !existingTopicIds.has(t.id));
  if (missingTopics.length > 0) {
    parsed.profile.customTopics = [...(parsed.profile.customTopics ?? []), ...missingTopics];
  }

  parsed.profile.subjectExamConfigs = {
    ...DEFAULT_SUBJECT_EXAM_CONFIGS,
    ...(parsed.profile.subjectExamConfigs ?? {}),
  };
  if (!Array.isArray(parsed.profile.bossHistory)) {
    parsed.profile.bossHistory = (parsed.profile.bossTrophies ?? []).map((tr) => ({
      id: tr.id,
      title: tr.title,
      subjectId: 'ph-nms',
      topicIds: [],
      score: tr.score,
      total: tr.total,
      ratio: tr.total > 0 ? tr.score / tr.total : 0,
      passed: tr.total > 0 ? tr.score / tr.total >= 0.6 : false,
      timestamp: tr.earnedAt,
    }));
  }
  if (parsed.profile.heroClass === undefined) {
    parsed.profile.heroClass = null;
  }
  if (!parsed.profile.focusRealm) {
    parsed.profile.focusRealm = 'both';
  }
  if (parsed.profile.themeMode) {
    parsed.profile.themeMode = normalizeThemeMode(parsed.profile.themeMode);
  }
  if (parsed.profile.equippedKnightGear && typeof parsed.profile.equippedKnightGear === 'object') {
    parsed.profile.equippedKnightGear = resolveEquippedKnightGear(parsed.profile);
  }
  if (parsed.profile.activeProfileFrame) {
    parsed.profile.activeProfileFrame = normalizeProfileFrame(parsed.profile.activeProfileFrame);
  }
  if (parsed.profile.activeHeaderCrest) {
    parsed.profile.activeHeaderCrest = normalizeHeaderCrest(parsed.profile.activeHeaderCrest);
  }
  if (parsed.profile.activeIslandWeather) {
    parsed.profile.activeIslandWeather = normalizeIslandWeather(parsed.profile.activeIslandWeather);
  }
  if (!Array.isArray(parsed.profile.unlockedSkillIds)) {
    parsed.profile.unlockedSkillIds = [];
  }
  if (!Array.isArray(parsed.profile.claimedMilestoneIds)) {
    parsed.profile.claimedMilestoneIds = [];
  }
  if (!Array.isArray(parsed.profile.claimedAchievementIds)) {
    parsed.profile.claimedAchievementIds = Array.from(
      new Set(
        (parsed.profile.claimedMilestoneIds ?? []).map(
          (id) => LEGACY_MILESTONE_TO_ACHIEVEMENT_ID[id] ?? id
        )
      )
    );
  }
  if (!Array.isArray(parsed.profile.claimedSubjectMilestoneIds)) {
    parsed.profile.claimedSubjectMilestoneIds = [];
  }
  if (typeof parsed.profile.wisdomSparks !== 'number') {
    parsed.profile.wisdomSparks = 0;
  }
  if (!parsed.profile.dailyReviewCounts || typeof parsed.profile.dailyReviewCounts !== 'object') {
    parsed.profile.dailyReviewCounts = {};
  }
  if (typeof parsed.profile.bonusSkillPoints !== 'number') {
    parsed.profile.bonusSkillPoints = 0;
  }
  if (typeof parsed.profile.spentSkillPoints !== 'number') {
    parsed.profile.spentSkillPoints = 0;
  }
  if (!parsed.profile.startedQuestIds || typeof parsed.profile.startedQuestIds !== 'object') {
    parsed.profile.startedQuestIds = {};
  }
  if (!Array.isArray(parsed.profile.realLifeVouchers)) {
    parsed.profile.realLifeVouchers = [];
  }
  if (!Array.isArray(parsed.profile.redeemedVoucherHistory)) {
    parsed.profile.redeemedVoucherHistory = [];
  }
  if (!Array.isArray(parsed.profile.customRealLifeRewards)) {
    parsed.profile.customRealLifeRewards = [];
  }
  if (!Array.isArray(parsed.profile.realLifePurchaseLog)) {
    parsed.profile.realLifePurchaseLog = [];
  }
  if (!parsed.profile.dailyActionTracker || parsed.profile.dailyActionTracker.date !== todayStr) {
    parsed.profile.dailyActionTracker = {
      date: todayStr,
      workflowSteps: 0,
      pendenzenDone: 0,
      arenaDone: 0,
      personalDone: 0,
      chestCharge: 0,
    };
  }
  if (!Array.isArray(parsed.profile.claimedBountyDates)) {
    parsed.profile.claimedBountyDates = [];
  }
  if (!Array.isArray(parsed.profile.claimedChestDates)) {
    parsed.profile.claimedChestDates = [];
  }
  if (!Array.isArray(parsed.profile.claimedDiscoveryDates)) {
    parsed.profile.claimedDiscoveryDates = [];
  }
  if (parsed.profile.dailyShopCoupon === undefined) {
    parsed.profile.dailyShopCoupon = null;
  }
  if (typeof parsed.profile.surpriseEventsCompleted !== 'number') {
    parsed.profile.surpriseEventsCompleted = 0;
  }
  if (parsed.profile.activeRewardTimer === undefined) {
    parsed.profile.activeRewardTimer = null;
  }
  if (!parsed.profile.claimedRewardGrants || typeof parsed.profile.claimedRewardGrants !== 'object') {
    parsed.profile.claimedRewardGrants = {};
  }
  if (typeof parsed.profile.streakFreezes !== 'number') {
    parsed.profile.streakFreezes = 1;
  }
  if (!parsed.profile.dailyCombo || parsed.profile.dailyCombo.date !== todayStr) {
    parsed.profile.dailyCombo = { date: todayStr, count: 0 };
  }
  if (typeof parsed.profile.focusSprintsCompleted !== 'number') {
    parsed.profile.focusSprintsCompleted = 0;
  }
  if (parsed.profile.activeFocusSprint === undefined) {
    parsed.profile.activeFocusSprint = null;
  }
  if (!Array.isArray(parsed.profile.claimedWeeklyChallengeKeys)) {
    parsed.profile.claimedWeeklyChallengeKeys = [];
  }
  if (typeof parsed.profile.fynnBondXp !== 'number') {
    parsed.profile.fynnBondXp = 0;
  }
  parsed.profile.islandFarm = normalizeIslandFarm(
    parsed.profile.islandFarm,
    parsed.profile.unlockedWorldItems ?? []
  );
  parsed.profile.level = getLevelInfo(parsed.profile.xp ?? 0).level;

  return parsed;
}

function loadStoredState(): LearningState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialLearningState();
    }
    const parsed = JSON.parse(raw) as LearningState;
    return migrateStateToV2(parsed);
  } catch {
    return createInitialLearningState();
  }
}

function initDriveConfigWithUrl(): DriveSyncConfig {
  const stored = loadDriveConfig();
  const urlClientId = extractClientIdFromUrl();
  if (urlClientId && urlClientId !== stored.clientId) {
    const next: DriveSyncConfig = {
      ...stored,
      clientId: urlClientId,
      fileId: undefined,
      userEmail: undefined,
      lastSyncedAt: undefined,
      autoConnect: false,
    };
    saveDriveConfig(next);
    return next;
  }
  return stored;
}

function detectInitialDemoScenario(): DemoScenarioId | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const val = params.get('demo')?.toLowerCase();
  if (!val) return null;
  if (val === 'fresh' || val === 'day1') return 'fresh';
  if (val === 'endgame' || val === 'late') return 'endgame';
  if (val === '1' || val === 'true' || val === 'midgame' || val === 'mid') return 'midgame';
  return null;
}

export const LearningProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialDemo = useMemo(() => detectInitialDemoScenario(), []);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(Boolean(initialDemo));
  const [demoScenario, setDemoScenario] = useState<DemoScenarioId>(initialDemo ?? 'midgame');
  const [demoDayOffset, setDemoDayOffset] = useState<number>(0);
  const realStateBackupRef = useRef<LearningState | null>(initialDemo ? loadStoredState() : null);
  const isDemoModeRef = useRef<boolean>(Boolean(initialDemo));
  isDemoModeRef.current = isDemoMode;

  const [state, setState] = useState<LearningState>(() =>
    initialDemo ? buildDemoState(initialDemo, 0) : loadStoredState()
  );
  const [toasts, setToasts] = useState<XpToast[]>([]);
  const [driveConfig, setDriveConfig] = useState<DriveSyncConfig>(initDriveConfigWithUrl);
  const [driveStatus, setDriveStatus] = useState<DriveSyncStatus>(() => {
    const cfg = loadDriveConfig();
    if (!cfg.clientId) return 'unconfigured';
    if (loadDriveSession(cfg.clientId)) return 'syncing';
    return cfg.autoConnect ? 'auth_required' : 'disconnected';
  });
  const [hasPendingChanges, setHasPendingChanges] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;

  const allTopicsRef = useRef<TopicRegion[]>([
    ...LINGUISTIK_TOPICS,
    ...(state.profile.customTopics ?? []),
  ]);
  allTopicsRef.current = [...LINGUISTIK_TOPICS, ...(state.profile.customTopics ?? [])];

  const configRef = useRef(driveConfig);
  configRef.current = driveConfig;

  const hasPendingRef = useRef(hasPendingChanges);
  hasPendingRef.current = hasPendingChanges;

  const tokenRef = useRef<string | null>(loadDriveSession(driveConfig.clientId)?.accessToken ?? null);
  const initialUpdatedAtRef = useRef<string | undefined>(state.updatedAt);
  const lastRemoteAppliedAtRef = useRef<string | undefined>(undefined);
  const syncInFlightRef = useRef(false);
  const lastSyncAttemptAtRef = useRef(0);

  const updateDriveConfig = useCallback((patch: Partial<DriveSyncConfig>) => {
    setDriveConfig((prev) => {
      const next = { ...prev, ...patch };
      configRef.current = next;
      saveDriveConfig(next);
      return next;
    });
  }, []);

  const mutateState = useCallback(
    (updater: LearningState | ((prev: LearningState) => LearningState)) => {
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (next === prev) return prev;
        let nowIso = new Date().toISOString();
        if (nowIso === prev.updatedAt) {
          const bumpedMs = Date.parse(nowIso) + 1;
          nowIso = new Date(Number.isNaN(bumpedMs) ? Date.now() + 1 : bumpedMs).toISOString();
        }
        const updated: LearningState = {
          ...next,
          updatedAt: nowIso,
        };
        if (!isDemoModeRef.current) {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
          } catch {
            // ignore quota errors
          }
        }
        return updated;
      });
    },
    []
  );

  useEffect(() => {
    if (isDemoModeRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const handleSyncError = useCallback((err: unknown) => {
    if (err instanceof DriveAuthError) {
      clearDriveSession();
      tokenRef.current = null;
      setDriveStatus('auth_required');
      setDriveError(err.message);
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setDriveStatus('offline');
      setDriveError('Offline – Änderungen werden lokal gespeichert und später synchronisiert.');
      return;
    }
    setDriveStatus('error');
    setDriveError(err instanceof Error ? err.message : 'Google Drive Sync fehlgeschlagen.');
  }, []);

  const pushToast = useCallback(
    (
      amount: number,
      label: string,
      leveledUp?: number,
      coins?: number,
      wisdomSparks?: number,
      skillPoints?: number,
      extra?: { isCrit?: boolean; comboCount?: number; streakShields?: number }
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      if (leveledUp) {
        soundFx.playLevelUp(stateRef.current.profile.soundEnabled);
      } else if (extra?.isCrit) {
        soundFx.playCrit(stateRef.current.profile.soundEnabled);
      } else if (coins && coins > 0) {
        soundFx.playCoin(stateRef.current.profile.soundEnabled);
      }
      setToasts((prev) => [
        ...prev.slice(-3),
        {
          id,
          amount,
          coins,
          wisdomSparks,
          skillPoints,
          streakShields: extra?.streakShields,
          isCrit: extra?.isCrit,
          comboCount: extra?.comboCount,
          label,
          leveledUp,
        },
      ]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4400);
    },
    []
  );

  const refreshStatusDocIfEnabled = useCallback(
    async (token: string, snapshotState: LearningState) => {
      const cfg = configRef.current;
      if (!cfg.syncStatusDoc) return;
      try {
        const topicsForSnapshot = [
          ...LINGUISTIK_TOPICS,
          ...(snapshotState.profile.customTopics ?? []),
        ];
        const html = buildProgressSnapshotHtml(snapshotState, topicsForSnapshot);
        const doc = await upsertStatusDoc(token, html, cfg.statusDocId);
        updateDriveConfig({
          statusDocId: doc.id,
          statusDocUrl: doc.webViewLink,
          lastStatusDocSyncedAt: new Date().toISOString(),
        });
      } catch {
        // Keep primary JSON sync resilient even if status doc update hits a transient error
      }
    },
    [updateDriveConfig]
  );

  const ensureInboxDocIfEnabled = useCallback(
    async (token: string): Promise<{ id: string; webViewLink: string } | null> => {
      const cfg = configRef.current;
      try {
        if (cfg.syncStatusDoc) {
          const doc = await ensureInboxDoc(token, cfg.inboxDocId);
          updateDriveConfig({
            inboxDocId: doc.id,
            inboxDocUrl: doc.webViewLink,
          });
          return doc;
        }
        if (cfg.inboxDocId) {
          return {
            id: cfg.inboxDocId,
            webViewLink:
              cfg.inboxDocUrl || `https://docs.google.com/document/d/${cfg.inboxDocId}/edit`,
          };
        }
        const existing = await findInboxDoc(token).catch(() => null);
        if (existing) {
          updateDriveConfig({
            inboxDocId: existing.id,
            inboxDocUrl: existing.webViewLink,
          });
          return { id: existing.id, webViewLink: existing.webViewLink };
        }
        return null;
      } catch {
        return null;
      }
    },
    [updateDriveConfig]
  );

  const syncGeminiInboxWithToken = useCallback(
    async (
      token: string,
      workingState: LearningState
    ): Promise<{ updatedState: LearningState; importedCount: number }> => {
      const inboxDoc = await ensureInboxDocIfEnabled(token);
      const externalDocs = await findExternalGeminiLogDocs(token).catch(() => []);

      const docsToCheck: Array<{ id: string; name: string }> = [];
      const seenIds = new Set<string>();
      if (inboxDoc) {
        seenIds.add(inboxDoc.id);
        docsToCheck.push({ id: inboxDoc.id, name: 'LernAtlas – Gemini Inbox' });
      }
      for (const ext of externalDocs) {
        if (!seenIds.has(ext.id)) {
          seenIds.add(ext.id);
          docsToCheck.push({ id: ext.id, name: ext.name });
        }
      }

      const processedSet = new Set(workingState.profile.processedGeminiSessionIds ?? []);
      const wrappedToImport: Array<{ session: ImportedSessionSummary; sourceDocName: string }> = [];

      for (const doc of docsToCheck) {
        const text = await exportGoogleDocAsText(token, doc.id).catch(() => '');
        if (!text.trim()) continue;
        const parsedSessions = parseGeminiSyncLogs(text);
        for (const sess of parsedSessions) {
          if (!processedSet.has(sess.sessionId)) {
            processedSet.add(sess.sessionId);
            wrappedToImport.push({ session: sess, sourceDocName: doc.name });
          }
        }
      }

      if (wrappedToImport.length === 0) {
        updateDriveConfig({
          lastInboxCheckedAt: new Date().toISOString(),
          lastInboxImportCount: 0,
        });
        return { updatedState: workingState, importedCount: 0 };
      }

      const result = applyGeminiSessionsToState(
        workingState,
        wrappedToImport,
        allTopicsRef.current
      );

      updateDriveConfig({
        lastInboxCheckedAt: new Date().toISOString(),
        lastInboxImportCount: result.importedSessions,
      });

      if (result.importedSessions > 0) {
        soundFx.playCorrect(result.nextState.profile.soundEnabled);
        const toastLabel =
          result.totalQuestions > 0
            ? `Gemini-Sync: ${result.correctCount}/${result.totalQuestions} Fragen gewusst`
            : `Gemini-Sync: ${result.importedSessions} Session${result.importedSessions === 1 ? '' : 's'} geladen`;
        pushToast(result.xpEarned, toastLabel, result.leveledUp, result.coinsEarned);
      }

      return { updatedState: result.nextState, importedCount: result.importedSessions };
    },
    [ensureInboxDocIfEnabled, pushToast, updateDriveConfig]
  );

  const pushExplicitStateWithToken = useCallback(
    async (token: string, targetState: LearningState, explicitFileId?: string) => {
      const cfg = configRef.current;
      const payload = prepareStateForDrive(targetState);
      const uploaded = await uploadSyncFile(token, payload, explicitFileId ?? cfg.fileId);
      const syncedAt = new Date().toISOString();
      updateDriveConfig({
        fileId: uploaded.id,
        lastSyncedAt: syncedAt,
        autoConnect: true,
      });
      await refreshStatusDocIfEnabled(token, payload);
      await ensureInboxDocIfEnabled(token);
      setHasPendingChanges(false);
      setDriveStatus('synced');
      setDriveError(null);
    },
    [ensureInboxDocIfEnabled, refreshStatusDocIfEnabled, updateDriveConfig]
  );

  const pushStateWithToken = useCallback(
    async (token: string, explicitFileId?: string) => {
      await pushExplicitStateWithToken(token, stateRef.current, explicitFileId);
    },
    [pushExplicitStateWithToken]
  );

  const runSmartSync = useCallback(
    async (token: string) => {
      if (syncInFlightRef.current) return;
      syncInFlightRef.current = true;
      lastSyncAttemptAtRef.current = Date.now();
      setDriveStatus('syncing');
      setDriveError(null);

      try {
        const cfg = configRef.current;
        let fileId = cfg.fileId;
        let remoteState: LearningState | null = null;

        if (fileId) {
          try {
            remoteState = await downloadSyncFile(token, fileId);
          } catch (err) {
            if (err instanceof Error && err.message === 'SYNC_FILE_NOT_FOUND') {
              fileId = undefined;
              updateDriveConfig({ fileId: undefined });
            } else {
              throw err;
            }
          }
        }

        if (!remoteState) {
          const found = await findSyncFile(token);
          if (found) {
            fileId = found.id;
            remoteState = await downloadSyncFile(token, found.id);
          }
        }

        if (!remoteState) {
          const { updatedState, importedCount } = await syncGeminiInboxWithToken(
            token,
            stateRef.current
          );
          if (importedCount > 0) {
            lastRemoteAppliedAtRef.current = updatedState.updatedAt;
            setState(updatedState);
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedState));
            } catch {
              // ignore quota errors
            }
          }
          await pushExplicitStateWithToken(token, updatedState, undefined);
          return;
        }

        const remoteVersion = remoteState.stateVersion ?? 1;
        const remoteTs = Date.parse(remoteState.updatedAt ?? '1970-01-01T00:00:00.000Z') || 0;
        const localTs = Date.parse(stateRef.current.updatedAt ?? '1970-01-01T00:00:00.000Z') || 0;

        if (remoteVersion < CURRENT_STATE_VERSION) {
          // Do not overwrite v2 fair-economy reset with legacy v1 Drive state
          await pushExplicitStateWithToken(token, stateRef.current, fileId);
        } else if (remoteTs > localTs && !hasPendingRef.current) {
          const merged = mergeRemoteState(remoteState, stateRef.current);
          const { updatedState, importedCount } = await syncGeminiInboxWithToken(token, merged);
          lastRemoteAppliedAtRef.current = updatedState.updatedAt;
          setState(updatedState);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedState));
          } catch {
            // ignore quota errors
          }

          if (importedCount > 0) {
            await pushExplicitStateWithToken(token, updatedState, fileId);
          } else {
            setHasPendingChanges(false);
            updateDriveConfig({
              fileId,
              lastSyncedAt: new Date().toISOString(),
              autoConnect: true,
            });
            if (cfg.syncStatusDoc && !cfg.statusDocId) {
              const existingDoc = await findStatusDoc(token).catch(() => null);
              if (existingDoc) {
                updateDriveConfig({
                  statusDocId: existingDoc.id,
                  statusDocUrl: existingDoc.webViewLink,
                });
              } else {
                await refreshStatusDocIfEnabled(token, updatedState);
              }
            }
            setDriveStatus('synced');
            setDriveError(null);
          }
        } else if (localTs > remoteTs || hasPendingRef.current) {
          const { updatedState, importedCount } = await syncGeminiInboxWithToken(
            token,
            stateRef.current
          );
          if (importedCount > 0) {
            lastRemoteAppliedAtRef.current = updatedState.updatedAt;
            setState(updatedState);
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedState));
            } catch {
              // ignore quota errors
            }
          }
          await pushExplicitStateWithToken(token, updatedState, fileId);
        } else {
          const { updatedState, importedCount } = await syncGeminiInboxWithToken(
            token,
            stateRef.current
          );
          if (importedCount > 0) {
            lastRemoteAppliedAtRef.current = updatedState.updatedAt;
            setState(updatedState);
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedState));
            } catch {
              // ignore quota errors
            }
            await pushExplicitStateWithToken(token, updatedState, fileId);
          } else {
            setHasPendingChanges(false);
            updateDriveConfig({
              fileId,
              lastSyncedAt: new Date().toISOString(),
              autoConnect: true,
            });
            if (cfg.syncStatusDoc && !cfg.statusDocId) {
              const existingDoc = await findStatusDoc(token).catch(() => null);
              if (existingDoc) {
                updateDriveConfig({
                  statusDocId: existingDoc.id,
                  statusDocUrl: existingDoc.webViewLink,
                });
              } else {
                await refreshStatusDocIfEnabled(token, updatedState);
              }
            }
            setDriveStatus('synced');
            setDriveError(null);
          }
        }
      } catch (err) {
        handleSyncError(err);
      } finally {
        syncInFlightRef.current = false;
      }
    },
    [
      handleSyncError,
      pushExplicitStateWithToken,
      refreshStatusDocIfEnabled,
      syncGeminiInboxWithToken,
      updateDriveConfig,
    ]
  );

  const ensureDriveToken = useCallback(
    async (promptMode: '' | 'consent' | 'select_account' = ''): Promise<string> => {
      if (!promptMode && tokenRef.current) {
        const cached = loadDriveSession(configRef.current.clientId);
        if (cached) return cached.accessToken;
        tokenRef.current = null;
      }
      const session = await requestDriveToken(configRef.current.clientId, promptMode);
      tokenRef.current = session.accessToken;
      return session.accessToken;
    },
    []
  );

  const connectDrive = useCallback(
    async (promptMode: '' | 'consent' | 'select_account' = '') => {
      if (!configRef.current.clientId) {
        setDriveStatus('unconfigured');
        setDriveError('Bitte zuerst eine Google OAuth Client-ID eintragen.');
        return;
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setDriveStatus('offline');
        setDriveError('Keine Internetverbindung.');
        return;
      }
      setDriveStatus('connecting');
      setDriveError(null);
      try {
        const session = await requestDriveToken(configRef.current.clientId, promptMode);
        tokenRef.current = session.accessToken;
        const email = await fetchDriveUserEmail(session.accessToken).catch(() => null);
        updateDriveConfig({
          ...(email ? { userEmail: email } : {}),
          autoConnect: true,
        });
        await runSmartSync(session.accessToken);
      } catch (err) {
        handleSyncError(err);
      }
    },
    [handleSyncError, runSmartSync, updateDriveConfig]
  );

  const disconnectDrive = useCallback(() => {
    clearDriveSession();
    tokenRef.current = null;
    updateDriveConfig({ autoConnect: false });
    setDriveStatus(configRef.current.clientId ? 'disconnected' : 'unconfigured');
    setDriveError(null);
  }, [updateDriveConfig]);

  const syncDriveNow = useCallback(async () => {
    if (!configRef.current.clientId) {
      setDriveStatus('unconfigured');
      return;
    }
    try {
      const token = await ensureDriveToken('');
      await runSmartSync(token);
    } catch (err) {
      handleSyncError(err);
    }
  }, [ensureDriveToken, handleSyncError, runSmartSync]);

  const syncStatusDocNow = useCallback(async () => {
    if (!configRef.current.clientId) return;
    setDriveStatus('syncing');
    setDriveError(null);
    try {
      const token = await ensureDriveToken('');
      const html = buildProgressSnapshotHtml(stateRef.current, allTopicsRef.current);
      const doc = await upsertStatusDoc(token, html, configRef.current.statusDocId);
      updateDriveConfig({
        statusDocId: doc.id,
        statusDocUrl: doc.webViewLink,
        lastStatusDocSyncedAt: new Date().toISOString(),
      });
      setDriveStatus('synced');
    } catch (err) {
      handleSyncError(err);
    }
  }, [ensureDriveToken, handleSyncError, updateDriveConfig]);

  const checkGeminiInboxNow = useCallback(async (): Promise<number> => {
    if (!configRef.current.clientId) return 0;
    if (syncInFlightRef.current) return 0;
    syncInFlightRef.current = true;
    setDriveStatus('syncing');
    setDriveError(null);
    try {
      const token = await ensureDriveToken('');
      const { updatedState, importedCount } = await syncGeminiInboxWithToken(
        token,
        stateRef.current
      );
      if (importedCount > 0) {
        lastRemoteAppliedAtRef.current = updatedState.updatedAt;
        setState(updatedState);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedState));
        } catch {
          // ignore quota errors
        }
        await pushExplicitStateWithToken(token, updatedState, configRef.current.fileId);
      } else {
        setDriveStatus('synced');
      }
      return importedCount;
    } catch (err) {
      handleSyncError(err);
      return 0;
    } finally {
      syncInFlightRef.current = false;
    }
  }, [ensureDriveToken, handleSyncError, pushExplicitStateWithToken, syncGeminiInboxWithToken]);

  const pullFromDrive = useCallback(async () => {
    if (!configRef.current.clientId) return;
    setDriveStatus('syncing');
    setDriveError(null);
    try {
      const token = await ensureDriveToken('');
      let fileId = configRef.current.fileId;
      if (!fileId) {
        const found = await findSyncFile(token);
        fileId = found?.id;
      }
      if (!fileId) {
        setDriveStatus('synced');
        setDriveError('Auf Google Drive wurde noch keine lernatlas-sync.json gefunden.');
        return;
      }
      const remote = await downloadSyncFile(token, fileId);
      const merged = mergeRemoteState(remote, stateRef.current);
      lastRemoteAppliedAtRef.current = merged.updatedAt;
      setState(merged);
      setHasPendingChanges(false);
      updateDriveConfig({ fileId, lastSyncedAt: new Date().toISOString(), autoConnect: true });
      setDriveStatus('synced');
    } catch (err) {
      handleSyncError(err);
    }
  }, [ensureDriveToken, handleSyncError, updateDriveConfig]);

  const pushToDrive = useCallback(async () => {
    if (!configRef.current.clientId) return;
    setDriveStatus('syncing');
    setDriveError(null);
    try {
      const token = await ensureDriveToken('');
      await pushStateWithToken(token);
    } catch (err) {
      handleSyncError(err);
    }
  }, [ensureDriveToken, handleSyncError, pushStateWithToken]);

  const setDriveClientId = useCallback(
    (rawClientId: string) => {
      const clean = rawClientId.trim();
      clearDriveSession();
      tokenRef.current = null;
      if (clean === configRef.current.clientId) return;
      updateDriveConfig({
        clientId: clean,
        fileId: undefined,
        statusDocId: undefined,
        statusDocUrl: undefined,
        lastStatusDocSyncedAt: undefined,
        inboxDocId: undefined,
        inboxDocUrl: undefined,
        lastInboxCheckedAt: undefined,
        lastInboxImportCount: undefined,
        userEmail: undefined,
        lastSyncedAt: undefined,
        autoConnect: false,
      });
      setDriveError(null);
      setDriveStatus(clean ? 'disconnected' : 'unconfigured');
    },
    [updateDriveConfig]
  );

  const setDriveSyncStatusDoc = useCallback(
    (enabled: boolean) => {
      updateDriveConfig({ syncStatusDoc: enabled });
    },
    [updateDriveConfig]
  );

  // Initial sync if a valid token is already in sessionStorage
  useEffect(() => {
    if (isDemoModeRef.current) return;
    if (tokenRef.current && configRef.current.clientId) {
      void runSmartSync(tokenRef.current);
    }
  }, [runSmartSync]);

  // Debounced auto-save to Google Drive when local state changes
  useEffect(() => {
    if (isDemoModeRef.current) return;
    if (!state.updatedAt) return;
    if (state.updatedAt === initialUpdatedAtRef.current) return;
    if (state.updatedAt === lastRemoteAppliedAtRef.current) return;

    setHasPendingChanges(true);
    const token = tokenRef.current;
    if (!token || !configRef.current.clientId) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setDriveStatus('offline');
      return;
    }

    const timer = window.setTimeout(async () => {
      if (syncInFlightRef.current || !tokenRef.current) return;
      syncInFlightRef.current = true;
      setDriveStatus('syncing');
      try {
        await pushStateWithToken(tokenRef.current);
      } catch (err) {
        handleSyncError(err);
      } finally {
        syncInFlightRef.current = false;
      }
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [state.updatedAt, handleSyncError, pushStateWithToken]);

  // Re-sync when coming back online or returning to the tab
  useEffect(() => {
    const onOnline = () => {
      if (tokenRef.current && hasPendingRef.current) {
        void runSmartSync(tokenRef.current);
      }
    };
    const onVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        tokenRef.current &&
        !hasPendingRef.current &&
        Date.now() - lastSyncAttemptAtRef.current > 30_000
      ) {
        void runSmartSync(tokenRef.current);
      }
    };
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [runSmartSync]);

  const allTopics = useMemo(
    () => [...LINGUISTIK_TOPICS, ...(state.profile.customTopics ?? [])],
    [state.profile.customTopics]
  );

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const computeDailyRepeat = (
    prev: LearningState,
    key: string,
    mode: 'review' | 'boss' = 'review'
  ): {
    factor: number;
    isReduced: boolean;
    canEarnWisdom: boolean;
    nextCounts: Record<string, { date: string; count: number }>;
  } => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const cutoffMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const prevCounts = prev.profile.dailyReviewCounts ?? {};
    const pruned: Record<string, { date: string; count: number }> = {};
    for (const [k, v] of Object.entries(prevCounts)) {
      if (v && v.date && Date.parse(v.date) >= cutoffMs) {
        pruned[k] = v;
      }
    }
    const current = pruned[key]?.date === todayStr ? pruned[key].count : 0;
    pruned[key] = { date: todayStr, count: current + 1 };

    if (current === 0) {
      return { factor: 1, isReduced: false, canEarnWisdom: true, nextCounts: pruned };
    }
    if (current === 1) {
      return {
        factor: mode === 'boss' ? 0.4 : 0.35,
        isReduced: true,
        canEarnWisdom: false,
        nextCounts: pruned,
      };
    }
    return {
      factor: mode === 'boss' ? 0.2 : 0.15,
      isReduced: true,
      canEarnWisdom: false,
      nextCounts: pruned,
    };
  };

  const computeRpgScaled = (
    profile: UserProfile,
    baseXp: number,
    baseCoins: number,
    type: ActivityEntry['type']
  ): { xp: number; coins: number } => {
    const bonuses = computeActiveRpgBonuses(profile);
    const isStudyAction =
      type === 'workflow' ||
      type === 'pendenz' ||
      type === 'boss' ||
      type === 'curveball' ||
      type === 'teddy' ||
      type === 'mindmap' ||
      type === 'milestone' ||
      type === 'voice';
    const harmonyBonusPct = isStudyAction && bonuses.harmonyBoostActive ? bonuses.harmonyStudyXpPct : 0;
    const xpMult = 1 + (bonuses.globalXpPct + harmonyBonusPct) / 100;

    let catCoinsPct = 0;
    if (type === 'workflow' || type === 'teddy' || type === 'mindmap') {
      catCoinsPct = bonuses.workflowCoinsPct;
    } else if (type === 'pendenz') {
      catCoinsPct = bonuses.pendenzCoinsPct;
    } else if (type === 'boss') {
      catCoinsPct = bonuses.bossCoinsPct;
    } else if (type === 'curveball') {
      catCoinsPct = bonuses.curveballCoinsPct;
    } else if (type === 'bible' || type === 'book' || type === 'voice') {
      catCoinsPct = bonuses.memoryCoinsPct;
    } else if (type === 'achievement' || type === 'milestone') {
      catCoinsPct = bonuses.achievementCoinsPct;
    }
    const coinMult = 1 + (bonuses.globalCoinsPct + catCoinsPct) / 100;
    return {
      xp: baseXp > 0 ? Math.max(baseXp, Math.round(baseXp * xpMult)) : 0,
      coins: baseCoins > 0 ? Math.max(baseCoins, Math.round(baseCoins * coinMult)) : 0,
    };
  };

  const applyXpAndQuest = (
    prev: LearningState,
    amount: number,
    label: string,
    type: ActivityEntry['type'],
    questId?: string,
    explicitCoins?: number,
    wisdomSparksGain = 0,
    activateHarmony?: boolean,
    trackDailyAction = true
  ): {
    next: LearningState;
    leveledUp?: number;
    xpEarned: number;
    coinsEarned: number;
    wisdomSparksEarned: number;
    isCrit: boolean;
    comboCount: number;
    trackerKind?: ClaimedRewardGrant['trackerKind'];
  } => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const weekKey = getIsoWeekKey(now);
    const oldLevel = getLevelInfo(prev.profile.xp).level;
    let totalBonus = 0;
    let questBonusCoins = 0;

    const updatedQuests = prev.profile.dailyQuests.map((q) => {
      if (q.completed || !questId || q.id !== questId) return q;
      const nextProg = Math.min(q.target, q.progress + 1);
      const nowDone = nextProg >= q.target;
      if (nowDone) {
        totalBonus += q.xpReward;
        questBonusCoins += 4;
      }
      return { ...q, progress: nextProg, completed: nowDone };
    });

    const isGenuineAction = amount > 0 || (explicitCoins ?? 0) > 0;
    const isCoreStudyOrPersonal =
      type === 'workflow' ||
      type === 'pendenz' ||
      type === 'boss' ||
      type === 'curveball' ||
      type === 'teddy' ||
      type === 'voice' ||
      type === 'bible' ||
      type === 'book' ||
      type === 'mindmap';

    // Daily Flow Combo (XP-only boost + Crit eligibility, zero coin inflation)
    const prevCombo =
      prev.profile.dailyCombo?.date === todayStr
        ? prev.profile.dailyCombo.count
        : 0;
    const nextComboCount =
      isGenuineAction && trackDailyAction && isCoreStudyOrPersonal
        ? prevCombo + 1
        : prevCombo;

    const comboXpBonusPct = nextComboCount >= 6 ? 10 : nextComboCount >= 3 ? 5 : 0;
    const bonuses = computeActiveRpgBonuses(prev.profile);

    // Crit roll on genuine tracked actions (base 8% + skilltree critChancePct, max 23%)
    const critChance = Math.min(23, 8 + bonuses.critChancePct);
    const isCrit =
      isGenuineAction &&
      trackDailyAction &&
      isCoreStudyOrPersonal &&
      amount >= 6 &&
      Math.random() * 100 < critChance;

    const baseCoins =
      (explicitCoins !== undefined ? explicitCoins : Math.max(0, Math.round(amount * 0.35))) +
      questBonusCoins;
    const scaled = computeRpgScaled(prev.profile, amount + totalBonus, baseCoins, type);

    const xpWithCombo =
      comboXpBonusPct > 0
        ? Math.round(scaled.xp * (1 + comboXpBonusPct / 100))
        : scaled.xp;
    const currentFarm = normalizeIslandFarm(prev.profile.islandFarm, prev.profile.unlockedWorldItems ?? []);
    const farmBonuses = computeIslandFarmBonuses(currentFarm);
    const farmXpMult =
      isGenuineAction && trackDailyAction && isCoreStudyOrPersonal && farmBonuses.xpBuffPct > 0
        ? 1 + farmBonuses.xpBuffPct / 100
        : 1;
    const xpWithFarm = Math.round(xpWithCombo * farmXpMult);
    const finalXp = isCrit ? Math.round(xpWithFarm * 1.5) : xpWithFarm;
    const coinsEarned = isCrit ? scaled.coins + 2 : scaled.coins;

    const farmDelta =
      isGenuineAction && trackDailyAction && isCoreStudyOrPersonal
        ? computeLearningActionFarmDelta(type, { farm: currentFarm })
        : null;
    const nextIslandFarm = farmDelta
      ? applyFarmProgressFromLearning(currentFarm, farmDelta).nextFarm
      : currentFarm;

    const newXp = prev.profile.xp + finalXp;
    const newCoins = (prev.profile.coins ?? 0) + coinsEarned;
    const wisdomSparksEarned = Math.max(0, Math.round(wisdomSparksGain));
    const newWisdomSparks = (prev.profile.wisdomSparks ?? 0) + wisdomSparksEarned;
    const shouldActivateHarmony = activateHarmony ?? (type === 'bible' || type === 'book');
    const newLevelInfo = getLevelInfo(newXp);
    const leveledUp = newLevelInfo.level > oldLevel ? newLevelInfo.level : undefined;

    const entry: ActivityEntry = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now.toISOString(),
      type,
      label: `${label}${totalBonus > 0 ? ' (+Quest-Bonus!)' : ''}${isCrit ? ' [CRIT!]' : ''}`,
      xpEarned: finalXp,
    };

    const prevTracker: DailyActionTracker =
      prev.profile.dailyActionTracker?.date === todayStr
        ? prev.profile.dailyActionTracker
        : {
            date: todayStr,
            workflowSteps: 0,
            pendenzenDone: 0,
            arenaDone: 0,
            personalDone: 0,
            chestCharge: 0,
          };

    const prevWeekly: WeeklyActionTracker =
      prev.profile.weeklyActionTracker?.weekKey === weekKey
        ? prev.profile.weeklyActionTracker
        : {
            weekKey,
            workflowSteps: 0,
            bossWins: 0,
            focusSprints: 0,
            pendenzenDone: 0,
            totalActions: 0,
          };

    const shopAffinity = getHeroClassShopAffinity(prev.profile.heroClass);
    let nextTracker: DailyActionTracker = prevTracker;
    let nextWeekly: WeeklyActionTracker = prevWeekly;
    let trackerKind: ClaimedRewardGrant['trackerKind'];

    if (isGenuineAction && trackDailyAction) {
      if (type === 'workflow' || type === 'mindmap') {
        trackerKind = 'workflow';
        nextTracker = {
          ...prevTracker,
          workflowSteps: prevTracker.workflowSteps + 1,
          chestCharge: prevTracker.chestCharge + 1 + shopAffinity.chestBonusOnWorkflow,
        };
        nextWeekly = {
          ...prevWeekly,
          workflowSteps: prevWeekly.workflowSteps + 1,
          totalActions: prevWeekly.totalActions + 1,
        };
      } else if (type === 'pendenz') {
        trackerKind = 'pendenz';
        nextTracker = {
          ...prevTracker,
          pendenzenDone: prevTracker.pendenzenDone + 1,
          chestCharge: prevTracker.chestCharge + 1,
        };
        nextWeekly = {
          ...prevWeekly,
          pendenzenDone: prevWeekly.pendenzenDone + 1,
          totalActions: prevWeekly.totalActions + 1,
        };
      } else if (type === 'boss') {
        trackerKind = 'arena';
        nextTracker = {
          ...prevTracker,
          arenaDone: prevTracker.arenaDone + 1,
          chestCharge: prevTracker.chestCharge + 1 + shopAffinity.chestBonusOnBoss,
        };
        nextWeekly = {
          ...prevWeekly,
          bossWins: prevWeekly.bossWins + 1,
          totalActions: prevWeekly.totalActions + 1,
        };
      } else if (type === 'curveball' || type === 'teddy' || type === 'voice') {
        trackerKind = 'arena';
        nextTracker = {
          ...prevTracker,
          arenaDone: prevTracker.arenaDone + 1,
          chestCharge: prevTracker.chestCharge + 1,
        };
        nextWeekly = {
          ...prevWeekly,
          totalActions: prevWeekly.totalActions + 1,
        };
      } else if (type === 'bible' || type === 'book') {
        trackerKind = 'personal';
        nextTracker = {
          ...prevTracker,
          personalDone: prevTracker.personalDone + 1,
          chestCharge: prevTracker.chestCharge + 1,
        };
        nextWeekly = {
          ...prevWeekly,
          totalActions: prevWeekly.totalActions + 1,
        };
      }
    }

    return {
      leveledUp,
      xpEarned: finalXp,
      coinsEarned,
      wisdomSparksEarned,
      isCrit,
      comboCount: nextComboCount,
      trackerKind,
      next: {
        ...prev,
        profile: {
          ...prev.profile,
          xp: newXp,
          coins: newCoins,
          wisdomSparks: newWisdomSparks,
          lastPersonalActivityDate: shouldActivateHarmony
            ? todayStr
            : prev.profile.lastPersonalActivityDate,
          level: newLevelInfo.level,
          streakDays: Math.max(1, prev.profile.streakDays ?? 0),
          lastActiveDate: todayStr,
          dailyQuests: updatedQuests,
          dailyActionTracker: nextTracker,
          weeklyActionTracker: nextWeekly,
          dailyCombo: { date: todayStr, count: nextComboCount },
          islandFarm: nextIslandFarm,
          activityLog: [entry, ...prev.profile.activityLog].slice(0, 40),
        },
      },
    };
  };

  const adjustClaimedReward = (
    prev: LearningState,
    rewardKey: string,
    shouldClaim: boolean,
    xp: number,
    coins: number,
    label: string,
    type: ActivityEntry['type'],
    questId?: string,
    wisdomSparksGain = 0,
    trackDailyAction = true
  ): {
    next: LearningState;
    granted: boolean;
    leveledUp?: number;
    xpEarned: number;
    coinsEarned: number;
    wisdomSparksEarned: number;
    isCrit?: boolean;
    comboCount?: number;
  } => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const claimed = prev.profile.claimedRewardIds ?? [];
    const grants = prev.profile.claimedRewardGrants ?? {};
    const alreadyClaimed = claimed.includes(rewardKey);

    if (shouldClaim) {
      if (alreadyClaimed) {
        return { next: prev, granted: false, xpEarned: 0, coinsEarned: 0, wisdomSparksEarned: 0 };
      }
      const res = applyXpAndQuest(
        {
          ...prev,
          profile: {
            ...prev.profile,
            claimedRewardIds: [...claimed, rewardKey],
          },
        },
        xp,
        label,
        type,
        questId,
        coins,
        wisdomSparksGain,
        undefined,
        trackDailyAction
      );
      const nextGrants: Record<string, ClaimedRewardGrant> = {
        ...grants,
        [rewardKey]: {
          xp: res.xpEarned,
          coins: res.coinsEarned,
          sparks: res.wisdomSparksEarned,
          date: todayStr,
          trackerKind: res.trackerKind,
        },
      };
      return {
        next: {
          ...res.next,
          profile: {
            ...res.next.profile,
            claimedRewardGrants: nextGrants,
          },
        },
        granted: true,
        leveledUp: res.leveledUp,
        xpEarned: res.xpEarned,
        coinsEarned: res.coinsEarned,
        wisdomSparksEarned: res.wisdomSparksEarned,
        isCrit: res.isCrit,
        comboCount: res.comboCount,
      };
    }

    if (!alreadyClaimed) {
      return { next: prev, granted: false, xpEarned: 0, coinsEarned: 0, wisdomSparksEarned: 0 };
    }

    // Exact revoke of granted scaled XP/Coins/Sparks (prevents check/uncheck inflation exploit)
    const exact = grants[rewardKey];
    const revokeXp = exact ? exact.xp : xp;
    const revokeCoins = exact ? exact.coins : coins;
    const revokeSparks = exact ? exact.sparks : wisdomSparksGain;
    const nextXp = Math.max(0, prev.profile.xp - revokeXp);
    const nextCoins = Math.max(0, (prev.profile.coins ?? 0) - revokeCoins);
    const nextSparks = Math.max(0, (prev.profile.wisdomSparks ?? 0) - revokeSparks);
    const nextLevel = getLevelInfo(nextXp).level;
    const nextGrants = { ...grants };
    delete nextGrants[rewardKey];

    let nextTracker = prev.profile.dailyActionTracker;
    if (exact?.date === todayStr && exact.trackerKind && nextTracker?.date === todayStr) {
      nextTracker = {
        ...nextTracker,
        workflowSteps:
          exact.trackerKind === 'workflow'
            ? Math.max(0, nextTracker.workflowSteps - 1)
            : nextTracker.workflowSteps,
        pendenzenDone:
          exact.trackerKind === 'pendenz'
            ? Math.max(0, nextTracker.pendenzenDone - 1)
            : nextTracker.pendenzenDone,
        arenaDone:
          exact.trackerKind === 'arena'
            ? Math.max(0, nextTracker.arenaDone - 1)
            : nextTracker.arenaDone,
        personalDone:
          exact.trackerKind === 'personal'
            ? Math.max(0, nextTracker.personalDone - 1)
            : nextTracker.personalDone,
        chestCharge: Math.max(0, nextTracker.chestCharge - 1),
      };
    }

    return {
      granted: false,
      xpEarned: 0,
      coinsEarned: 0,
      wisdomSparksEarned: 0,
      next: {
        ...prev,
        profile: {
          ...prev.profile,
          xp: nextXp,
          coins: nextCoins,
          wisdomSparks: nextSparks,
          level: nextLevel,
          dailyActionTracker: nextTracker,
          claimedRewardIds: claimed.filter((id) => id !== rewardKey),
          claimedRewardGrants: nextGrants,
        },
      },
    };
  };

  const awardXp = (amount: number, label: string, type: ActivityEntry['type'], questId?: string) => {
    mutateState((prev) => {
      const isPersonal = type === 'bible' || type === 'book';
      let finalBaseXp = amount;
      let finalCoins: number | undefined;
      let sparks = isPersonal && amount >= 10 ? 1 : 0;
      let nextCounts = prev.profile.dailyReviewCounts;
      let finalLabel = label;

      if (isPersonal) {
        const rep = computeDailyRepeat(prev, `award:${type}:${label.slice(0, 32)}`, 'review');
        nextCounts = rep.nextCounts;
        finalBaseXp = Math.max(2, Math.round(amount * 0.65 * rep.factor));
        finalCoins = rep.factor < 0.2 ? 0 : Math.max(1, Math.round(finalBaseXp * 0.35));
        sparks = rep.canEarnWisdom && amount >= 10 ? 1 : 0;
        if (rep.isReduced) finalLabel = `${label} (Wiederholung)`;
      }

      const { next, leveledUp, xpEarned, coinsEarned, wisdomSparksEarned, isCrit, comboCount } =
        applyXpAndQuest(
          {
            ...prev,
            profile: {
              ...prev.profile,
              dailyReviewCounts: nextCounts,
            },
          },
          finalBaseXp,
          finalLabel,
          type,
          questId,
          finalCoins,
          sparks,
          isPersonal
        );
      soundFx.playXp(prev.profile.soundEnabled);
      pushToast(xpEarned, finalLabel, leveledUp, coinsEarned, wisdomSparksEarned, undefined, {
        isCrit,
        comboCount,
      });
      return next;
    });
  };

  const ensureProgress = (prev: LearningState, topicId: string): TopicProgress =>
    ensureTopicProgressInState(prev, topicId);

  const discoverTopic = (_topicId: string) => {
    // Clicking/opening a topic never awards free XP or coins anymore
  };

  const markBranchExplored = (topicId: string, branchId: string) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      if (existing.exploredBranchIds.includes(branchId)) return prev;
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: {
            ...existing,
            exploredBranchIds: [...existing.exploredBranchIds, branchId],
          },
        },
      };
    });
  };

  const toggleBranchStar = (topicId: string, branchId: string) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const has = existing.starredBranchIds.includes(branchId);
      const nextStarred = has
        ? existing.starredBranchIds.filter((id) => id !== branchId)
        : [...existing.starredBranchIds, branchId];
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: { ...existing, starredBranchIds: nextStarred },
        },
      };
    });
  };

  const toggleWorkflowStep = (topicId: string, stepId: StudyWorkflowStepId) => {
    const def = getWorkflowStepDef(stepId);
    const nowIso = new Date().toISOString();
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const prevSteps = existing.workflowSteps ?? {};
      const prevSkipped = existing.skippedWorkflowSteps ?? {};
      const nextChecked = !prevSteps[stepId];
      const nextSteps: Partial<Record<StudyWorkflowStepId, boolean>> = {
        ...prevSteps,
        [stepId]: nextChecked,
      };
      const nextSkipped: Partial<Record<StudyWorkflowStepId, boolean>> = { ...prevSkipped };
      if (nextChecked) {
        delete nextSkipped[stepId];
      }
      const activeSteps = STUDY_WORKFLOW_STEPS.filter((s) => !nextSkipped[s.id]);
      const doneCount = activeSteps.reduce((sum, s) => sum + (nextSteps[s.id] ? 1 : 0), 0);
      const stepMastery =
        activeSteps.length > 0 ? Math.min(65, Math.round((doneCount / activeSteps.length) * 65)) : 0;
      const reviewMastery = existing.repetitions > 0 ? existing.mastery : 0;
      const nextMastery = Math.max(stepMastery, reviewMastery);
      const nextStatus =
        doneCount === 0 && existing.repetitions === 0
          ? 'unexplored'
          : nextMastery >= 80
          ? 'mastered'
          : 'exploring';

      const updatedTopic: TopicProgress = {
        ...existing,
        workflowSteps: nextSteps,
        skippedWorkflowSteps: nextSkipped,
        lastWorkedAt: nowIso,
        mastery: nextMastery,
        status: nextStatus,
        nextReviewAt:
          nextChecked && !existing.nextReviewAt
            ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
            : existing.nextReviewAt,
      };

      const topic = [...LINGUISTIK_TOPICS, ...(prev.profile.customTopics ?? [])].find(
        (t) => t.id === topicId
      );
      const label = `${def.shortLabel}: ${topic?.title ?? topicId}`;
      const { next, granted, leveledUp, xpEarned, coinsEarned, isCrit, comboCount } = adjustClaimedReward(
        {
          ...prev,
          topicProgress: { ...prev.topicProgress, [topicId]: updatedTopic },
        },
        `step:${topicId}:${stepId}`,
        nextChecked,
        def.xp,
        def.coins,
        label,
        'workflow',
        'quest-workflow'
      );

      if (granted) {
        soundFx.playCorrect(prev.profile.soundEnabled);
        pushToast(xpEarned, `${def.title} abgeschlossen`, leveledUp, coinsEarned, undefined, undefined, {
          isCrit,
          comboCount,
        });
      }
      return next;
    });
  };

  const toggleWorkflowStepSkipped = (topicId: string, stepId: StudyWorkflowStepId) => {
    const def = getWorkflowStepDef(stepId);
    const nowIso = new Date().toISOString();
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const prevSteps = existing.workflowSteps ?? {};
      const prevSkipped = existing.skippedWorkflowSteps ?? {};
      const nextSkippedVal = !prevSkipped[stepId];
      const nextSkipped: Partial<Record<StudyWorkflowStepId, boolean>> = {
        ...prevSkipped,
        [stepId]: nextSkippedVal,
      };
      if (!nextSkippedVal) {
        delete nextSkipped[stepId];
      }
      const nextSteps: Partial<Record<StudyWorkflowStepId, boolean>> = { ...prevSteps };

      // Convenience: skipping mindmap also marks skin_mindmap as not needed if not already done
      if (stepId === 'mindmap' && nextSkippedVal && !prevSteps.skin_mindmap) {
        nextSkipped.skin_mindmap = true;
      }

      let workingState: LearningState = prev;
      if (nextSkippedVal && nextSteps[stepId]) {
        nextSteps[stepId] = false;
        const topic = [...LINGUISTIK_TOPICS, ...(prev.profile.customTopics ?? [])].find(
          (t) => t.id === topicId
        );
        const res = adjustClaimedReward(
          prev,
          `step:${topicId}:${stepId}`,
          false,
          def.xp,
          def.coins,
          `${def.shortLabel}: ${topic?.title ?? topicId}`,
          'workflow',
          'quest-workflow'
        );
        workingState = res.next;
      }

      const activeSteps = STUDY_WORKFLOW_STEPS.filter((s) => !nextSkipped[s.id]);
      const doneCount = activeSteps.reduce((sum, s) => sum + (nextSteps[s.id] ? 1 : 0), 0);
      const stepMastery =
        activeSteps.length > 0 ? Math.min(65, Math.round((doneCount / activeSteps.length) * 65)) : 0;
      const reviewMastery = existing.repetitions > 0 ? existing.mastery : 0;
      const nextMastery = Math.max(stepMastery, reviewMastery);
      const nextStatus =
        doneCount === 0 && existing.repetitions === 0
          ? 'unexplored'
          : nextMastery >= 80
          ? 'mastered'
          : 'exploring';

      const updatedTopic: TopicProgress = {
        ...existing,
        workflowSteps: nextSteps,
        skippedWorkflowSteps: nextSkipped,
        lastWorkedAt: nowIso,
        mastery: nextMastery,
        status: nextStatus,
      };

      return {
        ...workingState,
        topicProgress: {
          ...workingState.topicProgress,
          [topicId]: updatedTopic,
        },
      };
    });
  };

  const toggleLernziel = (topicId: string, index: number) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const has = existing.completedLernziele.includes(index);
      const nextDone = has
        ? existing.completedLernziele.filter((i) => i !== index)
        : [...existing.completedLernziele, index];
      const nextChecked = !has;
      const bonusMastery = nextChecked
        ? Math.min(100, existing.mastery + 4)
        : Math.max(getCompletedWorkflowCount(existing) * 13, existing.mastery - 4);
      const updatedTopic: TopicProgress = {
        ...existing,
        completedLernziele: nextDone,
        mastery: bonusMastery,
        status:
          existing.status === 'unexplored' && nextChecked
            ? 'exploring'
            : existing.status,
      };
      const topic = [...LINGUISTIK_TOPICS, ...(prev.profile.customTopics ?? [])].find(
        (t) => t.id === topicId
      );
      const { next, granted, leveledUp, xpEarned, coinsEarned } = adjustClaimedReward(
        {
          ...prev,
          topicProgress: { ...prev.topicProgress, [topicId]: updatedTopic },
        },
        `lz:${topicId}:${index}`,
        nextChecked,
        3,
        1,
        `Lernziel abgehakt (${topic?.title ?? topicId})`,
        'workflow',
        undefined,
        0,
        false
      );
      if (granted) {
        soundFx.playXp(prev.profile.soundEnabled);
        pushToast(xpEarned, 'Lernziel abgehakt', leveledUp, coinsEarned);
      }
      return next;
    });
  };

  const togglePrimitiveMastered = (topicId: string, primitiveId: string) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const has = existing.masteredPrimitives.includes(primitiveId);
      const nextChecked = !has;
      const nextList = has
        ? existing.masteredPrimitives.filter((id) => id !== primitiveId)
        : [...existing.masteredPrimitives, primitiveId];
      const updatedTopic: TopicProgress = {
        ...existing,
        masteredPrimitives: nextList,
      };
      const { next, granted, leveledUp, xpEarned, coinsEarned } = adjustClaimedReward(
        {
          ...prev,
          topicProgress: { ...prev.topicProgress, [topicId]: updatedTopic },
        },
        `prim:${topicId}:${primitiveId}`,
        nextChecked,
        2,
        0,
        'Flashcard gemeistert',
        'workflow',
        undefined,
        0,
        false
      );
      if (granted) {
        soundFx.playXp(prev.profile.soundEnabled);
        pushToast(xpEarned, 'Flashcard sitzt!', leveledUp, coinsEarned);
      }
      return next;
    });
  };

  const setResourceLink = (fileKey: string, url: string) => {
    const cleanKey = fileKey.trim();
    if (!cleanKey) return;
    mutateState((prev) => {
      const nextMap = { ...(prev.profile.resourceLinks ?? {}) };
      if (url.trim()) {
        nextMap[cleanKey] = url.trim();
      } else {
        delete nextMap[cleanKey];
      }
      return {
        ...prev,
        profile: {
          ...prev.profile,
          resourceLinks: nextMap,
        },
      };
    });
  };

  const addTopicResource = (topicId: string, resource: Omit<TopicResourceLink, 'id'>) => {
    const label = resource.label.trim();
    const url = resource.url.trim();
    if (!label || !url) return;
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const entry: TopicResourceLink = {
        id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label,
        url,
        kind: resource.kind ?? 'link',
      };
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: {
            ...existing,
            customResources: [...(existing.customResources ?? []), entry],
          },
        },
      };
    });
  };

  const deleteTopicResource = (topicId: string, resourceId: string) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: {
            ...existing,
            customResources: (existing.customResources ?? []).filter((r) => r.id !== resourceId),
          },
        },
      };
    });
  };

  const addTopicPrimitive = (topicId: string, term: string, definition: string, example: string) => {
    const cleanTerm = term.trim();
    const cleanDef = definition.trim();
    if (!cleanTerm || !cleanDef) return;
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const card: PrimitiveCard = {
        id: `prim-user-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        term: cleanTerm,
        definition: cleanDef,
        example: example.trim(),
      };
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: {
            ...existing,
            personalPrimitives: [...(existing.personalPrimitives ?? []), card],
          },
        },
      };
    });
  };

  const toggleSkinningCriterion = (topicId: string, criterionId: MindmapSkinningCriterionId) => {
    const skinDef = getWorkflowStepDef('skin_mindmap');
    const nowIso = new Date().toISOString();
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const prevChecklist = existing.skinningChecklist ?? {};
      const seededChecklist =
        Object.keys(prevChecklist).length === 0 && existing.workflowSteps?.skin_mindmap
          ? MINDMAP_SKINNING_CRITERIA.reduce(
              (acc, c) => ({ ...acc, [c.id]: true }),
              {} as Partial<Record<MindmapSkinningCriterionId, boolean>>
            )
          : prevChecklist;
      const nextVal = !seededChecklist[criterionId];
      const nextChecklist = {
        ...seededChecklist,
        [criterionId]: nextVal,
      };
      const doneCount = MINDMAP_SKINNING_CRITERIA.reduce(
        (sum, c) => sum + (nextChecklist[c.id] ? 1 : 0),
        0
      );
      const totalCriteria = MINDMAP_SKINNING_CRITERIA.length;
      const allDone = doneCount >= totalCriteria;
      const prevSteps = existing.workflowSteps ?? {};
      const prevSkipped = existing.skippedWorkflowSteps ?? {};
      const nextSkipped = { ...prevSkipped };
      if (nextVal && nextSkipped.skin_mindmap) {
        delete nextSkipped.skin_mindmap;
      }
      const shouldAutoCompleteSkinStep = allDone && !prevSteps.skin_mindmap;
      const nextSteps = shouldAutoCompleteSkinStep
        ? { ...prevSteps, skin_mindmap: true }
        : !allDone && prevSteps.skin_mindmap
        ? { ...prevSteps, skin_mindmap: false }
        : prevSteps;

      const activeSteps = STUDY_WORKFLOW_STEPS.filter((s) => !nextSkipped[s.id]);
      const wfCount = activeSteps.reduce((sum, s) => sum + (nextSteps[s.id] ? 1 : 0), 0);
      const stepMastery =
        activeSteps.length > 0 ? Math.min(65, Math.round((wfCount / activeSteps.length) * 65)) : 0;
      const nextMastery = Math.max(stepMastery, existing.mastery);
      const updatedTopic: TopicProgress = {
        ...existing,
        skinningChecklist: nextChecklist,
        workflowSteps: nextSteps,
        skippedWorkflowSteps: nextSkipped,
        lastWorkedAt: nowIso,
        mastery: nextMastery,
        status:
          existing.status === 'unexplored' && doneCount > 0
            ? 'exploring'
            : existing.status,
      };

      const baseNext: LearningState = {
        ...prev,
        topicProgress: { ...prev.topicProgress, [topicId]: updatedTopic },
      };

      if (shouldAutoCompleteSkinStep) {
        const topic = [...LINGUISTIK_TOPICS, ...(prev.profile.customTopics ?? [])].find(
          (t) => t.id === topicId
        );
        const { next, granted, leveledUp, xpEarned, coinsEarned } = adjustClaimedReward(
          baseNext,
          `step:${topicId}:skin_mindmap`,
          true,
          skinDef.xp,
          skinDef.coins,
          `GRINDE-Skinning ${totalCriteria}/${totalCriteria}: ${topic?.title ?? topicId}`,
          'workflow',
          'quest-workflow'
        );
        if (granted) {
          soundFx.playCorrect(prev.profile.soundEnabled);
          pushToast(
            xpEarned,
            `Mindmap komplett geskinnt (${totalCriteria}/${totalCriteria} GRINDE)!`,
            leveledUp,
            coinsEarned
          );
        }
        return next;
      }
      return baseNext;
    });
  };

  const setTopicConfidence = (topicId: string, confidence: 1 | 2 | 3 | 4 | 5) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: {
            ...existing,
            confidence,
            status: existing.status === 'unexplored' ? 'discovered' : existing.status,
          },
        },
      };
    });
  };

  const toggleTopicMemorized = (topicId: string) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const nextMem = !existing.memorized;
      const updatedTopic: TopicProgress = {
        ...existing,
        memorized: nextMem,
        status: existing.status === 'unexplored' && nextMem ? 'exploring' : existing.status,
      };
      const topic = [...LINGUISTIK_TOPICS, ...(prev.profile.customTopics ?? [])].find(
        (t) => t.id === topicId
      );
      const { next, granted, leveledUp, xpEarned, coinsEarned } = adjustClaimedReward(
        {
          ...prev,
          topicProgress: { ...prev.topicProgress, [topicId]: updatedTopic },
        },
        `mem:${topicId}`,
        nextMem,
        10,
        4,
        `Auswendig bestätigt: ${topic?.title ?? topicId}`,
        'workflow'
      );
      if (granted) {
        soundFx.playCorrect(prev.profile.soundEnabled);
        pushToast(xpEarned, 'Auswendig-Kern bestätigt!', leveledUp, coinsEarned);
      }
      return next;
    });
  };

  const recordTopicCurveballResult = (topicId: string, passed: boolean) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: {
            ...existing,
            curveballsAttempted: (existing.curveballsAttempted ?? 0) + 1,
            curveballsPassed: (existing.curveballsPassed ?? 0) + (passed ? 1 : 0),
          },
        },
      };
    });
  };

  const updateSubjectExamConfig = (subjectId: string, patch: Partial<SubjectExamConfig>) => {
    mutateState((prev) => {
      const base = prev.profile.subjectExamConfigs?.[subjectId] ??
        DEFAULT_SUBJECT_EXAM_CONFIGS[subjectId] ?? {
          subjectId,
          examFormat: 'Prüfung',
          targetGrade: '5.0',
          spickerAllowed: false,
          spickerStatus: 'none' as const,
        };
      const merged: SubjectExamConfig = {
        ...base,
        ...patch,
        subjectId,
      };
      return {
        ...prev,
        profile: {
          ...prev.profile,
          subjectExamConfigs: {
            ...(prev.profile.subjectExamConfigs ?? {}),
            [subjectId]: merged,
          },
        },
      };
    });
  };

  const selectHeroClass = (classId: HeroClassId) => {
    const classDef = HERO_CLASSES.find((c) => c.id === classId);
    if (!classDef) return;
    mutateState((prev) => {
      const existingSkills = prev.profile.unlockedSkillIds ?? [];
      const unlockedSkillIds = existingSkills.includes('core-awakening')
        ? existingSkills
        : ['core-awakening', ...existingSkills];
      return {
        ...prev,
        profile: {
          ...prev.profile,
          heroClass: classId,
          unlockedSkillIds,
        },
      };
    });
    soundFx.playBossVictory(stateRef.current.profile.soundEnabled);
    pushToast(0, `Klasse gewählt: ${classDef.name}`, undefined, 0);
  };

  const setFocusRealm = (realm: FocusRealm) => {
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        focusRealm: realm,
      },
    }));
    soundFx.playCompanionHop(stateRef.current.profile.soundEnabled);
  };

  const rawThemeMode: ThemeMode = normalizeThemeMode(
    state.profile.themeMode ??
      (typeof window !== 'undefined' ? localStorage.getItem('lernatlas_theme') : null)
  );
  const unlockedThemeList = computeActiveRpgBonuses(state.profile).unlockedThemeIds;
  const themeMode: ThemeMode = unlockedThemeList.includes(rawThemeMode) ? rawThemeMode : 'crimson';

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.theme = themeMode;
    try {
      localStorage.setItem('lernatlas_theme', themeMode);
    } catch {
      // ignore storage errors
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      const themeColors: Record<ThemeMode, string> = {
        light: '#faf8ff',
        gold: '#08080a',
        hollow: '#070b11',
        emerald: '#070d0a',
        astral: '#0b0814',
        crimson: '#09080c',
      };
      meta.setAttribute('content', themeColors[themeMode] ?? '#09080c');
    }
  }, [themeMode]);

  const setThemeMode = (mode: ThemeMode) => {
    const normalized = normalizeThemeMode(mode);
    const unlocked = computeActiveRpgBonuses(stateRef.current.profile).unlockedThemeIds;
    if (!unlocked.includes(normalized)) return;
    soundFx.playClick(stateRef.current.profile.soundEnabled);
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        themeMode: normalized,
      },
    }));
  };

  const toggleThemeMode = () => {
    const unlocked = computeActiveRpgBonuses(stateRef.current.profile).unlockedThemeIds;
    const idx = unlocked.indexOf(themeMode);
    const next = unlocked[(idx + 1) % unlocked.length] ?? 'crimson';
    setThemeMode(next);
  };

  const setProfileFrame = (frameId: ProfileFrameId): boolean => {
    const normalized = normalizeProfileFrame(frameId);
    const unlocked = computeActiveRpgBonuses(stateRef.current.profile).unlockedFrameIds;
    if (!unlocked.includes(normalized)) return false;
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        activeProfileFrame: normalized,
      },
    }));
    soundFx.playEquip(stateRef.current.profile.soundEnabled);
    const def = getProfileFrameDef(normalized);
    pushToast(0, `Profil-Rahmen aktiv: ${def?.name ?? normalized}`, undefined, 0);
    return true;
  };

  const setHeaderCrest = (crestId: HeaderCrestId): boolean => {
    const normalized = normalizeHeaderCrest(crestId);
    const unlocked = computeActiveRpgBonuses(stateRef.current.profile).unlockedCrestIds;
    if (!unlocked.includes(normalized)) return false;
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        activeHeaderCrest: normalized,
      },
    }));
    soundFx.playEquip(stateRef.current.profile.soundEnabled);
    const def = getHeaderCrestDef(normalized);
    pushToast(0, `Header-Wappen aktiv: ${def?.name ?? normalized}`, undefined, 0);
    return true;
  };

  const setIslandWeather = (weatherId: IslandWeatherId): boolean => {
    const normalized = normalizeIslandWeather(weatherId);
    const unlocked = computeActiveRpgBonuses(stateRef.current.profile).unlockedWeatherIds;
    if (!unlocked.includes(normalized)) return false;
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        activeIslandWeather: normalized,
      },
    }));
    soundFx.playEquip(stateRef.current.profile.soundEnabled);
    const def = getIslandWeatherDef(normalized);
    pushToast(0, `Insel-Beleuchtung: ${def?.name ?? normalized}`, undefined, 0);
    return true;
  };

  const equipKnightGear = (slot: KnightGearSlot, itemId: string): boolean => {
    const item = getKnightGearItem(itemId);
    if (!item || item.slot !== slot) return false;
    const current = stateRef.current;
    const topicsNow = [...LINGUISTIK_TOPICS, ...(current.profile.customTopics ?? [])];
    if (!isKnightGearUnlocked(item, current, topicsNow)) {
      return false;
    }
    mutateState((prev) => {
      const resolved = resolveEquippedKnightGear(prev.profile);
      return {
        ...prev,
        profile: {
          ...prev.profile,
          equippedKnightGear: {
            ...resolved,
            [slot]: itemId,
          },
        },
      };
    });
    soundFx.playEquip(stateRef.current.profile.soundEnabled);
    pushToast(0, `Ausgerüstet: ${item.name}`, undefined, 0);
    return true;
  };

  const setCampfirePreferences = (prefs: { ambient?: CampfireAmbientId; volume?: number }) => {
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        campfireAmbient: prefs.ambient ?? prev.profile.campfireAmbient ?? 'campfire',
        campfireVolume:
          typeof prefs.volume === 'number'
            ? Math.max(0, Math.min(1, prefs.volume))
            : prev.profile.campfireVolume ?? 0.45,
      },
    }));
  };

  const unlockSkillNode = (nodeId: string): boolean => {
    const node = SKILL_TREE_NODES.find((n) => n.id === nodeId);
    if (!node) return false;
    const current = stateRef.current;
    const unlocked = current.profile.unlockedSkillIds ?? [];
    if (unlocked.includes(nodeId)) return false;
    if (
      node.requiresAny.length > 0 &&
      !node.requiresAny.some((reqId) => unlocked.includes(reqId))
    ) {
      return false;
    }

    const bonuses = computeActiveRpgBonuses(current.profile);
    if (bonuses.availableSkillPoints < node.spCost) return false;

    mutateState((prev) => {
      const prevUnlocked = prev.profile.unlockedSkillIds ?? [];
      if (prevUnlocked.includes(nodeId)) return prev;
      const curBonuses = computeActiveRpgBonuses(prev.profile);
      if (curBonuses.availableSkillPoints < node.spCost) return prev;

      const entry: ActivityEntry = {
        id: `act-skill-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: 'skill',
        label: `Skill freigeschaltet: ${node.name} (-${node.spCost} SP)`,
        xpEarned: 0,
      };
      return {
        ...prev,
        profile: {
          ...prev.profile,
          unlockedSkillIds: [...prevUnlocked, nodeId],
          spentSkillPoints: (prev.profile.spentSkillPoints ?? 0) + node.spCost,
          activityLog: [entry, ...prev.profile.activityLog].slice(0, 40),
        },
      };
    });
    soundFx.playBossVictory(stateRef.current.profile.soundEnabled);
    const unlockLabels: string[] = [];
    if (node.effects.unlockAbilityId) {
      const ab = getAbilityDef(node.effects.unlockAbilityId);
      if (ab) unlockLabels.push(`Fähigkeit «${ab.name}»`);
    }
    if (node.effects.unlockGearId) {
      const g = getKnightGearItem(node.effects.unlockGearId);
      if (g) unlockLabels.push(`Gear «${g.name}»`);
    }
    if (node.effects.unlockThemeId) {
      const th = getThemeDef(node.effects.unlockThemeId);
      if (th) unlockLabels.push(`Theme «${th.name}»`);
    }
    if (node.effects.unlockFrameId) {
      const fr = getProfileFrameDef(node.effects.unlockFrameId);
      if (fr) unlockLabels.push(`Rahmen «${fr.name}»`);
    }
    if (node.effects.unlockCrestId) {
      const cr = getHeaderCrestDef(node.effects.unlockCrestId);
      if (cr) unlockLabels.push(`Wappen «${cr.name}»`);
    }
    if (node.effects.unlockWeatherId) {
      const wt = getIslandWeatherDef(node.effects.unlockWeatherId);
      if (wt) unlockLabels.push(`Insel-Licht «${wt.name}»`);
    }
    const suffix = unlockLabels.length > 0 ? ` · Neu: ${unlockLabels.join(', ')}` : '';
    pushToast(0, `Skill aktiv: ${node.name}${suffix}`, undefined, 0);
    return true;
  };

  const claimAchievement = (achievementId: string): boolean => {
    const evaluated = evaluateAchievements(stateRef.current, allTopicsRef.current).find(
      (a) => a.def.id === achievementId
    );
    if (!evaluated || !evaluated.claimable) return false;

    mutateState((prev) => {
      const claimed =
        prev.profile.claimedAchievementIds ?? prev.profile.claimedMilestoneIds ?? [];
      if (claimed.includes(achievementId)) return prev;
      const spGain = evaluated.def.rewardSp ?? 0;
      const sparksGain = evaluated.def.rewardWisdomSparks ?? 0;
      const res = applyXpAndQuest(
        {
          ...prev,
          profile: {
            ...prev.profile,
            claimedAchievementIds: [...claimed, achievementId],
            bonusSkillPoints: (prev.profile.bonusSkillPoints ?? 0) + spGain,
          },
        },
        evaluated.def.rewardXp,
        `Achievement: ${evaluated.def.title}${spGain > 0 ? ` (+${spGain} SP)` : ''}`,
        'achievement',
        undefined,
        evaluated.def.rewardCoins,
        sparksGain,
        sparksGain > 0
      );
      soundFx.playBossVictory(prev.profile.soundEnabled);
      pushToast(
        res.xpEarned,
        `Achievement: ${evaluated.def.title}`,
        res.leveledUp,
        res.coinsEarned,
        res.wisdomSparksEarned,
        spGain
      );
      return res.next;
    });
    return true;
  };

  const claimSubjectMilestone = (
    subjectId: string,
    milestoneId: SubjectMilestoneId
  ): boolean => {
    const subjName =
      subjectId === 'ph-nms'
        ? 'Deutsch · Linguistik'
        : (stateRef.current.profile.customSubjects ?? []).find((s) => s.id === subjectId)?.name ??
          subjectId;
    const subjTopics = allTopicsRef.current.filter((t) => t.subjectId === subjectId);
    const report = computeSubjectReadiness(subjectId, subjName, subjTopics, stateRef.current);
    const track = computeSubjectMilestones(report, stateRef.current);
    const node = track.milestones.find((m) => m.id === milestoneId);
    if (!node || !node.claimable) return false;

    mutateState((prev) => {
      const claimed = prev.profile.claimedSubjectMilestoneIds ?? [];
      if (claimed.includes(node.rewardKey)) return prev;
      const spGain = node.rewardSp ?? 0;
      const res = applyXpAndQuest(
        {
          ...prev,
          profile: {
            ...prev.profile,
            claimedSubjectMilestoneIds: [...claimed, node.rewardKey],
            bonusSkillPoints: (prev.profile.bonusSkillPoints ?? 0) + spGain,
          },
        },
        node.rewardXp,
        `Meilenstein (${subjName}): ${node.title}`,
        'milestone',
        undefined,
        node.rewardCoins
      );
      soundFx.playBossVictory(prev.profile.soundEnabled);
      pushToast(
        res.xpEarned,
        `${subjName}: ${node.shortTitle} erreicht!`,
        res.leveledUp,
        res.coinsEarned,
        0,
        spGain
      );
      return res.next;
    });
    return true;
  };

  const unlockWorldItem = (itemId: string): boolean => {
    const item = ALL_SHOP_ITEMS.find((w) => w.id === itemId);
    if (!item) return false;
    const current = stateRef.current;
    const unlocked = current.profile.unlockedWorldItems ?? [];
    if (unlocked.includes(itemId)) return false;
    const discountPct = computeActiveRpgBonuses(current.profile).worldDiscountPct;
    const finalCost = getDiscountedWorldCost(item.cost, discountPct);
    const wisdomReq = item.wisdomCost ?? 0;
    if ((current.profile.coins ?? 0) < finalCost) return false;
    if ((current.profile.wisdomSparks ?? 0) < wisdomReq) return false;

    mutateState((prev) => {
      const prevUnlocked = prev.profile.unlockedWorldItems ?? [];
      const curDiscount = computeActiveRpgBonuses(prev.profile).worldDiscountPct;
      const curCost = getDiscountedWorldCost(item.cost, curDiscount);
      if (
        prevUnlocked.includes(itemId) ||
        (prev.profile.coins ?? 0) < curCost ||
        (prev.profile.wisdomSparks ?? 0) < wisdomReq
      ) {
        return prev;
      }
      const entry: ActivityEntry = {
        id: `act-world-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: 'world',
        label: `Lern-Welt erweitert: ${item.name} (-${curCost} Münzen${wisdomReq > 0 ? `, -${wisdomReq} ✨` : ''})`,
        xpEarned: 0,
      };
      const nextUnlocked = [...prevUnlocked, itemId];
      const syncedFarm = normalizeIslandFarm(prev.profile.islandFarm, nextUnlocked);
      return {
        ...prev,
        profile: {
          ...prev.profile,
          coins: (prev.profile.coins ?? 0) - curCost,
          wisdomSparks: Math.max(0, (prev.profile.wisdomSparks ?? 0) - wisdomReq),
          unlockedWorldItems: nextUnlocked,
          islandFarm: syncedFarm,
          activityLog: [entry, ...prev.profile.activityLog].slice(0, 40),
        },
      };
    });
    soundFx.playBossVictory(stateRef.current.profile.soundEnabled);
    return true;
  };

  const plantFarmCrop = (plotId: string, cropId: IslandCropId): { ok: boolean; message: string } => {
    const crop = getCropDef(cropId);
    const current = stateRef.current;
    const farm = normalizeIslandFarm(current.profile.islandFarm, current.profile.unlockedWorldItems ?? []);
    const plot = farm.plots.find((p) => p.id === plotId);
    if (!plot) return { ok: false, message: 'Parzelle nicht gefunden.' };
    if (plot.cropId) return { ok: false, message: 'Diese Parzelle ist bereits bepflanzt.' };
    if ((crop.requiredHomesteadLevel ?? 0) > (farm.buildings.homestead ?? 0)) {
      return {
        ok: false,
        message: `Benötigt Ritter-Hof Stufe ${crop.requiredHomesteadLevel}.`,
      };
    }

    const seedCount = farm.seeds[cropId] ?? 0;
    const useSeed = seedCount > 0;
    if (!useSeed && !hasEnoughResources(farm.resources, crop.seedCost)) {
      return {
        ok: false,
        message: `Zu wenig Ressourcen (${formatResourceCost(crop.seedCost)}).`,
      };
    }

    const nowIso = new Date().toISOString();
    mutateState((prev) => {
      const f = normalizeIslandFarm(prev.profile.islandFarm, prev.profile.unlockedWorldItems ?? []);
      const sCount = f.seeds[cropId] ?? 0;
      const nextSeeds = sCount > 0 ? { ...f.seeds, [cropId]: sCount - 1 } : f.seeds;
      const nextResources = sCount > 0 ? f.resources : subtractResources(f.resources, crop.seedCost);
      const nextPlots = f.plots.map((p) =>
        p.id === plotId
          ? {
              ...p,
              cropId,
              growth: 0,
              maxGrowth: crop.growthNeeded,
              plantedAt: nowIso,
            }
          : p
      );
      return {
        ...prev,
        profile: {
          ...prev.profile,
          islandFarm: {
            ...f,
            resources: nextResources,
            seeds: nextSeeds,
            plots: nextPlots,
          },
        },
      };
    });
    soundFx.playClick(stateRef.current.profile.soundEnabled);
    return {
      ok: true,
      message: `${crop.emoji} ${crop.name} angepflanzt! Wächst durch Fokus-Sprints & Lernaktionen.`,
    };
  };

  const waterFarmPlot = (plotId: string): { ok: boolean; message: string } => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const current = stateRef.current;
    const farm = normalizeIslandFarm(current.profile.islandFarm, current.profile.unlockedWorldItems ?? []);
    const bonuses = computeIslandFarmBonuses(farm);
    const usedToday = farm.dailyWaterCount?.date === todayStr ? farm.dailyWaterCount.count : 0;
    if (usedToday >= bonuses.dailyWaterLimit) {
      return {
        ok: false,
        message: `Tages-Giesslimit erreicht (${usedToday}/${bonuses.dailyWaterLimit}). Fokus & Lernen lassen deine Felder weiter wachsen!`,
      };
    }
    const plot = farm.plots.find((p) => p.id === plotId);
    if (!plot || !plot.cropId) return { ok: false, message: 'Keine Pflanze auf dieser Parzelle.' };
    if (plot.growth >= plot.maxGrowth) return { ok: false, message: 'Dieses Feld ist bereits erntereif!' };
    if (plot.lastWateredDate === todayStr) {
      return { ok: false, message: 'Dieses Feld wurde heute schon gegossen.' };
    }

    mutateState((prev) => {
      const f = normalizeIslandFarm(prev.profile.islandFarm, prev.profile.unlockedWorldItems ?? []);
      const prevCount = f.dailyWaterCount?.date === todayStr ? f.dailyWaterCount.count : 0;
      const nextPlots = f.plots.map((p) =>
        p.id === plotId
          ? {
              ...p,
              growth: Math.min(p.maxGrowth, p.growth + 1),
              lastWateredDate: todayStr,
            }
          : p
      );
      return {
        ...prev,
        profile: {
          ...prev.profile,
          islandFarm: {
            ...f,
            plots: nextPlots,
            lastDailyWaterDate: todayStr,
            dailyWaterCount: { date: todayStr, count: prevCount + 1 },
          },
        },
      };
    });
    soundFx.playDiscovery(stateRef.current.profile.soundEnabled);
    return { ok: true, message: 'Feld gegossen (+1 Wachstum)!' };
  };

  const harvestFarmPlot = (plotId: string): { ok: boolean; message: string } => {
    const current = stateRef.current;
    const farm = normalizeIslandFarm(current.profile.islandFarm, current.profile.unlockedWorldItems ?? []);
    const plot = farm.plots.find((p) => p.id === plotId);
    if (!plot || !plot.cropId) return { ok: false, message: 'Parzelle ist leer.' };
    if (plot.growth < plot.maxGrowth) return { ok: false, message: 'Noch nicht erntereif.' };

    const crop = getCropDef(plot.cropId);
    const bonuses = computeIslandFarmBonuses(farm);
    const yieldsWithBonus = { ...crop.yields };
    if (bonuses.extraHarvestYield > 0) {
      const firstKey = Object.keys(yieldsWithBonus)[0] as keyof typeof yieldsWithBonus | undefined;
      if (firstKey) {
        yieldsWithBonus[firstKey] = (yieldsWithBonus[firstKey] ?? 0) + bonuses.extraHarvestYield;
      }
    }

    let wisdomBonus = 0;
    mutateState((prev) => {
      const f = normalizeIslandFarm(prev.profile.islandFarm, prev.profile.unlockedWorldItems ?? []);
      const nextHarvests = (f.totalHarvests ?? 0) + 1;
      if ((f.buildings.sanctuary ?? 0) >= 3 && nextHarvests % 3 === 0) {
        wisdomBonus = 1;
      }
      const nextPlots = f.plots.map((p) =>
        p.id === plotId
          ? { ...p, cropId: null, growth: 0, maxGrowth: 3, plantedAt: null }
          : p
      );
      const entry: ActivityEntry = {
        id: `act-harvest-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: 'world',
        label: `Ernte auf der Lern-Insel: ${crop.name} (${formatResourceCost(yieldsWithBonus)})`,
        xpEarned: 0,
      };
      return {
        ...prev,
        profile: {
          ...prev.profile,
          wisdomSparks: (prev.profile.wisdomSparks ?? 0) + wisdomBonus,
          islandFarm: {
            ...f,
            resources: addResources(f.resources, yieldsWithBonus),
            plots: nextPlots,
            totalHarvests: nextHarvests,
          },
          activityLog: [entry, ...prev.profile.activityLog].slice(0, 40),
        },
      };
    });
    soundFx.playQuestComplete(stateRef.current.profile.soundEnabled);
    return {
      ok: true,
      message: `${crop.emoji} ${crop.name} geerntet: ${formatResourceCost(yieldsWithBonus)}${wisdomBonus > 0 ? ' + 1 ✨' : ''}!`,
    };
  };

  const harvestAllFarmPlots = (): { ok: boolean; count: number; message: string } => {
    const current = stateRef.current;
    const farm = normalizeIslandFarm(current.profile.islandFarm, current.profile.unlockedWorldItems ?? []);
    const ready = farm.plots.filter((p) => p.cropId && p.growth >= p.maxGrowth);
    if (ready.length === 0) {
      return { ok: false, count: 0, message: 'Aktuell sind keine Felder erntereif.' };
    }

    const bonuses = computeIslandFarmBonuses(farm);
    let combined = { grain: 0, wood: 0, stone: 0, runes: 0, sparks: 0 };
    let wisdomBonus = 0;

    mutateState((prev) => {
      const f = normalizeIslandFarm(prev.profile.islandFarm, prev.profile.unlockedWorldItems ?? []);
      let nextHarvests = f.totalHarvests ?? 0;
      const nextPlots = f.plots.map((p) => {
        if (!p.cropId || p.growth < p.maxGrowth) return p;
        const crop = getCropDef(p.cropId);
        const y = { ...crop.yields };
        if (bonuses.extraHarvestYield > 0) {
          const firstKey = Object.keys(y)[0] as keyof typeof y | undefined;
          if (firstKey) y[firstKey] = (y[firstKey] ?? 0) + bonuses.extraHarvestYield;
        }
        combined = addResources(combined, y);
        nextHarvests += 1;
        if ((f.buildings.sanctuary ?? 0) >= 3 && nextHarvests % 3 === 0) {
          wisdomBonus += 1;
        }
        return { ...p, cropId: null, growth: 0, maxGrowth: 3, plantedAt: null };
      });
      const entry: ActivityEntry = {
        id: `act-harvest-all-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: 'world',
        label: `${ready.length} Felder geerntet (${formatResourceCost(combined)})`,
        xpEarned: 0,
      };
      return {
        ...prev,
        profile: {
          ...prev.profile,
          wisdomSparks: (prev.profile.wisdomSparks ?? 0) + wisdomBonus,
          islandFarm: {
            ...f,
            resources: addResources(f.resources, combined),
            plots: nextPlots,
            totalHarvests: nextHarvests,
          },
          activityLog: [entry, ...prev.profile.activityLog].slice(0, 40),
        },
      };
    });
    soundFx.playQuestComplete(stateRef.current.profile.soundEnabled);
    return {
      ok: true,
      count: ready.length,
      message: `${ready.length} Felder geerntet: ${formatResourceCost(combined)}${wisdomBonus > 0 ? ` + ${wisdomBonus} ✨` : ''}!`,
    };
  };

  const upgradeSettlementBuilding = (
    buildingId: SettlementBuildingId
  ): { ok: boolean; message: string } => {
    const def = getBuildingDef(buildingId);
    const current = stateRef.current;
    const farm = normalizeIslandFarm(current.profile.islandFarm, current.profile.unlockedWorldItems ?? []);
    const curLevel = farm.buildings[buildingId] ?? 0;
    if (curLevel >= 3) {
      return { ok: false, message: `${def.name} ist bereits auf Maximalstufe 3.` };
    }
    const nextLevelDef = def.levels[curLevel];
    if (!nextLevelDef) return { ok: false, message: 'Ausbaustufe nicht gefunden.' };

    const discountPct = computeActiveRpgBonuses(current.profile).worldDiscountPct;
    const finalCoins = getDiscountedWorldCost(nextLevelDef.coinCost, discountPct);
    if ((current.profile.coins ?? 0) < finalCoins) {
      return { ok: false, message: `Zu wenig Münzen (${finalCoins} M benötigt).` };
    }
    if (!hasEnoughResources(farm.resources, nextLevelDef.resourceCost)) {
      return {
        ok: false,
        message: `Zu wenig Ressourcen (${formatResourceCost(nextLevelDef.resourceCost)}).`,
      };
    }

    mutateState((prev) => {
      const f = normalizeIslandFarm(prev.profile.islandFarm, prev.profile.unlockedWorldItems ?? []);
      const nextBuildings = { ...f.buildings, [buildingId]: curLevel + 1 };
      const targetPlotCount = getMaxPlotsForHomestead(nextBuildings.homestead);
      const nextPlots = [...f.plots];
      while (nextPlots.length < targetPlotCount) {
        nextPlots.push({
          id: `plot-${nextPlots.length + 1}`,
          cropId: null,
          growth: 0,
          maxGrowth: 3,
          plantedAt: null,
          lastWateredDate: null,
        });
      }
      const entry: ActivityEntry = {
        id: `act-bldg-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: 'world',
        label: `Siedlung ausgebaut: ${def.name} Stufe ${curLevel + 1} (${nextLevelDef.title})`,
        xpEarned: 0,
      };
      return {
        ...prev,
        profile: {
          ...prev.profile,
          coins: Math.max(0, (prev.profile.coins ?? 0) - finalCoins),
          islandFarm: {
            ...f,
            resources: subtractResources(f.resources, nextLevelDef.resourceCost),
            buildings: nextBuildings,
            plots: nextPlots,
          },
          activityLog: [entry, ...prev.profile.activityLog].slice(0, 40),
        },
      };
    });
    soundFx.playBossVictory(stateRef.current.profile.soundEnabled);
    return {
      ok: true,
      message: `${def.emoji} ${def.name} auf Stufe ${curLevel + 1} (${nextLevelDef.title}) ausgebaut!`,
    };
  };

  const buyIslandDecor = (decorId: string): { ok: boolean; message: string } => {
    const def = getDecorDef(decorId);
    if (!def) return { ok: false, message: 'Deko nicht gefunden.' };
    const current = stateRef.current;
    const farm = normalizeIslandFarm(current.profile.islandFarm, current.profile.unlockedWorldItems ?? []);
    if (farm.ownedDecorIds.includes(decorId)) {
      return { ok: false, message: 'Bereits in deinem Insel-Inventar.' };
    }
    if (!hasEnoughResources(farm.resources, def.resourceCost)) {
      return { ok: false, message: `Fehlt: ${formatResourceCost(def.resourceCost)}.` };
    }
    mutateState((prev) => {
      const f = normalizeIslandFarm(prev.profile.islandFarm, prev.profile.unlockedWorldItems ?? []);
      return {
        ...prev,
        profile: {
          ...prev.profile,
          islandFarm: {
            ...f,
            resources: subtractResources(f.resources, def.resourceCost),
            ownedDecorIds: Array.from(new Set([...f.ownedDecorIds, decorId])),
          },
        },
      };
    });
    soundFx.playEquip(stateRef.current.profile.soundEnabled);
    return { ok: true, message: `${def.emoji} ${def.name} freigeschaltet! Du kannst es jetzt frei platzieren.` };
  };

  const placeIslandDecor = (slotId: string, decorId: string | null): { ok: boolean; message: string } => {
    const current = stateRef.current;
    const farm = normalizeIslandFarm(current.profile.islandFarm, current.profile.unlockedWorldItems ?? []);
    if (decorId && !farm.ownedDecorIds.includes(decorId)) {
      return { ok: false, message: 'Diese Deko musst du zuerst freischalten.' };
    }
    mutateState((prev) => {
      const f = normalizeIslandFarm(prev.profile.islandFarm, prev.profile.unlockedWorldItems ?? []);
      const filtered = f.placedDecor.filter(
        (item) => item.slotId !== slotId && (!decorId || item.decorId !== decorId)
      );
      const nextPlaced = decorId ? [...filtered, { slotId, decorId }] : filtered;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          islandFarm: {
            ...f,
            placedDecor: nextPlaced,
          },
        },
      };
    });
    soundFx.playClick(stateRef.current.profile.soundEnabled);
    return {
      ok: true,
      message: decorId ? 'Auf deiner Lern-Insel platziert!' : 'Platz wieder freigegeben.',
    };
  };

  const moveIslandCompanion = (
    companion: 'fynn' | 'ollie',
    slotId: string
  ): { ok: boolean; message: string } => {
    mutateState((prev) => {
      const f = normalizeIslandFarm(prev.profile.islandFarm, prev.profile.unlockedWorldItems ?? []);
      const filteredDecor = f.placedDecor.filter((item) => item.slotId !== slotId);
      return {
        ...prev,
        profile: {
          ...prev.profile,
          islandFarm: {
            ...f,
            placedDecor: filteredDecor,
            companionSlots: {
              ...(f.companionSlots ?? {}),
              [companion]: slotId,
            },
          },
        },
      };
    });
    soundFx.playCompanionHop(stateRef.current.profile.soundEnabled);
    return {
      ok: true,
      message: `${companion === 'fynn' ? 'Fynn' : 'Ollie'} ist umgezogen!`,
    };
  };

  const craftFarmRecipe = (recipeId: string): { ok: boolean; message: string } => {
    const recipe = getRecipeDef(recipeId);
    if (!recipe) return { ok: false, message: 'Rezept nicht gefunden.' };
    const current = stateRef.current;
    const farm = normalizeIslandFarm(current.profile.islandFarm, current.profile.unlockedWorldItems ?? []);
    if (recipe.requiredBuilding) {
      const lv = farm.buildings[recipe.requiredBuilding.id] ?? 0;
      if (lv < recipe.requiredBuilding.minLevel) {
        return { ok: false, message: `Benötigt ${recipe.requiredBuilding.label}.` };
      }
    }
    if (!hasEnoughResources(farm.resources, recipe.resourceCost)) {
      return { ok: false, message: `Zu wenig Ressourcen (${formatResourceCost(recipe.resourceCost)}).` };
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const smithyBonus = (farm.buildings.smithy ?? 0) >= 3 ? 1 : 0;
    let resultMsg = `${recipe.emoji} ${recipe.name} hergestellt!`;

    mutateState((prev) => {
      const f = normalizeIslandFarm(prev.profile.islandFarm, prev.profile.unlockedWorldItems ?? []);
      let nextResources = subtractResources(f.resources, recipe.resourceCost);
      let nextBuffs: IslandActiveBuff[] = [...(f.activeBuffs ?? [])];
      let nextTorches = f.expeditionTorches ?? 0;
      const nextLoadout = {
        bladeOilCharges: f.minigameLoadoutBonus?.bladeOilCharges ?? 0,
        shieldPolishCharges: f.minigameLoadoutBonus?.shieldPolishCharges ?? 0,
        lanternWickCharges: f.minigameLoadoutBonus?.lanternWickCharges ?? 0,
      };
      const nextSeeds = { ...f.seeds };
      let nextWisdomSparks = prev.profile.wisdomSparks ?? 0;
      let nextCoupon = prev.profile.dailyShopCoupon ?? null;

      const upsertBuff = (buff: IslandActiveBuff) => {
        nextBuffs = [...nextBuffs.filter((b) => b.id !== buff.id), buff];
      };

      if (recipe.id === 'tavern_stew') {
        upsertBuff({
          id: 'tavern_feast_xp',
          label: 'Ernte-Eintopf (+12 % XP)',
          remainingCharges: 4,
        });
      } else if (recipe.id === 'tavern_feast') {
        upsertBuff({
          id: 'tavern_feast_xp',
          label: 'Ritter-Festmahl (+15 % XP)',
          remainingCharges: 5,
        });
      } else if (recipe.id === 'library_ink') {
        upsertBuff({
          id: 'library_ink_growth',
          label: 'Runen-Wachstumstinte (+1 Wachstum)',
          remainingCharges: 5,
        });
      } else if (recipe.id === 'sanctuary_incense') {
        nextWisdomSparks += 1;
        upsertBuff({
          id: 'sanctuary_calm_sparks',
          label: 'Ruhe-Segen des Heiligtums',
          remainingCharges: 3,
        });
      } else if (recipe.id === 'market_coupon_8' || recipe.id === 'market_coupon_12') {
        const pct = recipe.id === 'market_coupon_12' ? 12 : 8;
        const existingPct =
          nextCoupon && nextCoupon.date === todayStr && !nextCoupon.used ? nextCoupon.discountPct : 0;
        if (pct > existingPct) {
          nextCoupon = {
            date: todayStr,
            discountPct: pct,
            label: `Handelsposten-Ernte (-${pct} %)`,
            used: false,
          };
        }
        resultMsg = `${recipe.emoji} Tages-Coupon (-${pct} %) im Real-Life Shop aktiviert (max. 20 % gesamt)!`;
      } else if (recipe.id === 'forge_torch') {
        const gain = 2 + smithyBonus;
        nextTorches += gain;
        resultMsg = `🔥 +${gain} Expeditions-Fackeln geschmiedet (Vorrat: ${nextTorches})!`;
      } else if (recipe.id === 'forge_blade_oil') {
        const gain = 2 + smithyBonus;
        nextLoadout.bladeOilCharges += gain;
        resultMsg = `⚔️ +${gain} Ladungen Runen-Klingenöl bereit für die Abenteuer-Gilde!`;
      } else if (recipe.id === 'forge_shield_polish') {
        const gain = 2 + smithyBonus;
        nextLoadout.shieldPolishCharges += gain;
        resultMsg = `🛡️ +${gain} Ladungen Schild-Politur bereit für die Abenteuer-Gilde!`;
      } else if (recipe.id === 'forge_rare_seeds') {
        nextSeeds.ember_berry = (nextSeeds.ember_berry ?? 0) + 2;
        nextSeeds.star_herb = (nextSeeds.star_herb ?? 0) + 2;
        resultMsg = '🌱 +2 Glut-Beeren-Samen & +2 Sternenkräuter-Samen erhalten!';
      }

      const entry: ActivityEntry = {
        id: `act-craft-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: 'world',
        label: `Insel-Handwerk: ${recipe.name}`,
        xpEarned: 0,
      };

      return {
        ...prev,
        profile: {
          ...prev.profile,
          wisdomSparks: nextWisdomSparks,
          dailyShopCoupon: nextCoupon,
          islandFarm: {
            ...f,
            resources: nextResources,
            seeds: nextSeeds,
            activeBuffs: nextBuffs,
            expeditionTorches: nextTorches,
            minigameLoadoutBonus: nextLoadout,
          },
          activityLog: [entry, ...prev.profile.activityLog].slice(0, 40),
        },
      };
    });
    soundFx.playEquip(stateRef.current.profile.soundEnabled);
    return { ok: true, message: resultMsg };
  };

  const buyRealLifeReward = (rewardId: string) => {
    const current = stateRef.current;
    const allCatalog = [
      ...REAL_LIFE_REWARD_CATALOG,
      ...(current.profile.customRealLifeRewards ?? []),
    ];
    const item = allCatalog.find((r) => r.id === rewardId);
    if (!item) {
      return { ok: false, message: 'Belohnung nicht gefunden.' };
    }

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const usage = getRealLifePurchaseUsage(item, current.profile.realLifePurchaseLog, now);
    if (!usage.canBuyByLimit) {
      return {
        ok: false,
        message: `Limit erreicht (${usage.used}/${usage.max} pro ${item.limitPeriod === 'day' ? 'Tag' : 'Woche'}).`,
      };
    }

    const bonuses = computeActiveRpgBonuses(current.profile);
    const farmBonuses = computeIslandFarmBonuses(current.profile.islandFarm);
    const merchant = getDailyMerchantState(todayStr);
    const pricing = computeEffectiveRealLifePrice(item, {
      skillRealLifeDiscountPct: bonuses.realLifeDiscountPct,
      farmShopDiscountPct: farmBonuses.passiveShopDiscountPct,
      heroClass: current.profile.heroClass,
      dailyMerchantDeal: merchant,
      dailyCoupon: current.profile.dailyShopCoupon,
      todayStr,
    });

    if ((current.profile.coins ?? 0) < pricing.finalCoins) {
      return { ok: false, message: 'Zu wenig Münzen.' };
    }
    if ((current.profile.wisdomSparks ?? 0) < pricing.finalWisdom) {
      return { ok: false, message: 'Zu wenig Weisheits-Funken (✨).' };
    }

    const nowIso = now.toISOString();
    const cutoffMs = now.getTime() - 14 * 24 * 60 * 60 * 1000;

    if (item.id === 'rl-streak-shield') {
      const maxShields = bonuses.maxStreakFreezes;
      if ((current.profile.streakFreezes ?? 0) >= maxShields) {
        return {
          ok: false,
          message: `Du trägst bereits das Maximum von ${maxShields} 🛡️ Streak-Schilden.`,
        };
      }
      mutateState((prev) => {
        const prunedLog = (prev.profile.realLifePurchaseLog ?? []).filter((entry) => {
          const ts = Date.parse(entry.timestamp);
          return !Number.isNaN(ts) && ts >= cutoffMs;
        });
        const logEntry: ActivityEntry = {
          id: `act-shield-${Date.now()}`,
          timestamp: nowIso,
          type: 'shop',
          label: `Streak-Schild erworben (-${pricing.finalCoins} M)`,
          xpEarned: 0,
        };
        return {
          ...prev,
          profile: {
            ...prev.profile,
            coins: Math.max(0, (prev.profile.coins ?? 0) - pricing.finalCoins),
            streakFreezes: Math.min(maxShields, (prev.profile.streakFreezes ?? 0) + 1),
            realLifePurchaseLog: [...prunedLog, { rewardId: item.id, timestamp: nowIso }],
            dailyShopCoupon:
              pricing.couponApplied && prev.profile.dailyShopCoupon
                ? { ...prev.profile.dailyShopCoupon, used: true }
                : prev.profile.dailyShopCoupon ?? null,
            activityLog: [logEntry, ...prev.profile.activityLog].slice(0, 40),
          },
        };
      });
      soundFx.playBossVictory(stateRef.current.profile.soundEnabled);
      pushToast(0, 'Streak-Schild ausgerüstet!', undefined, 0, undefined, undefined, {
        streakShields: 1,
      });
      return {
        ok: true,
        message: '🛡️ +1 Streak-Schild aktiv! Dein Lernstreak ist beim nächsten Pausentag geschützt.',
      };
    }

    if (item.category === 'surprise') {
      const roll = rollMysteryBagReward(bonuses.surpriseLuckPct);
      const createdVoucher: RealLifeVoucher | undefined = roll.voucherTemplate
        ? {
            id: `vch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            rewardId: roll.voucherTemplate.rewardId,
            title: roll.voucherTemplate.title,
            subtitle: roll.voucherTemplate.subtitle,
            category: roll.voucherTemplate.category,
            icon: roll.voucherTemplate.icon,
            durationMinutes: roll.voucherTemplate.durationMinutes,
            source: 'mystery_bag',
            acquiredAt: nowIso,
            redeemedAt: null,
          }
        : undefined;
      const couponGranted: DailyShopCoupon | undefined = roll.coupon
        ? {
            date: todayStr,
            discountPct: roll.coupon.discountPct,
            label: roll.coupon.label,
            used: false,
          }
        : undefined;

      let leveledUp: number | undefined;
      mutateState((prev) => {
        const prunedLog = (prev.profile.realLifePurchaseLog ?? []).filter((entry) => {
          const ts = Date.parse(entry.timestamp);
          return !Number.isNaN(ts) && ts >= cutoffMs;
        });
        const oldLvl = getLevelInfo(prev.profile.xp).level;
        const nextXp = prev.profile.xp + roll.xp;
        const nextLvlInfo = getLevelInfo(nextXp);
        if (nextLvlInfo.level > oldLvl) leveledUp = nextLvlInfo.level;
        const logEntry: ActivityEntry = {
          id: `act-bag-${Date.now()}`,
          timestamp: nowIso,
          type: 'surprise',
          label: `Wundertüte geöffnet: ${roll.title}`,
          xpEarned: roll.xp,
        };
        return {
          ...prev,
          profile: {
            ...prev.profile,
            xp: nextXp,
            level: nextLvlInfo.level,
            coins: Math.max(0, (prev.profile.coins ?? 0) - pricing.finalCoins) + roll.coins,
            wisdomSparks:
              Math.max(0, (prev.profile.wisdomSparks ?? 0) - pricing.finalWisdom) +
              roll.wisdomSparks,
            realLifeVouchers: createdVoucher
              ? [createdVoucher, ...(prev.profile.realLifeVouchers ?? [])]
              : prev.profile.realLifeVouchers ?? [],
            realLifePurchaseLog: [...prunedLog, { rewardId: item.id, timestamp: nowIso }],
            dailyShopCoupon: couponGranted ?? prev.profile.dailyShopCoupon ?? null,
            surpriseEventsCompleted: (prev.profile.surpriseEventsCompleted ?? 0) + 1,
            activityLog: [logEntry, ...prev.profile.activityLog].slice(0, 40),
          },
        };
      });
      soundFx.playBossVictory(stateRef.current.profile.soundEnabled);
      pushToast(roll.xp, roll.title, leveledUp, roll.coins, roll.wisdomSparks);
      return {
        ok: true,
        voucher: createdVoucher,
        message: roll.detail,
        bonusCoins: roll.coins,
        couponGranted,
      };
    }

    const voucher: RealLifeVoucher = {
      id: `vch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      rewardId: item.id,
      title: item.title,
      subtitle: item.subtitle,
      category: item.category,
      icon: item.icon,
      durationMinutes: item.durationMinutes,
      source: 'shop',
      acquiredAt: nowIso,
      redeemedAt: null,
    };

    mutateState((prev) => {
      const prunedLog = (prev.profile.realLifePurchaseLog ?? []).filter((entry) => {
        const ts = Date.parse(entry.timestamp);
        return !Number.isNaN(ts) && ts >= cutoffMs;
      });
      const logEntry: ActivityEntry = {
        id: `act-shop-${Date.now()}`,
        timestamp: nowIso,
        type: 'shop',
        label: `Real-Life Shop: ${item.title} (-${pricing.finalCoins} M${
          pricing.finalWisdom > 0 ? `, -${pricing.finalWisdom} ✨` : ''
        })`,
        xpEarned: 0,
      };
      return {
        ...prev,
        profile: {
          ...prev.profile,
          coins: Math.max(0, (prev.profile.coins ?? 0) - pricing.finalCoins),
          wisdomSparks: Math.max(0, (prev.profile.wisdomSparks ?? 0) - pricing.finalWisdom),
          realLifeVouchers: [voucher, ...(prev.profile.realLifeVouchers ?? [])],
          realLifePurchaseLog: [...prunedLog, { rewardId: item.id, timestamp: nowIso }],
          dailyShopCoupon:
            pricing.couponApplied && prev.profile.dailyShopCoupon
              ? { ...prev.profile.dailyShopCoupon, used: true }
              : prev.profile.dailyShopCoupon ?? null,
          activityLog: [logEntry, ...prev.profile.activityLog].slice(0, 40),
        },
      };
    });

    soundFx.playCoin(stateRef.current.profile.soundEnabled);
    pushToast(0, `Im Rucksack: ${item.title}`, undefined, 0);
    return {
      ok: true,
      voucher,
      message: `${item.title} liegt in deinem Gutschein-Rucksack bereit!`,
    };
  };

  const redeemRealLifeVoucher = (voucherId: string, startTimer = true): boolean => {
    const current = stateRef.current;
    const voucher = (current.profile.realLifeVouchers ?? []).find((v) => v.id === voucherId);
    if (!voucher) return false;
    const nowIso = new Date().toISOString();

    let nextTimer: ActiveRewardTimer | null | undefined = current.profile.activeRewardTimer;
    if (startTimer && voucher.durationMinutes && voucher.durationMinutes > 0) {
      nextTimer = {
        voucherId: voucher.id,
        title: voucher.title,
        icon: voucher.icon,
        durationMinutes: voucher.durationMinutes,
        endsAt: new Date(Date.now() + voucher.durationMinutes * 60 * 1000).toISOString(),
      };
    }

    mutateState((prev) => {
      const target = (prev.profile.realLifeVouchers ?? []).find((v) => v.id === voucherId);
      if (!target) return prev;
      const redeemed: RealLifeVoucher = { ...target, redeemedAt: nowIso };
      const logEntry: ActivityEntry = {
        id: `act-redeem-${Date.now()}`,
        timestamp: nowIso,
        type: 'shop',
        label: `Real-Life eingelöst: ${target.title}`,
        xpEarned: 0,
      };
      return {
        ...prev,
        profile: {
          ...prev.profile,
          realLifeVouchers: (prev.profile.realLifeVouchers ?? []).filter((v) => v.id !== voucherId),
          redeemedVoucherHistory: [
            redeemed,
            ...(prev.profile.redeemedVoucherHistory ?? []),
          ].slice(0, 60),
          activeRewardTimer: nextTimer ?? prev.profile.activeRewardTimer ?? null,
          activityLog: [logEntry, ...prev.profile.activityLog].slice(0, 40),
        },
      };
    });

    soundFx.playQuestComplete(stateRef.current.profile.soundEnabled);
    pushToast(0, `Geniess es: ${voucher.title}!`, undefined, 0);
    return true;
  };

  const clearActiveRewardTimer = () => {
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        activeRewardTimer: null,
      },
    }));
  };

  const addCustomRealLifeReward = (reward: Omit<RealLifeRewardDef, 'id' | 'isCustom'>) => {
    const created: RealLifeRewardDef = {
      ...reward,
      id: `rl-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      isCustom: true,
    };
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        customRealLifeRewards: [created, ...(prev.profile.customRealLifeRewards ?? [])],
      },
    }));
  };

  const deleteCustomRealLifeReward = (rewardId: string) => {
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        customRealLifeRewards: (prev.profile.customRealLifeRewards ?? []).filter(
          (r) => r.id !== rewardId
        ),
      },
    }));
  };

  const claimDailyBounty = () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const current = stateRef.current;
    const bounty = getDailyDirectBounty(current, todayStr);
    if (!bounty.completed) {
      return {
        ok: false,
        message: `Noch ${bounty.target - bounty.current} bis zur Direkt-Belohnung.`,
      };
    }
    if (bounty.claimed) {
      return { ok: false, message: 'Heutige Direkt-Belohnung bereits abgeholt.' };
    }

    const nowIso = new Date().toISOString();
    const voucher: RealLifeVoucher = {
      id: `vch-bounty-${Date.now()}`,
      rewardId: bounty.rewardVoucherTemplate.rewardId,
      title: bounty.rewardVoucherTemplate.title,
      subtitle: bounty.rewardVoucherTemplate.subtitle,
      category: bounty.rewardVoucherTemplate.category,
      icon: bounty.rewardVoucherTemplate.icon,
      durationMinutes: bounty.rewardVoucherTemplate.durationMinutes,
      source: 'bounty',
      acquiredAt: nowIso,
      redeemedAt: null,
    };

    let awardedXp = 0;
    let awardedCoins = 0;
    let leveled: number | undefined;
    mutateState((prev) => {
      if ((prev.profile.claimedBountyDates ?? []).includes(todayStr)) return prev;
      const res = applyXpAndQuest(
        {
          ...prev,
          profile: {
            ...prev.profile,
            realLifeVouchers: [voucher, ...(prev.profile.realLifeVouchers ?? [])],
            claimedBountyDates: [...(prev.profile.claimedBountyDates ?? []), todayStr].slice(-30),
            surpriseEventsCompleted: (prev.profile.surpriseEventsCompleted ?? 0) + 1,
          },
        },
        bounty.bonusXp,
        `Direkt-Belohnung: ${bounty.rewardVoucherTemplate.title}`,
        'surprise',
        undefined,
        bounty.bonusCoins,
        bounty.bonusWisdomSparks,
        false
      );
      awardedXp = res.xpEarned;
      awardedCoins = res.coinsEarned;
      leveled = res.leveledUp;
      return res.next;
    });

    soundFx.playBossVictory(stateRef.current.profile.soundEnabled);
    pushToast(
      awardedXp || bounty.bonusXp,
      `Direkt-Belohnung: ${voucher.title}!`,
      leveled,
      awardedCoins || bounty.bonusCoins,
      bounty.bonusWisdomSparks
    );
    return {
      ok: true,
      title: voucher.title,
      message: `${voucher.title} liegt in deinem Gutschein-Rucksack!`,
    };
  };

  const openMysteryChest = (choiceIndex: number) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const current = stateRef.current;
    const tracker = current.profile.dailyActionTracker;
    const charge = tracker?.date === todayStr ? tracker.chestCharge : 0;
    const alreadyClaimed = (current.profile.claimedChestDates ?? []).includes(todayStr);

    if (alreadyClaimed) {
      return {
        ok: false,
        title: 'Truhe bereits geöffnet',
        detail: 'Morgen wartet eine neue Überraschungs-Truhe auf dich!',
      };
    }
    if (charge < CHEST_TARGET_ACTIONS) {
      return {
        ok: false,
        title: 'Truhe noch nicht aufgeladen',
        detail: `Noch ${CHEST_TARGET_ACTIONS - charge} echte Lernaktionen bis zur Truhe.`,
      };
    }

    const bonuses = computeActiveRpgBonuses(current.profile);
    const roll = rollMysteryChestReward(bonuses.surpriseLuckPct, choiceIndex, todayStr);
    const nowIso = new Date().toISOString();
    const createdVoucher: RealLifeVoucher | undefined = roll.voucherTemplate
      ? {
          id: `vch-chest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          rewardId: roll.voucherTemplate.rewardId,
          title: roll.voucherTemplate.title,
          subtitle: roll.voucherTemplate.subtitle,
          category: roll.voucherTemplate.category,
          icon: roll.voucherTemplate.icon,
          durationMinutes: roll.voucherTemplate.durationMinutes,
          source: 'chest',
          acquiredAt: nowIso,
          redeemedAt: null,
        }
      : undefined;
    const couponGranted: DailyShopCoupon | undefined = roll.coupon
      ? {
          date: todayStr,
          discountPct: roll.coupon.discountPct,
          label: roll.coupon.label,
          used: false,
        }
      : undefined;

    let awardedXp = 0;
    let awardedCoins = 0;
    let leveled: number | undefined;
    mutateState((prev) => {
      if ((prev.profile.claimedChestDates ?? []).includes(todayStr)) return prev;
      const res = applyXpAndQuest(
        {
          ...prev,
          profile: {
            ...prev.profile,
            realLifeVouchers: createdVoucher
              ? [createdVoucher, ...(prev.profile.realLifeVouchers ?? [])]
              : prev.profile.realLifeVouchers ?? [],
            claimedChestDates: [...(prev.profile.claimedChestDates ?? []), todayStr].slice(-30),
            dailyShopCoupon: couponGranted ?? prev.profile.dailyShopCoupon ?? null,
            surpriseEventsCompleted: (prev.profile.surpriseEventsCompleted ?? 0) + 1,
          },
        },
        roll.xp,
        `Überraschungs-Truhe: ${roll.title}`,
        'surprise',
        undefined,
        roll.coins,
        roll.wisdomSparks,
        false
      );
      awardedXp = res.xpEarned;
      awardedCoins = res.coinsEarned;
      leveled = res.leveledUp;
      return res.next;
    });

    soundFx.playBossVictory(stateRef.current.profile.soundEnabled);
    pushToast(
      awardedXp || roll.xp,
      roll.title,
      leveled,
      awardedCoins || roll.coins,
      roll.wisdomSparks
    );
    return {
      ok: true,
      rarity: roll.rarity,
      title: roll.title,
      detail: roll.detail,
      voucher: createdVoucher,
      coins: awardedCoins || roll.coins,
      xp: awardedXp || roll.xp,
      wisdomSparks: roll.wisdomSparks,
      coupon: couponGranted,
    };
  };

  const claimDailyDiscoverySpot = () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const current = stateRef.current;
    if ((current.profile.claimedDiscoveryDates ?? []).includes(todayStr)) {
      return {
        ok: false,
        title: 'Heute schon entdeckt',
        detail: 'Morgen glitzert wieder ein neuer Geheim-Spot irgendwo im LernAtlas.',
      };
    }

    const spot = getDailyDiscoverySpot(todayStr, current.profile.focusRealm ?? 'both');
    const nowIso = new Date().toISOString();
    let voucher: RealLifeVoucher | undefined;
    let coinsGain = 0;
    let xpGain = 10;
    let sparksGain = 0;
    let detail = '';

    if (spot.rewardKind === 'coins') {
      coinsGain = 4;
      xpGain = 6;
      detail = '+4 Münzen & +6 XP für deine Entdeckungslust!';
    } else if (spot.rewardKind === 'sparks') {
      sparksGain = 1;
      coinsGain = 2;
      xpGain = 6;
      detail = '+1 ✨ Weisheits-Funke, +2 Münzen & +6 XP!';
    } else {
      coinsGain = 2;
      xpGain = 6;
      voucher = {
        id: `vch-spot-${Date.now()}`,
        rewardId: 'spot-pause-10',
        title: '10 Min. Kurz-Pause-Gutschein',
        subtitle: `Geheim-Fund: ${spot.title}`,
        category: 'treat',
        icon: '✨',
        durationMinutes: 10,
        source: 'discovery',
        acquiredAt: nowIso,
        redeemedAt: null,
      };
      detail = '10 Min. Kurz-Pause-Gutschein + 2 Münzen im Rucksack!';
    }

    mutateState((prev) => {
      if ((prev.profile.claimedDiscoveryDates ?? []).includes(todayStr)) return prev;
      const res = applyXpAndQuest(
        {
          ...prev,
          profile: {
            ...prev.profile,
            realLifeVouchers: voucher
              ? [voucher, ...(prev.profile.realLifeVouchers ?? [])]
              : prev.profile.realLifeVouchers ?? [],
            claimedDiscoveryDates: [...(prev.profile.claimedDiscoveryDates ?? []), todayStr].slice(
              -30
            ),
            surpriseEventsCompleted: (prev.profile.surpriseEventsCompleted ?? 0) + 1,
          },
        },
        xpGain,
        `Geheim-Spot entdeckt: ${spot.title}`,
        'surprise',
        undefined,
        coinsGain,
        sparksGain,
        false
      );
      return res.next;
    });

    soundFx.playDiscovery(stateRef.current.profile.soundEnabled);
    pushToast(xpGain, `Geheim-Spot: ${spot.title}`, undefined, coinsGain, sparksGain);
    return {
      ok: true,
      title: spot.title,
      detail,
    };
  };

  const resolveDriveFileUrl = useCallback(
    async (fileName: string): Promise<string | null> => {
      const clean = fileName.trim();
      if (!clean) return null;
      const cached = stateRef.current.profile.resourceLinks?.[clean];
      if (cached) return cached;
      if (!configRef.current.clientId) return null;
      try {
        const token = await ensureDriveToken('');
        const found = await findDriveFileByName(token, clean);
        if (found?.webViewLink) {
          setResourceLink(clean, found.webViewLink);
          return found.webViewLink;
        }
        return null;
      } catch {
        return null;
      }
    },
    [ensureDriveToken]
  );

  const addPersonalBranch = (topicId: string, title: string, summary: string, detail: string) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const newBranch: MindmapBranch = {
        id: `user-br-${Date.now()}`,
        title,
        summary,
        curiosityHook: 'Eigene Verknüpfung aus deiner Mindmap',
        isUserAdded: true,
        children: detail.trim()
          ? [{ id: `leaf-${Date.now()}`, title: 'Detail / Beispiel', detail }]
          : [],
      };
      const updated: TopicProgress = {
        ...existing,
        personalBranches: [...existing.personalBranches, newBranch],
        exploredBranchIds: [...existing.exploredBranchIds, newBranch.id],
      };
      return {
        ...prev,
        topicProgress: { ...prev.topicProgress, [topicId]: updated },
      };
    });
  };

  const updatePersonalNotes = (topicId: string, notes: string) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: { ...existing, personalNotes: notes },
        },
      };
    });
  };

  const recordTopicReview = (
    topicId: string,
    quality: 1 | 2 | 3 | 4 | 5,
    label: string,
    type: ActivityEntry['type']
  ) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const sm2 = calculateNextReview(existing, quality);
      const updated: TopicProgress = { ...existing, ...sm2 };
      const rep = computeDailyRepeat(prev, `topic:${topicId}`, 'review');
      const baseXp = quality >= 4 ? 16 : quality === 3 ? 11 : 5;
      const baseCoins = quality >= 4 ? 6 : quality === 3 ? 4 : 2;
      const xpGain = Math.max(2, Math.round(baseXp * rep.factor));
      const coinGain = rep.factor < 0.2 ? 0 : Math.max(1, Math.round(baseCoins * rep.factor));
      const finalLabel = rep.isReduced ? `${label} (Wiederholung)` : label;

      const questId =
        type === 'teddy' || type === 'curveball' || type === 'voice'
          ? 'quest-active-recall'
          : undefined;
      const { next, leveledUp, xpEarned, coinsEarned, isCrit, comboCount } = applyXpAndQuest(
        {
          ...prev,
          topicProgress: { ...prev.topicProgress, [topicId]: updated },
          profile: {
            ...prev.profile,
            dailyReviewCounts: rep.nextCounts,
          },
        },
        xpGain,
        finalLabel,
        type,
        questId,
        coinGain
      );
      if (quality >= 3) soundFx.playCorrect(prev.profile.soundEnabled);
      else soundFx.playWrong(prev.profile.soundEnabled);
      pushToast(xpEarned, finalLabel, leveledUp, coinsEarned, undefined, undefined, {
        isCrit,
        comboCount,
      });
      return next;
    });
  };

  const addCustomCurveball = (cb: Omit<CurveballQuestion, 'id' | 'createdAt'>) => {
    mutateState((prev) => {
      const newCb: CurveballQuestion = {
        ...cb,
        id: `cb-user-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        profile: {
          ...prev.profile,
          customCurveballs: [newCb, ...prev.profile.customCurveballs],
        },
      };
    });
  };

  const addCustomCurveballsBatch = (items: Omit<CurveballQuestion, 'id' | 'createdAt'>[]) => {
    if (items.length === 0) return;
    mutateState((prev) => {
      const stamp = Date.now();
      const created: CurveballQuestion[] = items.map((cb, idx) => ({
        ...cb,
        id: `cb-gem-${stamp}-${idx}`,
        createdAt: new Date().toISOString(),
      }));
      return {
        ...prev,
        profile: {
          ...prev.profile,
          customCurveballs: [...created, ...prev.profile.customCurveballs],
        },
      };
    });
  };

  const addCustomBossQuestions = (questions: BossQuestion[]) => {
    if (questions.length === 0) return;
    mutateState((prev) => {
      const existing = prev.profile.customBossQuestions ?? [];
      const seen = new Set(existing.map((q) => q.prompt.trim().toLowerCase()));
      const unique = questions.filter((q) => !seen.has(q.prompt.trim().toLowerCase()));
      if (unique.length === 0) return prev;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          customBossQuestions: [...unique, ...existing],
        },
      };
    });
  };

  const recordBossVictory = (
    title: string,
    score: number,
    total: number,
    topicIds: string[],
    subjectId?: string
  ) => {
    mutateState((prev) => {
      const ratio = total > 0 ? score / total : 0;
      const passed = ratio >= 0.6;
      const quality: 1 | 2 | 3 | 4 | 5 = ratio >= 0.85 ? 5 : ratio >= 0.65 ? 4 : ratio >= 0.45 ? 3 : 2;
      const nextProgressMap = { ...prev.topicProgress };
      for (const tid of topicIds) {
        const existing = ensureProgress(prev, tid);
        nextProgressMap[tid] = { ...existing, ...calculateNextReview(existing, quality) };
      }

      const resolvedSubjectId =
        subjectId ||
        allTopicsRef.current.find((t) => topicIds.includes(t.id))?.subjectId ||
        'ph-nms';

      const attempt: BossFightAttempt = {
        id: `boss-${Date.now()}`,
        title,
        subjectId: resolvedSubjectId,
        topicIds,
        score,
        total,
        ratio,
        passed,
        timestamp: new Date().toISOString(),
      };
      const nextBossHistory = [attempt, ...(prev.profile.bossHistory ?? [])].slice(0, 60);

      const trophy: BossTrophy = {
        id: `trophy-${Date.now()}`,
        title,
        earnedAt: attempt.timestamp,
        score,
        total,
      };
      if (score <= 0) {
        return {
          ...prev,
          topicProgress: nextProgressMap,
          profile: {
            ...prev.profile,
            bossHistory: nextBossHistory,
          },
        };
      }
      const rep = computeDailyRepeat(prev, `boss:${resolvedSubjectId}`, 'boss');
      const baseXp = passed
        ? Math.round(score * 4 + (ratio >= 0.85 ? 12 : 6))
        : Math.round(score * 2);
      const baseCoins = passed
        ? Math.round(score * 2 + (ratio >= 0.85 ? 5 : 2))
        : Math.round(score * 1);
      const xpGain = Math.max(3, Math.round(baseXp * rep.factor));
      const coinGain = rep.factor <= 0.2 ? 0 : Math.max(1, Math.round(baseCoins * rep.factor));
      const bossLabel = rep.isReduced
        ? `Boss-Fight: ${score}/${total} richtig (Wiederholung)`
        : `Boss-Fight: ${score}/${total} richtig`;

      const { next, leveledUp, xpEarned, coinsEarned } = applyXpAndQuest(
        {
          ...prev,
          topicProgress: nextProgressMap,
          profile: {
            ...prev.profile,
            bossHistory: nextBossHistory,
            bossTrophies: passed ? [trophy, ...prev.profile.bossTrophies] : prev.profile.bossTrophies,
            dailyReviewCounts: rep.nextCounts,
          },
        },
        xpGain,
        bossLabel,
        'boss',
        'quest-active-recall',
        coinGain
      );
      if (passed) soundFx.playBossVictory(prev.profile.soundEnabled);
      pushToast(xpEarned, `Boss-Fight abgeschlossen (${score}/${total})`, leveledUp, coinsEarned);
      return next;
    });
  };

  const reviewBibleVerse = (
    verseId: string,
    quality: 1 | 2 | 3 | 4 | 5,
    stage: BiblePracticeStage = 'recall'
  ) => {
    mutateState((prev) => {
      const verse = prev.bibleVerses.find((v) => v.id === verseId);
      if (!verse) return prev;
      const updatedFields = calculateVerseReview(verse, quality);
      const nextVerses = prev.bibleVerses.map((v) => (v.id === verseId ? { ...v, ...updatedFields } : v));
      const rep = computeDailyRepeat(prev, `verse:${verseId}`, 'review');
      const stageReward = getBibleStageReward(stage, quality);
      const xpGain = Math.max(1, Math.round(stageReward.baseXp * rep.factor));
      const coinGain =
        stageReward.baseCoins === 0 || rep.factor < 0.2
          ? 0
          : Math.max(1, Math.round(stageReward.baseCoins * rep.factor));
      const sparkGain = rep.canEarnWisdom && stageReward.canEarnSpark ? 1 : 0;
      const verseLabel = rep.isReduced
        ? `Bibelvers geübt (${stageReward.stageLabel}): ${verse.reference} (Wiederholung)`
        : `Bibelvers geübt (${stageReward.stageLabel}): ${verse.reference}`;

      const { next, leveledUp, xpEarned, coinsEarned, wisdomSparksEarned } = applyXpAndQuest(
        {
          ...prev,
          bibleVerses: nextVerses,
          profile: {
            ...prev.profile,
            dailyReviewCounts: rep.nextCounts,
          },
        },
        xpGain,
        verseLabel,
        'bible',
        'quest-pendenz-or-bible',
        coinGain,
        sparkGain,
        true
      );
      if (quality >= 3) soundFx.playCorrect(prev.profile.soundEnabled);
      pushToast(
        xpEarned,
        `Bibelvers (${stageReward.stageLabel}): ${verse.reference}`,
        leveledUp,
        coinsEarned,
        wisdomSparksEarned
      );
      return next;
    });
  };

  const addBibleVerse = (reference: string, text: string, theme: string, translation = 'Eigene Übersetzung') => {
    const cleanText = text.trim();
    const rawChunks = cleanText
      .split(/(?<=[.;!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const chunks = rawChunks.length > 0 ? rawChunks : [cleanText];
    const newVerse: BibleVerse = {
      id: `verse-${Date.now()}`,
      reference: reference.trim(),
      translation,
      theme: theme.trim() || 'Persönlich',
      text: cleanText,
      chunks,
      mastery: 0,
      intervalDays: 1,
      easeFactor: 2.5,
      repetitions: 0,
      nextReviewAt: new Date().toISOString(),
      lastReviewedAt: null,
      streak: 0,
    };
    mutateState((prev) => ({
      ...prev,
      bibleVerses: [newVerse, ...prev.bibleVerses],
    }));
  };

  const deleteBibleVerse = (verseId: string) => {
    mutateState((prev) => ({
      ...prev,
      bibleVerses: prev.bibleVerses.filter((v) => v.id !== verseId),
    }));
  };

  const addBook = (book: Omit<BookEntry, 'id' | 'addedAt'>) => {
    const entry: BookEntry = {
      ...book,
      id: `book-${Date.now()}`,
      addedAt: new Date().toISOString(),
    };
    mutateState((prev) => ({
      ...prev,
      books: [entry, ...prev.books],
    }));
  };

  const toggleBookFact = (bookId: string, factId: string) => {
    mutateState((prev) => {
      const book = prev.books.find((b) => b.id === bookId);
      const fact = book?.facts.find((f) => f.id === factId);
      if (!book || !fact) return prev;
      const nextMastered = !fact.mastered;
      const updatedBooks = prev.books.map((b) =>
        b.id !== bookId
          ? b
          : {
              ...b,
              lastReviewedAt: new Date().toISOString(),
              facts: b.facts.map((f) => (f.id === factId ? { ...f, mastered: nextMastered } : f)),
            }
      );
      const { next, granted, leveledUp, xpEarned, coinsEarned, wisdomSparksEarned } = adjustClaimedReward(
        { ...prev, books: updatedBooks },
        `bookfact:${bookId}:${factId}`,
        nextMastered,
        4,
        1,
        `Buch-Fact gemeistert: ${book.title}`,
        'book',
        undefined,
        1
      );
      if (granted) {
        soundFx.playXp(prev.profile.soundEnabled);
        pushToast(xpEarned, 'Buch-Fact gemeistert', leveledUp, coinsEarned, wisdomSparksEarned);
      }
      return next;
    });
  };

  const addBookFact = (bookId: string, text: string, whyItMatters: string) => {
    mutateState((prev) => ({
      ...prev,
      books: prev.books.map((b) =>
        b.id !== bookId
          ? b
          : {
              ...b,
              facts: [
                ...b.facts,
                { id: `fact-${Date.now()}`, text, whyItMatters, mastered: false },
              ],
            }
      ),
    }));
  };

  const deleteBook = (bookId: string) => {
    mutateState((prev) => ({
      ...prev,
      books: prev.books.filter((b) => b.id !== bookId),
    }));
  };

  const updateGeminiLinks = (patch: Partial<GeminiLinksConfig>) => {
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        geminiLinks: normalizeGeminiLinks({
          ...prev.profile.geminiLinks,
          ...patch,
          subjectNotebookUrls: {
            ...(prev.profile.geminiLinks?.subjectNotebookUrls ?? {}),
            ...(patch.subjectNotebookUrls ?? {}),
          },
        }),
      },
    }));
  };

  const setSubjectNotebookUrl = (subjectId: string, url: string) => {
    mutateState((prev) => {
      const current = normalizeGeminiLinks(prev.profile.geminiLinks);
      const nextMap = { ...current.subjectNotebookUrls };
      if (url.trim()) {
        nextMap[subjectId] = url.trim();
      } else {
        delete nextMap[subjectId];
      }
      return {
        ...prev,
        profile: {
          ...prev.profile,
          geminiLinks: {
            ...current,
            subjectNotebookUrls: nextMap,
          },
        },
      };
    });
  };

  const toggleSound = () => {
    mutateState((prev) => ({
      ...prev,
      profile: { ...prev.profile, soundEnabled: !prev.profile.soundEnabled },
    }));
  };

  const addCustomSubjectWithTopics = (
    subject: Omit<CustomSubject, 'id' | 'createdAt'>,
    topics: Omit<TopicRegion, 'id' | 'subjectId'>[]
  ): string => {
    const subjectId = `subj-${Date.now()}`;
    const newSubj: CustomSubject = {
      ...subject,
      id: subjectId,
      createdAt: new Date().toISOString(),
    };
    const newTopics: TopicRegion[] = topics.map((t, idx) => ({
      ...t,
      id: `${subjectId}-t${idx + 1}`,
      subjectId,
    }));

    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        customSubjects: [...(prev.profile.customSubjects ?? []), newSubj],
        customTopics: [...(prev.profile.customTopics ?? []), ...newTopics],
      },
    }));
    return subjectId;
  };

  const addPendenz = (
    item: Omit<PendenzItem, 'id' | 'createdAt' | 'status' | 'completedAt'> & { status?: PendenzStatus }
  ): string => {
    const id = `pend-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newItem: PendenzItem = {
      ...item,
      id,
      status: item.status ?? 'todo',
      createdAt: new Date().toISOString(),
      completedAt: item.status === 'done' ? new Date().toISOString() : null,
    };
    mutateState((prev) => ({
      ...prev,
      pendenzen: [newItem, ...(prev.pendenzen ?? [])],
    }));
    return id;
  };

  const updatePendenz = (id: string, patch: Partial<PendenzItem>) => {
    mutateState((prev) => ({
      ...prev,
      pendenzen: (prev.pendenzen ?? []).map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const setPendenzStatus = (id: string, status: PendenzStatus) => {
    const nowIso = new Date().toISOString();
    mutateState((prev) => {
      const current = (prev.pendenzen ?? []).find((p) => p.id === id);
      if (!current) return prev;
      const nowDone = status === 'done';
      const firstOpenSub = (current.subtasks ?? []).find((s) => !s.done)?.id ?? null;
      const updatedList = (prev.pendenzen ?? []).map((p) => {
        if (p.id !== id) return p;
        if (status === 'in_progress') {
          return {
            ...p,
            status,
            startedAt: p.startedAt ?? nowIso,
            lastWorkedAt: nowIso,
            activeSubtaskId: p.activeSubtaskId ?? firstOpenSub,
            completedAt: null,
          };
        }
        if (status === 'done') {
          return {
            ...p,
            status,
            lastWorkedAt: nowIso,
            activeSubtaskId: null,
            completedAt: nowIso,
          };
        }
        return {
          ...p,
          status,
          activeSubtaskId: null,
          completedAt: null,
        };
      });

      const reward = computePendenzReward(current);
      const { next, granted, leveledUp, xpEarned, coinsEarned } = adjustClaimedReward(
        { ...prev, pendenzen: updatedList },
        `pend:${id}`,
        nowDone,
        reward.xp,
        reward.coins,
        `Abgehakt: ${current.title}`,
        'pendenz',
        'quest-pendenz-or-bible'
      );

      if (granted) {
        if (current.category === 'exam') {
          soundFx.playBossVictory(prev.profile.soundEnabled);
        } else {
          soundFx.playCorrect(prev.profile.soundEnabled);
        }
        pushToast(xpEarned, `Erledigt: ${current.title}`, leveledUp, coinsEarned);
      }
      return next;
    });
  };

  const togglePendenzSubtask = (pendenzId: string, subtaskId: string) => {
    const nowIso = new Date().toISOString();
    mutateState((prev) => ({
      ...prev,
      pendenzen: (prev.pendenzen ?? []).map((p) => {
        if (p.id !== pendenzId) return p;
        const nextSubs = (p.subtasks ?? []).map((s) =>
          s.id !== subtaskId
            ? s
            : {
                ...s,
                done: !s.done,
                workedAt: nowIso,
                completedAt: !s.done ? nowIso : null,
              }
        );
        const toggledSub = nextSubs.find((s) => s.id === subtaskId);
        let nextActiveSub = p.activeSubtaskId ?? null;
        if (toggledSub?.done && nextActiveSub === subtaskId) {
          nextActiveSub = nextSubs.find((s) => !s.done)?.id ?? null;
        } else if (!toggledSub?.done) {
          nextActiveSub = subtaskId;
        }
        const nextStatus: PendenzStatus = p.status === 'todo' ? 'in_progress' : p.status;
        return {
          ...p,
          status: nextStatus,
          startedAt: p.startedAt ?? nowIso,
          lastWorkedAt: nowIso,
          activeSubtaskId: nextActiveSub,
          subtasks: nextSubs,
        };
      }),
    }));
  };

  const addPendenzSubtask = (pendenzId: string, label: string) => {
    const clean = label.trim();
    if (!clean) return;
    const nowIso = new Date().toISOString();
    mutateState((prev) => ({
      ...prev,
      pendenzen: (prev.pendenzen ?? []).map((p) =>
        p.id !== pendenzId
          ? p
          : {
              ...p,
              lastWorkedAt: nowIso,
              subtasks: [
                ...(p.subtasks ?? []),
                {
                  id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  label: clean,
                  done: false,
                },
              ],
            }
      ),
    }));
  };

  const setPendenzActiveSubtask = (pendenzId: string, subtaskId: string | null) => {
    const nowIso = new Date().toISOString();
    mutateState((prev) => ({
      ...prev,
      pendenzen: (prev.pendenzen ?? []).map((p) => {
        if (p.id !== pendenzId) return p;
        const nextStatus: PendenzStatus = p.status === 'todo' ? 'in_progress' : p.status;
        return {
          ...p,
          status: nextStatus,
          startedAt: p.startedAt ?? nowIso,
          lastWorkedAt: nowIso,
          activeSubtaskId: subtaskId,
          subtasks: (p.subtasks ?? []).map((s) =>
            s.id === subtaskId ? { ...s, workedAt: nowIso } : s
          ),
        };
      }),
    }));
  };

  const markQuestStarted = (step: {
    id: string;
    kind: string;
    pendenzId?: string;
    topicId?: string;
  }) => {
    const nowIso = new Date().toISOString();
    mutateState((prev) => {
      let nextPendenzen = prev.pendenzen ?? [];
      if (step.pendenzId) {
        nextPendenzen = nextPendenzen.map((p) => {
          if (p.id !== step.pendenzId) return p;
          if (p.status === 'done') return p;
          const firstOpenSub = (p.subtasks ?? []).find((s) => !s.done)?.id ?? null;
          return {
            ...p,
            status: 'in_progress' as const,
            startedAt: p.startedAt ?? nowIso,
            lastWorkedAt: nowIso,
            activeSubtaskId: p.activeSubtaskId ?? firstOpenSub,
          };
        });
      }

      let nextTopicProgress = prev.topicProgress;
      if (step.topicId) {
        const existing = ensureProgress(prev, step.topicId);
        nextTopicProgress = {
          ...prev.topicProgress,
          [step.topicId]: {
            ...existing,
            status: existing.status === 'unexplored' ? 'exploring' : existing.status,
            lastWorkedAt: nowIso,
          },
        };
      }

      return {
        ...prev,
        pendenzen: nextPendenzen,
        topicProgress: nextTopicProgress,
        profile: {
          ...prev.profile,
          startedQuestIds: {
            ...(prev.profile.startedQuestIds ?? {}),
            [step.id]: nowIso,
          },
        },
      };
    });
  };

  const deletePendenz = (id: string) => {
    mutateState((prev) => ({
      ...prev,
      pendenzen: (prev.pendenzen ?? []).filter((p) => p.id !== id),
    }));
  };

  const exportBackupJson = () =>
    JSON.stringify(
      {
        format: 'lernatlas-backup-v1',
        app: 'LernAtlas',
        exportedAt: new Date().toISOString(),
        stateVersion: state.stateVersion ?? CURRENT_STATE_VERSION,
        state,
      },
      null,
      2
    );

  const importBackupJson = (jsonStr: string): boolean => {
    try {
      const result = parseBackupPreview(jsonStr);
      if (!result.ok) return false;
      const parsed = result.state;
      if (!Array.isArray(parsed.pendenzen)) {
        parsed.pendenzen = buildStarterPendenzen();
      }
      parsed.profile.geminiLinks = normalizeGeminiLinks(parsed.profile.geminiLinks);
      if (typeof parsed.profile.coins !== 'number') {
        parsed.profile.coins = 0;
      }
      if (!Array.isArray(parsed.profile.customBossQuestions)) {
        parsed.profile.customBossQuestions = [];
      }
      if (!Array.isArray(parsed.profile.questionHistory)) {
        parsed.profile.questionHistory = [];
      }
      if (!Array.isArray(parsed.profile.geminiSessions)) {
        parsed.profile.geminiSessions = [];
      }
      if (!Array.isArray(parsed.profile.processedGeminiSessionIds)) {
        parsed.profile.processedGeminiSessionIds = [];
      }
      if (!Array.isArray(parsed.profile.claimedRewardIds)) {
        parsed.profile.claimedRewardIds = [];
      }
      if (!parsed.profile.resourceLinks || typeof parsed.profile.resourceLinks !== 'object') {
        parsed.profile.resourceLinks = {};
      }
      if (!Array.isArray(parsed.profile.unlockedWorldItems)) {
        parsed.profile.unlockedWorldItems = [];
      }
      if (!parsed.profile.subjectExamConfigs || typeof parsed.profile.subjectExamConfigs !== 'object') {
        parsed.profile.subjectExamConfigs = { ...DEFAULT_SUBJECT_EXAM_CONFIGS };
      }
      if (!Array.isArray(parsed.profile.bossHistory)) {
        parsed.profile.bossHistory = [];
      }
      if (!Array.isArray(parsed.profile.unlockedSkillIds)) {
        parsed.profile.unlockedSkillIds = [];
      }
      if (!Array.isArray(parsed.profile.claimedMilestoneIds)) {
        parsed.profile.claimedMilestoneIds = [];
      }
      if (!Array.isArray(parsed.profile.claimedAchievementIds)) {
        parsed.profile.claimedAchievementIds = Array.from(
          new Set(
            (parsed.profile.claimedMilestoneIds ?? []).map(
              (id) => LEGACY_MILESTONE_TO_ACHIEVEMENT_ID[id] ?? id
            )
          )
        );
      }
      if (!Array.isArray(parsed.profile.claimedSubjectMilestoneIds)) {
        parsed.profile.claimedSubjectMilestoneIds = [];
      }
      if (typeof parsed.profile.wisdomSparks !== 'number') {
        parsed.profile.wisdomSparks = 0;
      }
      if (!parsed.profile.dailyReviewCounts || typeof parsed.profile.dailyReviewCounts !== 'object') {
        parsed.profile.dailyReviewCounts = {};
      }
      if (!Array.isArray(parsed.profile.realLifeVouchers)) {
        parsed.profile.realLifeVouchers = [];
      }
      if (!Array.isArray(parsed.profile.redeemedVoucherHistory)) {
        parsed.profile.redeemedVoucherHistory = [];
      }
      if (!Array.isArray(parsed.profile.customRealLifeRewards)) {
        parsed.profile.customRealLifeRewards = [];
      }
      if (!Array.isArray(parsed.profile.realLifePurchaseLog)) {
        parsed.profile.realLifePurchaseLog = [];
      }
      if (!Array.isArray(parsed.profile.claimedBountyDates)) {
        parsed.profile.claimedBountyDates = [];
      }
      if (!Array.isArray(parsed.profile.claimedChestDates)) {
        parsed.profile.claimedChestDates = [];
      }
      if (!Array.isArray(parsed.profile.claimedDiscoveryDates)) {
        parsed.profile.claimedDiscoveryDates = [];
      }
      if (typeof parsed.profile.surpriseEventsCompleted !== 'number') {
        parsed.profile.surpriseEventsCompleted = 0;
      }
      mutateState(migrateStateToV2(parsed));
      return true;
    } catch {
      return false;
    }
  };

  const importGeminiSessions = (
    sessions: ImportedSessionSummary[],
    sourceLabel = 'Manueller JSON-Import'
  ): SessionImportResult => {
    if (sessions.length === 0) {
      return {
        importedSessions: 0,
        totalQuestions: 0,
        correctCount: 0,
        xpEarned: 0,
        coinsEarned: 0,
        logs: [],
      };
    }

    const result = applyGeminiSessionsToState(
      stateRef.current,
      sessions.map((session) => ({ session, sourceDocName: sourceLabel })),
      allTopicsRef.current
    );

    if (result.importedSessions > 0) {
      mutateState(result.nextState);
      soundFx.playCorrect(result.nextState.profile.soundEnabled);
      const toastLabel =
        result.totalQuestions > 0
          ? `Import: ${result.correctCount}/${result.totalQuestions} Fragen gewusst`
          : `Import: ${result.importedSessions} Session${result.importedSessions === 1 ? '' : 's'} übernommen`;
      pushToast(result.xpEarned, toastLabel, result.leveledUp, result.coinsEarned);
    }

    return {
      importedSessions: result.importedSessions,
      totalQuestions: result.totalQuestions,
      correctCount: result.correctCount,
      xpEarned: result.xpEarned,
      coinsEarned: result.coinsEarned,
      logs: result.logs,
    };
  };

  const markQuestionMastered = (questionId: string) => {
    mutateState((prev) => {
      const target = (prev.profile.questionHistory ?? []).find((q) => q.id === questionId);
      if (!target || target.result === 'correct') return prev;
      const updatedHistory = (prev.profile.questionHistory ?? []).map((q) =>
        q.id === questionId ? { ...q, result: 'correct' as const } : q
      );
      const { next, leveledUp, xpEarned, coinsEarned } = applyXpAndQuest(
        {
          ...prev,
          profile: {
            ...prev.profile,
            questionHistory: updatedHistory,
          },
        },
        5,
        'Offene Frage gemeistert',
        'voice',
        undefined,
        2
      );
      soundFx.playCorrect(prev.profile.soundEnabled);
      pushToast(xpEarned, 'Frage als verstanden abgehakt!', leveledUp, coinsEarned);
      return next;
    });
  };

  const resetAllData = () => {
    const keptLinks = normalizeGeminiLinks(stateRef.current.profile.geminiLinks);
    const keptResources = { ...(stateRef.current.profile.resourceLinks ?? {}) };
    const fresh = createInitialLearningState();
    fresh.profile.geminiLinks = keptLinks;
    fresh.profile.resourceLinks = keptResources;
    mutateState({ ...fresh, updatedAt: new Date().toISOString() });
  };

  const startFocusSprint = (durationMinutes: 15 | 25 | 45, title?: string) => {
    const now = new Date();
    const sprint: ActiveFocusSprint = {
      id: `sprint-${Date.now()}`,
      title: title?.trim() || `${durationMinutes} Min. Fokus-Sprint`,
      durationMinutes,
      startedAt: now.toISOString(),
      endsAt: new Date(now.getTime() + durationMinutes * 60 * 1000).toISOString(),
      pausedRemainingSec: null,
    };
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        activeFocusSprint: sprint,
      },
    }));
    soundFx.playClick(stateRef.current.profile.soundEnabled);
  };

  const togglePauseFocusSprint = () => {
    mutateState((prev) => {
      const active = prev.profile.activeFocusSprint;
      if (!active) return prev;
      if (active.pausedRemainingSec != null) {
        const nextEnds = new Date(Date.now() + active.pausedRemainingSec * 1000).toISOString();
        return {
          ...prev,
          profile: {
            ...prev.profile,
            activeFocusSprint: { ...active, endsAt: nextEnds, pausedRemainingSec: null },
          },
        };
      }
      const rem = Math.max(1, Math.ceil((new Date(active.endsAt).getTime() - Date.now()) / 1000));
      return {
        ...prev,
        profile: {
          ...prev.profile,
          activeFocusSprint: { ...active, pausedRemainingSec: rem },
        },
      };
    });
  };

  const cancelFocusSprint = () => {
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        activeFocusSprint: null,
      },
    }));
  };

  const completeFocusSprint = (isDemoFastForward = false) => {
    const active = stateRef.current.profile.activeFocusSprint;
    if (!active) return;
    if (isDemoFastForward && !isDemoModeRef.current) return;

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const weekKey = getIsoWeekKey(now);

    mutateState((prev) => {
      const sprint = prev.profile.activeFocusSprint;
      if (!sprint) return prev;
      const bonuses = computeActiveRpgBonuses(prev.profile);
      const prevDailyCount =
        prev.profile.dailyFocusSprintCount?.date === todayStr
          ? prev.profile.dailyFocusSprintCount.count
          : 0;
      const dimFactor = prevDailyCount >= 6 ? 0.4 : 1;

      const baseXp =
        sprint.durationMinutes >= 45 ? 42 : sprint.durationMinutes >= 25 ? 24 : 14;
      const baseCoins =
        sprint.durationMinutes >= 45 ? 16 : sprint.durationMinutes >= 25 ? 9 : 5;
      const xpWithSkill = Math.round(baseXp * (1 + bonuses.focusXpPct / 100) * dimFactor);
      const coinsFinal = Math.max(2, Math.round(baseCoins * dimFactor));

      const prevWeekly: WeeklyActionTracker =
        prev.profile.weeklyActionTracker?.weekKey === weekKey
          ? prev.profile.weeklyActionTracker
          : {
              weekKey,
              workflowSteps: 0,
              bossWins: 0,
              focusSprints: 0,
              pendenzenDone: 0,
              totalActions: 0,
            };

      const res = applyXpAndQuest(
        {
          ...prev,
          profile: {
            ...prev.profile,
            activeFocusSprint: null,
            focusSprintsCompleted: (prev.profile.focusSprintsCompleted ?? 0) + 1,
            dailyFocusSprintCount: { date: todayStr, count: prevDailyCount + 1 },
            weeklyActionTracker: {
              ...prevWeekly,
              focusSprints: prevWeekly.focusSprints + 1,
            },
          },
        },
        xpWithSkill,
        `Fokus-Sprint (${sprint.durationMinutes}m): ${sprint.title}`,
        'workflow',
        'quest-workflow',
        coinsFinal
      );

      const sprintFarmBase = normalizeIslandFarm(
        res.next.profile.islandFarm,
        res.next.profile.unlockedWorldItems ?? []
      );
      const sprintDelta = computeLearningActionFarmDelta('workflow', {
        isFocusSprint: true,
        sprintMinutes: sprint.durationMinutes,
        farm: sprintFarmBase,
      });
      const sprintFarmUpdated = applyFarmProgressFromLearning(sprintFarmBase, sprintDelta);

      soundFx.playFocusComplete(prev.profile.soundEnabled);
      pushToast(
        res.xpEarned,
        `Fokus-Sprint gemeistert (${sprint.durationMinutes} Min.)! Felder +${sprintDelta.growthTicks} Wachstum`,
        res.leveledUp,
        res.coinsEarned,
        undefined,
        undefined,
        { isCrit: res.isCrit, comboCount: res.comboCount }
      );
      return {
        ...res.next,
        profile: {
          ...res.next.profile,
          islandFarm: sprintFarmUpdated.nextFarm,
        },
      };
    });
  };

  const claimWeeklyRaid = (): { ok: boolean; message: string } => {
    const current = stateRef.current;
    const raid = getWeeklyRaidState(current);
    if (!raid.completed) {
      return { ok: false, message: `Noch ${raid.target - raid.current} bis zum Wochen-Raid-Abschluss.` };
    }
    if (raid.claimed) {
      return { ok: false, message: 'Wochen-Raid dieser Woche bereits abgeholt.' };
    }

    mutateState((prev) => {
      if ((prev.profile.claimedWeeklyChallengeKeys ?? []).includes(raid.weekKey)) return prev;
      const bonuses = computeActiveRpgBonuses(prev.profile);
      const nextShields = Math.min(
        bonuses.maxStreakFreezes,
        (prev.profile.streakFreezes ?? 0) + raid.rewardStreakShields
      );
      const res = applyXpAndQuest(
        {
          ...prev,
          profile: {
            ...prev.profile,
            streakFreezes: nextShields,
            claimedWeeklyChallengeKeys: [
              ...(prev.profile.claimedWeeklyChallengeKeys ?? []),
              raid.weekKey,
            ].slice(-12),
          },
        },
        raid.rewardXp,
        `Wochen-Raid geschafft: ${raid.title}`,
        'milestone',
        undefined,
        raid.rewardCoins,
        0,
        false,
        false
      );
      soundFx.playBossVictory(prev.profile.soundEnabled);
      pushToast(
        res.xpEarned,
        `Wochen-Raid Belohnung abgeholt!`,
        res.leveledUp,
        res.coinsEarned,
        undefined,
        undefined,
        { streakShields: raid.rewardStreakShields }
      );
      return res.next;
    });

    return { ok: true, message: 'Wochen-Raid Belohnung (+35 XP, +20 M, +1 🛡️) erhalten!' };
  };

  const petCompanion = (companion: 'fynn' | 'ollie'): boolean => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const already = stateRef.current.profile.lastFynnPetDate === todayStr;
    soundFx.playCompanionHop(stateRef.current.profile.soundEnabled);
    if (already) {
      pushToast(
        0,
        companion === 'fynn'
          ? 'Fynn wedelt fröhlich mit dem Schweif! 🦊💛'
          : 'Ollie zwinkert dir weise zu! 🦉✨',
        undefined,
        0
      );
      return false;
    }
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        lastFynnPetDate: todayStr,
        fynnBondXp: (prev.profile.fynnBondXp ?? 0) + 5,
      },
    }));
    pushToast(
      0,
      companion === 'fynn'
        ? 'Fynn freut sich! (+5 Gefährten-Bindung) 🦊💛'
        : 'Ollie plustert sich stolz auf! (+5 Gefährten-Bindung) 🦉✨',
      undefined,
      0
    );
    return true;
  };

  const recalibrateEconomyWallet = () => {
    mutateState((prev) => {
      const nextCoins = Math.round((prev.profile.coins ?? 0) * 0.55);
      const nextXp = Math.round((prev.profile.xp ?? 0) * 0.65);
      const nextLvl = getLevelInfo(nextXp).level;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          coins: nextCoins,
          xp: nextXp,
          level: nextLvl,
        },
      };
    });
    pushToast(0, 'Ökonomie-Guthaben auf neue v4-Balance kalibriert', undefined, 0);
  };

  const enterDemoMode = (scenario: DemoScenarioId = 'midgame') => {
    if (!isDemoModeRef.current) {
      realStateBackupRef.current = stateRef.current;
    }
    isDemoModeRef.current = true;
    setIsDemoMode(true);
    setDemoScenario(scenario);
    setDemoDayOffset(0);
    setState(buildDemoState(scenario, 0));
    soundFx.playDiscovery(stateRef.current.profile.soundEnabled);
    pushToast(0, `Demo-Sandbox gestartet (${scenario}) — echte Daten geschützt`, undefined, 0);
  };

  const exitDemoMode = () => {
    if (!isDemoModeRef.current) return;
    isDemoModeRef.current = false;
    setIsDemoMode(false);
    setDemoDayOffset(0);
    const restored = realStateBackupRef.current ?? loadStoredState();
    setState(restored);
    realStateBackupRef.current = null;
    if (typeof window !== 'undefined' && window.location.search.includes('demo=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('demo');
      window.history.replaceState({}, '', url.toString());
    }
    soundFx.playClick(restored.profile.soundEnabled);
    pushToast(0, 'Demo beendet · Zurück bei deinen echten Daten', undefined, 0);
  };

  const switchDemoScenario = (scenario: DemoScenarioId) => {
    if (!isDemoModeRef.current) {
      enterDemoMode(scenario);
      return;
    }
    setDemoScenario(scenario);
    setDemoDayOffset(0);
    setState(buildDemoState(scenario, 0));
    soundFx.playClick(stateRef.current.profile.soundEnabled);
  };

  const demoSimulateStudyHour = () => {
    if (!isDemoModeRef.current) return;
    mutateState((prev) => {
      const res = applyXpAndQuest(
        prev,
        62,
        'Demo-Simulation: 1 Std. fokussiertes Lernen',
        'workflow',
        'quest-workflow',
        21
      );
      soundFx.playFocusComplete(prev.profile.soundEnabled);
      pushToast(
        res.xpEarned,
        '1 Lernstunde simuliert (ausbalancierte Ausbeute)',
        res.leveledUp,
        res.coinsEarned,
        undefined,
        undefined,
        { isCrit: res.isCrit, comboCount: res.comboCount }
      );
      return res.next;
    });
  };

  const demoAdvanceDay = () => {
    if (!isDemoModeRef.current) return;
    const nextOffset = demoDayOffset + 1;
    setDemoDayOffset(nextOffset);
    const future = new Date();
    future.setDate(future.getDate() + nextOffset);
    const futureStr = future.toISOString().slice(0, 10);
    const { quests, date } = buildDefaultDailyQuests(futureStr);
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        lastActiveDate: futureStr,
        questsDate: date,
        dailyQuests: quests,
        streakDays: (prev.profile.streakDays ?? 0) + 1,
        dailyCombo: { date: futureStr, count: 0 },
        dailyActionTracker: {
          date: futureStr,
          workflowSteps: 0,
          pendenzenDone: 0,
          arenaDone: 0,
          personalDone: 0,
          chestCharge: 0,
        },
        dailyShopCoupon: null,
      },
    }));
    soundFx.playDiscovery(stateRef.current.profile.soundEnabled);
    pushToast(0, `Demo: Tag +${nextOffset} (${futureStr}) — neue Quests & Streak!`, undefined, 0);
  };

  const driveSync = useMemo<DriveSyncController>(
    () => ({
      status: driveStatus,
      clientId: driveConfig.clientId,
      syncStatusDoc: driveConfig.syncStatusDoc,
      statusDocUrl: driveConfig.statusDocUrl,
      lastStatusDocSyncedAt: driveConfig.lastStatusDocSyncedAt,
      inboxDocUrl: driveConfig.inboxDocUrl,
      lastInboxCheckedAt: driveConfig.lastInboxCheckedAt,
      lastInboxImportCount: driveConfig.lastInboxImportCount,
      userEmail: driveConfig.userEmail,
      lastSyncedAt: driveConfig.lastSyncedAt,
      hasPendingChanges,
      errorMessage: driveError,
      setClientId: setDriveClientId,
      setSyncStatusDoc: setDriveSyncStatusDoc,
      connect: connectDrive,
      disconnect: disconnectDrive,
      syncNow: syncDriveNow,
      syncStatusDocNow,
      checkGeminiInboxNow,
      pullFromDrive,
      pushToDrive,
    }),
    [
      driveStatus,
      driveConfig.clientId,
      driveConfig.syncStatusDoc,
      driveConfig.statusDocUrl,
      driveConfig.lastStatusDocSyncedAt,
      driveConfig.inboxDocUrl,
      driveConfig.lastInboxCheckedAt,
      driveConfig.lastInboxImportCount,
      driveConfig.userEmail,
      driveConfig.lastSyncedAt,
      hasPendingChanges,
      driveError,
      setDriveClientId,
      setDriveSyncStatusDoc,
      connectDrive,
      disconnectDrive,
      syncDriveNow,
      syncStatusDocNow,
      checkGeminiInboxNow,
      pullFromDrive,
      pushToDrive,
    ]
  );

  return React.createElement(
    LearningContext.Provider,
    {
      value: {
        state,
        allTopics,
        toasts,
        dismissToast,
        awardXp,
        discoverTopic,
        markBranchExplored,
        toggleBranchStar,
        toggleLernziel,
        togglePrimitiveMastered,
        toggleWorkflowStep,
        toggleWorkflowStepSkipped,
        toggleSkinningCriterion,
        setTopicConfidence,
        toggleTopicMemorized,
        recordTopicCurveballResult,
        updateSubjectExamConfig,
        selectHeroClass,
        setFocusRealm,
        themeMode,
        setThemeMode,
        toggleThemeMode,
        equipKnightGear,
        setProfileFrame,
        setHeaderCrest,
        setIslandWeather,
        setCampfirePreferences,
        unlockSkillNode,
        claimAchievement,
        claimSubjectMilestone,
        setResourceLink,
        addTopicResource,
        deleteTopicResource,
        addTopicPrimitive,
        unlockWorldItem,
        plantFarmCrop,
        waterFarmPlot,
        harvestFarmPlot,
        harvestAllFarmPlots,
        upgradeSettlementBuilding,
        buyIslandDecor,
        placeIslandDecor,
        moveIslandCompanion,
        craftFarmRecipe,
        buyRealLifeReward,
        redeemRealLifeVoucher,
        clearActiveRewardTimer,
        addCustomRealLifeReward,
        deleteCustomRealLifeReward,
        claimDailyBounty,
        openMysteryChest,
        claimDailyDiscoverySpot,
        resolveDriveFileUrl,
        addPersonalBranch,
        updatePersonalNotes,
        recordTopicReview,
        addCustomCurveball,
        addCustomCurveballsBatch,
        addCustomBossQuestions,
        recordBossVictory,
        reviewBibleVerse,
        addBibleVerse,
        deleteBibleVerse,
        addBook,
        toggleBookFact,
        addBookFact,
        deleteBook,
        updateGeminiLinks,
        setSubjectNotebookUrl,
        toggleSound,
        addCustomSubjectWithTopics,
        addPendenz,
        updatePendenz,
        setPendenzStatus,
        togglePendenzSubtask,
        addPendenzSubtask,
        setPendenzActiveSubtask,
        markQuestStarted,
        deletePendenz,
        exportBackupJson,
        importBackupJson,
        importGeminiSessions,
        markQuestionMastered,
        resetAllData,
        startFocusSprint,
        togglePauseFocusSprint,
        cancelFocusSprint,
        completeFocusSprint,
        claimWeeklyRaid,
        petCompanion,
        recalibrateEconomyWallet,
        isDemoMode,
        demoScenario,
        demoDayOffset,
        enterDemoMode,
        exitDemoMode,
        switchDemoScenario,
        demoSimulateStudyHour,
        demoAdvanceDay,
        driveSync,
      },
    },
    children
  );
};

export function useLearningStore(): LearningContextValue {
  const ctx = useContext(LearningContext);
  if (!ctx) throw new Error('useLearningStore must be used inside LearningProvider');
  return ctx;
}
