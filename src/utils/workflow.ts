import { PendenzItem, StudyWorkflowStepId, TopicProgress } from '../types/learning';

export interface StudyWorkflowStepDef {
  id: StudyWorkflowStepId;
  order: number;
  shortLabel: string;
  title: string;
  description: string;
  fynnQuestion: string;
  effortLabel: string;
  xp: number;
  coins: number;
}

export const STUDY_WORKFLOW_STEPS: StudyWorkflowStepDef[] = [
  {
    id: 'pre_study',
    order: 1,
    shortLabel: 'Pre-Study',
    title: '1. Pre-Study',
    description: 'Unterlagen & PDFs vorab sichten, Überblick gewinnen',
    fynnQuestion: 'Hast du das Pre-Study (PDFs & groben Überblick) schon gemacht?',
    effortLabel: '20 Min.',
    xp: 18,
    coins: 8,
  },
  {
    id: 'mindmap',
    order: 2,
    shortLabel: 'Mindmap',
    title: '2. Mindmap',
    description: 'Von der grossen Struktur zu den Details selbst mindmappen',
    fynnQuestion: 'Hast du schon deine Mindmap (Grobstruktur → Details) erstellt?',
    effortLabel: '35 Min.',
    xp: 30,
    coins: 14,
  },
  {
    id: 'seminar_details',
    order: 3,
    shortLabel: 'Seminar',
    title: '3. Seminar & Details',
    description: 'Details aus dem Seminar oder den Skripten ergänzen',
    fynnQuestion: 'Hast du die Details aus dem Seminar schon in deiner Mindmap ergänzt?',
    effortLabel: '20 Min.',
    xp: 16,
    coins: 7,
  },
  {
    id: 'skin_mindmap',
    order: 4,
    shortLabel: 'Skinnen',
    title: '4. Mindmap skinnen',
    description: 'Mindmap überarbeiten, visuell schärfen & klarer strukturieren',
    fynnQuestion: 'Hast du deine Mindmap schon geskinnt (visuell überarbeitet & geschärft)?',
    effortLabel: '25 Min.',
    xp: 28,
    coins: 13,
  },
  {
    id: 'curveballs_flashcards',
    order: 5,
    shortLabel: 'Curveballs',
    title: '5. Curveballs & Flashcards',
    description: 'Aktiv prüfen mit Curveball-Fragen, Flashcards & Gemini',
    fynnQuestion: 'Hast du schon Curveballs & Flashcards zu diesem Thema geübt?',
    effortLabel: '20 Min.',
    xp: 24,
    coins: 11,
  },
];

export function getWorkflowStepDef(stepId: StudyWorkflowStepId): StudyWorkflowStepDef {
  return STUDY_WORKFLOW_STEPS.find((s) => s.id === stepId) ?? STUDY_WORKFLOW_STEPS[0];
}

export function isWorkflowStepSkipped(
  progress: TopicProgress | undefined,
  stepId: StudyWorkflowStepId
): boolean {
  return Boolean(progress?.skippedWorkflowSteps?.[stepId]);
}

export function getActiveWorkflowSteps(progress?: TopicProgress): StudyWorkflowStepDef[] {
  const skipped = progress?.skippedWorkflowSteps;
  if (!skipped) return STUDY_WORKFLOW_STEPS;
  return STUDY_WORKFLOW_STEPS.filter((step) => !skipped[step.id]);
}

export function getWorkflowProgressCounts(progress?: TopicProgress): {
  done: number;
  total: number;
  skipped: number;
  isAllDone: boolean;
} {
  const steps = progress?.workflowSteps ?? {};
  const active = getActiveWorkflowSteps(progress);
  const done = active.reduce((count, step) => count + (steps[step.id] ? 1 : 0), 0);
  const total = active.length;
  const skipped = STUDY_WORKFLOW_STEPS.length - total;
  return {
    done,
    total,
    skipped,
    isAllDone: total === 0 || done >= total,
  };
}

export function getCompletedWorkflowCount(progress?: TopicProgress): number {
  return getWorkflowProgressCounts(progress).done;
}

export function getNextWorkflowStep(progress?: TopicProgress): StudyWorkflowStepDef | null {
  const steps = progress?.workflowSteps ?? {};
  const active = getActiveWorkflowSteps(progress);
  return active.find((step) => !steps[step.id]) ?? null;
}

export function computePendenzReward(
  item: Pick<PendenzItem, 'estimatedMinutes' | 'category'>
): { xp: number; coins: number } {
  const mins = Math.max(5, Number(item.estimatedMinutes) || 30);
  let xp = 15;
  let coins = 6;
  if (mins <= 30) {
    xp = 15;
    coins = 6;
  } else if (mins <= 60) {
    xp = 26;
    coins = 12;
  } else if (mins <= 120) {
    xp = 42;
    coins = 20;
  } else {
    xp = 60;
    coins = 30;
  }

  if (item.category === 'exam') {
    xp += 15;
    coins += 8;
  }
  return { xp, coins };
}

export interface WorldItemDef {
  id: string;
  name: string;
  cost: number;
  wisdomCost?: number;
  kind?: 'building' | 'gear';
  tagline: string;
  description: string;
  badge: string;
}

export const WORLD_ITEMS: WorldItemDef[] = [
  {
    id: 'campfire',
    name: 'Lagerfeuer',
    cost: 75,
    kind: 'building',
    tagline: 'Fynns Basis wird gemütlich',
    description: 'Ein knisterndes Lagerfeuer am Strand der Lerninsel — der Startpunkt für jede Pre-Study-Session.',
    badge: 'Basis',
  },
  {
    id: 'fox_den',
    name: 'Fynns Fuchsbau',
    cost: 150,
    kind: 'building',
    tagline: 'Ein Zuhause für deinen Studien-Fuchs',
    description: 'Eine gemütliche Hütte mit Kompass-Vordach, von der aus Fynn deine Deadlines und Lernpfade plant.',
    badge: 'Gefährte',
  },
  {
    id: 'garden_sanctuary',
    name: 'Garten der Stille',
    cost: 140,
    wisdomCost: 6,
    kind: 'building',
    tagline: 'Ort für Bibelverse & Tiefgang',
    description: 'Ein ruhiger Laternengarten am Ufer der Insel — ideal zum Auswendiglernen und Verinnerlichen von Bibelversen.',
    badge: 'Bibel & Ruhe',
  },
  {
    id: 'mindmap_tent',
    name: 'Mindmap-Atelier',
    cost: 240,
    kind: 'building',
    tagline: 'Werkstatt für Struktur & Skinning',
    description: 'Zeichentische, Farben und Pinnwände unter freiem Himmel, um grosse Strukturen visuell zu schärfen.',
    badge: 'Kreativ',
  },
  {
    id: 'ollie_treehouse',
    name: 'Ollies Lese-Baumhaus',
    cost: 220,
    wisdomCost: 12,
    kind: 'building',
    tagline: 'Aussichtsplattform für Bücher & Notizen',
    description: 'Ein gemütliches Baumhaus über dem Inselwald, in dem Ollie deine besten Buch-Erkenntnisse und Obsidian-Notizen hütet.',
    badge: 'Bücher & Eule',
  },
  {
    id: 'script_library',
    name: 'PH-Wissensbibliothek',
    cost: 360,
    kind: 'building',
    tagline: 'Archiv für PDFs & Unterlagen',
    description: 'Ein hölzerner Pavillon voller gebundener Skripte, Dossiers und Bibelverse.',
    badge: 'Wissen',
  },
  {
    id: 'observatory',
    name: 'Sternwarte',
    cost: 520,
    kind: 'building',
    tagline: 'Weitblick über alle Module',
    description: 'Mit dem Fernrohr erkennst du Zusammenhänge zwischen Deutsch, NMG, Didaktik, Psychologie und Bildungssoziologie.',
    badge: 'Überblick',
  },
  {
    id: 'lighthouse',
    name: 'Leuchtturm der Meisterschaft',
    cost: 780,
    kind: 'building',
    tagline: 'Wahrzeichen der Prüfungsreife',
    description: 'Strahlt weit über das Wissensmeer — ein Zeichen für echte Ausdauer und gemeisterte Module.',
    badge: 'Meisterschaft',
  },
];

export const SHOP_GEAR_ITEMS: WorldItemDef[] = [
  {
    id: 'fynn_scarf',
    name: 'Fynns Forscher-Schal',
    cost: 110,
    kind: 'gear',
    tagline: 'Sichtbares Gefährten-Upgrade für Fynn',
    description: 'Ein goldener Expeditions-Schal für deinen Studien-Fuchs — sichtbar auf deiner Lern-Insel.',
    badge: 'Gefährten-Gear',
  },
  {
    id: 'ollie_lantern',
    name: 'Ollies Weisheits-Laterne',
    cost: 90,
    wisdomCost: 8,
    kind: 'gear',
    tagline: 'Leuchtet durch Bibelverse & Buch-Kapitel',
    description: 'Eine warm leuchtende Sternen-Laterne direkt neben Ollie auf der Insel — schmiedbar mit Weisheits-Funken.',
    badge: 'Bibel & Buch',
  },
  {
    id: 'hero_cape',
    name: 'Umhang des Kartografen',
    cost: 280,
    kind: 'gear',
    tagline: 'Schimmert auf jedem Fach-Meilensteinpfad',
    description: 'Deine Spielfigur trägt auf allen visuellen Fach-Meilenstein-Karten einen schimmernden Gold-Umhang.',
    badge: 'Helden-Ausrüstung',
  },
  {
    id: 'trophy_banner',
    name: 'Ruhmes-Banner der Prüfungen',
    cost: 380,
    kind: 'gear',
    tagline: 'Zeigt deine bestandenen Prüfungen auf der Insel',
    description: 'Ein stolzes Insel-Banner, auf dem für jede bestandene Prüfung ein goldener Stern aufleuchtet.',
    badge: 'Prestige',
  },
];

export const ALL_SHOP_ITEMS: WorldItemDef[] = [...WORLD_ITEMS, ...SHOP_GEAR_ITEMS];
