import React from 'react';
import {
  BookMarked,
  BookOpen,
  Cloud,
  CloudOff,
  Coins,
  Compass,
  Crown,
  ExternalLink,
  Flame,
  FlaskConical,
  Gift,
  GraduationCap,
  Headphones,
  Loader2,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { resolveEquippedKnightGear } from '../data/knightGear';
import { CHEST_TARGET_ACTIONS, getDailyDirectBounty } from '../data/realLifeShop';
import { computeActiveRpgBonuses } from '../data/rpgSystem';
import {
  getHeaderCrestDef,
  getThemeDef,
  normalizeHeaderCrest,
  normalizeProfileFrame,
} from '../data/skillUnlocks';
import { resolveNotebookUrl } from '../services/geminiBridge';
import { useLearningStore } from '../store/useLearningStore';
import { FocusRealm } from '../types/learning';
import { getLevelInfo } from '../utils/spacedRepetition';
import { HeaderCrestBadge } from './HeaderCrestBadge';
import { KnightAvatar } from './KnightAvatar';

interface TopHudProps {
  activeSubjectId: string;
  focusRealm: FocusRealm;
  onSelectRealm: (realm: FocusRealm) => void;
  onGoHome: () => void;
  onOpenVoice: () => void;
  onOpenSettings: () => void;
  onOpenDriveSync: () => void;
  onOpenWorld: () => void;
  onOpenShop: () => void;
  onOpenSkills: () => void;
  onOpenCampfire?: () => void;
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
      'bg-gradient-to-r from-amber-400 to-yellow-400 text-amber-950 border-amber-300 shadow-sm dark:from-amber-400/25 dark:to-yellow-500/20 dark:text-amber-100 dark:border-amber-400/50',
  },
  {
    id: 'both',
    label: 'Beides',
    shortLabel: 'Beides',
    icon: <Compass className="h-3.5 w-3.5" />,
    activeClass:
      'bg-gradient-to-r from-violet-600 to-purple-600 text-white border-violet-500 shadow-sm shadow-violet-600/25 dark:from-violet-500/40 dark:to-purple-500/35 dark:text-violet-100 dark:border-violet-400/60',
  },
  {
    id: 'personal',
    label: 'Bibel & Bücher',
    shortLabel: 'Bibel',
    icon: <BookMarked className="h-3.5 w-3.5" />,
    activeClass:
      'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-purple-500 shadow-sm dark:from-purple-500/35 dark:to-indigo-500/30 dark:text-purple-100 dark:border-purple-400/55',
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
  onOpenShop,
  onOpenSkills,
  onOpenCampfire,
}) => {
  const {
    state,
    toggleSound,
    driveSync,
    themeMode,
    toggleThemeMode,
    isDemoMode,
    enterDemoMode,
    exitDemoMode,
  } = useLearningStore();
  const lvl = getLevelInfo(state.profile.xp);
  const rpg = computeActiveRpgBonuses(state.profile);
  const equippedGear = resolveEquippedKnightGear(state.profile);
  const rawFrame = normalizeProfileFrame(state.profile.activeProfileFrame);
  const activeFrame = rpg.unlockedFrameIds.includes(rawFrame) ? rawFrame : 'classic';
  const rawCrest = normalizeHeaderCrest(state.profile.activeHeaderCrest);
  const activeCrest = rpg.unlockedCrestIds.includes(rawCrest) ? rawCrest : 'standard';
  const activeCrestDef = getHeaderCrestDef(activeCrest);
  const activeThemeDef = getThemeDef(themeMode);
  const activeSprint = state.profile.activeFocusSprint ?? null;
  const notebookUrl = resolveNotebookUrl(state.profile.geminiLinks, activeSubjectId);
  const todayStr = new Date().toISOString().slice(0, 10);
  const dailyComboCount =
    state.profile.dailyCombo?.date === todayStr ? state.profile.dailyCombo.count : 0;
  const streakFreezes = state.profile.streakFreezes ?? 0;
  const dailyBounty = getDailyDirectBounty(state, todayStr);
  const chestCharge =
    state.profile.dailyActionTracker?.date === todayStr
      ? state.profile.dailyActionTracker.chestCharge
      : 0;
  const chestReady =
    chestCharge >= CHEST_TARGET_ACTIONS &&
    !(state.profile.claimedChestDates ?? []).includes(todayStr);
  const voucherCount = (state.profile.realLifeVouchers ?? []).length;
  const hasShopHighlight = chestReady || (dailyBounty.completed && !dailyBounty.claimed);

  const lastSyncTimeLabel = driveSync.lastSyncedAt
    ? new Date(driveSync.lastSyncedAt).toLocaleTimeString('de-CH', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const realmBadge =
    focusRealm === 'study'
      ? {
          text: 'Studium',
          cls: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200',
        }
      : focusRealm === 'personal'
      ? {
          text: 'Bibel & Bücher',
          cls: 'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/40 dark:bg-purple-500/15 dark:text-purple-200',
        }
      : {
          text: 'Vollmodus',
          cls: 'border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-400/40 dark:bg-violet-500/15 dark:text-violet-200',
        };

  // Circular Level Progress Ring geometry
  const ringRadius = 19;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (Math.max(4, Math.min(100, lvl.progressPct)) / 100) * ringCircumference;

  const renderDrivePill = () => {
    if (driveSync.status === 'syncing' || driveSync.status === 'connecting') {
      return (
        <button
          onClick={onOpenDriveSync}
          title="Google Drive wird synchronisiert..."
          className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200"
        >
          <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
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
          className="flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200"
        >
          <Cloud className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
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
          className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-100 dark:border-amber-400/50 dark:bg-amber-500/15 dark:text-amber-200"
        >
          <Cloud className="h-4 w-4 text-amber-500" />
          <span className="hidden lg:inline">Drive verbinden</span>
        </button>
      );
    }

    if (driveSync.status === 'offline' || driveSync.status === 'error') {
      return (
        <button
          onClick={onOpenDriveSync}
          title={driveSync.errorMessage ?? 'Google Drive Sync-Hinweis'}
          className="flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-2.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
        >
          <CloudOff className="h-4 w-4 text-rose-500" />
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
        className="flex items-center gap-1.5 rounded-xl border border-violet-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:border-violet-400 hover:text-violet-700 dark:border-violet-500/25 dark:bg-[#1e1638] dark:text-violet-200"
      >
        <Cloud className="h-4 w-4 text-violet-400" />
        <span className="hidden xl:inline">Drive-Sync</span>
      </button>
    );
  };

  return (
    <header className="relative z-10 border-b border-[var(--border-subtle)] bg-[var(--bg-header)] shadow-sm backdrop-blur-xl dark:shadow-black/40">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand Crest + Mode Switcher */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onGoHome}
            title="Zur Spiel-Zentrale zurückkehren"
            className="group flex items-center gap-2.5 rounded-xl text-left transition hover:opacity-95"
          >
            {/* Interactive Level Medallion with Circular Progress Ring */}
            <div className="relative flex h-11 w-11 items-center justify-center">
              <svg className="h-11 w-11 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
                <circle
                  cx="22"
                  cy="22"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  className="text-violet-100 dark:text-violet-950"
                />
                <circle
                  cx="22"
                  cy="22"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#hudRingGrad)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500"
                />
                <defs>
                  <linearGradient id="hudRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#7c3aed" />
                    <stop offset="100%" stopColor="#f59e0b" />
                  </linearGradient>
                </defs>
              </svg>
              <div
                className={`absolute inset-1 flex items-center justify-center overflow-hidden rounded-full border bg-gradient-to-br from-rose-950 via-[#151018] to-amber-950 shadow-inner transition group-hover:scale-105 profile-frame-${activeFrame}`}
              >
                <KnightAvatar
                  equippedGear={equippedGear}
                  heroClass={state.profile.heroClass}
                  size="xs"
                  showAura={false}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                {activeCrest !== 'standard' && (
                  <span title={activeCrestDef?.name ?? 'Header-Wappen'}>
                    <HeaderCrestBadge crestId={activeCrest} size="sm" />
                  </span>
                )}
                <span className="bg-gradient-to-r from-violet-700 via-purple-600 to-amber-500 bg-clip-text font-display text-xl font-extrabold tracking-tight text-transparent dark:from-violet-200 dark:via-amber-200 dark:to-amber-400">
                  LernAtlas
                </span>
                <span
                  className={`hidden rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider sm:inline-block ${realmBadge.cls}`}
                >
                  {realmBadge.text}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-violet-300/80">
                Lv.{lvl.level} · {rpg.activeTitle || lvl.rankTitle}
              </p>
            </div>
          </button>

          {/* 3-Way Focus Realm Switcher */}
          <div
            role="group"
            aria-label="Fokus-Modus wechseln"
            className="flex items-center gap-1 rounded-2xl border border-violet-200/80 bg-violet-50/80 p-1 shadow-inner dark:border-violet-500/25 dark:bg-[#1c1434]"
          >
            {REALM_OPTIONS.map((opt) => {
              const active = focusRealm === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectRealm(opt.id)}
                  title={`Modus wechseln: ${opt.label}`}
                  className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-all ${
                    active
                      ? opt.activeClass
                      : 'border-transparent text-slate-600 hover:bg-white/80 hover:text-violet-800 dark:text-violet-300/80 dark:hover:bg-violet-500/15 dark:hover:text-white'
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

        {/* RPG Resource HUD: XP Bar + Streak + Coins + Sparks + Class/SP */}
        <div className="order-3 flex w-full items-center gap-2 lg:order-2 lg:w-auto">
          <div className="min-w-[155px] flex-1 rounded-2xl border border-violet-200/70 bg-violet-50/70 px-3 py-1.5 dark:border-violet-500/25 dark:bg-[#1b1331] lg:w-48">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 font-extrabold text-violet-700 dark:text-amber-200">
                <Sparkles className="h-3 w-3 text-amber-500" />
                {state.profile.xp} XP
              </span>
              <span className="font-mono-code text-[10px] font-semibold text-slate-500 dark:text-violet-300/75">
                {lvl.currentLevelXp}/{lvl.nextLevelXp}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-violet-200/80 dark:bg-violet-950">
              <div
                className="animate-shimmer h-full rounded-full bg-gradient-to-r from-violet-600 via-purple-500 to-amber-400 transition-all duration-500"
                style={{ width: `${Math.max(4, lvl.progressPct)}%` }}
              />
            </div>
          </div>

          <div
            className="flex items-center gap-1 rounded-xl border border-orange-300/80 bg-gradient-to-b from-amber-50 to-orange-50 px-2.5 py-2 text-xs font-extrabold text-orange-700 shadow-xs dark:border-orange-500/35 dark:from-orange-500/15 dark:to-amber-500/10 dark:text-orange-300"
            title={
              streakFreezes > 0
                ? `Lernstreak in Tagen · ${streakFreezes}× 🛡️ Streak-Schild aktiv`
                : 'Lernstreak in Tagen'
            }
          >
            <Flame className="animate-flame h-4 w-4 text-orange-500" />
            <span className="font-mono-code">{state.profile.streakDays}d</span>
            {streakFreezes > 0 && (
              <span className="ml-0.5 rounded bg-sky-100 px-1 py-0.2 font-mono-code text-[10px] font-black text-sky-800 dark:bg-sky-500/25 dark:text-sky-200">
                🛡️{streakFreezes}
              </span>
            )}
          </div>

          {dailyComboCount >= 2 && (
            <div
              className="flex items-center gap-1 rounded-xl border border-fuchsia-300 bg-gradient-to-r from-fuchsia-50 to-amber-50 px-2.5 py-2 text-xs font-black text-fuchsia-800 shadow-xs dark:border-fuchsia-400/50 dark:from-fuchsia-500/20 dark:to-amber-500/15 dark:text-amber-200"
              title={`Tages-Flow-Combo: ${dailyComboCount} Aktionen heute (${
                dailyComboCount >= 6 ? '+10% Flow-XP' : dailyComboCount >= 3 ? '+5% Flow-XP' : 'Ab 3× +5% Flow-XP'
              })`}
            >
              <span>🔥</span>
              <span className="font-mono-code">×{dailyComboCount}</span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenWorld}
            className="animate-coin-bounce flex items-center gap-1.5 rounded-xl border border-amber-300 bg-gradient-to-b from-amber-50 to-yellow-50 px-2.5 py-2 text-xs font-extrabold text-amber-800 shadow-xs transition hover:border-amber-400 hover:shadow-md dark:border-amber-400/40 dark:from-amber-500/15 dark:to-yellow-500/10 dark:text-amber-200"
            title="Meine Lern-Welt öffnen & Gold-Münzen einsetzen"
          >
            <Coins className="h-4 w-4 text-amber-500 dark:text-amber-300" />
            <span className="font-mono-code">{state.profile.coins ?? 0}</span>
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-extrabold shadow-xs transition ${
              hasShopHighlight
                ? 'border-emerald-400 bg-gradient-to-r from-emerald-50 to-amber-50 text-emerald-800 hover:border-emerald-500 dark:border-emerald-400/60 dark:from-emerald-500/20 dark:to-amber-500/20 dark:text-emerald-200'
                : 'border-amber-200 bg-white text-amber-800 hover:border-amber-400 dark:border-amber-400/35 dark:bg-[#1b1331] dark:text-amber-200'
            }`}
            title="Real-Life Belohnungs-Shop & Überraschungswelt öffnen"
          >
            <Gift className="h-4 w-4 text-amber-500 dark:text-amber-300" />
            <span className="font-mono-code">
              {voucherCount > 0 ? `${voucherCount}` : hasShopHighlight ? '✨' : 'Shop'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenWorld}
            className={`flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
              rpg.harmonyBoostActive
                ? 'border-violet-400 bg-gradient-to-r from-violet-100 to-amber-50 text-violet-900 shadow-sm dark:border-violet-400/60 dark:from-violet-500/25 dark:to-amber-500/20 dark:text-amber-100'
                : 'border-violet-200 bg-white text-violet-700 hover:border-violet-300 dark:border-violet-500/30 dark:bg-[#1b1331] dark:text-violet-200'
            }`}
            title={
              rpg.harmonyBoostActive
                ? 'Weisheits-Funken (Bibel & Bücher) · Tages-Harmonie AKTIV (+8% Studiums-XP heute!)'
                : 'Weisheits-Funken (Bibel & Bücher) · 1 Bibelvers/Buch-Fact heute aktiviert +8% Studiums-XP'
            }
          >
            <span className="font-mono-code">{state.profile.wisdomSparks ?? 0}</span>
            <span aria-hidden="true">✨</span>
          </button>

          <button
            type="button"
            onClick={onOpenSkills}
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-extrabold transition ${
              rpg.availableSkillPoints > 0
                ? 'border-amber-400 bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-600/20 hover:brightness-110'
                : 'border-violet-200 bg-violet-50 text-violet-800 hover:border-violet-400 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-200'
            }`}
            title="Klasse, Skilltree & Achievements öffnen"
          >
            <Shield
              className={`h-3.5 w-3.5 ${
                rpg.availableSkillPoints > 0 ? 'text-amber-300' : 'text-violet-600 dark:text-violet-300'
              }`}
            />
            <span className="hidden 2xl:inline">
              {rpg.heroClass ? rpg.heroClass.title : 'Klasse'}
            </span>
            <span
              className={`font-mono-code ${
                rpg.availableSkillPoints > 0 ? 'text-amber-200' : 'text-amber-700 dark:text-amber-300'
              }`}
            >
              {rpg.availableSkillPoints} SP
            </span>
          </button>
        </div>

        {/* Right Action Controls */}
        <div className="order-2 flex items-center gap-1.5 lg:order-3">
          {/* Multi-Theme Switch (cycles through all unlocked themes) */}
          <button
            type="button"
            onClick={toggleThemeMode}
            aria-label="Design-Theme wechseln"
            title={`Aktiv: ${activeThemeDef?.name ?? themeMode} (${rpg.unlockedThemeIds.length} Themes freigeschaltet — Klick zum Wechseln)`}
            className="flex items-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-50 px-2.5 py-2 text-xs font-bold text-amber-900 transition hover:border-amber-400 dark:border-amber-400/40 dark:bg-[#1d151b] dark:text-amber-200 dark:hover:bg-amber-500/15"
          >
            {themeMode === 'crimson' ? (
              <Flame className="h-4 w-4 text-rose-400" />
            ) : themeMode === 'gold' ? (
              <Crown className="h-4 w-4 text-amber-300" />
            ) : themeMode === 'light' ? (
              <Sun className="h-4 w-4 text-amber-500" />
            ) : themeMode === 'hollow' ? (
              <Sparkles className="h-4 w-4 text-cyan-300" />
            ) : themeMode === 'emerald' ? (
              <Sparkles className="h-4 w-4 text-emerald-300" />
            ) : (
              <Sparkles className="h-4 w-4 text-purple-300" />
            )}
            <span className="hidden 2xl:inline">
              {activeThemeDef?.shortLabel ?? themeMode}
            </span>
          </button>

          {onOpenCampfire && (
            <button
              type="button"
              onClick={onOpenCampfire}
              title="Lagerfeuer-Fokus-Modus im Vollbild öffnen"
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-extrabold transition ${
                activeSprint
                  ? 'border-amber-400 bg-gradient-to-r from-rose-700 to-amber-600 text-white shadow-sm'
                  : 'border-rose-300 bg-rose-50 text-rose-800 hover:border-amber-400 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-amber-200 dark:hover:border-amber-400'
              }`}
            >
              <Flame className="animate-flame h-4 w-4 text-amber-400" />
              <span className="hidden xl:inline">
                {activeSprint ? 'Fokus aktiv' : 'Lagerfeuer'}
              </span>
            </button>
          )}

          <button
            onClick={onOpenVoice}
            title="Gemini-Chat / Live & Notebook mit aktuellem Lernstand öffnen"
            className="game-btn-violet group flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
          >
            <Headphones className="h-4 w-4 text-amber-200 transition group-hover:scale-110" />
            <span className="hidden sm:inline">Gemini-Coach</span>
          </button>

          <a
            href={notebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Passendes Gemini Notebook im neuen Tab öffnen"
            className="flex items-center gap-1.5 rounded-xl border border-violet-200 bg-white px-2.5 py-2 text-xs font-bold text-violet-700 transition hover:border-violet-400 hover:bg-violet-50 dark:border-violet-500/30 dark:bg-[#1d1436] dark:text-violet-200 dark:hover:border-violet-400"
          >
            <BookOpen className="h-4 w-4 text-violet-600 dark:text-violet-300" />
            <span className="hidden xl:inline">Notebook</span>
            <ExternalLink className="h-3 w-3 opacity-70" />
          </a>

          <button
            onClick={toggleSound}
            aria-label="Sound umschalten"
            title={state.profile.soundEnabled ? 'Sound Effekte: An' : 'Sound Effekte: Aus'}
            className="rounded-xl border border-violet-200 bg-white p-2 text-slate-600 transition hover:border-violet-400 hover:text-violet-700 dark:border-violet-500/25 dark:bg-[#1d1436] dark:text-violet-200"
          >
            {state.profile.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-amber-500 dark:text-amber-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => (isDemoMode ? exitDemoMode() : enterDemoMode('midgame'))}
            title={
              isDemoMode
                ? 'Demo-Sandbox beenden und zu deinen echten Daten zurückkehren'
                : 'Sandboxed Demo-Modus starten zum gefahrlosen Testen'
            }
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-extrabold transition ${
              isDemoMode
                ? 'border-amber-400 bg-amber-400 text-amber-950 shadow-sm hover:bg-amber-300'
                : 'border-violet-200 bg-white text-violet-700 hover:border-amber-400 hover:bg-amber-50 dark:border-violet-500/30 dark:bg-[#1d1436] dark:text-amber-200'
            }`}
          >
            <FlaskConical className="h-4 w-4" />
            <span className="hidden xl:inline">{isDemoMode ? 'Demo aktiv' : 'Demo'}</span>
          </button>

          {renderDrivePill()}

          <button
            onClick={onOpenSettings}
            aria-label="Setup, Gemini-Links & Fächer"
            title="Setup, Gemini-Links & Fächer"
            className="flex items-center gap-1.5 rounded-xl border border-violet-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 transition hover:border-violet-400 hover:text-violet-800 dark:border-violet-500/25 dark:bg-[#1d1436] dark:text-violet-200 dark:hover:border-amber-400/50"
          >
            <Settings className="h-4 w-4" />
            <span className="hidden xl:inline">Setup</span>
          </button>
        </div>
      </div>
    </header>
  );
};
