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
import { TopicRegion } from '../types/learning';
import { getDecayStatus } from '../utils/spacedRepetition';
import { getCompletedWorkflowCount, STUDY_WORKFLOW_STEPS } from '../utils/workflow';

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
  const { state, allTopics } = useLearningStore();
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
      {/* Top Big-Picture ("Das grosse Ganze") Banner */}
      <div className="rounded-2xl border border-amber-500/30 bg-[#121a2d]/95 p-4 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-amber-100 sm:text-xl">
                {customSubject ? customSubject.name : MODULE_BIG_PICTURE.title}
              </h1>
              <p className="text-xs text-slate-400">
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
              className="flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{showBigPicture ? 'Grosses Ganze ausblenden' : 'Grosses Ganze (Bone Structure)'}</span>
            </button>

            <button
              onClick={onStartModuleBoss}
              className="flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25"
            >
              <Swords className="h-3.5 w-3.5" />
              <span>Modul-Boss-Fight</span>
            </button>
          </div>
        </div>

        {showBigPicture && (
          <div className="mt-4 space-y-3 border-t border-slate-700/60 pt-4">
            <p className="text-sm leading-relaxed text-slate-200">
              {customSubject ? customSubject.bigPicture : MODULE_BIG_PICTURE.overview}
            </p>
            {!customSubject && (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                {MODULE_BIG_PICTURE.layers.map((layer) => (
                  <div
                    key={layer.step}
                    className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-3"
                  >
                    <div className="text-xs font-bold text-amber-300">{layer.step}</div>
                    <div className="mt-0.5 text-[11px] font-semibold text-emerald-300">
                      {layer.topics}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">{layer.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive Adventure Map Canvas */}
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/25 bg-[#090f1c] shadow-2xl">
        {/* Map Legend & Zoom Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0e1628]/90 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              Frisch / Gemeistert
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-orange-400 shadow-[0_0_8px_#fb923c]" />
              Repetition fällig
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-600 ring-1 ring-slate-400/50" />
              Nebel des Krieges (Klicken zum Entdecken!)
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
              className="rounded-lg border border-slate-700 bg-slate-800/80 p-1.5 text-slate-300 hover:text-white"
              title="Herauszoomen"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-12 text-center font-mono-code text-[11px] text-slate-400">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
              className="rounded-lg border border-slate-700 bg-slate-800/80 p-1.5 text-slate-300 hover:text-white"
              title="Hineinzoomen"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setZoom(1)}
              className="rounded-lg border border-slate-700 bg-slate-800/80 p-1.5 text-slate-300 hover:text-white"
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
              {/* Decorative Topographic Rings & Compass Rose SVG */}
              <svg
                viewBox="0 0 1120 720"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <defs>
                  <radialGradient id="atlasGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#e6b35a" stopOpacity="0.12" />
                    <stop offset="100%" stopColor="#090f1c" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="560" cy="360" r="330" fill="url(#atlasGlow)" />
                <ellipse
                  cx="560"
                  cy="360"
                  rx="480"
                  ry="290"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="1"
                  strokeDasharray="6 8"
                  opacity="0.45"
                />
                <ellipse
                  cx="560"
                  cy="360"
                  rx="320"
                  ry="195"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                  opacity="0.45"
                />
                <ellipse
                  cx="560"
                  cy="360"
                  rx="165"
                  ry="105"
                  fill="none"
                  stroke="#e6b35a"
                  strokeWidth="1"
                  strokeDasharray="3 5"
                  opacity="0.3"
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
                          ? '#f5c76b'
                          : bothDiscovered
                          ? '#34d399'
                          : '#475569'
                      }
                      strokeWidth={isHighlighted ? 3 : bothDiscovered ? 2.2 : 1.5}
                      strokeDasharray={bothDiscovered ? undefined : '6 6'}
                      opacity={isHighlighted ? 0.95 : bothDiscovered ? 0.55 : 0.35}
                    />
                  );
                })}
              </svg>

              {/* Watermark Compass */}
              <div className="pointer-events-none absolute right-6 bottom-6 flex items-center gap-2 rounded-full border border-amber-500/20 bg-slate-900/60 px-3 py-1.5 text-[11px] text-amber-200/70">
                <Compass className="h-4 w-4 animate-spin" style={{ animationDuration: '28s' }} />
                <span className="font-display tracking-widest">ATLAS LINGUISTICA</span>
              </div>

              {/* Region Nodes */}
              {subjectTopics.map((topic) => {
                const prog = state.topicProgress[topic.id];
                const decay = getDecayStatus(prog);
                const wfDone = getCompletedWorkflowCount(prog);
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
                      <span className="animate-pulse-ring pointer-events-none absolute -inset-2 rounded-2xl border-2 border-orange-400/70" />
                    )}

                    <div
                      className={`relative w-52 rounded-2xl border p-3 backdrop-blur-md transition-all duration-200 group-hover:-translate-y-1 group-hover:scale-[1.03] ${
                        isUnexplored
                          ? 'border-slate-700/80 bg-slate-900/75 opacity-80 hover:border-amber-400/60 hover:opacity-100'
                          : isMastered
                          ? 'border-emerald-400/60 bg-gradient-to-br from-emerald-950/80 to-slate-900/95 shadow-lg shadow-emerald-950/50'
                          : isOverdue
                          ? 'border-orange-400/70 bg-gradient-to-br from-orange-950/70 to-slate-900/95 shadow-lg shadow-orange-950/40'
                          : 'border-amber-400/50 bg-gradient-to-br from-[#19233b]/95 to-slate-900/95 shadow-lg shadow-amber-950/30'
                      }`}
                    >
                      {/* Top Row: Number Badge + Status */}
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono-code text-[11px] font-bold ${
                            isUnexplored
                              ? 'bg-slate-800 text-slate-400'
                              : isMastered
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-200'
                          }`}
                        >
                          Thema {topic.number}
                        </span>

                        <div className="flex items-center gap-1">
                          {hasStars && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
                          {isUnexplored ? (
                            <span className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
                              <Lock className="h-3 w-3" />
                              Nebel
                            </span>
                          ) : (
                            <span className="font-mono-code text-[11px] font-bold text-emerald-300">
                              {mastery}%
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Region Title */}
                      <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300/80">
                        {topic.regionName}
                      </div>
                      <div className="mt-0.5 text-sm font-bold leading-snug text-white">
                        {topic.title}
                      </div>

                      {/* Mastery Bar or Workflow Dots */}
                      {isUnexplored ? (
                        <div className="mt-2 flex items-center gap-1 text-[11px] text-amber-200/80 opacity-0 transition group-hover:opacity-100">
                          <Sparkles className="h-3 w-3" />
                          <span>Öffnen · 5-Schritte-Plan</span>
                        </div>
                      ) : (
                        <div className="mt-2.5 space-y-1.5">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className={`h-full rounded-full transition-all ${
                                isOverdue
                                  ? 'bg-orange-400'
                                  : isMastered
                                  ? 'bg-emerald-400'
                                  : 'bg-amber-400'
                              }`}
                              style={{ width: `${Math.max(8, mastery)}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1">
                              {STUDY_WORKFLOW_STEPS.map((s) => (
                                <span
                                  key={s.id}
                                  title={s.title}
                                  className={`h-1.5 w-4 rounded-full ${
                                    prog?.workflowSteps?.[s.id]
                                      ? 'bg-emerald-400'
                                      : 'bg-slate-700'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="font-mono-code text-[9px] text-slate-400">
                              {wfDone}/5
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
