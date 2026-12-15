import React, { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  Eye,
  Headphones,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useLearningStore } from '../store/useLearningStore';
import { BiblePracticeStage } from '../types/learning';
import { isEditableEventTarget } from '../utils/keyboard';
import {
  formatIntervalDays,
  formatRelativeDue,
  getBibleStageReward,
  previewNextVerseIntervalDays,
} from '../utils/spacedRepetition';

interface PrimitivesForgeProps {
  initialVerseId?: string;
  onOpenVoiceBible: () => void;
}

type StageMode = BiblePracticeStage;

function toInitials(text: string): string {
  return text
    .split(/(\s+)/)
    .map((token) => {
      if (/^\s+$/.test(token)) return token;
      const m = token.match(/^([^\wäöüÄÖÜß]*)([\wäöüÄÖÜß])([\wäöüÄÖÜß]*)([^\wäöüÄÖÜß]*)$/);
      if (!m) return token;
      const [, pre, first, rest, post] = m;
      return `${pre}${first}${'_'.repeat(Math.min(4, rest.length))}${post}`;
    })
    .join('');
}

function maskWords(text: string, ratio: number): string {
  const words = text.split(/\s+/);
  return words
    .map((w, idx) => {
      // Deterministic pattern so the user can study without jitter
      const hide = ((idx * 7 + 3) % 10) < Math.round(ratio * 10);
      if (!hide || w.length <= 2) return w;
      const punct = w.match(/[.,;!?]+$/)?.[0] ?? '';
      return `_____${punct}`;
    })
    .join(' ');
}

export const PrimitivesForge: React.FC<PrimitivesForgeProps> = ({
  initialVerseId,
  onOpenVoiceBible,
}) => {
  const { state, reviewBibleVerse, addBibleVerse, deleteBibleVerse } = useLearningStore();
  const [selectedId, setSelectedId] = useState(initialVerseId || state.bibleVerses[0]?.id || '');

  useEffect(() => {
    if (initialVerseId) {
      setSelectedId(initialVerseId);
      setShowSolution(false);
    }
  }, [initialVerseId]);
  const [stage, setStage] = useState<StageMode>('chunks');
  const [clozeRatio, setClozeRatio] = useState<0.3 | 0.6 | 0.9>(0.3);
  const [recallInput, setRecallInput] = useState('');
  const [showSolution, setShowSolution] = useState(false);

  // Add verse form
  const [showAdd, setShowAdd] = useState(false);
  const [newRef, setNewRef] = useState('');
  const [newTheme, setNewTheme] = useState('');
  const [newText, setNewText] = useState('');

  const activeVerse = useMemo(
    () => state.bibleVerses.find((v) => v.id === selectedId) ?? state.bibleVerses[0],
    [state.bibleVerses, selectedId]
  );

  useEffect(() => {
    if (!activeVerse || showAdd) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isEditableEventTarget(e.target)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setShowSolution((s) => !s);
      } else if (e.key === '1') {
        e.preventDefault();
        reviewBibleVerse(activeVerse.id, 2, stage);
      } else if (e.key === '2') {
        e.preventDefault();
        reviewBibleVerse(activeVerse.id, 4, stage);
      } else if (e.key === '3') {
        e.preventDefault();
        reviewBibleVerse(activeVerse.id, 5, stage);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeVerse, showAdd, stage, reviewBibleVerse]);

  const recallAccuracy = useMemo(() => {
    if (!activeVerse || !recallInput.trim()) return null;
    const norm = (s: string) =>
      s
        .toLowerCase()
        .replace(/[.,;!?„“"()–—-]/g, '')
        .split(/\s+/)
        .filter(Boolean);
    const targetWords = norm(activeVerse.text);
    const inputWords = norm(recallInput);
    let hits = 0;
    targetWords.forEach((tw, i) => {
      if (inputWords[i] === tw || inputWords.includes(tw)) hits += 1;
    });
    return Math.round((hits / Math.max(1, targetWords.length)) * 100);
  }, [activeVerse, recallInput]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRef.trim() || !newText.trim()) return;
    addBibleVerse(newRef, newText, newTheme);
    setNewRef('');
    setNewTheme('');
    setNewText('');
    setShowAdd(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-500/30 bg-gradient-to-r from-[#132038] to-[#0f172a] p-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
            <BookMarked className="h-4 w-4" />
            <span>Primitives-Forge</span>
          </div>
          <h1 className="mt-0.5 font-display text-2xl font-bold text-white">
            Heiligtum der Bibelverse
          </h1>
          <p className="text-xs text-slate-400">
            Wortwörtliches Auswendiglernen in 4 Stufen: Sinnabschnitte → Lücken → Anfangsbuchstaben → Freier Abruf.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={onOpenVoiceBible}
            className="flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
          >
            <Headphones className="h-4 w-4" />
            <span>Unterwegs abfragen</span>
          </button>
          <button
            onClick={() => setShowAdd((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
          >
            <Plus className="h-4 w-4" />
            <span>Bibelvers hinzufügen</span>
          </button>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAddSubmit}
          className="space-y-3 rounded-2xl border border-amber-400/40 bg-[#152036] p-5"
        >
          <div className="text-sm font-bold text-amber-200">Neuen Bibelvers erfassen</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={newRef}
              onChange={(e) => setNewRef(e.target.value)}
              placeholder="Bibelstelle (z.B. Johannes 3,16)"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
            <input
              value={newTheme}
              onChange={(e) => setNewTheme(e.target.value)}
              placeholder="Thema (z.B. Liebe, Trost, Führung)"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
          </div>
          <textarea
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            rows={3}
            placeholder="Vollständiger Vers-Text..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3 py-1.5 text-xs text-slate-400"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950"
            >
              Vers speichern
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Verse List */}
        <div className="space-y-2.5">
          {state.bibleVerses.map((v) => {
            const active = activeVerse?.id === v.id;
            return (
              <div
                key={v.id}
                className={`group flex items-center justify-between rounded-xl border p-3.5 transition ${
                  active
                    ? 'border-amber-400/60 bg-[#18243c]'
                    : 'border-slate-800 bg-[#111829] hover:border-slate-700'
                }`}
              >
                <button
                  onClick={() => {
                    setSelectedId(v.id);
                    setRecallInput('');
                    setShowSolution(false);
                  }}
                  className="flex-1 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{v.reference}</span>
                    <span className="font-mono-code text-xs font-bold text-emerald-300">
                      {v.mastery}%
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-amber-300/80">{v.theme}</div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    {formatRelativeDue(v.nextReviewAt)} · Streak: {v.streak}
                  </div>
                </button>
                <button
                  onClick={() => deleteBibleVerse(v.id)}
                  title="Vers löschen"
                  className="ml-2 rounded p-1 text-slate-600 opacity-0 transition hover:text-rose-400 group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* 4-Stage Trainer */}
        {activeVerse && (
          <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#121a2d] p-6 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                  {activeVerse.theme} · {activeVerse.translation}
                </div>
                <h2 className="font-display text-2xl font-bold text-amber-100">
                  {activeVerse.reference}
                </h2>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'chunks', label: '1. Sinnabschnitte' },
                    { id: 'cloze', label: '2. Lückentext' },
                    { id: 'initials', label: '3. Anfangsbuchstaben' },
                    { id: 'recall', label: '4. Freier Abruf' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setStage(tab.id);
                      setShowSolution(false);
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      stage === tab.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {stage === 'chunks' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-400">
                  Lies den Vers laut in seinen natürlichen Sinnabschnitten:
                </p>
                {activeVerse.chunks.map((chunk, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 text-base leading-relaxed text-slate-900 dark:text-amber-50"
                  >
                    <span className="mr-2 font-mono-code text-xs font-bold text-amber-700 dark:text-amber-400">
                      [{i + 1}]
                    </span>
                    {chunk}
                  </div>
                ))}
              </div>
            )}

            {stage === 'cloze' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Schwierigkeit (ausgeblendet):</span>
                  {([0.3, 0.6, 0.9] as const).map((r) => (
                    <button
                      key={r}
                      onClick={() => setClozeRatio(r)}
                      className={`rounded-lg px-2.5 py-1 font-mono-code text-xs font-bold ${
                        clozeRatio === r
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {Math.round(r * 100)}%
                    </button>
                  ))}
                </div>
                <div className="rounded-xl border border-slate-700 bg-slate-900/80 p-5 text-lg leading-loose text-slate-100">
                  {maskWords(activeVerse.text, clozeRatio)}
                </div>
              </div>
            )}

            {stage === 'initials' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-400">
                  Sprich den Vers laut anhand der Anfangsbuchstaben jedes Wortes:
                </p>
                <div className="rounded-xl border border-amber-500/30 bg-slate-900/90 p-5 font-mono-code text-base leading-loose text-amber-200">
                  {toInitials(activeVerse.text)}
                </div>
              </div>
            )}

            {stage === 'recall' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-400">
                  Tippe den Vers aus dem Gedächtnis ein oder prüfe dich selbst:
                </p>
                <textarea
                  value={recallInput}
                  onChange={(e) => setRecallInput(e.target.value)}
                  rows={4}
                  placeholder="Schreibe hier den Bibelvers aus dem Kopf..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
                {recallAccuracy !== null && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                    <Sparkles className="h-4 w-4" />
                    <span>Wort-Übereinstimmung: {recallAccuracy}%</span>
                  </div>
                )}
              </div>
            )}

            {/* Toggle Full Text + Spaced Repetition Rating */}
            {(() => {
              const r2 = getBibleStageReward(stage, 2);
              const r4 = getBibleStageReward(stage, 4);
              const r5 = getBibleStageReward(stage, 5);
              const iv2 = formatIntervalDays(previewNextVerseIntervalDays(activeVerse, 2));
              const iv4 = formatIntervalDays(previewNextVerseIntervalDays(activeVerse, 4));
              const iv5 = formatIntervalDays(previewNextVerseIntervalDays(activeVerse, 5));
              return (
                <div className="space-y-2 border-t border-slate-800 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      onClick={() => setShowSolution((s) => !s)}
                      className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>{showSolution ? 'Originaltext ausblenden' : 'Originaltext prüfen'}</span>
                      <kbd className="ml-1 hidden rounded border border-slate-600 bg-slate-900/70 px-1.5 py-0.5 font-mono-code text-[10px] opacity-80 sm:inline">
                        Space
                      </kbd>
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => reviewBibleVerse(activeVerse.id, 2, stage)}
                        className="flex items-center gap-1.5 rounded-xl border border-orange-400/40 bg-orange-500/15 px-3 py-2 text-xs font-semibold text-orange-200 hover:bg-orange-500/25"
                      >
                        <span>Noch holprig (+{r2.baseXp} XP · {iv2})</span>
                        <kbd className="hidden rounded border border-orange-400/40 px-1 font-mono-code text-[10px] opacity-80 sm:inline">
                          1
                        </kbd>
                      </button>
                      <button
                        onClick={() => reviewBibleVerse(activeVerse.id, 4, stage)}
                        className="flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                      >
                        <span>Gut (+{r4.baseXp} XP · {iv4})</span>
                        <kbd className="hidden rounded border border-sky-400/40 px-1 font-mono-code text-[10px] opacity-80 sm:inline">
                          2
                        </kbd>
                      </button>
                      <button
                        onClick={() => reviewBibleVerse(activeVerse.id, 5, stage)}
                        className="flex items-center gap-1.5 rounded-xl bg-emerald-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-300"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Sitzt perfekt! (+{r5.baseXp} XP · {iv5})</span>
                        <kbd className="hidden rounded border border-emerald-950/30 bg-emerald-950/10 px-1 font-mono-code text-[10px] sm:inline">
                          3
                        </kbd>
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span>
                      Stufen-Belohnung ({r5.stageLabel}): höhere Stufen geben mehr XP &amp; Münzen.
                    </span>
                    <span className="hidden sm:inline">
                      Tastatur: Space = Originaltext · 1 / 2 / 3 = Bewerten
                    </span>
                  </div>
                </div>
              );
            })()}

            {showSolution && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/25 p-4 text-sm leading-relaxed text-emerald-100">
                <strong>{activeVerse.reference}:</strong> {activeVerse.text}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
