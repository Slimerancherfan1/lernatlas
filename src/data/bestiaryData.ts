import { BossFightAttempt, LearningState, TopicRegion } from '../types/learning';

export type BossArchetype = 'warden' | 'golem' | 'archon' | 'phantom' | 'titan' | 'sentinel';
export type BossRank = 'undefeated' | 'bronze' | 'silver' | 'gold';

export interface BestiaryBossDef {
  id: string;
  subjectId: string;
  subjectName: string;
  bossName: string;
  epithet: string;
  archetype: BossArchetype;
  accentColor: string;
  shadowHint: string;
  codexLore: string;
  weaknessTip: string;
}

export interface EvaluatedBestiaryBoss {
  def: BestiaryBossDef;
  attempts: number;
  wins: number;
  bestScore: number;
  bestTotal: number;
  bestRatio: number;
  lastDefeatedAt: string | null;
  rank: BossRank;
}

function buildCuratedBossDef(subjectId: string, subjectName: string): BestiaryBossDef {
  const lower = `${subjectId} ${subjectName}`.toLowerCase();

  if (subjectId === 'ph-nms' || lower.includes('linguistik') || lower.includes('deutsch')) {
    return {
      id: `boss-${subjectId}`,
      subjectId,
      subjectName,
      bossName: 'Der Grammatik-Wächter',
      epithet: 'Hüter der fünf Sprach-Ebenen',
      archetype: 'warden',
      accentColor: '#e11d48',
      shadowHint: 'Wacht über Phonologie, Morphologie, Syntax, Semantik und Pragmatik.',
      codexLore:
        'Ein uralter Ritter aus Tinte und Lautschrift. Wer seine fünf Ebenen von der Lautebene bis zur Pragmatik durchschaut, bricht seinen Bann und beherrscht die Sprache bis in die Tiefe.',
      weaknessTip: 'Sichere dir Wortarten, Satzglieder und Feldermodell mit klaren Beispielen.',
    };
  }

  if (lower.includes('nmg')) {
    return {
      id: `boss-${subjectId}`,
      subjectId,
      subjectName,
      bossName: 'Golem der Naturgesetze',
      epithet: 'Steinerner Koloss aus Raum, Zeit und Phänomenen',
      archetype: 'golem',
      accentColor: '#10b981',
      shadowHint: 'Verbindet Natur, Mensch und Gesellschaft zu einem dichten Gefüge.',
      codexLore:
        'Aus Schichten von Experimenten, Lebensräumen und Perspektiven geformt. Nur wer Konzepte vernetzt statt isoliert auswendig lernt, bringt den Koloss zu Fall.',
      weaknessTip: 'Verknüpfe Alltagsvorstellungen direkt mit fachlichen Erklärungen.',
    };
  }

  if (lower.includes('didaktik')) {
    return {
      id: `boss-${subjectId}`,
      subjectId,
      subjectName,
      bossName: 'Archon der Didaktik',
      epithet: 'Meister der Lernarchitektur',
      archetype: 'archon',
      accentColor: '#f59e0b',
      shadowHint: 'Prüft Unterrichtsplanung, Lernziele und Differenzierung.',
      codexLore:
        'Ein scharfsinniger Stratege, der jede Unterrichtssequenz auf Klarheit, kognitive Aktivierung und Passung abklopft. Gute Planung ist deine stärkste Waffe gegen ihn.',
      weaknessTip: 'Begründe Methoden immer über Lernziel, Lernstand und Aktivierung.',
    };
  }

  if (lower.includes('psycholog')) {
    return {
      id: `boss-${subjectId}`,
      subjectId,
      subjectName,
      bossName: 'Spiegel-Geist der Kognition',
      epithet: 'Flüsterer der Gedächtnis-Spuren',
      archetype: 'phantom',
      accentColor: '#38bdf8',
      shadowHint: 'Testet Entwicklung, Motivation, Gedächtnis und Lerntheorien.',
      codexLore:
        'Er erscheint in tausend Fallbeispielen aus dem Klassenzimmer. Wer Theorien sauber auseinanderhält und auf echte Situationen überträgt, entlarvt seine Illusionen.',
      weaknessTip: 'Ordne Schlüsselbegriffe den passenden Autorinnen, Autoren und Modellen zu.',
    };
  }

  if (lower.includes('soziolog')) {
    return {
      id: `boss-${subjectId}`,
      subjectId,
      subjectName,
      bossName: 'Titan der Strukturen',
      epithet: 'Wächter der gesellschaftlichen Felder',
      archetype: 'titan',
      accentColor: '#a855f7',
      shadowHint: 'Prüft Chancengerechtigkeit, Sozialisation und Bildungsinstitutionen.',
      codexLore:
        'Ein mächtiger Wächter über Habitus, Kapitalformen und Institutionen. Seine Rüstung weicht nur präzisen Analysen und begründeten Perspektiven.',
      weaknessTip: 'Halte zentrale Begriffe und deren Zusammenspiel im Bildungsalltag bereit.',
    };
  }

  return {
    id: `boss-${subjectId}`,
    subjectId,
    subjectName,
    bossName: `Wächter von ${subjectName}`,
    epithet: 'Hüter des Moduls',
    archetype: 'sentinel',
    accentColor: '#f59e0b',
    shadowHint: `Bewacht alle Prüfungsfragen und Kernkonzepte in ${subjectName}.`,
    codexLore: `Ein stolzer Modul-Wächter aus dem Bereich ${subjectName}. Mit starker Mindmap, aktiven Curveballs und einem klaren Kopf im Bosskampf wird sein Siegel dein eigen.`,
    weaknessTip: 'Wiederhole die wichtigsten Kernbegriffe und teste dich mit Curveballs.',
  };
}

export function resolveBossRank(wins: number, bestRatio: number): BossRank {
  if (wins <= 0) return 'undefeated';
  if (bestRatio >= 0.9) return 'gold';
  if (bestRatio >= 0.75) return 'silver';
  return 'bronze';
}

export function evaluateBestiaryEntries(
  state: LearningState,
  _allTopics: TopicRegion[]
): {
  moduleBosses: EvaluatedBestiaryBoss[];
  recentVictories: BossFightAttempt[];
} {
  const subjects = [
    { id: 'ph-nms', name: 'Deutsch · Linguistik' },
    ...(state.profile.customSubjects ?? []).map((s) => ({ id: s.id, name: s.name })),
  ];

  const history = state.profile.bossHistory ?? [];

  const moduleBosses: EvaluatedBestiaryBoss[] = subjects.map((subj) => {
    const def = buildCuratedBossDef(subj.id, subj.name);
    const runs = history.filter((b) => b.subjectId === subj.id);
    const wins = runs.filter((b) => b.passed);
    let bestRun: BossFightAttempt | null = null;
    for (const r of runs) {
      if (!bestRun || r.ratio > bestRun.ratio || (r.ratio === bestRun.ratio && r.score > bestRun.score)) {
        bestRun = r;
      }
    }
    const lastWin = wins[0] ?? null;
    const bestRatio = bestRun?.ratio ?? 0;

    return {
      def,
      attempts: runs.length,
      wins: wins.length,
      bestScore: bestRun?.score ?? 0,
      bestTotal: bestRun?.total ?? 0,
      bestRatio,
      lastDefeatedAt: lastWin?.timestamp ?? null,
      rank: resolveBossRank(wins.length, bestRatio),
    };
  });

  const recentVictories = history.filter((b) => b.passed).slice(0, 12);
  return { moduleBosses, recentVictories };
}
