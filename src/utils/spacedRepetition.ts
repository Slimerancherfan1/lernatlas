import {
  BiblePracticeStage,
  BibleVerse,
  DecayStatus,
  LearningState,
  TopicProgress,
  TopicRegion,
} from '../types/learning';

export function calculateNextReview(
  progress: TopicProgress,
  quality: 1 | 2 | 3 | 4 | 5
): Pick<
  TopicProgress,
  'easeFactor' | 'intervalDays' | 'repetitions' | 'nextReviewAt' | 'lastReviewedAt' | 'mastery' | 'status'
> {
  const now = new Date();
  let { easeFactor, intervalDays, repetitions, mastery } = progress;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
    mastery = Math.max(15, mastery - 12);
  } else {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 3;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }
    repetitions += 1;
    const gain = quality === 5 ? 22 : quality === 4 ? 15 : 9;
    mastery = Math.min(100, mastery + gain);
  }

  easeFactor = Math.max(
    1.3,
    Number((easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2))
  );

  const nextDate = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000);
  const status =
    mastery >= 80 ? 'mastered' : mastery >= 20 ? 'exploring' : progress.status === 'unexplored' ? 'discovered' : progress.status;

  return {
    easeFactor,
    intervalDays,
    repetitions,
    nextReviewAt: nextDate.toISOString(),
    lastReviewedAt: now.toISOString(),
    mastery,
    status,
  };
}

export function calculateVerseReview(
  verse: BibleVerse,
  quality: 1 | 2 | 3 | 4 | 5
): Pick<
  BibleVerse,
  'easeFactor' | 'intervalDays' | 'repetitions' | 'nextReviewAt' | 'lastReviewedAt' | 'mastery' | 'streak'
> {
  const now = new Date();
  let { easeFactor, intervalDays, repetitions, mastery, streak } = verse;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
    streak = 0;
    mastery = Math.max(10, mastery - 15);
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 3;
    else intervalDays = Math.round(intervalDays * easeFactor);
    repetitions += 1;
    streak += 1;
    mastery = Math.min(100, mastery + (quality === 5 ? 25 : quality === 4 ? 18 : 10));
  }

  easeFactor = Math.max(
    1.3,
    Number((easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2))
  );

  const nextDate = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000);
  return {
    easeFactor,
    intervalDays,
    repetitions,
    nextReviewAt: nextDate.toISOString(),
    lastReviewedAt: now.toISOString(),
    mastery,
    streak,
  };
}

export function formatIntervalDays(days: number): string {
  const safeDays = Math.max(1, Math.round(days));
  return safeDays === 1 ? '1 Tag' : `${safeDays} Tage`;
}

export function previewNextTopicIntervalDays(
  progress: TopicProgress | undefined,
  quality: 1 | 2 | 3 | 4 | 5
): number {
  const base: TopicProgress = progress ?? {
    topicId: '',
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
  };
  return calculateNextReview(base, quality).intervalDays;
}

export function previewNextVerseIntervalDays(
  verse: BibleVerse,
  quality: 1 | 2 | 3 | 4 | 5
): number {
  return calculateVerseReview(verse, quality).intervalDays;
}

export function getBibleStageReward(
  stage: BiblePracticeStage,
  quality: 1 | 2 | 3 | 4 | 5
): { baseXp: number; baseCoins: number; canEarnSpark: boolean; stageLabel: string } {
  switch (stage) {
    case 'chunks': {
      const reward =
        quality >= 5
          ? { baseXp: 5, baseCoins: 1 }
          : quality >= 4
          ? { baseXp: 4, baseCoins: 1 }
          : quality === 3
          ? { baseXp: 3, baseCoins: 1 }
          : { baseXp: 2, baseCoins: 0 };
      return { ...reward, canEarnSpark: false, stageLabel: 'Sinnabschnitte' };
    }
    case 'cloze': {
      const reward =
        quality >= 5
          ? { baseXp: 9, baseCoins: 2 }
          : quality >= 4
          ? { baseXp: 7, baseCoins: 2 }
          : quality === 3
          ? { baseXp: 5, baseCoins: 1 }
          : { baseXp: 3, baseCoins: 1 };
      return { ...reward, canEarnSpark: false, stageLabel: 'Lückentext' };
    }
    case 'initials': {
      const reward =
        quality >= 5
          ? { baseXp: 12, baseCoins: 3 }
          : quality >= 4
          ? { baseXp: 10, baseCoins: 2 }
          : quality === 3
          ? { baseXp: 7, baseCoins: 2 }
          : { baseXp: 3, baseCoins: 1 };
      return { ...reward, canEarnSpark: quality >= 4, stageLabel: 'Anfangsbuchstaben' };
    }
    case 'recall':
    default: {
      const reward =
        quality >= 5
          ? { baseXp: 16, baseCoins: 4 }
          : quality >= 4
          ? { baseXp: 12, baseCoins: 3 }
          : quality === 3
          ? { baseXp: 8, baseCoins: 2 }
          : { baseXp: 4, baseCoins: 1 };
      return { ...reward, canEarnSpark: quality >= 3, stageLabel: 'Freier Abruf' };
    }
  }
}

export function getDecayStatus(progress?: TopicProgress): DecayStatus {
  if (!progress || progress.status === 'unexplored') return 'unexplored';
  if (!progress.nextReviewAt) return 'due_soon';

  const now = Date.now();
  const due = new Date(progress.nextReviewAt).getTime();
  const hoursUntilDue = (due - now) / (1000 * 60 * 60);

  if (hoursUntilDue <= 0) return 'overdue';
  if (hoursUntilDue <= 24) return 'due_soon';
  return 'fresh';
}

export function formatRelativeDue(nextReviewAt: string | null): string {
  if (!nextReviewAt) return 'Bereit zur ersten Wiederholung';
  const diffMs = new Date(nextReviewAt).getTime() - Date.now();
  const hours = Math.round(diffMs / (1000 * 60 * 60));
  if (hours <= -24) {
    const days = Math.abs(Math.round(hours / 24));
    return `Seit ${days} Tag${days === 1 ? '' : 'en'} fällig`;
  }
  if (hours <= 0) return 'Heute fällig!';
  if (hours < 24) return `In ${hours} Std. fällig`;
  const days = Math.round(hours / 24);
  return `In ${days} Tag${days === 1 ? '' : 'en'}`;
}

export interface DailyRecommendation {
  headline: string;
  reason: string;
  primaryAction: {
    label: string;
    view: 'explorer' | 'teddy' | 'curveball' | 'boss' | 'bible' | 'books';
    topicId?: string;
  };
  overdueTopics: TopicRegion[];
  dueSoonTopics: TopicRegion[];
  curiosityPicks: TopicRegion[];
  dueVerses: BibleVerse[];
}

export function computeDailyMission(
  state: LearningState,
  allTopics: TopicRegion[]
): DailyRecommendation {
  const overdueTopics: TopicRegion[] = [];
  const dueSoonTopics: TopicRegion[] = [];
  const unexploredTopics: TopicRegion[] = [];
  const starredTopics: TopicRegion[] = [];

  for (const t of allTopics) {
    const p = state.topicProgress[t.id];
    const decay = getDecayStatus(p);
    if (decay === 'overdue') overdueTopics.push(t);
    else if (decay === 'due_soon') dueSoonTopics.push(t);
    else if (decay === 'unexplored') unexploredTopics.push(t);

    if (p && p.starredBranchIds.length > 0) {
      starredTopics.push(t);
    }
  }

  const dueVerses = state.bibleVerses.filter((v) => {
    if (!v.nextReviewAt) return true;
    return new Date(v.nextReviewAt).getTime() <= Date.now() + 12 * 60 * 60 * 1000;
  });

  const curiosityPicks =
    starredTopics.length > 0 ? starredTopics.slice(0, 3) : unexploredTopics.slice(0, 3);

  if (overdueTopics.length > 0) {
    const top = overdueTopics[0];
    return {
      headline: `Auffrischung fällig: ${top.title}`,
      reason: `Dieses Gebiet verliert auf deiner Karte an Leuchtkraft. Eine kurze Curveball- oder Teddybär-Runde festigt dein Langzeitwissen.`,
      primaryAction: { label: 'Jetzt repetieren', view: 'curveball', topicId: top.id },
      overdueTopics,
      dueSoonTopics,
      curiosityPicks,
      dueVerses,
    };
  }

  if (dueSoonTopics.length > 0) {
    const top = dueSoonTopics[0];
    return {
      headline: `Vertiefen: ${top.title}`,
      reason: `Du hast dieses Gebiet bereits entdeckt — erkläre einen Hauptast deinem Teddybär, um Mastery zu pushen.`,
      primaryAction: { label: 'Teddybär starten', view: 'teddy', topicId: top.id },
      overdueTopics,
      dueSoonTopics,
      curiosityPicks,
      dueVerses,
    };
  }

  if (unexploredTopics.length > 0) {
    const next = unexploredTopics[0];
    return {
      headline: `Neuland entdecken: ${next.regionName}`,
      reason: `Folge deiner Neugier und lüfte den Nebel bei Thema ${next.number} (${next.title}) von aussen nach innen.`,
      primaryAction: { label: 'Gebiet erkunden', view: 'explorer', topicId: next.id },
      overdueTopics,
      dueSoonTopics,
      curiosityPicks,
      dueVerses,
    };
  }

  return {
    headline: 'Zeit für den Modul-Endboss!',
    reason: 'Alle Gebiete sind im Blick. Teste dein Wissen unter Zeitdruck oder trainiere deine Bibelverse.',
    primaryAction: { label: 'Boss-Fight starten', view: 'boss' },
    overdueTopics,
    dueSoonTopics,
    curiosityPicks,
    dueVerses,
  };
}

export function getXpRequiredForLevelStep(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  const idx = safeLevel - 1;
  return 240 + 95 * idx + 25 * idx * idx;
}

export function getTotalXpForLevel(targetLevel: number): number {
  const safeTarget = Math.max(1, Math.floor(targetLevel));
  let total = 0;
  for (let l = 1; l < safeTarget; l++) {
    total += getXpRequiredForLevelStep(l);
  }
  return total;
}

export function getLevelInfo(xp: number): {
  level: number;
  rankTitle: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
  totalXpForNextLevel: number;
} {
  const titles = [
    'Karten-Lehrling',
    'Spurenleser:in',
    'Struktur-Pfadfinder:in',
    'Mindmap-Navigator:in',
    'Wissens-Alchemist:in',
    'Modul-Kartograf:in',
    'Didaktik-Meister:in',
    'Prüfungs-Stratege',
    'Wissens-Kapitän:in',
    'Akademie-Champion',
    'Grossmeister:in des Wissens',
    'Legende des LernAtlas',
  ];

  const safeXp = Math.max(0, Math.floor(xp || 0));
  let level = 1;
  let currentMin = 0;
  let step = getXpRequiredForLevelStep(level);

  while (safeXp >= currentMin + step) {
    currentMin += step;
    level += 1;
    step = getXpRequiredForLevelStep(level);
  }

  const currentLevelXp = safeXp - currentMin;
  const progressPct = Math.min(100, Math.round((currentLevelXp / Math.max(1, step)) * 100));
  const rankTitle =
    level <= titles.length
      ? titles[level - 1]
      : `${titles[titles.length - 1]} · Rang ${level - titles.length + 1}`;

  return {
    level,
    rankTitle,
    currentLevelXp,
    nextLevelXp: step,
    progressPct,
    totalXpForNextLevel: currentMin + step,
  };
}
