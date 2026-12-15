export type WorldId = 'ph-nms' | 'bible' | 'books' | string;

export type FocusRealm = 'study' | 'both' | 'personal';

export type ThemeMode = 'crimson' | 'gold' | 'light' | 'hollow' | 'emerald' | 'astral';

export type KnightGearSlot = 'shield' | 'sword' | 'cape' | 'lantern' | 'boots';

export interface EquippedKnightGear {
  shield: string;
  sword: string;
  cape: string;
  lantern: string;
  boots: string;
}

export type KnightAbilityId =
  | 'iron_shield'
  | 'rune_sword'
  | 'feather_boots'
  | 'shadow_dash'
  | 'soul_lantern'
  | 'focus_aura';

export type ProfileFrameId =
  | 'classic'
  | 'ember_pulse'
  | 'rune_orbit'
  | 'soul_halo'
  | 'champion_crown';

export type HeaderCrestId =
  | 'standard'
  | 'iron_shield'
  | 'owl_quill'
  | 'crimson_blades'
  | 'dragon_crown';

export type IslandWeatherId =
  | 'auto'
  | 'aurora'
  | 'golden_hour'
  | 'fireflies'
  | 'starfall';

export type IslandResourceId = 'grain' | 'wood' | 'stone' | 'runes' | 'sparks';

export type IslandCropId =
  | 'gold_wheat'
  | 'iron_sapling'
  | 'star_herb'
  | 'rune_moss'
  | 'ember_berry';

export type SettlementBuildingId =
  | 'homestead'
  | 'smithy'
  | 'library'
  | 'sanctuary'
  | 'tavern'
  | 'trading_post';

export type IslandBuffId =
  | 'tavern_feast_xp'
  | 'library_ink_growth'
  | 'smithy_blade_oil'
  | 'smithy_aegis_plate'
  | 'sanctuary_calm_sparks';

export type IslandResourceBag = Record<IslandResourceId, number>;

export interface IslandFarmPlot {
  id: string;
  cropId: IslandCropId | null;
  growth: number;
  maxGrowth: number;
  plantedAt?: string | null;
  lastWateredDate?: string | null;
}

export interface IslandPlacedDecor {
  slotId: string;
  decorId: string;
}

export interface IslandActiveBuff {
  id: IslandBuffId;
  label: string;
  remainingCharges: number;
  expiresDate?: string | null;
  minigameBonus?: {
    attackBonus?: number;
    shieldBonus?: number;
    speedBonus?: number;
  };
}

export interface IslandFarmState {
  resources: IslandResourceBag;
  seeds: Partial<Record<IslandCropId, number>>;
  plots: IslandFarmPlot[];
  buildings: Record<SettlementBuildingId, number>;
  ownedDecorIds: string[];
  placedDecor: IslandPlacedDecor[];
  companionSlots?: {
    fynn?: string;
    ollie?: string;
  };
  activeBuffs: IslandActiveBuff[];
  expeditionTorches: number;
  minigameLoadoutBonus?: {
    bladeOilCharges: number;
    shieldPolishCharges: number;
    lanternWickCharges: number;
  };
  totalHarvests: number;
  lastDailyWaterDate?: string | null;
  dailyWaterCount?: {
    date: string;
    count: number;
  };
}

export type CampfireAmbientId = 'campfire' | 'rain' | 'wind' | 'lofi' | 'silence';

export type ActiveView =
  | 'map'
  | 'compass'
  | 'tracker'
  | 'skills'
  | 'trophies'
  | 'deadlines'
  | 'world'
  | 'shop'
  | 'explorer'
  | 'teddy'
  | 'curveball'
  | 'boss'
  | 'bible'
  | 'books';

export type StudyWorkflowStepId =
  | 'pre_study'
  | 'mindmap'
  | 'seminar_details'
  | 'skin_mindmap'
  | 'curveballs_flashcards';

export type MindmapSkinningCriterionId =
  | 'grouped'
  | 'reflective'
  | 'interconnected'
  | 'non_verbal'
  | 'directional'
  | 'emphasized';

export type MindmapSkinningChecklist = Partial<Record<MindmapSkinningCriterionId, boolean>>;

export type SpickerStatus = 'none' | 'draft' | 'ready' | 'tested';

export type ExamOutcome = 'upcoming' | 'taken_waiting' | 'passed' | 'failed';

export interface SubjectExamConfig {
  subjectId: string;
  examDate?: string;
  examFormat?: string;
  targetGrade?: string;
  spickerAllowed: boolean;
  spickerStatus: SpickerStatus;
  spickerNotes?: string;
  pastExamDone?: boolean;
  oralPracticeDone?: boolean;
  notes?: string;
  examOutcome?: ExamOutcome;
  achievedGrade?: string;
  examReflection?: string;
  examCompletedAt?: string | null;
}

export interface BossFightAttempt {
  id: string;
  title: string;
  subjectId: string;
  topicIds: string[];
  score: number;
  total: number;
  ratio: number;
  passed: boolean;
  timestamp: string;
}

export type HeroClassId = 'knight' | 'fighter' | 'architect' | 'chronicler';

export interface TopicResourceLink {
  id: string;
  label: string;
  url: string;
  kind?: 'pdf' | 'drive' | 'mindmap' | 'link';
}

export type RegionStatus = 'unexplored' | 'discovered' | 'exploring' | 'mastered';
export type DecayStatus = 'unexplored' | 'fresh' | 'due_soon' | 'overdue';

export interface MindmapLeaf {
  id: string;
  title: string;
  detail: string;
  example?: string;
}

export interface MindmapBranch {
  id: string;
  title: string;
  summary: string;
  curiosityHook: string;
  children: MindmapLeaf[];
  isUserAdded?: boolean;
}

export interface CurveballQuestion {
  id: string;
  topicId: string;
  question: string;
  trapHint: string;
  idealAnswer: string;
  difficulty: 'tricky' | 'fies' | 'boss';
  isUserCreated?: boolean;
  isAiGenerated?: boolean;
  createdAt?: string;
}

export interface BossQuestion {
  id: string;
  topicId: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TeddyPrompt {
  id: string;
  title: string;
  scenario: string;
  keyConcepts: string[];
}

export interface PrimitiveCard {
  id: string;
  term: string;
  definition: string;
  example: string;
}

export interface TopicRegion {
  id: string;
  subjectId: string;
  number: number;
  title: string;
  subtitle: string;
  regionName: string;
  coords: { x: number; y: number };
  connections: string[];
  bigPicture: string;
  whyItMatters: string;
  boneStructure: MindmapBranch[];
  lernziele: string[];
  sourceFiles: string[];
  curveballs: CurveballQuestion[];
  bossQuestions: BossQuestion[];
  teddyPrompts: TeddyPrompt[];
  primitives: PrimitiveCard[];
}

export interface TopicProgress {
  topicId: string;
  status: RegionStatus;
  mastery: number; // 0..100
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: string | null;
  lastReviewedAt: string | null;
  exploredBranchIds: string[];
  starredBranchIds: string[];
  completedLernziele: number[];
  personalBranches: MindmapBranch[];
  personalNotes: string;
  masteredPrimitives: string[];
  workflowSteps?: Partial<Record<StudyWorkflowStepId, boolean>>;
  skippedWorkflowSteps?: Partial<Record<StudyWorkflowStepId, boolean>>;
  skinningChecklist?: MindmapSkinningChecklist;
  lastWorkedAt?: string | null;
  confidence?: 1 | 2 | 3 | 4 | 5;
  memorized?: boolean;
  curveballsPassed?: number;
  curveballsAttempted?: number;
  customResources?: TopicResourceLink[];
  personalPrimitives?: PrimitiveCard[];
}

export type BiblePracticeStage = 'chunks' | 'cloze' | 'initials' | 'recall';

export interface BibleVerse {
  id: string;
  reference: string;
  translation: string;
  text: string;
  theme: string;
  chunks: string[];
  mastery: number;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  nextReviewAt: string | null;
  lastReviewedAt: string | null;
  streak: number;
}

export interface BookFact {
  id: string;
  text: string;
  whyItMatters: string;
  mastered: boolean;
}

export interface BookEntry {
  id: string;
  title: string;
  author: string;
  category: string;
  bigPicture: string;
  facts: BookFact[];
  curveballs: CurveballQuestion[];
  tags: string[];
  addedAt: string;
  lastReviewedAt?: string | null;
}

export interface DailyQuest {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  xpReward: number;
  completed: boolean;
  actionView: ActiveView;
  topicId?: string;
}

export interface CustomSubject {
  id: string;
  name: string;
  subtitle: string;
  accentColor: string;
  bigPicture: string;
  createdAt: string;
}

export interface BossTrophy {
  id: string;
  title: string;
  earnedAt: string;
  score: number;
  total: number;
}

export interface ActivityEntry {
  id: string;
  timestamp: string;
  type:
    | 'discover'
    | 'teddy'
    | 'curveball'
    | 'boss'
    | 'bible'
    | 'book'
    | 'voice'
    | 'mindmap'
    | 'pendenz'
    | 'workflow'
    | 'world'
    | 'milestone'
    | 'achievement'
    | 'skill'
    | 'shop'
    | 'surprise';
  label: string;
  xpEarned: number;
}

export type PendenzCategory = 'exam' | 'task';
export type PendenzStatus = 'todo' | 'in_progress' | 'done';

export interface PendenzSubtask {
  id: string;
  label: string;
  done: boolean;
  workedAt?: string | null;
  completedAt?: string | null;
}

export interface PendenzItem {
  id: string;
  title: string;
  category: PendenzCategory;
  kindLabel: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:MM
  estimatedMinutes: number;
  subjectId?: string;
  linkedTopicIds?: string[];
  notes?: string;
  subtasks?: PendenzSubtask[];
  status: PendenzStatus;
  createdAt: string;
  startedAt?: string | null;
  lastWorkedAt?: string | null;
  activeSubtaskId?: string | null;
  completedAt?: string | null;
}

export interface GeminiLinksConfig {
  geminiChatUrl: string;
  notebookUrl: string;
  subjectNotebookUrls: Record<string, string>;
  driveFolderUrl: string;
}

export type QuizQuestionOutcome = 'correct' | 'partial' | 'missed';

export interface QuizQuestionRecord {
  id: string;
  sessionId: string;
  timestamp: string;
  itemType: 'topic' | 'bible' | 'book';
  itemId: string;
  question: string;
  userAnswerSummary?: string;
  result: QuizQuestionOutcome;
  idealAnswer?: string;
  tip?: string;
  source?: 'gemini' | 'cockpit';
}

export interface GeminiSessionRecord {
  sessionId: string;
  timestamp: string;
  sourceDocName?: string;
  summary: string;
  totalQuestions: number;
  correctCount: number;
  partialCount: number;
  missedCount: number;
  xpEarned: number;
  coinsEarned: number;
  topicIds: string[];
}

export type RealLifeRewardCategory = 'gaming' | 'treat' | 'lifestyle' | 'epic' | 'surprise';

export type RealLifeRewardLimitPeriod = 'day' | 'week';

export interface RealLifeRewardDef {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: RealLifeRewardCategory;
  icon: string;
  coinCost: number;
  wisdomCost?: number;
  durationMinutes?: number;
  limitPeriod: RealLifeRewardLimitPeriod;
  limitCount: number;
  isCustom?: boolean;
}

export interface RealLifeVoucher {
  id: string;
  rewardId: string;
  title: string;
  subtitle: string;
  category: RealLifeRewardCategory;
  icon: string;
  durationMinutes?: number;
  source: 'shop' | 'bounty' | 'chest' | 'mystery_bag' | 'discovery';
  acquiredAt: string;
  redeemedAt?: string | null;
}

export interface DailyActionTracker {
  date: string;
  workflowSteps: number;
  pendenzenDone: number;
  arenaDone: number;
  personalDone: number;
  chestCharge: number;
}

export interface DailyShopCoupon {
  date: string;
  discountPct: number;
  label: string;
  used: boolean;
}

export interface ActiveRewardTimer {
  voucherId: string;
  title: string;
  icon: string;
  durationMinutes: number;
  endsAt: string;
}

export interface ClaimedRewardGrant {
  xp: number;
  coins: number;
  sparks: number;
  date?: string;
  trackerKind?: 'workflow' | 'pendenz' | 'arena' | 'personal';
}

export interface ActiveFocusSprint {
  id: string;
  title: string;
  durationMinutes: number;
  startedAt: string;
  endsAt: string;
  pausedRemainingSec?: number | null;
}

export interface WeeklyActionTracker {
  weekKey: string;
  workflowSteps: number;
  bossWins: number;
  focusSprints: number;
  pendenzenDone: number;
  totalActions: number;
}

export interface DailyComboState {
  date: string;
  count: number;
}

export interface UserProfile {
  xp: number;
  coins: number;
  level: number;
  streakDays: number;
  lastActiveDate: string;
  soundEnabled: boolean;
  geminiLinks: GeminiLinksConfig;
  dailyQuests: DailyQuest[];
  questsDate: string;
  customSubjects: CustomSubject[];
  customTopics: TopicRegion[];
  customCurveballs: CurveballQuestion[];
  customBossQuestions: BossQuestion[];
  bossTrophies: BossTrophy[];
  activityLog: ActivityEntry[];
  questionHistory: QuizQuestionRecord[];
  geminiSessions: GeminiSessionRecord[];
  processedGeminiSessionIds: string[];
  claimedRewardIds: string[];
  resourceLinks: Record<string, string>;
  unlockedWorldItems: string[];
  subjectExamConfigs?: Record<string, SubjectExamConfig>;
  bossHistory?: BossFightAttempt[];
  heroClass?: HeroClassId | null;
  focusRealm?: FocusRealm;
  themeMode?: ThemeMode;
  unlockedSkillIds?: string[];
  claimedMilestoneIds?: string[];
  claimedAchievementIds?: string[];
  claimedSubjectMilestoneIds?: string[];
  wisdomSparks?: number;
  lastPersonalActivityDate?: string;
  dailyReviewCounts?: Record<string, { date: string; count: number }>;
  bonusSkillPoints?: number;
  spentSkillPoints?: number;
  startedQuestIds?: Record<string, string>;
  realLifeVouchers?: RealLifeVoucher[];
  redeemedVoucherHistory?: RealLifeVoucher[];
  customRealLifeRewards?: RealLifeRewardDef[];
  realLifePurchaseLog?: Array<{ rewardId: string; timestamp: string }>;
  dailyActionTracker?: DailyActionTracker;
  claimedBountyDates?: string[];
  claimedChestDates?: string[];
  claimedDiscoveryDates?: string[];
  dailyShopCoupon?: DailyShopCoupon | null;
  surpriseEventsCompleted?: number;
  activeRewardTimer?: ActiveRewardTimer | null;
  claimedRewardGrants?: Record<string, ClaimedRewardGrant>;
  streakFreezes?: number;
  dailyCombo?: DailyComboState;
  focusSprintsCompleted?: number;
  dailyFocusSprintCount?: { date: string; count: number };
  activeFocusSprint?: ActiveFocusSprint | null;
  weeklyActionTracker?: WeeklyActionTracker;
  claimedWeeklyChallengeKeys?: string[];
  lastFynnPetDate?: string;
  fynnBondXp?: number;
  equippedKnightGear?: Partial<EquippedKnightGear>;
  campfireAmbient?: CampfireAmbientId;
  campfireVolume?: number;
  activeProfileFrame?: ProfileFrameId;
  activeHeaderCrest?: HeaderCrestId;
  activeIslandWeather?: IslandWeatherId;
  islandFarm?: IslandFarmState;
}

export interface LearningState {
  stateVersion?: number;
  profile: UserProfile;
  topicProgress: Record<string, TopicProgress>;
  bibleVerses: BibleVerse[];
  books: BookEntry[];
  pendenzen: PendenzItem[];
  updatedAt?: string;
}
