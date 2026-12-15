import React, { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Compass,
  Gift,
  Lock,
  Rocket,
  Sparkles,
  Trees,
} from 'lucide-react';
import { computeActiveRpgBonuses, getDiscountedWorldCost } from '../data/rpgSystem';
import { ISLAND_WEATHER_CATALOG, normalizeIslandWeather } from '../data/skillUnlocks';
import { useLearningStore } from '../store/useLearningStore';
import { FocusRealm } from '../types/learning';
import { SHOP_GEAR_ITEMS, WORLD_ITEMS, WorldItemDef } from '../utils/workflow';
import { SurpriseSpotWidget } from './SurpriseSpotWidget';

interface MyWorldProps {
  focusRealm?: FocusRealm;
  onOpenShop?: () => void;
}

const ROADMAP_PHASES = [
  {
    phase: 'Phase 1 (Aktiv)',
    title: '2D-Lerninsel & Münz-Ausbau',
    desc: 'Verdiene Münzen durch echte Lernschritte und Weisheits-Funken durch Bibel & Bücher, um deine Insel auszubauen.',
    active: true,
  },
  {
    phase: 'Phase 2 (Aktiv)',
    title: 'Gefährten-Gear, Real-Life Shop & Überraschungswelt',
    desc: 'Ausrüstung für Fynn & Ollie, balancierter Real-Life Belohnungs-Shop (Gaming, Genuss, Ausgleich), Gutschein-Timer & tägliche Überraschungen.',
    active: true,
  },
  {
    phase: 'Phase 3 (Ausbau · Story & Welt)',
    title: 'Begehbare 2D-Insel & Story-Kampagne',
    desc: 'Mit Fynn & Ollie über die Insel laufen und fortlaufende Story-Kapitel erleben — verknüpft mit Modulen, Prüfungen & besonderen Überraschungs-Quests.',
    active: false,
  },
  {
    phase: 'Phase 4 (Zukunft · Ökosystem & 3D)',
    title: 'Cross-System Shop (Lehrersystem) & 3D-Adventure',
    desc: 'LernAtlas + dein Lehrersystem für den Unterricht verknüpfen Shop-Coins & Belohnungen aufeinander abgestimmt — plus begehbare 3D-Welt.',
    active: false,
  },
];

const PERSONAL_ITEM_IDS = new Set([
  'garden_sanctuary',
  'ollie_treehouse',
  'script_library',
  'ollie_lantern',
]);

export const MyWorld: React.FC<MyWorldProps> = ({ focusRealm = 'both', onOpenShop }) => {
  const { state, unlockWorldItem, petCompanion, setIslandWeather, themeMode } = useLearningStore();
  const isDark = themeMode !== 'light';
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [islandNote, setIslandNote] = useState<string | null>(null);
  const [shopFilter, setShopFilter] = useState<'all' | 'study' | 'personal'>('all');

  const coins = state.profile.coins ?? 0;
  const wisdomSparks = state.profile.wisdomSparks ?? 0;
  const unlocked = state.profile.unlockedWorldItems ?? [];
  const rpg = computeActiveRpgBonuses(state.profile);
  const rawWeather = normalizeIslandWeather(state.profile.activeIslandWeather);
  const activeWeather = rpg.unlockedWeatherIds.includes(rawWeather) ? rawWeather : 'auto';
  const useDarkSky = activeWeather === 'auto' ? isDark : activeWeather !== 'golden_hour';

  const has = (id: string) => unlocked.includes(id);
  const showOllieOnIsland =
    focusRealm !== 'study' ||
    has('ollie_treehouse') ||
    has('garden_sanctuary') ||
    has('ollie_lantern');

  const passedExamsCount = useMemo(
    () =>
      Object.values(state.profile.subjectExamConfigs ?? {}).filter(
        (cfg) => cfg.examOutcome === 'passed'
      ).length,
    [state.profile.subjectExamConfigs]
  );

  const filterList = (items: WorldItemDef[]) => {
    if (shopFilter === 'personal') {
      return items.filter((i) => PERSONAL_ITEM_IDS.has(i.id));
    }
    if (shopFilter === 'study') {
      return items.filter((i) => !PERSONAL_ITEM_IDS.has(i.id) || i.id === 'script_library');
    }
    return items;
  };

  const filteredBuildings = useMemo(() => filterList(WORLD_ITEMS), [shopFilter]);
  const filteredGear = useMemo(() => filterList(SHOP_GEAR_ITEMS), [shopFilter]);

  const builtCount = WORLD_ITEMS.filter((i) => has(i.id)).length;
  const progressPct = Math.round((builtCount / WORLD_ITEMS.length) * 100);

  const labelFill = (darkColor: string, lightColor = '#1e1633') =>
    isDark ? darkColor : lightColor;

  const renderShopCard = (item: WorldItemDef) => {
    const isUnlocked = has(item.id);
    const finalCost = getDiscountedWorldCost(item.cost, rpg.worldDiscountPct);
    const wisdomReq = item.wisdomCost ?? 0;
    const enoughCoins = coins >= finalCost;
    const enoughWisdom = wisdomSparks >= wisdomReq;
    const canAfford = enoughCoins && enoughWisdom;

    const missingParts: string[] = [];
    if (!enoughCoins) missingParts.push(`${finalCost - coins} Münzen`);
    if (!enoughWisdom) missingParts.push(`${wisdomReq - wisdomSparks} ✨`);

    return (
      <div
        key={item.id}
        onMouseEnter={() => setHoveredItemId(item.id)}
        onMouseLeave={() => setHoveredItemId(null)}
        className={`portal-card flex flex-col justify-between rounded-3xl border p-4 transition ${
          isUnlocked
            ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-400/50 dark:bg-emerald-950/25'
            : canAfford
            ? 'border-amber-300 bg-white dark:border-amber-400/55 dark:bg-[#1e1538]'
            : 'border-violet-200/80 bg-white/80 opacity-90 dark:border-violet-500/20 dark:bg-[#160f2b]'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-violet-800 dark:bg-violet-500/25 dark:text-amber-300">
              {item.badge}
            </span>
            <div className="flex items-center gap-2 font-mono-code text-xs font-extrabold">
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-200">
                <Coins className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />
                {rpg.worldDiscountPct > 0 && finalCost < item.cost ? (
                  <>
                    <span className="text-slate-400 line-through">{item.cost}</span>
                    <span className="text-emerald-600 dark:text-emerald-300">{finalCost}</span>
                  </>
                ) : (
                  finalCost
                )}
              </span>
              {wisdomReq > 0 && (
                <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[11px] text-violet-800 dark:bg-violet-500/25 dark:text-violet-200">
                  +{wisdomReq} ✨
                </span>
              )}
            </div>
          </div>
          <h3 className="mt-2.5 font-display text-base font-extrabold text-slate-900 dark:text-white">
            {item.name}
          </h3>
          <p className="mt-0.5 text-xs font-bold text-violet-700 dark:text-emerald-300">
            {item.tagline}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-violet-200/80">
            {item.description}
          </p>
        </div>

        <div className="mt-4">
          {isUnlocked ? (
            <div className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-100/80 py-2 text-xs font-extrabold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
              <Check className="h-4 w-4" />
              <span>{item.kind === 'gear' ? 'Ausgerüstet ✓' : 'Auf deiner Insel gebaut'}</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => unlockWorldItem(item.id)}
              className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                canAfford
                  ? 'game-btn-gold animate-shimmer'
                  : 'cursor-not-allowed border border-violet-200 bg-violet-50 text-slate-400 dark:border-violet-500/25 dark:bg-[#21183b] dark:text-violet-300/60'
              }`}
            >
              {canAfford ? (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {item.kind === 'gear' ? 'Freischalten' : 'Bauen'} ({finalCost} M
                    {wisdomReq > 0 ? ` + ${wisdomReq} ✨` : ''})
                  </span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span>Fehlt: {missingParts.join(' & ')}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-violet-200/80 p-5 shadow-xl dark:border-violet-500/30">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-amber-500 text-white shadow-md">
            <Trees className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-amber-300">
              Lern-Insel &amp; Ausrüstungs-Shop
            </div>
            <h1 className="font-display text-2xl font-black text-slate-900 sm:text-3xl dark:text-white">
              Deine Lern-Insel mit Fynn &amp; Ollie
            </h1>
            <p className="text-xs text-slate-600 dark:text-violet-200/85">
              Verdiente <strong>Gold-Münzen</strong> bauen deine Insel — <strong>✨ Weisheits-Funken</strong> aus Bibel &amp; Büchern schalten besondere Heiligtümer frei.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2.5 rounded-2xl border border-amber-300 bg-gradient-to-b from-amber-50 to-yellow-50 px-4 py-2.5 dark:border-amber-400/45 dark:from-amber-500/15 dark:to-yellow-500/10">
            <Coins className="h-5 w-5 text-amber-500 dark:text-amber-300" />
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800/80 dark:text-amber-200/80">
                Münzen
              </div>
              <div className="font-mono-code text-xl font-black text-amber-900 dark:text-amber-200">
                {coins}
              </div>
            </div>
          </div>

          <div
            className="flex items-center gap-2.5 rounded-2xl border border-violet-300 bg-violet-50 px-4 py-2.5 dark:border-violet-400/45 dark:bg-violet-500/15"
            title="Weisheits-Funken verdienst du durch Bibelverse & Bücher"
          >
            <Sparkles className="h-5 w-5 text-violet-600 dark:text-violet-300" />
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-violet-700/80 dark:text-violet-200/80">
                Weisheits-Funken
              </div>
              <div className="font-mono-code text-xl font-black text-violet-900 dark:text-violet-200">
                {wisdomSparks} ✨
              </div>
            </div>
          </div>

          {onOpenShop && (
            <button
              type="button"
              onClick={onOpenShop}
              className="game-btn-gold flex items-center gap-1.5 rounded-2xl px-4 py-3 text-xs font-extrabold"
            >
              <Gift className="h-4 w-4" />
              <span>Real-Life Shop</span>
            </button>
          )}
        </div>
      </div>

      <SurpriseSpotWidget currentView="world" onOpenShop={onOpenShop} />

      {/* Stylized Animated 2D Island Canvas (Theme-Aware Daylight vs Starlit Amethyst) */}
      <div className="glass-panel relative overflow-hidden rounded-3xl border border-violet-200/80 p-4 shadow-2xl dark:border-violet-500/30">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-violet-200">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 font-extrabold text-violet-800 dark:text-amber-200">
              <Compass className="h-4 w-4 text-amber-500 dark:text-amber-300" />
              <span>
                Bauwerke: {builtCount} / {WORLD_ITEMS.length} ({progressPct}%)
              </span>
            </span>
            <div className="hidden h-2 w-32 overflow-hidden rounded-full bg-violet-100 sm:block dark:bg-violet-950">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-600 to-amber-400 transition-all duration-500"
                style={{ width: `${Math.max(5, progressPct)}%` }}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {ISLAND_WEATHER_CATALOG.map((w) => {
              const isUnlocked = rpg.unlockedWeatherIds.includes(w.id);
              const isActive = activeWeather === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => setIslandWeather(w.id)}
                  title={
                    isUnlocked
                      ? `${w.name}: ${w.tagline}`
                      : `Gesperrt — Skilltree-Knoten «${w.requiredSkillName ?? w.requiredSkillId}»`
                  }
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                    isActive
                      ? 'border-amber-400 bg-amber-400/20 text-amber-700 dark:text-amber-200'
                      : isUnlocked
                      ? 'border-violet-200 bg-white/80 text-slate-600 hover:border-amber-400/60 dark:border-violet-500/25 dark:bg-[#1a1330] dark:text-violet-200'
                      : 'cursor-not-allowed border-slate-200/70 bg-slate-100/60 text-slate-400 opacity-65 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500'
                  }`}
                >
                  {!isUnlocked && <Lock className="h-2.5 w-2.5" />}
                  <span>{w.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <svg
          viewBox="0 0 900 380"
          className={`h-auto w-full rounded-2xl ${
            useDarkSky ? 'bg-[#120b24]' : 'bg-[#f4f0ff]'
          }`}
        >
          <defs>
            <linearGradient id="daySkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ede9fe" />
              <stop offset="55%" stopColor="#fef9e7" />
              <stop offset="100%" stopColor="#fef3c7" />
            </linearGradient>
            <linearGradient id="goldenSkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="45%" stopColor="#be123c" />
              <stop offset="82%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
            <linearGradient id="auroraRibbonA" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
              <stop offset="35%" stopColor="#34d399" stopOpacity="0.65" />
              <stop offset="65%" stopColor="#22d3ee" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="auroraRibbonB" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
              <stop offset="50%" stopColor="#a855f7" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="skyGlow" cx="50%" cy="25%" r="60%">
              <stop offset="0%" stopColor={activeWeather === 'fireflies' ? '#10b981' : '#a855f7'} stopOpacity="0.24" />
              <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#120b24" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="oceanGrad" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={
                  activeWeather === 'golden_hour'
                    ? '#b45309'
                    : activeWeather === 'aurora'
                    ? '#0f3d4c'
                    : useDarkSky
                    ? '#25184a'
                    : '#7dd3fc'
                }
              />
              <stop
                offset="100%"
                stopColor={
                  activeWeather === 'golden_hour'
                    ? '#451a03'
                    : activeWeather === 'aurora'
                    ? '#0b192c'
                    : useDarkSky
                    ? '#140c2b'
                    : '#38bdf8'
                }
              />
            </linearGradient>
            <linearGradient id="islandGrad" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={
                  activeWeather === 'golden_hour'
                    ? '#3f7d46'
                    : useDarkSky
                    ? '#2e7d5b'
                    : '#4ade80'
                }
              />
              <stop
                offset="100%"
                stopColor={
                  activeWeather === 'golden_hour'
                    ? '#244f2c'
                    : useDarkSky
                    ? '#1b4d3e'
                    : '#16a34a'
                }
              />
            </linearGradient>
          </defs>

          {/* Sky */}
          {activeWeather === 'golden_hour' ? (
            <>
              <rect width="900" height="255" fill="url(#goldenSkyGrad)" />
              <circle cx="710" cy="195" r="72" fill="#fde68a" opacity="0.26" />
              <circle cx="710" cy="195" r="40" fill="#fbbf24" opacity="0.88" />
              <circle cx="710" cy="195" r="24" fill="#fef9c3" opacity="0.95" />
            </>
          ) : useDarkSky ? (
            <>
              <rect width="900" height="380" fill="url(#skyGlow)" />
              <circle cx="110" cy="55" r="2" fill="#fde68a" className="animate-twinkle" />
              <circle cx="240" cy="38" r="1.6" fill="#ddd6fe" className="animate-twinkle" style={{ animationDelay: '0.8s' }} />
              <circle cx="330" cy="68" r="1.4" fill="#fde68a" className="animate-twinkle" style={{ animationDelay: '1.4s' }} />
              <circle cx="480" cy="45" r="2.1" fill="#fde047" className="animate-twinkle" style={{ animationDelay: '0.4s' }} />
              <circle cx="620" cy="34" r="1.6" fill="#ddd6fe" className="animate-twinkle" style={{ animationDelay: '1.9s' }} />
              <circle cx="710" cy="60" r="1.8" fill="#fde68a" className="animate-twinkle" style={{ animationDelay: '1.1s' }} />
              <circle cx="810" cy="42" r="2.2" fill="#fde047" className="animate-twinkle" style={{ animationDelay: '2.3s' }} />
            </>
          ) : (
            <>
              <rect width="900" height="250" fill="url(#daySkyGrad)" />
              {/* Radiant Golden Sun */}
              <circle cx="775" cy="66" r="46" fill="#fde68a" opacity="0.45" />
              <circle cx="775" cy="66" r="28" fill="#fbbf24" />
              {/* Drifting Fluffy Clouds */}
              <g className="animate-wave" opacity="0.88">
                <ellipse cx="185" cy="62" rx="34" ry="14" fill="#ffffff" />
                <ellipse cx="208" cy="56" rx="22" ry="12" fill="#ffffff" />
                <ellipse cx="520" cy="52" rx="38" ry="14" fill="#ffffff" />
                <ellipse cx="546" cy="47" rx="24" ry="12" fill="#ffffff" />
              </g>
            </>
          )}

          {/* Weather Overlay: Aurora Borealis */}
          {activeWeather === 'aurora' && (
            <g className="pointer-events-none">
              <path
                d="M40 96 Q210 26 420 84 T860 66 L860 128 Q640 148 420 120 T40 144 Z"
                fill="url(#auroraRibbonA)"
                className="animate-aurora-wave"
              />
              <path
                d="M110 62 Q330 14 560 72 T880 42 L880 96 Q610 118 350 86 T110 108 Z"
                fill="url(#auroraRibbonB)"
                className="animate-aurora-wave"
                style={{ animationDelay: '2.2s' }}
              />
            </g>
          )}

          {/* Weather Overlay: Starfall Shooting Stars */}
          {activeWeather === 'starfall' && (
            <g className="pointer-events-none">
              {[
                { x: 260, y: 28, delay: '0s' },
                { x: 560, y: 18, delay: '2.1s' },
                { x: 790, y: 42, delay: '4.2s' },
              ].map((st, idx) => (
                <g
                  key={`shoot-${idx}`}
                  className="animate-shooting-star"
                  style={{ animationDelay: st.delay }}
                >
                  <line
                    x1={st.x}
                    y1={st.y}
                    x2={st.x + 48}
                    y2={st.y - 24}
                    stroke="#e0f2fe"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <circle cx={st.x} cy={st.y} r="2.6" fill="#fef08a" />
                </g>
              ))}
            </g>
          )}

          {/* Ocean + Animated Waves */}
          <rect x="0" y="245" width="900" height="135" fill="url(#oceanGrad)" />
          <path
            d="M30 310 Q130 300 230 310 T430 310 T630 310 T850 310"
            stroke={isDark ? '#a78bfa' : '#ffffff'}
            strokeOpacity={isDark ? '0.28' : '0.55'}
            strokeWidth="2"
            fill="none"
            className="animate-wave"
          />
          <path
            d="M60 342 Q170 334 280 342 T480 342 T680 342 T870 342"
            stroke={isDark ? '#fde047' : '#ffffff'}
            strokeOpacity={isDark ? '0.16' : '0.4'}
            strokeWidth="1.5"
            fill="none"
            className="animate-wave"
            style={{ animationDelay: '1.5s' }}
          />

          {/* Island Sand & Grass */}
          <ellipse cx="450" cy="272" rx="355" ry="64" fill={isDark ? '#d4a373' : '#fde68a'} opacity="0.92" />
          <ellipse cx="450" cy="256" rx="325" ry="54" fill="url(#islandGrad)" />

          {/* Decorative Trees */}
          <g opacity="0.95">
            <rect x="190" y="218" width="8" height="24" fill="#78350f" />
            <circle cx="194" cy="208" r="18" fill="#15803d" />
            <rect x="702" y="218" width="8" height="24" fill="#78350f" />
            <circle cx="706" cy="208" r="18" fill="#166534" />
          </g>

          {/* 1. Campfire */}
          {has('campfire') ? (
            <g
              transform="translate(352, 228)"
              opacity={hoveredItemId && hoveredItemId !== 'campfire' ? 0.55 : 1}
              className="cursor-pointer"
              onClick={() =>
                setIslandNote('Lagerfeuer: Knistert warm — idealer Start für 20 Min. Pre-Study!')
              }
            >
              <circle cx="18" cy="28" r="24" fill="#f97316" opacity="0.25" />
              <line x1="8" y1="32" x2="28" y2="25" stroke="#78350f" strokeWidth="5" strokeLinecap="round" />
              <line x1="8" y1="25" x2="28" y2="32" stroke="#92400e" strokeWidth="5" strokeLinecap="round" />
              <g className="animate-flame">
                <path d="M18 4 C26 14 25 25 18 27 C11 25 10 14 18 4 Z" fill="#fb923c" />
                <path d="M18 11 C22 17 21 24 18 25 C15 24 14 17 18 11 Z" fill="#fde047" />
              </g>
              <text x="18" y="48" textAnchor="middle" fill={labelFill('#fed7aa')} fontSize="10" fontWeight="800">Lagerfeuer</text>
            </g>
          ) : (
            <g transform="translate(352, 232)" opacity={hoveredItemId === 'campfire' ? 0.9 : 0.45}>
              <circle cx="18" cy="22" r="14" stroke={hoveredItemId === 'campfire' ? '#f59e0b' : '#7c3aed'} strokeDasharray="4 4" fill="none" />
              <text x="18" y="44" textAnchor="middle" fill={labelFill('#c4b5fd', '#4c1d95')} fontSize="9" fontWeight="700">Lagerfeuer</text>
            </g>
          )}

          {/* 2. Fox Den */}
          {has('fox_den') ? (
            <g transform="translate(225, 194)" opacity={hoveredItemId && hoveredItemId !== 'fox_den' ? 0.55 : 1}>
              <path d="M0 54 L36 18 L72 54 Z" fill="#b45309" />
              <rect x="10" y="34" width="52" height="22" rx="4" fill="#92400e" />
              <path d="M27 56 C27 42 45 42 45 56 Z" fill="#1e1633" />
              <text x="36" y="72" textAnchor="middle" fill={labelFill('#fde68a')} fontSize="10" fontWeight="800">Fuchsbau</text>
            </g>
          ) : (
            <g transform="translate(235, 208)" opacity={hoveredItemId === 'fox_den' ? 0.9 : 0.45}>
              <rect x="0" y="0" width="52" height="36" rx="8" stroke={hoveredItemId === 'fox_den' ? '#f59e0b' : '#7c3aed'} strokeDasharray="4 4" fill="none" />
              <text x="26" y="50" textAnchor="middle" fill={labelFill('#c4b5fd', '#4c1d95')} fontSize="9" fontWeight="700">Fuchsbau</text>
            </g>
          )}

          {/* 3. Garten der Stille */}
          {has('garden_sanctuary') ? (
            <g transform="translate(302, 165)" opacity={hoveredItemId && hoveredItemId !== 'garden_sanctuary' ? 0.55 : 1}>
              <circle cx="30" cy="40" r="24" fill="#a855f7" opacity="0.16" />
              <path d="M8 46 Q30 22 52 46 Z" fill="#7c3aed" />
              <rect x="26" y="24" width="8" height="26" rx="2" fill="#e9d5ff" />
              <circle cx="30" cy="21" r="6" fill="#fbbf24" />
              <path d="M20 48 L40 48" stroke="#ddd6fe" strokeWidth="2.5" strokeLinecap="round" />
              <text x="30" y="64" textAnchor="middle" fill={labelFill('#ddd6fe')} fontSize="10" fontWeight="800">Garten der Stille</text>
            </g>
          ) : (
            <g transform="translate(306, 175)" opacity={hoveredItemId === 'garden_sanctuary' ? 0.9 : 0.45}>
              <circle cx="24" cy="22" r="17" stroke={hoveredItemId === 'garden_sanctuary' ? '#7c3aed' : '#7c3aed'} strokeDasharray="4 4" fill="none" />
              <text x="24" y="50" textAnchor="middle" fill={labelFill('#c4b5fd', '#4c1d95')} fontSize="9" fontWeight="700">Garten</text>
            </g>
          )}

          {/* 4. Mindmap Atelier */}
          {has('mindmap_tent') ? (
            <g transform="translate(495, 192)" opacity={hoveredItemId && hoveredItemId !== 'mindmap_tent' ? 0.55 : 1}>
              <rect x="6" y="22" width="66" height="34" rx="4" fill="#6d28d9" />
              <path d="M0 24 L39 0 L78 24 Z" fill="#8b5cf6" />
              <rect x="24" y="30" width="30" height="18" rx="2" fill="#ffffff" />
              <circle cx="32" cy="39" r="3" fill="#f59e0b" />
              <line x1="35" y1="39" x2="46" y2="35" stroke="#7c3aed" strokeWidth="1.5" />
              <line x1="35" y1="39" x2="46" y2="43" stroke="#10b981" strokeWidth="1.5" />
              <text x="39" y="72" textAnchor="middle" fill={labelFill('#ddd6fe')} fontSize="10" fontWeight="800">Mindmap-Atelier</text>
            </g>
          ) : (
            <g transform="translate(505, 208)" opacity={hoveredItemId === 'mindmap_tent' ? 0.9 : 0.45}>
              <rect x="0" y="0" width="58" height="36" rx="8" stroke={hoveredItemId === 'mindmap_tent' ? '#f59e0b' : '#7c3aed'} strokeDasharray="4 4" fill="none" />
              <text x="29" y="50" textAnchor="middle" fill={labelFill('#c4b5fd', '#4c1d95')} fontSize="9" fontWeight="700">Atelier</text>
            </g>
          )}

          {/* 5. Ollies Lese-Baumhaus */}
          {has('ollie_treehouse') ? (
            <g transform="translate(670, 146)" opacity={hoveredItemId && hoveredItemId !== 'ollie_treehouse' ? 0.55 : 1}>
              <rect x="28" y="42" width="12" height="58" fill="#78350f" />
              <circle cx="34" cy="40" r="30" fill="#16a34a" />
              <rect x="14" y="24" width="40" height="26" rx="4" fill="#b45309" />
              <path d="M10 26 L34 8 L58 26 Z" fill="#7c3aed" />
              <rect x="27" y="33" width="14" height="12" rx="2" fill="#fef3c7" />
              <text x="34" y="114" textAnchor="middle" fill={labelFill('#ddd6fe')} fontSize="10" fontWeight="800">Ollies Baumhaus</text>
            </g>
          ) : (
            <g transform="translate(662, 152)" opacity={hoveredItemId === 'ollie_treehouse' ? 0.9 : 0.45}>
              <rect x="4" y="0" width="48" height="38" rx="8" stroke={hoveredItemId === 'ollie_treehouse' ? '#7c3aed' : '#7c3aed'} strokeDasharray="4 4" fill="none" />
              <text x="28" y="-7" textAnchor="middle" fill={labelFill('#c4b5fd', '#4c1d95')} fontSize="9" fontWeight="700">Baumhaus</text>
            </g>
          )}

          {/* 6. Script Library */}
          {has('script_library') ? (
            <g transform="translate(585, 182)" opacity={hoveredItemId && hoveredItemId !== 'script_library' ? 0.55 : 1}>
              <rect x="4" y="22" width="68" height="40" rx="3" fill="#5b21b6" />
              <path d="M0 24 L38 4 L76 24 Z" fill="#f59e0b" />
              <rect x="14" y="32" width="16" height="20" fill="#fef3c7" rx="1" />
              <rect x="46" y="32" width="16" height="20" fill="#fef3c7" rx="1" />
              <text x="38" y="76" textAnchor="middle" fill={labelFill('#fde68a')} fontSize="10" fontWeight="800">Bibliothek</text>
            </g>
          ) : (
            <g transform="translate(595, 202)" opacity={hoveredItemId === 'script_library' ? 0.9 : 0.45}>
              <rect x="0" y="0" width="56" height="40" rx="8" stroke={hoveredItemId === 'script_library' ? '#f59e0b' : '#7c3aed'} strokeDasharray="4 4" fill="none" />
              <text x="28" y="54" textAnchor="middle" fill={labelFill('#c4b5fd', '#4c1d95')} fontSize="9" fontWeight="700">Bibliothek</text>
            </g>
          )}

          {/* 7. Observatory */}
          {has('observatory') ? (
            <g transform="translate(395, 128)" opacity={hoveredItemId && hoveredItemId !== 'observatory' ? 0.55 : 1}>
              <rect x="14" y="34" width="38" height="48" rx="4" fill="#6d28d9" />
              <path d="M12 36 C12 14 54 14 54 36 Z" fill="#fbbf24" />
              <line x1="42" y1="22" x2="66" y2="10" stroke="#fef08a" strokeWidth="5" strokeLinecap="round" />
              <text x="33" y="96" textAnchor="middle" fill={labelFill('#ddd6fe')} fontSize="10" fontWeight="800">Sternwarte</text>
            </g>
          ) : (
            <g transform="translate(400, 134)" opacity={hoveredItemId === 'observatory' ? 0.9 : 0.45}>
              <circle cx="28" cy="24" r="22" stroke={hoveredItemId === 'observatory' ? '#f59e0b' : '#7c3aed'} strokeDasharray="4 4" fill="none" />
              <text x="28" y="-6" textAnchor="middle" fill={labelFill('#c4b5fd', '#4c1d95')} fontSize="9" fontWeight="700">Sternwarte</text>
            </g>
          )}

          {/* 8. Lighthouse */}
          {has('lighthouse') ? (
            <g transform="translate(132, 126)" opacity={hoveredItemId && hoveredItemId !== 'lighthouse' ? 0.55 : 1}>
              <polygon points="32,8 78,-2 78,34 32,20" fill="#fde047" className="animate-beam" />
              <path d="M18 112 L24 34 L38 34 L44 112 Z" fill="#ffffff" />
              <rect x="21" y="56" width="20" height="14" fill="#7c3aed" />
              <rect x="19" y="82" width="24" height="14" fill="#7c3aed" />
              <rect x="22" y="20" width="18" height="14" rx="2" fill="#fde047" />
              <path d="M20 22 L31 10 L42 22 Z" fill="#f59e0b" />
              <text x="31" y="128" textAnchor="middle" fill={labelFill('#fef08a')} fontSize="10" fontWeight="800">Leuchtturm</text>
            </g>
          ) : (
            <g transform="translate(138, 175)" opacity={hoveredItemId === 'lighthouse' ? 0.9 : 0.45}>
              <rect x="10" y="0" width="28" height="62" rx="6" stroke={hoveredItemId === 'lighthouse' ? '#f59e0b' : '#7c3aed'} strokeDasharray="4 4" fill="none" />
              <text x="24" y="76" textAnchor="middle" fill={labelFill('#c4b5fd', '#4c1d95')} fontSize="9" fontWeight="700">Leuchtturm</text>
            </g>
          )}

          {/* Gear: Ruhmes-Banner */}
          {has('trophy_banner') && (
            <g transform="translate(544, 232)">
              <rect x="14" y="0" width="3.5" height="36" fill="#4c1d95" />
              <path d="M17.5 2 L44 8 L17.5 18 Z" fill="#f59e0b" />
              {Array.from({ length: Math.max(1, Math.min(4, passedExamsCount)) }).map((_, idx) => (
                <circle key={idx} cx={23 + idx * 5} cy={9.5} r={1.8} fill="#fef08a" />
              ))}
            </g>
          )}

          {/* Fynn standing in camp */}
          <g
            transform="translate(422, 224)"
            className="cursor-pointer"
            onClick={() => {
              petCompanion('fynn');
              setIslandNote(
                `Fynn (Bindung ${state.profile.fynnBondXp ?? 0}): „Jeder abgehakte Schritt lädt unsere Überraschungs-Truhe — schau ab und zu im Real-Life Shop vorbei!“`
              );
            }}
          >
            <ellipse cx="22" cy="40" rx="14" ry="4" fill="#000000" opacity="0.2" />
            <g transform="scale(0.68)">
              <path d="M12 28 L14 8 L28 20 Z" fill="#f97316" />
              <path d="M15 24 L16 12 L25 20 Z" fill="#fed7aa" />
              <path d="M52 28 L50 8 L36 20 Z" fill="#f97316" />
              <path d="M49 24 L48 12 L39 20 Z" fill="#fed7aa" />
              <ellipse cx="32" cy="36" rx="22" ry="18" fill="#fb923c" />
              <path d="M11 37 C16 34 24 38 32 52 C40 38 48 34 53 37 C49 48 41 55 32 55 C23 55 15 48 11 37 Z" fill="#fff7ed" />
              {has('fynn_scarf') && (
                <g>
                  <path d="M16 49 Q32 58 48 49" stroke="#fbbf24" strokeWidth="6" fill="none" strokeLinecap="round" />
                  <path d="M38 51 L46 62 L35 61 Z" fill="#f59e0b" />
                </g>
              )}
              <circle cx="23" cy="33" r="3" fill="#1e1633" />
              <circle cx="41" cy="33" r="3" fill="#1e1633" />
              <ellipse cx="32" cy="45" rx="3.2" ry="2.2" fill="#1e1633" />
            </g>
          </g>

          {/* Ollie standing near sanctuary */}
          {showOllieOnIsland && (
            <g
              transform="translate(465, 226)"
              className="cursor-pointer"
              onClick={() =>
                setIslandNote(
                  'Ollie: „Bibelverse & Bücher schenken dir ✨ Weisheits-Funken und heute +10% Studiums-XP!“'
                )
              }
            >
              {has('ollie_lantern') && (
                <g transform="translate(38, 6)">
                  <circle cx="0" cy="14" r="14" fill="#a855f7" opacity="0.25" />
                  <rect x="-4" y="8" width="8" height="11" rx="2" fill="#fde047" stroke="#6d28d9" strokeWidth="1.5" />
                  <line x1="0" y1="2" x2="0" y2="8" stroke="#cbd5e1" strokeWidth="1.5" />
                </g>
              )}
              <ellipse cx="18" cy="37" rx="12" ry="3.5" fill="#000000" opacity="0.2" />
              <g transform="scale(0.56)">
                <path d="M13 20 L18 10 L25 18 Z" fill="#8b5cf6" />
                <path d="M51 20 L46 10 L39 18 Z" fill="#8b5cf6" />
                <ellipse cx="32" cy="36" rx="21" ry="20" fill="#7c3aed" />
                <ellipse cx="32" cy="43" rx="14" ry="12" fill="#ede9fe" opacity="0.95" />
                <circle cx="23" cy="30" r="8" fill="#faf5ff" />
                <circle cx="41" cy="30" r="8" fill="#faf5ff" />
                <circle cx="23" cy="30" r="4" fill="#1e1633" />
                <circle cx="41" cy="30" r="4" fill="#1e1633" />
                <path d="M29 35 L35 35 L32 41 Z" fill="#fbbf24" />
              </g>
            </g>
          )}
          {/* Weather Overlay: Fireflies */}
          {activeWeather === 'fireflies' && (
            <g className="pointer-events-none">
              {[
                [210, 210, '0s'], [265, 240, '0.8s'], [320, 195, '1.5s'], [375, 245, '0.4s'],
                [440, 200, '2.1s'], [515, 232, '1.1s'], [580, 198, '2.8s'], [650, 224, '0.6s'],
                [705, 196, '1.9s'], [395, 165, '3.2s'], [485, 178, '2.4s'], [625, 250, '1.3s'],
              ].map(([fx, fy, delay], idx) => (
                <g
                  key={`ff-${idx}`}
                  className="animate-firefly"
                  style={{ animationDelay: String(delay) }}
                >
                  <circle cx={Number(fx)} cy={Number(fy)} r="6" fill="#bef264" opacity="0.24" />
                  <circle cx={Number(fx)} cy={Number(fy)} r="2.2" fill="#fef08a" />
                </g>
              ))}
            </g>
          )}
        </svg>
        {islandNote && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-2 text-xs font-bold text-amber-900 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200">
            <span>{islandNote}</span>
            <button
              type="button"
              onClick={() => setIslandNote(null)}
              className="text-[11px] font-extrabold underline"
            >
              OK
            </button>
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-slate-900 dark:text-amber-100">
          <Sparkles className="h-5 w-5 text-amber-500 dark:text-amber-400" />
          <span>Bauwerke für deine Lern-Insel ({filteredBuildings.length})</span>
        </h2>

        <div className="flex items-center gap-1.5 rounded-2xl border border-violet-200 bg-violet-50/90 p-1 dark:border-violet-500/25 dark:bg-[#130d24]">
          {(
            [
              { id: 'all', label: 'Alle' },
              { id: 'study', label: 'Studium & Basis' },
              { id: 'personal', label: 'Bibel & Bücher' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setShopFilter(tab.id)}
              className={`rounded-xl px-3 py-1 text-xs font-extrabold transition ${
                shopFilter === tab.id
                  ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-violet-800 dark:text-violet-300 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Buildings Shop Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredBuildings.map(renderShopCard)}
      </div>

      {/* Companion & Hero Gear Shop Section */}
      {filteredGear.length > 0 && (
        <div className="space-y-3 pt-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-slate-900 dark:text-violet-100">
            <Sparkles className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            <span>Gefährten- &amp; Helden-Ausrüstung ({filteredGear.length})</span>
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredGear.map(renderShopCard)}
          </div>
        </div>
      )}

      {/* Zukunfts-Roadmap: Phasen 1-4 */}
      <div className="glass-panel rounded-3xl border border-violet-200/80 p-5 dark:border-violet-500/25">
        <div className="mb-4 flex items-center gap-2">
          <Rocket className="h-5 w-5 text-violet-600 dark:text-amber-400" />
          <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
            Ausbau-Phasen deiner Lern-Welt (Zukunfts-Plan)
          </h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {ROADMAP_PHASES.map((p) => (
            <div
              key={p.phase}
              className={`rounded-2xl border p-3.5 ${
                p.active
                  ? 'border-emerald-300 bg-emerald-50/75 dark:border-emerald-400/45 dark:bg-emerald-500/10'
                  : 'border-violet-200/80 bg-white/80 dark:border-violet-500/20 dark:bg-[#140e27]'
              }`}
            >
              <div
                className={`text-[11px] font-extrabold uppercase tracking-wider ${
                  p.active
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-violet-700 dark:text-violet-300'
                }`}
              >
                {p.phase}
              </div>
              <div className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                {p.title}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-violet-200/75">
                {p.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
