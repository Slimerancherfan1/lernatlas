import React from 'react';
import {
  BookOpen,
  Cloud,
  CloudOff,
  Coins,
  Compass,
  ExternalLink,
  Flame,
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
import { getLevelInfo } from '../utils/spacedRepetition';

interface TopHudProps {
  activeSubjectId: string;
  onOpenVoice: () => void;
  onOpenSettings: () => void;
  onOpenDriveSync: () => void;
  onOpenWorld: () => void;
  onOpenSkills: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  activeSubjectId,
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

  const renderDrivePill = () => {
    if (driveSync.status === 'syncing' || driveSync.status === 'connecting') {
      return (
        <button
          onClick={onOpenDriveSync}
          title="Google Drive wird synchronisiert..."
          className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-2.5 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-500/25"
        >
          <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
          <span className="hidden lg:inline">Sync...</span>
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
          <span className="hidden lg:inline">Drive</span>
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
          <span className="hidden md:inline">Drive verbinden</span>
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
          <span className="hidden lg:inline">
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
        <span className="hidden lg:inline">Drive-Sync</span>
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-30 border-b border-amber-500/20 bg-[#0d1321]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-gradient-to-br from-amber-500/20 to-slate-900 shadow-inner">
            <Compass className="h-5 w-5 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-wide text-amber-200">
                LernAtlas
              </span>
              <span className="hidden rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300 sm:inline-block">
                PH NMS Cockpit
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Level {lvl.level} · {lvl.rankTitle}
            </p>
          </div>
        </div>

        {/* XP Bar + Streak */}
        <div className="order-3 flex w-full items-center gap-4 sm:order-2 sm:w-auto">
          <div className="min-w-[190px] flex-1 sm:w-56">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 font-medium text-amber-200">
                <Sparkles className="h-3 w-3 text-amber-400" />
                {state.profile.xp} XP
              </span>
              <span className="font-mono-code text-slate-400">
                {lvl.currentLevelXp}/{lvl.nextLevelXp}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800 ring-1 ring-slate-700/70">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-300 to-emerald-400 transition-all duration-500"
                style={{ width: `${lvl.progressPct}%` }}
              />
            </div>
          </div>

          <div
            className="flex items-center gap-1.5 rounded-lg border border-orange-500/30 bg-orange-500/10 px-2.5 py-1.5 text-xs font-semibold text-orange-300"
            title="Lernstreak in Tagen"
          >
            <Flame className="h-4 w-4 text-orange-400" />
            <span>{state.profile.streakDays}d</span>
          </div>

          <button
            type="button"
            onClick={onOpenWorld}
            className="flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-200 transition hover:border-amber-300 hover:bg-amber-500/20"
            title="Meine Lern-Welt öffnen & Münzen einsetzen"
          >
            <Coins className="h-4 w-4 text-amber-300" />
            <span className="font-mono-code">{state.profile.coins ?? 0}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSkills}
            className="flex items-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-500/10 px-2.5 py-1.5 text-xs font-semibold text-sky-200 transition hover:border-sky-300 hover:bg-sky-500/20"
            title="Klasse, Skilltree-Netz & Meilensteine öffnen"
          >
            <Shield className="h-3.5 w-3.5 text-sky-300" />
            <span className="hidden xl:inline">
              {rpg.heroClass ? rpg.heroClass.title : 'Klasse'}
            </span>
            <span className="font-mono-code text-amber-200">{rpg.availableSkillPoints} SP</span>
          </button>
        </div>

        {/* Action Controls */}
        <div className="order-2 flex items-center gap-2 sm:order-3">
          <button
            onClick={onOpenVoice}
            title="Gemini-Chat / Live & Notebook mit aktuellem Lernstand öffnen"
            className="group flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-gradient-to-r from-emerald-600/30 to-teal-600/20 px-3.5 py-2 text-xs font-semibold text-emerald-100 shadow-lg shadow-emerald-950/40 transition hover:border-emerald-300 hover:from-emerald-500/40 hover:to-teal-500/30"
          >
            <Headphones className="h-4 w-4 text-emerald-300 transition group-hover:scale-110" />
            <span>Gemini-Coach</span>
          </button>

          <a
            href={notebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Passendes Gemini Notebook im neuen Tab öffnen"
            className="flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-100 transition hover:border-sky-300 hover:bg-sky-500/25"
          >
            <BookOpen className="h-4 w-4 text-sky-300" />
            <span className="hidden lg:inline">Notebook</span>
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
            className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-amber-400/50 hover:text-amber-200"
          >
            <Settings className="h-4 w-4" />
            <span className="hidden md:inline">Setup & Fächer</span>
          </button>
        </div>
      </div>
    </header>
  );
};
