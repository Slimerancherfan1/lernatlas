import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  Flag,
  Gift,
  Lock,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { computeActiveRpgBonuses } from '../data/rpgSystem';
import { useLearningStore } from '../store/useLearningStore';
import { ActiveView, ExamOutcome } from '../types/learning';
import {
  computeSubjectMilestones,
  SubjectMilestoneId,
  SubjectReadinessReport,
} from '../utils/examReadiness';

interface SubjectMilestoneMapProps {
  report: SubjectReadinessReport;
  subjectAccentColor: string;
  onNavigate: (view: ActiveView, topicId?: string) => void;
}

const STATION_COORDS: Array<{ x: number; y: number; labelPos: 'top' | 'bottom' }> = [
  { x: 95, y: 196, labelPos: 'bottom' },
  { x: 250, y: 138, labelPos: 'top' },
  { x: 405, y: 202, labelPos: 'bottom' },
  { x: 565, y: 136, labelPos: 'top' },
  { x: 725, y: 200, labelPos: 'bottom' },
  { x: 880, y: 140, labelPos: 'top' },
  { x: 1025, y: 174, labelPos: 'bottom' },
];

function evalCubicSegment(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  t: number
): { x: number; y: number } {
  const c1x = (p0.x + p1.x) / 2;
  const c1y = p0.y;
  const c2x = (p0.x + p1.x) / 2;
  const c2y = p1.y;
  const mt = 1 - t;
  const x =
    mt * mt * mt * p0.x +
    3 * mt * mt * t * c1x +
    3 * mt * t * t * c2x +
    t * t * t * p1.x;
  const y =
    mt * mt * mt * p0.y +
    3 * mt * mt * t * c1y +
    3 * mt * t * t * c2y +
    t * t * t * p1.y;
  return { x, y };
}

function buildFullTrailPath(): string {
  const parts: string[] = [`M ${STATION_COORDS[0].x} ${STATION_COORDS[0].y}`];
  for (let i = 0; i < STATION_COORDS.length - 1; i++) {
    const p0 = STATION_COORDS[i];
    const p1 = STATION_COORDS[i + 1];
    const midX = (p0.x + p1.x) / 2;
    parts.push(`C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`);
  }
  return parts.join(' ');
}

function buildPartialTrailPath(floatIdx: number): string {
  const clamped = Math.max(0, Math.min(STATION_COORDS.length - 1, floatIdx));
  if (clamped <= 0) return '';
  const parts: string[] = [`M ${STATION_COORDS[0].x} ${STATION_COORDS[0].y}`];
  const fullSegs = Math.floor(clamped);
  for (let i = 0; i < fullSegs; i++) {
    const p0 = STATION_COORDS[i];
    const p1 = STATION_COORDS[i + 1];
    const midX = (p0.x + p1.x) / 2;
    parts.push(`C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`);
  }
  const rem = clamped - fullSegs;
  if (rem > 0.01 && fullSegs < STATION_COORDS.length - 1) {
    const p0 = STATION_COORDS[fullSegs];
    const p1 = STATION_COORDS[fullSegs + 1];
    const steps = 8;
    for (let s = 1; s <= steps; s++) {
      const pt = evalCubicSegment(p0, p1, (rem * s) / steps);
      parts.push(`L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`);
    }
  }
  return parts.join(' ');
}

function getHeroCoords(floatIdx: number): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(STATION_COORDS.length - 1, floatIdx));
  const seg = Math.min(STATION_COORDS.length - 2, Math.floor(clamped));
  const t = clamped - seg;
  return evalCubicSegment(STATION_COORDS[seg], STATION_COORDS[seg + 1], t);
}

const FULL_TRAIL_PATH = buildFullTrailPath();

export const SubjectMilestoneMap: React.FC<SubjectMilestoneMapProps> = ({
  report,
  subjectAccentColor,
  onNavigate,
}) => {
  const {
    state,
    claimSubjectMilestone,
    updateSubjectExamConfig,
    themeMode,
  } = useLearningStore();
  const isDark = themeMode !== 'light';

  const bonuses = useMemo(() => computeActiveRpgBonuses(state.profile), [state.profile]);
  const track = useMemo(
    () => computeSubjectMilestones(report, state),
    [report, state]
  );

  const defaultSelectedId = useMemo<SubjectMilestoneId>(() => {
    const claimable = track.milestones.find((m) => m.claimable);
    if (claimable) return claimable.id;
    const active = track.milestones.find((m) => m.status === 'active' || m.status === 'failed');
    if (active) return active.id;
    return 'exam_outcome';
  }, [track.milestones]);

  const [selectedId, setSelectedId] = useState<SubjectMilestoneId>(defaultSelectedId);

  useEffect(() => {
    setSelectedId(defaultSelectedId);
  }, [report.subjectId, defaultSelectedId]);

  const selected =
    track.milestones.find((m) => m.id === selectedId) ?? track.milestones[0];

  const heroPos = useMemo(
    () => getHeroCoords(track.heroFloatIndex),
    [track.heroFloatIndex]
  );
  const completedTrailPath = useMemo(
    () => buildPartialTrailPath(track.heroFloatIndex),
    [track.heroFloatIndex]
  );

  const hasHeroCape = (state.profile.unlockedWorldItems ?? []).includes('hero_cape');
  const heroColor = bonuses.heroClass?.accentColor ?? '#f59e0b';
  const heroClassId = state.profile.heroClass ?? 'knight';

  const handleOutcomeSelect = (outcome: ExamOutcome) => {
    updateSubjectExamConfig(report.subjectId, {
      examOutcome: outcome,
      examCompletedAt:
        outcome === 'passed' || outcome === 'failed'
          ? new Date().toISOString()
          : null,
    });
    setSelectedId('exam_outcome');
  };

  const outcomePill = (() => {
    if (track.examOutcome === 'passed') {
      return {
        label: report.config.achievedGrade
          ? `Bestanden · Note ${report.config.achievedGrade}`
          : 'Prüfung bestanden!',
        cls: 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200',
      };
    }
    if (track.examOutcome === 'failed') {
      return {
        label: 'Nicht bestanden · 2. Anlauf',
        cls: 'border-rose-400/60 bg-rose-500/20 text-rose-200',
      };
    }
    if (track.examOutcome === 'taken_waiting') {
      return {
        label: 'Geschrieben · Ergebnis offen',
        cls: 'border-sky-400/60 bg-sky-500/20 text-sky-200',
      };
    }
    return {
      label: report.examCountdownLabel ?? 'Auf dem Weg zur Prüfung',
      cls: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
    };
  })();

  return (
    <div className="overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#131d36] via-[#0e1629] to-[#0a101e] p-5 shadow-2xl">
      {/* Header Row */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Compass className="h-3.5 w-3.5" />
              <span>Fach-Meilenstein-Karte · {report.subjectName}</span>
            </span>
            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${outcomePill.cls}`}>
              {outcomePill.label}
            </span>
          </div>
          <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
            Dein Weg durch die {track.totalCount} Meilensteine bis zur Prüfung
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs">
            <span className="text-slate-400">Etappen: </span>
            <span className="font-mono-code font-bold text-emerald-300">
              {track.completedCount}/{track.totalCount}
            </span>
          </div>
          {track.claimableCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-xl border border-amber-400/60 bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-200">
              <Gift className="h-3.5 w-3.5" />
              <span>{track.claimableCount} abholbereit!</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => setSelectedId('exam_outcome')}
            className="flex items-center gap-1.5 rounded-xl border border-sky-400/45 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-100 transition hover:bg-sky-500/25"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-300" />
            <span>Prüfungsergebnis</span>
          </button>
        </div>
      </div>

      {/* Interactive SVG Journey Map */}
      <div
        className={`overflow-x-auto rounded-2xl border p-2 ${
          isDark
            ? 'border-violet-500/25 bg-[#120b24]'
            : 'border-violet-200 bg-gradient-to-br from-[#faf7ff] to-[#fffbeb]'
        }`}
      >
        <svg
          viewBox="0 0 1120 320"
          className="h-auto w-full min-w-[760px] select-none"
        >
          <defs>
            <linearGradient id={`sky-${report.subjectId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDark ? '#170f2e' : '#ede9fe'} />
              <stop offset="65%" stopColor={isDark ? '#211540' : '#faf5ff'} />
              <stop offset="100%" stopColor={isDark ? '#120b24' : '#fef3c7'} />
            </linearGradient>
            <linearGradient id={`trail-${report.subjectId}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={subjectAccentColor || '#7c3aed'} />
              <stop offset="60%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
            <radialGradient id={`heroAura-${report.subjectId}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={heroColor} stopOpacity="0.45" />
              <stop offset="100%" stopColor={heroColor} stopOpacity="0" />
            </radialGradient>
            <filter id={`glow-${report.subjectId}`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Sky */}
          <rect width="1120" height="320" rx="14" fill={`url(#sky-${report.subjectId})`} />

          {/* Twinkling Stars (Dark) or Sunlit Sparkles (Light) */}
          {[
            [70, 42],
            [185, 28],
            [320, 56],
            [490, 32],
            [640, 48],
            [810, 26],
            [950, 52],
            [1065, 36],
          ].map(([sx, sy], i) => (
            <circle
              key={`star-${i}`}
              cx={sx}
              cy={sy}
              r={i % 2 === 0 ? 2 : 1.5}
              fill={isDark ? (i % 3 === 0 ? '#fde68a' : '#ddd6fe') : i % 2 === 0 ? '#f59e0b' : '#a78bfa'}
              opacity={isDark ? 0.9 : 0.45}
              className="animate-twinkle"
              style={{ animationDelay: `${i * 0.4}s` }}
            />
          ))}

          {/* Distant Mountain Silhouette */}
          <path
            d="M0 245 L110 190 L215 225 L340 165 L470 218 L615 152 L755 214 L890 142 L1015 182 L1120 148 L1120 320 L0 320 Z"
            fill={isDark ? '#231742' : '#ddd6fe'}
            opacity={isDark ? '0.75' : '0.65'}
          />
          <path
            d="M0 268 Q280 232 560 262 T1120 250 L1120 320 L0 320 Z"
            fill={isDark ? '#150d2b' : '#e9d5ff'}
            opacity={isDark ? '0.92' : '0.75'}
          />

          {/* Base Unreached Winding Path */}
          <path
            d={FULL_TRAIL_PATH}
            fill="none"
            stroke={isDark ? '#2d204f' : '#d8ccf5'}
            strokeWidth="14"
            strokeLinecap="round"
          />
          <path
            d={FULL_TRAIL_PATH}
            fill="none"
            stroke={isDark ? '#6d28d9' : '#a78bfa'}
            strokeWidth="3"
            strokeDasharray="7 8"
            strokeLinecap="round"
          />

          {/* Completed Glowing Trail up to Hero */}
          {completedTrailPath && (
            <path
              d={completedTrailPath}
              fill="none"
              stroke={`url(#trail-${report.subjectId})`}
              strokeWidth="6"
              strokeLinecap="round"
              filter={`url(#glow-${report.subjectId})`}
            />
          )}

          {/* 7 Milestone Nodes */}
          {track.milestones.map((m, idx) => {
            const coord = STATION_COORDS[idx];
            const isSelected = m.id === selected.id;
            const isExamNode = m.id === 'exam_outcome';
            const r = isExamNode ? 24 : 19;

            const fill =
              m.status === 'done'
                ? '#10b981'
                : m.status === 'failed'
                ? '#e11d48'
                : m.status === 'active'
                ? isDark
                  ? '#2b1e4d'
                  : '#7c3aed'
                : isDark
                ? '#18102d'
                : '#ffffff';
            const stroke =
              m.claimable
                ? '#f59e0b'
                : m.status === 'done'
                ? '#a7f3d0'
                : m.status === 'failed'
                ? '#fda4af'
                : m.status === 'active'
                ? '#fbbf24'
                : isDark
                ? '#6d28d9'
                : '#c4b5fd';

            const titleY = coord.labelPos === 'top' ? coord.y - 36 : coord.y + 42;
            const subY = coord.labelPos === 'top' ? coord.y - 51 : coord.y + 57;

            return (
              <g
                key={m.id}
                onClick={() => setSelectedId(m.id)}
                className="cursor-pointer"
              >
                {/* Pulsing ring for active or claimable */}
                {(m.status === 'active' || m.claimable) && (
                  <circle
                    cx={coord.x}
                    cy={coord.y}
                    r={r + 8}
                    fill="none"
                    stroke={m.claimable ? '#fde047' : '#fbbf24'}
                    strokeWidth="2"
                    strokeDasharray="4 3"
                    opacity="0.85"
                    className="animate-pulse"
                  />
                )}

                {/* Selection ring */}
                {isSelected && (
                  <circle
                    cx={coord.x}
                    cy={coord.y}
                    r={r + 12}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.2"
                  />
                )}

                {/* Main node circle */}
                <circle
                  cx={coord.x}
                  cy={coord.y}
                  r={r}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected || m.claimable ? 3 : 2}
                  filter={m.status === 'done' || m.claimable ? `url(#glow-${report.subjectId})` : undefined}
                />

                {/* Icon / Step Number inside node */}
                <text
                  x={coord.x}
                  y={coord.y + 5}
                  textAnchor="middle"
                  fontSize={isExamNode ? '14' : '12'}
                  fontWeight="800"
                  fill={
                    m.status === 'done' || m.status === 'failed' || m.status === 'active'
                      ? '#ffffff'
                      : isDark
                      ? '#f8fafc'
                      : '#4c1d95'
                  }
                >
                  {m.status === 'done'
                    ? isExamNode
                      ? '★'
                      : '✓'
                    : m.status === 'failed'
                    ? '!'
                    : `${idx + 1}`}
                </text>

                {/* Claimable Gift Indicator */}
                {m.claimable && (
                  <g transform={`translate(${coord.x + r - 4}, ${coord.y - r - 2})`}>
                    <circle r="9" fill="#f59e0b" stroke="#070d1b" strokeWidth="2" />
                    <text
                      y="3.5"
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="900"
                      fill="#070d1b"
                    >
                      +
                    </text>
                  </g>
                )}

                {/* Station Labels */}
                <text
                  x={coord.x}
                  y={titleY}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="800"
                  fill={
                    isSelected
                      ? isDark
                        ? '#fde047'
                        : '#6d28d9'
                      : m.status === 'done'
                      ? isDark
                        ? '#a7f3d0'
                        : '#047857'
                      : m.status === 'active'
                      ? isDark
                        ? '#f8fafc'
                        : '#1e1633'
                      : isDark
                      ? '#a78bfa'
                      : '#5b21b6'
                  }
                >
                  {m.shortTitle}
                </text>
                <text
                  x={coord.x}
                  y={subY}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill={
                    m.claimable
                      ? isDark
                        ? '#fbbf24'
                        : '#b45309'
                      : isDark
                      ? '#9387b8'
                      : '#6b5e8f'
                  }
                >
                  {m.claimable ? 'Belohnung bereit!' : m.progressText}
                </text>
              </g>
            );
          })}

          {/* Walking RPG Hero Avatar + Mini Fynn */}
          <g
            style={{
              transform: `translate(${heroPos.x}px, ${heroPos.y - 30}px)`,
              transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <circle cx="0" cy="4" r="28" fill={`url(#heroAura-${report.subjectId})`} />
            <ellipse cx="0" cy="24" rx="15" ry="4.5" fill="#000000" opacity="0.45" />

            <g className="animate-hero-walk">
              {/* Optional Shop Cape ("Umhang des Kartografen") */}
              {hasHeroCape && (
                <path
                  d="M-6 2 L-17 19 L-3 18 Z"
                  fill="#fbbf24"
                  stroke="#b45309"
                  strokeWidth="1"
                />
              )}

              {/* Legs */}
              <line x1="-4" y1="13" x2="-6" y2="23" stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />
              <line x1="4" y1="13" x2="6" y2="23" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />

              {/* Body / Tunic */}
              <rect
                x="-8"
                y="-4"
                width="16"
                height="18"
                rx="5"
                fill={heroColor}
                stroke="#0f172a"
                strokeWidth="1.5"
              />

              {/* Class Accessory */}
              {heroClassId === 'knight' && (
                <path
                  d="M7 0 L15 2 L14 11 L11 14 L7 11 Z"
                  fill="#fbbf24"
                  stroke="#78350f"
                  strokeWidth="1.2"
                />
              )}
              {heroClassId === 'fighter' && (
                <line x1="9" y1="10" x2="17" y2="-8" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" />
              )}
              {heroClassId === 'architect' && (
                <g>
                  <line x1="11" y1="20" x2="11" y2="-10" stroke="#7dd3fc" strokeWidth="2" />
                  <circle cx="11" cy="-11" r="3" fill="#fde047" />
                </g>
              )}
              {heroClassId === 'chronicler' && (
                <rect x="6" y="2" width="8" height="10" rx="1.5" fill="#fef3c7" stroke="#065f46" strokeWidth="1.2" />
              )}

              {/* Head */}
              <circle cx="0" cy="-12" r="8.5" fill="#fde68a" stroke="#0f172a" strokeWidth="1.5" />
              <circle cx="-3" cy="-12.5" r="1.3" fill="#0f172a" />
              <circle cx="3" cy="-12.5" r="1.3" fill="#0f172a" />

              {/* Victory Crown if Passed */}
              {track.examOutcome === 'passed' && (
                <path
                  d="M-6 -19 L-4 -25 L0 -21 L4 -25 L6 -19 Z"
                  fill="#fde047"
                  stroke="#b45309"
                  strokeWidth="1"
                />
              )}
            </g>

            {/* Mini Fynn trotting beside Hero */}
            <g transform="translate(-24, 12) scale(0.32)">
              <path d="M12 28 L14 8 L28 20 Z" fill="#f97316" />
              <path d="M52 28 L50 8 L36 20 Z" fill="#f97316" />
              <ellipse cx="32" cy="36" rx="22" ry="18" fill="#fb923c" />
              <circle cx="23" cy="33" r="3.5" fill="#0f172a" />
              <circle cx="41" cy="33" r="3.5" fill="#0f172a" />
            </g>
          </g>
        </svg>
      </div>

      {/* Selected Milestone Inspector & Exam Outcome Panel */}
      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        {/* Left: Selected Station Details */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0d1527] p-4 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    selected.status === 'done'
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : selected.status === 'failed'
                      ? 'bg-rose-500/20 text-rose-200'
                      : selected.status === 'active'
                      ? 'bg-amber-500/20 text-amber-200'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {selected.status === 'done'
                    ? 'Etappe gemeistert ✓'
                    : selected.status === 'failed'
                    ? '2. Anlauf'
                    : selected.status === 'active'
                    ? 'Aktuelle Etappe'
                    : 'Nächste Etappe'}
                </span>
                <span className="font-mono-code text-xs font-bold text-slate-300">
                  {selected.progressText}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 font-mono-code text-[11px] font-bold">
                <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">
                  +{selected.rewardXp} XP
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-amber-200">
                  <Coins className="h-3 w-3" />
                  +{selected.rewardCoins}
                </span>
                {selected.rewardSp > 0 && (
                  <span className="rounded bg-sky-500/20 px-2 py-0.5 text-sky-200">
                    +{selected.rewardSp} SP
                  </span>
                )}
              </div>
            </div>

            <h3 className="mt-2.5 text-base font-bold text-white sm:text-lg">
              {selected.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {selected.detail}
            </p>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  selected.status === 'done'
                    ? 'bg-emerald-400'
                    : selected.status === 'failed'
                    ? 'bg-rose-500'
                    : 'bg-gradient-to-r from-amber-400 to-orange-400'
                }`}
                style={{ width: `${selected.progressPct}%` }}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {selected.claimable ? (
              <button
                type="button"
                onClick={() => claimSubjectMilestone(report.subjectId, selected.id)}
                className="animate-shimmer flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg hover:brightness-110"
              >
                <Gift className="h-4 w-4" />
                <span>Meilenstein-Belohnung abholen!</span>
              </button>
            ) : selected.claimed ? (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200">
                <Check className="h-4 w-4" />
                <span>Belohnung abgeholt</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-400">
                {selected.status === 'locked' ? (
                  <Lock className="h-3.5 w-3.5" />
                ) : (
                  <Clock className="h-3.5 w-3.5 text-amber-300" />
                )}
                <span>
                  {selected.id === 'exam_outcome'
                    ? 'Belohnung wird nach bestandener Prüfung freigeschaltet'
                    : 'Schliesse diese Etappe ab, um die Belohnung einzusammeln'}
                </span>
              </div>
            )}

            {selected.id !== 'exam_outcome' && selected.actionView !== 'tracker' && (
              <button
                type="button"
                onClick={() => onNavigate(selected.actionView)}
                className="flex items-center gap-1.5 rounded-xl border border-sky-400/45 bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-sky-100 transition hover:bg-sky-500/25"
              >
                <span>{selected.actionLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right: Exam Day & Result Control (Always Accessible for Station 7 / Quick Entry) */}
        <div className="rounded-2xl border border-slate-800 bg-[#0d1527] p-4 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Flag className="h-4 w-4" />
              <span>Prüfungstag &amp; Ergebnis</span>
            </div>
            {report.config.examDate && (
              <span className="inline-flex items-center gap-1 text-[11px] text-sky-300">
                <Calendar className="h-3 w-3" />
                <span>{report.config.examDate}</span>
              </span>
            )}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {(
              [
                {
                  id: 'upcoming',
                  label: 'Bevorstehend',
                  icon: <Clock className="h-3.5 w-3.5" />,
                  activeCls: 'border-amber-400 bg-amber-500/20 text-amber-100',
                },
                {
                  id: 'taken_waiting',
                  label: 'Geschrieben',
                  icon: <Sparkles className="h-3.5 w-3.5" />,
                  activeCls: 'border-sky-400 bg-sky-500/20 text-sky-100',
                },
                {
                  id: 'passed',
                  label: 'Bestanden!',
                  icon: <CheckCircle2 className="h-3.5 w-3.5" />,
                  activeCls: 'border-emerald-400 bg-emerald-500/25 text-emerald-100',
                },
                {
                  id: 'failed',
                  label: '2. Anlauf',
                  icon: <XCircle className="h-3.5 w-3.5" />,
                  activeCls: 'border-rose-400 bg-rose-500/20 text-rose-100',
                },
              ] as const
            ).map((opt) => {
              const isActive = track.examOutcome === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleOutcomeSelect(opt.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                    isActive
                      ? opt.activeCls
                      : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] font-semibold uppercase text-slate-400">
                Note
              </label>
              <input
                type="text"
                value={report.config.achievedGrade ?? ''}
                onChange={(e) =>
                  updateSubjectExamConfig(report.subjectId, {
                    achievedGrade: e.target.value,
                  })
                }
                placeholder="z.B. 5.5"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-600"
              />
            </div>
            <div className="col-span-2">
              <label className="text-[10px] font-semibold uppercase text-slate-400">
                Erkenntnis / Reflexion
              </label>
              <input
                type="text"
                value={report.config.examReflection ?? ''}
                onChange={(e) =>
                  updateSubjectExamConfig(report.subjectId, {
                    examReflection: e.target.value,
                  })
                }
                placeholder="Was lief top? Was nehmen wir mit?"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-600"
              />
            </div>
          </div>

          {track.examOutcome === 'failed' && (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-950/25 px-3 py-2 text-[11px] text-rose-100">
              <span>Kein Problem: Schärfe die Lücken und hol dir den Boss-Check.</span>
              <button
                type="button"
                onClick={() => onNavigate('boss')}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-rose-500 px-2.5 py-1 font-bold text-white hover:bg-rose-400"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Üben</span>
              </button>
            </div>
          )}

          {track.examOutcome === 'passed' && !track.milestones[6].claimed && (
            <button
              type="button"
              onClick={() => claimSubjectMilestone(report.subjectId, 'exam_outcome')}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-amber-400 py-2 text-xs font-bold text-slate-950 shadow hover:brightness-110"
            >
              <Award className="h-4 w-4" />
              <span>Prüfungs-Sieg einlösen (+150 XP · +80M · +1 SP)!</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
