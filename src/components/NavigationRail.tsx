import React from 'react';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  CalendarClock,
  Compass,
  Crown,
  Gauge,
  Gift,
  GraduationCap,
  Map,
  Network,
  Plus,
  Sparkles,
  Swords,
  Trees,
  Trophy,
  Zap,
} from 'lucide-react';
import { computeIslandFarmBonuses } from '../data/islandFarm';
import { CHEST_TARGET_ACTIONS, getDailyDirectBounty } from '../data/realLifeShop';
import { computeActiveRpgBonuses, evaluateAchievements } from '../data/rpgSystem';
import { useLearningStore } from '../store/useLearningStore';
import { ActiveView, FocusRealm } from '../types/learning';
import { computeSubjectMilestones, computeSubjectReadiness } from '../utils/examReadiness';

interface NavigationRailProps {
  activeView: ActiveView;
  activeSubjectId: string;
  focusRealm: FocusRealm;
  onSelectView: (view: ActiveView) => void;
  onSelectSubject: (subjectId: string) => void;
  onOpenAddSubject: () => void;
}

type PillarId = 'hub' | 'study' | 'arena' | 'personal' | 'rpg';

function resolvePillar(view: ActiveView): PillarId {
  if (view === 'compass') return 'hub';
  if (view === 'map' || view === 'explorer' || view === 'tracker' || view === 'deadlines') {
    return 'study';
  }
  if (view === 'curveball' || view === 'teddy' || view === 'boss') {
    return 'arena';
  }
  if (view === 'bible' || view === 'books') {
    return 'personal';
  }
  return 'rpg';
}

export const NavigationRail: React.FC<NavigationRailProps> = ({
  activeView,
  activeSubjectId,
  focusRealm,
  onSelectView,
  onSelectSubject,
  onOpenAddSubject,
}) => {
  const { state, allTopics } = useLearningStore();

  const activePillar = resolvePillar(activeView);

  const openPendenzenCount = (state.pendenzen ?? []).filter((p) => p.status !== 'done').length;
  const rpgBonuses = computeActiveRpgBonuses(state.profile);
  const claimableAchievements = evaluateAchievements(state, allTopics).filter(
    (a) => a.claimable
  ).length;
  const skillBadgeTotal = rpgBonuses.availableSkillPoints + claimableAchievements;

  const todayStr = new Date().toISOString().slice(0, 10);
  const dailyBounty = getDailyDirectBounty(state, todayStr);
  const chestCharge =
    state.profile.dailyActionTracker?.date === todayStr
      ? state.profile.dailyActionTracker.chestCharge
      : 0;
  const chestReady =
    chestCharge >= CHEST_TARGET_ACTIONS &&
    !(state.profile.claimedChestDates ?? []).includes(todayStr);
  const activeVouchersCount = (state.profile.realLifeVouchers ?? []).length;
  const readyHarvestCount = computeIslandFarmBonuses(state.profile.islandFarm).readyHarvestCount;
  const surpriseReadyCount =
    (dailyBounty.completed && !dailyBounty.claimed ? 1 : 0) + (chestReady ? 1 : 0);
  const shopBadgeTotal = activeVouchersCount + surpriseReadyCount;
  const rpgPillarBadgeTotal = skillBadgeTotal + surpriseReadyCount + readyHarvestCount;

  const subjectList = [
    { id: 'ph-nms', name: 'Deutsch · Linguistik' },
    ...(state.profile.customSubjects ?? []).map((s) => ({ id: s.id, name: s.name })),
  ];
  const claimableSubjectMilestones = subjectList.reduce((sum, s) => {
    const rep = computeSubjectReadiness(
      s.id,
      s.name,
      allTopics.filter((t) => t.subjectId === s.id),
      state
    );
    return sum + computeSubjectMilestones(rep, state).claimableCount;
  }, 0);
  const studyBadgeTotal = openPendenzenCount + claimableSubjectMilestones;

  const nowMs = Date.now();
  const dueVersesCount = (state.bibleVerses ?? []).filter(
    (v) => !v.nextReviewAt || new Date(v.nextReviewAt).getTime() <= nowMs + 12 * 60 * 60 * 1000
  ).length;

  const pillars: {
    id: PillarId;
    label: string;
    targetView: ActiveView;
    icon: React.ReactNode;
    badge?: string;
    badgeCls?: string;
    activeClass: string;
    visible: boolean;
  }[] = [
    {
      id: 'hub',
      label: 'Zentrale',
      targetView: 'compass',
      icon: <Compass className="h-4 w-4" />,
      activeClass:
        'border-violet-500 bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-600/20 dark:border-violet-400/60 dark:from-violet-600/80 dark:to-purple-600/80',
      visible: true,
    },
    {
      id: 'study',
      label: 'Studium',
      targetView: 'map',
      icon: <GraduationCap className="h-4 w-4" />,
      badge: studyBadgeTotal > 0 ? String(studyBadgeTotal) : undefined,
      badgeCls: 'bg-amber-400 text-amber-950',
      activeClass:
        'border-amber-400 bg-gradient-to-r from-amber-400 to-yellow-400 text-amber-950 shadow-md shadow-amber-500/20 dark:border-amber-400/60 dark:from-amber-400/25 dark:to-yellow-500/20 dark:text-amber-100',
      visible: focusRealm !== 'personal',
    },
    {
      id: 'arena',
      label: 'Trainings-Arena',
      targetView: 'curveball',
      icon: <Swords className="h-4 w-4" />,
      activeClass:
        'border-rose-500 bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-md shadow-rose-500/20 dark:border-rose-400/60',
      visible: true,
    },
    {
      id: 'personal',
      label: 'Bibel & Bücher',
      targetView: 'bible',
      icon: <BookMarked className="h-4 w-4" />,
      badge: dueVersesCount > 0 ? String(dueVersesCount) : undefined,
      badgeCls: 'bg-violet-600 text-white dark:bg-amber-400 dark:text-amber-950',
      activeClass:
        'border-purple-500 bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/20 dark:border-purple-400/60',
      visible: focusRealm !== 'study',
    },
    {
      id: 'rpg',
      label: 'Spielwelt & Skills',
      targetView: 'skills',
      icon: <Crown className="h-4 w-4" />,
      badge: rpgPillarBadgeTotal > 0 ? String(rpgPillarBadgeTotal) : undefined,
      badgeCls: 'bg-amber-400 text-amber-950',
      activeClass:
        'border-violet-500 bg-gradient-to-r from-violet-600 via-purple-600 to-amber-500 text-white shadow-md shadow-violet-600/20',
      visible: true,
    },
  ];

  const subNavByPillar: Record<
    Exclude<PillarId, 'hub'>,
    { id: ActiveView; label: string; icon: React.ReactNode; badge?: string }[]
  > = {
    study: [
      { id: 'map', label: 'Weltkarte & Themen', icon: <Map className="h-3.5 w-3.5" /> },
      {
        id: 'tracker',
        label: 'Meilensteine & Reife',
        icon: <Gauge className="h-3.5 w-3.5" />,
        badge: claimableSubjectMilestones > 0 ? String(claimableSubjectMilestones) : undefined,
      },
      {
        id: 'deadlines',
        label: 'Prüfungen & Pendenzen',
        icon: <CalendarClock className="h-3.5 w-3.5" />,
        badge: openPendenzenCount > 0 ? String(openPendenzenCount) : undefined,
      },
    ],
    arena: [
      { id: 'curveball', label: 'Curveballs', icon: <Zap className="h-3.5 w-3.5" /> },
      { id: 'teddy', label: 'Teddybär-Coach', icon: <Sparkles className="h-3.5 w-3.5" /> },
      ...(focusRealm !== 'personal'
        ? [{ id: 'boss' as ActiveView, label: 'Boss-Fight', icon: <Swords className="h-3.5 w-3.5" /> }]
        : []),
    ],
    personal: [
      {
        id: 'bible',
        label: 'Bibelverse',
        icon: <BookMarked className="h-3.5 w-3.5" />,
        badge: dueVersesCount > 0 ? String(dueVersesCount) : undefined,
      },
      { id: 'books', label: 'Bücher & Notizen', icon: <BookOpen className="h-3.5 w-3.5" /> },
    ],
    rpg: [
      {
        id: 'skills',
        label: 'Ritter-Profil & Skills',
        icon: <Network className="h-3.5 w-3.5" />,
        badge: skillBadgeTotal > 0 ? String(skillBadgeTotal) : undefined,
      },
      {
        id: 'trophies',
        label: 'Trophäenhalle & Bestiarium',
        icon: <Trophy className="h-3.5 w-3.5" />,
        badge:
          (state.profile.bossTrophies ?? []).length > 0
            ? String((state.profile.bossTrophies ?? []).length)
            : undefined,
      },
      {
        id: 'world',
        label: 'Meine Lern-Insel',
        icon: <Trees className="h-3.5 w-3.5" />,
        badge: readyHarvestCount > 0 ? String(readyHarvestCount) : undefined,
      },
      {
        id: 'shop',
        label: 'Real-Life Shop',
        icon: <Gift className="h-3.5 w-3.5" />,
        badge: shopBadgeTotal > 0 ? String(shopBadgeTotal) : undefined,
      },
    ],
  };

  const subjects = [
    { id: 'ph-nms', name: 'Deutsch · Linguistik' },
    ...(state.profile.customSubjects ?? []).map((s) => ({ id: s.id, name: s.name })),
  ];

  const showSubjectSwitcher =
    focusRealm !== 'personal' && (activePillar === 'study' || activePillar === 'arena');

  return (
    <nav className="border-b border-[var(--border-subtle)] bg-[var(--bg-header)] backdrop-blur-md">
      {/* Level 1: Primary 5-Pillar Menu */}
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
        <div className="flex flex-wrap items-center gap-1.5">
          {pillars
            .filter((p) => p.visible)
            .map((pillar) => {
              const isActive = activePillar === pillar.id;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => onSelectView(pillar.targetView)}
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-all ${
                    isActive
                      ? pillar.activeClass
                      : 'border-transparent text-slate-600 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-800 dark:text-violet-200/80 dark:hover:border-violet-500/30 dark:hover:bg-violet-500/15 dark:hover:text-white'
                  }`}
                >
                  {pillar.icon}
                  <span>{pillar.label}</span>
                  {pillar.badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 font-mono-code text-[10px] font-extrabold shadow-xs ${
                        pillar.badgeCls ?? 'bg-rose-500 text-white'
                      }`}
                    >
                      {pillar.badge}
                    </span>
                  )}
                </button>
              );
            })}
        </div>

        {/* Compact Subject Indicator on Hub */}
        {focusRealm !== 'personal' && activePillar === 'hub' && (
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-violet-300/60">
              Aktives Fach:
            </span>
            {subjects.map((subj) => {
              const isSelected = activeSubjectId === subj.id;
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => onSelectSubject(subj.id)}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    isSelected
                      ? 'border border-violet-300 bg-violet-100 text-violet-800 shadow-xs dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200'
                      : 'border border-violet-100 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-800 dark:border-violet-500/20 dark:bg-[#1e1538] dark:text-violet-300 dark:hover:text-white'
                  }`}
                >
                  {subj.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onOpenAddSubject}
              title="Neues Fach hinzufügen"
              className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-dashed border-violet-300 px-2 py-1 text-xs font-semibold text-violet-600 transition hover:border-amber-400 hover:bg-amber-50 hover:text-amber-800 dark:border-violet-500/40 dark:text-violet-300 dark:hover:text-amber-200"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Fach</span>
            </button>
          </div>
        )}
      </div>

      {/* Level 2: Context Sub-Navigation */}
      {activePillar !== 'hub' && (
        <div className="border-t border-violet-100 bg-violet-50/60 dark:border-violet-500/15 dark:bg-[#120c23]/80">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelectView('compass')}
                className="mr-1 flex items-center gap-1 rounded-lg border border-violet-200 bg-white px-2.5 py-1 text-[11px] font-bold text-violet-700 transition hover:border-violet-400 hover:bg-violet-50 dark:border-violet-500/30 dark:bg-[#1e1538] dark:text-violet-200 dark:hover:border-amber-400/50"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Zentrale</span>
              </button>

              {subNavByPillar[activePillar].map((sub) => {
                const isSubActive =
                  activeView === sub.id || (activeView === 'explorer' && sub.id === 'map');
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => onSelectView(sub.id)}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition ${
                      isSubActive
                        ? 'border border-amber-300 bg-amber-100 text-amber-900 shadow-xs dark:border-amber-400/45 dark:bg-amber-500/20 dark:text-amber-100'
                        : 'border border-transparent text-slate-600 hover:bg-white hover:text-violet-800 dark:text-violet-300/80 dark:hover:bg-violet-500/15 dark:hover:text-white'
                    }`}
                  >
                    {sub.icon}
                    <span>{sub.label}</span>
                    {sub.badge && (
                      <span className="rounded-full bg-violet-600 px-1.5 font-mono-code text-[10px] font-extrabold text-white dark:bg-amber-400 dark:text-amber-950">
                        {sub.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {showSubjectSwitcher && (
              <div className="flex items-center gap-1.5 overflow-x-auto">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-violet-300/60">
                  Fach:
                </span>
                {subjects.map((subj) => {
                  const isSelected = activeSubjectId === subj.id;
                  return (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() => onSelectSubject(subj.id)}
                      className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        isSelected
                          ? 'border border-violet-300 bg-violet-100 text-violet-800 dark:border-amber-400/45 dark:bg-amber-500/20 dark:text-amber-200'
                          : 'border border-violet-100 bg-white text-slate-600 hover:text-violet-800 dark:border-violet-500/20 dark:bg-[#1e1538] dark:text-violet-300 dark:hover:text-white'
                      }`}
                    >
                      {subj.name}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={onOpenAddSubject}
                  title="Neues Fach hinzufügen"
                  className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-dashed border-violet-300 px-2 py-1 text-[11px] font-semibold text-violet-600 transition hover:border-amber-400 hover:text-amber-800 dark:border-violet-500/40 dark:text-violet-300 dark:hover:text-amber-200"
                >
                  <Plus className="h-3 w-3" />
                  <span>Fach</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};
