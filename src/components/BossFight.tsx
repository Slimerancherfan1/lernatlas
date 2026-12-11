import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  XCircle,
} from 'lucide-react';
import { useLearningStore } from '../store/useLearningStore';
import { BossQuestion } from '../types/learning';
import { generateBossQuestions } from '../services/geminiService';
import { soundFx } from '../utils/sounds';

interface BossFightProps {
  initialTopicId?: string;
  onOpenSettings: () => void;
}

export const BossFight: React.FC<BossFightProps> = ({ initialTopicId, onOpenSettings }) => {
  const { state, allTopics, recordBossVictory } = useLearningStore();
  const [phase, setPhase] = useState<'lobby' | 'fighting' | 'debrief'>('lobby');
  const [modeLabel, setModeLabel] = useState('Modul-Endboss');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(initialTopicId ?? 'all');
  const [questions, setQuestions] = useState<BossQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [combo, setCombo] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [loadingAi, setLoadingAi] = useState(false);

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
    const pool =
      scope === 'all'
        ? allTopics.flatMap((t) => t.bossQuestions)
        : allTopics.find((t) => t.id === scope)?.bossQuestions ?? [];

    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, scope === 'all' ? 10 : 5);
    if (shuffled.length === 0) return;

    const topicName =
      scope === 'all'
        ? 'Modul-Endboss: Grundlagen Linguistik'
        : `Gebiets-Boss: ${allTopics.find((t) => t.id === scope)?.title ?? ''}`;

    setModeLabel(topicName);
    setQuestions(shuffled);
    setQIdx(0);
    setAnswers({});
    setCombo(0);
    setSecondsLeft(scope === 'all' ? 300 : 120);
    setPhase('fighting');
  };

  const startAiFight = async () => {
    if (!state.profile.apiKey) {
      onOpenSettings();
      return;
    }
    setLoadingAi(true);
    try {
      const targetTopics =
        selectedTopicId === 'all'
          ? allTopics.slice(0, 5)
          : allTopics.filter((t) => t.id === selectedTopicId);
      const qs = await generateBossQuestions(state.profile.apiKey, targetTopics, 5);
      setModeLabel('KI-Boss-Prüfung (Gemini 4 Hydrogen)');
      setQuestions(qs);
      setQIdx(0);
      setAnswers({});
      setCombo(0);
      setSecondsLeft(150);
      setPhase('fighting');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Fehler beim Starten des KI-Boss-Fights');
    } finally {
      setLoadingAi(false);
    }
  };

  const finishFight = (finalAnswers?: Record<number, number>) => {
    const usedAnswers = finalAnswers ?? answers;
    const score = questions.reduce(
      (acc, q, idx) => (usedAnswers[idx] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const topicIds = Array.from(new Set(questions.map((q) => q.topicId)));
    recordBossVictory(modeLabel, score, questions.length, topicIds);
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
                5 knackige Fragen (2:00 Min.) zu einem gezielten Thema.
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
                onClick={() => startLocalFight(selectedTopicId === 'all' ? 'ling-01' : selectedTopicId)}
                className="mt-3 w-full rounded-xl bg-amber-400 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
              >
                Gebiets-Boss starten
              </button>
            </div>

            <div className="rounded-2xl border border-rose-500/40 bg-rose-950/25 p-4">
              <div className="text-xs font-bold uppercase text-rose-300">2. Modul-Endboss</div>
              <p className="mt-1 text-xs text-slate-300">
                10 gemischte Fragen (5:00 Min.) quer durch alle 11 Linguistik-Themen!
              </p>
              <div className="mt-8" />
              <button
                onClick={() => startLocalFight('all')}
                className="mt-3 w-full rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-950/50 hover:brightness-110"
              >
                Modul-Endboss herausfordern!
              </button>
            </div>

            <div className="rounded-2xl border border-sky-500/35 bg-sky-950/20 p-4">
              <div className="text-xs font-bold uppercase text-sky-300">3. Gemini-Prüfung</div>
              <p className="mt-1 text-xs text-slate-300">
                Lass Gemini 4 Hydrogen brandneue Zeitdruck-Fragen zu deinen Themen generieren.
              </p>
              <div className="mt-8" />
              <button
                onClick={startAiFight}
                disabled={loadingAi}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-400 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-300 disabled:opacity-50"
              >
                {loadingAi ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>{state.profile.apiKey ? 'KI-Boss generieren' : 'API-Key einrichten'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Trophies */}
        {state.profile.bossTrophies.length > 0 && (
          <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-5">
            <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-amber-100">
              <Award className="h-5 w-5 text-amber-400" />
              <span>Errungene Boss-Trophäen</span>
            </h2>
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
              const picked = answers[qIdx];
              const isSelected = picked === idx;
              const isRight = q.correctIndex === idx;
              let btnClass =
                'border-slate-700 bg-slate-900/70 text-slate-200 hover:border-amber-400/60 hover:bg-slate-800';
              if (picked !== undefined) {
                if (isRight) btnClass = 'border-emerald-400 bg-emerald-500/20 text-emerald-100';
                else if (isSelected) btnClass = 'border-rose-400 bg-rose-500/20 text-rose-100';
                else btnClass = 'border-slate-800 bg-slate-900/40 text-slate-500';
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelectOption(idx)}
                  disabled={picked !== undefined}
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
