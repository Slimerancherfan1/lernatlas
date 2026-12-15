import {
  HeaderCrestId,
  IslandWeatherId,
  KnightAbilityId,
  ProfileFrameId,
  ThemeMode,
} from '../types/learning';

export const STARTER_THEMES: ThemeMode[] = ['crimson', 'gold', 'light'];

export interface KnightAbilityDef {
  id: KnightAbilityId;
  name: string;
  shortLabel: string;
  tagline: string;
  description: string;
  gameUseHint: string;
  accentColor: string;
  iconKey: 'shield' | 'feather' | 'lantern' | 'dash' | 'sword' | 'aura';
  requiredSkillId: string;
  requiredSkillName: string;
}

export const KNIGHT_ABILITIES: KnightAbilityDef[] = [
  {
    id: 'iron_shield',
    name: 'Eisenschild-Block',
    shortLabel: 'Schild-Block',
    tagline: 'Pariert Treffer und stärkt deinen Streak-Schutz',
    description:
      'Schmiedet deinen Eisenschild zu einem aktiven Bollwerk, das Gefahren abfängt und Ruhe unter Druck bewahrt.',
    gameUseHint: 'Abenteuer-Gilde: Aktiver Schild-Block im 2D-Plattformer & Karten-Rüstung.',
    accentColor: '#f59e0b',
    iconKey: 'shield',
    requiredSkillId: 'foundation-t2a',
    requiredSkillName: 'Deadline-Schild',
  },
  {
    id: 'feather_boots',
    name: 'Federstiefel · Doppelsprung',
    shortLabel: 'Doppelsprung',
    tagline: 'Zweiter Sprung in der Luft für verborgene Pfade',
    description:
      'Verleiht deinem Ritter geflügelte Federstiefel für elegante Luftsprünge über weite Abgründe.',
    gameUseHint: 'Abenteuer-Gilde: Doppelsprung im 2D-Plattformer für hohe Relikte.',
    accentColor: '#38bdf8',
    iconKey: 'feather',
    requiredSkillId: 'mindmap-t2a',
    requiredSkillName: 'Cluster-Weber',
  },
  {
    id: 'soul_lantern',
    name: 'Seelen-Laterne',
    shortLabel: 'Nebel-Laterne',
    tagline: 'Erhellt dunkle Zonen und geheime Wege',
    description:
      'Ein klares, ruhiges Seelenlicht, das den Nebel des Krieges durchdringt und verborgene Schätze sichtbar macht.',
    gameUseHint: 'Abenteuer-Gilde: Enthüllt versteckte Räume & Schatten-Pfade.',
    accentColor: '#22d3ee',
    iconKey: 'lantern',
    requiredSkillId: 'memory-t2a',
    requiredSkillName: 'Flashcard-Funke',
  },
  {
    id: 'shadow_dash',
    name: 'Schatten-Dash',
    shortLabel: 'Schatten-Dash',
    tagline: 'Blitzschneller Ausweich-Sprint durch Gefahren',
    description:
      'Lässt deinen Ritter für einen kurzen Moment als Schatten nach vorne schnellen und Fallen ausweichen.',
    gameUseHint: 'Abenteuer-Gilde: Dash-Fähigkeit im 2D-Plattformer & in der Schatten-Arena.',
    accentColor: '#f43f5e',
    iconKey: 'dash',
    requiredSkillId: 'arena-t2b',
    requiredSkillName: 'Zeitdruck-Atem',
  },
  {
    id: 'rune_sword',
    name: 'Runenschwert-Hieb',
    shortLabel: 'Runenschwert',
    tagline: 'Verstärkter Klingen-Hieb mit goldener Runenwelle',
    description:
      'Bündelt Wissen und Arena-Erfahrung in einem mächtigen Runenschlag gegen Prüfungs-Bosse.',
    gameUseHint: 'Abenteuer-Gilde: Verstärkter Schwertschlag & Spezialkarte im Runen-Duell.',
    accentColor: '#fbbf24',
    iconKey: 'sword',
    requiredSkillId: 'arena-t3b',
    requiredSkillName: 'Boss-Jäger',
  },
  {
    id: 'focus_aura',
    name: 'Fokus-Aura',
    shortLabel: 'Fokus-Aura',
    tagline: 'Ruhiges Lichtfeld für Ausdauer und Regeneration',
    description:
      'Umhüllt deinen Ritter mit einem stillen Kraftfeld aus echter Alltags-Disziplin und tiefem Fokus.',
    gameUseHint: 'Abenteuer-Gilde: Schnellere Abklingzeit & Ruhe-Regeneration in Minigames.',
    accentColor: '#2dd4bf',
    iconKey: 'aura',
    requiredSkillId: 'reallife-t2b',
    requiredSkillName: 'Morgen-Fokus-Ritual',
  },
];

export interface UiThemeDef {
  id: ThemeMode;
  name: string;
  shortLabel: string;
  tagline: string;
  swatches: [string, string, string];
  requiredSkillId?: string;
  requiredSkillName?: string;
}

export const UI_THEME_CATALOG: UiThemeDef[] = [
  {
    id: 'crimson',
    name: 'Karmesin · Gold',
    shortLabel: 'Karmesin',
    tagline: 'Ritter-Atelier in Schwarz, Karmesinrot und Gold',
    swatches: ['#09080c', '#e11d48', '#fbbf24'],
  },
  {
    id: 'gold',
    name: 'Schwarz · Gold',
    shortLabel: 'Gold',
    tagline: 'Edles Obsidian mit warmem Bernsteingold',
    swatches: ['#08080a', '#d97706', '#fde68a'],
  },
  {
    id: 'light',
    name: 'Tageslicht · Hell',
    shortLabel: 'Hell',
    tagline: 'Helles Porzellan-Theme für sonnige Lerntage',
    swatches: ['#faf8ff', '#7c3aed', '#f59e0b'],
  },
  {
    id: 'emerald',
    name: 'Smaragd-Heiligtum',
    shortLabel: 'Smaragd',
    tagline: 'Tiefes Wald-Obsidian mit Smaragd-Runen und Gold',
    swatches: ['#070d0a', '#10b981', '#fbbf24'],
    requiredSkillId: 'reallife-t1',
    requiredSkillName: 'Handy-Bannkreis',
  },
  {
    id: 'hollow',
    name: 'Hollow-Seele',
    shortLabel: 'Hollow',
    tagline: 'Kühles Schiefer-Obsidian mit leuchtendem Seelen-Cyan',
    swatches: ['#070b11', '#06b6d4', '#bae6fd'],
    requiredSkillId: 'arena-t2a',
    requiredSkillName: 'Fallen-Spürsinn',
  },
  {
    id: 'astral',
    name: 'Astral-Amethyst',
    shortLabel: 'Astral',
    tagline: 'Kosmisches Sternen-Violett mit goldenem Kompass-Glanz',
    swatches: ['#0b0814', '#a855f7', '#fbbf24'],
    requiredSkillId: 'mindmap-t3a',
    requiredSkillName: 'Kompass-Pfeil',
  },
];

export interface ProfileFrameDef {
  id: ProfileFrameId;
  name: string;
  tagline: string;
  previewBorder: string;
  requiredSkillId?: string;
  requiredSkillName?: string;
}

export const PROFILE_FRAME_CATALOG: ProfileFrameDef[] = [
  {
    id: 'classic',
    name: 'Atelier-Standard',
    tagline: 'Schlichter, edler Rahmen aus geschmiedetem Gold',
    previewBorder: 'border-amber-500/35',
  },
  {
    id: 'ember_pulse',
    name: 'Glut-Puls',
    tagline: 'Sanft atmender Karmesin-Gold-Rand mit Lagerfeuer-Schimmer',
    previewBorder: 'border-rose-400/75',
    requiredSkillId: 'foundation-t1',
    requiredSkillName: 'Überblick-Radar',
  },
  {
    id: 'rune_orbit',
    name: 'Runen-Orbit',
    tagline: 'Kreisender goldener Runen-Glanz rund um dein Ritter-Profil',
    previewBorder: 'border-amber-300/80',
    requiredSkillId: 'mindmap-t2b',
    requiredSkillName: 'Bild-Sprache',
  },
  {
    id: 'soul_halo',
    name: 'Seelen-Halo',
    tagline: 'Leuchtender Hollow-Cyan-Lichtring mit ruhiger Aura',
    previewBorder: 'border-cyan-300/80',
    requiredSkillId: 'memory-t2b',
    requiredSkillName: 'Wort-Schatz',
  },
  {
    id: 'champion_crown',
    name: 'Champion-Krone',
    tagline: 'Animierter Prunkrahmen in Gold und Karmesin für Prüfungs-Champions',
    previewBorder: 'border-amber-300',
    requiredSkillId: 'arena-t4b',
    requiredSkillName: 'Prüfungs-Champion',
  },
];

export interface HeaderCrestDef {
  id: HeaderCrestId;
  name: string;
  tagline: string;
  requiredSkillId?: string;
  requiredSkillName?: string;
}

export const HEADER_CREST_CATALOG: HeaderCrestDef[] = [
  {
    id: 'standard',
    name: 'Standard-Siegel',
    tagline: 'Klassisches LernAtlas-Runensiegel im Header',
  },
  {
    id: 'iron_shield',
    name: 'Wappen des Wächters',
    tagline: 'Goldgerahmter Wappenschild für Struktur und Verlässlichkeit',
    requiredSkillId: 'world-t1',
    requiredSkillName: 'Münz-Magnet',
  },
  {
    id: 'owl_quill',
    name: 'Wappen der Weisheit',
    tagline: 'Goldene Feder und Stern für tiefes Gedächtnis und Bücher',
    requiredSkillId: 'memory-t1',
    requiredSkillName: 'Gedächtnis-Spur',
  },
  {
    id: 'crimson_blades',
    name: 'Wappen der Arena',
    tagline: 'Gekreuzte Karmesin-Klingen für furchtlose Boss-Jäger',
    requiredSkillId: 'arena-t1',
    requiredSkillName: 'Mut zur Lücke',
  },
  {
    id: 'dragon_crown',
    name: 'Grossmeister-Wappen',
    tagline: 'Gekrönter Goldschild mit Flügeln — Zeichen höchster Meisterschaft',
    requiredSkillId: 'foundation-t4b',
    requiredSkillName: 'Krone des Fundaments',
  },
];

export interface IslandWeatherDef {
  id: IslandWeatherId;
  name: string;
  shortLabel: string;
  tagline: string;
  previewGradient: string;
  requiredSkillId?: string;
  requiredSkillName?: string;
}

export const ISLAND_WEATHER_CATALOG: IslandWeatherDef[] = [
  {
    id: 'auto',
    name: 'Standard (Theme-Licht)',
    shortLabel: 'Standard',
    tagline: 'Passt sich automatisch an dein gewähltes Design-Theme an',
    previewGradient: 'from-violet-900 via-indigo-900 to-amber-500/40',
  },
  {
    id: 'aurora',
    name: 'Polarlichter',
    shortLabel: 'Polarlicht',
    tagline: 'Schimmernde Nordlicht-Schleier über deiner nächtlichen Lern-Insel',
    previewGradient: 'from-emerald-500/70 via-cyan-500/60 to-violet-700/80',
    requiredSkillId: 'world-t2a',
    requiredSkillName: 'Insel-Rabatt I',
  },
  {
    id: 'golden_hour',
    name: 'Goldene Abenddämmerung',
    shortLabel: 'Abendgold',
    tagline: 'Warmer Sonnenuntergang mit goldenen Reflexen auf dem Ozean',
    previewGradient: 'from-amber-400 via-rose-500/80 to-indigo-950',
    requiredSkillId: 'reallife-t3a',
    requiredSkillName: 'Bewegungs-Reset',
  },
  {
    id: 'fireflies',
    name: 'Glühwürmchen-Nacht',
    shortLabel: 'Glühwürmchen',
    tagline: 'Sanft schwebende Lichtfunken über Bäumen, Lagerfeuer und Heiligtum',
    previewGradient: 'from-slate-950 via-emerald-950 to-lime-400/50',
    requiredSkillId: 'memory-t3a',
    requiredSkillName: 'Anti-Vergessens-Kurve',
  },
  {
    id: 'starfall',
    name: 'Sternschnuppen-Himmel',
    shortLabel: 'Sternfall',
    tagline: 'Klare Kristallnacht mit animierten Sternschnuppen über der Insel',
    previewGradient: 'from-indigo-950 via-violet-900 to-sky-300/60',
    requiredSkillId: 'world-t3c',
    requiredSkillName: 'Schatz-Kompass',
  },
];

export function normalizeProfileFrame(raw?: string | null): ProfileFrameId {
  if (
    raw === 'ember_pulse' ||
    raw === 'rune_orbit' ||
    raw === 'soul_halo' ||
    raw === 'champion_crown'
  ) {
    return raw;
  }
  return 'classic';
}

export function normalizeHeaderCrest(raw?: string | null): HeaderCrestId {
  if (
    raw === 'iron_shield' ||
    raw === 'owl_quill' ||
    raw === 'crimson_blades' ||
    raw === 'dragon_crown'
  ) {
    return raw;
  }
  return 'standard';
}

export function normalizeIslandWeather(raw?: string | null): IslandWeatherId {
  if (
    raw === 'aurora' ||
    raw === 'golden_hour' ||
    raw === 'fireflies' ||
    raw === 'starfall'
  ) {
    return raw;
  }
  return 'auto';
}

export function getAbilityDef(id: KnightAbilityId): KnightAbilityDef | undefined {
  return KNIGHT_ABILITIES.find((a) => a.id === id);
}

export function getThemeDef(id: ThemeMode): UiThemeDef | undefined {
  return UI_THEME_CATALOG.find((t) => t.id === id);
}

export function getProfileFrameDef(id: ProfileFrameId): ProfileFrameDef | undefined {
  return PROFILE_FRAME_CATALOG.find((f) => f.id === id);
}

export function getHeaderCrestDef(id: HeaderCrestId): HeaderCrestDef | undefined {
  return HEADER_CREST_CATALOG.find((c) => c.id === id);
}

export function getIslandWeatherDef(id: IslandWeatherId): IslandWeatherDef | undefined {
  return ISLAND_WEATHER_CATALOG.find((w) => w.id === id);
}
