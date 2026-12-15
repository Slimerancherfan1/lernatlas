import React, { useMemo, useState } from 'react';
import {
  Award,
  BookMarked,
  Check,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  Gift,
  HeartHandshake,
  List,
  Lock,
  Map as MapIcon,
  Network,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trees,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getKnightGearItem } from '../data/knightGear';
import { getHeroClassShopAffinity } from '../data/realLifeShop';
import {
  AchievementCategory,
  AchievementRarity,
  computeActiveRpgBonuses,
  evaluateAchievements,
  hasSkillNodeUnlock,
  HERO_CLASSES,
  RPG_BONUS_CAPS,
  SKILL_BRANCHES,
  SKILL_TREE_NODES,
  SkillBranchId,
  SkillNodeDef,
} from '../data/rpgSystem';
import {
  getAbilityDef,
  getHeaderCrestDef,
  getIslandWeatherDef,
  getProfileFrameDef,
  getThemeDef,
  HEADER_CREST_CATALOG,
  ISLAND_WEATHER_CATALOG,
  KNIGHT_ABILITIES,
  normalizeHeaderCrest,
  normalizeIslandWeather,
  normalizeProfileFrame,
  PROFILE_FRAME_CATALOG,
  UI_THEME_CATALOG,
} from '../data/skillUnlocks';
import { useLearningStore } from '../store/useLearningStore';
import { FocusRealm, HeroClassId } from '../types/learning';
import {
  getLevelInfo,
  getXpRequiredForLevelStep,
} from '../utils/spacedRepetition';
import { HeaderCrestBadge } from './HeaderCrestBadge';
import { KnightArmoryPanel } from './KnightArmoryPanel';
import { SurpriseSpotWidget } from './SurpriseSpotWidget';

interface SkillTreeHubProps {
  focusRealm?: FocusRealm;
  onOpenWorld: () => void;
  onOpenShop?: () => void;
  onOpenTracker: () => void;
  onOpenCampfire?: () => void;
}

const BRANCH_COLOR_MAP: Record<SkillBranchId, string> = {
  core: '#fde68a',
  foundation: '#f59e0b',
  mindmap: '#38bdf8',
  memory: '#10b981',
  arena: '#f43f5e',
  world: '#a855f7',
  reallife: '#2dd4bf',
};

const RARITY_STYLES: Record<
  AchievementRarity,
  { label: string; badgeCls: string; borderCls: string }
> = {
  bronze: {
    label: 'Bronze',
    badgeCls: 'bg-amber-700/25 text-amber-200 border border-amber-600/40',
    borderCls: 'border-slate-800',
  },
  silver: {
    label: 'Silber',
    badgeCls: 'bg-slate-300/15 text-slate-200 border border-slate-400/40',
    borderCls: 'border-slate-700/90',
  },
  gold: {
    label: 'Gold',
    badgeCls: 'bg-amber-400/20 text-amber-200 border border-amber-400/50',
    borderCls: 'border-amber-400/45',
  },
  legendary: {
    label: 'Legendär',
    badgeCls: 'bg-purple-500/25 text-purple-200 border border-purple-400/60',
    borderCls: 'border-purple-400/55',
  },
};

export const SkillTreeHub: React.FC<SkillTreeHubProps> = ({
  focusRealm = 'both',
  onOpenWorld,
  onOpenShop,
  onOpenTracker,
  onOpenCampfire,
}) => {
  const {
    state,
    allTopics,
    selectHeroClass,
    unlockSkillNode,
    claimAchievement,
    themeMode,
    setThemeMode,
    setProfileFrame,
    setHeaderCrest,
    setIslandWeather,
    equipKnightGear,
  } = useLearningStore();
  const isDark = themeMode !== 'light';
  const shopAffinity = useMemo(
    () => getHeroClassShopAffinity(state.profile.heroClass),
    [state.profile.heroClass]
  );

  const [subTab, setSubTab] = useState<'tree' | 'unlocks' | 'achievements' | 'effects'>('tree');
  const [branchFilter, setBranchFilter] = useState<'all' | SkillBranchId>('all');
  const [onlyUnlockable, setOnlyUnlockable] = useState(false);
  const [onlyWithUnlocks, setOnlyWithUnlocks] = useState(false);
  const [listMode, setListMode] = useState(false);
  const [svgZoom, setSvgZoom] = useState(1);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('core-awakening');
  const [showClassPicker, setShowClassPicker] = useState(false);
  const [achievementCat, setAchievementCat] = useState<'Alle' | AchievementCategory>('Alle');

  const bonuses = useMemo(() => computeActiveRpgBonuses(state.profile), [state.profile]);
  const levelInfo = useMemo(() => getLevelInfo(state.profile.xp ?? 0), [state.profile.xp]);
  const evaluatedAchievements = useMemo(
    () => evaluateAchievements(state, allTopics),
    [state, allTopics]
  );

  const claimableCount = evaluatedAchievements.filter((a) => a.claimable).length;
  const completedAchievementCount = evaluatedAchievements.filter((a) => a.completed).length;

  const unlockedSet = useMemo(
    () => new Set(state.profile.unlockedSkillIds ?? []),
    [state.profile.unlockedSkillIds]
  );

  const isNodeUnlockable = (node: SkillNodeDef): boolean => {
    if (unlockedSet.has(node.id)) return false;
    if (node.requiresAny.length === 0) return true;
    return node.requiresAny.some((req) => unlockedSet.has(req));
  };

  const selectedNode =
    SKILL_TREE_NODES.find((n) => n.id === selectedNodeId) ?? SKILL_TREE_NODES[0];

  const classIcon = (id: HeroClassId) => {
    if (id === 'knight') return <Shield className="h-5 w-5" />;
    if (id === 'fighter') return <Swords className="h-5 w-5" />;
    if (id === 'architect') return <Compass className="h-5 w-5" />;
    return <BookMarked className="h-5 w-5" />;
  };

  const visibleNodes = SKILL_TREE_NODES.filter((node) => {
    if (branchFilter !== 'all' && node.branch !== branchFilter && node.branch !== 'core') {
      return false;
    }
    if (onlyUnlockable && !isNodeUnlockable(node) && !unlockedSet.has(node.id)) {
      return false;
    }
    if (onlyWithUnlocks && !hasSkillNodeUnlock(node).hasAny) {
      return false;
    }
    return true;
  });

  const jumpToSkillNode = (nodeId: string) => {
    setSubTab('tree');
    setBranchFilter('all');
    setOnlyUnlockable(false);
    setOnlyWithUnlocks(false);
    setSelectedNodeId(nodeId);
  };

  const activeFrame = bonuses.unlockedFrameIds.includes(
    normalizeProfileFrame(state.profile.activeProfileFrame)
  )
    ? normalizeProfileFrame(state.profile.activeProfileFrame)
    : 'classic';
  const activeCrest = bonuses.unlockedCrestIds.includes(
    normalizeHeaderCrest(state.profile.activeHeaderCrest)
  )
    ? normalizeHeaderCrest(state.profile.activeHeaderCrest)
    : 'standard';
  const activeWeather = bonuses.unlockedWeatherIds.includes(
    normalizeIslandWeather(state.profile.activeIslandWeather)
  )
    ? normalizeIslandWeather(state.profile.activeIslandWeather)
    : 'auto';

  const totalUnlockItems =
    KNIGHT_ABILITIES.length +
    UI_THEME_CATALOG.filter((t) => Boolean(t.requiredSkillId)).length +
    PROFILE_FRAME_CATALOG.filter((f) => Boolean(f.requiredSkillId)).length +
    HEADER_CREST_CATALOG.filter((c) => Boolean(c.requiredSkillId)).length +
    ISLAND_WEATHER_CATALOG.filter((w) => Boolean(w.requiredSkillId)).length;
  const unlockedUpgradeItems =
    bonuses.unlockedAbilityIds.length +
    UI_THEME_CATALOG.filter(
      (t) => Boolean(t.requiredSkillId) && bonuses.unlockedThemeIds.includes(t.id)
    ).length +
    PROFILE_FRAME_CATALOG.filter(
      (f) => Boolean(f.requiredSkillId) && bonuses.unlockedFrameIds.includes(f.id)
    ).length +
    HEADER_CREST_CATALOG.filter(
      (c) => Boolean(c.requiredSkillId) && bonuses.unlockedCrestIds.includes(c.id)
    ).length +
    ISLAND_WEATHER_CATALOG.filter(
      (w) => Boolean(w.requiredSkillId) && bonuses.unlockedWeatherIds.includes(w.id)
    ).length;

  const filteredAchievements = evaluatedAchievements.filter(
    (a) => achievementCat === 'Alle' || a.def.category === achievementCat
  );

  const rarityCounts = useMemo(() => {
    const counts: Record<AchievementRarity, { done: number; total: number }> = {
      bronze: { done: 0, total: 0 },
      silver: { done: 0, total: 0 },
      gold: { done: 0, total: 0 },
      legendary: { done: 0, total: 0 },
    };
    for (const a of evaluatedAchievements) {
      counts[a.def.rarity].total += 1;
      if (a.completed) counts[a.def.rarity].done += 1;
    }
    return counts;
  }, [evaluatedAchievements]);

  const selectedUnlocked = unlockedSet.has(selectedNode.id);
  const selectedReachable = isNodeUnlockable(selectedNode);
  const xpToNextSp = Math.max(0, levelInfo.nextLevelXp - levelInfo.currentLevelXp);

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-4 sm:p-6">
      <SurpriseSpotWidget currentView="skills" onOpenShop={onOpenShop} />
      {/* Ritter-Avatar-Profil & Rüstkammer */}
      <KnightArmoryPanel onOpenCampfire={onOpenCampfire} onJumpToSkillNode={jumpToSkillNode} />
      {/* Hero Header */}
      <div className="rounded-3xl border border-amber-400/35 bg-gradient-to-br from-[#19233d] via-[#121a2e] to-[#0b111e] p-5 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/45 bg-amber-500/15 text-amber-300 shadow-inner"
              style={
                bonuses.heroClass
                  ? {
                      borderColor: `${bonuses.heroClass.accentColor}80`,
                      color: bonuses.heroClass.accentColor,
                    }
                  : undefined
              }
            >
              {bonuses.heroClass ? classIcon(bonuses.heroClass.id) : <Crown className="h-7 w-7" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  {bonuses.heroClass ? bonuses.heroClass.badgeText : 'RPG-Klasse & Skilltree'}
                </span>
                <span className="rounded-full border border-purple-400/40 bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-bold text-purple-200">
                  Titel: {bonuses.activeTitle}
                </span>
              </div>
              <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                {bonuses.heroClass ? bonuses.heroClass.name : 'Wähle deine Lern-Klasse'}
              </h1>
              <p className="text-xs text-slate-300">
                {bonuses.heroClass
                  ? bonuses.heroClass.tagline
                  : 'Jede Klasse verstärkt deinen Spielstil — schalte im Skilltree-Netz echte App- & Reallife-Upgrades mit deinen verdienten Skillpoints frei.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-2xl border border-sky-400/40 bg-sky-500/15 px-3.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-sky-200">Skillpoints</div>
              <div className="font-mono-code text-lg font-bold text-white">
                {bonuses.availableSkillPoints} SP
              </div>
            </div>
            <div className="rounded-2xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-amber-200">Münzen</div>
              <div className="font-mono-code text-lg font-bold text-amber-200">
                {state.profile.coins ?? 0}
              </div>
            </div>
            <div className="rounded-2xl border border-teal-400/40 bg-teal-500/15 px-3.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-teal-200">Weisheit</div>
              <div className="font-mono-code text-lg font-bold text-teal-200">
                {state.profile.wisdomSparks ?? 0} ✨
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-emerald-200">Netz-Knoten</div>
              <div className="font-mono-code text-lg font-bold text-emerald-200">
                {bonuses.unlockedSkillCount}/{SKILL_TREE_NODES.length}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowClassPicker((v) => !v)}
              className="rounded-xl border border-slate-600 bg-slate-800/80 px-3 py-2 text-xs font-bold text-slate-200 hover:border-amber-400/50 hover:text-amber-200"
            >
              {bonuses.heroClass ? 'Klasse wechseln' : 'Klassen ansehen'}
            </button>
          </div>
        </div>

        {/* Class Picker */}
        {(!bonuses.heroClass || showClassPicker) && (
          <div className="mt-5 grid gap-3 border-t border-slate-800 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            {HERO_CLASSES.map((cls) => {
              const isSelected = bonuses.heroClass?.id === cls.id;
              return (
                <div
                  key={cls.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                    isSelected
                      ? 'border-amber-400 bg-[#1a2847]'
                      : 'border-slate-700/80 bg-slate-900/75 hover:border-slate-500'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800"
                        style={{ color: cls.accentColor }}
                      >
                        {classIcon(cls.id)}
                      </span>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                        {cls.badgeText}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-sm font-bold text-white">{cls.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {cls.description}
                    </p>
                    <ul className="mt-2.5 space-y-1">
                      {cls.passiveSummary.map((line, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-[11px] text-emerald-200">
                          <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-amber-300" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      selectHeroClass(cls.id);
                      setShowClassPicker(false);
                    }}
                    className={`mt-4 w-full rounded-xl py-2 text-xs font-bold transition ${
                      isSelected
                        ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                        : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    }`}
                  >
                    {isSelected ? 'Aktive Klasse ✓' : `${cls.title} wählen`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Personal Mode Connection Banner */}
      {focusRealm !== 'study' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/35 bg-sky-500/10 px-4 py-3 text-xs text-sky-100">
          <div className="flex items-center gap-2">
            <BookMarked className="h-4 w-4 shrink-0 text-sky-300" />
            <span>
              <strong>Bibel &amp; Bücher zahlen doppelt ein:</strong> Du sammelst{' '}
              <strong className="text-teal-200">✨ Weisheits-Funken</strong> für exklusive Heiligtümer &amp; Ollie-Upgrades und aktivierst{' '}
              <strong className="text-amber-200">+10% Tages-Harmonie</strong> auf Studiums-XP!
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubTab('achievements');
              setAchievementCat('Bibel & Bücher');
            }}
            className="rounded-lg border border-sky-400/40 bg-sky-500/20 px-3 py-1 font-bold text-sky-100 hover:bg-sky-500/30"
          >
            Bibel &amp; Bücher-Achievements →
          </button>
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('tree')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              subTab === 'tree'
                ? 'border border-sky-400/50 bg-sky-500/15 text-sky-200'
                : 'border border-slate-800 bg-[#121a2d] text-slate-300 hover:text-white'
            }`}
          >
            <Network className="h-4 w-4" />
            <span>Skilltree-Netz ({SKILL_TREE_NODES.length} Knoten)</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('unlocks')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              subTab === 'unlocks'
                ? 'border border-rose-400/50 bg-rose-500/15 text-amber-200'
                : 'border border-slate-800 bg-[#121a2d] text-slate-300 hover:text-white'
            }`}
          >
            <Sparkles className="h-4 w-4 text-amber-300" />
            <span>
              Fähigkeiten &amp; UI-Upgrades ({unlockedUpgradeItems}/{totalUnlockItems})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('achievements')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              subTab === 'achievements'
                ? 'border border-amber-400/50 bg-amber-500/15 text-amber-200'
                : 'border border-slate-800 bg-[#121a2d] text-slate-300 hover:text-white'
            }`}
          >
            <Award className="h-4 w-4" />
            <span>Achievements ({completedAchievementCount}/{evaluatedAchievements.length})</span>
            {claimableCount > 0 && (
              <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 font-mono-code text-[10px] font-bold text-slate-950">
                {claimableCount} neu!
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('effects')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              subTab === 'effects'
                ? 'border border-purple-400/50 bg-purple-500/15 text-purple-200'
                : 'border border-slate-800 bg-[#121a2d] text-slate-300 hover:text-white'
            }`}
          >
            <Zap className="h-4 w-4" />
            <span>Aktive Boni &amp; Ökonomie</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenTracker}
            className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
          >
            <MapIcon className="h-4 w-4" />
            <span>Fach-Meilensteine</span>
          </button>
          <button
            type="button"
            onClick={onOpenWorld}
            className="flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
          >
            <Trees className="h-4 w-4" />
            <span>Zur Lern-Insel (Shop)</span>
          </button>
        </div>
      </div>

      {/* TAB 1: Interactive Skilltree Web */}
      {subTab === 'tree' && (
        <div className="space-y-4">
          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-[#121a2d] p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setBranchFilter('all')}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  branchFilter === 'all'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-900 text-slate-300 hover:text-white'
                }`}
              >
                Gesamtes Netz
              </button>
              {SKILL_BRANCHES.map((br) => (
                <button
                  key={br.id}
                  type="button"
                  onClick={() => setBranchFilter(br.id)}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    branchFilter === br.id
                      ? 'border-white/50 bg-slate-800 text-white'
                      : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: br.color }}
                  />
                  <span>{br.name}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOnlyUnlockable((v) => !v)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  onlyUnlockable
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                Nur freischaltbare
              </button>
              <button
                type="button"
                onClick={() => setOnlyWithUnlocks((v) => !v)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  onlyWithUnlocks
                    ? 'border-amber-400/65 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                Mit Gear / UI-Unlock
              </button>
              <button
                type="button"
                onClick={() => setListMode((v) => !v)}
                className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-amber-400/50"
              >
                {listMode ? <Network className="h-3.5 w-3.5" /> : <List className="h-3.5 w-3.5" />}
                <span>{listMode ? 'Netz-Ansicht' : 'Listen-Ansicht'}</span>
              </button>
              {!listMode && (
                <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-0.5">
                  <button
                    type="button"
                    onClick={() => setSvgZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
                    className="p-1 text-slate-300 hover:text-white"
                    title="Verkleinern"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono-code text-[11px] text-slate-300">
                    {Math.round(svgZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setSvgZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
                    className="p-1 text-slate-300 hover:text-white"
                    title="Vergrössern"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSvgZoom(1)}
                    className="p-1 text-slate-400 hover:text-white"
                    title="Zurücksetzen"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Web / List Canvas */}
            <div className="rounded-3xl border border-slate-800 bg-[#091120] p-3 shadow-2xl lg:col-span-8">
              {listMode ? (
                <div className="max-h-[680px] space-y-4 overflow-y-auto p-2">
                  {(['core', ...SKILL_BRANCHES.map((b) => b.id)] as SkillBranchId[])
                    .filter((bId) => branchFilter === 'all' || bId === branchFilter)
                    .map((bId) => {
                      const branchNodes = visibleNodes.filter((n) => n.branch === bId);
                      if (branchNodes.length === 0) return null;
                      const brDef = SKILL_BRANCHES.find((b) => b.id === bId);
                      return (
                        <div key={bId} className="space-y-2">
                          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: BRANCH_COLOR_MAP[bId] }}
                            />
                            <span>{brDef ? brDef.name : 'Zentrum'}</span>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {branchNodes.map((n) => {
                              const unlocked = unlockedSet.has(n.id);
                              const reachable = isNodeUnlockable(n);
                              const isSel = selectedNode.id === n.id;
                              return (
                                <button
                                  key={n.id}
                                  type="button"
                                  onClick={() => setSelectedNodeId(n.id)}
                                  className={`rounded-xl border p-3 text-left transition ${
                                    isSel
                                      ? 'border-amber-400 bg-[#1a2744]'
                                      : unlocked
                                      ? 'border-emerald-400/50 bg-emerald-950/20'
                                      : reachable
                                      ? 'border-sky-400/45 bg-slate-900/90'
                                      : 'border-slate-800 bg-slate-950/60 opacity-70'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-white">{n.name}</span>
                                    <span className="font-mono-code text-[10px] text-sky-300">
                                      {unlocked ? 'Aktiv ✓' : `${n.spCost} SP`}
                                    </span>
                                  </div>
                                  <div className="mt-1 text-[11px] text-emerald-300">
                                    {n.effectLabel}
                                  </div>
                                  {n.realLifeHabit && (
                                    <div className="mt-1 text-[10px] text-teal-200">
                                      Reallife: {n.realLifeHabit}
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div
                  className={`overflow-auto rounded-2xl ${
                    isDark ? 'bg-[#110b22]' : 'bg-gradient-to-br from-[#faf7ff] via-[#f5f0ff] to-[#fffbeb]'
                  }`}
                >
                  <svg
                    viewBox="-30 -30 1340 1100"
                    style={{ width: `${Math.round(svgZoom * 100)}%`, minWidth: '640px' }}
                    className="mx-auto block h-auto select-none"
                  >
                    <defs>
                      <radialGradient id="skillCoreBg" cx="50%" cy="50%" r="55%">
                        <stop offset="0%" stopColor="#7c3aed" stopOpacity={isDark ? '0.22' : '0.09'} />
                        <stop offset="55%" stopColor="#f59e0b" stopOpacity={isDark ? '0.09' : '0.08'} />
                        <stop offset="100%" stopColor={isDark ? '#110b22' : '#faf7ff'} stopOpacity="0" />
                      </radialGradient>
                      <filter id="skillGlow" x="-40%" y="-40%" width="180%" height="180%">
                        <feGaussianBlur stdDeviation="4" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    <rect x="-30" y="-30" width="1340" height="1100" fill="url(#skillCoreBg)" />

                    {/* Constellation Stars / Sparkles */}
                    {[
                      [120, 140], [260, 90], [990, 120], [1140, 260],
                      [150, 860], [1080, 880], [520, 70], [790, 960],
                    ].map(([sx, sy], idx) => (
                      <circle
                        key={`star-${idx}`}
                        cx={sx}
                        cy={sy}
                        r={isDark ? 1.8 : 2.2}
                        fill={isDark ? '#ddd6fe' : idx % 2 === 0 ? '#f59e0b' : '#8b5cf6'}
                        opacity={isDark ? 0.85 : 0.35}
                        className="animate-twinkle"
                        style={{ animationDelay: `${idx * 0.45}s` }}
                      />
                    ))}

                    {/* Tier Rings */}
                    {[135, 245, 355, 455].map((r) => (
                      <circle
                        key={r}
                        cx={640}
                        cy={520}
                        r={r}
                        fill="none"
                        stroke={isDark ? '#3b2966' : '#ddd6fe'}
                        strokeDasharray="4 6"
                        strokeWidth="1.2"
                      />
                    ))}

                    {/* Branch Labels around outer ring */}
                    {SKILL_BRANCHES.map((br) => {
                      const rad = (br.angleDeg * Math.PI) / 180;
                      const lx = Math.round(640 + Math.cos(rad) * 515);
                      const ly = Math.round(520 + Math.sin(rad) * 495);
                      return (
                        <text
                          key={br.id}
                          x={lx}
                          y={ly}
                          textAnchor="middle"
                          fill={br.color}
                          fontSize="13"
                          fontWeight="700"
                          opacity={branchFilter === 'all' || branchFilter === br.id ? 0.95 : 0.25}
                        >
                          {br.name}
                        </text>
                      );
                    })}

                    {/* Web Connections */}
                    {SKILL_TREE_NODES.map((node) =>
                      node.requiresAny.map((reqId) => {
                        const parent = SKILL_TREE_NODES.find((p) => p.id === reqId);
                        if (!parent) return null;
                        const bothUnlocked = unlockedSet.has(node.id) && unlockedSet.has(parent.id);
                        const readyEdge = unlockedSet.has(parent.id) && !unlockedSet.has(node.id);
                        const isCrossBranch =
                          parent.branch !== 'core' && parent.branch !== node.branch;
                        const inFilter =
                          branchFilter === 'all' ||
                          node.branch === branchFilter ||
                          parent.branch === branchFilter;

                        return (
                          <line
                            key={`${parent.id}->${node.id}`}
                            x1={parent.x}
                            y1={parent.y}
                            x2={node.x}
                            y2={node.y}
                            stroke={
                              bothUnlocked
                                ? BRANCH_COLOR_MAP[node.branch]
                                : readyEdge
                                ? isDark
                                  ? '#a78bfa'
                                  : '#7c3aed'
                                : isDark
                                ? '#3b2966'
                                : '#d8ccf5'
                            }
                            strokeWidth={bothUnlocked ? 2.8 : readyEdge ? 2 : 1.2}
                            strokeDasharray={isCrossBranch || readyEdge ? '5 4' : undefined}
                            opacity={inFilter ? (bothUnlocked ? 0.95 : readyEdge ? 0.75 : 0.45) : 0.12}
                          />
                        );
                      })
                    )}

                    {/* Nodes */}
                    {SKILL_TREE_NODES.map((node) => {
                      const unlocked = unlockedSet.has(node.id);
                      const reachable = isNodeUnlockable(node);
                      const isSel = selectedNode.id === node.id;
                      const color = BRANCH_COLOR_MAP[node.branch];
                      const nodeUnlocks = hasSkillNodeUnlock(node);
                      const inFilter =
                        (branchFilter === 'all' ||
                          node.branch === branchFilter ||
                          node.branch === 'core') &&
                        (!onlyUnlockable || reachable || unlocked) &&
                        (!onlyWithUnlocks || nodeUnlocks.hasAny);
                      const r = node.tier === 0 ? 26 : node.tier === 4 ? 21 : 17;

                      return (
                        <g
                          key={node.id}
                          transform={`translate(${node.x}, ${node.y})`}
                          onClick={() => setSelectedNodeId(node.id)}
                          className="cursor-pointer"
                          opacity={inFilter ? 1 : 0.2}
                        >
                          {reachable && (
                            <circle
                              r={r + 7}
                              fill="none"
                              stroke={color}
                              strokeWidth="1.6"
                              strokeDasharray="4 3"
                              opacity="0.7"
                              className="animate-pulse"
                            />
                          )}
                          {isSel && (
                            <circle
                              r={r + 10}
                              fill="none"
                              stroke="#fde047"
                              strokeWidth="2.5"
                            />
                          )}
                          <circle
                            r={r}
                            fill={
                              unlocked
                                ? color
                                : reachable
                                ? isDark
                                  ? '#2a1d4d'
                                  : '#ede9fe'
                                : isDark
                                ? '#170f2e'
                                : '#ffffff'
                            }
                            stroke={
                              unlocked
                                ? isDark
                                  ? '#ffffff'
                                  : '#4c1d95'
                                : reachable
                                ? color
                                : isDark
                                ? '#5b458f'
                                : '#c4b5fd'
                            }
                            strokeWidth={unlocked ? 2.5 : 1.8}
                            filter={unlocked ? 'url(#skillGlow)' : undefined}
                          />
                          {node.realLifeHabit && (
                            <circle
                              cx={r - 3}
                              cy={-r + 3}
                              r={5}
                              fill="#2dd4bf"
                              stroke={isDark ? '#110b22' : '#ffffff'}
                            />
                          )}
                          {nodeUnlocks.hasGearOrAbility && (
                            <polygon
                              points={`${-r + 2},${-r - 3} ${-r + 7},${-r + 2} ${-r + 2},${-r + 7} ${-r - 3},${-r + 2}`}
                              fill="#fbbf24"
                              stroke={isDark ? '#110b22' : '#ffffff'}
                              strokeWidth="1.2"
                            />
                          )}
                          {nodeUnlocks.hasUiUpgrade && !node.realLifeHabit && (
                            <circle
                              cx={r - 2}
                              cy={-r + 2}
                              r={4.8}
                              fill="#c084fc"
                              stroke={isDark ? '#110b22' : '#ffffff'}
                              strokeWidth="1.2"
                            />
                          )}
                          <text
                            y={4}
                            textAnchor="middle"
                            fontSize={node.tier === 0 ? '12' : '10'}
                            fontWeight="800"
                            fill={
                              unlocked
                                ? '#1e1633'
                                : isDark
                                ? '#ede9fe'
                                : '#4c1d95'
                            }
                          >
                            {node.tier === 0 ? '★' : unlocked ? '✓' : `${node.spCost}SP`}
                          </text>
                          <text
                            y={r + 14}
                            textAnchor="middle"
                            fontSize="9.5"
                            fontWeight={unlocked || isSel ? '800' : '600'}
                            fill={
                              unlocked
                                ? isDark
                                  ? '#ffffff'
                                  : '#1e1633'
                                : reachable
                                ? isDark
                                  ? '#ddd6fe'
                                  : '#5b21b6'
                                : isDark
                                ? '#9387b8'
                                : '#6b5e8f'
                            }
                          >
                            {node.name.length > 18 ? `${node.name.slice(0, 17)}…` : node.name}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              )}
            </div>

            {/* Node Inspector (SP-only unlocks!) */}
            <div className="space-y-4 rounded-3xl border border-slate-800 bg-[#121a2d] p-5 lg:col-span-4">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: `${BRANCH_COLOR_MAP[selectedNode.branch]}25`,
                    color: BRANCH_COLOR_MAP[selectedNode.branch],
                  }}
                >
                  {SKILL_BRANCHES.find((b) => b.id === selectedNode.branch)?.name ?? 'Zentrum'} · Tier{' '}
                  {selectedNode.tier}
                </span>
                {selectedUnlocked && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Freigeschaltet</span>
                  </span>
                )}
              </div>

              <div>
                <h2 className="font-display text-xl font-bold text-white">{selectedNode.name}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {selectedNode.description}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  App-Effekt
                </div>
                <div className="mt-0.5 text-xs font-bold text-white">
                  {selectedNode.effectLabel}
                </div>
              </div>

              {/* Skilltree Gear, Ability & UI-Upgrade Highlights */}
              {(() => {
                const e = selectedNode.effects;
                const ab = e.unlockAbilityId ? getAbilityDef(e.unlockAbilityId) : undefined;
                const gear = e.unlockGearId ? getKnightGearItem(e.unlockGearId) : undefined;
                const theme = e.unlockThemeId ? getThemeDef(e.unlockThemeId) : undefined;
                const frame = e.unlockFrameId ? getProfileFrameDef(e.unlockFrameId) : undefined;
                const crest = e.unlockCrestId ? getHeaderCrestDef(e.unlockCrestId) : undefined;
                const weather = e.unlockWeatherId ? getIslandWeatherDef(e.unlockWeatherId) : undefined;
                if (!ab && !gear && !theme && !frame && !crest && !weather) return null;

                return (
                  <div className="space-y-2">
                    {ab && (
                      <div className="rounded-xl border border-amber-400/45 bg-amber-500/12 p-3">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                          Spiel-Fähigkeit
                        </div>
                        <div className="mt-0.5 text-xs font-extrabold text-white">{ab.name}</div>
                        <p className="mt-0.5 text-[11px] text-amber-100/85">{ab.tagline}</p>
                      </div>
                    )}
                    {gear && (
                      <div className="rounded-xl border border-rose-400/40 bg-rose-500/12 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300">
                              Ritter-Ausrüstung
                            </div>
                            <div className="mt-0.5 text-xs font-extrabold text-white">
                              {gear.name}
                            </div>
                          </div>
                          {selectedUnlocked && (
                            <button
                              type="button"
                              onClick={() => equipKnightGear(gear.slot, gear.id)}
                              className="rounded-lg bg-amber-400 px-2.5 py-1 text-[10px] font-extrabold text-slate-950 hover:bg-amber-300"
                            >
                              Ausrüsten
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                    {theme && (
                      <div className="rounded-xl border border-purple-400/40 bg-purple-500/12 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-purple-300">
                              UI-Theme Upgrade
                            </div>
                            <div className="mt-0.5 text-xs font-extrabold text-white">
                              {theme.name}
                            </div>
                          </div>
                          {selectedUnlocked && (
                            <button
                              type="button"
                              onClick={() => setThemeMode(theme.id)}
                              className="rounded-lg bg-purple-400 px-2.5 py-1 text-[10px] font-extrabold text-slate-950 hover:bg-purple-300"
                            >
                              {themeMode === theme.id ? 'Aktiv ✓' : 'Aktivieren'}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                    {frame && (
                      <div className="rounded-xl border border-sky-400/40 bg-sky-500/12 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                              Animierter Profil-Rahmen
                            </div>
                            <div className="mt-0.5 text-xs font-extrabold text-white">
                              {frame.name}
                            </div>
                          </div>
                          {selectedUnlocked && (
                            <button
                              type="button"
                              onClick={() => setProfileFrame(frame.id)}
                              className="rounded-lg bg-sky-400 px-2.5 py-1 text-[10px] font-extrabold text-slate-950 hover:bg-sky-300"
                            >
                              {activeFrame === frame.id ? 'Aktiv ✓' : 'Aktivieren'}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                    {crest && (
                      <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <HeaderCrestBadge crestId={crest.id} size="sm" />
                            <div>
                              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                                Header-Wappen
                              </div>
                              <div className="text-xs font-extrabold text-white">{crest.name}</div>
                            </div>
                          </div>
                          {selectedUnlocked && (
                            <button
                              type="button"
                              onClick={() => setHeaderCrest(crest.id)}
                              className="rounded-lg bg-amber-400 px-2.5 py-1 text-[10px] font-extrabold text-slate-950 hover:bg-amber-300"
                            >
                              {activeCrest === crest.id ? 'Aktiv ✓' : 'Aktivieren'}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                    {weather && (
                      <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                              Insel-Wetter &amp; Beleuchtung
                            </div>
                            <div className="mt-0.5 text-xs font-extrabold text-white">
                              {weather.name}
                            </div>
                          </div>
                          {selectedUnlocked && (
                            <button
                              type="button"
                              onClick={() => setIslandWeather(weather.id)}
                              className="rounded-lg bg-emerald-400 px-2.5 py-1 text-[10px] font-extrabold text-slate-950 hover:bg-emerald-300"
                            >
                              {activeWeather === weather.id ? 'Aktiv ✓' : 'Aktivieren'}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {selectedNode.realLifeHabit && (
                <div className="rounded-xl border border-teal-400/35 bg-teal-500/10 p-3">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-teal-300">
                    <HeartHandshake className="h-3.5 w-3.5" />
                    <span>Reallife-Gewohnheit</span>
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-teal-100">
                    {selectedNode.realLifeHabit}
                  </div>
                </div>
              )}

              {selectedNode.requiresAny.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Voraussetzung (mind. 1 Knoten nötig)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedNode.requiresAny.map((reqId) => {
                      const req = SKILL_TREE_NODES.find((n) => n.id === reqId);
                      const ok = unlockedSet.has(reqId);
                      return (
                        <button
                          key={reqId}
                          type="button"
                          onClick={() => setSelectedNodeId(reqId)}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                            ok
                              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                              : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400/50'
                          }`}
                        >
                          {ok ? '✓ ' : ''}
                          {req?.name ?? reqId}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {!selectedUnlocked && (
                <div className="space-y-2.5 border-t border-slate-800 pt-3">
                  {!selectedReachable && (
                    <div className="flex items-center gap-1.5 rounded-lg bg-slate-900/90 px-3 py-2 text-xs text-slate-400">
                      <Lock className="h-4 w-4 shrink-0" />
                      <span>Schalte zuerst einen verbundenen Vorgänger-Knoten frei.</span>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={
                      !selectedReachable || bonuses.availableSkillPoints < selectedNode.spCost
                    }
                    onClick={() => unlockSkillNode(selectedNode.id)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-400 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>
                      Mit {selectedNode.spCost} Skillpoint{selectedNode.spCost === 1 ? '' : 's'} freischalten
                    </span>
                  </button>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-[11px] leading-relaxed text-slate-400">
                    <strong className="text-sky-300">SP-Disziplin:</strong> Skills lassen sich nur mit{' '}
                    <strong className="text-white">Skillpoints</strong> freischalten (nicht mit Münzen kaufbar). Nächster Level-SP in{' '}
                    <strong className="font-mono-code text-amber-200">{xpToNextSp} XP</strong> — oder durch{' '}
                    <em>Prüfungsreif</em> &amp; <em>Prüfung bestanden</em> auf den Fach-Meilenstein-Karten sowie legendäre Achievements.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1b: Fähigkeiten & Visuelle UI-Upgrades */}
      {subTab === 'unlocks' && (
        <div className="space-y-6">
          {/* 1. Spiel-Fähigkeiten */}
          <div className="rounded-3xl border border-amber-400/35 bg-[#121a2d] p-5 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-rpg text-lg font-bold text-amber-100">
                  Spiel-Fähigkeiten ({bonuses.unlockedAbilityIds.length}/{KNIGHT_ABILITIES.length})
                </h2>
                <p className="text-xs text-slate-300">
                  Über den Skilltree freigeschaltete Ritter-Fähigkeiten — direkt sichtbar im Profil und einsatzbereit für die Abenteuer-Gilde.
                </p>
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {KNIGHT_ABILITIES.map((ab) => {
                const isUnlocked = bonuses.unlockedAbilityIds.includes(ab.id);
                return (
                  <div
                    key={ab.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 ${
                      isUnlocked
                        ? 'border-emerald-400/50 bg-emerald-950/20'
                        : 'border-slate-800 bg-slate-950/50 opacity-85'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase"
                          style={{
                            backgroundColor: `${ab.accentColor}22`,
                            color: ab.accentColor,
                          }}
                        >
                          {ab.shortLabel}
                        </span>
                        <span className="text-[11px] font-bold text-emerald-300">
                          {isUnlocked ? 'Aktiv ✓' : 'Gesperrt'}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-sm font-extrabold text-white">
                        {ab.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-300">{ab.description}</p>
                      <p className="mt-2 rounded-lg bg-black/25 px-2.5 py-1.5 text-[11px] text-amber-200/90">
                        {ab.gameUseHint}
                      </p>
                    </div>
                    {!isUnlocked && (
                      <button
                        type="button"
                        onClick={() => jumpToSkillNode(ab.requiredSkillId)}
                        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/20"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Knoten «{ab.requiredSkillName}» zeigen →</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. UI-Themes */}
          <div className="rounded-3xl border border-purple-400/35 bg-[#121a2d] p-5 shadow-xl">
            <h2 className="font-rpg text-lg font-bold text-amber-100">
              UI-Themes ({bonuses.unlockedThemeIds.length}/{UI_THEME_CATALOG.length})
            </h2>
            <p className="text-xs text-slate-300">
              Schalte über den Skilltree exklusive Farb-Atmosphären für dein gesamtes Cockpit frei.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {UI_THEME_CATALOG.map((th) => {
                const isUnlocked = bonuses.unlockedThemeIds.includes(th.id);
                const isActive = themeMode === th.id;
                return (
                  <div
                    key={th.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 ${
                      isActive
                        ? 'border-amber-400 bg-amber-500/15'
                        : isUnlocked
                        ? 'border-slate-700 bg-slate-900/70'
                        : 'border-slate-800 bg-slate-950/50 opacity-80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-extrabold text-white">
                          {th.name}
                        </span>
                        <span className="flex items-center gap-1">
                          {th.swatches.map((hex, i) => (
                            <span
                              key={i}
                              className="h-3.5 w-3.5 rounded-full border border-white/30"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300">{th.tagline}</p>
                    </div>
                    <div className="mt-3">
                      {isActive ? (
                        <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-center text-xs font-extrabold text-emerald-200">
                          Aktiv ✓
                        </div>
                      ) : isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => setThemeMode(th.id)}
                          className="game-btn-gold w-full rounded-xl py-2 text-xs font-extrabold"
                        >
                          Theme aktivieren
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => th.requiredSkillId && jumpToSkillNode(th.requiredSkillId)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-black/30 py-2 text-xs font-bold text-slate-300 hover:border-amber-400/50"
                        >
                          <Lock className="h-3.5 w-3.5 text-amber-400" />
                          <span>Knoten «{th.requiredSkillName}» →</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Animierte Profil-Rahmen & 4. Header-Wappen */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-3xl border border-sky-400/35 bg-[#121a2d] p-5 shadow-xl">
              <h2 className="font-rpg text-lg font-bold text-amber-100">
                Animierte Profil-Rahmen ({bonuses.unlockedFrameIds.length}/
                {PROFILE_FRAME_CATALOG.length})
              </h2>
              <p className="text-xs text-slate-300">
                Veredelt dein Ritter-Profil in der Rüstkammer und dein Medaillon im Header.
              </p>
              <div className="mt-4 space-y-2.5">
                {PROFILE_FRAME_CATALOG.map((fr) => {
                  const isUnlocked = bonuses.unlockedFrameIds.includes(fr.id);
                  const isActive = activeFrame === fr.id;
                  return (
                    <div
                      key={fr.id}
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 profile-frame-${fr.id} ${
                        isActive ? 'bg-amber-500/12' : 'bg-slate-950/60'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-extrabold text-white">{fr.name}</div>
                        <div className="text-[11px] text-slate-300">{fr.tagline}</div>
                      </div>
                      {isActive ? (
                        <span className="shrink-0 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-extrabold text-emerald-200">
                          Aktiv ✓
                        </span>
                      ) : isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => setProfileFrame(fr.id)}
                          className="shrink-0 rounded-lg bg-amber-400 px-3 py-1.5 text-[11px] font-extrabold text-slate-950 hover:bg-amber-300"
                        >
                          Wählen
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fr.requiredSkillId && jumpToSkillNode(fr.requiredSkillId)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-black/40 px-2.5 py-1.5 text-[11px] font-bold text-slate-300 hover:border-amber-400/50"
                        >
                          <Lock className="h-3 w-3 text-amber-400" />
                          <span>{fr.requiredSkillName}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-amber-400/35 bg-[#121a2d] p-5 shadow-xl">
              <h2 className="font-rpg text-lg font-bold text-amber-100">
                Header-Wappen ({bonuses.unlockedCrestIds.length}/{HEADER_CREST_CATALOG.length})
              </h2>
              <p className="text-xs text-slate-300">
                Zeigt dein freigeschaltetes Wappen dauerhaft neben dem LernAtlas-Titel im Header.
              </p>
              <div className="mt-4 space-y-2.5">
                {HEADER_CREST_CATALOG.map((cr) => {
                  const isUnlocked = bonuses.unlockedCrestIds.includes(cr.id);
                  const isActive = activeCrest === cr.id;
                  return (
                    <div
                      key={cr.id}
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                        isActive
                          ? 'border-amber-400 bg-amber-500/12'
                          : 'border-slate-800 bg-slate-950/60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <HeaderCrestBadge crestId={cr.id} size="md" />
                        <div>
                          <div className="text-xs font-extrabold text-white">{cr.name}</div>
                          <div className="text-[11px] text-slate-300">{cr.tagline}</div>
                        </div>
                      </div>
                      {isActive ? (
                        <span className="shrink-0 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-extrabold text-emerald-200">
                          Aktiv ✓
                        </span>
                      ) : isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => setHeaderCrest(cr.id)}
                          className="shrink-0 rounded-lg bg-amber-400 px-3 py-1.5 text-[11px] font-extrabold text-slate-950 hover:bg-amber-300"
                        >
                          Wählen
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => cr.requiredSkillId && jumpToSkillNode(cr.requiredSkillId)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-black/40 px-2.5 py-1.5 text-[11px] font-bold text-slate-300 hover:border-amber-400/50"
                        >
                          <Lock className="h-3 w-3 text-amber-400" />
                          <span>{cr.requiredSkillName}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 5. Insel-Wetter & Beleuchtung */}
          <div className="rounded-3xl border border-emerald-400/35 bg-[#121a2d] p-5 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-rpg text-lg font-bold text-amber-100">
                  Insel-Wetter &amp; Beleuchtung ({bonuses.unlockedWeatherIds.length}/
                  {ISLAND_WEATHER_CATALOG.length})
                </h2>
                <p className="text-xs text-slate-300">
                  Verwandle die Stimmung deiner 2D-Lern-Insel mit Polarlichtern, Abendgold, Glühwürmchen oder Sternschnuppen.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenWorld}
                className="rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
              >
                Auf der Lern-Insel ansehen →
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {ISLAND_WEATHER_CATALOG.map((w) => {
                const isUnlocked = bonuses.unlockedWeatherIds.includes(w.id);
                const isActive = activeWeather === w.id;
                return (
                  <div
                    key={w.id}
                    className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                      isActive
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-slate-800 bg-slate-950/60'
                    }`}
                  >
                    <div>
                      <div
                        className={`mb-2.5 h-10 w-full rounded-xl bg-gradient-to-r ${w.previewGradient}`}
                      />
                      <div className="text-xs font-extrabold text-white">{w.name}</div>
                      <p className="mt-1 text-[11px] text-slate-300">{w.tagline}</p>
                    </div>
                    <div className="mt-3">
                      {isActive ? (
                        <div className="rounded-lg bg-emerald-500/20 py-1.5 text-center text-[11px] font-extrabold text-emerald-200">
                          Aktiv ✓
                        </div>
                      ) : isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => setIslandWeather(w.id)}
                          className="w-full rounded-lg bg-amber-400 py-1.5 text-[11px] font-extrabold text-slate-950 hover:bg-amber-300"
                        >
                          Aktivieren
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => w.requiredSkillId && jumpToSkillNode(w.requiredSkillId)}
                          className="flex w-full items-center justify-center gap-1 rounded-lg border border-slate-700 bg-black/40 py-1.5 text-[11px] font-bold text-slate-300 hover:border-amber-400/50"
                        >
                          <Lock className="h-3 w-3 text-amber-400" />
                          <span>{w.requiredSkillName}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Achievements */}
      {subTab === 'achievements' && (
        <div className="space-y-4">
          {/* Distinction Banner: Achievements vs. Fach-Meilensteine */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
            <div className="flex items-center gap-2.5">
              <Award className="h-5 w-5 shrink-0 text-amber-300" />
              <span>
                <strong>Achievements sind Abzeichen &amp; Erfolge:</strong> Deine visuellen{' '}
                <strong className="text-white">Fach-Meilensteine mit Zeitstrahl bis zur Prüfung</strong>{' '}
                findest du pro Fach direkt unter <em>Meilensteine &amp; Reife</em>.
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenTracker}
              className="flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-400/20 px-3 py-1.5 font-bold text-amber-100 hover:bg-amber-400/30"
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>Zu den Fach-Meilenstein-Karten →</span>
            </button>
          </div>

          {/* Abzeichen-Vitrine (Rarity Summary) */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(
              [
                { key: 'bronze', label: 'Bronze-Abzeichen', cls: 'border-amber-700/40 bg-amber-950/20 text-amber-200' },
                { key: 'silver', label: 'Silber-Abzeichen', cls: 'border-slate-500/40 bg-slate-800/40 text-slate-200' },
                { key: 'gold', label: 'Gold-Abzeichen', cls: 'border-amber-400/45 bg-amber-500/15 text-amber-200' },
                { key: 'legendary', label: 'Legendär (+1 SP)', cls: 'border-purple-400/50 bg-purple-500/15 text-purple-200' },
              ] as const
            ).map((r) => (
              <div key={r.key} className={`rounded-2xl border px-3.5 py-2.5 ${r.cls}`}>
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-85">
                  {r.label}
                </div>
                <div className="mt-0.5 font-mono-code text-lg font-bold">
                  {rarityCounts[r.key].done} / {rarityCounts[r.key].total}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'Alle',
                  'Studium & Struktur',
                  'GRINDE & Mindmaps',
                  'Gedächtnis & Arena',
                  'Bibel & Bücher',
                  'Prüfungen & Welt',
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setAchievementCat(cat)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    achievementCat === cat
                      ? 'bg-amber-400 text-slate-950'
                      : 'border border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            {claimableCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200">
                <Gift className="h-3.5 w-3.5" />
                <span>{claimableCount} Abzeichen abholbereit!</span>
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAchievements.map((ach) => {
              const rStyle = RARITY_STYLES[ach.def.rarity];
              return (
                <div
                  key={ach.def.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                    ach.claimable
                      ? 'border-amber-400 bg-[#1a2540] shadow-lg shadow-amber-950/30'
                      : ach.claimed
                      ? 'border-emerald-500/40 bg-emerald-950/15'
                      : `${rStyle.borderCls} bg-[#121a2d]`
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${rStyle.badgeCls}`}>
                          {rStyle.label}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400">
                          {ach.def.category}
                        </span>
                      </div>
                      <span className="font-mono-code text-xs font-bold text-slate-300">
                        {ach.current}/{ach.target}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-white">{ach.def.title}</h3>
                    <p className="mt-1 text-xs text-slate-400">{ach.def.description}</p>

                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all ${
                          ach.completed ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                        style={{ width: `${ach.progressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono-code text-[11px] font-bold">
                      <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-200">
                        +{ach.def.rewardCoins} Münzen
                      </span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">
                        +{ach.def.rewardXp} XP
                      </span>
                      {(ach.def.rewardWisdomSparks ?? 0) > 0 && (
                        <span className="rounded bg-teal-500/20 px-2 py-0.5 text-teal-200">
                          +{ach.def.rewardWisdomSparks} ✨
                        </span>
                      )}
                      {ach.def.rewardSp > 0 && (
                        <span className="rounded bg-purple-500/25 px-2 py-0.5 text-purple-200">
                          +{ach.def.rewardSp} SP
                        </span>
                      )}
                    </div>

                    {ach.claimed ? (
                      <div className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-xs font-bold text-emerald-200">
                        <Check className="h-4 w-4" />
                        <span>Abzeichen erhalten</span>
                      </div>
                    ) : ach.claimable ? (
                      <button
                        type="button"
                        onClick={() => claimAchievement(ach.def.id)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 py-2 text-xs font-bold text-slate-950 shadow hover:brightness-110"
                      >
                        <Gift className="h-4 w-4" />
                        <span>Achievement abholen!</span>
                      </button>
                    ) : (
                      <div className="rounded-xl border border-slate-800 bg-slate-900/60 py-2 text-center text-[11px] text-slate-500">
                        Noch {ach.target - ach.current} bis zum Erfolg
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Active Bonuses & Economy Balance */}
      {subTab === 'effects' && (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Active Bonuses with Hard Caps */}
            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-3">
              {[
                { label: 'Globale XP', val: `+${bonuses.globalXpPct}%`, cap: `max. ${RPG_BONUS_CAPS.globalXpPct}%`, color: 'text-amber-300' },
                { label: 'Globale Münzen', val: `+${bonuses.globalCoinsPct}%`, cap: `max. ${RPG_BONUS_CAPS.globalCoinsPct}%`, color: 'text-amber-200' },
                { label: 'Workflow & GRINDE', val: `+${bonuses.workflowCoinsPct}% Münzen`, cap: `max. ${RPG_BONUS_CAPS.categoryCoinsPct}%`, color: 'text-sky-300' },
                { label: 'Pendenzen', val: `+${bonuses.pendenzCoinsPct}% Münzen`, cap: `max. ${RPG_BONUS_CAPS.categoryCoinsPct}%`, color: 'text-orange-300' },
                { label: 'Bosskämpfe', val: `+${bonuses.bossCoinsPct}% Münzen`, cap: `max. ${RPG_BONUS_CAPS.categoryCoinsPct}%`, color: 'text-rose-300' },
                { label: 'Curveballs', val: `+${bonuses.curveballCoinsPct}% Münzen`, cap: `max. ${RPG_BONUS_CAPS.categoryCoinsPct}%`, color: 'text-sky-200' },
                { label: 'Bibel, Buch & SR', val: `+${bonuses.memoryCoinsPct}% Münzen`, cap: `max. ${RPG_BONUS_CAPS.categoryCoinsPct}%`, color: 'text-emerald-300' },
                { label: 'Achievements', val: `+${bonuses.achievementCoinsPct}% Münzen`, cap: `max. ${RPG_BONUS_CAPS.categoryCoinsPct}%`, color: 'text-yellow-300' },
                { label: 'Boss-Zeitbonus', val: `+${bonuses.bossExtraSeconds} Sek.`, cap: `max. ${RPG_BONUS_CAPS.bossExtraSeconds}s`, color: 'text-rose-200' },
                { label: '50/50 Boss-Joker', val: `${bonuses.bossFiftyFiftyCharges}× pro Fight`, cap: `max. ${RPG_BONUS_CAPS.bossFiftyFiftyCharges}×`, color: 'text-purple-300' },
                { label: 'Insel-Shop Rabatt', val: `-${bonuses.worldDiscountPct}%`, cap: `max. ${RPG_BONUS_CAPS.worldDiscountPct}%`, color: 'text-emerald-200' },
                { label: 'Real-Life Shop Rabatt', val: `-${bonuses.realLifeDiscountPct}%`, cap: `max. ${RPG_BONUS_CAPS.realLifeDiscountPct}%`, color: 'text-amber-300' },
                { label: 'Überraschungs-Glück', val: `+${bonuses.surpriseLuckPct}%`, cap: `max. ${RPG_BONUS_CAPS.surpriseLuckPct}%`, color: 'text-teal-300' },
                { label: 'Kritische Treffer', val: `${8 + bonuses.critChancePct}% Chance`, cap: `max. ${8 + RPG_BONUS_CAPS.critChancePct}%`, color: 'text-fuchsia-300' },
                { label: 'Fokus-Sprint XP', val: `+${bonuses.focusXpPct}%`, cap: `max. ${RPG_BONUS_CAPS.focusXpPct}%`, color: 'text-violet-300' },
                { label: 'Boss-Combo-Schild', val: `${bonuses.bossComboShield}× pro Fight`, cap: `max. ${RPG_BONUS_CAPS.bossComboShield}×`, color: 'text-sky-300' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-800 bg-[#121a2d] p-4"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <span>{stat.label}</span>
                    <span className="font-mono-code text-[10px] text-slate-500">{stat.cap}</span>
                  </div>
                  <div className={`mt-1 font-mono-code text-xl font-bold ${stat.color}`}>
                    {stat.val}
                  </div>
                </div>
              ))}
            </div>

            {/* Shop CTA */}
            <div className="flex flex-col justify-between rounded-2xl border border-emerald-400/35 bg-gradient-to-b from-emerald-950/30 to-[#121a2d] p-5 lg:col-span-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  <Trees className="h-4 w-4" />
                  <span>Shops, Insel &amp; Real-Life</span>
                </div>
                <h3 className="font-display text-lg font-bold text-white">
                  Münzen &amp; Weisheits-Funken einsetzen
                </h3>
                <p className="text-xs leading-relaxed text-slate-300">
                  Baue die 8 Insel-Bauwerke aus oder hole dir im Real-Life Shop verdiente Pässe (Gaming, Snacks, Ausgleich).
                </p>
                <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold text-amber-200">
                  <strong>{shopAffinity.perkTitle}:</strong> {shopAffinity.bonusDesc}
                </div>
                <div className="inline-block rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 font-mono-code text-xs font-bold text-emerald-200">
                  -{bonuses.worldDiscountPct}% Insel · -{bonuses.realLifeDiscountPct}% Real-Life
                </div>
              </div>

              <div className="mt-5 space-y-2">
                {onOpenShop && (
                  <button
                    type="button"
                    onClick={onOpenShop}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 py-2.5 text-xs font-bold text-slate-950 hover:brightness-110"
                  >
                    <Gift className="h-4 w-4" />
                    <span>Zum Real-Life Shop</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenWorld}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                >
                  <Trees className="h-4 w-4" />
                  <span>Zur Lern-Insel (Meine Welt)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Escalating XP Curve & Studium vs. Bibel/Bücher Balance */}
          <div className="grid gap-5 md:grid-cols-2">
            {/* XP Curve & SP Progression */}
            <div className="rounded-2xl border border-sky-400/30 bg-[#121a2d] p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                <Sparkles className="h-4 w-4" />
                <span>Steigende XP-Kurve &amp; Skillpoints</span>
              </div>
              <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                Level {levelInfo.level} · {levelInfo.rankTitle}
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                Jeder neue Skillpoint durch Level-Ups benötigt spürbar mehr XP als der vorherige — so bleiben Skills ein echtes Langzeit-Ziel.
              </p>

              <div className="mt-3 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Fortschritt bis Lv.{levelInfo.level + 1} (+1 SP)</span>
                  <span className="font-mono-code font-bold text-amber-200">
                    {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-300"
                    style={{ width: `${levelInfo.progressPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                {[0, 1, 2].map((offset) => {
                  const targetLv = levelInfo.level + offset;
                  return (
                    <div
                      key={targetLv}
                      className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5"
                    >
                      <div className="text-[10px] font-semibold text-slate-400">
                        Lv.{targetLv} → Lv.{targetLv + 1}
                      </div>
                      <div className="mt-0.5 font-mono-code text-xs font-bold text-sky-200">
                        {getXpRequiredForLevelStep(targetLv)} XP
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Studium vs Bibel & Bücher Balance */}
            <div className="rounded-2xl border border-teal-400/30 bg-[#121a2d] p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-300">
                <Flame className="h-4 w-4" />
                <span>Balance: Studium vs. Bibel &amp; Bücher</span>
              </div>
              <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                Fair abgestimmt &amp; gegenseitig verstärkend
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                  <span>
                    <strong className="text-amber-200">Studium (100% Haupt-XP &amp; Münzen):</strong>{' '}
                    Der anspruchsvollste Brocken bringt am meisten Basis-XP, Münzen und SP über Fach-Meilensteine.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-teal-400" />
                  <span>
                    <strong className="text-teal-200">Bibel &amp; Bücher (~65% XP + ✨ Weisheits-Funken):</strong>{' '}
                    Exklusive Funken schalten <em>Garten der Stille</em>, <em>Ollies Baumhaus</em> &amp; <em>Weisheits-Laterne</em> frei.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                  <span>
                    <strong className="text-emerald-200">Tages-Harmonie (+8% Studiums-XP):</strong>{' '}
                    {bonuses.harmonyBoostActive
                      ? 'Heute AKTIV! Jede Studiums-Aktion gibt heute +8% Bonus-XP.'
                      : 'Noch inaktiv — 1 Bibelvers oder Buch-Fact heute schaltet +8% Studiums-XP frei.'}
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
