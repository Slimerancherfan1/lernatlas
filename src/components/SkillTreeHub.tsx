import React, { useMemo, useState } from 'react';
import {
  Award,
  BookMarked,
  Check,
  CheckCircle2,
  Coins,
  Compass,
  Crown,
  Gift,
  HeartHandshake,
  List,
  Lock,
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
import {
  computeActiveRpgBonuses,
  evaluateMilestones,
  HERO_CLASSES,
  MilestoneCategory,
  SKILL_BRANCHES,
  SKILL_TREE_NODES,
  SkillBranchId,
  SkillNodeDef,
} from '../data/rpgSystem';
import { useLearningStore } from '../store/useLearningStore';
import { FocusRealm, HeroClassId } from '../types/learning';

interface SkillTreeHubProps {
  focusRealm?: FocusRealm;
  onOpenWorld: () => void;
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

export const SkillTreeHub: React.FC<SkillTreeHubProps> = ({
  focusRealm = 'both',
  onOpenWorld,
}) => {
  const { state, allTopics, selectHeroClass, unlockSkillNode, claimMilestone } =
    useLearningStore();

  const [subTab, setSubTab] = useState<'tree' | 'milestones' | 'effects'>('tree');
  const [branchFilter, setBranchFilter] = useState<'all' | SkillBranchId>('all');
  const [onlyUnlockable, setOnlyUnlockable] = useState(false);
  const [listMode, setListMode] = useState(false);
  const [svgZoom, setSvgZoom] = useState(1);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('core-awakening');
  const [showClassPicker, setShowClassPicker] = useState(false);
  const [milestoneCat, setMilestoneCat] = useState<'Alle' | MilestoneCategory>('Alle');

  const bonuses = useMemo(() => computeActiveRpgBonuses(state.profile), [state.profile]);
  const evaluatedMilestones = useMemo(
    () => evaluateMilestones(state, allTopics),
    [state, allTopics]
  );

  const claimableCount = evaluatedMilestones.filter((m) => m.claimable).length;
  const completedMilestoneCount = evaluatedMilestones.filter((m) => m.completed).length;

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
    return true;
  });

  const filteredMilestones = evaluatedMilestones.filter(
    (m) => milestoneCat === 'Alle' || m.def.category === milestoneCat
  );

  const selectedUnlocked = unlockedSet.has(selectedNode.id);
  const selectedReachable = isNodeUnlockable(selectedNode);

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-4 sm:p-6">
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
                  : 'Jede Klasse verstärkt deinen Spielstil — schalte im riesigen Skilltree-Netz App- & Reallife-Upgrades frei.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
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

        {/* Class Picker (shown automatically until picked, or toggled) */}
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
              <strong>Auch für Bibelverse &amp; Bücher:</strong> Der Ast{' '}
              <strong className="text-emerald-300">Gedächtnis &amp; Spaced Rep</strong> (+Münzen bei Versen &amp; Büchern),{' '}
              <strong className="text-teal-300">Reallife-Meisterschaft</strong> und die neuen{' '}
              <strong className="text-sky-200">Bibel &amp; Bücher-Meilensteine</strong> zahlen direkt auf dein persönliches Wachstum ein.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubTab('milestones');
              setMilestoneCat('Bibel & Bücher');
            }}
            className="rounded-lg border border-sky-400/40 bg-sky-500/20 px-3 py-1 font-bold text-sky-100 hover:bg-sky-500/30"
          >
            Bibel &amp; Bücher-Meilensteine →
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
            onClick={() => setSubTab('milestones')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              subTab === 'milestones'
                ? 'border border-amber-400/50 bg-amber-500/15 text-amber-200'
                : 'border border-slate-800 bg-[#121a2d] text-slate-300 hover:text-white'
            }`}
          >
            <Award className="h-4 w-4" />
            <span>Meilensteine ({completedMilestoneCount}/{evaluatedMilestones.length})</span>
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
            <span>Aktive Boni &amp; Insel-Shop</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenWorld}
          className="flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
        >
          <Trees className="h-4 w-4" />
          <span>Zur Lern-Insel (Shop)</span>
        </button>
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
                                    <span className="font-mono-code text-[10px] text-amber-300">
                                      {unlocked ? 'Aktiv ✓' : `${n.spCost} SP / ${n.coinCost}M`}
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
                <div className="overflow-auto rounded-2xl bg-[#070d1a]">
                  <svg
                    viewBox="-30 -30 1340 1100"
                    style={{ width: `${Math.round(svgZoom * 100)}%`, minWidth: '640px' }}
                    className="mx-auto block h-auto select-none"
                  >
                    <defs>
                      <radialGradient id="skillCoreBg" cx="50%" cy="50%" r="55%">
                        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.16" />
                        <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.07" />
                        <stop offset="100%" stopColor="#070d1a" stopOpacity="0" />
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

                    {/* Constellation Stars */}
                    {[
                      [120, 140], [260, 90], [990, 120], [1140, 260],
                      [150, 860], [1080, 880], [520, 70], [790, 960],
                    ].map(([sx, sy], idx) => (
                      <circle
                        key={`star-${idx}`}
                        cx={sx}
                        cy={sy}
                        r={1.8}
                        fill="#bae6fd"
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
                        stroke="#1e293b"
                        strokeDasharray="4 6"
                        strokeWidth="1"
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
                                ? '#7dd3fc'
                                : '#334155'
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
                      const inFilter =
                        (branchFilter === 'all' ||
                          node.branch === branchFilter ||
                          node.branch === 'core') &&
                        (!onlyUnlockable || reachable || unlocked);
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
                            fill={unlocked ? color : reachable ? '#1e293b' : '#0f172a'}
                            stroke={unlocked ? '#ffffff' : reachable ? color : '#475569'}
                            strokeWidth={unlocked ? 2.5 : 1.8}
                            filter={unlocked ? 'url(#skillGlow)' : undefined}
                          />
                          {node.realLifeHabit && (
                            <circle cx={r - 3} cy={-r + 3} r={5} fill="#2dd4bf" stroke="#070d1a" />
                          )}
                          <text
                            y={4}
                            textAnchor="middle"
                            fontSize={node.tier === 0 ? '12' : '10'}
                            fontWeight="800"
                            fill={unlocked ? '#0f172a' : '#e2e8f0'}
                          >
                            {node.tier === 0 ? '★' : unlocked ? '✓' : `T${node.tier}`}
                          </text>
                          <text
                            y={r + 14}
                            textAnchor="middle"
                            fontSize="9.5"
                            fontWeight={unlocked || isSel ? '700' : '500'}
                            fill={unlocked ? '#f8fafc' : reachable ? '#bae6fd' : '#94a3b8'}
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

            {/* Node Inspector */}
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
                <div className="space-y-2 border-t border-slate-800 pt-3">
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
                    onClick={() => unlockSkillNode(selectedNode.id, 'sp')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-400 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Mit {selectedNode.spCost} Skillpoint freischalten</span>
                  </button>

                  <button
                    type="button"
                    disabled={
                      !selectedReachable || (state.profile.coins ?? 0) < selectedNode.coinCost
                    }
                    onClick={() => unlockSkillNode(selectedNode.id, 'coins')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Coins className="h-4 w-4" />
                    <span>Mit {selectedNode.coinCost} Münzen freischalten</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 24 Milestones */}
      {subTab === 'milestones' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'Alle',
                  'Fundament',
                  'GRINDE',
                  'Spaced Rep',
                  'Curveballs & Auswendig',
                  'Bosskämpfe',
                  'Bibel & Bücher',
                  'Welt & Klasse',
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMilestoneCat(cat)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    milestoneCat === cat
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
                <span>{claimableCount} Belohnung(en) abholbereit!</span>
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMilestones.map((m) => (
              <div
                key={m.def.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                  m.claimable
                    ? 'border-amber-400 bg-[#1a2540] shadow-lg shadow-amber-950/30'
                    : m.claimed
                    ? 'border-emerald-500/40 bg-emerald-950/15'
                    : 'border-slate-800 bg-[#121a2d]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                      {m.def.category}
                    </span>
                    <span className="font-mono-code text-xs font-bold text-slate-300">
                      {m.current}/{m.target}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-white">{m.def.title}</h3>
                  <p className="mt-1 text-xs text-slate-400">{m.def.description}</p>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${
                        m.completed ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${m.progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-code font-bold">
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-200">
                      +{m.def.rewardCoins} Münzen
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">
                      +{m.def.rewardXp} XP
                    </span>
                    <span className="rounded bg-sky-500/15 px-2 py-0.5 text-sky-200">
                      +{m.def.rewardSp} SP
                    </span>
                  </div>

                  {m.claimed ? (
                    <div className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-xs font-bold text-emerald-200">
                      <Check className="h-4 w-4" />
                      <span>Abgeholt</span>
                    </div>
                  ) : m.claimable ? (
                    <button
                      type="button"
                      onClick={() => claimMilestone(m.def.id)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 py-2 text-xs font-bold text-slate-950 shadow hover:brightness-110"
                    >
                      <Gift className="h-4 w-4" />
                      <span>Belohnung abholen!</span>
                    </button>
                  ) : (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 py-2 text-center text-[11px] text-slate-500">
                      Noch {m.target - m.current} bis zum Meilenstein
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Active Bonuses & Shop Link */}
      {subTab === 'effects' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-3">
            {[
              { label: 'Globale XP', val: `+${bonuses.globalXpPct}%`, color: 'text-amber-300' },
              { label: 'Globale Münzen', val: `+${bonuses.globalCoinsPct}%`, color: 'text-amber-200' },
              { label: 'Workflow & GRINDE', val: `+${bonuses.workflowCoinsPct}% Münzen`, color: 'text-sky-300' },
              { label: 'Pendenzen', val: `+${bonuses.pendenzCoinsPct}% Münzen`, color: 'text-orange-300' },
              { label: 'Bosskämpfe', val: `+${bonuses.bossCoinsPct}% Münzen`, color: 'text-rose-300' },
              { label: 'Curveballs', val: `+${bonuses.curveballCoinsPct}% Münzen`, color: 'text-sky-200' },
              { label: 'Spaced Rep & Verse', val: `+${bonuses.memoryCoinsPct}% Münzen`, color: 'text-emerald-300' },
              { label: 'Meilensteine', val: `+${bonuses.milestoneCoinsPct}% Münzen`, color: 'text-yellow-300' },
              { label: 'Boss-Zeitbonus', val: `+${bonuses.bossExtraSeconds} Sek.`, color: 'text-rose-200' },
              { label: '50/50 Boss-Joker', val: `${bonuses.bossFiftyFiftyCharges}× pro Fight`, color: 'text-purple-300' },
              { label: 'Insel-Shop Rabatt', val: `-${bonuses.worldDiscountPct}%`, color: 'text-emerald-200' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-800 bg-[#121a2d] p-4"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {stat.label}
                </div>
                <div className={`mt-1 font-mono-code text-xl font-bold ${stat.color}`}>
                  {stat.val}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-emerald-400/35 bg-gradient-to-b from-emerald-950/30 to-[#121a2d] p-5 lg:col-span-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <Trees className="h-4 w-4" />
                <span>Insel-Shop &amp; Bauwerke</span>
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                Verdiente Münzen einsetzen
              </h3>
              <p className="text-xs leading-relaxed text-slate-300">
                Baue deine 2D-Lerninsel mit deinen verdienten Münzen aus. Dein aktueller Rabatt aus dem Skilltree:
              </p>
              <div className="inline-block rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 font-mono-code text-sm font-bold text-emerald-200">
                {bonuses.worldDiscountPct}% Bau-Rabatt aktiv
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenWorld}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              <Trees className="h-4 w-4" />
              <span>Zum Insel-Shop (Meine Welt)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
