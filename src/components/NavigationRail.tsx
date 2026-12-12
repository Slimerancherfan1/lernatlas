import React from 'react';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  CalendarClock,
  Compass,
  Crown,
  Gauge,
  GraduationCap,
  Map,
  Network,
  Plus,
  Sparkles,
  Swords,
  Trees,
  Zap,
} from 'lucide-react';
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
      activeClass: 'border-amber-400/50 bg-amber-500/18 text-amber-100 shadow-sm',
      visible: true,
    },
    {
      id: 'study',
      label: 'Studium',
      targetView: 'map',
      icon: <GraduationCap className="h-4 w-4" />,
      badge: studyBadgeTotal > 0 ? String(studyBadgeTotal) : undefined,
      badgeCls: 'bg-rose-500/90 text-white',
      activeClass: 'border-amber-400/50 bg-amber-500/18 text-amber-100 shadow-sm',
      visible: focusRealm !== 'personal',
    },
    {
      id: 'arena',
      label: 'Trainings-Arena',
      targetView: 'curveball',
      icon: <Swords className="h-4 w-4" />,
      activeClass: 'border-rose-400/50 bg-rose-500/18 text-rose-100 shadow-sm',
      visible: true,
    },
    {
      id: 'personal',
      label: 'Bibel & Bücher',
      targetView: 'bible',
      icon: <BookMarked className="h-4 w-4" />,
      badge: dueVersesCount > 0 ? String(dueVersesCount) : undefined,
      badgeCls: 'bg-sky-400 text-slate-950',
      activeClass: 'border-sky-400/50 bg-sky-500/18 text-sky-100 shadow-sm',
      visible: focusRealm !== 'study',
    },
    {
      id: 'rpg',
      label: 'Spielwelt & Skills',
      targetView: 'skills',
      icon: <Crown className="h-4 w-4" />,
      badge: skillBadgeTotal > 0 ? String(skillBadgeTotal) : undefined,
      badgeCls: 'bg-emerald-400 text-slate-950',
      activeClass: 'border-emerald-400/50 bg-emerald-500/18 text-emerald-100 shadow-sm',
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
        label: 'Skilltree & Achievements',
        icon: <Network className="h-3.5 w-3.5" />,
        badge: skillBadgeTotal > 0 ? String(skillBadgeTotal) : undefined,
      },
      { id: 'world', label: 'Meine Welt', icon: <Trees className="h-3.5 w-3.5" /> },
    ],
  };

  const subjects = [
    { id: 'ph-nms', name: 'Deutsch · Linguistik' },
    ...(state.profile.customSubjects ?? []).map((s) => ({ id: s.id, name: s.name })),
  ];

  const showSubjectSwitcher =
    focusRealm !== 'personal' && (activePillar === 'study' || activePillar === 'arena');

  return (
    <nav className="border-b border-slate-800/90 bg-[#0f172a]/85 backdrop-blur-md">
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
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                    isActive
                      ? pillar.activeClass
                      : 'border-transparent text-slate-300 hover:border-slate-700/70 hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  {pillar.icon}
                  <span>{pillar.label}</span>
                  {pillar.badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 font-mono-code text-[10px] font-bold ${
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

        {/* Compact Subject Indicator on Hub or Study */}
        {focusRealm !== 'personal' && activePillar === 'hub' && (
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Aktives Fach:
            </span>
            {subjects.map((subj) => {
              const isSelected = activeSubjectId === subj.id;
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => onSelectSubject(subj.id)}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    isSelected
                      ? 'border border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                      : 'border border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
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
              className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-dashed border-slate-700 px-2 py-1 text-xs text-slate-400 transition hover:border-amber-400/60 hover:text-amber-200"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Fach</span>
            </button>
          </div>
        )}
      </div>

      {/* Level 2: Context Sub-Navigation (only when inside a sub-pillar) */}
      {activePillar !== 'hub' && (
        <div className="border-t border-slate-800/70 bg-[#0b1220]/70">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelectView('compass')}
                className="mr-1 flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-amber-400/50 hover:text-amber-200"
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
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      isSubActive
                        ? 'border border-amber-400/40 bg-amber-500/15 text-amber-100'
                        : 'border border-transparent text-slate-400 hover:bg-slate-800/80 hover:text-white'
                    }`}
                  >
                    {sub.icon}
                    <span>{sub.label}</span>
                    {sub.badge && (
                      <span className="rounded-full bg-rose-500/85 px-1.5 font-mono-code text-[10px] font-bold text-white">
                        {sub.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {showSubjectSwitcher && (
              <div className="flex items-center gap-1.5 overflow-x-auto">
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  Fach:
                </span>
                {subjects.map((subj) => {
                  const isSelected = activeSubjectId === subj.id;
                  return (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() => onSelectSubject(subj.id)}
                      className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        isSelected
                          ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                          : 'border border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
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
                  className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-dashed border-slate-700 px-2 py-1 text-[11px] text-slate-400 transition hover:border-amber-400/60 hover:text-amber-200"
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
