import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Eye,
  Layers,
  Lock,
  Sparkles,
  Star,
  Swords,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import { MODULE_BIG_PICTURE } from '../data/linguistikData';
import { useLearningStore } from '../store/useLearningStore';
import { SurpriseSpotWidget } from './SurpriseSpotWidget';
import { TopicRegion } from '../types/learning';
import { getDecayStatus } from '../utils/spacedRepetition';
import {
  getCompletedWorkflowCount,
  getWorkflowProgressCounts,
  isWorkflowStepSkipped,
  STUDY_WORKFLOW_STEPS,
} from '../utils/workflow';

interface WorldMapProps {
  subjectId: string;
  onSelectTopic: (topicId: string) => void;
  onStartModuleBoss: () => void;
}

export const WorldMap: React.FC<WorldMapProps> = ({
  subjectId,
  onSelectTopic,
  onStartModuleBoss,
}) => {
  const { state, allTopics, themeMode } = useLearningStore();
  const isDark = themeMode !== 'light';
  const [showBigPicture, setShowBigPicture] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const updateFit = () => {
      if (!containerRef.current) return;
      const available = containerRef.current.clientWidth - 32;
      if (available > 0 && available < 1120) {
        setZoom(Math.max(0.55, Number((available / 1120).toFixed(2))));
      } else {
        setZoom(1);
      }
    };
    updateFit();
    window.addEventListener('resize', updateFit);
    return () => window.removeEventListener('resize', updateFit);
  }, []);

  const subjectTopics = useMemo(
    () => allTopics.filter((t) => t.subjectId === subjectId),
    [allTopics, subjectId]
  );

  const customSubject = (state.profile.customSubjects ?? []).find((s) => s.id === subjectId);

  const handleNodeClick = (topic: TopicRegion) => {
    onSelectTopic(topic.id);
  };

  // Deduplicate connection edges
  const edges = useMemo(() => {
    const seen = new Set<string>();
    const list: { from: TopicRegion; to: TopicRegion }[] = [];
    for (const t of subjectTopics) {
      for (const targetId of t.connections) {
        const key = [t.id, targetId].sort().join('--');
        if (seen.has(key)) continue;
        const target = subjectTopics.find((x) => x.id === targetId);
        if (target) {
          seen.add(key);
          list.push({ from: t, to: target });
        }
      }
    }
    return list;
  }, [subjectTopics]);

  const discoveredCount = subjectTopics.filter((t) => {
    const p = state.topicProgress[t.id];
    const wfDone = getCompletedWorkflowCount(p);
    return wfDone > 0 || (p?.status ?? 'unexplored') !== 'unexplored';
  }).length;

  return (
    <div className="mx-auto max-w-[1440px] space-y-4 p-4 sm:p-6">
      <SurpriseSpotWidget currentView="map" />
      {/* Top Big-Picture ("Das grosse Ganze") Banner */}
      <div className="glass-panel rounded-3xl border border-violet-200/80 p-5 shadow-lg dark:border-violet-500/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-amber-500 text-white shadow-sm">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-black text-slate-900 sm:text-2xl dark:text-white">
                {customSubject ? customSubject.name : MODULE_BIG_PICTURE.title}
              </h1>
              <p className="text-xs font-medium text-slate-500 dark:text-violet-300/80">
                {customSubject
                  ? customSubject.subtitle
                  : MODULE_BIG_PICTURE.lecturer}{' '}
                · {discoveredCount}/{subjectTopics.length} Gebiete entdeckt
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowBigPicture((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-800 transition hover:bg-violet-100 dark:border-violet-400/35 dark:bg-violet-500/15 dark:text-violet-200"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>
                {showBigPicture ? 'Grosses Ganze ausblenden' : 'Grosses Ganze (Bone Structure)'}
              </span>
            </button>

            <button
              onClick={onStartModuleBoss}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105"
            >
              <Swords className="h-3.5 w-3.5" />
              <span>Modul-Boss-Fight</span>
            </button>
          </div>
        </div>

        {showBigPicture && (
          <div className="mt-4 space-y-3 border-t border-violet-100 pt-4 dark:border-violet-500/20">
            <p className="text-sm leading-relaxed text-slate-700 dark:text-violet-100/90">
              {customSubject ? customSubject.bigPicture : MODULE_BIG_PICTURE.overview}
            </p>
            {!customSubject && (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                {MODULE_BIG_PICTURE.layers.map((layer) => (
                  <div
                    key={layer.step}
                    className="rounded-2xl border border-violet-200/80 bg-white/90 p-3 dark:border-violet-500/25 dark:bg-[#140e27]"
                  >
                    <div className="text-xs font-extrabold text-violet-700 dark:text-amber-300">
                      {layer.step}
                    </div>
                    <div className="mt-0.5 text-[11px] font-bold text-amber-700 dark:text-emerald-300">
                      {layer.topics}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-violet-300/75">
                      {layer.summary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive Adventure Map Canvas */}
      <div className="relative overflow-hidden rounded-3xl border border-violet-200/90 bg-gradient-to-br from-[#fdfcff] via-[#f8f5ff] to-[#fffcf2] shadow-2xl shadow-violet-900/10 dark:border-violet-500/30 dark:bg-[#110b21] dark:bg-none dark:shadow-black/60">
        {/* Map Legend & Zoom Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet-200/70 bg-white/85 px-4 py-2.5 text-xs backdrop-blur-md dark:border-violet-500/20 dark:bg-[#160f2b]/90">
          <div className="flex flex-wrap items-center gap-4 text-slate-700 dark:text-violet-200">
            <span className="flex items-center gap-1.5 font-semibold">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
              Frisch / Gemeistert
            </span>
            <span className="flex items-center gap-1.5 font-semibold">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_#f59e0b]" />
              Repetition fällig
            </span>
            <span className="flex items-center gap-1.5 font-semibold">
              <span className="h-2.5 w-2.5 rounded-full bg-violet-300 ring-1 ring-violet-400/60 dark:bg-violet-700" />
              Nebel des Krieges (Klicken zum Entdecken!)
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
              className="rounded-lg border border-violet-200 bg-white p-1.5 text-slate-600 hover:border-violet-400 hover:text-violet-800 dark:border-violet-500/30 dark:bg-[#1f163b] dark:text-violet-200"
              title="Herauszoomen"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-12 text-center font-mono-code text-[11px] font-bold text-slate-600 dark:text-violet-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
              className="rounded-lg border border-violet-200 bg-white p-1.5 text-slate-600 hover:border-violet-400 hover:text-violet-800 dark:border-violet-500/30 dark:bg-[#1f163b] dark:text-violet-200"
              title="Hineinzoomen"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setZoom(1)}
              className="rounded-lg border border-violet-200 bg-white p-1.5 text-slate-600 hover:border-violet-400 hover:text-violet-800 dark:border-violet-500/30 dark:bg-[#1f163b] dark:text-violet-200"
              title="Zoom zurücksetzen"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable / Pannable Map Surface */}
        <div ref={containerRef} className="atlas-grid-bg relative overflow-x-auto overflow-y-hidden p-4">
          <div
            className="relative mx-auto origin-top-left transition-transform duration-200"
            style={{
              width: `${1120 * zoom}px`,
              height: `${720 * zoom}px`,
            }}
          >
            <div
              className="relative h-[720px] w-[1120px] origin-top-left"
              style={{ transform: `scale(${zoom})` }}
            >
              {/* Decorative Topographic Rings & Ley-Lines SVG */}
              <svg
                viewBox="0 0 1120 720"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <defs>
                  <radialGradient id="atlasGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={isDark ? '#a855f7' : '#f59e0b'} stopOpacity={isDark ? '0.16' : '0.12'} />
                    <stop offset="100%" stopColor={isDark ? '#110b21' : '#faf8ff'} stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="560" cy="360" r="330" fill="url(#atlasGlow)" />
                <ellipse
                  cx="560"
                  cy="360"
                  rx="480"
                  ry="290"
                  fill="none"
                  stroke={isDark ? '#6d28d9' : '#c4b5fd'}
                  strokeWidth="1.2"
                  strokeDasharray="6 8"
                  opacity="0.5"
                />
                <ellipse
                  cx="560"
                  cy="360"
                  rx="320"
                  ry="195"
                  fill="none"
                  stroke={isDark ? '#7c3aed' : '#a78bfa'}
                  strokeWidth="1.2"
                  strokeDasharray="4 6"
                  opacity="0.45"
                />
                <ellipse
                  cx="560"
                  cy="360"
                  rx="165"
                  ry="105"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="1.4"
                  strokeDasharray="3 5"
                  opacity="0.45"
                />

                {/* Ley-Line Connections between Topics */}
                {edges.map(({ from, to }) => {
                  const pFrom = state.topicProgress[from.id];
                  const pTo = state.topicProgress[to.id];
                  const bothDiscovered =
                    (pFrom?.status ?? 'unexplored') !== 'unexplored' &&
                    (pTo?.status ?? 'unexplored') !== 'unexplored';
                  const isHighlighted = hoveredId === from.id || hoveredId === to.id;

                  return (
                    <line
                      key={`${from.id}-${to.id}`}
                      x1={from.coords.x}
                      y1={from.coords.y}
                      x2={to.coords.x}
                      y2={to.coords.y}
                      stroke={
                        isHighlighted
                          ? '#f59e0b'
                          : bothDiscovered
                          ? '#7c3aed'
                          : isDark
                          ? '#4c1d95'
                          : '#cbd5e1'
                      }
                      strokeWidth={isHighlighted ? 3.5 : bothDiscovered ? 2.4 : 1.6}
                      strokeDasharray={bothDiscovered ? undefined : '6 6'}
                      opacity={isHighlighted ? 0.95 : bothDiscovered ? 0.65 : 0.55}
                    />
                  );
                })}
              </svg>

              {/* Watermark Compass */}
              <div className="pointer-events-none absolute right-6 bottom-6 flex items-center gap-2 rounded-full border border-violet-300/60 bg-white/85 px-3 py-1.5 text-[11px] font-bold text-violet-700 shadow-sm dark:border-amber-500/30 dark:bg-[#19122d]/80 dark:text-amber-200/80">
                <Compass className="h-4 w-4 animate-spin text-amber-500" style={{ animationDuration: '28s' }} />
                <span className="font-display tracking-widest">ATLAS LINGUISTICA</span>
              </div>

              {/* Region Nodes */}
              {subjectTopics.map((topic) => {
                const prog = state.topicProgress[topic.id];
                const decay = getDecayStatus(prog);
                const wfCounts = getWorkflowProgressCounts(prog);
                const wfDone = wfCounts.done;
                const isUnexplored = decay === 'unexplored' && wfDone === 0;
                const isOverdue = decay === 'overdue';
                const isMastered = prog?.status === 'mastered';
                const hasStars = (prog?.starredBranchIds.length ?? 0) > 0;
                const mastery = prog?.mastery ?? 0;

                return (
                  <button
                    key={topic.id}
                    onClick={() => handleNodeClick(topic)}
                    onMouseEnter={() => setHoveredId(topic.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    style={{
                      left: `${topic.coords.x}px`,
                      top: `${topic.coords.y}px`,
                    }}
                    className="group absolute -translate-x-1/2 -translate-y-1/2 text-left focus:outline-none"
                  >
                    {/* Overdue Pulse Halo */}
                    {isOverdue && (
                      <span className="animate-pulse-ring pointer-events-none absolute -inset-2 rounded-2xl border-2 border-amber-400/80" />
                    )}

                    <div
                      className={`relative w-52 rounded-2xl border p-3.5 backdrop-blur-md transition-all duration-200 group-hover:-translate-y-1.5 group-hover:scale-[1.03] ${
                        isUnexplored
                          ? 'border-violet-200/80 bg-white/85 shadow-md shadow-violet-900/5 hover:border-violet-400 dark:border-violet-500/25 dark:bg-[#1a1230]/85 dark:opacity-85 dark:hover:border-amber-400/60 dark:hover:opacity-100'
                          : isMastered
                          ? 'border-emerald-400 bg-gradient-to-br from-emerald-50 to-white shadow-lg shadow-emerald-600/15 dark:border-emerald-400/60 dark:from-emerald-950/75 dark:to-[#19122d]'
                          : isOverdue
                          ? 'border-amber-400 bg-gradient-to-br from-amber-50 to-white shadow-lg shadow-amber-500/20 dark:border-amber-400/70 dark:from-amber-950/60 dark:to-[#19122d]'
                          : 'border-violet-300 bg-white shadow-lg shadow-violet-600/15 dark:border-violet-400/50 dark:from-[#231842]/95 dark:to-[#18102d]'
                      }`}
                    >
                      {/* Top Row: Number Badge + Status */}
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono-code text-[11px] font-extrabold ${
                            isUnexplored
                              ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300'
                              : isMastered
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                          }`}
                        >
                          Thema {topic.number}
                        </span>

                        <div className="flex items-center gap-1">
                          {hasStars && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />}
                          {isUnexplored ? (
                            <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 dark:text-violet-300/70">
                              <Lock className="h-3 w-3" />
                              Nebel
                            </span>
                          ) : (
                            <span className="font-mono-code text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                              {mastery}%
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Region Title */}
                      <div className="mt-1.5 text-[11px] font-extrabold uppercase tracking-wider text-violet-600 dark:text-amber-300/85">
                        {topic.regionName}
                      </div>
                      <div className="mt-0.5 text-sm font-extrabold leading-snug text-slate-900 dark:text-white">
                        {topic.title}
                      </div>

                      {/* Mastery Bar or Workflow Dots */}
                      {isUnexplored ? (
                        <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-violet-700 opacity-0 transition group-hover:opacity-100 dark:text-amber-200">
                          <Sparkles className="h-3 w-3 text-amber-500" />
                          <span>Öffnen · 5-Schritte-Plan</span>
                        </div>
                      ) : (
                        <div className="mt-2.5 space-y-1.5">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-violet-100 dark:bg-violet-950">
                            <div
                              className={`h-full rounded-full transition-all ${
                                isOverdue
                                  ? 'bg-amber-500'
                                  : isMastered
                                  ? 'bg-emerald-500'
                                  : 'bg-gradient-to-r from-violet-600 to-amber-400'
                              }`}
                              style={{ width: `${Math.max(8, mastery)}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1">
                              {STUDY_WORKFLOW_STEPS.map((s) => {
                                const skipped = isWorkflowStepSkipped(prog, s.id);
                                return (
                                  <span
                                    key={s.id}
                                    title={`${s.title}${skipped ? ' (abgewählt)' : ''}`}
                                    className={`h-1.5 w-4 rounded-full ${
                                      skipped
                                        ? 'bg-slate-300/40 dark:bg-slate-700/60'
                                        : prog?.workflowSteps?.[s.id]
                                        ? 'bg-emerald-500'
                                        : 'bg-violet-200 dark:bg-violet-800'
                                    }`}
                                  />
                                );
                              })}
                            </div>
                            <span className="font-mono-code text-[9px] font-bold text-slate-500 dark:text-violet-300">
                              {wfCounts.done}/{wfCounts.total}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
