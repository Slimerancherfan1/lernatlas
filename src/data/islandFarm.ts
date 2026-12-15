import {
  ActivityEntry,
  IslandActiveBuff,
  IslandCropId,
  IslandFarmPlot,
  IslandFarmState,
  IslandResourceBag,
  IslandResourceId,
  SettlementBuildingId,
} from '../types/learning';

export interface IslandResourceDef {
  id: IslandResourceId;
  name: string;
  shortLabel: string;
  emoji: string;
  color: string;
  sourceHint: string;
}

export const ISLAND_RESOURCES: IslandResourceDef[] = [
  {
    id: 'grain',
    name: 'Goldkorn',
    shortLabel: 'Korn',
    emoji: '🌾',
    color: '#fbbf24',
    sourceHint: 'Fokus-Sprints & Goldweizen-Ernte',
  },
  {
    id: 'wood',
    name: 'Eisenholz',
    shortLabel: 'Holz',
    emoji: '🪵',
    color: '#d97706',
    sourceHint: 'Workflow-Schritte, Pendenzen & Setzlinge',
  },
  {
    id: 'stone',
    name: 'Runenstein',
    shortLabel: 'Stein',
    emoji: '🪨',
    color: '#94a3b8',
    sourceHint: 'Pendenzen, Mindmaps & Runenmoos',
  },
  {
    id: 'runes',
    name: 'Runenerz & Kräuter',
    shortLabel: 'Runenerz',
    emoji: '🌿',
    color: '#34d399',
    sourceHint: 'Arena, Bosskämpfe & Sternenkräuter',
  },
  {
    id: 'sparks',
    name: 'Insel-Funken',
    shortLabel: 'Funken',
    emoji: '🔥',
    color: '#f43f5e',
    sourceHint: 'Fokus-Sprints, Bibelverse & Bücher',
  },
];

export interface IslandCropDef {
  id: IslandCropId;
  name: string;
  shortLabel: string;
  emoji: string;
  tagline: string;
  growthNeeded: number;
  seedCost: Partial<IslandResourceBag>;
  yields: Partial<IslandResourceBag>;
  requiredHomesteadLevel?: number;
  accentColor: string;
}

export const ISLAND_CROPS: IslandCropDef[] = [
  {
    id: 'gold_wheat',
    name: 'Goldweizen',
    shortLabel: 'Weizen',
    emoji: '🌾',
    tagline: 'Schnelle Grund-Ernte — immer kostenlos anpflanzbar',
    growthNeeded: 3,
    seedCost: {},
    yields: { grain: 4, sparks: 1 },
    accentColor: '#fbbf24',
  },
  {
    id: 'iron_sapling',
    name: 'Eisenholz-Setzling',
    shortLabel: 'Setzling',
    emoji: '🌲',
    tagline: 'Stabiles Bauholz & Naturstein für deine Siedlung',
    growthNeeded: 4,
    seedCost: { grain: 2 },
    yields: { wood: 4, stone: 2 },
    accentColor: '#d97706',
  },
  {
    id: 'star_herb',
    name: 'Sternenkräuter',
    shortLabel: 'Kräuter',
    emoji: '🌿',
    tagline: 'Aromatische Kräuter für Tränke, Buffs & Taverne',
    growthNeeded: 4,
    seedCost: { grain: 2 },
    yields: { runes: 3, sparks: 2 },
    accentColor: '#34d399',
  },
  {
    id: 'rune_moss',
    name: 'Runenmoos',
    shortLabel: 'Runenmoos',
    emoji: '💎',
    tagline: 'Leuchtendes Moos mit hoher Runenerz- und Stein-Ausbeute',
    growthNeeded: 5,
    seedCost: { wood: 2, grain: 1 },
    yields: { runes: 4, stone: 3 },
    requiredHomesteadLevel: 1,
    accentColor: '#38bdf8',
  },
  {
    id: 'ember_berry',
    name: 'Glut-Beere',
    shortLabel: 'Glut-Beere',
    emoji: '🍒',
    tagline: 'Seltene Ritter-Frucht für Schmiede, Fackeln & Handelsposten',
    growthNeeded: 6,
    seedCost: { runes: 2, grain: 2 },
    yields: { sparks: 4, grain: 3, runes: 2 },
    requiredHomesteadLevel: 1,
    accentColor: '#f43f5e',
  },
];

export interface SettlementBuildingLevelDef {
  level: 1 | 2 | 3;
  title: string;
  coinCost: number;
  resourceCost: Partial<IslandResourceBag>;
  effectSummary: string;
}

export interface SettlementBuildingDef {
  id: SettlementBuildingId;
  name: string;
  shortLabel: string;
  emoji: string;
  tagline: string;
  accentColor: string;
  legacyItemIds?: string[];
  levels: [SettlementBuildingLevelDef, SettlementBuildingLevelDef, SettlementBuildingLevelDef];
}

export const SETTLEMENT_BUILDINGS: SettlementBuildingDef[] = [
  {
    id: 'homestead',
    name: 'Ritter-Hof',
    shortLabel: 'Hof',
    emoji: '🏡',
    tagline: 'Herz deiner Siedlung — mehr Acker-Parzellen & höhere Ernte',
    accentColor: '#f59e0b',
    legacyItemIds: ['campfire', 'fox_den'],
    levels: [
      {
        level: 1,
        title: 'Solider Fachwerk-Hof',
        coinCost: 35,
        resourceCost: { wood: 4, grain: 3 },
        effectSummary: '6 Acker-Parzellen aktiv + +1 Korn pro Fokus-Sprint & Runenmoos freigeschaltet',
      },
      {
        level: 2,
        title: 'Ausgebauter Gutshof',
        coinCost: 85,
        resourceCost: { wood: 8, stone: 5, grain: 6 },
        effectSummary: 'Schaltet Parzelle 7 & 8 auf der Insel frei',
      },
      {
        level: 3,
        title: 'Königlicher Ritter-Hof',
        coinCost: 150,
        resourceCost: { wood: 14, stone: 10, runes: 6 },
        effectSummary: 'Schaltet Parzelle 9 frei + +1 Bonus-Ertrag auf jede Ernte',
      },
    ],
  },
  {
    id: 'smithy',
    name: 'Runen-Schmiede',
    shortLabel: 'Schmiede',
    emoji: '⚒️',
    tagline: 'Schmiedet Expeditions-Fackeln & Minigame-Ausrüstung',
    accentColor: '#f43f5e',
    levels: [
      {
        level: 1,
        title: 'Feldschmiede',
        coinCost: 45,
        resourceCost: { wood: 4, stone: 4 },
        effectSummary: 'Schaltet Klingenöl & Schild-Politur für die Abenteuer-Gilde frei',
      },
      {
        level: 2,
        title: 'Runen-Amboss',
        coinCost: 95,
        resourceCost: { stone: 8, runes: 5, sparks: 4 },
        effectSummary: 'Schaltet Expeditions-Fackeln schmieden frei',
      },
      {
        level: 3,
        title: 'Meister-Schmiede',
        coinCost: 165,
        resourceCost: { stone: 14, runes: 10, sparks: 8 },
        effectSummary: '+1 Bonus-Ladung bei jeder Schmiede-Herstellung',
      },
    ],
  },
  {
    id: 'library',
    name: 'Archiv-Bibliothek',
    shortLabel: 'Bibliothek',
    emoji: '📚',
    tagline: 'Verstärkt Fokus-Wachstum & Runen-Forschung',
    accentColor: '#8b5cf6',
    legacyItemIds: ['mindmap_tent', 'script_library'],
    levels: [
      {
        level: 1,
        title: 'Lesestube',
        coinCost: 45,
        resourceCost: { wood: 5, stone: 3 },
        effectSummary: '+1 extra Feld-Wachstum bei jedem abgeschlossenen Fokus-Sprint',
      },
      {
        level: 2,
        title: 'Skriptorium',
        coinCost: 95,
        resourceCost: { wood: 8, runes: 6, sparks: 4 },
        effectSummary: 'Schaltet Rezept «Bibliothek-Tinte» (+1 Wachstum pro Lernaktion) frei',
      },
      {
        level: 3,
        title: 'Grosses Wissens-Archiv',
        coinCost: 160,
        resourceCost: { wood: 12, stone: 10, runes: 10 },
        effectSummary: '+1 Runenerz bei Workflow- & Mindmap-Aktionen',
      },
    ],
  },
  {
    id: 'sanctuary',
    name: 'Heiligtum der Stille',
    shortLabel: 'Heiligtum',
    emoji: '🕯️',
    tagline: 'Bibelverse & Bücher nähren Insel-Funken & Ruhe-Segen',
    accentColor: '#38bdf8',
    legacyItemIds: ['garden_sanctuary', 'ollie_treehouse'],
    levels: [
      {
        level: 1,
        title: 'Laternengarten',
        coinCost: 40,
        resourceCost: { stone: 4, sparks: 3 },
        effectSummary: '+1 Insel-Funke bei Bibelvers- & Buch-Aktionen',
      },
      {
        level: 2,
        title: 'Runen-Kapelle',
        coinCost: 90,
        resourceCost: { stone: 8, runes: 5, sparks: 6 },
        effectSummary: 'Schaltet Rezept «Ruhe-Weihrauch» (+1 ✨ Weisheits-Funke) frei',
      },
      {
        level: 3,
        title: 'Kristall-Heiligtum',
        coinCost: 155,
        resourceCost: { stone: 12, runes: 8, sparks: 10 },
        effectSummary: 'Jede 3. Ernte schenkt automatisch +1 ✨ Weisheits-Funke',
      },
    ],
  },
  {
    id: 'tavern',
    name: 'Ritter-Taverne',
    shortLabel: 'Taverne',
    emoji: '🍲',
    tagline: 'Verwandelt Ernte in warme Fokus-Buffs & Tages-Energie',
    accentColor: '#fb923c',
    levels: [
      {
        level: 1,
        title: 'Lager-Küche',
        coinCost: 40,
        resourceCost: { wood: 5, grain: 4 },
        effectSummary: 'Schaltet «Ernte-Eintopf» (+12 % Lern-XP für 4 Aktionen) frei',
      },
      {
        level: 2,
        title: 'Goldener Krug',
        coinCost: 90,
        resourceCost: { wood: 8, grain: 8, sparks: 4 },
        effectSummary: 'Schaltet «Ritter-Festmahl» (+15 % Fokus- & Lern-XP für 5 Aktionen) frei',
      },
      {
        level: 3,
        title: 'Halle der Gefährten',
        coinCost: 150,
        resourceCost: { wood: 12, grain: 12, runes: 8 },
        effectSummary: 'Erhöht tägliche Giess-Ladungen auf bis zu 4 Parzellen pro Tag',
      },
    ],
  },
  {
    id: 'trading_post',
    name: 'Handelsposten',
    shortLabel: 'Handelsposten',
    emoji: '⚖️',
    tagline: 'Faire Shop-Rabatte (streng im 20-%-Cap) & Ernte-Tausch',
    accentColor: '#10b981',
    levels: [
      {
        level: 1,
        title: 'Marktstand am Hafen',
        coinCost: 50,
        resourceCost: { wood: 5, grain: 4 },
        effectSummary: '+2 % passiver Real-Life-Shop-Rabatt (max. 20 % gesamt) + 8-%-Ernte-Coupon',
      },
      {
        level: 2,
        title: 'Gilden-Kontor',
        coinCost: 105,
        resourceCost: { wood: 8, stone: 6, grain: 8 },
        effectSummary: '+4 % passiver Shop-Rabatt + 12-%-Ernte-Coupon freigeschaltet',
      },
      {
        level: 3,
        title: 'Hafen-Handelshaus',
        coinCost: 175,
        resourceCost: { wood: 12, stone: 10, runes: 8, sparks: 6 },
        effectSummary: '+6 % passiver Shop-Rabatt (streng gedeckelt bei 20 % gesamt)',
      },
    ],
  },
];

export interface IslandPlacementSlotDef {
  id: string;
  label: string;
  x: number;
  y: number;
  kind: 'decor' | 'companion';
}

export const ISLAND_PLACEMENT_SLOTS: IslandPlacementSlotDef[] = [
  { id: 'slot-west-shore', label: 'West-Ufer', x: 165, y: 266, kind: 'decor' },
  { id: 'slot-north-ridge', label: 'Nord-Kamm', x: 356, y: 172, kind: 'decor' },
  { id: 'slot-camp-left', label: 'Lager links', x: 298, y: 246, kind: 'decor' },
  { id: 'slot-camp-right', label: 'Lager rechts', x: 595, y: 244, kind: 'decor' },
  { id: 'slot-farm-edge', label: 'Acker-Rand', x: 256, y: 312, kind: 'decor' },
  { id: 'slot-east-cliff', label: 'Ost-Klippe', x: 730, y: 264, kind: 'decor' },
  { id: 'slot-sanctuary-path', label: 'Heiligtum-Pfad', x: 528, y: 176, kind: 'decor' },
  { id: 'slot-harbor-dock', label: 'Hafen-Steg', x: 646, y: 312, kind: 'decor' },
  { id: 'slot-companion-a', label: 'Gefährten-Platz A', x: 405, y: 252, kind: 'companion' },
  { id: 'slot-companion-b', label: 'Gefährten-Platz B', x: 478, y: 252, kind: 'companion' },
];

export interface IslandDecorDef {
  id: string;
  name: string;
  emoji: string;
  tagline: string;
  category: 'decor' | 'companion';
  resourceCost: Partial<IslandResourceBag>;
}

export const ISLAND_DECOR_CATALOG: IslandDecorDef[] = [
  {
    id: 'decor_lantern_post',
    name: 'Goldene Weg-Laterne',
    emoji: '🏮',
    tagline: 'Warmes Bernsteinlicht entlang deiner Siedlungspfade',
    category: 'decor',
    resourceCost: { wood: 2, sparks: 1 },
  },
  {
    id: 'decor_flower_bed',
    name: 'Sternenblumen-Beet',
    emoji: '🌼',
    tagline: 'Blühende Wildblumen zwischen Hof und Feldern',
    category: 'decor',
    resourceCost: { grain: 3 },
  },
  {
    id: 'decor_rune_stone',
    name: 'Leuchtender Runenstein',
    emoji: '🪨',
    tagline: 'Gravierter Ritter-Monolith mit sanftem Runenglühen',
    category: 'decor',
    resourceCost: { stone: 3, runes: 2 },
  },
  {
    id: 'decor_knight_banner',
    name: 'Karmesin-Ritterbanner',
    emoji: '🚩',
    tagline: 'Stolze Standarte im Stil des Ritter-Ateliers',
    category: 'decor',
    resourceCost: { wood: 3, sparks: 2 },
  },
  {
    id: 'decor_well',
    name: 'Stein-Wunschbrunnen',
    emoji: '⛲',
    tagline: 'Klares Quellwasser für deine Äcker',
    category: 'decor',
    resourceCost: { stone: 4, wood: 2 },
  },
  {
    id: 'decor_beehive',
    name: 'Honig-Bienenstock',
    emoji: '🐝',
    tagline: 'Summendes Leben am Rand deiner Felder',
    category: 'decor',
    resourceCost: { wood: 3, grain: 3 },
  },
  {
    id: 'decor_firefly_jar',
    name: 'Glühwürmchen-Säule',
    emoji: '✨',
    tagline: 'Schwebende Lichtfunken für gemütliche Abendsessions',
    category: 'decor',
    resourceCost: { sparks: 4, runes: 2 },
  },
  {
    id: 'decor_windmill',
    name: 'Mini-Windmühle',
    emoji: '🌾',
    tagline: 'Dreht sich sanft im Meereswind der Lern-Insel',
    category: 'decor',
    resourceCost: { wood: 5, stone: 3, grain: 4 },
  },
  {
    id: 'companion_milo_cat',
    name: 'Lager-Kater «Milo»',
    emoji: '🐈',
    tagline: 'Gemütlicher Begleiter, der am liebsten in der Sonne döst',
    category: 'companion',
    resourceCost: { grain: 4, sparks: 3 },
  },
  {
    id: 'companion_wisp',
    name: 'Seelen-Irrlicht',
    emoji: '💠',
    tagline: 'Kleines leuchtendes Hollow-Irrlicht als ruhiger Begleiter',
    category: 'companion',
    resourceCost: { runes: 4, sparks: 4 },
  },
];

export type FarmRecipeCategory = 'buff' | 'shop' | 'minigame';

export interface FarmConversionRecipeDef {
  id: string;
  name: string;
  emoji: string;
  category: FarmRecipeCategory;
  tagline: string;
  effectLabel: string;
  resourceCost: Partial<IslandResourceBag>;
  requiredBuilding?: { id: SettlementBuildingId; minLevel: number; label: string };
}

export const FARM_CONVERSION_RECIPES: FarmConversionRecipeDef[] = [
  {
    id: 'tavern_stew',
    name: 'Warmer Ernte-Eintopf',
    emoji: '🍲',
    category: 'buff',
    tagline: 'Kräftigende Mahlzeit aus der Ritter-Taverne',
    effectLabel: '+12 % Lern- & Fokus-XP für die nächsten 4 Aktionen',
    resourceCost: { grain: 4, sparks: 1 },
    requiredBuilding: { id: 'tavern', minLevel: 1, label: 'Ritter-Taverne St. 1' },
  },
  {
    id: 'tavern_feast',
    name: 'Ritter-Festmahl',
    emoji: '🍗',
    category: 'buff',
    tagline: 'Grosses Mahl für intensive Prüfungs-Tage',
    effectLabel: '+15 % Lern- & Fokus-XP für die nächsten 5 Aktionen',
    resourceCost: { grain: 6, runes: 2, sparks: 2 },
    requiredBuilding: { id: 'tavern', minLevel: 2, label: 'Ritter-Taverne St. 2' },
  },
  {
    id: 'library_ink',
    name: 'Runen-Wachstumstinte',
    emoji: '🖋️',
    category: 'buff',
    tagline: 'Notizen und Mindmaps lassen deine Felder schneller spriessen',
    effectLabel: '+1 extra Feld-Wachstum bei den nächsten 5 Lernaktionen',
    resourceCost: { runes: 3, wood: 2 },
    requiredBuilding: { id: 'library', minLevel: 2, label: 'Archiv-Bibliothek St. 2' },
  },
  {
    id: 'sanctuary_incense',
    name: 'Ruhe-Weihrauch',
    emoji: '🕯️',
    category: 'buff',
    tagline: 'Wandelt Insel-Funken in echten Weisheits-Glanz um',
    effectLabel: '+1 ✨ Weisheits-Funke + ruhiger Fokus-Segen (3 Aktionen)',
    resourceCost: { sparks: 4, runes: 3 },
    requiredBuilding: { id: 'sanctuary', minLevel: 2, label: 'Heiligtum St. 2' },
  },
  {
    id: 'market_coupon_8',
    name: 'Ernte-Markt-Coupon (-8 %)',
    emoji: '🏷️',
    category: 'shop',
    tagline: 'Tausche Ernte gegen einen heutigen Real-Life-Shop-Rabatt',
    effectLabel: 'Tages-Coupon -8 % im Real-Life Shop (streng im 20-%-Cap)',
    resourceCost: { grain: 5, wood: 3 },
    requiredBuilding: { id: 'trading_post', minLevel: 1, label: 'Handelsposten St. 1' },
  },
  {
    id: 'market_coupon_12',
    name: 'Gilden-Kontor-Coupon (-12 %)',
    emoji: '🎫',
    category: 'shop',
    tagline: 'Premium-Tages-Coupon aus dem ausgebauten Handelsposten',
    effectLabel: 'Tages-Coupon -12 % im Real-Life Shop (streng im 20-%-Cap)',
    resourceCost: { grain: 6, runes: 4, sparks: 2 },
    requiredBuilding: { id: 'trading_post', minLevel: 2, label: 'Handelsposten St. 2' },
  },
  {
    id: 'forge_torch',
    name: 'Expeditions-Fackeln schmieden',
    emoji: '🔥',
    category: 'minigame',
    tagline: 'Leuchten dir den Weg in die Abenteuer-Gilde (Etappe 5)',
    effectLabel: '+2 Expeditions-Fackeln (St. 3 Schmiede: +3)',
    resourceCost: { wood: 3, sparks: 2, stone: 1 },
    requiredBuilding: { id: 'smithy', minLevel: 2, label: 'Runen-Schmiede St. 2' },
  },
  {
    id: 'forge_blade_oil',
    name: 'Runen-Klingenöl',
    emoji: '⚔️',
    category: 'minigame',
    tagline: 'Verstärkt dein Schwert für kommende Minigame-Runs',
    effectLabel: '+2 Ladungen Klingenöl (+20 % Angriff in Minigames)',
    resourceCost: { runes: 3, stone: 2 },
    requiredBuilding: { id: 'smithy', minLevel: 1, label: 'Runen-Schmiede St. 1' },
  },
  {
    id: 'forge_shield_polish',
    name: 'Schild-Bollwerk-Politur',
    emoji: '🛡️',
    category: 'minigame',
    tagline: 'Härtet deinen Eisenschild für Plattformer & Schatten-Arena',
    effectLabel: '+2 Ladungen Schild-Politur (+1 Extra-Block in Minigames)',
    resourceCost: { stone: 3, wood: 2 },
    requiredBuilding: { id: 'smithy', minLevel: 1, label: 'Runen-Schmiede St. 1' },
  },
  {
    id: 'forge_rare_seeds',
    name: 'Seltene Saatgut-Kiste',
    emoji: '🌱',
    category: 'minigame',
    tagline: 'Mischt edles Saatgut für hohe Erträge',
    effectLabel: '+2 Glut-Beeren-Samen & +2 Sternenkräuter-Samen',
    resourceCost: { grain: 4, runes: 2 },
  },
];

export function getCropDef(cropId: IslandCropId): IslandCropDef {
  return ISLAND_CROPS.find((c) => c.id === cropId) ?? ISLAND_CROPS[0];
}

export function getBuildingDef(buildingId: SettlementBuildingId): SettlementBuildingDef {
  return SETTLEMENT_BUILDINGS.find((b) => b.id === buildingId) ?? SETTLEMENT_BUILDINGS[0];
}

export function getDecorDef(decorId: string): IslandDecorDef | undefined {
  return ISLAND_DECOR_CATALOG.find((d) => d.id === decorId);
}

export function getRecipeDef(recipeId: string): FarmConversionRecipeDef | undefined {
  return FARM_CONVERSION_RECIPES.find((r) => r.id === recipeId);
}

export function hasEnoughResources(
  bag: IslandResourceBag,
  cost: Partial<IslandResourceBag>
): boolean {
  for (const [key, amount] of Object.entries(cost)) {
    const req = amount ?? 0;
    if (req > 0 && (bag[key as IslandResourceId] ?? 0) < req) {
      return false;
    }
  }
  return true;
}

export function subtractResources(
  bag: IslandResourceBag,
  cost: Partial<IslandResourceBag>
): IslandResourceBag {
  return {
    grain: Math.max(0, bag.grain - (cost.grain ?? 0)),
    wood: Math.max(0, bag.wood - (cost.wood ?? 0)),
    stone: Math.max(0, bag.stone - (cost.stone ?? 0)),
    runes: Math.max(0, bag.runes - (cost.runes ?? 0)),
    sparks: Math.max(0, bag.sparks - (cost.sparks ?? 0)),
  };
}

export function addResources(
  bag: IslandResourceBag,
  gain: Partial<IslandResourceBag>
): IslandResourceBag {
  return {
    grain: Math.max(0, bag.grain + (gain.grain ?? 0)),
    wood: Math.max(0, bag.wood + (gain.wood ?? 0)),
    stone: Math.max(0, bag.stone + (gain.stone ?? 0)),
    runes: Math.max(0, bag.runes + (gain.runes ?? 0)),
    sparks: Math.max(0, bag.sparks + (gain.sparks ?? 0)),
  };
}

export function formatResourceCost(cost: Partial<IslandResourceBag>): string {
  const parts: string[] = [];
  for (const res of ISLAND_RESOURCES) {
    const val = cost[res.id] ?? 0;
    if (val > 0) {
      parts.push(`${val} ${res.emoji} ${res.shortLabel}`);
    }
  }
  return parts.length > 0 ? parts.join(' · ') : 'Kostenlos';
}

export function getMaxPlotsForHomestead(homesteadLevel: number): number {
  if (homesteadLevel >= 3) return 9;
  if (homesteadLevel >= 2) return 8;
  return 6;
}

function buildPlotsArray(existing: IslandFarmPlot[] | undefined, count: number): IslandFarmPlot[] {
  const map = new Map<string, IslandFarmPlot>();
  for (const p of existing ?? []) {
    if (p && typeof p.id === 'string') {
      map.set(p.id, p);
    }
  }
  const result: IslandFarmPlot[] = [];
  for (let i = 1; i <= count; i++) {
    const id = `plot-${i}`;
    const prev = map.get(id);
    if (prev) {
      const crop = prev.cropId ? getCropDef(prev.cropId) : null;
      result.push({
        id,
        cropId: prev.cropId ?? null,
        growth: Math.max(0, Math.min(crop?.growthNeeded ?? prev.maxGrowth ?? 3, prev.growth ?? 0)),
        maxGrowth: crop?.growthNeeded ?? prev.maxGrowth ?? 3,
        plantedAt: prev.plantedAt ?? null,
        lastWateredDate: prev.lastWateredDate ?? null,
      });
    } else {
      result.push({
        id,
        cropId: null,
        growth: 0,
        maxGrowth: 3,
        plantedAt: null,
        lastWateredDate: null,
      });
    }
  }
  return result;
}

export function createDefaultIslandFarm(unlockedWorldItems: string[] = []): IslandFarmState {
  const hasAny = (ids?: string[]) => Boolean(ids?.some((id) => unlockedWorldItems.includes(id)));
  const homesteadLv = hasAny(['campfire', 'fox_den']) ? 1 : 0;
  const libraryLv = hasAny(['mindmap_tent', 'script_library']) ? 1 : 0;
  const sanctuaryLv = hasAny(['garden_sanctuary', 'ollie_treehouse']) ? 1 : 0;

  const plots = buildPlotsArray(undefined, getMaxPlotsForHomestead(homesteadLv));
  // Starter gift: first 2 plots pre-planted with Goldweizen so the island immediately feels alive
  plots[0] = {
    id: 'plot-1',
    cropId: 'gold_wheat',
    growth: 2,
    maxGrowth: 3,
    plantedAt: new Date().toISOString(),
    lastWateredDate: null,
  };
  plots[1] = {
    id: 'plot-2',
    cropId: 'gold_wheat',
    growth: 1,
    maxGrowth: 3,
    plantedAt: new Date().toISOString(),
    lastWateredDate: null,
  };

  return {
    resources: {
      grain: 4,
      wood: 3,
      stone: 2,
      runes: 1,
      sparks: 2,
    },
    seeds: {
      gold_wheat: 3,
      star_herb: 1,
    },
    plots,
    buildings: {
      homestead: homesteadLv,
      smithy: 0,
      library: libraryLv,
      sanctuary: sanctuaryLv,
      tavern: 0,
      trading_post: 0,
    },
    ownedDecorIds: ['decor_lantern_post'],
    placedDecor: [{ slotId: 'slot-camp-left', decorId: 'decor_lantern_post' }],
    companionSlots: {
      fynn: 'slot-companion-a',
      ollie: 'slot-companion-b',
    },
    activeBuffs: [],
    expeditionTorches: 1,
    minigameLoadoutBonus: {
      bladeOilCharges: 0,
      shieldPolishCharges: 0,
      lanternWickCharges: 0,
    },
    totalHarvests: 0,
    lastDailyWaterDate: null,
    dailyWaterCount: undefined,
  };
}

export function normalizeIslandFarm(
  raw?: Partial<IslandFarmState> | null,
  unlockedWorldItems: string[] = []
): IslandFarmState {
  if (!raw || typeof raw !== 'object') {
    return createDefaultIslandFarm(unlockedWorldItems);
  }
  const fallback = createDefaultIslandFarm(unlockedWorldItems);
  const rawBuildings = raw.buildings ?? ({} as Partial<Record<SettlementBuildingId, number>>);
  const buildings: Record<SettlementBuildingId, number> = {
    homestead: Math.max(fallback.buildings.homestead, Math.min(3, Number(rawBuildings.homestead) || 0)),
    smithy: Math.max(fallback.buildings.smithy, Math.min(3, Number(rawBuildings.smithy) || 0)),
    library: Math.max(fallback.buildings.library, Math.min(3, Number(rawBuildings.library) || 0)),
    sanctuary: Math.max(fallback.buildings.sanctuary, Math.min(3, Number(rawBuildings.sanctuary) || 0)),
    tavern: Math.max(fallback.buildings.tavern, Math.min(3, Number(rawBuildings.tavern) || 0)),
    trading_post: Math.max(fallback.buildings.trading_post, Math.min(3, Number(rawBuildings.trading_post) || 0)),
  };

  const maxPlots = getMaxPlotsForHomestead(buildings.homestead);
  const rawRes = raw.resources ?? ({} as Partial<IslandResourceBag>);

  return {
    resources: {
      grain: Math.max(0, Number(rawRes.grain) || 0),
      wood: Math.max(0, Number(rawRes.wood) || 0),
      stone: Math.max(0, Number(rawRes.stone) || 0),
      runes: Math.max(0, Number(rawRes.runes) || 0),
      sparks: Math.max(0, Number(rawRes.sparks) || 0),
    },
    seeds: raw.seeds && typeof raw.seeds === 'object' ? { ...raw.seeds } : { ...fallback.seeds },
    plots: buildPlotsArray(Array.isArray(raw.plots) ? raw.plots : fallback.plots, maxPlots),
    buildings,
    ownedDecorIds: Array.isArray(raw.ownedDecorIds)
      ? Array.from(new Set(raw.ownedDecorIds))
      : fallback.ownedDecorIds,
    placedDecor: Array.isArray(raw.placedDecor)
      ? raw.placedDecor.filter((d) => d && typeof d.slotId === 'string' && typeof d.decorId === 'string')
      : fallback.placedDecor,
    companionSlots: {
      fynn: raw.companionSlots?.fynn ?? 'slot-companion-a',
      ollie: raw.companionSlots?.ollie ?? 'slot-companion-b',
    },
    activeBuffs: Array.isArray(raw.activeBuffs)
      ? raw.activeBuffs.filter((b) => b && b.remainingCharges > 0)
      : [],
    expeditionTorches: Math.max(0, Number(raw.expeditionTorches) || 0),
    minigameLoadoutBonus: {
      bladeOilCharges: Math.max(0, Number(raw.minigameLoadoutBonus?.bladeOilCharges) || 0),
      shieldPolishCharges: Math.max(0, Number(raw.minigameLoadoutBonus?.shieldPolishCharges) || 0),
      lanternWickCharges: Math.max(0, Number(raw.minigameLoadoutBonus?.lanternWickCharges) || 0),
    },
    totalHarvests: Math.max(0, Number(raw.totalHarvests) || 0),
    lastDailyWaterDate: raw.lastDailyWaterDate ?? null,
    dailyWaterCount: raw.dailyWaterCount,
  };
}

export interface IslandFarmBonuses {
  maxPlots: number;
  passiveShopDiscountPct: number;
  extraHarvestYield: number;
  extraSprintGrowth: number;
  dailyWaterLimit: number;
  xpBuffPct: number;
  growthBuffBonus: number;
  readyHarvestCount: number;
  growingPlotCount: number;
  emptyPlotCount: number;
  totalBuildingLevels: number;
  maxBuildingLevels: number;
}

export function computeIslandFarmBonuses(farm?: IslandFarmState | null): IslandFarmBonuses {
  const safe = farm ?? createDefaultIslandFarm();
  const tradingLv = safe.buildings.trading_post ?? 0;
  const passiveShopDiscountPct = tradingLv >= 3 ? 6 : tradingLv === 2 ? 4 : tradingLv === 1 ? 2 : 0;

  let xpBuffPct = 0;
  let growthBuffBonus = 0;
  for (const buff of safe.activeBuffs ?? []) {
    if (buff.remainingCharges <= 0) continue;
    if (buff.id === 'tavern_feast_xp') {
      xpBuffPct = Math.max(xpBuffPct, buff.label.includes('Festmahl') ? 15 : 12);
    }
    if (buff.id === 'library_ink_growth') {
      growthBuffBonus = Math.max(growthBuffBonus, 1);
    }
  }

  let readyHarvestCount = 0;
  let growingPlotCount = 0;
  let emptyPlotCount = 0;
  for (const plot of safe.plots ?? []) {
    if (!plot.cropId) {
      emptyPlotCount += 1;
    } else if (plot.growth >= plot.maxGrowth) {
      readyHarvestCount += 1;
    } else {
      growingPlotCount += 1;
    }
  }

  const totalBuildingLevels = Object.values(safe.buildings ?? {}).reduce((sum, lv) => sum + (lv || 0), 0);

  return {
    maxPlots: getMaxPlotsForHomestead(safe.buildings.homestead ?? 0),
    passiveShopDiscountPct,
    extraHarvestYield: (safe.buildings.homestead ?? 0) >= 3 ? 1 : 0,
    extraSprintGrowth: (safe.buildings.library ?? 0) >= 1 ? 1 : 0,
    dailyWaterLimit: (safe.buildings.tavern ?? 0) >= 3 ? 4 : 2,
    xpBuffPct,
    growthBuffBonus,
    readyHarvestCount,
    growingPlotCount,
    emptyPlotCount,
    totalBuildingLevels,
    maxBuildingLevels: SETTLEMENT_BUILDINGS.length * 3,
  };
}

export interface LearningFarmDelta {
  growthTicks: number;
  resourceGains: Partial<IslandResourceBag>;
  torchGain: number;
  consumeXpBuff: boolean;
  consumeGrowthBuff: boolean;
}

export function computeLearningActionFarmDelta(
  type: ActivityEntry['type'],
  options?: {
    isFocusSprint?: boolean;
    sprintMinutes?: number;
    farm?: IslandFarmState | null;
  }
): LearningFarmDelta {
  const farm = options?.farm ?? createDefaultIslandFarm();
  const bonuses = computeIslandFarmBonuses(farm);
  const resourceGains: Partial<IslandResourceBag> = {};
  let growthTicks = 1;
  let torchGain = 0;

  if (options?.isFocusSprint) {
    const mins = options.sprintMinutes ?? 25;
    growthTicks = (mins >= 45 ? 4 : mins >= 25 ? 3 : 2) + bonuses.extraSprintGrowth;
    resourceGains.grain = (mins >= 45 ? 3 : 2) + ((farm.buildings.homestead ?? 0) >= 1 ? 1 : 0);
    resourceGains.sparks = mins >= 45 ? 2 : 1;
    resourceGains.wood = 1;
    if (mins >= 25) {
      torchGain = 1;
    }
  } else if (type === 'workflow' || type === 'mindmap') {
    resourceGains.wood = 2;
    resourceGains.stone = 1;
    if ((farm.buildings.library ?? 0) >= 3) {
      resourceGains.runes = 1;
    }
  } else if (type === 'pendenz') {
    resourceGains.stone = 2;
    resourceGains.wood = 1;
  } else if (type === 'boss') {
    growthTicks = 2;
    resourceGains.runes = 3;
    resourceGains.sparks = 2;
    torchGain = 1;
  } else if (type === 'curveball' || type === 'teddy' || type === 'voice') {
    resourceGains.runes = 2;
    resourceGains.grain = 1;
  } else if (type === 'bible' || type === 'book') {
    resourceGains.sparks = 1 + ((farm.buildings.sanctuary ?? 0) >= 1 ? 1 : 0);
    resourceGains.runes = 1;
  } else {
    return {
      growthTicks: 0,
      resourceGains: {},
      torchGain: 0,
      consumeXpBuff: false,
      consumeGrowthBuff: false,
    };
  }

  const consumeGrowthBuff = bonuses.growthBuffBonus > 0;
  if (consumeGrowthBuff) {
    growthTicks += bonuses.growthBuffBonus;
  }

  return {
    growthTicks,
    resourceGains,
    torchGain,
    consumeXpBuff: bonuses.xpBuffPct > 0,
    consumeGrowthBuff,
  };
}

export function applyFarmProgressFromLearning(
  farm: IslandFarmState,
  delta: LearningFarmDelta
): {
  nextFarm: IslandFarmState;
  newlyReadyPlots: number;
} {
  let newlyReadyPlots = 0;
  const nextPlots = farm.plots.map((plot) => {
    if (!plot.cropId || plot.growth >= plot.maxGrowth || delta.growthTicks <= 0) {
      return plot;
    }
    const nextGrowth = Math.min(plot.maxGrowth, plot.growth + delta.growthTicks);
    if (nextGrowth >= plot.maxGrowth && plot.growth < plot.maxGrowth) {
      newlyReadyPlots += 1;
    }
    return { ...plot, growth: nextGrowth };
  });

  const nextBuffs: IslandActiveBuff[] = [];
  for (const buff of farm.activeBuffs ?? []) {
    let rem = buff.remainingCharges;
    if (delta.consumeXpBuff && buff.id === 'tavern_feast_xp') {
      rem -= 1;
    }
    if (delta.consumeGrowthBuff && buff.id === 'library_ink_growth') {
      rem -= 1;
    }
    if (rem > 0) {
      nextBuffs.push({ ...buff, remainingCharges: rem });
    }
  }

  return {
    newlyReadyPlots,
    nextFarm: {
      ...farm,
      resources: addResources(farm.resources, delta.resourceGains),
      plots: nextPlots,
      activeBuffs: nextBuffs,
      expeditionTorches: (farm.expeditionTorches ?? 0) + delta.torchGain,
    },
  };
}

export function mergeIslandFarmState(
  remote?: IslandFarmState | null,
  local?: IslandFarmState | null,
  unlockedWorldItems: string[] = []
): IslandFarmState {
  if (!remote && !local) return createDefaultIslandFarm(unlockedWorldItems);
  if (!remote) return normalizeIslandFarm(local, unlockedWorldItems);
  if (!local) return normalizeIslandFarm(remote, unlockedWorldItems);

  const r = normalizeIslandFarm(remote, unlockedWorldItems);
  const l = normalizeIslandFarm(local, unlockedWorldItems);

  const buildings: Record<SettlementBuildingId, number> = {
    homestead: Math.max(r.buildings.homestead, l.buildings.homestead),
    smithy: Math.max(r.buildings.smithy, l.buildings.smithy),
    library: Math.max(r.buildings.library, l.buildings.library),
    sanctuary: Math.max(r.buildings.sanctuary, l.buildings.sanctuary),
    tavern: Math.max(r.buildings.tavern, l.buildings.tavern),
    trading_post: Math.max(r.buildings.trading_post, l.buildings.trading_post),
  };

  const maxPlots = getMaxPlotsForHomestead(buildings.homestead);
  const mergedPlots = buildPlotsArray(
    r.totalHarvests >= l.totalHarvests ? r.plots : l.plots,
    maxPlots
  );

  const primary = r.totalHarvests >= l.totalHarvests ? r : l;

  return {
    ...primary,
    buildings,
    plots: mergedPlots,
    ownedDecorIds: Array.from(new Set([...l.ownedDecorIds, ...r.ownedDecorIds])),
    totalHarvests: Math.max(r.totalHarvests, l.totalHarvests),
    expeditionTorches: Math.max(r.expeditionTorches, l.expeditionTorches),
  };
}
