import React from 'react';
import {
  BookMarked,
  BookOpen,
  Cloud,
  CloudOff,
  Coins,
  Compass,
  ExternalLink,
  Flame,
  GraduationCap,
  Headphones,
  Loader2,
  Settings,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { computeActiveRpgBonuses } from '../data/rpgSystem';
import { resolveNotebookUrl } from '../services/geminiBridge';
import { useLearningStore } from '../store/useLearningStore';
import { FocusRealm } from '../types/learning';
import { getLevelInfo } from '../utils/spacedRepetition';

interface TopHudProps {
  activeSubjectId: string;
  focusRealm: FocusRealm;
  onSelectRealm: (realm: FocusRealm) => void;
  onGoHome: () => void;
  onOpenVoice: () => void;
  onOpenSettings: () => void;
  onOpenDriveSync: () => void;
  onOpenWorld: () => void;
  onOpenSkills: () => void;
}

const REALM_OPTIONS: {
  id: FocusRealm;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
  activeClass: string;
}[] = [
  {
    id: 'study',
    label: 'Studium',
    shortLabel: 'Studium',
    icon: <GraduationCap className="h-3.5 w-3.5" />,
    activeClass:
      'bg-gradient-to-r from-amber-500/30 to-orange-500/20 text-amber-100 border-amber-400/60 shadow-[0_0_16px_-4px_rgba(245,158,11,0.55)]',
  },
  {
    id: 'both',
    label: 'Beides',
    shortLabel: 'Beides',
    icon: <Compass className="h-3.5 w-3.5" />,
    activeClass:
      'bg-gradient-to-r from-emerald-500/25 via-amber-500/20 to-sky-500/25 text-white border-emerald-400/55 shadow-[0_0_16px_-4px_rgba(16,185,129,0.45)]',
  },
  {
    id: 'personal',
    label: 'Bibel & Bücher',
    shortLabel: 'Bibel',
    icon: <BookMarked className="h-3.5 w-3.5" />,
    activeClass:
      'bg-gradient-to-r from-sky-500/30 to-indigo-500/25 text-sky-100 border-sky-400/60 shadow-[0_0_16px_-4px_rgba(56,189,248,0.55)]',
  },
];

export const TopHud: React.FC<TopHudProps> = ({
  activeSubjectId,
  focusRealm,
  onSelectRealm,
  onGoHome,
  onOpenVoice,
  onOpenSettings,
  onOpenDriveSync,
  onOpenWorld,
  onOpenSkills,
}) => {
  const { state, toggleSound, driveSync } = useLearningStore();
  const lvl = getLevelInfo(state.profile.xp);
  const rpg = computeActiveRpgBonuses(state.profile);
  const notebookUrl = resolveNotebookUrl(state.profile.geminiLinks, activeSubjectId);

  const lastSyncTimeLabel = driveSync.lastSyncedAt
    ? new Date(driveSync.lastSyncedAt).toLocaleTimeString('de-CH', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const realmBadge =
    focusRealm === 'study'
      ? { text: 'Studium', cls: 'border-amber-400/35 bg-amber-500/12 text-amber-200' }
      : focusRealm === 'personal'
      ? { text: 'Bibel & Bücher', cls: 'border-sky-400/35 bg-sky-500/12 text-sky-200' }
      : { text: 'Vollmodus', cls: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200' };

  const renderDrivePill = () => {
    if (driveSync.status === 'syncing' || driveSync.status === 'connecting') {
      return (
        <button
          onClick={onOpenDriveSync}
          title="Google Drive wird synchronisiert..."
          className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-2.5 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-500/25"
        >
          <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
          <span className="hidden xl:inline">Sync...</span>
        </button>
      );
    }

    if (driveSync.status === 'synced') {
      return (
        <button
          onClick={onOpenDriveSync}
          title={
            lastSyncTimeLabel
              ? `Google Drive Auto-Sync aktiv (zuletzt ${lastSyncTimeLabel})`
              : 'Google Drive Auto-Sync aktiv'
          }
          className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-2 text-xs font-medium text-emerald-200 transition hover:border-emerald-400 hover:bg-emerald-500/25"
        >
          <Cloud className="h-4 w-4 text-emerald-300" />
          <span className="hidden xl:inline">Drive</span>
        </button>
      );
    }

    if (
      driveSync.status === 'auth_required' ||
      (driveSync.status === 'disconnected' && Boolean(driveSync.clientId))
    ) {
      return (
        <button
          onClick={() => void driveSync.connect('')}
          title="Klicken, um Google Drive Auto-Sync zu verbinden"
          className="flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-2.5 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
        >
          <Cloud className="h-4 w-4 text-amber-300" />
          <span className="hidden lg:inline">Drive verbinden</span>
        </button>
      );
    }

    if (driveSync.status === 'offline' || driveSync.status === 'error') {
      return (
        <button
          onClick={onOpenDriveSync}
          title={driveSync.errorMessage ?? 'Google Drive Sync-Hinweis'}
          className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-2.5 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/25"
        >
          <CloudOff className="h-4 w-4 text-rose-300" />
          <span className="hidden xl:inline">
            {driveSync.status === 'offline' ? 'Offline' : 'Drive-Hinweis'}
          </span>
        </button>
      );
    }

    return (
      <button
        onClick={onOpenDriveSync}
        title="Google Drive Auto-Sync einrichten"
        className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-800/70 px-2.5 py-2 text-xs font-medium text-slate-300 transition hover:border-amber-400/50 hover:text-amber-200"
      >
        <Cloud className="h-4 w-4 text-slate-400" />
        <span className="hidden xl:inline">Drive-Sync</span>
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0b1220]/92 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand (click -> Zentrale) + Mode Switcher */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onGoHome}
            title="Zur Spiel-Zentrale zurückkehren"
            className="group flex items-center gap-2.5 rounded-xl text-left transition hover:opacity-95"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-gradient-to-br from-amber-500/25 via-slate-900 to-slate-950 shadow-inner transition group-hover:scale-105 group-hover:border-amber-300">
              <Compass className="h-5 w-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold tracking-wide text-amber-100">
                  LernAtlas
                </span>
                <span
                  className={`hidden rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider sm:inline-block ${realmBadge.cls}`}
                >
                  {realmBadge.text}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Lv.{lvl.level} · {rpg.activeTitle || lvl.rankTitle}
              </p>
            </div>
          </button>

          {/* 3-Way Focus Realm Switcher */}
          <div
            role="group"
            aria-label="Fokus-Modus wechseln"
            className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/75 p-1 shadow-inner"
          >
            {REALM_OPTIONS.map((opt) => {
              const active = focusRealm === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectRealm(opt.id)}
                  title={`Modus wechseln: ${opt.label}`}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-all ${
                    active
                      ? opt.activeClass
                      : 'border-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                  }`}
                >
                  {opt.icon}
                  <span className="hidden sm:inline">{opt.label}</span>
                  <span className="sm:hidden">{opt.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* RPG Status HUD: XP Bar + Streak + Coins + Class/SP */}
        <div className="order-3 flex w-full items-center gap-2.5 lg:order-2 lg:w-auto">
          <div className="min-w-[155px] flex-1 lg:w-44">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 font-semibold text-amber-200">
                <Sparkles className="h-3 w-3 text-amber-400" />
                {state.profile.xp} XP
              </span>
              <span className="font-mono-code text-[10px] text-slate-400">
                {lvl.currentLevelXp}/{lvl.nextLevelXp}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90 ring-1 ring-slate-700/70">
              <div
                className="animate-shimmer h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-300 to-emerald-400 transition-all duration-500"
                style={{ width: `${lvl.progressPct}%` }}
              />
            </div>
          </div>

          <div
            className="flex items-center gap-1 rounded-xl border border-orange-500/30 bg-orange-500/10 px-2.5 py-1.5 text-xs font-semibold text-orange-300"
            title="Lernstreak in Tagen"
          >
            <Flame className="h-3.5 w-3.5 text-orange-400" />
            <span className="font-mono-code">{state.profile.streakDays}d</span>
          </div>

          <button
            type="button"
            onClick={onOpenWorld}
            className="flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-200 transition hover:border-amber-300 hover:bg-amber-500/20"
            title="Meine Lern-Welt öffnen & Münzen einsetzen"
          >
            <Coins className="h-3.5 w-3.5 text-amber-300" />
            <span className="font-mono-code">{state.profile.coins ?? 0}</span>
          </button>

          <button
            type="button"
            onClick={onOpenWorld}
            className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
              rpg.harmonyBoostActive
                ? 'border-teal-400/60 bg-teal-500/20 text-teal-100 shadow-[0_0_12px_-3px_rgba(45,212,191,0.5)]'
                : 'border-teal-400/30 bg-teal-500/10 text-teal-200 hover:border-teal-300 hover:bg-teal-500/20'
            }`}
            title={
              rpg.harmonyBoostActive
                ? 'Weisheits-Funken (Bibel & Bücher) · Tages-Harmonie AKTIV (+10% Studiums-XP heute!)'
                : 'Weisheits-Funken (Bibel & Bücher) · 1 Bibelvers/Buch-Fact heute aktiviert +10% Studiums-XP'
            }
          >
            <span className="font-mono-code">{state.profile.wisdomSparks ?? 0}</span>
            <span aria-hidden="true">✨</span>
          </button>

          <button
            type="button"
            onClick={onOpenSkills}
            className="flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/10 px-2.5 py-1.5 text-xs font-semibold text-sky-200 transition hover:border-sky-300 hover:bg-sky-500/20"
            title="Klasse, Skilltree & Achievements öffnen"
          >
            <Shield className="h-3.5 w-3.5 text-sky-300" />
            <span className="hidden 2xl:inline">
              {rpg.heroClass ? rpg.heroClass.title : 'Klasse'}
            </span>
            <span className="font-mono-code text-amber-200">{rpg.availableSkillPoints} SP</span>
          </button>
        </div>

        {/* Right Action Controls */}
        <div className="order-2 flex items-center gap-1.5 lg:order-3">
          <button
            onClick={onOpenVoice}
            title="Gemini-Chat / Live & Notebook mit aktuellem Lernstand öffnen"
            className="group flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-gradient-to-r from-emerald-600/30 to-teal-600/20 px-3 py-2 text-xs font-semibold text-emerald-100 shadow-lg shadow-emerald-950/30 transition hover:border-emerald-300 hover:from-emerald-500/40 hover:to-teal-500/30"
          >
            <Headphones className="h-4 w-4 text-emerald-300 transition group-hover:scale-110" />
            <span className="hidden sm:inline">Gemini-Coach</span>
          </button>

          <a
            href={notebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Passendes Gemini Notebook im neuen Tab öffnen"
            className="flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-2.5 py-2 text-xs font-semibold text-sky-100 transition hover:border-sky-300 hover:bg-sky-500/25"
          >
            <BookOpen className="h-4 w-4 text-sky-300" />
            <span className="hidden xl:inline">Notebook</span>
            <ExternalLink className="h-3 w-3 text-sky-300/80" />
          </a>

          <button
            onClick={toggleSound}
            aria-label="Sound umschalten"
            title={state.profile.soundEnabled ? 'Sound Effekte: An' : 'Sound Effekte: Aus'}
            className="rounded-xl border border-slate-700/80 bg-slate-800/70 p-2 text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            {state.profile.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-amber-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>

          {renderDrivePill()}

          <button
            onClick={onOpenSettings}
            aria-label="Setup, Gemini-Links & Fächer"
            title="Setup, Gemini-Links & Fächer"
            className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-800/70 px-2.5 py-2 text-xs font-medium text-slate-200 transition hover:border-amber-400/50 hover:text-amber-200"
          >
            <Settings className="h-4 w-4" />
            <span className="hidden xl:inline">Setup</span>
          </button>
        </div>
      </div>
    </header>
  );
};
