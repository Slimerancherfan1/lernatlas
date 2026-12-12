import React, { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Compass,
  Lock,
  Rocket,
  Sparkles,
  Trees,
} from 'lucide-react';
import { computeActiveRpgBonuses, getDiscountedWorldCost } from '../data/rpgSystem';
import { useLearningStore } from '../store/useLearningStore';
import { FocusRealm } from '../types/learning';
import { SHOP_GEAR_ITEMS, WORLD_ITEMS, WorldItemDef } from '../utils/workflow';

interface MyWorldProps {
  focusRealm?: FocusRealm;
}

const ROADMAP_PHASES = [
  {
    phase: 'Phase 1 (Aktiv)',
    title: '2D-Lerninsel & Münz-Ausbau',
    desc: 'Verdiene Münzen durch echte Lernschritte und Weisheits-Funken durch Bibel & Bücher, um deine Insel auszubauen.',
    active: true,
  },
  {
    phase: 'Phase 2 (Aktiv · Starter)',
    title: 'Gefährten-Upgrades & Prüfungs-Banner',
    desc: 'Freischaltbare Ausrüstung für Fynn, Ollie & deinen Meilenstein-Helden sowie goldene Sterne für bestandene Prüfungen.',
    active: true,
  },
  {
    phase: 'Phase 3 (Ausbau)',
    title: 'Begehbare 2D-/Isometrie-Welt',
    desc: 'Mit Fynn & Ollie direkt über die Insel laufen, Gebäude anklicken und Mindmaps oder Curveball-Arenen direkt in der Welt betreten.',
    active: false,
  },
  {
    phase: 'Phase 4 (Zukunft)',
    title: '3D-Adventure-Welt',
    desc: 'Echte 3D-Lernwelt (Three.js / React Three Fiber), in der jedes Modul eine begehbare Landschaft mit geheimen Lern-Schätzen ist.',
    active: false,
  },
];

const PERSONAL_ITEM_IDS = new Set([
  'garden_sanctuary',
  'ollie_treehouse',
  'script_library',
  'ollie_lantern',
]);

export const MyWorld: React.FC<MyWorldProps> = ({ focusRealm = 'both' }) => {
  const { state, unlockWorldItem } = useLearningStore();
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [shopFilter, setShopFilter] = useState<'all' | 'study' | 'personal'>('all');

  const coins = state.profile.coins ?? 0;
  const wisdomSparks = state.profile.wisdomSparks ?? 0;
  const unlocked = state.profile.unlockedWorldItems ?? [];
  const rpg = computeActiveRpgBonuses(state.profile);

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
        className={`portal-card flex flex-col justify-between rounded-2xl border p-4 transition ${
          isUnlocked
            ? 'border-emerald-400/50 bg-emerald-950/20'
            : canAfford
            ? 'border-amber-400/50 bg-[#141f35]'
            : 'border-slate-800 bg-[#101728] opacity-90'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
              {item.badge}
            </span>
            <div className="flex items-center gap-2 font-mono-code text-xs font-bold">
              <span className="inline-flex items-center gap-1 text-amber-200">
                <Coins className="h-3.5 w-3.5 text-amber-300" />
                {rpg.worldDiscountPct > 0 && finalCost < item.cost ? (
                  <>
                    <span className="text-slate-500 line-through">{item.cost}</span>
                    <span className="text-emerald-300">{finalCost}</span>
                  </>
                ) : (
                  finalCost
                )}
              </span>
              {wisdomReq > 0 && (
                <span className="rounded bg-teal-500/20 px-1.5 py-0.5 text-[11px] text-teal-200">
                  +{wisdomReq} ✨
                </span>
              )}
            </div>
          </div>
          <h3 className="mt-2.5 text-base font-bold text-white">{item.name}</h3>
          <p className="mt-0.5 text-xs font-medium text-emerald-300">{item.tagline}</p>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">{item.description}</p>
        </div>

        <div className="mt-4">
          {isUnlocked ? (
            <div className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-xs font-bold text-emerald-200">
              <Check className="h-4 w-4" />
              <span>{item.kind === 'gear' ? 'Ausgerüstet ✓' : 'Auf deiner Insel gebaut'}</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => unlockWorldItem(item.id)}
              className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                canAfford
                  ? 'animate-shimmer bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-md hover:brightness-110'
                  : 'cursor-not-allowed border border-slate-700 bg-slate-800/70 text-slate-400'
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
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/35 p-5 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
            <Trees className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Lern-Insel &amp; Ausrüstungs-Shop
            </div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Deine Lern-Insel mit Fynn &amp; Ollie
            </h1>
            <p className="text-xs text-slate-300">
              Verdiente <strong>Münzen</strong> bauen deine Insel — <strong>✨ Weisheits-Funken</strong> aus Bibel &amp; Büchern schalten besondere Heiligtümer frei.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2.5 rounded-2xl border border-amber-400/45 bg-amber-500/15 px-4 py-2.5">
            <Coins className="h-5 w-5 text-amber-300" />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/80">
                Münzen
              </div>
              <div className="font-mono-code text-xl font-bold text-amber-200">{coins}</div>
            </div>
          </div>

          <div
            className="flex items-center gap-2.5 rounded-2xl border border-teal-400/45 bg-teal-500/15 px-4 py-2.5"
            title="Weisheits-Funken verdienst du durch Bibelverse & Bücher"
          >
            <Sparkles className="h-5 w-5 text-teal-300" />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-teal-200/80">
                Weisheits-Funken
              </div>
              <div className="font-mono-code text-xl font-bold text-teal-200">
                {wisdomSparks} ✨
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stylized Animated 2D Island Canvas */}
      <div className="glass-panel relative overflow-hidden rounded-3xl border border-emerald-400/30 p-4 shadow-2xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 font-semibold text-emerald-200">
              <Compass className="h-4 w-4 text-amber-300" />
              <span>
                Bauwerke: {builtCount} / {WORLD_ITEMS.length} ({progressPct}%)
              </span>
            </span>
            <div className="hidden h-2 w-32 overflow-hidden rounded-full bg-slate-800 sm:block">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all duration-500"
                style={{ width: `${Math.max(5, progressPct)}%` }}
              />
            </div>
          </div>
          <span className="text-[11px] text-slate-400">
            {showOllieOnIsland
              ? 'Fynn & Ollie wachen über deine Insel'
              : 'Fynn bewacht dein Basislager'}
          </span>
        </div>

        <svg viewBox="0 0 900 380" className="h-auto w-full rounded-2xl bg-[#091426]">
          <defs>
            <radialGradient id="skyGlow" cx="50%" cy="25%" r="60%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#091426" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="oceanGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f294a" />
              <stop offset="100%" stopColor="#08172c" />
            </linearGradient>
            <linearGradient id="islandGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2e7d5b" />
              <stop offset="100%" stopColor="#1b4d3e" />
            </linearGradient>
          </defs>

          {/* Sky & Twinkling Stars */}
          <rect width="900" height="380" fill="url(#skyGlow)" />
          <circle cx="110" cy="55" r="2" fill="#fde68a" className="animate-twinkle" />
          <circle cx="240" cy="38" r="1.6" fill="#bae6fd" className="animate-twinkle" style={{ animationDelay: '0.8s' }} />
          <circle cx="330" cy="68" r="1.4" fill="#e2e8f0" className="animate-twinkle" style={{ animationDelay: '1.4s' }} />
          <circle cx="480" cy="45" r="2.1" fill="#fde68a" className="animate-twinkle" style={{ animationDelay: '0.4s' }} />
          <circle cx="620" cy="34" r="1.6" fill="#bae6fd" className="animate-twinkle" style={{ animationDelay: '1.9s' }} />
          <circle cx="710" cy="60" r="1.8" fill="#e2e8f0" className="animate-twinkle" style={{ animationDelay: '1.1s' }} />
          <circle cx="810" cy="42" r="2.2" fill="#fde68a" className="animate-twinkle" style={{ animationDelay: '2.3s' }} />

          {/* Ocean + Animated Waves */}
          <rect x="0" y="245" width="900" height="135" fill="url(#oceanGrad)" />
          <path
            d="M30 310 Q130 300 230 310 T430 310 T630 310 T850 310"
            stroke="#38bdf8"
            strokeOpacity="0.24"
            strokeWidth="2"
            fill="none"
            className="animate-wave"
          />
          <path
            d="M60 342 Q170 334 280 342 T480 342 T680 342 T870 342"
            stroke="#7dd3fc"
            strokeOpacity="0.14"
            strokeWidth="1.5"
            fill="none"
            className="animate-wave"
            style={{ animationDelay: '1.5s' }}
          />

          {/* Island Sand & Grass */}
          <ellipse cx="450" cy="272" rx="355" ry="64" fill="#d4a373" opacity="0.88" />
          <ellipse cx="450" cy="256" rx="325" ry="54" fill="url(#islandGrad)" />

          {/* Decorative Trees */}
          <g opacity="0.9">
            <rect x="190" y="218" width="8" height="24" fill="#78350f" />
            <circle cx="194" cy="208" r="18" fill="#15803d" />
            <rect x="702" y="218" width="8" height="24" fill="#78350f" />
            <circle cx="706" cy="208" r="18" fill="#166534" />
          </g>

          {/* 1. Campfire */}
          {has('campfire') ? (
            <g transform="translate(352, 228)" opacity={hoveredItemId && hoveredItemId !== 'campfire' ? 0.55 : 1}>
              <circle cx="18" cy="28" r="24" fill="#f97316" opacity="0.25" />
              <line x1="8" y1="32" x2="28" y2="25" stroke="#78350f" strokeWidth="5" strokeLinecap="round" />
              <line x1="8" y1="25" x2="28" y2="32" stroke="#92400e" strokeWidth="5" strokeLinecap="round" />
              <g className="animate-flame">
                <path d="M18 4 C26 14 25 25 18 27 C11 25 10 14 18 4 Z" fill="#fb923c" />
                <path d="M18 11 C22 17 21 24 18 25 C15 24 14 17 18 11 Z" fill="#fde047" />
              </g>
              <text x="18" y="48" textAnchor="middle" fill="#fed7aa" fontSize="10" fontWeight="700">Lagerfeuer</text>
            </g>
          ) : (
            <g transform="translate(352, 232)" opacity={hoveredItemId === 'campfire' ? 0.85 : 0.35}>
              <circle cx="18" cy="22" r="14" stroke={hoveredItemId === 'campfire' ? '#fbbf24' : '#94a3b8'} strokeDasharray="4 4" fill="none" />
              <text x="18" y="44" textAnchor="middle" fill="#94a3b8" fontSize="9">Lagerfeuer</text>
            </g>
          )}

          {/* 2. Fox Den */}
          {has('fox_den') ? (
            <g transform="translate(225, 194)" opacity={hoveredItemId && hoveredItemId !== 'fox_den' ? 0.55 : 1}>
              <path d="M0 54 L36 18 L72 54 Z" fill="#b45309" />
              <rect x="10" y="34" width="52" height="22" rx="4" fill="#92400e" />
              <path d="M27 56 C27 42 45 42 45 56 Z" fill="#1e293b" />
              <text x="36" y="72" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="700">Fuchsbau</text>
            </g>
          ) : (
            <g transform="translate(235, 208)" opacity={hoveredItemId === 'fox_den' ? 0.85 : 0.35}>
              <rect x="0" y="0" width="52" height="36" rx="8" stroke={hoveredItemId === 'fox_den' ? '#fbbf24' : '#94a3b8'} strokeDasharray="4 4" fill="none" />
              <text x="26" y="50" textAnchor="middle" fill="#94a3b8" fontSize="9">Fuchsbau</text>
            </g>
          )}

          {/* 3. Garten der Stille */}
          {has('garden_sanctuary') ? (
            <g transform="translate(302, 165)" opacity={hoveredItemId && hoveredItemId !== 'garden_sanctuary' ? 0.55 : 1}>
              <circle cx="30" cy="40" r="24" fill="#38bdf8" opacity="0.14" />
              <path d="M8 46 Q30 22 52 46 Z" fill="#0f766e" />
              <rect x="26" y="24" width="8" height="26" rx="2" fill="#cbd5e1" />
              <circle cx="30" cy="21" r="6" fill="#fde68a" />
              <path d="M20 48 L40 48" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" />
              <text x="30" y="64" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontWeight="700">Garten der Stille</text>
            </g>
          ) : (
            <g transform="translate(306, 175)" opacity={hoveredItemId === 'garden_sanctuary' ? 0.85 : 0.35}>
              <circle cx="24" cy="22" r="17" stroke={hoveredItemId === 'garden_sanctuary' ? '#38bdf8' : '#94a3b8'} strokeDasharray="4 4" fill="none" />
              <text x="24" y="50" textAnchor="middle" fill="#94a3b8" fontSize="9">Garten</text>
            </g>
          )}

          {/* 4. Mindmap Atelier */}
          {has('mindmap_tent') ? (
            <g transform="translate(495, 192)" opacity={hoveredItemId && hoveredItemId !== 'mindmap_tent' ? 0.55 : 1}>
              <rect x="6" y="22" width="66" height="34" rx="4" fill="#0284c7" />
              <path d="M0 24 L39 0 L78 24 Z" fill="#38bdf8" />
              <rect x="24" y="30" width="30" height="18" rx="2" fill="#f8fafc" />
              <circle cx="32" cy="39" r="3" fill="#f59e0b" />
              <line x1="35" y1="39" x2="46" y2="35" stroke="#0284c7" strokeWidth="1.5" />
              <line x1="35" y1="39" x2="46" y2="43" stroke="#10b981" strokeWidth="1.5" />
              <text x="39" y="72" textAnchor="middle" fill="#bae6fd" fontSize="10" fontWeight="700">Mindmap-Atelier</text>
            </g>
          ) : (
            <g transform="translate(505, 208)" opacity={hoveredItemId === 'mindmap_tent' ? 0.85 : 0.35}>
              <rect x="0" y="0" width="58" height="36" rx="8" stroke={hoveredItemId === 'mindmap_tent' ? '#fbbf24' : '#94a3b8'} strokeDasharray="4 4" fill="none" />
              <text x="29" y="50" textAnchor="middle" fill="#94a3b8" fontSize="9">Atelier</text>
            </g>
          )}

          {/* 5. Ollies Lese-Baumhaus */}
          {has('ollie_treehouse') ? (
            <g transform="translate(670, 146)" opacity={hoveredItemId && hoveredItemId !== 'ollie_treehouse' ? 0.55 : 1}>
              <rect x="28" y="42" width="12" height="58" fill="#78350f" />
              <circle cx="34" cy="40" r="30" fill="#166534" />
              <rect x="14" y="24" width="40" height="26" rx="4" fill="#b45309" />
              <path d="M10 26 L34 8 L58 26 Z" fill="#38bdf8" />
              <rect x="27" y="33" width="14" height="12" rx="2" fill="#fef3c7" />
              <text x="34" y="114" textAnchor="middle" fill="#bae6fd" fontSize="10" fontWeight="700">Ollies Baumhaus</text>
            </g>
          ) : (
            <g transform="translate(675, 168)" opacity={hoveredItemId === 'ollie_treehouse' ? 0.85 : 0.35}>
              <rect x="4" y="0" width="48" height="38" rx="8" stroke={hoveredItemId === 'ollie_treehouse' ? '#38bdf8' : '#94a3b8'} strokeDasharray="4 4" fill="none" />
              <text x="28" y="52" textAnchor="middle" fill="#94a3b8" fontSize="9">Baumhaus</text>
            </g>
          )}

          {/* 6. Script Library */}
          {has('script_library') ? (
            <g transform="translate(585, 182)" opacity={hoveredItemId && hoveredItemId !== 'script_library' ? 0.55 : 1}>
              <rect x="4" y="22" width="68" height="40" rx="3" fill="#7c2d12" />
              <path d="M0 24 L38 4 L76 24 Z" fill="#d97706" />
              <rect x="14" y="32" width="16" height="20" fill="#fef3c7" rx="1" />
              <rect x="46" y="32" width="16" height="20" fill="#fef3c7" rx="1" />
              <text x="38" y="76" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="700">Bibliothek</text>
            </g>
          ) : (
            <g transform="translate(595, 202)" opacity={hoveredItemId === 'script_library' ? 0.85 : 0.35}>
              <rect x="0" y="0" width="56" height="40" rx="8" stroke={hoveredItemId === 'script_library' ? '#fbbf24' : '#94a3b8'} strokeDasharray="4 4" fill="none" />
              <text x="28" y="54" textAnchor="middle" fill="#94a3b8" fontSize="9">Bibliothek</text>
            </g>
          )}

          {/* 7. Observatory */}
          {has('observatory') ? (
            <g transform="translate(395, 128)" opacity={hoveredItemId && hoveredItemId !== 'observatory' ? 0.55 : 1}>
              <rect x="14" y="34" width="38" height="48" rx="4" fill="#475569" />
              <path d="M12 36 C12 14 54 14 54 36 Z" fill="#818cf8" />
              <line x1="42" y1="22" x2="66" y2="10" stroke="#e2e8f0" strokeWidth="5" strokeLinecap="round" />
              <text x="33" y="96" textAnchor="middle" fill="#c7d2fe" fontSize="10" fontWeight="700">Sternwarte</text>
            </g>
          ) : (
            <g transform="translate(400, 150)" opacity={hoveredItemId === 'observatory' ? 0.85 : 0.35}>
              <circle cx="28" cy="24" r="22" stroke={hoveredItemId === 'observatory' ? '#fbbf24' : '#94a3b8'} strokeDasharray="4 4" fill="none" />
              <text x="28" y="58" textAnchor="middle" fill="#94a3b8" fontSize="9">Sternwarte</text>
            </g>
          )}

          {/* 8. Lighthouse */}
          {has('lighthouse') ? (
            <g transform="translate(132, 126)" opacity={hoveredItemId && hoveredItemId !== 'lighthouse' ? 0.55 : 1}>
              <polygon points="32,8 78,-2 78,34 32,20" fill="#fde047" className="animate-beam" />
              <path d="M18 112 L24 34 L38 34 L44 112 Z" fill="#f8fafc" />
              <rect x="21" y="56" width="20" height="14" fill="#ef4444" />
              <rect x="19" y="82" width="24" height="14" fill="#ef4444" />
              <rect x="22" y="20" width="18" height="14" rx="2" fill="#fde047" />
              <path d="M20 22 L31 10 L42 22 Z" fill="#ef4444" />
              <text x="31" y="128" textAnchor="middle" fill="#fef08a" fontSize="10" fontWeight="700">Leuchtturm</text>
            </g>
          ) : (
            <g transform="translate(138, 175)" opacity={hoveredItemId === 'lighthouse' ? 0.85 : 0.35}>
              <rect x="10" y="0" width="28" height="62" rx="6" stroke={hoveredItemId === 'lighthouse' ? '#fbbf24' : '#94a3b8'} strokeDasharray="4 4" fill="none" />
              <text x="24" y="76" textAnchor="middle" fill="#94a3b8" fontSize="9">Leuchtturm</text>
            </g>
          )}

          {/* Gear: Ruhmes-Banner der Prüfungen */}
          {has('trophy_banner') && (
            <g transform="translate(544, 232)">
              <rect x="14" y="0" width="3.5" height="36" fill="#e2e8f0" />
              <path d="M17.5 2 L44 8 L17.5 18 Z" fill="#f59e0b" />
              {Array.from({ length: Math.max(1, Math.min(4, passedExamsCount)) }).map((_, idx) => (
                <circle key={idx} cx={23 + idx * 5} cy={9.5} r={1.8} fill="#fef08a" />
              ))}
            </g>
          )}

          {/* Fynn standing in camp (+ optional Forscher-Schal) */}
          <g transform="translate(422, 224)">
            <ellipse cx="22" cy="40" rx="14" ry="4" fill="#000000" opacity="0.25" />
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
              <circle cx="23" cy="33" r="3" fill="#0f172a" />
              <circle cx="41" cy="33" r="3" fill="#0f172a" />
              <ellipse cx="32" cy="45" rx="3.2" ry="2.2" fill="#1e293b" />
            </g>
          </g>

          {/* Ollie standing near sanctuary / library (+ optional Weisheits-Laterne) */}
          {showOllieOnIsland && (
            <g transform="translate(465, 226)">
              {has('ollie_lantern') && (
                <g transform="translate(38, 6)">
                  <circle cx="0" cy="14" r="14" fill="#2dd4bf" opacity="0.25" />
                  <rect x="-4" y="8" width="8" height="11" rx="2" fill="#fde047" stroke="#0f766e" strokeWidth="1.5" />
                  <line x1="0" y1="2" x2="0" y2="8" stroke="#cbd5e1" strokeWidth="1.5" />
                </g>
              )}
              <ellipse cx="18" cy="37" rx="12" ry="3.5" fill="#000000" opacity="0.25" />
              <g transform="scale(0.56)">
                <path d="M13 20 L18 10 L25 18 Z" fill="#38bdf8" />
                <path d="M51 20 L46 10 L39 18 Z" fill="#38bdf8" />
                <ellipse cx="32" cy="36" rx="21" ry="20" fill="#0284c7" />
                <ellipse cx="32" cy="43" rx="14" ry="12" fill="#bae6fd" opacity="0.9" />
                <circle cx="23" cy="30" r="8" fill="#e0f2fe" />
                <circle cx="41" cy="30" r="8" fill="#e0f2fe" />
                <circle cx="23" cy="30" r="4" fill="#0f172a" />
                <circle cx="41" cy="30" r="4" fill="#0f172a" />
                <path d="M29 35 L35 35 L32 41 Z" fill="#fbbf24" />
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-amber-100">
          <Sparkles className="h-5 w-5 text-amber-400" />
          <span>Bauwerke für deine Lern-Insel ({filteredBuildings.length})</span>
        </h2>

        <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/70 p-1">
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
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                shopFilter === tab.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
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
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-sky-100">
            <Sparkles className="h-5 w-5 text-sky-400" />
            <span>Gefährten- &amp; Helden-Ausrüstung ({filteredGear.length})</span>
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredGear.map(renderShopCard)}
          </div>
        </div>
      )}

      {/* Zukunfts-Roadmap: Phasen 1-4 */}
      <div className="rounded-2xl border border-sky-500/25 bg-[#121a2d] p-5">
        <div className="mb-4 flex items-center gap-2">
          <Rocket className="h-5 w-5 text-sky-400" />
          <h2 className="font-display text-lg font-bold text-sky-100">
            Ausbau-Phasen deiner Lern-Welt (Zukunfts-Plan)
          </h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {ROADMAP_PHASES.map((p) => (
            <div
              key={p.phase}
              className={`rounded-xl border p-3.5 ${
                p.active
                  ? 'border-emerald-400/45 bg-emerald-500/10'
                  : 'border-slate-800 bg-slate-900/60'
              }`}
            >
              <div
                className={`text-[11px] font-bold uppercase tracking-wider ${
                  p.active ? 'text-emerald-300' : 'text-sky-300'
                }`}
              >
                {p.phase}
              </div>
              <div className="mt-1 text-sm font-bold text-white">{p.title}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
