import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Crown,
  Gauge,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import {
  BossArchetype,
  BossRank,
  evaluateBestiaryEntries,
  EvaluatedBestiaryBoss,
} from '../data/bestiaryData';
import { useLearningStore } from '../store/useLearningStore';
import { ActiveView } from '../types/learning';
import { computeSubjectReadiness } from '../utils/examReadiness';

interface TrophyHallBestiaryProps {
  onSelectSubject: (subjectId: string) => void;
  onNavigate: (view: ActiveView) => void;
}

const RANK_STYLE: Record<BossRank, { label: string; cls: string }> = {
  undefeated: {
    label: 'Unbesiegt',
    cls: 'border-slate-600/60 bg-slate-800/60 text-slate-300',
  },
  bronze: {
    label: 'Bezwungen',
    cls: 'border-amber-600/50 bg-amber-900/30 text-amber-200',
  },
  silver: {
    label: 'Souverän',
    cls: 'border-slate-300/50 bg-slate-300/15 text-slate-100',
  },
  gold: {
    label: 'Makellos',
    cls: 'border-amber-400/75 bg-amber-500/20 text-amber-200',
  },
};

const BossEmblemSvg: React.FC<{
  archetype: BossArchetype;
  accentColor: string;
  defeated: boolean;
}> = ({ archetype, accentColor, defeated }) => {
  const stroke = defeated ? accentColor : '#64748b';
  const fill = defeated ? accentColor : '#1e293b';

  return (
    <svg
      viewBox="0 0 88 88"
      className={`h-16 w-16 shrink-0 transition ${defeated ? '' : 'opacity-65 grayscale'}`}
      aria-hidden="true"
    >
      <circle
        cx="44"
        cy="44"
        r="38"
        fill="#0d0a10"
        stroke={stroke}
        strokeWidth={defeated ? '2.2' : '1.4'}
        strokeDasharray={defeated ? undefined : '4 5'}
      />
      {archetype === 'warden' && (
        <g>
          <path d="M28 58 L44 22 L60 58 Z" fill={fill} fillOpacity="0.25" stroke={stroke} strokeWidth="2" />
          <path d="M44 20 L44 66 M30 44 L58 44" stroke="#fbbf24" strokeWidth="2.2" opacity={defeated ? 1 : 0.35} />
          <circle cx="44" cy="40" r="5" fill={defeated ? '#fef08a' : '#475569'} />
        </g>
      )}
      {archetype === 'golem' && (
        <g>
          <polygon points="44,18 66,34 60,64 28,64 22,34" fill={fill} fillOpacity="0.25" stroke={stroke} strokeWidth="2" />
          <circle cx="36" cy="42" r="3.5" fill={defeated ? '#fde047' : '#475569'} />
          <circle cx="52" cy="42" r="3.5" fill={defeated ? '#fde047' : '#475569'} />
          <line x1="34" y1="54" x2="54" y2="54" stroke={stroke} strokeWidth="2.2" />
        </g>
      )}
      {archetype === 'archon' && (
        <g>
          <path d="M44 18 L64 44 L44 70 L24 44 Z" fill={fill} fillOpacity="0.25" stroke={stroke} strokeWidth="2" />
          <circle cx="44" cy="44" r="10" fill="none" stroke="#fbbf24" strokeWidth="2" opacity={defeated ? 1 : 0.4} />
          <circle cx="44" cy="44" r="4" fill={defeated ? '#fef08a' : '#475569'} />
        </g>
      )}
      {archetype === 'phantom' && (
        <g>
          <path d="M26 56 C26 28, 62 28, 62 56 L54 66 L44 58 L34 66 Z" fill={fill} fillOpacity="0.25" stroke={stroke} strokeWidth="2" />
          <ellipse cx="37" cy="44" rx="3" ry="5" fill={defeated ? '#e0f2fe' : '#475569'} />
          <ellipse cx="51" cy="44" rx="3" ry="5" fill={defeated ? '#e0f2fe' : '#475569'} />
        </g>
      )}
      {archetype === 'titan' && (
        <g>
          <rect x="26" y="24" width="36" height="40" rx="6" fill={fill} fillOpacity="0.25" stroke={stroke} strokeWidth="2" />
          <path d="M26 36 L62 36 M44 24 L44 64" stroke="#fbbf24" strokeWidth="1.8" opacity={defeated ? 0.9 : 0.35} />
        </g>
      )}
      {archetype === 'sentinel' && (
        <g>
          <path d="M44 18 L62 28 L58 54 L44 68 L30 54 L26 28 Z" fill={fill} fillOpacity="0.25" stroke={stroke} strokeWidth="2" />
          <circle cx="44" cy="42" r="6" fill={defeated ? '#fbbf24' : '#475569'} />
        </g>
      )}
    </svg>
  );
};

export const TrophyHallBestiary: React.FC<TrophyHallBestiaryProps> = ({
  onSelectSubject,
  onNavigate,
}) => {
  const { state, allTopics } = useLearningStore();
  const [tab, setTab] = useState<'hall' | 'bestiary'>('hall');
  const [selectedBossId, setSelectedBossId] = useState<string | null>(null);

  const subjects = useMemo(
    () => [
      { id: 'ph-nms', name: 'Deutsch · Linguistik' },
      ...(state.profile.customSubjects ?? []).map((s) => ({ id: s.id, name: s.name })),
    ],
    [state.profile.customSubjects]
  );

  const moduleReports = useMemo(
    () =>
      subjects.map((subj) => {
        const topics = allTopics.filter((t) => t.subjectId === subj.id);
        const report = computeSubjectReadiness(subj.id, subj.name, topics, state);
        const cfg = state.profile.subjectExamConfigs?.[subj.id];
        const bossRuns = (state.profile.bossHistory ?? []).filter((b) => b.subjectId === subj.id);
        const bestBoss = bossRuns.reduce<number>((best, run) => Math.max(best, run.ratio), 0);
        const hasBossWin = bossRuns.some((b) => b.passed);
        const isPassed = cfg?.examOutcome === 'passed';
        const isMastered = isPassed || (report.overallScore >= 85 && hasBossWin);
        return {
          subj,
          report,
          cfg,
          bestBossPct: Math.round(bestBoss * 100),
          hasBossWin,
          isPassed,
          isMastered,
        };
      }),
    [subjects, allTopics, state]
  );

  const { moduleBosses } = useMemo(
    () => evaluateBestiaryEntries(state, allTopics),
    [state, allTopics]
  );

  const selectedBoss: EvaluatedBestiaryBoss =
    moduleBosses.find((b) => b.def.id === selectedBossId) ?? moduleBosses[0];

  const totalBossWins = (state.profile.bossHistory ?? []).filter((b) => b.passed).length;
  const defeatedUniqueBosses = moduleBosses.filter((b) => b.wins > 0).length;
  const masteredModulesCount = moduleReports.filter((m) => m.isMastered).length;
  const trophiesCount = (state.profile.bossTrophies ?? []).length;

  const handleChallengeBoss = (subjectId: string) => {
    onSelectSubject(subjectId);
    onNavigate('boss');
  };

  const handleOpenReadiness = (subjectId: string) => {
    onSelectSubject(subjectId);
    onNavigate('tracker');
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-4 sm:p-6">
      {/* Header Banner */}
      <div className="rpg-frame rounded-3xl bg-gradient-to-br from-[#1f131b] via-[#141018] to-[#1d1512] p-5 shadow-2xl sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/50 bg-gradient-to-br from-rose-700 to-amber-500 text-amber-100 shadow-lg">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-rpg text-xl font-bold tracking-wide text-amber-100 sm:text-2xl">
                Trophäenhalle & Bestiarium
              </h1>
              <p className="text-xs text-amber-200/75">
                Ehrenhalle für gemeisterte Module, bestandene Prüfungen und bezwungene Prüfungs-Bosse.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('hall')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-extrabold transition ${
                tab === 'hall'
                  ? 'border-amber-400 bg-gradient-to-r from-rose-700 to-amber-600 text-white shadow-sm'
                  : 'border-amber-500/25 bg-black/40 text-slate-300 hover:border-amber-400/60 hover:text-amber-100'
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              <span>Trophäenhalle ({masteredModulesCount}/{moduleReports.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('bestiary')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-extrabold transition ${
                tab === 'bestiary'
                  ? 'border-amber-400 bg-gradient-to-r from-rose-700 to-amber-600 text-white shadow-sm'
                  : 'border-amber-500/25 bg-black/40 text-slate-300 hover:border-amber-400/60 hover:text-amber-100'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Bestiarium ({defeatedUniqueBosses}/{moduleBosses.length})</span>
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-amber-500/25 bg-black/35 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300/80">
              Gemeisterte Module
            </div>
            <div className="mt-1 font-mono-code text-2xl font-black text-amber-100">
              {masteredModulesCount} / {moduleReports.length}
            </div>
          </div>
          <div className="rounded-2xl border border-rose-500/25 bg-black/35 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300/85">
              Besiegte Bosse (Kodex)
            </div>
            <div className="mt-1 font-mono-code text-2xl font-black text-rose-100">
              {defeatedUniqueBosses} / {moduleBosses.length}
            </div>
          </div>
          <div className="rounded-2xl border border-amber-500/25 bg-black/35 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300/80">
              Bosskampf-Siege gesamt
            </div>
            <div className="mt-1 font-mono-code text-2xl font-black text-white">
              {totalBossWins}
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-500/25 bg-black/35 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300/85">
              Errungene Boss-Trophäen
            </div>
            <div className="mt-1 font-mono-code text-2xl font-black text-emerald-200">
              {trophiesCount}
            </div>
          </div>
        </div>
      </div>

      {/* TAB 1: TROPHÄENHALLE (MODULE) */}
      {tab === 'hall' && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {moduleReports.map(({ subj, report, cfg, bestBossPct, hasBossWin, isPassed, isMastered }) => {
            const tierColor = isMastered
              ? 'border-amber-400/75 bg-gradient-to-br from-[#241913] via-[#171116] to-[#1d1412]'
              : report.overallScore >= 60
              ? 'border-amber-500/35 bg-[#151118]'
              : 'border-slate-700/60 bg-[#120f15]';

            return (
              <div
                key={subj.id}
                className={`portal-card rpg-frame flex flex-col justify-between rounded-3xl p-5 ${tierColor}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${
                          isMastered
                            ? 'border-amber-400 bg-amber-500/20 text-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.28)]'
                            : report.overallScore >= 60
                            ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                            : 'border-slate-700 bg-slate-900 text-slate-500'
                        }`}
                      >
                        {isMastered ? (
                          <Crown className="h-6 w-6" />
                        ) : report.overallScore >= 60 ? (
                          <Shield className="h-6 w-6" />
                        ) : (
                          <Lock className="h-5 w-5" />
                        )}
                      </div>
                      <div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                            isPassed
                              ? 'bg-emerald-500/20 text-emerald-200'
                              : isMastered
                              ? 'bg-amber-500/20 text-amber-200'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {isPassed
                            ? 'Prüfung bestanden ✓'
                            : isMastered
                            ? 'Modul gemeistert'
                            : 'In Eroberung'}
                        </span>
                        <h3 className="mt-1 font-display text-base font-black text-white">
                          {subj.name}
                        </h3>
                      </div>
                    </div>
                    <span className="font-mono-code text-lg font-black text-amber-300">
                      {report.overallScore}%
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-black/50">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-600 via-amber-500 to-amber-300 transition-all duration-500"
                      style={{ width: `${Math.max(4, report.overallScore)}%` }}
                    />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        Bester Bosskampf
                      </div>
                      <div className="mt-0.5 font-mono-code font-extrabold text-amber-200">
                        {hasBossWin ? `${bestBossPct}% ✓` : bestBossPct > 0 ? `${bestBossPct}%` : 'Noch offen'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        Prüfungs-Note
                      </div>
                      <div className="mt-0.5 font-mono-code font-extrabold text-white">
                        {cfg?.achievedGrade ? `Note ${cfg.achievedGrade}` : cfg?.examDate || 'Offen'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => handleOpenReadiness(subj.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-black/40 px-3 py-2 text-xs font-bold text-amber-100 transition hover:border-amber-400 hover:bg-amber-500/15"
                  >
                    <Gauge className="h-3.5 w-3.5" />
                    <span>Prüfungsreife</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleChallengeBoss(subj.id)}
                    className="game-btn-crimson inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span>Boss fordern</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: BESTIARIUM (HUNTER'S JOURNAL) */}
      {tab === 'bestiary' && (
        <div className="space-y-6">
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Boss List */}
            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
              {moduleBosses.map((entry) => {
                const defeated = entry.wins > 0;
                const isSelected = selectedBoss?.def.id === entry.def.id;
                const rankBadge = RANK_STYLE[entry.rank];

                return (
                  <button
                    key={entry.def.id}
                    type="button"
                    onClick={() => setSelectedBossId(entry.def.id)}
                    className={`portal-card flex items-center gap-3.5 rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-amber-400 bg-amber-500/12'
                        : defeated
                        ? 'border-amber-500/30 bg-[#151118]'
                        : 'border-slate-700/70 bg-[#110e14]'
                    }`}
                  >
                    <BossEmblemSvg
                      archetype={entry.def.archetype}
                      accentColor={entry.def.accentColor}
                      defeated={defeated}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${rankBadge.cls}`}
                        >
                          {rankBadge.label}
                        </span>
                        {entry.bestTotal > 0 && (
                          <span className="font-mono-code text-xs font-extrabold text-amber-300">
                            {Math.round(entry.bestRatio * 100)}%
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 truncate font-rpg text-sm font-bold text-amber-100">
                        {defeated ? entry.def.bossName : 'Unbekannter Wächter'}
                      </h3>
                      <p className="truncate text-[11px] text-slate-400">
                        {entry.def.subjectName}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Boss Codex Detail */}
            {selectedBoss && (
              <div className="rpg-frame flex flex-col justify-between rounded-3xl bg-gradient-to-br from-[#1d121a] via-[#130f17] to-[#1a1312] p-5 lg:col-span-5">
                <div>
                  <div className="flex items-center gap-4">
                    <BossEmblemSvg
                      archetype={selectedBoss.def.archetype}
                      accentColor={selectedBoss.def.accentColor}
                      defeated={selectedBoss.wins > 0}
                    />
                    <div>
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                          RANK_STYLE[selectedBoss.rank].cls
                        }`}
                      >
                        {RANK_STYLE[selectedBoss.rank].label}
                      </span>
                      <h2 className="font-rpg mt-1 text-lg font-bold text-amber-100">
                        {selectedBoss.wins > 0
                          ? selectedBoss.def.bossName
                          : `${selectedBoss.def.bossName} (Schatten)`}
                      </h2>
                      <p className="text-xs font-semibold text-amber-300/80">
                        {selectedBoss.def.epithet} · {selectedBoss.def.subjectName}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border border-white/10 bg-black/35 p-2.5">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Kämpfe</div>
                      <div className="font-mono-code text-base font-black text-white">
                        {selectedBoss.attempts}
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-black/35 p-2.5">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Siege</div>
                      <div className="font-mono-code text-base font-black text-emerald-300">
                        {selectedBoss.wins}
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-black/35 p-2.5">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Rekord</div>
                      <div className="font-mono-code text-base font-black text-amber-300">
                        {selectedBoss.bestTotal > 0
                          ? `${selectedBoss.bestScore}/${selectedBoss.bestTotal}`
                          : '—'}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3 rounded-2xl border border-amber-500/20 bg-black/35 p-4 text-xs leading-relaxed">
                    <div>
                      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Kodex-Eintrag</span>
                      </div>
                      <p className="text-slate-200">
                        {selectedBoss.wins > 0
                          ? selectedBoss.def.codexLore
                          : `${selectedBoss.def.shadowHint} Besiege diesen Prüfungs-Boss im Boss-Fight, um den vollständigen Kodex-Eintrag zu enthüllen.`}
                      </p>
                    </div>
                    <div className="border-t border-white/10 pt-2.5">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-rose-300">
                        Schwachpunkt-Hinweis
                      </div>
                      <p className="mt-0.5 text-slate-300">{selectedBoss.def.weaknessTip}</p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleChallengeBoss(selectedBoss.def.subjectId)}
                  className="game-btn-crimson mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold"
                >
                  <Swords className="h-4 w-4" />
                  <span>
                    {selectedBoss.wins > 0 ? 'Erneut herausfordern' : 'Zum Bosskampf antreten'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Chronik der Boss-Trophäen */}
          <div className="rpg-frame rounded-3xl bg-[#130f17] p-5">
            <h2 className="font-rpg mb-3 flex items-center gap-2 text-base font-bold text-amber-100">
              <Award className="h-5 w-5 text-amber-400" />
              <span>Chronik der Boss-Trophäen</span>
            </h2>
            {(state.profile.bossTrophies ?? []).length === 0 ? (
              <p className="text-xs text-slate-400">
                Noch keine Boss-Trophäen errungen. Starte deinen ersten Prüfungs-Bosskampf in der Trainings-Arena!
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(state.profile.bossTrophies ?? []).map((tr) => (
                  <div
                    key={tr.id}
                    className="flex items-center justify-between rounded-2xl border border-amber-500/25 bg-black/35 p-3.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      <div>
                        <div className="text-xs font-bold text-amber-100">{tr.title}</div>
                        <div className="text-[11px] text-slate-400">
                          {new Date(tr.earnedAt).toLocaleDateString('de-CH')}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-code text-sm font-black text-emerald-300">
                      {tr.score}/{tr.total}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
