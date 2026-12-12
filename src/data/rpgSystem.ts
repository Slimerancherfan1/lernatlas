import {
  HeroClassId,
  LearningState,
  TopicRegion,
  UserProfile,
} from '../types/learning';
import { getSkinningProgress } from '../utils/examReadiness';
import { getCompletedWorkflowCount } from '../utils/workflow';

export interface HeroClassDef {
  id: HeroClassId;
  name: string;
  title: string;
  tagline: string;
  description: string;
  accentColor: string;
  badgeText: string;
  passiveSummary: string[];
  bonuses: {
    workflowCoinsPct: number;
    pendenzCoinsPct: number;
    bossCoinsPct: number;
    curveballCoinsPct: number;
    memoryCoinsPct: number;
    globalXpPct: number;
    bossExtraSeconds: number;
  };
}

export const HERO_CLASSES: HeroClassDef[] = [
  {
    id: 'knight',
    name: 'Ritter der Struktur',
    title: 'Ritter',
    tagline: 'Disziplin, Pendenzen & felsenfestes Fundament',
    description:
      'Du hältst Deadlines eisern ein und baust dir Schritt für Schritt eine unangreifbare Basis über alle Module hinweg.',
    accentColor: '#f59e0b',
    badgeText: 'Schild & Routine',
    passiveSummary: [
      '+15% Münzen & XP bei Pendenzen & Pre-Study',
      '+5% globale XP auf alle Lernaktionen',
      '+10 Sek. Ruhe-Puffer im Boss-Fight',
    ],
    bonuses: {
      workflowCoinsPct: 10,
      pendenzCoinsPct: 20,
      bossCoinsPct: 0,
      curveballCoinsPct: 0,
      memoryCoinsPct: 0,
      globalXpPct: 5,
      bossExtraSeconds: 10,
    },
  },
  {
    id: 'fighter',
    name: 'Kämpfer der Arena',
    title: 'Kämpfer',
    tagline: 'Zeitdruck, Curveballs & Bosskämpfe',
    description:
      'Du suchst die direkte Konfrontation mit kniffligen Transferfragen, lernst unter Realbedingungen und zerlegst Endbosse.',
    accentColor: '#f43f5e',
    badgeText: 'Schwert & Arena',
    passiveSummary: [
      '+20% Münzen bei Bosskämpfen & Curveballs',
      '+20 Sek. Bonuszeit in jedem Boss-Fight',
      '+5% globale XP auf alle Lernaktionen',
    ],
    bonuses: {
      workflowCoinsPct: 0,
      pendenzCoinsPct: 0,
      bossCoinsPct: 20,
      curveballCoinsPct: 20,
      memoryCoinsPct: 0,
      globalXpPct: 5,
      bossExtraSeconds: 20,
    },
  },
  {
    id: 'architect',
    name: 'Architekt des Wissens',
    title: 'Architekt',
    tagline: 'Mindmaps, GRINDE-Skinning & Querverbindungen',
    description:
      'Du denkst von aussen nach innen, schärfst Mindmaps visuell zur Perfektion und verbindest Themen zu einem klaren Netz.',
    accentColor: '#38bdf8',
    badgeText: 'Zirkel & GRINDE',
    passiveSummary: [
      '+20% Münzen im 5-Schritte-Workflow & GRINDE-Skinning',
      '+10% Münzen beim Teddybär-Coach',
      '+5% globale XP auf alle Lernaktionen',
    ],
    bonuses: {
      workflowCoinsPct: 20,
      pendenzCoinsPct: 0,
      bossCoinsPct: 0,
      curveballCoinsPct: 5,
      memoryCoinsPct: 5,
      globalXpPct: 5,
      bossExtraSeconds: 0,
    },
  },
  {
    id: 'chronicler',
    name: 'Chronist der Erinnerung',
    title: 'Chronist',
    tagline: 'Spaced Repetition, Bibelverse & Tiefengedächtnis',
    description:
      'Du lässt nichts verfallen: tägliche Wiederholungen, Auswendig-Wissen und Kern-Facts machen dich langzeitfest.',
    accentColor: '#10b981',
    badgeText: 'Feder & Gedächtnis',
    passiveSummary: [
      '+20% Münzen bei Spaced Repetition, Bibelversen & Büchern',
      '+10% Münzen bei Curveballs & Flashcards',
      '+5% globale XP auf alle Lernaktionen',
    ],
    bonuses: {
      workflowCoinsPct: 5,
      pendenzCoinsPct: 0,
      bossCoinsPct: 0,
      curveballCoinsPct: 10,
      memoryCoinsPct: 20,
      globalXpPct: 5,
      bossExtraSeconds: 0,
    },
  },
];

export type SkillBranchId =
  | 'core'
  | 'foundation'
  | 'mindmap'
  | 'memory'
  | 'arena'
  | 'world'
  | 'reallife';

export interface SkillBranchDef {
  id: SkillBranchId;
  name: string;
  subtitle: string;
  color: string;
  angleDeg: number;
}

export const SKILL_BRANCHES: SkillBranchDef[] = [
  {
    id: 'foundation',
    name: 'Fundament & Struktur',
    subtitle: 'Pre-Study, Lernplan & Deadlines',
    color: '#f59e0b',
    angleDeg: -90,
  },
  {
    id: 'mindmap',
    name: 'Mindmap & GRINDE',
    subtitle: 'Visuelle Schärfe & Vernetzung',
    color: '#38bdf8',
    angleDeg: -30,
  },
  {
    id: 'memory',
    name: 'Gedächtnis & Spaced Rep',
    subtitle: 'Langzeitabruf, Auswendig & Verse',
    color: '#10b981',
    angleDeg: 30,
  },
  {
    id: 'arena',
    name: 'Arena & Bosskämpfe',
    subtitle: 'Curveballs, Stress-Tests & Joker',
    color: '#f43f5e',
    angleDeg: 90,
  },
  {
    id: 'world',
    name: 'App & Lern-Welt',
    subtitle: 'Insel-Rabatte, Münzen & Boni',
    color: '#a855f7',
    angleDeg: 150,
  },
  {
    id: 'reallife',
    name: 'Reallife-Meisterschaft',
    subtitle: 'Fokus, Schlaf, Deep Work & Ruhe',
    color: '#2dd4bf',
    angleDeg: 210,
  },
];

export interface SkillNodeEffects {
  globalXpPct?: number;
  globalCoinsPct?: number;
  workflowCoinsPct?: number;
  pendenzCoinsPct?: number;
  bossCoinsPct?: number;
  curveballCoinsPct?: number;
  memoryCoinsPct?: number;
  milestoneCoinsPct?: number;
  bossExtraSeconds?: number;
  bossFiftyFiftyCharges?: number;
  worldDiscountPct?: number;
  specialTitle?: string;
}

export interface SkillNodeDef {
  id: string;
  branch: SkillBranchId;
  tier: 0 | 1 | 2 | 3 | 4;
  name: string;
  description: string;
  effectLabel: string;
  realLifeHabit?: string;
  x: number;
  y: number;
  requiresAny: string[];
  spCost: number;
  coinCost: number;
  effects: SkillNodeEffects;
}

const CX = 640;
const CY = 520;

function polar(angleDeg: number, radius: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Math.round(CX + Math.cos(rad) * radius),
    y: Math.round(CY + Math.sin(rad) * radius),
  };
}

interface BranchNodeSeed {
  key: string;
  tier: 1 | 2 | 3 | 4;
  slotOffsetDeg: number;
  radius: number;
  name: string;
  description: string;
  effectLabel: string;
  realLifeHabit?: string;
  requiresKeys: string[];
  effects: SkillNodeEffects;
}

function buildBranchNodes(
  branch: SkillBranchId,
  baseAngle: number,
  seeds: BranchNodeSeed[]
): SkillNodeDef[] {
  return seeds.map((s) => {
    const pos = polar(baseAngle + s.slotOffsetDeg, s.radius);
    const spCost = s.tier === 1 ? 1 : s.tier === 2 ? 1 : s.tier === 3 ? 2 : 3;
    const coinCost = s.tier === 1 ? 25 : s.tier === 2 ? 50 : s.tier === 3 ? 95 : 165;
    return {
      id: `${branch}-${s.key}`,
      branch,
      tier: s.tier,
      name: s.name,
      description: s.description,
      effectLabel: s.effectLabel,
      realLifeHabit: s.realLifeHabit,
      x: pos.x,
      y: pos.y,
      requiresAny: s.requiresKeys.map((k) =>
        k === 'core' ? 'core-awakening' : k.includes('-') ? k : `${branch}-${k}`
      ),
      spCost,
      coinCost,
      effects: s.effects,
    };
  });
}

export const SKILL_TREE_NODES: SkillNodeDef[] = [
  {
    id: 'core-awakening',
    branch: 'core',
    tier: 0,
    name: 'Erwachen des Lernenden',
    description:
      'Der Ursprung deines Skilltree-Netzes. Verbindet alle sechs Disziplinen aus App-Strategie und echtem Leben.',
    effectLabel: '+5% globale XP & +5% Münzen auf alles',
    x: CX,
    y: CY,
    requiresAny: [],
    spCost: 0,
    coinCost: 0,
    effects: { globalXpPct: 5, globalCoinsPct: 5 },
  },

  // 1. Foundation (-90°)
  ...buildBranchNodes('foundation', -90, [
    {
      key: 't1',
      tier: 1,
      slotOffsetDeg: 0,
      radius: 135,
      name: 'Überblick-Radar',
      description: 'Du beginnst jedes Thema zuerst mit klarem Pre-Study statt im Detail zu ertrinken.',
      effectLabel: '+10% Münzen bei Workflow-Schritten',
      requiresKeys: ['core'],
      effects: { workflowCoinsPct: 10 },
    },
    {
      key: 't2a',
      tier: 2,
      slotOffsetDeg: -13,
      radius: 245,
      name: 'Deadline-Schild',
      description: 'Pendenzen und Abgaben werden frühzeitig geplant und ohne Panik abgehakt.',
      effectLabel: '+12% Münzen bei Pendenzen',
      requiresKeys: ['t1', 'reallife-t2b'],
      effects: { pendenzCoinsPct: 12 },
    },
    {
      key: 't2b',
      tier: 2,
      slotOffsetDeg: 13,
      radius: 245,
      name: 'Wissens-Anker',
      description: 'Vom grossen Ganzen zum Detail — jede neue Info findet sofort ihren Platz.',
      effectLabel: '+8% globale XP',
      requiresKeys: ['t1', 'mindmap-t2a'],
      effects: { globalXpPct: 8 },
    },
    {
      key: 't3a',
      tier: 3,
      slotOffsetDeg: -16,
      radius: 355,
      name: 'Taktgeber',
      description: 'Tages-Routinen aus Spaced Repetition und Pre-Study laufen wie ein Uhrwerk.',
      effectLabel: '+15% Münzen bei Pendenzen',
      requiresKeys: ['t2a'],
      effects: { pendenzCoinsPct: 15 },
    },
    {
      key: 't3b',
      tier: 3,
      slotOffsetDeg: 0,
      radius: 355,
      name: 'Spicker-Meister',
      description: 'Wo ein Spicker erlaubt ist, baust du ihn so präzise, dass ein Blick genügt.',
      effectLabel: '+12% Münzen bei Workflow-Schritten',
      requiresKeys: ['t2a', 't2b'],
      effects: { workflowCoinsPct: 12 },
    },
    {
      key: 't3c',
      tier: 3,
      slotOffsetDeg: 16,
      radius: 355,
      name: 'Lernplan-Kompass',
      description: 'Du steuerst gezielt deine grössten Lücken an statt Bequemlichkeitsthemen.',
      effectLabel: '+8% globale Münzen',
      requiresKeys: ['t2b', 'mindmap-t3a'],
      effects: { globalCoinsPct: 8 },
    },
    {
      key: 't4a',
      tier: 4,
      slotOffsetDeg: -9,
      radius: 455,
      name: 'Eiserne Disziplin',
      description: 'Keine Abgabe und keine Prüfung überrascht dich mehr.',
      effectLabel: '+15% globale XP & +10% Pendenzen-Münzen',
      requiresKeys: ['t3a', 't3b'],
      effects: { globalXpPct: 15, pendenzCoinsPct: 10 },
    },
    {
      key: 't4b',
      tier: 4,
      slotOffsetDeg: 9,
      radius: 455,
      name: 'Krone des Fundaments',
      description: 'Apex-Meisterschaft der Struktur: Jedes Modul steht auf festem Boden.',
      effectLabel: '+12% globale Münzen & Titel «Struktur-Grossmeister»',
      requiresKeys: ['t3b', 't3c'],
      effects: { globalCoinsPct: 12, specialTitle: 'Struktur-Grossmeister' },
    },
  ]),

  // 2. Mindmap & GRINDE (-30°)
  ...buildBranchNodes('mindmap', -30, [
    {
      key: 't1',
      tier: 1,
      slotOffsetDeg: 0,
      radius: 135,
      name: 'Knochenbau-Auge',
      description: 'Du erkennst in jedem Skript sofort die tragenden Hauptäste.',
      effectLabel: '+10% Münzen im Workflow',
      requiresKeys: ['core'],
      effects: { workflowCoinsPct: 10 },
    },
    {
      key: 't2a',
      tier: 2,
      slotOffsetDeg: -13,
      radius: 245,
      name: 'Cluster-Weber',
      description: 'GRINDE G+I: Gruppen & Querverbindungen machen aus Einzelinfos ein Netz.',
      effectLabel: '+10% globale XP',
      requiresKeys: ['t1', 'foundation-t2b'],
      effects: { globalXpPct: 10 },
    },
    {
      key: 't2b',
      tier: 2,
      slotOffsetDeg: 13,
      radius: 245,
      name: 'Bild-Sprache',
      description: 'GRINDE N: Symbole, Skizzen & Icons ersetzen trockene Sätze.',
      effectLabel: '+15% Münzen im Workflow',
      requiresKeys: ['t1', 'memory-t2a'],
      effects: { workflowCoinsPct: 15 },
    },
    {
      key: 't3a',
      tier: 3,
      slotOffsetDeg: -16,
      radius: 355,
      name: 'Kompass-Pfeil',
      description: 'GRINDE D: Startpunkt und Lesefluss springen sofort ins Auge.',
      effectLabel: '+8% globale Münzen',
      requiresKeys: ['t2a', 'foundation-t3c'],
      effects: { globalCoinsPct: 8 },
    },
    {
      key: 't3b',
      tier: 3,
      slotOffsetDeg: 0,
      radius: 355,
      name: 'Leuchtsignal',
      description: 'GRINDE E: Wichtigstes sticht mit Farben und Unterstreichungen heraus.',
      effectLabel: '+15% Workflow-Münzen & +5% XP',
      requiresKeys: ['t2a', 't2b'],
      effects: { workflowCoinsPct: 15, globalXpPct: 5 },
    },
    {
      key: 't3c',
      tier: 3,
      slotOffsetDeg: 16,
      radius: 355,
      name: 'Feynman-Klarheit',
      description: 'Was auf deiner Mindmap steht, erklärst du dem Teddybär in eigenen Worten.',
      effectLabel: '+12% Curveball-Münzen',
      requiresKeys: ['t2b', 'memory-t3a'],
      effects: { curveballCoinsPct: 12 },
    },
    {
      key: 't4a',
      tier: 4,
      slotOffsetDeg: -9,
      radius: 455,
      name: 'GRINDE-Perfektion',
      description: 'Deine Mindmaps sind echte visuelle Meisterwerke ohne Textwände.',
      effectLabel: '+20% Workflow-Münzen & +10% globale XP',
      requiresKeys: ['t3a', 't3b'],
      effects: { workflowCoinsPct: 20, globalXpPct: 10 },
    },
    {
      key: 't4b',
      tier: 4,
      slotOffsetDeg: 9,
      radius: 455,
      name: 'Meister des Netzes',
      description: 'Apex-Meisterschaft der Mindmaps: Alles hängt mit allem sichtbar zusammen.',
      effectLabel: '+12% globale Münzen & Titel «Mindmap-Virtuose»',
      requiresKeys: ['t3b', 't3c'],
      effects: { globalCoinsPct: 12, specialTitle: 'Mindmap-Virtuose' },
    },
  ]),

  // 3. Memory & Spaced Repetition (30°)
  ...buildBranchNodes('memory', 30, [
    {
      key: 't1',
      tier: 1,
      slotOffsetDeg: 0,
      radius: 135,
      name: 'Gedächtnis-Spur',
      description: 'Regelmässige kleine Wiederholungen schlagen spätes Pauken um Längen.',
      effectLabel: '+12% Münzen bei Spaced Rep & Versen',
      requiresKeys: ['core'],
      effects: { memoryCoinsPct: 12 },
    },
    {
      key: 't2a',
      tier: 2,
      slotOffsetDeg: -13,
      radius: 245,
      name: 'Flashcard-Funke',
      description: 'Aktives Umdrehen und lautes Abrufen verankert Fachbegriffe dauerhaft.',
      effectLabel: '+15% Gedächtnis-Münzen',
      requiresKeys: ['t1', 'mindmap-t2b'],
      effects: { memoryCoinsPct: 15 },
    },
    {
      key: 't2b',
      tier: 2,
      slotOffsetDeg: 13,
      radius: 245,
      name: 'Wort-Schatz',
      description: 'Bibelverse und Kernzitate sitzen Wort für Wort bis in die Tiefe.',
      effectLabel: '+8% globale XP',
      requiresKeys: ['t1', 'arena-t2a'],
      effects: { globalXpPct: 8 },
    },
    {
      key: 't3a',
      tier: 3,
      slotOffsetDeg: -16,
      radius: 355,
      name: 'Anti-Vergessens-Kurve',
      description: 'Du fängst Themen ab, genau bevor sie ins Überfällig kippen.',
      effectLabel: '+15% Gedächtnis-Münzen & +5% XP',
      requiresKeys: ['t2a', 'mindmap-t3c'],
      effects: { memoryCoinsPct: 15, globalXpPct: 5 },
    },
    {
      key: 't3b',
      tier: 3,
      slotOffsetDeg: 0,
      radius: 355,
      name: 'Auswendig-Tresor',
      description: 'Definitionen, Proben und Theorien sitzen abrufbereit im Schlaf.',
      effectLabel: '+10% globale Münzen',
      requiresKeys: ['t2a', 't2b'],
      effects: { globalCoinsPct: 10 },
    },
    {
      key: 't3c',
      tier: 3,
      slotOffsetDeg: 16,
      radius: 355,
      name: 'Buch-Synthese',
      description: 'Erkenntnisse aus Büchern fliessen direkt in deine Unterrichts- & Prüfungspraxis.',
      effectLabel: '+15% Gedächtnis-Münzen',
      requiresKeys: ['t2b', 'arena-t3a'],
      effects: { memoryCoinsPct: 15 },
    },
    {
      key: 't4a',
      tier: 4,
      slotOffsetDeg: -9,
      radius: 455,
      name: 'Langzeit-Archiv',
      description: 'Selbst Wochen nach dem Seminar bleiben deine Kernstrukturen glasklar.',
      effectLabel: '+20% Gedächtnis-Münzen & +10% XP',
      requiresKeys: ['t3a', 't3b'],
      effects: { memoryCoinsPct: 20, globalXpPct: 10 },
    },
    {
      key: 't4b',
      tier: 4,
      slotOffsetDeg: 9,
      radius: 455,
      name: 'Hüter des Wissens',
      description: 'Apex-Meisterschaft der Erinnerung: Nichts geht mehr verloren.',
      effectLabel: '+12% globale Münzen & Titel «Gedächtnis-Hüter»',
      requiresKeys: ['t3b', 't3c'],
      effects: { globalCoinsPct: 12, specialTitle: 'Gedächtnis-Hüter' },
    },
  ]),

  // 4. Arena & Bosskämpfe (90°)
  ...buildBranchNodes('arena', 90, [
    {
      key: 't1',
      tier: 1,
      slotOffsetDeg: 0,
      radius: 135,
      name: 'Mut zur Lücke',
      description: 'Du stellst dich gezielt fiesen Fragen statt nur Wohlfühl-Stoff zu lesen.',
      effectLabel: '+12% Münzen bei Curveballs',
      requiresKeys: ['core'],
      effects: { curveballCoinsPct: 12 },
    },
    {
      key: 't2a',
      tier: 2,
      slotOffsetDeg: -13,
      radius: 245,
      name: 'Fallen-Spürsinn',
      description: 'Typische Prüfungsfallen und Verwechslungen erkennst du nach Sekunden.',
      effectLabel: '+15% Curveball-Münzen',
      requiresKeys: ['t1', 'memory-t2b'],
      effects: { curveballCoinsPct: 15 },
    },
    {
      key: 't2b',
      tier: 2,
      slotOffsetDeg: 13,
      radius: 245,
      name: 'Zeitdruck-Atem',
      description: 'Der Countdown treibt dich nicht in Hektik, sondern schärft deinen Fokus.',
      effectLabel: '+20 Sek. Boss-Fight-Zeit',
      requiresKeys: ['t1', 'world-t2a'],
      effects: { bossExtraSeconds: 20 },
    },
    {
      key: 't3a',
      tier: 3,
      slotOffsetDeg: -16,
      radius: 355,
      name: '50/50 Taktik-Joker',
      description: 'Schaltet im Boss-Fight einen 50/50-Joker frei, der zwei falsche Antworten streicht!',
      effectLabel: '1× 50/50-Joker pro Boss-Fight',
      requiresKeys: ['t2a', 'memory-t3c'],
      effects: { bossFiftyFiftyCharges: 1 },
    },
    {
      key: 't3b',
      tier: 3,
      slotOffsetDeg: 0,
      radius: 355,
      name: 'Boss-Jäger',
      description: 'Jeder bestandene Bosskampf bringt dir deutlich mehr Beute.',
      effectLabel: '+20% Münzen bei Bosskämpfen',
      requiresKeys: ['t2a', 't2b'],
      effects: { bossCoinsPct: 20 },
    },
    {
      key: 't3c',
      tier: 3,
      slotOffsetDeg: 16,
      radius: 355,
      name: 'Extra-Reserve',
      description: 'Zusätzliche Zeitreserve für knifflige Endboss-Fragen.',
      effectLabel: '+30 Sek. Boss-Fight-Zeit',
      requiresKeys: ['t2b', 'world-t3a'],
      effects: { bossExtraSeconds: 30 },
    },
    {
      key: 't4a',
      tier: 4,
      slotOffsetDeg: -9,
      radius: 455,
      name: 'Doppel-Joker',
      description: 'Noch ein zweiter 50/50-Joker sowie +15% Curveball-Beute.',
      effectLabel: '+1 Joker & +15% Curveball-Münzen',
      requiresKeys: ['t3a', 't3b'],
      effects: { bossFiftyFiftyCharges: 1, curveballCoinsPct: 15 },
    },
    {
      key: 't4b',
      tier: 4,
      slotOffsetDeg: 9,
      radius: 455,
      name: 'Prüfungs-Champion',
      description: 'Apex-Meisterschaft der Arena: Du dominierst jeden Bosskampf.',
      effectLabel: '+25% Boss-Münzen & Titel «Prüfungs-Bezwinger»',
      requiresKeys: ['t3b', 't3c'],
      effects: { bossCoinsPct: 25, specialTitle: 'Prüfungs-Bezwinger' },
    },
  ]),

  // 5. App & Lern-Welt (150°)
  ...buildBranchNodes('world', 150, [
    {
      key: 't1',
      tier: 1,
      slotOffsetDeg: 0,
      radius: 135,
      name: 'Münz-Magnet',
      description: 'Dein Cockpit belohnt echte Arbeit effizienter.',
      effectLabel: '+8% globale Münzen',
      requiresKeys: ['core'],
      effects: { globalCoinsPct: 8 },
    },
    {
      key: 't2a',
      tier: 2,
      slotOffsetDeg: -13,
      radius: 245,
      name: 'Insel-Rabatt I',
      description: 'Fynns Baumeister arbeiten günstiger für deine 2D-Lerninsel.',
      effectLabel: '10% Rabatt auf Insel-Bauwerke',
      requiresKeys: ['t1', 'arena-t2b'],
      effects: { worldDiscountPct: 10 },
    },
    {
      key: 't2b',
      tier: 2,
      slotOffsetDeg: 13,
      radius: 245,
      name: 'Meilenstein-Sammler',
      description: 'Abgeholte Meilensteine werfen extra Schätze ab.',
      effectLabel: '+15% Münzen bei Meilensteinen',
      requiresKeys: ['t1', 'reallife-t2a'],
      effects: { milestoneCoinsPct: 15 },
    },
    {
      key: 't3a',
      tier: 3,
      slotOffsetDeg: -16,
      radius: 355,
      name: 'Fynns Rückenwind',
      description: 'Höhere XP-Ausbeute lässt dich schneller neue Skillpoints verdienen.',
      effectLabel: '+12% globale XP',
      requiresKeys: ['t2a', 'arena-t3c'],
      effects: { globalXpPct: 12 },
    },
    {
      key: 't3b',
      tier: 3,
      slotOffsetDeg: 0,
      radius: 355,
      name: 'Insel-Rabatt II',
      description: 'Nochmals spürbar günstigere Bauwerke auf deiner Lern-Insel.',
      effectLabel: '+15% Rabatt auf Insel-Bauwerke',
      requiresKeys: ['t2a', 't2b'],
      effects: { worldDiscountPct: 15 },
    },
    {
      key: 't3c',
      tier: 3,
      slotOffsetDeg: 16,
      radius: 355,
      name: 'Schatz-Kompass',
      description: 'Steigert sowohl Meilenstein- als auch globale Münzgewinne.',
      effectLabel: '+15% Meilenstein- & +6% globale Münzen',
      requiresKeys: ['t2b', 'reallife-t3a'],
      effects: { milestoneCoinsPct: 15, globalCoinsPct: 6 },
    },
    {
      key: 't4a',
      tier: 4,
      slotOffsetDeg: -9,
      radius: 455,
      name: 'Goldene Ökonomie',
      description: 'Jeder abgeschlossene Lernschritt füllt deine Schatzkammer deutlich schneller.',
      effectLabel: '+12% globale Münzen & +10% XP',
      requiresKeys: ['t3a', 't3b'],
      effects: { globalCoinsPct: 12, globalXpPct: 10 },
    },
    {
      key: 't4b',
      tier: 4,
      slotOffsetDeg: 9,
      radius: 455,
      name: 'Welten-Erbauer',
      description: 'Apex-Meisterschaft der Lern-Welt: Dein Königreich des Wissens erstrahlt.',
      effectLabel: '+10% Insel-Rabatt & Titel «Welten-Architekt»',
      requiresKeys: ['t3b', 't3c'],
      effects: { worldDiscountPct: 10, specialTitle: 'Welten-Architekt' },
    },
  ]),

  // 6. Reallife-Meisterschaft (210°)
  ...buildBranchNodes('reallife', 210, [
    {
      key: 't1',
      tier: 1,
      slotOffsetDeg: 0,
      radius: 135,
      name: 'Handy-Bannkreis',
      description: 'Im echten Leben: Handy während Lernblöcken in ein anderes Zimmer legen.',
      effectLabel: '+8% globale XP in der App',
      realLifeHabit: '25 Min. Deep Work ohne Handy in Reichweite',
      requiresKeys: ['core'],
      effects: { globalXpPct: 8 },
    },
    {
      key: 't2a',
      tier: 2,
      slotOffsetDeg: -13,
      radius: 245,
      name: 'Schlaf-Schild',
      description: 'Konsolidierung passiert im Schlaf — 7,5–8 Stunden Schlaf sind dein stärkster Booster.',
      effectLabel: '+10% Gedächtnis-Münzen',
      realLifeHabit: 'Feste Schlafenszeit vor wichtigen Lerntagen',
      requiresKeys: ['t1', 'world-t2b'],
      effects: { memoryCoinsPct: 10 },
    },
    {
      key: 't2b',
      tier: 2,
      slotOffsetDeg: 13,
      radius: 245,
      name: 'Morgen-Fokus-Ritual',
      description: 'Zuerst den wichtigsten Brocken des Tages erledigen, bevor Kleinigkeiten ablenken.',
      effectLabel: '+10% Pendenzen-Münzen',
      realLifeHabit: 'Erste 45 Min. des Tages für Schritt #1 nutzen',
      requiresKeys: ['t1', 'foundation-t2a'],
      effects: { pendenzCoinsPct: 10 },
    },
    {
      key: 't3a',
      tier: 3,
      slotOffsetDeg: -16,
      radius: 355,
      name: 'Bewegungs-Reset',
      description: 'Kurzer Spaziergang oder Bewegung zwischen intensiven Einheiten lädt das Gehirn neu.',
      effectLabel: '+8% globale Münzen',
      realLifeHabit: 'Nach jedem 60-Min.-Block 10 Min. an die frische Luft',
      requiresKeys: ['t2a', 'world-t3c'],
      effects: { globalCoinsPct: 8 },
    },
    {
      key: 't3b',
      tier: 3,
      slotOffsetDeg: 0,
      radius: 355,
      name: 'Seminar-Präsenz',
      description: 'Mit Pre-Study im Kopf hörst du im Seminar aktiv zu und stellst kluge Fragen.',
      effectLabel: '+12% Workflow-Münzen & +5% XP',
      realLifeHabit: 'In jedem Seminar mindestens 1 Frage oder Verknüpfung notieren',
      requiresKeys: ['t2a', 't2b'],
      effects: { workflowCoinsPct: 12, globalXpPct: 5 },
    },
    {
      key: 't3c',
      tier: 3,
      slotOffsetDeg: 16,
      radius: 355,
      name: 'Prüfungs-Ruhe',
      description: 'Ruhige Atmung vor der Prüfung hält dein Arbeitsgedächtnis offen.',
      effectLabel: '+25 Sek. Boss-Fight-Zeit',
      realLifeHabit: 'Vor jeder Probe & Prüfung 60 Sek. ruhig 4-4-6 atmen',
      requiresKeys: ['t2b'],
      effects: { bossExtraSeconds: 25 },
    },
    {
      key: 't4a',
      tier: 4,
      slotOffsetDeg: -9,
      radius: 455,
      name: 'Lehrperson-Identität',
      description: 'Du lernst nicht nur für Noten, sondern um Kindern & Jugendlichen stark zu begegnen.',
      effectLabel: '+15% globale XP & +10% globale Münzen',
      realLifeHabit: 'Bei jedem Thema fragen: Wie erkläre ich das einer Schulklasse?',
      requiresKeys: ['t3a', 't3b'],
      effects: { globalXpPct: 15, globalCoinsPct: 10 },
    },
    {
      key: 't4b',
      tier: 4,
      slotOffsetDeg: 9,
      radius: 455,
      name: 'Meister des Alltags',
      description: 'Apex-Meisterschaft im Reallife: Lernstärke, Ausgleich und innere Ruhe im Einklang.',
      effectLabel: '+15% Boss-Münzen & Titel «Meister des Gleichgewichts»',
      realLifeHabit: 'Bewusster Feierabend nach erfülltem Tagesziel',
      requiresKeys: ['t3b', 't3c'],
      effects: { bossCoinsPct: 15, specialTitle: 'Meister des Gleichgewichts' },
    },
  ]),
];

export interface ActiveRpgBonuses {
  heroClass: HeroClassDef | null;
  availableSkillPoints: number;
  totalEarnedSkillPoints: number;
  spentSkillPoints: number;
  unlockedSkillCount: number;
  globalXpPct: number;
  globalCoinsPct: number;
  workflowCoinsPct: number;
  pendenzCoinsPct: number;
  bossCoinsPct: number;
  curveballCoinsPct: number;
  memoryCoinsPct: number;
  milestoneCoinsPct: number;
  bossExtraSeconds: number;
  bossFiftyFiftyCharges: number;
  worldDiscountPct: number;
  activeTitle: string;
}

export function computeActiveRpgBonuses(profile: UserProfile): ActiveRpgBonuses {
  const heroClass = HERO_CLASSES.find((c) => c.id === profile.heroClass) ?? null;
  const unlockedIds = new Set(profile.unlockedSkillIds ?? []);

  let globalXpPct = heroClass?.bonuses.globalXpPct ?? 0;
  let globalCoinsPct = 0;
  let workflowCoinsPct = heroClass?.bonuses.workflowCoinsPct ?? 0;
  let pendenzCoinsPct = heroClass?.bonuses.pendenzCoinsPct ?? 0;
  let bossCoinsPct = heroClass?.bonuses.bossCoinsPct ?? 0;
  let curveballCoinsPct = heroClass?.bonuses.curveballCoinsPct ?? 0;
  let memoryCoinsPct = heroClass?.bonuses.memoryCoinsPct ?? 0;
  let milestoneCoinsPct = 0;
  let bossExtraSeconds = heroClass?.bonuses.bossExtraSeconds ?? 0;
  let bossFiftyFiftyCharges = 0;
  let worldDiscountPct = 0;
  let activeTitle = heroClass ? heroClass.name : 'Abenteurer';

  for (const node of SKILL_TREE_NODES) {
    if (!unlockedIds.has(node.id)) continue;
    const e = node.effects;
    globalXpPct += e.globalXpPct ?? 0;
    globalCoinsPct += e.globalCoinsPct ?? 0;
    workflowCoinsPct += e.workflowCoinsPct ?? 0;
    pendenzCoinsPct += e.pendenzCoinsPct ?? 0;
    bossCoinsPct += e.bossCoinsPct ?? 0;
    curveballCoinsPct += e.curveballCoinsPct ?? 0;
    memoryCoinsPct += e.memoryCoinsPct ?? 0;
    milestoneCoinsPct += e.milestoneCoinsPct ?? 0;
    bossExtraSeconds += e.bossExtraSeconds ?? 0;
    bossFiftyFiftyCharges += e.bossFiftyFiftyCharges ?? 0;
    worldDiscountPct += e.worldDiscountPct ?? 0;
    if (e.specialTitle) activeTitle = e.specialTitle;
  }

  worldDiscountPct = Math.min(50, worldDiscountPct);

  const levelSp = Math.max(0, (profile.level ?? 1) - 1);
  const bonusSp = profile.bonusSkillPoints ?? 0;
  const totalEarnedSkillPoints = levelSp + bonusSp;
  const spentSkillPoints = profile.spentSkillPoints ?? 0;
  const availableSkillPoints = Math.max(0, totalEarnedSkillPoints - spentSkillPoints);

  return {
    heroClass,
    availableSkillPoints,
    totalEarnedSkillPoints,
    spentSkillPoints,
    unlockedSkillCount: unlockedIds.size,
    globalXpPct,
    globalCoinsPct,
    workflowCoinsPct,
    pendenzCoinsPct,
    bossCoinsPct,
    curveballCoinsPct,
    memoryCoinsPct,
    milestoneCoinsPct,
    bossExtraSeconds,
    bossFiftyFiftyCharges,
    worldDiscountPct,
    activeTitle,
  };
}

export function getDiscountedWorldCost(baseCost: number, discountPct: number): number {
  if (!discountPct || discountPct <= 0) return baseCost;
  return Math.max(5, Math.round(baseCost * (1 - Math.min(50, discountPct) / 100)));
}

export type MilestoneCategory =
  | 'Fundament'
  | 'GRINDE'
  | 'Spaced Rep'
  | 'Curveballs & Auswendig'
  | 'Bosskämpfe'
  | 'Bibel & Bücher'
  | 'Welt & Klasse';

export interface MilestoneDef {
  id: string;
  category: MilestoneCategory;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  rewardXp: number;
  rewardSp: number;
  measure: (state: LearningState, allTopics: TopicRegion[]) => number;
}

export interface EvaluatedMilestone {
  def: MilestoneDef;
  current: number;
  target: number;
  progressPct: number;
  completed: boolean;
  claimed: boolean;
  claimable: boolean;
}

export const MILESTONES: MilestoneDef[] = [
  // Fundament (4)
  {
    id: 'ms-class-chosen',
    category: 'Welt & Klasse',
    title: 'Berufung gewählt',
    description: 'Wähle deine RPG-Lernklasse im Skilltree.',
    target: 1,
    rewardCoins: 20,
    rewardXp: 30,
    rewardSp: 1,
    measure: (s) => (s.profile.heroClass ? 1 : 0),
  },
  {
    id: 'ms-prestudy-3',
    category: 'Fundament',
    title: 'Pre-Study Starter',
    description: 'Schliesse bei 3 Themen das Pre-Study ab.',
    target: 3,
    rewardCoins: 30,
    rewardXp: 40,
    rewardSp: 1,
    measure: (s, topics) =>
      topics.filter((t) => s.topicProgress[t.id]?.workflowSteps?.pre_study).length,
  },
  {
    id: 'ms-prestudy-10',
    category: 'Fundament',
    title: 'Weitblick-Sammler',
    description: 'Schliesse bei 10 Themen das Pre-Study ab.',
    target: 10,
    rewardCoins: 65,
    rewardXp: 90,
    rewardSp: 2,
    measure: (s, topics) =>
      topics.filter((t) => s.topicProgress[t.id]?.workflowSteps?.pre_study).length,
  },
  {
    id: 'ms-mindmap-5',
    category: 'Fundament',
    title: 'Kartograf',
    description: 'Erstelle für 5 Themen eine eigene Mindmap.',
    target: 5,
    rewardCoins: 50,
    rewardXp: 70,
    rewardSp: 1,
    measure: (s, topics) =>
      topics.filter((t) => s.topicProgress[t.id]?.workflowSteps?.mindmap).length,
  },
  {
    id: 'ms-pendenzen-5',
    category: 'Fundament',
    title: 'Deadline-Räumer',
    description: 'Hake 5 Prüfungen oder Pendenzen sauber ab.',
    target: 5,
    rewardCoins: 55,
    rewardXp: 75,
    rewardSp: 1,
    measure: (s) => (s.pendenzen ?? []).filter((p) => p.status === 'done').length,
  },

  // GRINDE (4)
  {
    id: 'ms-grinde-1',
    category: 'GRINDE',
    title: 'Erste perfekte Mindmap',
    description: 'Erfülle bei 1 Thema alle 5 GRINDE-Skinning-Punkte.',
    target: 1,
    rewardCoins: 35,
    rewardXp: 50,
    rewardSp: 1,
    measure: (s, topics) =>
      topics.filter((t) => getSkinningProgress(s.topicProgress[t.id]).isPerfect).length,
  },
  {
    id: 'ms-grinde-5',
    category: 'GRINDE',
    title: 'Skinning-Künstler',
    description: 'Bringe 5 Mindmaps auf 5/5 GRINDE-Perfektion.',
    target: 5,
    rewardCoins: 80,
    rewardXp: 110,
    rewardSp: 2,
    measure: (s, topics) =>
      topics.filter((t) => getSkinningProgress(s.topicProgress[t.id]).isPerfect).length,
  },
  {
    id: 'ms-grinde-10',
    category: 'GRINDE',
    title: 'Visueller Meister',
    description: 'Bringe 10 Mindmaps auf 5/5 GRINDE-Perfektion.',
    target: 10,
    rewardCoins: 140,
    rewardXp: 180,
    rewardSp: 3,
    measure: (s, topics) =>
      topics.filter((t) => getSkinningProgress(s.topicProgress[t.id]).isPerfect).length,
  },
  {
    id: 'ms-workflow-full-3',
    category: 'GRINDE',
    title: '5-Schritte-Finisher',
    description: 'Schliesse bei 3 Themen alle 5 Workflow-Schritte ab.',
    target: 3,
    rewardCoins: 70,
    rewardXp: 90,
    rewardSp: 1,
    measure: (s, topics) =>
      topics.filter((t) => getCompletedWorkflowCount(s.topicProgress[t.id]) >= 5).length,
  },

  // Spaced Repetition (4)
  {
    id: 'ms-sr-3',
    category: 'Spaced Rep',
    title: 'Erste Wiederholungswelle',
    description: 'Wiederhole 3 Themen mindestens einmal aktiv per Spaced Repetition.',
    target: 3,
    rewardCoins: 35,
    rewardXp: 50,
    rewardSp: 1,
    measure: (s, topics) =>
      topics.filter((t) => (s.topicProgress[t.id]?.repetitions ?? 0) >= 1).length,
  },
  {
    id: 'ms-sr-streak-5',
    category: 'Spaced Rep',
    title: '5-Tage-Flamme',
    description: 'Erreiche einen Lernstreak von 5 Tagen.',
    target: 5,
    rewardCoins: 60,
    rewardXp: 80,
    rewardSp: 1,
    measure: (s) => s.profile.streakDays ?? 0,
  },
  {
    id: 'ms-bible-3',
    category: 'Spaced Rep',
    title: 'Bibelvers-Festiger',
    description: 'Übe 3 Bibelverse mit mindestens 1 Wiederholung.',
    target: 3,
    rewardCoins: 35,
    rewardXp: 45,
    rewardSp: 1,
    measure: (s) => s.bibleVerses.filter((v) => v.repetitions >= 1).length,
  },
  {
    id: 'ms-book-5',
    category: 'Spaced Rep',
    title: 'Buch-Detektiv',
    description: 'Meistere 5 Kern-Facts aus deinen Büchern.',
    target: 5,
    rewardCoins: 40,
    rewardXp: 55,
    rewardSp: 1,
    measure: (s) =>
      s.books.reduce((sum, b) => sum + b.facts.filter((f) => f.mastered).length, 0),
  },

  // Curveballs & Auswendig (4)
  {
    id: 'ms-curveball-5',
    category: 'Curveballs & Auswendig',
    title: 'Transfer-Jäger',
    description: 'Löse 5 Curveball-/Abfragefragen erfolgreich.',
    target: 5,
    rewardCoins: 45,
    rewardXp: 65,
    rewardSp: 1,
    measure: (s, topics) => {
      const fromTopics = topics.reduce(
        (sum, t) => sum + (s.topicProgress[t.id]?.curveballsPassed ?? 0),
        0
      );
      const fromGemini = (s.profile.questionHistory ?? []).filter(
        (q) => q.result === 'correct'
      ).length;
      return fromTopics + fromGemini;
    },
  },
  {
    id: 'ms-curveball-20',
    category: 'Curveballs & Auswendig',
    title: 'Fallen-Entschärfer',
    description: 'Löse 20 Curveball-/Abfragefragen erfolgreich.',
    target: 20,
    rewardCoins: 110,
    rewardXp: 150,
    rewardSp: 2,
    measure: (s, topics) => {
      const fromTopics = topics.reduce(
        (sum, t) => sum + (s.topicProgress[t.id]?.curveballsPassed ?? 0),
        0
      );
      const fromGemini = (s.profile.questionHistory ?? []).filter(
        (q) => q.result === 'correct'
      ).length;
      return fromTopics + fromGemini;
    },
  },
  {
    id: 'ms-memorized-4',
    category: 'Curveballs & Auswendig',
    title: 'Auswendig-Kern',
    description: 'Bestätige bei 4 Themen, dass der Stoff auswendig sitzt.',
    target: 4,
    rewardCoins: 60,
    rewardXp: 85,
    rewardSp: 1,
    measure: (s, topics) =>
      topics.filter((t) => s.topicProgress[t.id]?.memorized).length,
  },
  {
    id: 'ms-spicker-ready',
    category: 'Curveballs & Auswendig',
    title: 'Spicker geschmiedet',
    description: 'Stelle in Psychologie oder Bildungssoziologie einen erlaubten Spicker fertig (Fertig/Erprobt).',
    target: 1,
    rewardCoins: 45,
    rewardXp: 60,
    rewardSp: 1,
    measure: (s) =>
      Object.values(s.profile.subjectExamConfigs ?? {}).filter(
        (cfg) =>
          cfg.spickerAllowed && (cfg.spickerStatus === 'ready' || cfg.spickerStatus === 'tested')
      ).length,
  },

  // Bosskämpfe (4)
  {
    id: 'ms-boss-1',
    category: 'Bosskämpfe',
    title: 'Erstes Gefecht',
    description: 'Absolviere deinen ersten Boss-Fight (egal wie er ausgeht).',
    target: 1,
    rewardCoins: 30,
    rewardXp: 45,
    rewardSp: 1,
    measure: (s) => (s.profile.bossHistory ?? []).length,
  },
  {
    id: 'ms-boss-win-3',
    category: 'Bosskämpfe',
    title: 'Boss-Bezwinger',
    description: 'Bestehe 3 Boss-Fights mit mindestens 60%.',
    target: 3,
    rewardCoins: 75,
    rewardXp: 110,
    rewardSp: 2,
    measure: (s) => (s.profile.bossHistory ?? []).filter((b) => b.passed).length,
  },
  {
    id: 'ms-boss-ace',
    category: 'Bosskämpfe',
    title: 'Prüfungs-Glanzleistung',
    description: 'Schliesse einen Boss-Fight mit mindestens 85% ab.',
    target: 1,
    rewardCoins: 90,
    rewardXp: 130,
    rewardSp: 2,
    measure: (s) =>
      (s.profile.bossHistory ?? []).filter((b) => b.ratio >= 0.85).length,
  },
  {
    id: 'ms-boss-total-6',
    category: 'Bosskämpfe',
    title: 'Ausdauer-Kämpfer',
    description: 'Absolviere insgesamt 6 Boss-Fights quer durch deine Fächer.',
    target: 6,
    rewardCoins: 110,
    rewardXp: 140,
    rewardSp: 2,
    measure: (s) => (s.profile.bossHistory ?? []).length,
  },

  // Welt & Skilltree (3)
  {
    id: 'ms-skills-5',
    category: 'Welt & Klasse',
    title: 'Erwachendes Talent',
    description: 'Schalte 5 Knoten im Skilltree-Netz frei.',
    target: 5,
    rewardCoins: 45,
    rewardXp: 65,
    rewardSp: 1,
    measure: (s) => (s.profile.unlockedSkillIds ?? []).length,
  },
  {
    id: 'ms-skills-15',
    category: 'Welt & Klasse',
    title: 'Netz-Meister',
    description: 'Schalte 15 Knoten im Skilltree-Netz frei.',
    target: 15,
    rewardCoins: 120,
    rewardXp: 160,
    rewardSp: 2,
    measure: (s) => (s.profile.unlockedSkillIds ?? []).length,
  },
  {
    id: 'ms-world-3',
    category: 'Welt & Klasse',
    title: 'Insel-Pionier',
    description: 'Errichte 3 Bauwerke auf deiner Lern-Insel.',
    target: 3,
    rewardCoins: 60,
    rewardXp: 90,
    rewardSp: 1,
    measure: (s) => (s.profile.unlockedWorldItems ?? []).length,
  },

  // Bibel & Bücher (3)
  {
    id: 'ms-bible-3',
    category: 'Bibel & Bücher',
    title: 'Wort im Herzen',
    description: 'Übe 3 Bibelverse aktiv (Mindestens 1 Wiederholung oder 50%+ Mastery).',
    target: 3,
    rewardCoins: 45,
    rewardXp: 70,
    rewardSp: 1,
    measure: (s) =>
      (s.bibleVerses ?? []).filter((v) => v.repetitions > 0 || v.mastery >= 50).length,
  },
  {
    id: 'ms-books-5',
    category: 'Bibel & Bücher',
    title: 'Buch-Entdecker',
    description: 'Meistere 5 Kern-Facts aus deinen Büchern & Obsidian-Notizen.',
    target: 5,
    rewardCoins: 50,
    rewardXp: 75,
    rewardSp: 1,
    measure: (s) =>
      (s.books ?? []).reduce(
        (sum, b) => sum + b.facts.filter((f) => f.mastered).length,
        0
      ),
  },
  {
    id: 'ms-holistic',
    category: 'Bibel & Bücher',
    title: 'Ganzheitlich wachsen',
    description: 'Sei sowohl im Studium (min. 1 Thema) als auch bei Bibelversen oder Büchern aktiv.',
    target: 2,
    rewardCoins: 65,
    rewardXp: 90,
    rewardSp: 1,
    measure: (s, topics) => {
      const hasStudy = topics.some(
        (t) =>
          (s.topicProgress[t.id]?.repetitions ?? 0) > 0 ||
          Object.values(s.topicProgress[t.id]?.workflowSteps ?? {}).some(Boolean)
      );
      const hasPersonal =
        (s.bibleVerses ?? []).some((v) => v.repetitions > 0) ||
        (s.books ?? []).some((b) => b.facts.some((f) => f.mastered));
      return (hasStudy ? 1 : 0) + (hasPersonal ? 1 : 0);
    },
  },
];

export function evaluateMilestones(
  state: LearningState,
  allTopics: TopicRegion[]
): EvaluatedMilestone[] {
  const claimedSet = new Set(state.profile.claimedMilestoneIds ?? []);
  return MILESTONES.map((def) => {
    const raw = def.measure(state, allTopics);
    const current = Math.min(def.target, Math.max(0, raw));
    const progressPct = Math.round((current / Math.max(1, def.target)) * 100);
    const completed = current >= def.target;
    const claimed = claimedSet.has(def.id);
    return {
      def,
      current,
      target: def.target,
      progressPct,
      completed,
      claimed,
      claimable: completed && !claimed,
    };
  });
}
