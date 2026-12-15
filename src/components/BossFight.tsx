import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  MessageSquare,
  RotateCcw,
  Settings,
  ShieldAlert,
  Swords,
  Upload,
  XCircle,
} from 'lucide-react';
import { computeActiveRpgBonuses } from '../data/rpgSystem';
import {
  buildBossGeneratePrompt,
  launchWithPrompt,
  parseImportedBossQuestions,
  resolveGeminiChatUrl,
  resolveNotebookUrl,
} from '../services/geminiBridge';
import { useLearningStore } from '../store/useLearningStore';
import { BossQuestion } from '../types/learning';
import { soundFx } from '../utils/sounds';

interface BossFightProps {
  initialTopicId?: string;
  activeSubjectId?: string;
  onOpenSettings: () => void;
  onOpenTrophies?: () => void;
}

export const BossFight: React.FC<BossFightProps> = ({
  initialTopicId,
  activeSubjectId = 'ph-nms',
  onOpenSettings,
  onOpenTrophies,
}) => {
  const { state, allTopics, addCustomBossQuestions, recordBossVictory } = useLearningStore();
  const rpgBonuses = computeActiveRpgBonuses(state.profile);
  const [phase, setPhase] = useState<'lobby' | 'fighting' | 'debrief'>('lobby');
  const [modeLabel, setModeLabel] = useState('Modul-Endboss');
  const [fightSubjectId, setFightSubjectId] = useState<string>(activeSubjectId);
  const [selectedTopicId, setSelectedTopicId] = useState<string>(initialTopicId ?? 'all');
  const [questions, setQuestions] = useState<BossQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [combo, setCombo] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [jokersLeft, setJokersLeft] = useState(0);
  const [comboShieldsLeft, setComboShieldsLeft] = useState(0);
  const [eliminatedByQ, setEliminatedByQ] = useState<Record<number, number[]>>({});
  const [showImportBox, setShowImportBox] = useState(false);
  const [bossJsonInput, setBossJsonInput] = useState('');
  const [bossImportError, setBossImportError] = useState<string | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<'notebook' | 'chat' | null>(null);

  const activeSubjectName =
    activeSubjectId === 'ph-nms'
      ? 'Deutsch · Linguistik'
      : (state.profile.customSubjects ?? []).find((s) => s.id === activeSubjectId)?.name ??
        'Aktives Fach';

  const customPool = state.profile.customBossQuestions ?? [];
  const subjectTopics = allTopics.filter((t) => t.subjectId === activeSubjectId);
  const defaultAreaTopicId = subjectTopics[0]?.id ?? allTopics[0]?.id ?? 'ling-01';
  const effectiveAreaTopicId = selectedTopicId === 'all' ? defaultAreaTopicId : selectedTopicId;
  const areaPool = [
    ...customPool.filter((q) => q.topicId === effectiveAreaTopicId),
    ...(allTopics.find((t) => t.id === effectiveAreaTopicId)?.bossQuestions ?? []),
  ];
  const areaQuestionCount = Math.min(5, areaPool.length);

  const subjectTopicIds = new Set(subjectTopics.map((t) => t.id));
  const subjectPool = [
    ...customPool.filter((q) => subjectTopicIds.has(q.topicId)),
    ...subjectTopics.flatMap((t) => t.bossQuestions),
  ];
  const effectiveSubjectPool =
    subjectPool.length > 0
      ? subjectPool
      : [...customPool, ...allTopics.flatMap((t) => t.bossQuestions)];
  const subjectQuestionCount = Math.min(10, effectiveSubjectPool.length);

  useEffect(() => {
    if (phase !== 'fighting') return;
    if (secondsLeft <= 0) {
      finishFight();
      return;
    }
    const timer = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, secondsLeft]);

  const startLocalFight = (scope: string) => {
    const customPool = state.profile.customBossQuestions ?? [];
    const subjectTopicIds = new Set(
      allTopics.filter((t) => t.subjectId === activeSubjectId).map((t) => t.id)
    );
    const subjectPool = [
      ...customPool.filter((q) => subjectTopicIds.has(q.topicId)),
      ...allTopics.filter((t) => t.subjectId === activeSubjectId).flatMap((t) => t.bossQuestions),
    ];
    const pool =
      scope === 'all'
        ? subjectPool.length > 0
          ? subjectPool
          : [...customPool, ...allTopics.flatMap((t) => t.bossQuestions)]
        : [
            ...customPool.filter((q) => q.topicId === scope),
            ...(allTopics.find((t) => t.id === scope)?.bossQuestions ?? []),
          ];

    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, scope === 'all' ? 10 : 5);
    if (shuffled.length === 0) {
      setShowImportBox(true);
      setBossImportError(
        `Für "${activeSubjectName}" hat es noch keine Testfragen. Erstelle dir oben mit 1 Klick Testfragen im Gemini Notebook / Chat!`
      );
      return;
    }

    const topicName =
      scope === 'all'
        ? `Fach-Endboss: ${activeSubjectName}`
        : `Gebiets-Boss: ${allTopics.find((t) => t.id === scope)?.title ?? ''}`;

    const resolvedSubj =
      scope === 'all'
        ? activeSubjectId
        : allTopics.find((t) => t.id === scope)?.subjectId ?? activeSubjectId;

    setModeLabel(topicName);
    setFightSubjectId(resolvedSubj);
    setQuestions(shuffled);
    setQIdx(0);
    setAnswers({});
    setCombo(0);
    setEliminatedByQ({});
    setJokersLeft(rpgBonuses.bossFiftyFiftyCharges);
    setComboShieldsLeft(rpgBonuses.bossComboShield);
    setSecondsLeft((scope === 'all' ? 300 : 120) + rpgBonuses.bossExtraSeconds);
    setPhase('fighting');
  };

  const handleLaunchBossPrompt = (target: 'notebook' | 'chat') => {
    const subjectTopics = allTopics.filter((t) => t.subjectId === activeSubjectId);
    const targetTopics =
      selectedTopicId === 'all'
        ? (subjectTopics.length > 0 ? subjectTopics : allTopics).slice(0, 6)
        : allTopics.filter((t) => t.id === selectedTopicId);
    const prompt = buildBossGeneratePrompt(state, targetTopics, 8);
    const subjectId = targetTopics[0]?.subjectId ?? activeSubjectId;
    const url =
      target === 'notebook'
        ? resolveNotebookUrl(state.profile.geminiLinks, subjectId)
        : resolveGeminiChatUrl(state.profile.geminiLinks);
    void launchWithPrompt(prompt, url);
    setCopiedTarget(target);
    setShowImportBox(true);
    window.setTimeout(() => setCopiedTarget((prev) => (prev === target ? null : prev)), 2200);
  };

  const handleImportAndStartBoss = () => {
    setBossImportError(null);
    const imported = parseImportedBossQuestions(bossJsonInput, allTopics);
    if (imported.length === 0) {
      setBossImportError(
        'Konnte keine gültigen Multiple-Choice-Fragen erkennen. Füge einfach das JSON-Array aus Gemini / Notebook ein.'
      );
      return;
    }
    addCustomBossQuestions(imported);
    const resolvedSubj =
      allTopics.find((t) => t.id === imported[0]?.topicId)?.subjectId ?? activeSubjectId;
    setModeLabel(`Gemini Boss-Test: ${activeSubjectName}`);
    setFightSubjectId(resolvedSubj);
    setQuestions(imported);
    setQIdx(0);
    setAnswers({});
    setCombo(0);
    setEliminatedByQ({});
    setJokersLeft(rpgBonuses.bossFiftyFiftyCharges);
    setComboShieldsLeft(rpgBonuses.bossComboShield);
    setSecondsLeft(Math.max(90, imported.length * 30) + rpgBonuses.bossExtraSeconds);
    setBossJsonInput('');
    setShowImportBox(false);
    setPhase('fighting');
  };

  const handleUseFiftyFifty = () => {
    if (jokersLeft <= 0 || answers[qIdx] !== undefined || eliminatedByQ[qIdx]) return;
    const q = questions[qIdx];
    if (!q || q.options.length < 3) return;
    const wrongIndices = q.options
      .map((_, i) => i)
      .filter((i) => i !== q.correctIndex)
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(2, q.options.length - 2));
    setEliminatedByQ((prev) => ({ ...prev, [qIdx]: wrongIndices }));
    setJokersLeft((j) => Math.max(0, j - 1));
  };

  const finishFight = (finalAnswers?: Record<number, number>) => {
    const usedAnswers = finalAnswers ?? answers;
    const score = questions.reduce(
      (acc, q, idx) => (usedAnswers[idx] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const topicIds = Array.from(new Set(questions.map((q) => q.topicId)));
    recordBossVictory(modeLabel, score, questions.length, topicIds, fightSubjectId);
    setPhase('debrief');
  };

  const handleSelectOption = (optIdx: number) => {
    if (answers[qIdx] !== undefined) return;
    const nextAnswers = { ...answers, [qIdx]: optIdx };
    setAnswers(nextAnswers);

    const isCorrect = optIdx === questions[qIdx].correctIndex;
    if (isCorrect) {
      setCombo((c) => c + 1);
      soundFx.playCorrect(state.profile.soundEnabled);
    } else if (comboShieldsLeft > 0 && combo > 0) {
      setComboShieldsLeft((s) => Math.max(0, s - 1));
      soundFx.playClick(state.profile.soundEnabled);
    } else {
      setCombo(0);
      soundFx.playWrong(state.profile.soundEnabled);
    }

    setTimeout(() => {
      if (qIdx + 1 < questions.length) {
        setQIdx((i) => i + 1);
      } else {
        finishFight(nextAnswers);
      }
    }, 650);
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  if (phase === 'lobby') {
    return (
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <div className="rounded-2xl border border-rose-500/35 bg-gradient-to-br from-[#231222] via-[#14192d] to-[#0d1321] p-6 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
            <Swords className="h-4 w-4" />
            <span>Zeitdruck-Prüfungssimulator</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Boss-Fight Arena
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">
            Trainiere unter echtem Prüfungs-Countdown! Schnelle Treffer bauen Combos auf,
            schlagen dem Boss HP ab und sichern dir Trophäen sowie Spaced-Repetition-Fortschritt.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-700 bg-slate-900/80 p-4">
              <div className="text-xs font-bold uppercase text-amber-300">1. Gebiets-Boss</div>
              <p className="mt-1 text-xs text-slate-400">
                {areaQuestionCount > 0 ? (
                  <>
                    {areaQuestionCount} knackige {areaQuestionCount === 1 ? 'Frage' : 'Fragen'} (2:00 Min.
                    {rpgBonuses.bossExtraSeconds > 0 ? ` + ${rpgBonuses.bossExtraSeconds}s Bonus` : ''}) zu einem
                    gezielten Thema
                    {areaPool.length > areaQuestionCount ? ` (${areaPool.length} im Pool)` : ''}.
                  </>
                ) : (
                  'Noch keine Fragen für dieses Thema im Pool — importiere rechts Testfragen aus Gemini.'
                )}
              </p>
              <select
                value={selectedTopicId}
                onChange={(e) => setSelectedTopicId(e.target.value)}
                className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white"
              >
                <option value="all">Gemischtes Thema wählen...</option>
                {allTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    Thema {t.number}: {t.title}
                  </option>
                ))}
              </select>
              <button
                onClick={() => startLocalFight(effectiveAreaTopicId)}
                className="mt-3 w-full rounded-xl bg-amber-400 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
              >
                Gebiets-Boss starten
              </button>
            </div>

            <div className="rounded-2xl border border-rose-500/40 bg-rose-950/25 p-4">
              <div className="text-xs font-bold uppercase text-rose-300">2. Fach-Endboss</div>
              <p className="mt-1 text-xs text-slate-300">
                {subjectQuestionCount > 0 ? (
                  <>
                    {subjectQuestionCount} gemischte {subjectQuestionCount === 1 ? 'Frage' : 'Fragen'} (5:00 Min.
                    {rpgBonuses.bossExtraSeconds > 0 ? ` + ${rpgBonuses.bossExtraSeconds}s Bonus` : ''}) für{' '}
                    <strong className="text-white">{activeSubjectName}</strong>
                    {effectiveSubjectPool.length > subjectQuestionCount
                      ? ` (${effectiveSubjectPool.length} im Pool)`
                      : ''}
                    !
                  </>
                ) : (
                  <>
                    Noch keine Fragen für <strong className="text-white">{activeSubjectName}</strong> im Pool.
                  </>
                )}
              </p>
              <div className="mt-8" />
              <button
                onClick={() => startLocalFight('all')}
                className="mt-3 w-full rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-950/50 hover:brightness-110"
              >
                Fach-Endboss herausfordern!
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-sky-500/35 bg-sky-950/20 p-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold uppercase text-sky-300">
                    3. Test aus Gemini Notebook / Chat
                  </div>
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    title="Gemini-Links anpassen"
                    className="text-slate-400 hover:text-amber-300"
                  >
                    <Settings className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Lass dir im Gemini Notebook direkt aus deinen PH-PDFs einen Test erstellen und starte ihn hier mit Countdown!
                  {(state.profile.customBossQuestions?.length ?? 0) > 0 && (
                    <span className="mt-1 block font-semibold text-emerald-300">
                      {state.profile.customBossQuestions.length} importierte Fragen bereits im Pool.
                    </span>
                  )}
                </p>
              </div>

              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  onClick={() => handleLaunchBossPrompt('notebook')}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-400 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300"
                >
                  {copiedTarget === 'notebook' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <BookOpen className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {copiedTarget === 'notebook'
                      ? 'Prompt kopiert!'
                      : 'Test-Prompt kopieren & Notebook öffnen'}
                  </span>
                  <ExternalLink className="h-3 w-3" />
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleLaunchBossPrompt('chat')}
                    className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    {copiedTarget === 'chat' ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <MessageSquare className="h-3 w-3" />
                    )}
                    <span>{copiedTarget === 'chat' ? 'Kopiert!' : 'Gemini Chat'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowImportBox((v) => !v)}
                    className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/15 py-2 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25"
                  >
                    <Upload className="h-3 w-3" />
                    <span>JSON importieren</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {showImportBox && (
            <div className="mt-4 space-y-2.5 rounded-2xl border border-sky-400/40 bg-slate-950/75 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sky-200">
                  Testfragen-JSON aus Gemini / Notebook einfügen
                </span>
                <button
                  type="button"
                  onClick={() => setShowImportBox(false)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Schliessen
                </button>
              </div>
              <textarea
                value={bossJsonInput}
                onChange={(e) => setBossJsonInput(e.target.value)}
                rows={4}
                placeholder='Füge hier das JSON-Array aus Gemini / Notebook ein...'
                className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 font-mono-code text-xs text-white placeholder:text-slate-500"
              />
              {bossImportError && <div className="text-xs text-rose-300">{bossImportError}</div>}
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!bossJsonInput.trim()}
                  onClick={handleImportAndStartBoss}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-45"
                >
                  <Swords className="h-3.5 w-3.5" />
                  <span>Importieren & Boss-Fight starten</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Recent Boss History & Trophies */}
        {(state.profile.bossHistory?.length ?? 0) > 0 && (
          <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-5">
            <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-rose-100">
              <Swords className="h-5 w-5 text-rose-400" />
              <span>Letzte Bosskampf-Resultate (fliesst in Prüfungsreife ein)</span>
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(state.profile.bossHistory ?? []).slice(0, 6).map((run) => (
                <div
                  key={run.id}
                  className={`flex items-center justify-between rounded-xl border p-3 ${
                    run.passed
                      ? 'border-emerald-500/30 bg-emerald-950/15'
                      : 'border-rose-500/35 bg-rose-950/15'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-white">{run.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {new Date(run.timestamp).toLocaleDateString('de-CH')} ·{' '}
                      {run.passed ? 'Bestanden' : 'Unter 60%'}
                    </div>
                  </div>
                  <span
                    className={`font-mono-code text-sm font-bold ${
                      run.passed ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {run.score}/{run.total}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Trophies */}
        {state.profile.bossTrophies.length > 0 && (
          <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-amber-100">
                <Award className="h-5 w-5 text-amber-400" />
                <span>Errungene Boss-Trophäen</span>
              </h2>
              {onOpenTrophies && (
                <button
                  type="button"
                  onClick={onOpenTrophies}
                  className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-extrabold text-amber-200 transition hover:bg-amber-500/25"
                >
                  Trophäenhalle & Bestiarium öffnen →
                </button>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {state.profile.bossTrophies.map((tr) => (
                <div
                  key={tr.id}
                  className="flex items-center justify-between rounded-xl border border-amber-500/25 bg-slate-900/70 p-3"
                >
                  <div>
                    <div className="text-xs font-bold text-amber-200">{tr.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {new Date(tr.earnedAt).toLocaleDateString('de-CH')}
                    </div>
                  </div>
                  <span className="font-mono-code text-sm font-bold text-emerald-300">
                    {tr.score}/{tr.total}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (phase === 'fighting') {
    const q = questions[qIdx];
    const correctSoFar = questions.reduce(
      (acc, item, idx) => (answers[idx] === item.correctIndex ? acc + 1 : acc),
      0
    );
    const bossHpPct = Math.max(0, Math.round(((questions.length - correctSoFar) / questions.length) * 100));

    return (
      <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
        {/* Boss HUD */}
        <div className="rounded-2xl border border-rose-500/40 bg-[#171226] p-4 shadow-xl">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-rose-300">
                <ShieldAlert className="h-4 w-4" />
                <span>{modeLabel}</span>
              </div>
              <div className="mt-1 text-xs text-slate-300">
                Frage {qIdx + 1} von {questions.length}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {jokersLeft > 0 && !eliminatedByQ[qIdx] && answers[qIdx] === undefined && (
                <button
                  type="button"
                  onClick={handleUseFiftyFifty}
                  className="rounded-xl border border-purple-400/50 bg-purple-500/20 px-3 py-1.5 text-xs font-bold text-purple-200 hover:bg-purple-500/30"
                >
                  50/50 Joker ({jokersLeft}×)
                </button>
              )}
              {combo > 1 && (
                <span className="flex items-center gap-1 rounded-full bg-orange-500/20 px-2.5 py-1 font-mono-code text-xs font-bold text-orange-300">
                  <Flame className="h-3.5 w-3.5" />
                  {combo}x Combo
                </span>
              )}
              <div
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono-code text-sm font-bold ${
                  secondsLeft <= 20
                    ? 'border-rose-400 bg-rose-500/25 text-rose-200 animate-pulse'
                    : 'border-slate-700 bg-slate-900 text-amber-200'
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>{formatTime(secondsLeft)}</span>
              </div>
            </div>
          </div>

          <div className="mt-3">
            <div className="mb-1 flex justify-between text-[11px] text-slate-400">
              <span>Boss HP</span>
              <span className="font-mono-code">{bossHpPct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-300"
                style={{ width: `${bossHpPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Question Card */}
        <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-6 shadow-xl">
          <h2 className="text-lg font-bold leading-snug text-white sm:text-xl">{q.prompt}</h2>
          <div className="mt-5 space-y-2.5">
            {q.options.map((opt, idx) => {
              const isEliminated = (eliminatedByQ[qIdx] ?? []).includes(idx);
              const picked = answers[qIdx];
              const isSelected = picked === idx;
              const isRight = q.correctIndex === idx;
              let btnClass =
                'border-slate-700 bg-slate-900/70 text-slate-200 hover:border-amber-400/60 hover:bg-slate-800';
              if (isEliminated) {
                btnClass = 'border-slate-800/50 bg-slate-950/40 text-slate-600 line-through opacity-40';
              } else if (picked !== undefined) {
                if (isRight) btnClass = 'border-emerald-400 bg-emerald-500/20 text-emerald-100';
                else if (isSelected) btnClass = 'border-rose-400 bg-rose-500/20 text-rose-100';
                else btnClass = 'border-slate-800 bg-slate-900/40 text-slate-500';
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelectOption(idx)}
                  disabled={picked !== undefined || isEliminated}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm font-medium transition ${btnClass}`}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 font-mono-code text-xs font-bold text-amber-300">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Debrief
  const totalScore = questions.reduce(
    (acc, q, idx) => (answers[idx] === q.correctIndex ? acc + 1 : acc),
    0
  );
  const passed = totalScore / Math.max(1, questions.length) >= 0.6;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <div
        className={`rounded-2xl border p-6 text-center shadow-xl ${
          passed
            ? 'border-emerald-400/50 bg-gradient-to-b from-emerald-950/50 to-[#111829]'
            : 'border-orange-400/50 bg-gradient-to-b from-orange-950/40 to-[#111829]'
        }`}
      >
        <Award
          className={`mx-auto h-12 w-12 ${passed ? 'text-amber-300' : 'text-orange-300'}`}
        />
        <h2 className="mt-2 font-display text-2xl font-bold text-white">
          {passed ? 'Boss besiegt!' : 'Knapp daneben — gute Übung!'}
        </h2>
        <p className="mt-1 font-mono-code text-lg font-bold text-emerald-300">
          {totalScore} / {questions.length} richtig
        </p>
        <button
          onClick={() => setPhase('lobby')}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Neuer Boss-Fight</span>
        </button>
      </div>

      <div className="space-y-3">
        {questions.map((q, idx) => {
          const ok = answers[idx] === q.correctIndex;
          return (
            <div
              key={q.id}
              className={`rounded-2xl border p-4 ${
                ok ? 'border-emerald-500/30 bg-[#111c26]' : 'border-rose-500/35 bg-[#1d1421]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {ok ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                )}
                <div>
                  <div className="text-sm font-bold text-white">{q.prompt}</div>
                  <div className="mt-1 text-xs text-emerald-300">
                    Richtig: {q.options[q.correctIndex]}
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{q.explanation}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
