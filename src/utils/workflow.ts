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
    xp: 25,
    coins: 15,
  },
  {
    id: 'mindmap',
    order: 2,
    shortLabel: 'Mindmap',
    title: '2. Mindmap',
    description: 'Von der grossen Struktur zu den Details selbst mindmappen',
    fynnQuestion: 'Hast du schon deine Mindmap (Grobstruktur → Details) erstellt?',
    effortLabel: '35 Min.',
    xp: 40,
    coins: 25,
  },
  {
    id: 'seminar_details',
    order: 3,
    shortLabel: 'Seminar',
    title: '3. Seminar & Details',
    description: 'Details aus dem Seminar oder den Skripten ergänzen',
    fynnQuestion: 'Hast du die Details aus dem Seminar schon in deiner Mindmap ergänzt?',
    effortLabel: '20 Min.',
    xp: 20,
    coins: 10,
  },
  {
    id: 'skin_mindmap',
    order: 4,
    shortLabel: 'Skinnen',
    title: '4. Mindmap skinnen',
    description: 'Mindmap überarbeiten, visuell schärfen & klarer strukturieren',
    fynnQuestion: 'Hast du deine Mindmap schon geskinnt (visuell überarbeitet & geschärft)?',
    effortLabel: '25 Min.',
    xp: 35,
    coins: 20,
  },
  {
    id: 'curveballs_flashcards',
    order: 5,
    shortLabel: 'Curveballs',
    title: '5. Curveballs & Flashcards',
    description: 'Aktiv prüfen mit Curveball-Fragen, Flashcards & Gemini',
    fynnQuestion: 'Hast du schon Curveballs & Flashcards zu diesem Thema geübt?',
    effortLabel: '20 Min.',
    xp: 30,
    coins: 20,
  },
];

export function getWorkflowStepDef(stepId: StudyWorkflowStepId): StudyWorkflowStepDef {
  return STUDY_WORKFLOW_STEPS.find((s) => s.id === stepId) ?? STUDY_WORKFLOW_STEPS[0];
}

export function getCompletedWorkflowCount(progress?: TopicProgress): number {
  const steps = progress?.workflowSteps;
  if (!steps) return 0;
  return STUDY_WORKFLOW_STEPS.reduce((count, step) => count + (steps[step.id] ? 1 : 0), 0);
}

export function getNextWorkflowStep(progress?: TopicProgress): StudyWorkflowStepDef | null {
  const steps = progress?.workflowSteps ?? {};
  return STUDY_WORKFLOW_STEPS.find((step) => !steps[step.id]) ?? null;
}

export function computePendenzReward(
  item: Pick<PendenzItem, 'estimatedMinutes' | 'category'>
): { xp: number; coins: number } {
  const mins = Math.max(5, Number(item.estimatedMinutes) || 30);
  let xp = 20;
  let coins = 10;
  if (mins <= 30) {
    xp = 20;
    coins = 10;
  } else if (mins <= 60) {
    xp = 35;
    coins = 20;
  } else if (mins <= 120) {
    xp = 55;
    coins = 35;
  } else {
    xp = 80;
    coins = 50;
  }

  if (item.category === 'exam') {
    xp += 20;
    coins += 15;
  }
  return { xp, coins };
}

export interface WorldItemDef {
  id: string;
  name: string;
  cost: number;
  tagline: string;
  description: string;
  badge: string;
}

export const WORLD_ITEMS: WorldItemDef[] = [
  {
    id: 'campfire',
    name: 'Lagerfeuer',
    cost: 30,
    tagline: 'Fynns Basis wird gemütlich',
    description: 'Ein knisterndes Lagerfeuer am Strand der Lerninsel — der Startpunkt für jede Pre-Study-Session.',
    badge: 'Basis',
  },
  {
    id: 'fox_den',
    name: 'Fynns Fuchsbau',
    cost: 60,
    tagline: 'Ein Zuhause für deinen Studien-Fuchs',
    description: 'Eine gemütliche Hütte mit Kompass-Vordach, von der aus Fynn deine Deadlines und Lernpfade plant.',
    badge: 'Gefährte',
  },
  {
    id: 'garden_sanctuary',
    name: 'Garten der Stille',
    cost: 75,
    tagline: 'Ort für Bibelverse & Tiefgang',
    description: 'Ein ruhiger Laternengarten am Ufer der Insel — ideal zum Auswendiglernen und Verinnerlichen von Bibelversen.',
    badge: 'Bibel & Ruhe',
  },
  {
    id: 'mindmap_tent',
    name: 'Mindmap-Atelier',
    cost: 95,
    tagline: 'Werkstatt für Struktur & Skinning',
    description: 'Zeichentische, Farben und Pinnwände unter freiem Himmel, um grosse Strukturen visuell zu schärfen.',
    badge: 'Kreativ',
  },
  {
    id: 'ollie_treehouse',
    name: 'Ollies Lese-Baumhaus',
    cost: 120,
    tagline: 'Aussichtsplattform für Bücher & Notizen',
    description: 'Ein gemütliches Baumhaus über dem Inselwald, in dem Ollie deine besten Buch-Erkenntnisse und Obsidian-Notizen hütet.',
    badge: 'Bücher & Eule',
  },
  {
    id: 'script_library',
    name: 'PH-Wissensbibliothek',
    cost: 140,
    tagline: 'Archiv für PDFs & Unterlagen',
    description: 'Ein hölzerner Pavillon voller gebundener Skripte, Dossiers und Bibelverse.',
    badge: 'Wissen',
  },
  {
    id: 'observatory',
    name: 'Sternwarte',
    cost: 210,
    tagline: 'Weitblick über alle Module',
    description: 'Mit dem Fernrohr erkennst du Zusammenhänge zwischen Deutsch, NMG, Didaktik und Psychologie.',
    badge: 'Überblick',
  },
  {
    id: 'lighthouse',
    name: 'Leuchtturm der Meisterschaft',
    cost: 300,
    tagline: 'Wahrzeichen der Prüfungsreife',
    description: 'Strahlt weit über das Wissensmeer — ein Zeichen für echte Ausdauer und gemeisterte Module.',
    badge: 'Meisterschaft',
  },
];
