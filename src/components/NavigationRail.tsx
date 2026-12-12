import React from 'react';
import {
  BookOpen,
  BookMarked,
  CalendarClock,
  Compass,
  Gauge,
  Map,
  Network,
  Plus,
  Sparkles,
  Swords,
  Trees,
  Zap,
} from 'lucide-react';
import { computeActiveRpgBonuses, evaluateMilestones } from '../data/rpgSystem';
import { ActiveView } from '../types/learning';
import { useLearningStore } from '../store/useLearningStore';

interface NavigationRailProps {
  activeView: ActiveView;
  activeSubjectId: string;
  onSelectView: (view: ActiveView) => void;
  onSelectSubject: (subjectId: string) => void;
  onOpenAddSubject: () => void;
}

export const NavigationRail: React.FC<NavigationRailProps> = ({
  activeView,
  activeSubjectId,
  onSelectView,
  onSelectSubject,
  onOpenAddSubject,
}) => {
  const { state, allTopics } = useLearningStore();

  const openPendenzenCount = (state.pendenzen ?? []).filter((p) => p.status !== 'done').length;
  const rpgBonuses = computeActiveRpgBonuses(state.profile);
  const claimableMilestones = evaluateMilestones(state, allTopics).filter((m) => m.claimable).length;
  const skillBadgeTotal = rpgBonuses.availableSkillPoints + claimableMilestones;

  const mainNav: { id: ActiveView; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'compass', label: 'Fynn · Jetzt tun', icon: <Compass className="h-4 w-4" /> },
    { id: 'tracker', label: 'Prüfungsreife', icon: <Gauge className="h-4 w-4" /> },
    { id: 'map', label: 'Weltkarte', icon: <Map className="h-4 w-4" /> },
    {
      id: 'deadlines',
      label: 'Prüfungen & Pendenzen',
      icon: <CalendarClock className="h-4 w-4" />,
      badge: openPendenzenCount > 0 ? String(openPendenzenCount) : undefined,
    },
    {
      id: 'skills',
      label: 'Skilltree',
      icon: <Network className="h-4 w-4" />,
      badge: skillBadgeTotal > 0 ? String(skillBadgeTotal) : undefined,
    },
    { id: 'world', label: 'Meine Welt', icon: <Trees className="h-4 w-4" /> },
    { id: 'curveball', label: 'Curveballs', icon: <Zap className="h-4 w-4" /> },
    { id: 'teddy', label: 'Teddybär', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'boss', label: 'Boss-Fight', icon: <Swords className="h-4 w-4" /> },
    { id: 'bible', label: 'Bibelverse', icon: <BookMarked className="h-4 w-4" /> },
    { id: 'books', label: 'Bücher & Notizen', icon: <BookOpen className="h-4 w-4" /> },
  ];

  const subjects = [
    { id: 'ph-nms', name: 'Deutsch · Linguistik' },
    ...(state.profile.customSubjects ?? []).map((s) => ({ id: s.id, name: s.name })),
  ];

  return (
    <nav className="border-b border-slate-800/90 bg-[#101829]/90 px-4 py-2 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
        {/* Realm / Mode Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {mainNav.map((item) => {
            const active = activeView === item.id || (activeView === 'explorer' && item.id === 'map');
            return (
              <button
                key={item.id}
                onClick={() => onSelectView(item.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border border-amber-400/40 bg-amber-500/15 text-amber-200 shadow-sm'
                    : 'border border-transparent text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge && (
                  <span className="rounded-full bg-rose-500/80 px-1.5 py-0.2 font-mono-code text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Subject Switcher */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Fach:
          </span>
          {subjects.map((subj) => {
            const isSelected = activeSubjectId === subj.id;
            return (
              <button
                key={subj.id}
                onClick={() => {
                  onSelectSubject(subj.id);
                  if (
                    activeView === 'bible' ||
                    activeView === 'books' ||
                    activeView === 'deadlines' ||
                    activeView === 'world' ||
                    activeView === 'skills'
                  ) {
                    onSelectView('map');
                  }
                }}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  isSelected
                    ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : 'border border-slate-700/60 bg-slate-800/50 text-slate-400 hover:text-slate-200'
                }`}
              >
                {subj.name}
              </button>
            );
          })}
          <button
            onClick={onOpenAddSubject}
            title="Neues Fach hinzufügen (z.B. Mathe, Psychologie & Didaktik)"
            className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-dashed border-slate-600 px-2 py-1 text-xs text-slate-400 transition hover:border-amber-400/60 hover:text-amber-200"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Fach</span>
          </button>
        </div>
      </div>
    </nav>
  );
};
