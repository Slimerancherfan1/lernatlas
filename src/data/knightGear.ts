import {
  EquippedKnightGear,
  KnightGearSlot,
  LearningState,
  TopicRegion,
  UserProfile,
} from '../types/learning';
import { getLevelInfo } from '../utils/spacedRepetition';

export type KnightGearRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface KnightGearItemDef {
  id: string;
  slot: KnightGearSlot;
  name: string;
  rarity: KnightGearRarity;
  tagline: string;
  description: string;
  unlockLabel: string;
  isUnlocked: (state: LearningState, allTopics: TopicRegion[]) => boolean;
}

export const KNIGHT_GEAR_SLOTS: { id: KnightGearSlot; label: string; shortLabel: string }[] = [
  { id: 'shield', label: 'Schild', shortLabel: 'Schild' },
  { id: 'sword', label: 'Schwert', shortLabel: 'Schwert' },
  { id: 'cape', label: 'Umhang', shortLabel: 'Umhang' },
  { id: 'lantern', label: 'Laterne', shortLabel: 'Laterne' },
];

export const DEFAULT_KNIGHT_GEAR: EquippedKnightGear = {
  shield: 'shield_iron',
  sword: 'sword_steel',
  cape: 'cape_traveler',
  lantern: 'lantern_ember',
};

function countCompletedWorkflowSteps(state: LearningState): number {
  let total = 0;
  for (const progress of Object.values(state.topicProgress ?? {})) {
    const steps = progress.workflowSteps ?? {};
    for (const done of Object.values(steps)) {
      if (done) total += 1;
    }
  }
  return total;
}

function countPassedBosses(state: LearningState): number {
  return (state.profile.bossHistory ?? []).filter((b) => b.passed).length;
}

function countHighScoreBosses(state: LearningState): number {
  return (state.profile.bossHistory ?? []).filter((b) => b.passed && b.ratio >= 0.8).length;
}

function countPassedExams(state: LearningState): number {
  return Object.values(state.profile.subjectExamConfigs ?? {}).filter(
    (cfg) => cfg.examOutcome === 'passed'
  ).length;
}

export const KNIGHT_GEAR_CATALOG: KnightGearItemDef[] = [
  // ===================== SCHILDE =====================
  {
    id: 'shield_iron',
    slot: 'shield',
    name: 'Knappen-Rundschild',
    rarity: 'common',
    tagline: 'Solider Eisenbeschlag für den Aufbruch',
    description: 'Ein schlichter, vernieteter Rundschild aus dem Ritter-Atelier — treuer Schutz seit Tag 1.',
    unlockLabel: 'Starter-Ausrüstung',
    isUnlocked: () => true,
  },
  {
    id: 'shield_guardian',
    slot: 'shield',
    name: 'Wächter-Schild der Struktur',
    rarity: 'rare',
    tagline: 'Goldgerahmter Wappenschild gegen Zeitdruck',
    description: 'Geschmiedet für disziplinierte Planung und verlässliche Routine über alle Fächer hinweg.',
    unlockLabel: 'Level 3, Klasse Ritter oder 3 erledigte Pendenzen',
    isUnlocked: (state) => {
      const lvl = getLevelInfo(state.profile.xp ?? 0).level;
      const donePendenzen = (state.pendenzen ?? []).filter((p) => p.status === 'done').length;
      return lvl >= 3 || state.profile.heroClass === 'knight' || donePendenzen >= 3;
    },
  },
  {
    id: 'shield_aegis',
    slot: 'shield',
    name: 'Karmesin-Ägis',
    rarity: 'epic',
    tagline: 'Scharfkantiger Prunkschild in Schwarz-Rot-Gold',
    description: 'Trägt die Spuren echter Prüfungs-Gefechte und schirmt Ablenkungen im Fokus-Sprint ab.',
    unlockLabel: '1 bestandener Bosskampf oder 3 Fokus-Sprints',
    isUnlocked: (state) =>
      countPassedBosses(state) >= 1 || (state.profile.focusSprintsCompleted ?? 0) >= 3,
  },
  {
    id: 'shield_radiant',
    slot: 'shield',
    name: 'Goldener Runen-Schild',
    rarity: 'legendary',
    tagline: 'Leuchtende Schutzrune der Meisterschaft',
    description: 'Ein legendärer Wappenschild mit leuchtender Gold-Rune — Zeichen unerschütterlicher Prüfungsreife.',
    unlockLabel: 'Level 6, 3 bestandene Bosskämpfe oder Ruhmes-Banner',
    isUnlocked: (state) => {
      const lvl = getLevelInfo(state.profile.xp ?? 0).level;
      const unlockedWorld = state.profile.unlockedWorldItems ?? [];
      return (
        lvl >= 6 || countPassedBosses(state) >= 3 || unlockedWorld.includes('trophy_banner')
      );
    },
  },

  // ===================== SCHWERTER =====================
  {
    id: 'sword_steel',
    slot: 'sword',
    name: 'Klinge des Lehrlings',
    rarity: 'common',
    tagline: 'Ausbalanciertes Stahlschwert für klare Gedanken',
    description: 'Dein verlässliches Werkzeug, um Stoff in präzise Strukturen und Mindmaps zu schneiden.',
    unlockLabel: 'Starter-Ausrüstung',
    isUnlocked: () => true,
  },
  {
    id: 'sword_quill',
    slot: 'sword',
    name: 'Feder-Degen des Wissens',
    rarity: 'rare',
    tagline: 'Filigrane Klinge für scharfe Verknüpfungen',
    description: 'Leicht, präzise und wie geschaffen für GRINDE-Mindmaps, Querverbindungen und Tiefengedächtnis.',
    unlockLabel: '3 Workflow-Schritte oder Klasse Architekt / Chronist',
    isUnlocked: (state) =>
      countCompletedWorkflowSteps(state) >= 3 ||
      state.profile.heroClass === 'architect' ||
      state.profile.heroClass === 'chronicler',
  },
  {
    id: 'sword_crimson',
    slot: 'sword',
    name: 'Karmesin-Klinge',
    rarity: 'epic',
    tagline: 'Schweres Arena-Schwert mit rubinroter Schneide',
    description: 'Entwickelt für knackige Curveballs und hitzige Prüfungs-Bosskämpfe unter Zeitdruck.',
    unlockLabel: '1 bestandener Bosskampf oder Klasse Kämpfer',
    isUnlocked: (state) =>
      countPassedBosses(state) >= 1 || state.profile.heroClass === 'fighter',
  },
  {
    id: 'sword_runeblade',
    slot: 'sword',
    name: 'Runenschwert der Meisterschaft',
    rarity: 'legendary',
    tagline: 'Goldgravierte Klinge mit schwebendem Runenfunken',
    description: 'Bündelt die Erfahrung aus Skills, Boss-Siegen und tiefem Verständnis in einem einzigen Hieb.',
    unlockLabel: 'Level 6, 6 Skills oder 2 Bosskämpfe mit ≥ 80 %',
    isUnlocked: (state) => {
      const lvl = getLevelInfo(state.profile.xp ?? 0).level;
      const skills = (state.profile.unlockedSkillIds ?? []).length;
      return lvl >= 6 || skills >= 6 || countHighScoreBosses(state) >= 2;
    },
  },

  // ===================== UMHÄNGE =====================
  {
    id: 'cape_traveler',
    slot: 'cape',
    name: 'Wanderer-Umhang',
    rarity: 'common',
    tagline: 'Dunkler Reise-Mantel mit dezentem Goldsaum',
    description: 'Schützt vor rauem Semester-Wind auf den ersten Schritten über die Lern-Weltkarte.',
    unlockLabel: 'Starter-Ausrüstung',
    isUnlocked: () => true,
  },
  {
    id: 'cape_crimson',
    slot: 'cape',
    name: 'Karmesin-Mantel des Ateliers',
    rarity: 'rare',
    tagline: 'Edler Ritter-Umhang in tiefem Karmesinrot',
    description: 'Das klassische Gewand der fokussierten Abendsessions am knisternden Lagerfeuer.',
    unlockLabel: '3 Tage Streak oder 2 Fokus-Sprints',
    isUnlocked: (state) =>
      (state.profile.streakDays ?? 0) >= 3 || (state.profile.focusSprintsCompleted ?? 0) >= 2,
  },
  {
    id: 'cape_cartographer',
    slot: 'cape',
    name: 'Gold-Umhang des Kartografen',
    rarity: 'epic',
    tagline: 'Schimmernder Gold-Umhang mit Kompass-Naht',
    description: 'Verleiht deinem Ritter eine unverwechselbare Präsenz über alle Module und Pfade hinweg.',
    unlockLabel: 'Level 5 oder Insel-Gear «Umhang des Kartografen»',
    isUnlocked: (state) => {
      const lvl = getLevelInfo(state.profile.xp ?? 0).level;
      return lvl >= 5 || (state.profile.unlockedWorldItems ?? []).includes('hero_cape');
    },
  },
  {
    id: 'cape_starlight',
    slot: 'cape',
    name: 'Sternenmantel der Weisheit',
    rarity: 'legendary',
    tagline: 'Mitternachtsmantel durchwoben von Sternenfunken',
    description: 'Gewoben aus Bibelvers-Tiefe, Buch-Erkenntnissen und stillen Weisheits-Momenten.',
    unlockLabel: '8 Weisheits-Funken oder 3 Bibelverse mit ≥ 60 % Mastery',
    isUnlocked: (state) => {
      const masteredVerses = (state.bibleVerses ?? []).filter((v) => v.mastery >= 60).length;
      return (state.profile.wisdomSparks ?? 0) >= 8 || masteredVerses >= 3;
    },
  },

  // ===================== LATERNEN =====================
  {
    id: 'lantern_ember',
    slot: 'lantern',
    name: 'Glut-Laterne',
    rarity: 'common',
    tagline: 'Warmes Lagerfeuer-Licht für späte Lerneinheiten',
    description: 'Erhellt die ersten dunklen Gebiete im Nebel des Krieges mit ruhigem Bernstein-Schein.',
    unlockLabel: 'Starter-Ausrüstung',
    isUnlocked: () => true,
  },
  {
    id: 'lantern_wisdom',
    slot: 'lantern',
    name: 'Ollies Sternen-Laterne',
    rarity: 'rare',
    tagline: 'Leuchtet durch Bibelverse und Buch-Kapitel',
    description: 'Ein sanft pulsierendes Sternenlicht, das tiefes Verstehen und Reflexion begleitet.',
    unlockLabel: '5 Weisheits-Funken oder Insel-Gear «Ollies Weisheits-Laterne»',
    isUnlocked: (state) =>
      (state.profile.wisdomSparks ?? 0) >= 5 ||
      (state.profile.unlockedWorldItems ?? []).includes('ollie_lantern'),
  },
  {
    id: 'lantern_soul',
    slot: 'lantern',
    name: 'Seelen-Laterne',
    rarity: 'epic',
    tagline: 'Ruhiges, klares Seelenlicht für Deep Work',
    description: 'Inspiriert von stillen unterirdischen Hallen — hält den Geist bei langen Fokus-Sprints glasklar.',
    unlockLabel: '3 Fokus-Sprints oder 8 abgehakte Lernaktionen',
    isUnlocked: (state) =>
      (state.profile.focusSprintsCompleted ?? 0) >= 3 ||
      (state.profile.claimedRewardIds ?? []).length >= 8,
  },
  {
    id: 'lantern_sunfire',
    slot: 'lantern',
    name: 'Sonnengold-Reliquie',
    rarity: 'legendary',
    tagline: 'Strahlende Reliquie bestandener Modul-Prüfungen',
    description: 'Ihr unerschütterliches Goldlicht kündet von gemeisterten Prüfungen und echter Ausdauer.',
    unlockLabel: 'Level 7 oder 1 bestandene Modul-Prüfung',
    isUnlocked: (state) => {
      const lvl = getLevelInfo(state.profile.xp ?? 0).level;
      return lvl >= 7 || countPassedExams(state) >= 1;
    },
  },
];

export function getKnightGearItem(id: string): KnightGearItemDef | undefined {
  return KNIGHT_GEAR_CATALOG.find((item) => item.id === id);
}

export function getKnightGearForSlot(slot: KnightGearSlot): KnightGearItemDef[] {
  return KNIGHT_GEAR_CATALOG.filter((item) => item.slot === slot);
}

export function resolveEquippedKnightGear(profile?: UserProfile | null): EquippedKnightGear {
  const raw = profile?.equippedKnightGear ?? {};
  const resolveSlot = (slot: KnightGearSlot, fallback: string): string => {
    const candidate = raw[slot];
    if (candidate && KNIGHT_GEAR_CATALOG.some((i) => i.id === candidate && i.slot === slot)) {
      return candidate;
    }
    return fallback;
  };
  return {
    shield: resolveSlot('shield', DEFAULT_KNIGHT_GEAR.shield),
    sword: resolveSlot('sword', DEFAULT_KNIGHT_GEAR.sword),
    cape: resolveSlot('cape', DEFAULT_KNIGHT_GEAR.cape),
    lantern: resolveSlot('lantern', DEFAULT_KNIGHT_GEAR.lantern),
  };
}

export function isKnightGearUnlocked(
  item: KnightGearItemDef,
  state: LearningState,
  allTopics: TopicRegion[]
): boolean {
  return item.isUnlocked(state, allTopics);
}

export function countUnlockedKnightGear(
  state: LearningState,
  allTopics: TopicRegion[]
): { unlocked: number; total: number } {
  const unlocked = KNIGHT_GEAR_CATALOG.filter((item) => item.isUnlocked(state, allTopics)).length;
  return { unlocked, total: KNIGHT_GEAR_CATALOG.length };
}
