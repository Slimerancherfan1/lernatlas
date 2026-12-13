import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  FileCheck2,
  Flame,
  Gauge,
  Layers,
  ListChecks,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  Zap,
} from 'lucide-react';
import { useLearningStore } from '../store/useLearningStore';
import { ActiveView, SpickerStatus } from '../types/learning';
import { formatEffort } from '../utils/companionGuide';
import {
  computeSubjectMilestones,
  computeSubjectReadiness,
  MINDMAP_SKINNING_CRITERIA,
  SPICKER_STATUS_OPTIONS,
  SubjectReadinessReport,
} from '../utils/examReadiness';
import { SubjectMilestoneMap } from './SubjectMilestoneMap';

interface ExamReadinessTrackerProps {
  activeSubjectId: string;
  onSelectSubject: (subjectId: string) => void;
  onNavigate: (view: ActiveView, topicId?: string) => void;
}

export const ExamReadinessTracker: React.FC<ExamReadinessTrackerProps> = ({
  activeSubjectId,
  onSelectSubject,
  onNavigate,
}) => {
  const {
    state,
    allTopics,
    toggleWorkflowStep,
    toggleSkinningCriterion,
    setTopicConfidence,
    toggleTopicMemorized,
    recordTopicCurveballResult,
    updateSubjectExamConfig,
  } = useLearningStore();

  const [subTab, setSubTab] = useState<'topics' | 'plan' | 'bosses'>('topics');
  const [topicFilter, setTopicFilter] = useState<
    'all' | 'open' | 'skinning' | 'sr_due' | 'illusion'
  >('all');
  const [showAllSubjectBosses, setShowAllSubjectBosses] = useState(false);

  const subjects = useMemo(
    () => [
      { id: 'ph-nms', name: 'Deutsch · Linguistik', accentColor: '#f59e0b' },
      ...(state.profile.customSubjects ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        accentColor: s.accentColor,
      })),
    ],
    [state.profile.customSubjects]
  );

  const reports = useMemo<SubjectReadinessReport[]>(() => {
    return subjects.map((subj) => {
      const subjTopics = allTopics.filter((t) => t.subjectId === subj.id);
      return computeSubjectReadiness(subj.id, subj.name, subjTopics, state);
    });
  }, [subjects, allTopics, state]);

  const activeReport =
    reports.find((r) => r.subjectId === activeSubjectId) ?? reports[0];

  const verdictStyle = (verdict: SubjectReadinessReport['verdict']) => {
    if (verdict === 'ready') {
      return {
        badge: 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200',
        ring: 'text-emerald-300',
        bar: 'from-emerald-400 to-teal-400',
        dot: 'bg-emerald-400',
      };
    }
    if (verdict === 'almost') {
      return {
        badge: 'border-amber-400/60 bg-amber-500/20 text-amber-200',
        ring: 'text-amber-300',
        bar: 'from-amber-400 to-yellow-300',
        dot: 'bg-amber-400',
      };
    }
    if (verdict === 'building') {
      return {
        badge: 'border-orange-400/60 bg-orange-500/20 text-orange-200',
        ring: 'text-orange-300',
        bar: 'from-orange-500 to-amber-400',
        dot: 'bg-orange-400',
      };
    }
    return {
      badge: 'border-rose-400/60 bg-rose-500/20 text-rose-200',
      ring: 'text-rose-300',
      bar: 'from-rose-500 to-orange-500',
      dot: 'bg-rose-400',
    };
  };

  if (!activeReport) return null;
  const activeStyle = verdictStyle(activeReport.verdict);

  const filteredTopics = activeReport.topicBreakdowns.filter((b) => {
    if (topicFilter === 'open') return b.stage !== 'ready';
    if (topicFilter === 'skinning') return !b.skinningSkipped && !b.isMindmapPerfect;
    if (topicFilter === 'sr_due') return b.srStatus === 'overdue' || b.srStatus === 'due_soon';
    if (topicFilter === 'illusion') return b.illusionWarning;
    return true;
  });

  const bossHistoryToShow = showAllSubjectBosses
    ? state.profile.bossHistory ?? []
    : (state.profile.bossHistory ?? []).filter(
        (b) =>
          b.subjectId === activeReport.subjectId ||
          b.topicIds.some((tid) =>
            activeReport.topicBreakdowns.some((tb) => tb.topic.id === tid)
          )
      );

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/35 bg-gradient-to-br from-[#16233b] via-[#11192b] to-[#0b111e] p-5 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <Gauge className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Meilenstein-Pfad &amp; Realistischer Prüfungsreife-Tracker
            </div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Meilensteine &amp; Prüfungsreife
            </h1>
            <p className="text-xs text-slate-300">
              Pre-Study · Mindmap · 6/6 GRINDE-Skinning · Spaced Repetition · Curveballs · Auswendig · Spicker · Bosskämpfe
            </p>
          </div>
        </div>
      </div>

      {/* Subject Overview Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {reports.map((rep) => {
          const selected = rep.subjectId === activeReport.subjectId;
          const st = verdictStyle(rep.verdict);
          const track = computeSubjectMilestones(rep, state);
          return (
            <button
              key={rep.subjectId}
              type="button"
              onClick={() => onSelectSubject(rep.subjectId)}
              className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                selected
                  ? 'border-amber-400 bg-[#182542] shadow-lg shadow-amber-950/30'
                  : 'border-slate-800 bg-[#111829] hover:border-slate-600'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-white">
                    {rep.subjectName}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {track.claimableCount > 0 && (
                      <span
                        className="h-2 w-2 animate-pulse rounded-full bg-amber-300"
                        title="Meilenstein-Belohnung abholbereit"
                      />
                    )}
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${st.dot}`} />
                  </div>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className={`font-mono-code text-2xl font-bold ${st.ring}`}>
                    {rep.overallScore}%
                  </span>
                  <span className="text-[11px] font-semibold text-slate-300">
                    {track.completedCount}/{track.totalCount} Etappen
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${st.bar}`}
                    style={{ width: `${rep.overallScore}%` }}
                  />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10px]">
                {track.examOutcome === 'passed' ? (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-200">
                    Bestanden{rep.config.achievedGrade ? ` (${rep.config.achievedGrade})` : ' ✓'}
                  </span>
                ) : track.examOutcome === 'failed' ? (
                  <span className="rounded-full bg-rose-500/20 px-2 py-0.5 font-bold text-rose-200">
                    2. Anlauf
                  </span>
                ) : (
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold ${
                      rep.config.spickerAllowed
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {rep.config.spickerAllowed ? 'Spicker erlaubt' : 'Ohne Spicker'}
                  </span>
                )}
                {rep.bossSummary.lastAttempt && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono-code font-semibold ${
                      rep.bossSummary.lastAttempt.passed
                        ? 'bg-sky-500/15 text-sky-200'
                        : 'bg-rose-500/15 text-rose-200'
                    }`}
                  >
                    Boss {Math.round(rep.bossSummary.lastAttempt.ratio * 100)}%
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Visual Per-Subject Milestone Journey Map */}
      <SubjectMilestoneMap
        report={activeReport}
        subjectAccentColor={
          subjects.find((s) => s.id === activeReport.subjectId)?.accentColor ?? '#f59e0b'
        }
        onNavigate={onNavigate}
      />

      {/* Main Subject Verdict + Exam/Spicker Settings */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Verdict & 6 Pillars */}
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#121a2d] p-5 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${activeStyle.badge}`}
                >
                  <span className={`h-2 w-2 rounded-full ${activeStyle.dot}`} />
                  <span>{activeReport.verdictLabel}</span>
                </span>
                {activeReport.examCountdownLabel && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-200">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{activeReport.examCountdownLabel}</span>
                  </span>
                )}
                <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-300">
                  {activeReport.topicBreakdowns.length} Themen
                </span>
              </div>
              <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                {activeReport.subjectName}
              </h2>
              <p className="text-xs leading-relaxed text-slate-300">
                {activeReport.verdictSubtext}
              </p>
            </div>

            <div className="flex flex-col items-end rounded-2xl border border-slate-700/80 bg-slate-900/80 px-4 py-3 text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Prüfungsreife
              </span>
              <span className={`font-mono-code text-3xl font-bold ${activeStyle.ring}`}>
                {activeReport.overallScore}%
              </span>
              <span className="text-[11px] text-slate-400">
                Zielnote: {activeReport.config.targetGrade || '5.0'}
              </span>
            </div>
          </div>

          {/* 6 Pillars */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeReport.pillars.map((pil) => {
              const colorClass =
                pil.status === 'good'
                  ? 'bg-emerald-400'
                  : pil.status === 'warn'
                  ? 'bg-amber-400'
                  : 'bg-rose-500';
              return (
                <div
                  key={pil.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200">{pil.label}</span>
                    <span className="font-mono-code font-bold text-white">{pil.pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${colorClass} transition-all`}
                      style={{ width: `${pil.pct}%` }}
                    />
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">{pil.detail}</div>
                </div>
              );
            })}
          </div>

          {/* Honest Blockers */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
              {activeReport.blockers.length > 0 ? (
                <>
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  <span>Ehrlicher Check: Was bis zur Prüfungsreife noch fehlt</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span className="text-emerald-300">Alle wichtigen Prüfkriterien erfüllt!</span>
                </>
              )}
            </div>
            {activeReport.blockers.length > 0 ? (
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {activeReport.blockers.map((b, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 rounded-lg border border-rose-500/20 bg-rose-950/15 px-2.5 py-1.5 text-xs text-rose-100"
                  >
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-emerald-200">
                Keine kritischen Lücken mehr offen. Halte das Niveau mit lockerer Spaced Repetition!
              </p>
            )}
          </div>
        </div>

        {/* Right Card: Exam & Spicker Configuration */}
        <div className="space-y-3.5 rounded-2xl border border-slate-800 bg-[#121a2d] p-5 lg:col-span-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
            <FileCheck2 className="h-4 w-4" />
            <span>Prüfungs- &amp; Spicker-Setup</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] text-slate-400">Prüfungsdatum</label>
              <input
                type="date"
                value={activeReport.config.examDate ?? ''}
                onChange={(e) =>
                  updateSubjectExamConfig(activeReport.subjectId, { examDate: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Zielnote</label>
              <input
                type="text"
                value={activeReport.config.targetGrade ?? '5.0'}
                onChange={(e) =>
                  updateSubjectExamConfig(activeReport.subjectId, { targetGrade: e.target.value })
                }
                placeholder="z.B. 5.5"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] text-slate-400">Prüfungsformat</label>
            <input
              type="text"
              value={activeReport.config.examFormat ?? ''}
              onChange={(e) =>
                updateSubjectExamConfig(activeReport.subjectId, { examFormat: e.target.value })
              }
              placeholder="z.B. Schriftlich 90 Min."
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
            />
          </div>

          {/* Spicker Toggle & Status */}
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Spicker erlaubt?</span>
              <button
                type="button"
                onClick={() =>
                  updateSubjectExamConfig(activeReport.subjectId, {
                    spickerAllowed: !activeReport.config.spickerAllowed,
                  })
                }
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  activeReport.config.spickerAllowed
                    ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                    : 'border border-slate-600 bg-slate-800 text-slate-300'
                }`}
              >
                {activeReport.config.spickerAllowed ? 'Ja, erlaubt ✓' : 'Nein (ohne)'}
              </button>
            </div>

            {activeReport.config.spickerAllowed ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  {SPICKER_STATUS_OPTIONS.map((opt) => {
                    const active = activeReport.config.spickerStatus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateSubjectExamConfig(activeReport.subjectId, {
                            spickerStatus: opt.id as SpickerStatus,
                          })
                        }
                        className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-semibold transition ${
                          active
                            ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                            : 'border-slate-700 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <textarea
                  rows={2}
                  value={activeReport.config.spickerNotes ?? ''}
                  onChange={(e) =>
                    updateSubjectExamConfig(activeReport.subjectId, {
                      spickerNotes: e.target.value,
                    })
                  }
                  placeholder="Was muss unbedingt auf den Spicker?"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-xs text-white placeholder:text-slate-500"
                />
              </div>
            ) : (
              <p className="text-[11px] text-slate-400">
                Kein Spicker erlaubt — Fokus besonders auf Auswendig-Check, Curveballs &amp; Bosskämpfe.
              </p>
            )}
          </div>

          {/* Extra Exam Simulation Toggles */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                updateSubjectExamConfig(activeReport.subjectId, {
                  pastExamDone: !activeReport.config.pastExamDone,
                })
              }
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition ${
                activeReport.config.pastExamDone
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Probeklausur</span>
            </button>
            <button
              type="button"
              onClick={() =>
                updateSubjectExamConfig(activeReport.subjectId, {
                  oralPracticeDone: !activeReport.config.oralPracticeDone,
                })
              }
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition ${
                activeReport.config.oralPracticeDone
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Frei erklärt</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('topics')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              subTab === 'topics'
                ? 'border border-amber-400/50 bg-amber-500/15 text-amber-200'
                : 'border border-slate-800 bg-[#121a2d] text-slate-300 hover:text-white'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Themen, GRINDE-Skinning &amp; Sicherheit</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('plan')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              subTab === 'plan'
                ? 'border border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                : 'border border-slate-800 bg-[#121a2d] text-slate-300 hover:text-white'
            }`}
          >
            <ListChecks className="h-4 w-4" />
            <span>Lernplan &amp; Basis-Routine</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('bosses')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              subTab === 'bosses'
                ? 'border border-rose-400/50 bg-rose-500/15 text-rose-200'
                : 'border border-slate-800 bg-[#121a2d] text-slate-300 hover:text-white'
            }`}
          >
            <Swords className="h-4 w-4" />
            <span>Bosskämpfe ({activeReport.bossSummary.attempts})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('boss')}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 px-3.5 py-2 text-xs font-bold text-white shadow hover:brightness-110"
        >
          <Swords className="h-3.5 w-3.5" />
          <span>Boss-Fight starten</span>
        </button>
      </div>

      {/* TAB 1: Topics & GRINDE */}
      {subTab === 'topics' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: `Alle (${activeReport.topicBreakdowns.length})` },
                { id: 'open', label: 'Noch nicht ready' },
                { id: 'skinning', label: 'GRINDE offen' },
                { id: 'sr_due', label: 'SR fällig' },
                { id: 'illusion', label: 'Illusions-Check' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTopicFilter(f.id as typeof topicFilter)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    topicFilter === f.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'border border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
              <span className="font-semibold text-amber-200">GRINDE:</span>
              {MINDMAP_SKINNING_CRITERIA.map((c) => (
                <span key={c.id}>
                  <strong className="text-slate-200">{c.letter}</strong>={c.shortTitle}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredTopics.map((b) => {
              const prog = state.topicProgress[b.topic.id];
              const checklist = prog?.skinningChecklist ?? {};
              return (
                <div
                  key={b.topic.id}
                  className={`rounded-2xl border p-4 transition ${
                    b.stage === 'ready'
                      ? 'border-emerald-500/40 bg-emerald-950/15'
                      : b.illusionWarning
                      ? 'border-amber-400/50 bg-[#1a1a28]'
                      : 'border-slate-800 bg-[#121a2d]'
                  }`}
                >
                  <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono-code text-[11px] font-bold text-amber-300">
                          #{b.topic.number}
                        </span>
                        <h3 className="text-sm font-bold text-white sm:text-base">
                          {b.topic.title}
                        </h3>
                        <span className="font-mono-code text-xs font-bold text-emerald-300">
                          {b.score}% Reife
                        </span>
                        {b.skinningSkipped ? (
                          <span className="rounded-full border border-slate-600 bg-slate-800/80 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                            Mindmap abgewählt
                          </span>
                        ) : (
                          b.isMindmapPerfect && (
                            <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                              Mindmap {b.skinningTotal}/{b.skinningTotal} perfekt ✓
                            </span>
                          )
                        )}
                        {b.illusionWarning && (
                          <span
                            title="Hohes Sicherheitsgefühl, aber noch kein aktiver Abruf-/Boss-Beweis (oder letzter Boss < 60%)"
                            className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200"
                          >
                            <AlertTriangle className="h-3 w-3" />
                            <span>Noch testen!</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">
                        Nächster sinnvoller Schritt: <span className="text-sky-300">{b.nextStepLabel}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigate('explorer', b.topic.id)}
                        className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400/50 hover:text-amber-200"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Thema öffnen</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('curveball', b.topic.id)}
                        className="flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                      >
                        <Zap className="h-3.5 w-3.5" />
                        <span>Curveballs</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('boss', b.topic.id)}
                        className="flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
                      >
                        <Swords className="h-3.5 w-3.5" />
                        <span>Boss</span>
                      </button>
                    </div>
                  </div>

                  {/* Interactive Controls Row */}
                  <div className="mt-3 grid gap-3 border-t border-slate-800/80 pt-3 md:grid-cols-2 xl:grid-cols-4">
                    {/* 1. Workflow Base */}
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Basis-Schritte
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            ['pre_study', 'Pre-Study', b.preStudySkipped],
                            ['mindmap', 'Mindmap', b.mindmapSkipped],
                            ['seminar_details', 'Seminar', b.seminarSkipped],
                          ] as const
                        ).map(([stepId, lbl, skipped]) => {
                          const done = Boolean(prog?.workflowSteps?.[stepId]);
                          return (
                            <button
                              key={stepId}
                              type="button"
                              onClick={() => toggleWorkflowStep(b.topic.id, stepId)}
                              title={skipped ? `${lbl} (abgewählt — Klick zum Aktivieren)` : lbl}
                              className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                                skipped
                                  ? 'border-slate-800 bg-slate-950/60 text-slate-500 line-through opacity-65 hover:text-slate-300'
                                  : done
                                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                              }`}
                            >
                              <Check className="h-3 w-3" />
                              <span>{lbl}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. GRINDE Skinning */}
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {b.skinningSkipped
                          ? 'GRINDE-Skinning (abgewählt)'
                          : `GRINDE-Skinning (${b.skinningDone}/${b.skinningTotal})`}
                      </div>
                      {b.skinningSkipped ? (
                        <div className="rounded-lg border border-dashed border-slate-800 bg-slate-950/40 px-2.5 py-1.5 text-[11px] text-slate-500">
                          Mindmap &amp; GRINDE-Check für dieses Thema abgewählt
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {MINDMAP_SKINNING_CRITERIA.map((crit) => {
                            const checked = Boolean(checklist[crit.id] || b.isMindmapPerfect);
                            return (
                              <button
                                key={crit.id}
                                type="button"
                                title={`${crit.letter} · ${crit.title}: ${crit.description}`}
                                onClick={() => toggleSkinningCriterion(b.topic.id, crit.id)}
                                className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                                  checked
                                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                                    : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-amber-400/50 hover:text-amber-200'
                                }`}
                              >
                                {crit.letter} · {crit.shortTitle}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* 3. Curveballs, Auswendig & SR */}
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Aktiver Abruf &amp; Auswendig
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleTopicMemorized(b.topic.id)}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                            b.memorized
                              ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                              : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400/50'
                          }`}
                        >
                          {b.memorized ? 'Auswendig ✓' : 'Auswendig?'}
                        </button>
                        <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px]">
                          <span className="text-slate-400">CB:</span>
                          <span className="font-mono-code font-bold text-sky-200">
                            {b.curveballPassed}/{b.curveballAttempted}
                          </span>
                          <button
                            type="button"
                            title="1 Curveball gelöst loggen"
                            onClick={() => recordTopicCurveballResult(b.topic.id, true)}
                            className="ml-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200 hover:bg-emerald-500/35"
                          >
                            +✓
                          </button>
                          <button
                            type="button"
                            title="1 Curveball verpasst loggen"
                            onClick={() => recordTopicCurveballResult(b.topic.id, false)}
                            className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-200 hover:bg-rose-500/35"
                          >
                            +✗
                          </button>
                        </div>
                        <span
                          className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                            b.srStatus === 'fresh'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : b.srStatus === 'due_soon'
                              ? 'bg-amber-500/15 text-amber-300'
                              : b.srStatus === 'overdue'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          SR:{' '}
                          {b.srStatus === 'fresh'
                            ? 'Frisch'
                            : b.srStatus === 'due_soon'
                            ? 'Bald'
                            : b.srStatus === 'overdue'
                            ? 'Überfällig'
                            : 'Offen'}
                        </span>
                      </div>
                    </div>

                    {/* 4. Confidence Rating */}
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Sicherheitsgefühl (1 = unsicher · 5 = fest)
                      </div>
                      <div className="flex items-center gap-1">
                        {([1, 2, 3, 4, 5] as const).map((lvl) => {
                          const active = b.confidence === lvl;
                          return (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => setTopicConfidence(b.topic.id, lvl)}
                              className={`h-7 w-7 rounded-lg border font-mono-code text-xs font-bold transition ${
                                active
                                  ? lvl >= 4
                                    ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                                    : lvl === 3
                                    ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                                    : 'border-rose-400 bg-rose-500/25 text-rose-200'
                                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                              }`}
                            >
                              {lvl}
                            </button>
                          );
                        })}
                        {b.lastBossRatio !== null && (
                          <span className="ml-2 font-mono-code text-[11px] font-bold text-slate-300">
                            Boss: {Math.round(b.lastBossRatio * 100)}%
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: System Study Plan */}
      {subTab === 'plan' && (
        <div className="space-y-5">
          {/* Always-On Foundation Routine */}
          <div className="rounded-2xl border border-emerald-400/35 bg-gradient-to-r from-emerald-950/35 via-[#121a2d] to-[#121a2d] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  <Flame className="h-4 w-4" />
                  <span>Basis-Routine (Läuft immer mit)</span>
                </div>
                <h3 className="mt-1 font-display text-lg font-bold text-white">
                  Spaced Repetition &amp; Pre-Study sind dein Fundament
                </h3>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2">
                <Clock className="h-4 w-4 text-amber-300" />
                <div className="text-xs">
                  <div className="text-slate-400">Empfohlenes Tempo</div>
                  <div className="font-mono-code font-bold text-amber-200">
                    ~{activeReport.studyPlan.recommendedDailyMinutes} Min./Tag (Rest:{' '}
                    {formatEffort(activeReport.studyPlan.remainingMinutes)})
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {activeReport.studyPlan.dailyRoutine.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                    item.done
                      ? 'border-emerald-500/35 bg-emerald-950/20'
                      : 'border-amber-400/40 bg-slate-900/75'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-white">
                      {item.done ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Target className="h-4 w-4 text-amber-300" />
                      )}
                      <span>{item.title}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-300">{item.detail}</p>
                  </div>
                  {!item.done && (
                    <button
                      type="button"
                      onClick={() => onNavigate(item.targetView, item.topicId)}
                      className="shrink-0 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
                    >
                      Start ({item.effortMinutes}m)
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 4 Phases */}
          <div className="grid gap-4 lg:grid-cols-2">
            {activeReport.studyPlan.phases.map((phase) => {
              const doneItems = phase.items.filter((i) => i.done).length;
              return (
                <div
                  key={phase.id}
                  className="rounded-2xl border border-slate-800 bg-[#121a2d] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-amber-100">{phase.title}</h3>
                      <p className="text-[11px] text-slate-400">{phase.subtitle}</p>
                    </div>
                    <span className="rounded-full bg-slate-800 px-2.5 py-0.5 font-mono-code text-xs font-bold text-emerald-300">
                      {doneItems}/{phase.items.length}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {phase.items.map((item) => (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${
                          item.done
                            ? 'border-emerald-500/30 bg-emerald-950/15 opacity-80'
                            : 'border-slate-800 bg-slate-900/70'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs font-semibold text-white">
                            {item.done ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                            ) : (
                              <ClipboardCheck className="h-4 w-4 shrink-0 text-sky-300" />
                            )}
                            <span className="truncate">{item.title}</span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-400">{item.detail}</p>
                        </div>

                        {!item.done && (
                          <button
                            type="button"
                            onClick={() => onNavigate(item.targetView, item.topicId)}
                            className="shrink-0 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-200 hover:bg-sky-500/25"
                          >
                            {item.effortMinutes > 0 ? `~${item.effortMinutes}m →` : 'Öffnen →'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Boss-Fights History */}
      {subTab === 'bosses' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/35 bg-[#191426] p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <div className="text-[11px] text-slate-400">Läufe in {activeReport.subjectName}</div>
                <div className="font-mono-code text-xl font-bold text-white">
                  {activeReport.bossSummary.attempts}
                </div>
              </div>
              <div className="h-8 w-px bg-slate-700" />
              <div>
                <div className="text-[11px] text-slate-400">Bestanden (≥ 60%)</div>
                <div className="font-mono-code text-xl font-bold text-emerald-300">
                  {activeReport.bossSummary.passedCount}
                </div>
              </div>
              <div className="h-8 w-px bg-slate-700" />
              <div>
                <div className="text-[11px] text-slate-400">Schnitt</div>
                <div className="font-mono-code text-xl font-bold text-amber-300">
                  {activeReport.bossSummary.avgPct !== null
                    ? `${activeReport.bossSummary.avgPct}%`
                    : '—'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAllSubjectBosses((v) => !v)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white"
              >
                {showAllSubjectBosses ? 'Nur dieses Fach' : 'Alle Fächer zeigen'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('boss')}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 px-4 py-2 text-xs font-bold text-white hover:brightness-110"
              >
                <Swords className="h-4 w-4" />
                <span>Neuen Bosskampf starten</span>
              </button>
            </div>
          </div>

          {bossHistoryToShow.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-[#111829] p-8 text-center">
              <Award className="mx-auto h-10 w-10 text-slate-500" />
              <h3 className="mt-2 text-sm font-bold text-white">
                Noch kein Boss-Fight für {activeReport.subjectName} geloggt
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Jeder Bosskampf (auch wenn er nicht perfekt lief) wird hier gespeichert, damit du deinen Verlauf realistisch siehst.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('boss')}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
              >
                <Compass className="h-4 w-4" />
                <span>In die Boss-Arena</span>
              </button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {bossHistoryToShow.map((run) => {
                const pct = Math.round(run.ratio * 100);
                const borderClass =
                  pct >= 80
                    ? 'border-emerald-400/50 bg-emerald-950/20'
                    : run.passed
                    ? 'border-amber-400/50 bg-amber-950/15'
                    : 'border-rose-500/50 bg-rose-950/20';
                return (
                  <div key={run.id} className={`rounded-2xl border p-4 ${borderClass}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-white">{run.title}</div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          {new Date(run.timestamp).toLocaleString('de-CH', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </div>
                      </div>
                      <span
                        className={`font-mono-code text-lg font-bold ${
                          pct >= 80
                            ? 'text-emerald-300'
                            : run.passed
                            ? 'text-amber-300'
                            : 'text-rose-300'
                        }`}
                      >
                        {pct}%
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="font-mono-code text-slate-300">
                        {run.score} / {run.total} richtig
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          run.passed
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : 'bg-rose-500/20 text-rose-200'
                        }`}
                      >
                        {run.passed ? 'Bestanden ✓' : 'Noch üben'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
