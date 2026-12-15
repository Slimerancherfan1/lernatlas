import {
  HeaderCrestId,
  HeroClassId,
  IslandWeatherId,
  KnightAbilityId,
  LearningState,
  ProfileFrameId,
  ThemeMode,
  TopicRegion,
  UserProfile,
} from '../types/learning';
import { getSkinningProgress } from '../utils/examReadiness';
import { getLevelInfo } from '../utils/spacedRepetition';
import { getWorkflowProgressCounts, WORLD_ITEMS } from '../utils/workflow';
import { getHeroClassShopAffinity } from './realLifeShop';
import { STARTER_THEMES } from './skillUnlocks';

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
    critChancePct?: number;
    focusXpPct?: number;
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
      '+5% Münzen bei Pendenzen & +3% im Workflow',
      '+3% globale XP & +3% Kritische-Treffer-Chance',
      '+10 Sek. Ruhe-Puffer im Boss-Fight',
      'Shop: -5% auf Ausgleich & Feierabend + +4% Schatz-Glück',
    ],
    bonuses: {
      workflowCoinsPct: 3,
      pendenzCoinsPct: 5,
      bossCoinsPct: 0,
      curveballCoinsPct: 0,
      memoryCoinsPct: 0,
      globalXpPct: 3,
      bossExtraSeconds: 10,
      critChancePct: 3,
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
      '+5% Münzen bei Bosskämpfen & +4% bei Curveballs',
      '+12 Sek. Bonuszeit in jedem Boss-Fight',
      '+3% globale XP & +4% Kritische-Treffer-Chance',
      'Shop: -5% auf Gaming & Medien + doppelte Truhen-Ladung bei Bossen',
    ],
    bonuses: {
      workflowCoinsPct: 0,
      pendenzCoinsPct: 0,
      bossCoinsPct: 5,
      curveballCoinsPct: 4,
      memoryCoinsPct: 0,
      globalXpPct: 3,
      bossExtraSeconds: 12,
      critChancePct: 4,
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
      '+5% Münzen im 5-Schritte-Workflow & GRINDE-Skinning',
      '+5% Bonus-XP bei Fokus-Sprints & +3% globale XP',
      '+3% Münzen bei Curveballs & Transfer',
      'Shop: -5% auf Genuss & Snacks + +5% Schatz-Glück',
    ],
    bonuses: {
      workflowCoinsPct: 5,
      pendenzCoinsPct: 0,
      bossCoinsPct: 0,
      curveballCoinsPct: 3,
      memoryCoinsPct: 0,
      globalXpPct: 3,
      bossExtraSeconds: 0,
      focusXpPct: 5,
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
      '+6% Münzen bei Bibelversen, Büchern & Gedächtnis-Reviews',
      '+3% Münzen im Workflow & +3% globale XP',
      '+4% Bonus-XP bei Fokus-Sprints',
      'Shop: -1 ✨ bei Weisheits-Belohnungen + +8% Schatz-Glück',
    ],
    bonuses: {
      workflowCoinsPct: 3,
      pendenzCoinsPct: 0,
      bossCoinsPct: 0,
      curveballCoinsPct: 0,
      memoryCoinsPct: 6,
      globalXpPct: 3,
      bossExtraSeconds: 0,
      focusXpPct: 4,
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
  achievementCoinsPct?: number;
  bossExtraSeconds?: number;
  bossFiftyFiftyCharges?: number;
  bossComboShield?: number;
  worldDiscountPct?: number;
  realLifeDiscountPct?: number;
  surpriseLuckPct?: number;
  critChancePct?: number;
  focusXpPct?: number;
  streakFreezeBonus?: number;
  specialTitle?: string;
  unlockAbilityId?: KnightAbilityId;
  unlockGearId?: string;
  unlockThemeId?: ThemeMode;
  unlockFrameId?: ProfileFrameId;
  unlockCrestId?: HeaderCrestId;
  unlockWeatherId?: IslandWeatherId;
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
    const spCost = s.tier === 1 ? 1 : s.tier === 2 ? 2 : s.tier === 3 ? 3 : 4;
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
    effectLabel: '+2% globale XP & +2% globale Münzen',
    x: CX,
    y: CY,
    requiresAny: [],
    spCost: 0,
    effects: { globalXpPct: 2, globalCoinsPct: 2 },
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
      effectLabel: '+3% Münzen bei Workflow-Schritten',
      requiresKeys: ['core'],
      effects: { workflowCoinsPct: 3, unlockGearId: 'shield_guardian', unlockFrameId: 'ember_pulse' },
    },
    {
      key: 't2a',
      tier: 2,
      slotOffsetDeg: -13,
      radius: 245,
      name: 'Deadline-Schild',
      description: 'Pendenzen und Abgaben werden frühzeitig geplant — plus +1 Max. Streak-Schild!',
      effectLabel: '+3% Pendenzen-Münzen & +1 Max. Streak-Schild',
      requiresKeys: ['t1', 'reallife-t2b'],
      effects: {
        pendenzCoinsPct: 3,
        streakFreezeBonus: 1,
        unlockGearId: 'shield_bulwark',
        unlockAbilityId: 'iron_shield',
      },
    },
    {
      key: 't2b',
      tier: 2,
      slotOffsetDeg: 13,
      radius: 245,
      name: 'Wissens-Anker',
      description: 'Vom grossen Ganzen zum Detail — jede neue Info findet sofort ihren Platz.',
      effectLabel: '+2% globale XP & +4% Fokus-Sprint XP',
      requiresKeys: ['t1', 'mindmap-t2a'],
      effects: { globalXpPct: 2, focusXpPct: 4 },
    },
    {
      key: 't3a',
      tier: 3,
      slotOffsetDeg: -16,
      radius: 355,
      name: 'Taktgeber',
      description: 'Tages-Routinen aus Spaced Repetition und Pre-Study laufen wie ein Uhrwerk.',
      effectLabel: '+4% Pendenzen-Münzen & +3% Kritische Treffer',
      requiresKeys: ['t2a'],
      effects: { pendenzCoinsPct: 4, critChancePct: 3 },
    },
    {
      key: 't3b',
      tier: 3,
      slotOffsetDeg: 0,
      radius: 355,
      name: 'Spicker-Meister',
      description: 'Wo ein Spicker erlaubt ist, baust du ihn so präzise, dass ein Blick genügt.',
      effectLabel: '+4% Münzen bei Workflow-Schritten',
      requiresKeys: ['t2a', 't2b'],
      effects: { workflowCoinsPct: 4 },
    },
    {
      key: 't3c',
      tier: 3,
      slotOffsetDeg: 16,
      radius: 355,
      name: 'Lernplan-Kompass',
      description: 'Du steuerst gezielt deine grössten Lücken an statt Bequemlichkeitsthemen.',
      effectLabel: '+3% globale Münzen',
      requiresKeys: ['t2b', 'mindmap-t3a'],
      effects: { globalCoinsPct: 3 },
    },
    {
      key: 't4a',
      tier: 4,
      slotOffsetDeg: -9,
      radius: 455,
      name: 'Eiserne Disziplin',
      description: 'Keine Abgabe und keine Prüfung überrascht dich mehr.',
      effectLabel: '+3% globale XP, +4% Fokus-XP & +3% Pendenzen-Münzen',
      requiresKeys: ['t3a', 't3b'],
      effects: { globalXpPct: 3, focusXpPct: 4, pendenzCoinsPct: 3 },
    },
    {
      key: 't4b',
      tier: 4,
      slotOffsetDeg: 9,
      radius: 455,
      name: 'Krone des Fundaments',
      description: 'Apex-Meisterschaft der Struktur: Jedes Modul steht auf festem Boden.',
      effectLabel: '+3% globale Münzen, +3% Crit & Titel «Struktur-Grossmeister»',
      requiresKeys: ['t3b', 't3c'],
      effects: {
        globalCoinsPct: 3,
        critChancePct: 3,
        specialTitle: 'Struktur-Grossmeister',
        unlockGearId: 'shield_radiant',
        unlockCrestId: 'dragon_crown',
      },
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
      effectLabel: '+3% Münzen im Workflow',
      requiresKeys: ['core'],
      effects: { workflowCoinsPct: 3, unlockGearId: 'sword_quill' },
    },
    {
      key: 't2a',
      tier: 2,
      slotOffsetDeg: -13,
      radius: 245,
      name: 'Cluster-Weber',
      description: 'GRINDE G+I: Gruppen & Querverbindungen machen aus Einzelinfos ein Netz.',
      effectLabel: '+2% globale XP & +3% Kritische Treffer',
      requiresKeys: ['t1', 'foundation-t2b'],
      effects: {
        globalXpPct: 2,
        critChancePct: 3,
        unlockGearId: 'boots_feather',
        unlockAbilityId: 'feather_boots',
      },
    },
    {
      key: 't2b',
      tier: 2,
      slotOffsetDeg: 13,
      radius: 245,
      name: 'Bild-Sprache',
      description: 'GRINDE N: Symbole, Skizzen & Icons ersetzen trockene Sätze.',
      effectLabel: '+3% Münzen im Workflow',
      requiresKeys: ['t1', 'memory-t2a'],
      effects: { workflowCoinsPct: 3, unlockFrameId: 'rune_orbit' },
    },
    {
      key: 't3a',
      tier: 3,
      slotOffsetDeg: -16,
      radius: 355,
      name: 'Kompass-Pfeil',
      description: 'GRINDE D: Startpunkt und Lesefluss springen sofort ins Auge.',
      effectLabel: '+2% globale Münzen & +5% Fokus-Sprint XP',
      requiresKeys: ['t2a', 'foundation-t3c'],
      effects: { globalCoinsPct: 2, focusXpPct: 5, unlockThemeId: 'astral' },
    },
    {
      key: 't3b',
      tier: 3,
      slotOffsetDeg: 0,
      radius: 355,
      name: 'Leuchtsignal',
      description: 'GRINDE E: Wichtigstes sticht mit Farben und Unterstreichungen heraus.',
      effectLabel: '+4% Workflow-Münzen & +2% globale XP',
      requiresKeys: ['t2a', 't2b'],
      effects: { workflowCoinsPct: 4, globalXpPct: 2 },
    },
    {
      key: 't3c',
      tier: 3,
      slotOffsetDeg: 16,
      radius: 355,
      name: 'Feynman-Klarheit',
      description: 'Was auf deiner Mindmap steht, erklärst du dem Teddybär in eigenen Worten.',
      effectLabel: '+4% Curveball-Münzen',
      requiresKeys: ['t2b', 'memory-t3a'],
      effects: { curveballCoinsPct: 4 },
    },
    {
      key: 't4a',
      tier: 4,
      slotOffsetDeg: -9,
      radius: 455,
      name: 'GRINDE-Perfektion',
      description: 'Deine Mindmaps sind echte visuelle Meisterwerke ohne Textwände.',
      effectLabel: '+4% Workflow-Münzen & +3% globale XP',
      requiresKeys: ['t3a', 't3b'],
      effects: { workflowCoinsPct: 4, globalXpPct: 3 },
    },
    {
      key: 't4b',
      tier: 4,
      slotOffsetDeg: 9,
      radius: 455,
      name: 'Meister des Netzes',
      description: 'Apex-Meisterschaft der Mindmaps: Alles hängt mit allem sichtbar zusammen.',
      effectLabel: '+3% globale Münzen, +4% Crit & Titel «Mindmap-Virtuose»',
      requiresKeys: ['t3b', 't3c'],
      effects: { globalCoinsPct: 3, critChancePct: 4, specialTitle: 'Mindmap-Virtuose' },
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
      effectLabel: '+3% Münzen bei Spaced Rep & Versen',
      requiresKeys: ['core'],
      effects: { memoryCoinsPct: 3, unlockCrestId: 'owl_quill' },
    },
    {
      key: 't2a',
      tier: 2,
      slotOffsetDeg: -13,
      radius: 245,
      name: 'Flashcard-Funke',
      description: 'Aktives Umdrehen und lautes Abrufen verankert Fachbegriffe dauerhaft.',
      effectLabel: '+4% Gedächtnis-Münzen',
      requiresKeys: ['t1', 'mindmap-t2b'],
      effects: { memoryCoinsPct: 4, unlockGearId: 'lantern_soul', unlockAbilityId: 'soul_lantern' },
    },
    {
      key: 't2b',
      tier: 2,
      slotOffsetDeg: 13,
      radius: 245,
      name: 'Wort-Schatz',
      description: 'Bibelverse und Kernzitate sitzen Wort für Wort bis in die Tiefe.',
      effectLabel: '+2% globale XP & +3% Kritische Treffer',
      requiresKeys: ['t1', 'arena-t2a'],
      effects: { globalXpPct: 2, critChancePct: 3, unlockFrameId: 'soul_halo' },
    },
    {
      key: 't3a',
      tier: 3,
      slotOffsetDeg: -16,
      radius: 355,
      name: 'Anti-Vergessens-Kurve',
      description: 'Du fängst Themen ab, genau bevor sie ins Überfällig kippen.',
      effectLabel: '+4% Gedächtnis-Münzen & +2% globale XP',
      requiresKeys: ['t2a', 'mindmap-t3c'],
      effects: { memoryCoinsPct: 4, globalXpPct: 2, unlockWeatherId: 'fireflies' },
    },
    {
      key: 't3b',
      tier: 3,
      slotOffsetDeg: 0,
      radius: 355,
      name: 'Auswendig-Tresor',
      description: 'Definitionen, Proben und Theorien sitzen abrufbereit im Schlaf.',
      effectLabel: '+2% globale Münzen & +5% Fokus-Sprint XP',
      requiresKeys: ['t2a', 't2b'],
      effects: { globalCoinsPct: 2, focusXpPct: 5 },
    },
    {
      key: 't3c',
      tier: 3,
      slotOffsetDeg: 16,
      radius: 355,
      name: 'Buch-Synthese',
      description: 'Erkenntnisse aus Büchern fliessen direkt in deine Unterrichts- & Prüfungspraxis.',
      effectLabel: '+4% Gedächtnis-Münzen',
      requiresKeys: ['t2b', 'arena-t3a'],
      effects: { memoryCoinsPct: 4 },
    },
    {
      key: 't4a',
      tier: 4,
      slotOffsetDeg: -9,
      radius: 455,
      name: 'Langzeit-Archiv',
      description: 'Selbst Wochen nach dem Seminar bleiben deine Kernstrukturen glasklar.',
      effectLabel: '+4% Gedächtnis-Münzen & +3% globale XP',
      requiresKeys: ['t3a', 't3b'],
      effects: { memoryCoinsPct: 4, globalXpPct: 3 },
    },
    {
      key: 't4b',
      tier: 4,
      slotOffsetDeg: 9,
      radius: 455,
      name: 'Hüter des Wissens',
      description: 'Apex-Meisterschaft der Erinnerung: Nichts geht mehr verloren.',
      effectLabel: '+3% globale Münzen & Titel «Gedächtnis-Hüter»',
      requiresKeys: ['t3b', 't3c'],
      effects: { globalCoinsPct: 3, specialTitle: 'Gedächtnis-Hüter' },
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
      effectLabel: '+3% Münzen bei Curveballs & +2% Crit',
      requiresKeys: ['core'],
      effects: {
        curveballCoinsPct: 3,
        critChancePct: 2,
        unlockGearId: 'sword_crimson',
        unlockCrestId: 'crimson_blades',
      },
    },
    {
      key: 't2a',
      tier: 2,
      slotOffsetDeg: -13,
      radius: 245,
      name: 'Fallen-Spürsinn',
      description: 'Typische Prüfungsfallen und Verwechslungen erkennst du nach Sekunden.',
      effectLabel: '+4% Curveball-Münzen',
      requiresKeys: ['t1', 'memory-t2b'],
      effects: { curveballCoinsPct: 4, unlockThemeId: 'hollow' },
    },
    {
      key: 't2b',
      tier: 2,
      slotOffsetDeg: 13,
      radius: 245,
      name: 'Zeitdruck-Atem',
      description: 'Der Countdown treibt dich nicht in Hektik, sondern schärft deinen Fokus.',
      effectLabel: '+15 Sek. Boss-Fight-Zeit',
      requiresKeys: ['t1', 'world-t2a'],
      effects: { bossExtraSeconds: 15, unlockGearId: 'boots_dash', unlockAbilityId: 'shadow_dash' },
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
      description: 'Jeder bestandene Bosskampf bringt dir spürbar mehr Beute — plus 1× Combo-Schild!',
      effectLabel: '+5% Boss-Münzen & 1× Boss-Combo-Schild',
      requiresKeys: ['t2a', 't2b'],
      effects: {
        bossCoinsPct: 5,
        bossComboShield: 1,
        unlockGearId: 'sword_runeblade',
        unlockAbilityId: 'rune_sword',
      },
    },
    {
      key: 't3c',
      tier: 3,
      slotOffsetDeg: 16,
      radius: 355,
      name: 'Extra-Reserve',
      description: 'Zusätzliche Zeitreserve für knifflige Endboss-Fragen.',
      effectLabel: '+20 Sek. Boss-Fight-Zeit',
      requiresKeys: ['t2b', 'world-t3a'],
      effects: { bossExtraSeconds: 20 },
    },
    {
      key: 't4a',
      tier: 4,
      slotOffsetDeg: -9,
      radius: 455,
      name: 'Doppel-Joker',
      description: 'Noch ein zweiter 50/50-Joker sowie +4% Curveball-Beute.',
      effectLabel: '+1 Joker & +4% Curveball-Münzen',
      requiresKeys: ['t3a', 't3b'],
      effects: { bossFiftyFiftyCharges: 1, curveballCoinsPct: 4 },
    },
    {
      key: 't4b',
      tier: 4,
      slotOffsetDeg: 9,
      radius: 455,
      name: 'Prüfungs-Champion',
      description: 'Apex-Meisterschaft der Arena: Du dominierst jeden Bosskampf.',
      effectLabel: '+5% Boss-Münzen, +4% Crit & Titel «Prüfungs-Bezwinger»',
      requiresKeys: ['t3b', 't3c'],
      effects: {
        bossCoinsPct: 5,
        critChancePct: 4,
        specialTitle: 'Prüfungs-Bezwinger',
        unlockFrameId: 'champion_crown',
      },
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
      description: 'Dein Cockpit belohnt echte Arbeit spürbar effizienter.',
      effectLabel: '+2% globale Münzen',
      requiresKeys: ['core'],
      effects: { globalCoinsPct: 2, unlockGearId: 'boots_strider', unlockCrestId: 'iron_shield' },
    },
    {
      key: 't2a',
      tier: 2,
      slotOffsetDeg: -13,
      radius: 245,
      name: 'Insel-Rabatt I',
      description: 'Fynns Baumeister arbeiten günstiger für deine 2D-Lerninsel und deinen Real-Life Shop.',
      effectLabel: '5% Insel- & 3% Real-Life-Shop Rabatt',
      requiresKeys: ['t1', 'arena-t2b'],
      effects: { worldDiscountPct: 5, realLifeDiscountPct: 3, unlockWeatherId: 'aurora' },
    },
    {
      key: 't2b',
      tier: 2,
      slotOffsetDeg: 13,
      radius: 245,
      name: 'Erfolgs-Sammler',
      description: 'Freigeschaltete Achievements werfen extra Schätze ab.',
      effectLabel: '+6% Münzen bei Achievements',
      requiresKeys: ['t1', 'reallife-t2a'],
      effects: { achievementCoinsPct: 6 },
    },
    {
      key: 't3a',
      tier: 3,
      slotOffsetDeg: -16,
      radius: 355,
      name: 'Fynns Rückenwind',
      description: 'Höhere XP-Ausbeute bringt dich verlässlicher zum nächsten Level-Up.',
      effectLabel: '+3% globale XP',
      requiresKeys: ['t2a', 'arena-t3c'],
      effects: { globalXpPct: 3 },
    },
    {
      key: 't3b',
      tier: 3,
      slotOffsetDeg: 0,
      radius: 355,
      name: 'Insel-Rabatt II',
      description: 'Nochmals spürbar günstigere Bauwerke und Ausrüstung auf deiner Lern-Insel.',
      effectLabel: '+5% Rabatt im Insel-Shop',
      requiresKeys: ['t2a', 't2b'],
      effects: { worldDiscountPct: 5 },
    },
    {
      key: 't3c',
      tier: 3,
      slotOffsetDeg: 16,
      radius: 355,
      name: 'Schatz-Kompass',
      description: 'Steigert Achievement- & globale Münzgewinne sowie dein Glück in der Überraschungswelt.',
      effectLabel: '+6% Achievement-, +2% globale Münzen & +5% Schatz-Glück',
      requiresKeys: ['t2b', 'reallife-t3a'],
      effects: {
        achievementCoinsPct: 6,
        globalCoinsPct: 2,
        surpriseLuckPct: 5,
        unlockWeatherId: 'starfall',
      },
    },
    {
      key: 't4a',
      tier: 4,
      slotOffsetDeg: -9,
      radius: 455,
      name: 'Goldene Ökonomie',
      description: 'Jeder abgeschlossene Lernschritt füllt deine Schatzkammer spürbar solider.',
      effectLabel: '+3% globale Münzen & +3% globale XP',
      requiresKeys: ['t3a', 't3b'],
      effects: { globalCoinsPct: 3, globalXpPct: 3 },
    },
    {
      key: 't4b',
      tier: 4,
      slotOffsetDeg: 9,
      radius: 455,
      name: 'Welten-Erbauer',
      description: 'Apex-Meisterschaft der Lern-Welt: Dein Königreich und dein Real-Life Shop erstrahlen.',
      effectLabel: '+5% Insel-, +3% Real-Life-Rabatt & Titel «Welten-Architekt»',
      requiresKeys: ['t3b', 't3c'],
      effects: { worldDiscountPct: 5, realLifeDiscountPct: 3, specialTitle: 'Welten-Architekt' },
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
      effectLabel: '+6% Fokus-Sprint XP & 3% Real-Life-Shop Rabatt',
      realLifeHabit: '25 Min. Deep Work ohne Handy in Reichweite',
      requiresKeys: ['core'],
      effects: { focusXpPct: 6, realLifeDiscountPct: 3, unlockThemeId: 'emerald' },
    },
    {
      key: 't2a',
      tier: 2,
      slotOffsetDeg: -13,
      radius: 245,
      name: 'Schlaf-Schild',
      description: 'Konsolidierung passiert im Schlaf — 7,5–8 Stunden Schlaf sind dein stärkster Booster.',
      effectLabel: '+3% Gedächtnis-Münzen',
      realLifeHabit: 'Feste Schlafenszeit vor wichtigen Lerntagen',
      requiresKeys: ['t1', 'world-t2b'],
      effects: { memoryCoinsPct: 3 },
    },
    {
      key: 't2b',
      tier: 2,
      slotOffsetDeg: 13,
      radius: 245,
      name: 'Morgen-Fokus-Ritual',
      description: 'Zuerst den wichtigsten Brocken des Tages erledigen, bevor Kleinigkeiten ablenken.',
      effectLabel: '+3% Pendenzen-Münzen & +5% Fokus-Sprint XP',
      realLifeHabit: 'Erste 45 Min. des Tages für Schritt #1 nutzen',
      requiresKeys: ['t1', 'foundation-t2a'],
      effects: {
        pendenzCoinsPct: 3,
        focusXpPct: 5,
        unlockGearId: 'cape_crimson',
        unlockAbilityId: 'focus_aura',
      },
    },
    {
      key: 't3a',
      tier: 3,
      slotOffsetDeg: -16,
      radius: 355,
      name: 'Bewegungs-Reset',
      description: 'Kurzer Spaziergang oder Bewegung zwischen intensiven Einheiten lädt das Gehirn neu.',
      effectLabel: '+2% globale Münzen & +6% Überraschungs-Glück',
      realLifeHabit: 'Nach jedem 60-Min.-Block 10 Min. an die frische Luft',
      requiresKeys: ['t2a', 'world-t3c'],
      effects: { globalCoinsPct: 2, surpriseLuckPct: 6, unlockWeatherId: 'golden_hour' },
    },
    {
      key: 't3b',
      tier: 3,
      slotOffsetDeg: 0,
      radius: 355,
      name: 'Seminar-Präsenz',
      description: 'Mit Pre-Study im Kopf hörst du im Seminar aktiv zu und stellst kluge Fragen.',
      effectLabel: '+3% Workflow-Münzen & +2% globale XP',
      realLifeHabit: 'In jedem Seminar mindestens 1 Frage oder Verknüpfung notieren',
      requiresKeys: ['t2a', 't2b'],
      effects: { workflowCoinsPct: 3, globalXpPct: 2 },
    },
    {
      key: 't3c',
      tier: 3,
      slotOffsetDeg: 16,
      radius: 355,
      name: 'Prüfungs-Ruhe',
      description: 'Ruhige Atmung vor der Prüfung hält dein Arbeitsgedächtnis offen.',
      effectLabel: '+15 Sek. Boss-Fight-Zeit',
      realLifeHabit: 'Vor jeder Probe & Prüfung 60 Sek. ruhig 4-4-6 atmen',
      requiresKeys: ['t2b'],
      effects: { bossExtraSeconds: 15 },
    },
    {
      key: 't4a',
      tier: 4,
      slotOffsetDeg: -9,
      radius: 455,
      name: 'Lehrperson-Identität',
      description: 'Du lernst nicht nur für Noten, sondern um Kindern & Jugendlichen stark zu begegnen.',
      effectLabel: '+3% globale XP & +3% globale Münzen',
      realLifeHabit: 'Bei jedem Thema fragen: Wie erkläre ich das einer Schulklasse?',
      requiresKeys: ['t3a', 't3b'],
      effects: { globalXpPct: 3, globalCoinsPct: 3 },
    },
    {
      key: 't4b',
      tier: 4,
      slotOffsetDeg: 9,
      radius: 455,
      name: 'Meister des Alltags',
      description: 'Apex-Meisterschaft im Reallife: Lernstärke, Ausgleich und innere Ruhe im Einklang.',
      effectLabel: '+4% Boss-Münzen, 4% Real-Life-Rabatt, +6% Glück & Titel',
      realLifeHabit: 'Bewusster Feierabend nach erfülltem Tagesziel',
      requiresKeys: ['t3b', 't3c'],
      effects: {
        bossCoinsPct: 4,
        realLifeDiscountPct: 4,
        surpriseLuckPct: 6,
        specialTitle: 'Meister des Gleichgewichts',
      },
    },
  ]),
];

export const RPG_BONUS_CAPS = {
  globalXpPct: 15,
  globalCoinsPct: 12,
  categoryCoinsPct: 15,
  worldDiscountPct: 15,
  realLifeDiscountPct: 10,
  surpriseLuckPct: 20,
  bossExtraSeconds: 75,
  bossFiftyFiftyCharges: 2,
  bossComboShield: 1,
  harmonyStudyXpPct: 8,
  critChancePct: 15,
  focusXpPct: 20,
} as const;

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
  achievementCoinsPct: number;
  bossExtraSeconds: number;
  bossFiftyFiftyCharges: number;
  bossComboShield: number;
  worldDiscountPct: number;
  realLifeDiscountPct: number;
  surpriseLuckPct: number;
  critChancePct: number;
  focusXpPct: number;
  maxStreakFreezes: number;
  harmonyBoostActive: boolean;
  harmonyStudyXpPct: number;
  activeTitle: string;
  unlockedAbilityIds: KnightAbilityId[];
  unlockedSkillGearIds: string[];
  unlockedThemeIds: ThemeMode[];
  unlockedFrameIds: ProfileFrameId[];
  unlockedCrestIds: HeaderCrestId[];
  unlockedWeatherIds: IslandWeatherId[];
}

export function hasSkillNodeUnlock(node: SkillNodeDef): {
  hasGearOrAbility: boolean;
  hasUiUpgrade: boolean;
  hasAny: boolean;
} {
  const e = node.effects;
  const hasGearOrAbility = Boolean(e.unlockAbilityId || e.unlockGearId);
  const hasUiUpgrade = Boolean(
    e.unlockThemeId || e.unlockFrameId || e.unlockCrestId || e.unlockWeatherId
  );
  return { hasGearOrAbility, hasUiUpgrade, hasAny: hasGearOrAbility || hasUiUpgrade };
}

export function computeActiveRpgBonuses(profile: UserProfile): ActiveRpgBonuses {
  const heroClass = HERO_CLASSES.find((c) => c.id === profile.heroClass) ?? null;
  const shopAffinity = getHeroClassShopAffinity(profile.heroClass);
  const unlockedIds = new Set(profile.unlockedSkillIds ?? []);

  let globalXpPct = heroClass?.bonuses.globalXpPct ?? 0;
  let globalCoinsPct = 0;
  let workflowCoinsPct = heroClass?.bonuses.workflowCoinsPct ?? 0;
  let pendenzCoinsPct = heroClass?.bonuses.pendenzCoinsPct ?? 0;
  let bossCoinsPct = heroClass?.bonuses.bossCoinsPct ?? 0;
  let curveballCoinsPct = heroClass?.bonuses.curveballCoinsPct ?? 0;
  let memoryCoinsPct = heroClass?.bonuses.memoryCoinsPct ?? 0;
  let achievementCoinsPct = 0;
  let bossExtraSeconds = heroClass?.bonuses.bossExtraSeconds ?? 0;
  let bossFiftyFiftyCharges = 0;
  let bossComboShield = 0;
  let worldDiscountPct = 0;
  let realLifeDiscountPct = 0;
  let surpriseLuckPct = shopAffinity.luckBonusPct;
  let critChancePct = heroClass?.bonuses.critChancePct ?? 0;
  let focusXpPct = heroClass?.bonuses.focusXpPct ?? 0;
  let streakFreezeBonus = 0;
  let activeTitle = heroClass ? heroClass.name : 'Abenteurer';
  const unlockedAbilitySet = new Set<KnightAbilityId>();
  const unlockedSkillGearSet = new Set<string>();
  const unlockedThemeSet = new Set<ThemeMode>(STARTER_THEMES);
  const unlockedFrameSet = new Set<ProfileFrameId>(['classic']);
  const unlockedCrestSet = new Set<HeaderCrestId>(['standard']);
  const unlockedWeatherSet = new Set<IslandWeatherId>(['auto']);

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
    achievementCoinsPct += e.achievementCoinsPct ?? 0;
    bossExtraSeconds += e.bossExtraSeconds ?? 0;
    bossFiftyFiftyCharges += e.bossFiftyFiftyCharges ?? 0;
    bossComboShield += e.bossComboShield ?? 0;
    worldDiscountPct += e.worldDiscountPct ?? 0;
    realLifeDiscountPct += e.realLifeDiscountPct ?? 0;
    surpriseLuckPct += e.surpriseLuckPct ?? 0;
    critChancePct += e.critChancePct ?? 0;
    focusXpPct += e.focusXpPct ?? 0;
    streakFreezeBonus += e.streakFreezeBonus ?? 0;
    if (e.specialTitle) activeTitle = e.specialTitle;
    if (e.unlockAbilityId) unlockedAbilitySet.add(e.unlockAbilityId);
    if (e.unlockGearId) unlockedSkillGearSet.add(e.unlockGearId);
    if (e.unlockThemeId) unlockedThemeSet.add(e.unlockThemeId);
    if (e.unlockFrameId) unlockedFrameSet.add(e.unlockFrameId);
    if (e.unlockCrestId) unlockedCrestSet.add(e.unlockCrestId);
    if (e.unlockWeatherId) unlockedWeatherSet.add(e.unlockWeatherId);
  }

  globalXpPct = Math.min(RPG_BONUS_CAPS.globalXpPct, globalXpPct);
  globalCoinsPct = Math.min(RPG_BONUS_CAPS.globalCoinsPct, globalCoinsPct);
  workflowCoinsPct = Math.min(RPG_BONUS_CAPS.categoryCoinsPct, workflowCoinsPct);
  pendenzCoinsPct = Math.min(RPG_BONUS_CAPS.categoryCoinsPct, pendenzCoinsPct);
  bossCoinsPct = Math.min(RPG_BONUS_CAPS.categoryCoinsPct, bossCoinsPct);
  curveballCoinsPct = Math.min(RPG_BONUS_CAPS.categoryCoinsPct, curveballCoinsPct);
  memoryCoinsPct = Math.min(RPG_BONUS_CAPS.categoryCoinsPct, memoryCoinsPct);
  achievementCoinsPct = Math.min(RPG_BONUS_CAPS.categoryCoinsPct, achievementCoinsPct);
  bossExtraSeconds = Math.min(RPG_BONUS_CAPS.bossExtraSeconds, bossExtraSeconds);
  bossFiftyFiftyCharges = Math.min(RPG_BONUS_CAPS.bossFiftyFiftyCharges, bossFiftyFiftyCharges);
  bossComboShield = Math.min(RPG_BONUS_CAPS.bossComboShield, bossComboShield);
  worldDiscountPct = Math.min(RPG_BONUS_CAPS.worldDiscountPct, worldDiscountPct);
  realLifeDiscountPct = Math.min(RPG_BONUS_CAPS.realLifeDiscountPct, realLifeDiscountPct);
  surpriseLuckPct = Math.min(RPG_BONUS_CAPS.surpriseLuckPct, surpriseLuckPct);
  critChancePct = Math.min(RPG_BONUS_CAPS.critChancePct, critChancePct);
  focusXpPct = Math.min(RPG_BONUS_CAPS.focusXpPct, focusXpPct);
  const maxStreakFreezes = Math.min(3, 2 + streakFreezeBonus);

  const todayStr = new Date().toISOString().slice(0, 10);
  const harmonyBoostActive = profile.lastPersonalActivityDate === todayStr;
  const harmonyStudyXpPct = harmonyBoostActive ? RPG_BONUS_CAPS.harmonyStudyXpPct : 0;

  const computedLevel = getLevelInfo(profile.xp ?? 0).level;
  const levelSp = Math.max(0, computedLevel - 1);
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
    achievementCoinsPct,
    bossExtraSeconds,
    bossFiftyFiftyCharges,
    bossComboShield,
    worldDiscountPct,
    realLifeDiscountPct,
    surpriseLuckPct,
    critChancePct,
    focusXpPct,
    maxStreakFreezes,
    harmonyBoostActive,
    harmonyStudyXpPct,
    activeTitle,
    unlockedAbilityIds: Array.from(unlockedAbilitySet),
    unlockedSkillGearIds: Array.from(unlockedSkillGearSet),
    unlockedThemeIds: Array.from(unlockedThemeSet),
    unlockedFrameIds: Array.from(unlockedFrameSet),
    unlockedCrestIds: Array.from(unlockedCrestSet),
    unlockedWeatherIds: Array.from(unlockedWeatherSet),
  };
}

export function getDiscountedWorldCost(baseCost: number, discountPct: number): number {
  if (!discountPct || discountPct <= 0) return baseCost;
  return Math.max(
    5,
    Math.round(baseCost * (1 - Math.min(RPG_BONUS_CAPS.worldDiscountPct, discountPct) / 100))
  );
}

export type AchievementCategory =
  | 'Studium & Struktur'
  | 'GRINDE & Mindmaps'
  | 'Gedächtnis & Arena'
  | 'Bibel & Bücher'
  | 'Prüfungen & Welt';

export type AchievementRarity = 'bronze' | 'silver' | 'gold' | 'legendary';

export interface AchievementDef {
  id: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  rewardXp: number;
  rewardSp: number;
  rewardWisdomSparks?: number;
  measure: (state: LearningState, allTopics: TopicRegion[]) => number;
}

export interface EvaluatedAchievement {
  def: AchievementDef;
  current: number;
  target: number;
  progressPct: number;
  completed: boolean;
  claimed: boolean;
  claimable: boolean;
}

export const LEGACY_MILESTONE_TO_ACHIEVEMENT_ID: Record<string, string> = {
  'ms-class-chosen': 'ach-class-chosen',
  'ms-prestudy-3': 'ach-prestudy-3',
  'ms-prestudy-10': 'ach-prestudy-10',
  'ms-mindmap-5': 'ach-mindmap-5',
  'ms-pendenzen-5': 'ach-pendenzen-5',
  'ms-grinde-1': 'ach-grinde-1',
  'ms-grinde-5': 'ach-grinde-5',
  'ms-grinde-10': 'ach-leg-grinde-10',
  'ms-workflow-full-3': 'ach-workflow-full-3',
  'ms-sr-3': 'ach-sr-3',
  'ms-sr-streak-5': 'ach-streak-7',
  'ms-bible-3': 'ach-bible-3',
  'ms-book-5': 'ach-books-5',
  'ms-books-5': 'ach-books-5',
  'ms-curveball-5': 'ach-curveball-5',
  'ms-curveball-20': 'ach-curveball-25',
  'ms-memorized-4': 'ach-memorized-5',
  'ms-spicker-ready': 'ach-spicker-ready',
  'ms-boss-1': 'ach-boss-1',
  'ms-boss-win-3': 'ach-boss-win-3',
  'ms-boss-ace': 'ach-boss-ace',
  'ms-boss-total-6': 'ach-boss-total-6',
  'ms-skills-5': 'ach-skills-5',
  'ms-skills-15': 'ach-skills-12',
  'ms-world-3': 'ach-world-3',
  'ms-holistic': 'ach-holistic-start',
};

export const ACHIEVEMENTS: AchievementDef[] = [
  // 1. Studium & Struktur (5)
  {
    id: 'ach-class-chosen',
    category: 'Studium & Struktur',
    rarity: 'bronze',
    title: 'Berufung gefunden',
    description: 'Wähle deine RPG-Lernklasse im Skilltree.',
    target: 1,
    rewardCoins: 6,
    rewardXp: 12,
    rewardSp: 0,
    measure: (s) => (s.profile.heroClass ? 1 : 0),
  },
  {
    id: 'ach-prestudy-3',
    category: 'Studium & Struktur',
    rarity: 'bronze',
    title: 'Pre-Study Starter',
    description: 'Schliesse bei 3 Themen das Pre-Study ab.',
    target: 3,
    rewardCoins: 7,
    rewardXp: 14,
    rewardSp: 0,
    measure: (s, topics) =>
      topics.filter((t) => s.topicProgress[t.id]?.workflowSteps?.pre_study).length,
  },
  {
    id: 'ach-prestudy-10',
    category: 'Studium & Struktur',
    rarity: 'gold',
    title: 'Weitblick-Sammler',
    description: 'Schliesse bei 10 Themen das Pre-Study ab.',
    target: 10,
    rewardCoins: 28,
    rewardXp: 55,
    rewardSp: 0,
    measure: (s, topics) =>
      topics.filter((t) => s.topicProgress[t.id]?.workflowSteps?.pre_study).length,
  },
  {
    id: 'ach-mindmap-5',
    category: 'Studium & Struktur',
    rarity: 'silver',
    title: 'Kartograf',
    description: 'Erstelle für 5 Themen eine eigene Mindmap.',
    target: 5,
    rewardCoins: 15,
    rewardXp: 30,
    rewardSp: 0,
    measure: (s, topics) =>
      topics.filter((t) => s.topicProgress[t.id]?.workflowSteps?.mindmap).length,
  },
  {
    id: 'ach-pendenzen-5',
    category: 'Studium & Struktur',
    rarity: 'silver',
    title: 'Deadline-Räumer',
    description: 'Hake 5 Prüfungen oder Pendenzen sauber ab.',
    target: 5,
    rewardCoins: 16,
    rewardXp: 32,
    rewardSp: 0,
    measure: (s) => (s.pendenzen ?? []).filter((p) => p.status === 'done').length,
  },

  // 2. GRINDE & Mindmaps (4)
  {
    id: 'ach-grinde-1',
    category: 'GRINDE & Mindmaps',
    rarity: 'bronze',
    title: 'Erste perfekte Mindmap',
    description: 'Erfülle bei 1 Thema alle 6 GRINDE-Skinning-Punkte.',
    target: 1,
    rewardCoins: 8,
    rewardXp: 16,
    rewardSp: 0,
    measure: (s, topics) =>
      topics.filter((t) => getSkinningProgress(s.topicProgress[t.id]).isPerfect).length,
  },
  {
    id: 'ach-grinde-5',
    category: 'GRINDE & Mindmaps',
    rarity: 'gold',
    title: 'Skinning-Künstler',
    description: 'Bringe 5 Mindmaps auf 6/6 GRINDE-Perfektion.',
    target: 5,
    rewardCoins: 30,
    rewardXp: 60,
    rewardSp: 0,
    measure: (s, topics) =>
      topics.filter((t) => getSkinningProgress(s.topicProgress[t.id]).isPerfect).length,
  },
  {
    id: 'ach-workflow-full-3',
    category: 'GRINDE & Mindmaps',
    rarity: 'silver',
    title: 'Workflow-Finisher',
    description: 'Schliesse bei 3 Themen alle aktiven Workflow-Schritte ab.',
    target: 3,
    rewardCoins: 18,
    rewardXp: 35,
    rewardSp: 0,
    measure: (s, topics) =>
      topics.filter((t) => {
        const wf = getWorkflowProgressCounts(s.topicProgress[t.id]);
        return wf.total >= 3 && wf.isAllDone;
      }).length,
  },
  {
    id: 'ach-leg-grinde-10',
    category: 'GRINDE & Mindmaps',
    rarity: 'legendary',
    title: 'GRINDE-Grossmeister',
    description: 'Bringe 10 Mindmaps auf 6/6 GRINDE-Perfektion.',
    target: 10,
    rewardCoins: 55,
    rewardXp: 105,
    rewardSp: 1,
    measure: (s, topics) =>
      topics.filter((t) => getSkinningProgress(s.topicProgress[t.id]).isPerfect).length,
  },

  // 3. Gedächtnis & Arena (7)
  {
    id: 'ach-sr-3',
    category: 'Gedächtnis & Arena',
    rarity: 'bronze',
    title: 'Erste Wiederholungswelle',
    description: 'Wiederhole 3 Themen mindestens einmal aktiv per Spaced Repetition.',
    target: 3,
    rewardCoins: 8,
    rewardXp: 15,
    rewardSp: 0,
    measure: (s, topics) =>
      topics.filter((t) => (s.topicProgress[t.id]?.repetitions ?? 0) >= 1).length,
  },
  {
    id: 'ach-streak-7',
    category: 'Gedächtnis & Arena',
    rarity: 'silver',
    title: '7-Tage-Flamme',
    description: 'Halte einen Lernstreak von 7 aufeinanderfolgenden Tagen.',
    target: 7,
    rewardCoins: 18,
    rewardXp: 35,
    rewardSp: 0,
    measure: (s) => s.profile.streakDays ?? 0,
  },
  {
    id: 'ach-curveball-5',
    category: 'Gedächtnis & Arena',
    rarity: 'bronze',
    title: 'Transfer-Jäger',
    description: 'Löse 5 Curveball- oder Gemini-Abfragefragen richtig.',
    target: 5,
    rewardCoins: 8,
    rewardXp: 15,
    rewardSp: 0,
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
    id: 'ach-curveball-25',
    category: 'Gedächtnis & Arena',
    rarity: 'gold',
    title: 'Fallen-Entschärfer',
    description: 'Löse 25 Curveball- oder Gemini-Abfragefragen richtig.',
    target: 25,
    rewardCoins: 30,
    rewardXp: 58,
    rewardSp: 0,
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
    id: 'ach-memorized-5',
    category: 'Gedächtnis & Arena',
    rarity: 'silver',
    title: 'Auswendig-Kern',
    description: 'Bestätige bei 5 Themen, dass der Kernstoff auswendig sitzt.',
    target: 5,
    rewardCoins: 16,
    rewardXp: 32,
    rewardSp: 0,
    measure: (s, topics) =>
      topics.filter((t) => s.topicProgress[t.id]?.memorized).length,
  },
  {
    id: 'ach-boss-1',
    category: 'Gedächtnis & Arena',
    rarity: 'bronze',
    title: 'Erstes Gefecht',
    description: 'Absolviere deinen ersten Boss-Fight (egal wie er ausgeht).',
    target: 1,
    rewardCoins: 6,
    rewardXp: 12,
    rewardSp: 0,
    measure: (s) => (s.profile.bossHistory ?? []).length,
  },
  {
    id: 'ach-boss-win-3',
    category: 'Gedächtnis & Arena',
    rarity: 'gold',
    title: 'Boss-Bezwinger',
    description: 'Bestehe 3 Boss-Fights mit mindestens 60%.',
    target: 3,
    rewardCoins: 30,
    rewardXp: 55,
    rewardSp: 0,
    measure: (s) => (s.profile.bossHistory ?? []).filter((b) => b.passed).length,
  },

  // 4. Bibel & Bücher (5)
  {
    id: 'ach-bible-3',
    category: 'Bibel & Bücher',
    rarity: 'bronze',
    title: 'Wort im Herzen',
    description: 'Übe 3 Bibelverse aktiv (mindestens 1 Wiederholung oder 50%+ Mastery).',
    target: 3,
    rewardCoins: 6,
    rewardXp: 12,
    rewardSp: 0,
    rewardWisdomSparks: 2,
    measure: (s) =>
      (s.bibleVerses ?? []).filter((v) => v.repetitions > 0 || v.mastery >= 50).length,
  },
  {
    id: 'ach-bible-master-3',
    category: 'Bibel & Bücher',
    rarity: 'silver',
    title: 'Wurzel der Weisheit',
    description: 'Bringe 3 Bibelverse auf mindestens 75% Mastery.',
    target: 3,
    rewardCoins: 14,
    rewardXp: 28,
    rewardSp: 0,
    rewardWisdomSparks: 3,
    measure: (s) => (s.bibleVerses ?? []).filter((v) => v.mastery >= 75).length,
  },
  {
    id: 'ach-books-5',
    category: 'Bibel & Bücher',
    rarity: 'bronze',
    title: 'Buch-Entdecker',
    description: 'Meistere 5 Kern-Facts aus deinen Büchern & Obsidian-Notizen.',
    target: 5,
    rewardCoins: 6,
    rewardXp: 14,
    rewardSp: 0,
    rewardWisdomSparks: 2,
    measure: (s) =>
      (s.books ?? []).reduce(
        (sum, b) => sum + b.facts.filter((f) => f.mastered).length,
        0
      ),
  },
  {
    id: 'ach-books-15',
    category: 'Bibel & Bücher',
    rarity: 'silver',
    title: 'Bibliotheks-Gelehrter',
    description: 'Meistere 15 Kern-Facts aus deinen Büchern & Notizen.',
    target: 15,
    rewardCoins: 16,
    rewardXp: 30,
    rewardSp: 0,
    rewardWisdomSparks: 4,
    measure: (s) =>
      (s.books ?? []).reduce(
        (sum, b) => sum + b.facts.filter((f) => f.mastered).length,
        0
      ),
  },
  {
    id: 'ach-holistic-start',
    category: 'Bibel & Bücher',
    rarity: 'bronze',
    title: 'Tages-Harmonie',
    description: 'Sei sowohl im Studium (min. 1 Thema) als auch bei Bibelversen oder Büchern aktiv.',
    target: 2,
    rewardCoins: 8,
    rewardXp: 16,
    rewardSp: 0,
    rewardWisdomSparks: 2,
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

  // 5. Prüfungen & Welt
  {
    id: 'ach-spicker-ready',
    category: 'Prüfungen & Welt',
    rarity: 'silver',
    title: 'Spicker geschmiedet',
    description: 'Stelle in Psychologie oder Bildungssoziologie einen erlaubten Spicker fertig.',
    target: 1,
    rewardCoins: 14,
    rewardXp: 28,
    rewardSp: 0,
    measure: (s) =>
      Object.values(s.profile.subjectExamConfigs ?? {}).filter(
        (cfg) =>
          cfg.spickerAllowed && (cfg.spickerStatus === 'ready' || cfg.spickerStatus === 'tested')
      ).length,
  },
  {
    id: 'ach-boss-ace',
    category: 'Prüfungen & Welt',
    rarity: 'gold',
    title: 'Arena-Glanzleistung',
    description: 'Schliesse einen Boss-Fight mit mindestens 85% ab.',
    target: 1,
    rewardCoins: 30,
    rewardXp: 58,
    rewardSp: 0,
    measure: (s) =>
      (s.profile.bossHistory ?? []).filter((b) => b.ratio >= 0.85).length,
  },
  {
    id: 'ach-world-3',
    category: 'Prüfungen & Welt',
    rarity: 'silver',
    title: 'Insel-Pionier',
    description: 'Errichte 3 Bauwerke auf deiner Lern-Insel.',
    target: 3,
    rewardCoins: 16,
    rewardXp: 30,
    rewardSp: 0,
    measure: (s) => {
      const buildingIds = new Set(WORLD_ITEMS.map((w) => w.id));
      return (s.profile.unlockedWorldItems ?? []).filter((id) => buildingIds.has(id)).length;
    },
  },
  {
    id: 'ach-skills-12',
    category: 'Prüfungen & Welt',
    rarity: 'gold',
    title: 'Netz-Meister',
    description: 'Schalte 12 Knoten im Skilltree-Netz frei.',
    target: 12,
    rewardCoins: 32,
    rewardXp: 60,
    rewardSp: 0,
    measure: (s) => (s.profile.unlockedSkillIds ?? []).length,
  },
  {
    id: 'ach-exam-pass-1',
    category: 'Prüfungen & Welt',
    rarity: 'gold',
    title: 'Erste Prüfung gemeistert!',
    description: 'Bestehe deine erste echte Prüfung auf einer Fach-Meilenstein-Karte.',
    target: 1,
    rewardCoins: 35,
    rewardXp: 65,
    rewardSp: 0,
    measure: (s) =>
      Object.values(s.profile.subjectExamConfigs ?? {}).filter(
        (cfg) => cfg.examOutcome === 'passed'
      ).length,
  },
  {
    id: 'ach-leg-exams-3',
    category: 'Prüfungen & Welt',
    rarity: 'legendary',
    title: 'Prüfungs-Triumph',
    description: 'Bestehe 3 echte Prüfungen auf den Fach-Meilenstein-Karten.',
    target: 3,
    rewardCoins: 65,
    rewardXp: 120,
    rewardSp: 1,
    measure: (s) =>
      Object.values(s.profile.subjectExamConfigs ?? {}).filter(
        (cfg) => cfg.examOutcome === 'passed'
      ).length,
  },
  {
    id: 'ach-leg-island-all',
    category: 'Prüfungen & Welt',
    rarity: 'legendary',
    title: 'Insel-Vollendung',
    description: 'Errichte alle 8 Bauwerke auf deiner Lern-Insel.',
    target: WORLD_ITEMS.length,
    rewardCoins: 60,
    rewardXp: 110,
    rewardSp: 1,
    measure: (s) => {
      const buildingIds = new Set(WORLD_ITEMS.map((w) => w.id));
      return (s.profile.unlockedWorldItems ?? []).filter((id) => buildingIds.has(id)).length;
    },
  },
  {
    id: 'ach-leg-holistic-master',
    category: 'Prüfungen & Welt',
    rarity: 'legendary',
    title: 'Ganzheitliche Meisterschaft',
    description: 'Bestehe mind. 1 echte Prüfung, meistere 5 Bibelverse (≥75% Mastery) & 10 Buch-Facts.',
    target: 3,
    rewardCoins: 60,
    rewardXp: 115,
    rewardSp: 1,
    rewardWisdomSparks: 5,
    measure: (s) => {
      const hasExam = Object.values(s.profile.subjectExamConfigs ?? {}).some(
        (cfg) => cfg.examOutcome === 'passed'
      );
      const hasBible =
        (s.bibleVerses ?? []).filter((v) => v.repetitions >= 3 || v.mastery >= 75).length >= 5;
      const hasBooks =
        (s.books ?? []).reduce((sum, b) => sum + b.facts.filter((f) => f.mastered).length, 0) >= 10;
      return (hasExam ? 1 : 0) + (hasBible ? 1 : 0) + (hasBooks ? 1 : 0);
    },
  },
  {
    id: 'ach-rl-redeem-3',
    category: 'Prüfungen & Welt',
    rarity: 'bronze',
    title: 'Verdiente Auszeit',
    description: 'Löse 3 Real-Life-Belohnungen aus deinem Gutschein-Rucksack ein.',
    target: 3,
    rewardCoins: 8,
    rewardXp: 15,
    rewardSp: 0,
    measure: (s) => (s.profile.redeemedVoucherHistory ?? []).length,
  },
  {
    id: 'ach-surprise-5',
    category: 'Prüfungen & Welt',
    rarity: 'silver',
    title: 'Entdecker der Überraschungswelt',
    description: 'Erlebe 5 Überraschungs-Events (Truhen, Wundertüten, Direkt-Belohnungen oder Geheim-Spots).',
    target: 5,
    rewardCoins: 16,
    rewardXp: 32,
    rewardSp: 0,
    measure: (s) => s.profile.surpriseEventsCompleted ?? 0,
  },
  {
    id: 'ach-bounty-3',
    category: 'Prüfungen & Welt',
    rarity: 'gold',
    title: 'Direkt-Belohnungs-Jäger',
    description: 'Schliesse 3 Tages-Direkt-Belohnungs-Quests erfolgreich ab.',
    target: 3,
    rewardCoins: 28,
    rewardXp: 55,
    rewardSp: 0,
    measure: (s) => (s.profile.claimedBountyDates ?? []).length,
  },
  {
    id: 'ach-focus-5',
    category: 'Studium & Struktur',
    rarity: 'silver',
    title: 'Deep-Work-Sprinter',
    description: 'Schliesse 5 Fokus-Sprints (Pomodoro-Quests) komplett ab.',
    target: 5,
    rewardCoins: 16,
    rewardXp: 32,
    rewardSp: 0,
    measure: (s) => s.profile.focusSprintsCompleted ?? 0,
  },
  {
    id: 'ach-weekly-raid-2',
    category: 'Prüfungen & Welt',
    rarity: 'gold',
    title: 'Wochen-Raid-Sieger',
    description: 'Schliesse 2 Wochen-Raids erfolgreich ab.',
    target: 2,
    rewardCoins: 30,
    rewardXp: 60,
    rewardSp: 0,
    measure: (s) => (s.profile.claimedWeeklyChallengeKeys ?? []).length,
  },
];

export function evaluateAchievements(
  state: LearningState,
  allTopics: TopicRegion[]
): EvaluatedAchievement[] {
  const claimedSet = new Set(
    state.profile.claimedAchievementIds ?? state.profile.claimedMilestoneIds ?? []
  );
  return ACHIEVEMENTS.map((def) => {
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
