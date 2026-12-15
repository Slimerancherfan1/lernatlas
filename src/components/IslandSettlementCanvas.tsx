import React from 'react';
import {
  getCropDef,
  getDecorDef,
  ISLAND_PLACEMENT_SLOTS,
  SETTLEMENT_BUILDINGS,
} from '../data/islandFarm';
import {
  IslandFarmPlot,
  IslandFarmState,
  IslandWeatherId,
  SettlementBuildingId,
} from '../types/learning';

interface IslandSettlementCanvasProps {
  farm: IslandFarmState;
  activeWeather: IslandWeatherId;
  isDark: boolean;
  unlockedWorldItems: string[];
  passedExamsCount: number;
  fynnBondXp: number;
  showOllie: boolean;
  placementMode: boolean;
  selectedPlaceItem: { kind: 'decor'; id: string } | { kind: 'companion'; id: 'fynn' | 'ollie' } | null;
  selectedPlotId: string | null;
  onSelectPlot: (plot: IslandFarmPlot) => void;
  onSelectBuilding: (buildingId: SettlementBuildingId) => void;
  onClickSlot: (slotId: string) => void;
  onPetCompanion: (companion: 'fynn' | 'ollie') => void;
}

const PLOT_COORDS: Array<{ x: number; y: number }> = [
  { x: 318, y: 288 },
  { x: 374, y: 288 },
  { x: 430, y: 288 },
  { x: 486, y: 288 },
  { x: 542, y: 288 },
  { x: 598, y: 288 },
  { x: 374, y: 326 },
  { x: 458, y: 326 },
  { x: 542, y: 326 },
];

function renderDecorSvg(decorId: string, isDark: boolean): React.ReactNode {
  switch (decorId) {
    case 'decor_lantern_post':
      return (
        <g>
          <circle cx="0" cy="-14" r="14" fill="#fbbf24" opacity="0.22" />
          <rect x="-1.8" y="-14" width="3.6" height="22" fill="#78350f" />
          <rect x="-5" y="-20" width="10" height="8" rx="2" fill="#fde047" stroke="#92400e" strokeWidth="1.2" />
          <path d="M-7 -20 L0 -25 L7 -20 Z" fill="#b45309" />
        </g>
      );
    case 'decor_flower_bed':
      return (
        <g>
          <ellipse cx="0" cy="4" rx="16" ry="7" fill="#15803d" />
          <circle cx="-7" cy="2" r="3.2" fill="#fbbf24" />
          <circle cx="0" cy="-1" r="3.5" fill="#f43f5e" />
          <circle cx="7" cy="3" r="3.2" fill="#38bdf8" />
          <circle cx="-2" cy="5" r="2.6" fill="#fef08a" />
        </g>
      );
    case 'decor_rune_stone':
      return (
        <g>
          <circle cx="0" cy="-6" r="16" fill="#38bdf8" opacity="0.16" />
          <path d="M-9 8 L-6 -14 L0 -20 L6 -14 L9 8 Z" fill={isDark ? '#334155' : '#64748b'} stroke="#94a3b8" strokeWidth="1.2" />
          <path d="M0 -13 L0 1 M-3 -7 L3 -3" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'decor_knight_banner':
      return (
        <g>
          <rect x="-2" y="-24" width="3.5" height="32" fill="#92400e" />
          <path d="M1.5 -22 L18 -17 L14 -11 L18 -5 L1.5 -2 Z" fill="#be123c" stroke="#fbbf24" strokeWidth="1.2" />
          <circle cx="8" cy="-12" r="2.5" fill="#fde047" />
        </g>
      );
    case 'decor_well':
      return (
        <g>
          <ellipse cx="0" cy="6" rx="13" ry="6" fill="#64748b" />
          <rect x="-11" y="-2" width="22" height="8" rx="2" fill="#94a3b8" />
          <ellipse cx="0" cy="-2" rx="9" ry="3.5" fill="#38bdf8" />
          <line x1="-9" y1="-2" x2="-9" y2="-16" stroke="#78350f" strokeWidth="2.5" />
          <line x1="9" y1="-2" x2="9" y2="-16" stroke="#78350f" strokeWidth="2.5" />
          <path d="M-13 -15 L0 -23 L13 -15 Z" fill="#b45309" />
        </g>
      );
    case 'decor_beehive':
      return (
        <g>
          <rect x="-9" y="-8" width="18" height="16" rx="6" fill="#f59e0b" stroke="#92400e" strokeWidth="1.2" />
          <line x1="-8" y1="-3" x2="8" y2="-3" stroke="#b45309" strokeWidth="1.5" />
          <line x1="-8" y1="2" x2="8" y2="2" stroke="#b45309" strokeWidth="1.5" />
          <circle cx="0" cy="4" r="2.4" fill="#451a03" />
        </g>
      );
    case 'decor_firefly_jar':
      return (
        <g>
          <circle cx="0" cy="-8" r="15" fill="#a3e635" opacity="0.2" />
          <rect x="-6" y="-14" width="12" height="16" rx="4" fill="#1e293b" stroke="#bef264" strokeWidth="1.4" />
          <circle cx="-2" cy="-8" r="2" fill="#fef08a" />
          <circle cx="2" cy="-4" r="1.8" fill="#bef264" />
        </g>
      );
    case 'decor_windmill':
      return (
        <g>
          <path d="M-7 8 L-4 -14 L4 -14 L7 8 Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />
          <circle cx="0" cy="-12" r="3" fill="#b45309" />
          <line x1="-13" y1="-12" x2="13" y2="-12" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="0" y1="-25" x2="0" y2="1" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case 'companion_milo_cat':
      return (
        <g>
          <ellipse cx="0" cy="6" rx="10" ry="3" fill="#000" opacity="0.2" />
          <ellipse cx="0" cy="1" rx="9" ry="6" fill="#f59e0b" />
          <circle cx="-5" cy="-4" r="5" fill="#fb923c" />
          <polygon points="-9,-7 -7,-12 -4,-8" fill="#ea580c" />
          <polygon points="-5,-8 -2,-12 -1,-7" fill="#ea580c" />
          <circle cx="-6.5" cy="-4.5" r="1" fill="#1e1633" />
          <circle cx="-3.5" cy="-4.5" r="1" fill="#1e1633" />
        </g>
      );
    case 'companion_wisp':
      return (
        <g>
          <circle cx="0" cy="-6" r="13" fill="#22d3ee" opacity="0.24" />
          <circle cx="0" cy="-6" r="6.5" fill="#67e8f9" />
          <circle cx="-2" cy="-7" r="1.3" fill="#0f172a" />
          <circle cx="2" cy="-7" r="1.3" fill="#0f172a" />
        </g>
      );
    default:
      return <circle cx="0" cy="0" r="8" fill="#fbbf24" />;
  }
}

export const IslandSettlementCanvas: React.FC<IslandSettlementCanvasProps> = ({
  farm,
  activeWeather,
  isDark,
  unlockedWorldItems,
  passedExamsCount,
  fynnBondXp,
  showOllie,
  placementMode,
  selectedPlaceItem,
  selectedPlotId,
  onSelectPlot,
  onSelectBuilding,
  onClickSlot,
  onPetCompanion,
}) => {
  const useDarkSky = activeWeather === 'auto' ? isDark : activeWeather !== 'golden_hour';
  const labelFill = (darkColor: string, lightColor = '#1e1633') =>
    useDarkSky ? darkColor : lightColor;

  const hasLegacy = (id: string) => unlockedWorldItems.includes(id);
  const bLv = (id: SettlementBuildingId) => farm.buildings[id] ?? 0;

  const fynnSlot =
    ISLAND_PLACEMENT_SLOTS.find((s) => s.id === (farm.companionSlots?.fynn ?? 'slot-companion-a')) ??
    ISLAND_PLACEMENT_SLOTS[8];
  const ollieSlot =
    ISLAND_PLACEMENT_SLOTS.find((s) => s.id === (farm.companionSlots?.ollie ?? 'slot-companion-b')) ??
    ISLAND_PLACEMENT_SLOTS[9];

  const renderLevelStars = (lv: number, x: number, y: number) => {
    if (lv <= 0) return null;
    return (
      <g transform={`translate(${x}, ${y})`}>
        {Array.from({ length: lv }).map((_, idx) => (
          <circle
            key={idx}
            cx={(idx - (lv - 1) / 2) * 8}
            cy={0}
            r="2.6"
            fill="#fde047"
            stroke="#92400e"
            strokeWidth="0.7"
          />
        ))}
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 900 430"
      className={`h-auto w-full rounded-2xl ${useDarkSky ? 'bg-[#100a1f]' : 'bg-[#f4f0ff]'}`}
    >
      <defs>
        <linearGradient id="farmDaySky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ede9fe" />
          <stop offset="58%" stopColor="#fef9e7" />
          <stop offset="100%" stopColor="#fef3c7" />
        </linearGradient>
        <linearGradient id="farmGoldenSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="45%" stopColor="#be123c" />
          <stop offset="82%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
        <linearGradient id="farmAuroraA" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
          <stop offset="35%" stopColor="#34d399" stopOpacity="0.62" />
          <stop offset="65%" stopColor="#22d3ee" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="farmNightGlow" cx="50%" cy="22%" r="62%">
          <stop offset="0%" stopColor={activeWeather === 'fireflies' ? '#10b981' : '#be123c'} stopOpacity="0.22" />
          <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#100a1f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="farmOcean" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={
              activeWeather === 'golden_hour'
                ? '#b45309'
                : activeWeather === 'aurora'
                ? '#0f3d4c'
                : useDarkSky
                ? '#1f163c'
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
                ? '#0e0920'
                : '#38bdf8'
            }
          />
        </linearGradient>
        <linearGradient id="farmIslandGrass" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={
              activeWeather === 'golden_hour'
                ? '#3f7d46'
                : useDarkSky
                ? '#265c47'
                : '#4ade80'
            }
          />
          <stop
            offset="100%"
            stopColor={
              activeWeather === 'golden_hour'
                ? '#234c2b'
                : useDarkSky
                ? '#15382c'
                : '#16a34a'
            }
          />
        </linearGradient>
      </defs>

      {/* Sky */}
      {activeWeather === 'golden_hour' ? (
        <>
          <rect width="900" height="270" fill="url(#farmGoldenSky)" />
          <circle cx="725" cy="185" r="68" fill="#fde68a" opacity="0.24" />
          <circle cx="725" cy="185" r="36" fill="#fbbf24" opacity="0.9" />
        </>
      ) : useDarkSky ? (
        <>
          <rect width="900" height="430" fill="url(#farmNightGlow)" />
          {[
            [105, 48, 2, '0s'],
            [230, 34, 1.6, '0.7s'],
            [355, 58, 1.5, '1.3s'],
            [495, 40, 2.1, '0.4s'],
            [635, 30, 1.7, '1.8s'],
            [740, 56, 1.9, '1.0s'],
            [825, 38, 2.2, '2.2s'],
          ].map(([cx, cy, r, delay], i) => (
            <circle
              key={`star-${i}`}
              cx={Number(cx)}
              cy={Number(cy)}
              r={Number(r)}
              fill="#fde68a"
              className="animate-twinkle"
              style={{ animationDelay: String(delay) }}
            />
          ))}
        </>
      ) : (
        <>
          <rect width="900" height="265" fill="url(#farmDaySky)" />
          <circle cx="775" cy="64" r="42" fill="#fde68a" opacity="0.45" />
          <circle cx="775" cy="64" r="25" fill="#fbbf24" />
        </>
      )}

      {/* Weather Overlays */}
      {activeWeather === 'aurora' && (
        <path
          d="M40 94 Q220 22 430 82 T860 60 L860 124 Q640 146 430 118 T40 140 Z"
          fill="url(#farmAuroraA)"
          className="animate-aurora-wave pointer-events-none"
        />
      )}
      {activeWeather === 'starfall' && (
        <g className="pointer-events-none">
          {[
            { x: 250, y: 26, delay: '0s' },
            { x: 540, y: 20, delay: '2.0s' },
            { x: 785, y: 40, delay: '4.0s' },
          ].map((st, idx) => (
            <g key={`shoot-${idx}`} className="animate-shooting-star" style={{ animationDelay: st.delay }}>
              <line x1={st.x} y1={st.y} x2={st.x + 48} y2={st.y - 24} stroke="#e0f2fe" strokeWidth="2" strokeLinecap="round" />
              <circle cx={st.x} cy={st.y} r="2.6" fill="#fef08a" />
            </g>
          ))}
        </g>
      )}

      {/* Ocean */}
      <rect x="0" y="255" width="900" height="175" fill="url(#farmOcean)" />
      <path
        d="M25 365 Q135 356 245 365 T465 365 T685 365 T875 365"
        stroke={useDarkSky ? '#fbbf24' : '#ffffff'}
        strokeOpacity={useDarkSky ? '0.2' : '0.5'}
        strokeWidth="2"
        fill="none"
        className="animate-wave"
      />
      <path
        d="M55 398 Q175 390 295 398 T535 398 T775 398"
        stroke={useDarkSky ? '#a78bfa' : '#ffffff'}
        strokeOpacity={useDarkSky ? '0.2' : '0.35'}
        strokeWidth="1.5"
        fill="none"
        className="animate-wave"
        style={{ animationDelay: '1.4s' }}
      />

      {/* Island Base: Beach + Terraced Grass */}
      <ellipse cx="450" cy="296" rx="390" ry="86" fill={useDarkSky ? '#b58457' : '#fde68a'} opacity="0.92" />
      <ellipse cx="450" cy="276" rx="362" ry="74" fill="url(#farmIslandGrass)" />
      {/* Fertile Farmland Terrace */}
      <rect
        x="284"
        y="264"
        width="348"
        height="88"
        rx="20"
        fill={useDarkSky ? '#42291a' : '#92400e'}
        opacity="0.45"
        stroke={useDarkSky ? '#b45309' : '#78350f'}
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />

      {/* Legacy Lighthouse on Far Left Cliff if unlocked */}
      {hasLegacy('lighthouse') && (
        <g transform="translate(88, 128)" opacity="0.95">
          <polygon points="30,10 74,0 74,34 30,22" fill="#fde047" className="animate-beam" />
          <path d="M18 110 L23 34 L36 34 L41 110 Z" fill="#ffffff" />
          <rect x="20" y="56" width="19" height="12" fill="#be123c" />
          <rect x="19" y="80" width="21" height="12" fill="#be123c" />
          <rect x="21" y="20" width="17" height="14" rx="2" fill="#fde047" />
          <path d="M19 22 L30 10 L41 22 Z" fill="#f59e0b" />
        </g>
      )}

      {/* ==================== 6 SETTLEMENT BUILDINGS ==================== */}

      {/* 1. Ritter-Hof (Homestead) */}
      <g
        transform="translate(178, 178)"
        className="cursor-pointer"
        onClick={() => onSelectBuilding('homestead')}
      >
        {bLv('homestead') > 0 ? (
          <>
            <rect x="8" y="28" width="66" height="38" rx="4" fill="#78350f" stroke="#fbbf24" strokeWidth={bLv('homestead') >= 3 ? 2 : 1} />
            <path d="M2 30 L41 4 L80 30 Z" fill={bLv('homestead') >= 2 ? '#be123c' : '#b45309'} />
            <rect x="18" y="38" width="13" height="13" rx="2" fill="#fef08a" />
            <rect x="51" y="38" width="13" height="13" rx="2" fill="#fef08a" />
            <rect x="35" y="44" width="12" height="22" rx="2" fill="#451a03" />
            {bLv('homestead') >= 2 && (
              <rect x="60" y="10" width="8" height="16" fill="#64748b" />
            )}
          </>
        ) : (
          <rect x="10" y="24" width="60" height="38" rx="8" stroke="#f59e0b" strokeDasharray="4 4" fill="#00000022" />
        )}
        {renderLevelStars(bLv('homestead'), 41, 75)}
        <text x="41" y="88" textAnchor="middle" fill={labelFill('#fde68a')} fontSize="10" fontWeight="800">
          Hof {bLv('homestead') > 0 ? `St.${bLv('homestead')}` : '(Bauplatz)'}
        </text>
      </g>

      {/* 2. Runen-Schmiede (Smithy) */}
      <g
        transform="translate(274, 162)"
        className="cursor-pointer"
        onClick={() => onSelectBuilding('smithy')}
      >
        {bLv('smithy') > 0 ? (
          <>
            <circle cx="38" cy="42" r="24" fill="#f43f5e" opacity={0.14 + bLv('smithy') * 0.06} />
            <rect x="10" y="28" width="56" height="34" rx="4" fill="#334155" stroke="#f43f5e" strokeWidth="1.3" />
            <path d="M4 30 L38 10 L72 30 Z" fill="#1e293b" />
            <rect x="26" y="42" width="24" height="16" rx="3" fill="#f97316" />
            <rect x="30" y="46" width="16" height="10" rx="2" fill="#fde047" />
          </>
        ) : (
          <rect x="12" y="24" width="52" height="36" rx="8" stroke="#f43f5e" strokeDasharray="4 4" fill="#00000022" />
        )}
        {renderLevelStars(bLv('smithy'), 38, 70)}
        <text x="38" y="83" textAnchor="middle" fill={labelFill('#fda4af')} fontSize="10" fontWeight="800">
          Schmiede {bLv('smithy') > 0 ? `St.${bLv('smithy')}` : ''}
        </text>
      </g>

      {/* 3. Heiligtum der Stille (Sanctuary) */}
      <g
        transform="translate(410, 134)"
        className="cursor-pointer"
        onClick={() => onSelectBuilding('sanctuary')}
      >
        {bLv('sanctuary') > 0 ? (
          <>
            <circle cx="40" cy="40" r="28" fill="#38bdf8" opacity={0.14 + bLv('sanctuary') * 0.06} />
            <rect x="16" y="28" width="48" height="40" rx="4" fill="#4c1d95" stroke="#38bdf8" strokeWidth="1.4" />
            <path d="M12 30 L40 4 L68 30 Z" fill="#6d28d9" />
            <circle cx="40" cy="44" r="9" fill="#bae6fd" />
            <circle cx="40" cy="44" r="4.5" fill="#fbbf24" />
          </>
        ) : (
          <circle cx="40" cy="44" r="22" stroke="#38bdf8" strokeDasharray="4 4" fill="#00000022" />
        )}
        {renderLevelStars(bLv('sanctuary'), 40, 77)}
        <text x="40" y="90" textAnchor="middle" fill={labelFill('#bae6fd')} fontSize="10" fontWeight="800">
          Heiligtum {bLv('sanctuary') > 0 ? `St.${bLv('sanctuary')}` : ''}
        </text>
      </g>

      {/* 4. Archiv-Bibliothek (Library) */}
      <g
        transform="translate(544, 158)"
        className="cursor-pointer"
        onClick={() => onSelectBuilding('library')}
      >
        {bLv('library') > 0 ? (
          <>
            <rect x="8" y="24" width="64" height="40" rx="4" fill="#5b21b6" stroke="#fbbf24" strokeWidth="1.2" />
            <path d="M2 26 L40 6 L78 26 Z" fill="#f59e0b" />
            <rect x="18" y="34" width="14" height="20" rx="1.5" fill="#fef3c7" />
            <rect x="48" y="34" width="14" height="20" rx="1.5" fill="#fef3c7" />
          </>
        ) : (
          <rect x="10" y="24" width="58" height="36" rx="8" stroke="#a855f7" strokeDasharray="4 4" fill="#00000022" />
        )}
        {renderLevelStars(bLv('library'), 40, 72)}
        <text x="40" y="85" textAnchor="middle" fill={labelFill('#ddd6fe')} fontSize="10" fontWeight="800">
          Bibliothek {bLv('library') > 0 ? `St.${bLv('library')}` : ''}
        </text>
      </g>

      {/* 5. Ritter-Taverne (Tavern) */}
      <g
        transform="translate(646, 174)"
        className="cursor-pointer"
        onClick={() => onSelectBuilding('tavern')}
      >
        {bLv('tavern') > 0 ? (
          <>
            <circle cx="38" cy="44" r="22" fill="#fb923c" opacity="0.2" />
            <rect x="8" y="28" width="60" height="36" rx="4" fill="#9a3412" stroke="#fbbf24" strokeWidth="1.2" />
            <path d="M2 30 L38 8 L74 30 Z" fill="#7c2d12" />
            <rect x="18" y="38" width="14" height="12" rx="2" fill="#fde047" />
            <rect x="44" y="38" width="14" height="12" rx="2" fill="#fde047" />
          </>
        ) : (
          <rect x="10" y="26" width="56" height="36" rx="8" stroke="#fb923c" strokeDasharray="4 4" fill="#00000022" />
        )}
        {renderLevelStars(bLv('tavern'), 38, 72)}
        <text x="38" y="85" textAnchor="middle" fill={labelFill('#fed7aa')} fontSize="10" fontWeight="800">
          Taverne {bLv('tavern') > 0 ? `St.${bLv('tavern')}` : ''}
        </text>
      </g>

      {/* 6. Handelsposten (Trading Post) */}
      <g
        transform="translate(702, 238)"
        className="cursor-pointer"
        onClick={() => onSelectBuilding('trading_post')}
      >
        {bLv('trading_post') > 0 ? (
          <>
            <rect x="8" y="24" width="56" height="30" rx="3" fill="#065f46" stroke="#34d399" strokeWidth="1.3" />
            <path d="M2 24 L12 10 L60 10 L70 24 Z" fill="#10b981" />
            <rect x="20" y="32" width="32" height="14" rx="2" fill="#fef3c7" />
          </>
        ) : (
          <rect x="10" y="20" width="52" height="32" rx="8" stroke="#10b981" strokeDasharray="4 4" fill="#00000022" />
        )}
        {renderLevelStars(bLv('trading_post'), 36, 62)}
        <text x="36" y="75" textAnchor="middle" fill={labelFill('#6ee7b7')} fontSize="10" fontWeight="800">
          Handel {bLv('trading_post') > 0 ? `St.${bLv('trading_post')}` : ''}
        </text>
      </g>

      {/* Legacy Trophy Banner */}
      {hasLegacy('trophy_banner') && (
        <g transform="translate(362, 212)">
          <rect x="12" y="0" width="3.5" height="34" fill="#4c1d95" />
          <path d="M15.5 2 L42 8 L15.5 18 Z" fill="#f59e0b" />
          {Array.from({ length: Math.max(1, Math.min(4, passedExamsCount)) }).map((_, idx) => (
            <circle key={idx} cx={21 + idx * 5} cy={9.5} r={1.8} fill="#fef08a" />
          ))}
        </g>
      )}

      {/* ==================== INTERACTIVE FARM PLOTS (6 to 9) ==================== */}
      {farm.plots.map((plot, idx) => {
        const pos = PLOT_COORDS[idx] ?? { x: 318 + idx * 54, y: 326 };
        const crop = plot.cropId ? getCropDef(plot.cropId) : null;
        const isReady = Boolean(crop && plot.growth >= plot.maxGrowth);
        const progressRatio = crop ? Math.min(1, plot.growth / Math.max(1, plot.maxGrowth)) : 0;
        const isSelected = selectedPlotId === plot.id;

        return (
          <g
            key={plot.id}
            transform={`translate(${pos.x}, ${pos.y})`}
            className="cursor-pointer"
            onClick={() => onSelectPlot(plot)}
          >
            {/* Soil Tile */}
            <rect
              x="-23"
              y="-13"
              width="46"
              height="26"
              rx="7"
              fill={isReady ? '#78350f' : '#57321c'}
              stroke={isReady ? '#fbbf24' : isSelected ? '#38bdf8' : '#92400e'}
              strokeWidth={isReady || isSelected ? 2.2 : 1.2}
            />
            {/* Soil furrows */}
            <line x1="-15" y1="-4" x2="15" y2="-4" stroke="#3b2010" strokeWidth="1.4" />
            <line x1="-15" y1="4" x2="15" y2="4" stroke="#3b2010" strokeWidth="1.4" />

            {crop ? (
              <>
                {isReady && (
                  <circle cx="0" cy="-2" r="17" fill="#fbbf24" opacity="0.24" />
                )}
                {/* Growth visuals */}
                {progressRatio < 0.4 ? (
                  <g>
                    <circle cx="-6" cy="0" r="3" fill="#4ade80" />
                    <circle cx="6" cy="1" r="3" fill="#22c55e" />
                  </g>
                ) : progressRatio < 1 ? (
                  <g>
                    <ellipse cx="-8" cy="-1" rx="6" ry="5" fill="#22c55e" />
                    <ellipse cx="0" cy="-4" rx="7" ry="6" fill={crop.accentColor} opacity="0.85" />
                    <ellipse cx="8" cy="-1" rx="6" ry="5" fill="#16a34a" />
                  </g>
                ) : (
                  <g>
                    <ellipse cx="-9" cy="-2" rx="7" ry="6" fill={crop.accentColor} />
                    <ellipse cx="0" cy="-6" rx="8" ry="7" fill="#fde047" />
                    <ellipse cx="9" cy="-2" rx="7" ry="6" fill={crop.accentColor} />
                    <text x="0" y="2" textAnchor="middle" fontSize="13">
                      {crop.emoji}
                    </text>
                  </g>
                )}
                {/* Tiny progress bar */}
                <rect x="-16" y="10" width="32" height="3" rx="1.5" fill="#1e1633" opacity="0.7" />
                <rect
                  x="-16"
                  y="10"
                  width={Math.round(32 * progressRatio)}
                  height="3"
                  rx="1.5"
                  fill={isReady ? '#fde047' : '#34d399'}
                />
              </>
            ) : (
              <text x="0" y="4" textAnchor="middle" fill="#d6b08c" fontSize="10" fontWeight="700">
                + Saat
              </text>
            )}
          </g>
        );
      })}

      {/* ==================== PLACEABLE DECOR SLOTS ==================== */}
      {ISLAND_PLACEMENT_SLOTS.map((slot) => {
        const placed = farm.placedDecor.find((d) => d.slotId === slot.id);
        const isFynnHere = fynnSlot.id === slot.id;
        const isOllieHere = showOllie && ollieSlot.id === slot.id;
        const decorDef = placed ? getDecorDef(placed.decorId) : undefined;

        return (
          <g
            key={slot.id}
            transform={`translate(${slot.x}, ${slot.y})`}
            className={placementMode ? 'cursor-pointer' : undefined}
            onClick={() => {
              if (placementMode) onClickSlot(slot.id);
            }}
          >
            {placementMode && (
              <g>
                <circle
                  cx="0"
                  cy="0"
                  r="17"
                  fill={selectedPlaceItem ? '#fbbf2428' : '#38bdf822'}
                  stroke={selectedPlaceItem ? '#fbbf24' : '#38bdf8'}
                  strokeWidth="1.6"
                  strokeDasharray="3 3"
                />
                <text
                  x="0"
                  y="24"
                  textAnchor="middle"
                  fill={labelFill('#fde68a')}
                  fontSize="8.5"
                  fontWeight="700"
                >
                  {slot.label}
                </text>
              </g>
            )}

            {placed && decorDef && !isFynnHere && !isOllieHere && (
              <g>
                <title>{decorDef.name}</title>
                {renderDecorSvg(placed.decorId, useDarkSky)}
              </g>
            )}
          </g>
        );
      })}

      {/* ==================== FYNN & OLLIE (MOVABLE) ==================== */}
      <g
        transform={`translate(${fynnSlot.x - 20}, ${fynnSlot.y - 26})`}
        className="cursor-pointer"
        onClick={() => {
          if (placementMode) {
            onClickSlot(fynnSlot.id);
          } else {
            onPetCompanion('fynn');
          }
        }}
      >
        <title>{`Fynn (Bindung ${fynnBondXp})`}</title>
        <ellipse cx="22" cy="40" rx="14" ry="4" fill="#000000" opacity="0.22" />
        <g transform="scale(0.66)">
          <path d="M12 28 L14 8 L28 20 Z" fill="#f97316" />
          <path d="M15 24 L16 12 L25 20 Z" fill="#fed7aa" />
          <path d="M52 28 L50 8 L36 20 Z" fill="#f97316" />
          <path d="M49 24 L48 12 L39 20 Z" fill="#fed7aa" />
          <ellipse cx="32" cy="36" rx="22" ry="18" fill="#fb923c" />
          <path d="M11 37 C16 34 24 38 32 52 C40 38 48 34 53 37 C49 48 41 55 32 55 C23 55 15 48 11 37 Z" fill="#fff7ed" />
          {hasLegacy('fynn_scarf') && (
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

      {showOllie && (
        <g
          transform={`translate(${ollieSlot.x - 16}, ${ollieSlot.y - 24})`}
          className="cursor-pointer"
          onClick={() => {
            if (placementMode) {
              onClickSlot(ollieSlot.id);
            } else {
              onPetCompanion('ollie');
            }
          }}
        >
          <title>Ollie (Weisheits-Eule)</title>
          {hasLegacy('ollie_lantern') && (
            <g transform="translate(34, 4)">
              <circle cx="0" cy="14" r="12" fill="#a855f7" opacity="0.25" />
              <rect x="-4" y="8" width="8" height="11" rx="2" fill="#fde047" stroke="#6d28d9" strokeWidth="1.5" />
            </g>
          )}
          <ellipse cx="18" cy="37" rx="12" ry="3.5" fill="#000000" opacity="0.22" />
          <g transform="scale(0.54)">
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

      {/* Fireflies Overlay */}
      {activeWeather === 'fireflies' && (
        <g className="pointer-events-none">
          {[
            [210, 210, '0s'],
            [285, 250, '0.8s'],
            [350, 195, '1.5s'],
            [440, 200, '2.1s'],
            [535, 238, '1.1s'],
            [625, 198, '2.8s'],
            [700, 224, '0.6s'],
          ].map(([fx, fy, delay], idx) => (
            <g key={`ff-${idx}`} className="animate-firefly" style={{ animationDelay: String(delay) }}>
              <circle cx={Number(fx)} cy={Number(fy)} r="6" fill="#bef264" opacity="0.24" />
              <circle cx={Number(fx)} cy={Number(fy)} r="2.2" fill="#fef08a" />
            </g>
          ))}
        </g>
      )}

      {/* Subtle Settlement Hint in SVG Footer */}
      <text
        x="450"
        y="416"
        textAnchor="middle"
        fill={useDarkSky ? '#c4b5fd' : '#1e293b'}
        opacity="0.72"
        fontSize="10.5"
        fontWeight="700"
      >
        {placementMode
          ? 'Platzierungs-Modus aktiv: Klicke auf einen markierten Insel-Platz'
          : `Ritter-Siedlung · ${SETTLEMENT_BUILDINGS.length} ausbaubare Gebäude · ${farm.plots.length} Acker-Parzellen · Klicke Felder oder Gebäude direkt an`}
      </text>
    </svg>
  );
};
