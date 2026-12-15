import React, { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  GraduationCap,
  HelpCircle,
  MessageSquare,
  Plus,
  Settings,
  Sparkles,
  Upload,
  Zap,
} from 'lucide-react';
import {
  buildCurveballEvaluatePrompt,
  buildCurveballGeneratePrompt,
  launchWithPrompt,
  parseImportedCurveballs,
  resolveGeminiChatUrl,
  resolveNotebookUrl,
} from '../services/geminiBridge';
import { useLearningStore } from '../store/useLearningStore';
import { CurveballQuestion, FocusRealm } from '../types/learning';
import { isEditableEventTarget } from '../utils/keyboard';
import {
  formatIntervalDays,
  previewNextTopicIntervalDays,
  previewNextVerseIntervalDays,
} from '../utils/spacedRepetition';

interface CurveballArenaProps {
  initialTopicId?: string;
  focusRealm?: FocusRealm;
  onOpenSettings: () => void;
}

interface EnrichedCurveball extends CurveballQuestion {
  sourceKind: 'study' | 'bible' | 'book';
  sourceBadge: string;
  targetItemId?: string;
}

export const CurveballArena: React.FC<CurveballArenaProps> = ({
  initialTopicId,
  focusRealm = 'both',
  onOpenSettings,
}) => {
  const {
    state,
    allTopics,
    addCustomCurveball,
    addCustomCurveballsBatch,
    recordTopicReview,
    recordTopicCurveballResult,
    reviewBibleVerse,
    awardXp,
  } = useLearningStore();

  const [arenaMode, setArenaMode] = useState<FocusRealm>(focusRealm);
  const [filterTopicId, setFilterTopicId] = useState<string>(initialTopicId ?? 'all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showIdeal, setShowIdeal] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showGeminiImport, setShowGeminiImport] = useState(false);
  const [geminiJsonInput, setGeminiJsonInput] = useState('');
  const [geminiImportError, setGeminiImportError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setArenaMode(focusRealm);
    setActiveIndex(0);
    if (focusRealm === 'personal') {
      setFilterTopicId('all');
    }
  }, [focusRealm]);

  // New custom curveball fields
  const [newTopicId, setNewTopicId] = useState(
    focusRealm === 'personal'
      ? 'personal-bible'
      : initialTopicId ?? allTopics[0]?.id ?? 'ling-01'
  );
  const [newQuestion, setNewQuestion] = useState('');
  const [newHint, setNewHint] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [newDiff, setNewDiff] = useState<'tricky' | 'fies' | 'boss'>('fies');

  const studyQuestions = useMemo<EnrichedCurveball[]>(() => {
    const builtIn = allTopics.flatMap((t) =>
      t.curveballs.map((q) => ({
        ...q,
        sourceKind: 'study' as const,
        sourceBadge: `Thema ${t.number}: ${t.title}`,
      }))
    );
    const customStudy = state.profile.customCurveballs
      .filter((q) => !q.topicId.startsWith('personal-'))
      .map((q) => {
        const t = allTopics.find((top) => top.id === q.topicId);
        return {
          ...q,
          sourceKind: 'study' as const,
          sourceBadge: t ? `Thema ${t.number}: ${t.title}` : 'Studium',
        };
      });
    return [...customStudy, ...builtIn];
  }, [allTopics, state.profile.customCurveballs]);

  const personalQuestions = useMemo<EnrichedCurveball[]>(() => {
    const customPersonal: EnrichedCurveball[] = state.profile.customCurveballs
      .filter((q) => q.topicId.startsWith('personal-'))
      .map((q) => ({
        ...q,
        sourceKind: q.topicId === 'personal-books' ? 'book' : 'bible',
        sourceBadge:
          q.topicId === 'personal-books' ? 'Buch (Eigen)' : 'Bibelvers (Eigen)',
      }));

    const bibleGenerated: EnrichedCurveball[] = (state.bibleVerses ?? []).flatMap((v) => {
      const firstChunk = v.chunks[0] ?? v.text.slice(0, 60);
      const lastChunk = v.chunks[v.chunks.length - 1] ?? v.text.slice(-50);
      return [
        {
          id: `cb-verse-transfer-${v.id}`,
          topicId: `verse-${v.id}`,
          question: `Alltags-Transfer zu ${v.reference} (${v.theme}): Was bedeutet dieser Vers konkret für eine schwierige Situation in deiner Woche — und wie lautet der Kernsatz wortwörtlich?`,
          trapHint: `Denke an das Thema „${v.theme}“ und starte mit: „${firstChunk.slice(0, 32)}...“`,
          idealAnswer: `${v.reference} (${v.translation}): „${v.text}“ — Konkreter Transfer: Sich bewusst auf ${v.theme} ausrichten statt aus eigener Hektik zu reagieren.`,
          difficulty: 'tricky' as const,
          sourceKind: 'bible' as const,
          sourceBadge: `Bibelvers · ${v.reference}`,
          targetItemId: v.id,
        },
        {
          id: `cb-verse-recall-${v.id}`,
          topicId: `verse-${v.id}`,
          question: `Lücken-Check ${v.reference}: Wie geht der Vers nach „${firstChunk}“ genau weiter bis zum Schluss?`,
          trapHint: `Achte auf den exakten Wortlaut am Ende: „...${lastChunk.slice(-28)}“`,
          idealAnswer: `Vollständiger Wortlaut: „${v.text}“`,
          difficulty: 'fies' as const,
          sourceKind: 'bible' as const,
          sourceBadge: `Bibelvers · ${v.reference}`,
          targetItemId: v.id,
        },
      ];
    });

    const bookGenerated: EnrichedCurveball[] = (state.books ?? []).flatMap((b) => {
      const explicit: EnrichedCurveball[] = (b.curveballs ?? []).map((cb) => ({
        ...cb,
        sourceKind: 'book' as const,
        sourceBadge: `Buch · ${b.title}`,
        targetItemId: b.id,
      }));
      const factTransfer: EnrichedCurveball[] = b.facts.slice(0, 2).map((f) => ({
        id: `cb-book-${b.id}-${f.id}`,
        topicId: `book-${b.id}`,
        question: `Buch-Transfer (${b.title}): Warum ist die Erkenntnis „${f.text}“ in der Praxis entscheidend — und welche Falle vermeidest du damit?`,
        trapHint: `Denke an den Kernnutzen aus „${b.title}“ (${b.author}): ${b.bigPicture.slice(0, 80)}...`,
        idealAnswer: `${f.text} — Warum das zählt: ${f.whyItMatters}`,
        difficulty: 'tricky' as const,
        sourceKind: 'book' as const,
        sourceBadge: `Buch · ${b.title}`,
        targetItemId: b.id,
      }));
      return [...explicit, ...factTransfer];
    });

    return [...customPersonal, ...bibleGenerated, ...bookGenerated];
  }, [state.profile.customCurveballs, state.bibleVerses, state.books]);

  const questions = useMemo(() => {
    let pool: EnrichedCurveball[] = [];
    if (arenaMode === 'study') pool = studyQuestions;
    else if (arenaMode === 'personal') pool = personalQuestions;
    else pool = [...studyQuestions, ...personalQuestions];

    if (filterTopicId === 'all') return pool;
    if (filterTopicId === 'only-bible') return pool.filter((q) => q.sourceKind === 'bible');
    if (filterTopicId === 'only-books') return pool.filter((q) => q.sourceKind === 'book');
    return pool.filter((q) => q.topicId === filterTopicId);
  }, [arenaMode, studyQuestions, personalQuestions, filterTopicId]);

  const currentQ = questions[activeIndex % Math.max(1, questions.length)];
  const currentTopic = allTopics.find((t) => t.id === currentQ?.topicId);

  const resetCardState = () => {
    setUserAnswer('');
    setShowHint(false);
    setShowIdeal(false);
  };

  const flashCopied = (id: string) => {
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
  };

  const handleLaunchGenerate = (target: 'notebook' | 'chat') => {
    const targetTopic =
      allTopics.find((t) => t.id === (filterTopicId === 'all' ? 'ling-08' : filterTopicId)) ??
      allTopics[0];
    if (!targetTopic) return;
    const prompt = buildCurveballGeneratePrompt(state, targetTopic, questions, 3);
    const url =
      target === 'notebook'
        ? resolveNotebookUrl(state.profile.geminiLinks, targetTopic.subjectId)
        : resolveGeminiChatUrl(state.profile.geminiLinks);
    void launchWithPrompt(prompt, url);
    flashCopied(`gen-${target}`);
  };

  const handleImportGeminiCurveballs = () => {
    setGeminiImportError(null);
    const fallbackTopicId =
      filterTopicId === 'all' || filterTopicId.startsWith('only-')
        ? allTopics[0]?.id ?? 'ling-01'
        : filterTopicId;
    const imported = parseImportedCurveballs(geminiJsonInput, fallbackTopicId);
    if (imported.length === 0) {
      setGeminiImportError(
        'Konnte keine Curveballs erkennen. Kopiere einfach das JSON-Array aus Gemini / Notebook hier hinein.'
      );
      return;
    }
    addCustomCurveballsBatch(imported);
    setGeminiJsonInput('');
    setShowGeminiImport(false);
    setFilterTopicId(imported[0].topicId);
    setActiveIndex(0);
    resetCardState();
  };

  const handleLaunchEvaluate = (target: 'chat' | 'notebook') => {
    if (!currentQ || !userAnswer.trim()) return;
    const prompt = buildCurveballEvaluatePrompt(currentTopic, currentQ, userAnswer);
    const url =
      target === 'notebook'
        ? resolveNotebookUrl(state.profile.geminiLinks, currentTopic?.subjectId)
        : resolveGeminiChatUrl(state.profile.geminiLinks);
    void launchWithPrompt(prompt, url);
    flashCopied(`eval-${target}`);
    setShowIdeal(true);
  };

  const handleSelfRate = (quality: 1 | 2 | 3 | 4 | 5) => {
    if (!currentQ) return;
    if (currentQ.sourceKind === 'bible' && currentQ.targetItemId) {
      reviewBibleVerse(currentQ.targetItemId, quality);
    } else if (currentQ.sourceKind === 'study' && currentTopic) {
      recordTopicCurveballResult(currentQ.topicId, quality >= 3);
      recordTopicReview(
        currentQ.topicId,
        quality,
        `Curveball gelöst (${currentTopic.title})`,
        'curveball'
      );
    } else {
      awardXp(
        quality >= 3 ? 16 : 7,
        `Curveball gemeistert (${currentQ.sourceBadge})`,
        currentQ.sourceKind === 'bible' ? 'bible' : 'book'
      );
    }
    setActiveIndex((i) => (i + 1) % Math.max(1, questions.length));
    resetCardState();
  };

  const getIntervalLabel = (quality: 1 | 2 | 3 | 4 | 5): string | null => {
    if (!currentQ) return null;
    if (currentQ.sourceKind === 'bible' && currentQ.targetItemId) {
      const verse = state.bibleVerses.find((v) => v.id === currentQ.targetItemId);
      if (verse) return formatIntervalDays(previewNextVerseIntervalDays(verse, quality));
    } else if (currentQ.sourceKind === 'study' && currentTopic) {
      return formatIntervalDays(
        previewNextTopicIntervalDays(state.topicProgress[currentQ.topicId], quality)
      );
    }
    return null;
  };

  useEffect(() => {
    if (!currentQ || showCreateForm || showGeminiImport) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isEditableEventTarget(e.target)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setShowIdeal((v) => !v);
      } else if (showIdeal && e.key === '1') {
        e.preventDefault();
        handleSelfRate(2);
      } else if (showIdeal && e.key === '2') {
        e.preventDefault();
        handleSelfRate(4);
      } else if (showIdeal && e.key === '3') {
        e.preventDefault();
        handleSelfRate(5);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQ, showIdeal, showCreateForm, showGeminiImport, questions.length]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim() || !newAnswer.trim()) return;
    addCustomCurveball({
      topicId: newTopicId,
      question: newQuestion.trim(),
      trapHint: newHint.trim() || 'Prüfe genau mit formalen Proben!',
      idealAnswer: newAnswer.trim(),
      difficulty: newDiff,
      isUserCreated: true,
    });
    setNewQuestion('');
    setNewHint('');
    setNewAnswer('');
    setShowCreateForm(false);
    if (newTopicId.startsWith('personal-') && arenaMode === 'study') {
      setArenaMode('both');
    }
    setFilterTopicId(newTopicId.startsWith('personal-') ? 'all' : newTopicId);
    setActiveIndex(0);
    resetCardState();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      {/* Header & Controls */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-500/30 p-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
            <Zap className="h-4 w-4" />
            <span>Prüfungs- &amp; Transfer-Dojo</span>
          </div>
          <h1 className="mt-0.5 font-display text-2xl font-bold text-white">
            Curveball-Arena
          </h1>
          <p className="text-xs text-slate-400">
            Knifflige Transferfragen für Studium, Bibelverse &amp; Bücher.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Arena Mode Filter */}
          <div className="flex items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-900/90 p-1">
            {(
              [
                { id: 'study', label: 'Studium', icon: <GraduationCap className="h-3.5 w-3.5" /> },
                { id: 'both', label: 'Beides', icon: <Zap className="h-3.5 w-3.5" /> },
                { id: 'personal', label: 'Bibel & Buch', icon: <BookMarked className="h-3.5 w-3.5" /> },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setArenaMode(m.id);
                  setFilterTopicId('all');
                  setActiveIndex(0);
                  resetCardState();
                }}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  arenaMode === m.id
                    ? 'bg-sky-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          <select
            value={filterTopicId}
            onChange={(e) => {
              setFilterTopicId(e.target.value);
              setActiveIndex(0);
              resetCardState();
            }}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
          >
            <option value="all">Alle ({questions.length})</option>
            {arenaMode !== 'study' && (
              <optgroup label="Persönlich · Bibel & Bücher">
                <option value="only-bible">Nur Bibelverse</option>
                <option value="only-books">Nur Bücher &amp; Notizen</option>
              </optgroup>
            )}
            {arenaMode !== 'personal' && (
              <optgroup label="Studium · Themen">
                {allTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    Thema {t.number}: {t.title}
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          <button
            onClick={() => setShowCreateForm((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Eigener Curveball</span>
          </button>

          {arenaMode !== 'personal' && (
            <button
              onClick={() => setShowGeminiImport((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Mit Gemini generieren</span>
            </button>
          )}
          <button
            onClick={onOpenSettings}
            title="Gemini-Links anpassen"
            className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-400 hover:text-amber-300"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Gemini / Notebook Generate & Import Panel */}
      {showGeminiImport && (
        <div className="space-y-3 rounded-2xl border border-sky-400/40 bg-[#131e36] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-sky-200">
                Neue Curveballs mit Gemini Notebook / Chat erstellen
              </div>
              <p className="text-xs text-slate-300">
                1. Prompt kopieren &amp; im Notebook auf deinen Skripten ausführen · 2. JSON-Antwort hier einfügen:
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGeminiImport(false)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Schliessen
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleLaunchGenerate('notebook')}
              className="flex items-center gap-1.5 rounded-xl bg-sky-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300"
            >
              {copiedId === 'gen-notebook' ? <Check className="h-3.5 w-3.5" /> : <BookOpen className="h-3.5 w-3.5" />}
              <span>
                {copiedId === 'gen-notebook'
                  ? 'Prompt kopiert!'
                  : 'Prompt kopieren & Notebook öffnen'}
              </span>
              <ExternalLink className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => handleLaunchGenerate('chat')}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
            >
              {copiedId === 'gen-chat' ? <Check className="h-3.5 w-3.5" /> : <MessageSquare className="h-3.5 w-3.5" />}
              <span>
                {copiedId === 'gen-chat'
                  ? 'Prompt kopiert!'
                  : 'Prompt kopieren & Gemini Chat öffnen'}
              </span>
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>

          <textarea
            value={geminiJsonInput}
            onChange={(e) => setGeminiJsonInput(e.target.value)}
            rows={4}
            placeholder='Füge hier das JSON-Array mit den Curveball-Fragen ein...'
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono-code text-xs text-white placeholder:text-slate-500"
          />

          {geminiImportError && <div className="text-xs text-rose-300">{geminiImportError}</div>}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!geminiJsonInput.trim()}
              onClick={handleImportGeminiCurveballs}
              className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-45"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Curveballs aus JSON importieren</span>
            </button>
          </div>
        </div>
      )}

      {/* Create Custom Curveball Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="space-y-3 rounded-2xl border border-amber-400/40 bg-[#152036] p-5"
        >
          <div className="text-sm font-bold text-amber-200">
            Eigene Curveball-Frage entwerfen (+25 XP)
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={newTopicId}
              onChange={(e) => setNewTopicId(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <optgroup label="Persönlich">
                <option value="personal-bible">Bibelverse (Persönlich)</option>
                <option value="personal-books">Bücher &amp; Notizen</option>
              </optgroup>
              <optgroup label="Studium · Themen">
                {allTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    Thema {t.number}: {t.title}
                  </option>
                ))}
              </optgroup>
            </select>
            <select
              value={newDiff}
              onChange={(e) => setNewDiff(e.target.value as 'tricky' | 'fies' | 'boss')}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="tricky">Schwierigkeit: Tricky</option>
              <option value="fies">Schwierigkeit: Fies</option>
              <option value="boss">Schwierigkeit: Prüfungs-Boss</option>
            </select>
          </div>
          <textarea
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            rows={2}
            placeholder="Deine Curveball-Frage (z.B. ein kniffliger Satz, ein Vers-Transfer oder eine Buch-Anwendung)..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
          />
          <input
            value={newHint}
            onChange={(e) => setNewHint(e.target.value)}
            placeholder="Versteckte Falle / Denk-Tipp (optional)"
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
          />
          <textarea
            value={newAnswer}
            onChange={(e) => setNewAnswer(e.target.value)}
            rows={2}
            placeholder="Deine Musterlösung..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950"
            >
              Curveball speichern
            </button>
          </div>
        </form>
      )}

      {/* Active Curveball Card */}
      {currentQ ? (
        <div className="glass-panel rounded-2xl border border-slate-800 p-6 shadow-xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-slate-800 px-2.5 py-1 font-mono-code text-xs text-amber-200">
                Frage {(activeIndex % questions.length) + 1} / {questions.length}
              </span>
              <span
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                  currentQ.sourceKind === 'bible'
                    ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                    : currentQ.sourceKind === 'book'
                    ? 'border-indigo-400/40 bg-indigo-500/15 text-indigo-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                {currentQ.sourceBadge}
              </span>
              {currentQ.isUserCreated && (
                <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  Von dir erstellt
                </span>
              )}
              {currentQ.isAiGenerated && (
                <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                  Gemini-Generiert
                </span>
              )}
            </div>

            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                currentQ.difficulty === 'boss'
                  ? 'bg-rose-500/20 text-rose-300'
                  : currentQ.difficulty === 'fies'
                  ? 'bg-orange-500/20 text-orange-300'
                  : 'bg-sky-500/20 text-sky-300'
              }`}
            >
              {currentQ.difficulty}
            </span>
          </div>

          <h2 className="text-lg font-bold leading-relaxed text-white sm:text-xl">
            {currentQ.question}
          </h2>

          {/* Hint Toggle */}
          <div className="mt-3">
            <button
              onClick={() => setShowHint((v) => !v)}
              className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>{showHint ? 'Hinweis ausblenden' : 'Tipp zur versteckten Falle anzeigen'}</span>
            </button>
            {showHint && (
              <div className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100">
                {currentQ.trapHint}
              </div>
            )}
          </div>

          {/* User Answer Box */}
          <div className="mt-4 space-y-3">
            <textarea
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              rows={4}
              placeholder={
                currentQ.sourceKind === 'study'
                  ? 'Formuliere hier deine Prüfungsantwort (Fachbegriff + Probe + Begründung)...'
                  : 'Formuliere hier deine Antwort aus dem Kopf oder übertrage sie auf deinen Alltag...'
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-900/90 p-3.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setShowIdeal(true)}
                  disabled={!userAnswer.trim()}
                  className="flex items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-300 disabled:opacity-40"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Antwort prüfen</span>
                </button>

                <button
                  onClick={() => handleLaunchEvaluate('chat')}
                  disabled={!userAnswer.trim()}
                  className="flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-40"
                >
                  {copiedId === 'eval-chat' ? <Check className="h-3.5 w-3.5" /> : <MessageSquare className="h-3.5 w-3.5" />}
                  <span>{copiedId === 'eval-chat' ? 'Kopiert!' : 'Feedback in Gemini holen'}</span>
                  <ExternalLink className="h-3 w-3" />
                </button>

                {currentQ.sourceKind === 'study' && (
                  <button
                    onClick={() => handleLaunchEvaluate('notebook')}
                    disabled={!userAnswer.trim()}
                    className="flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 disabled:opacity-40"
                    title="Antwort im Gemini Notebook anhand der Skripte prüfen"
                  >
                    {copiedId === 'eval-notebook' ? <Check className="h-3.5 w-3.5" /> : <BookOpen className="h-3.5 w-3.5" />}
                    <span>{copiedId === 'eval-notebook' ? 'Kopiert!' : 'Notebook'}</span>
                  </button>
                )}

                <button
                  onClick={() => setShowIdeal((v) => !v)}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:text-white"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>{showIdeal ? 'Musterlösung verbergen' : 'Musterlösung zeigen'}</span>
                  <kbd className="ml-1 hidden rounded border border-slate-600 bg-slate-900/70 px-1.5 py-0.5 font-mono-code text-[10px] opacity-80 sm:inline">
                    Space
                  </kbd>
                </button>
              </div>

              <button
                onClick={() => {
                  setActiveIndex((i) => (i + 1) % questions.length);
                  resetCardState();
                }}
                className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Nächste Frage →
              </button>
            </div>
          </div>

          {/* Ideal Answer & Spaced Repetition Self-Rating */}
          {showIdeal && (
            <div className="mt-4 space-y-4 rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-4">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Musterlösung</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-100">
                  {currentQ.idealAnswer}
                </p>
              </div>

              <div className="border-t border-emerald-500/20 pt-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                  <span>
                    Wie sicher warst du? (Aktualisiert dein Spaced-Repetition-Intervall &amp; gibt XP)
                  </span>
                  <span className="hidden text-[11px] text-slate-400 sm:inline">
                    Tastatur: Space = Lösung · 1 / 2 / 3 = Bewerten
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(() => {
                    const iv2 = getIntervalLabel(2);
                    const iv4 = getIntervalLabel(4);
                    const iv5 = getIntervalLabel(5);
                    return (
                      <>
                        <button
                          onClick={() => handleSelfRate(2)}
                          className="flex items-center gap-1.5 rounded-lg border border-orange-400/40 bg-orange-500/15 px-3 py-1.5 text-xs font-semibold text-orange-200 hover:bg-orange-500/25"
                        >
                          <span>Noch unsicher{iv2 ? ` · ${iv2}` : ''}</span>
                          <kbd className="hidden rounded border border-orange-400/40 px-1 font-mono-code text-[10px] opacity-80 sm:inline">
                            1
                          </kbd>
                        </button>
                        <button
                          onClick={() => handleSelfRate(4)}
                          className="flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                        >
                          <span>Grundidee getroffen (+XP{iv4 ? ` · ${iv4}` : ''})</span>
                          <kbd className="hidden rounded border border-sky-400/40 px-1 font-mono-code text-[10px] opacity-80 sm:inline">
                            2
                          </kbd>
                        </button>
                        <button
                          onClick={() => handleSelfRate(5)}
                          className="flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30"
                        >
                          <span>Sicher geknackt! (+XP{iv5 ? ` · ${iv5}` : ''})</span>
                          <kbd className="hidden rounded border border-emerald-400/40 px-1 font-mono-code text-[10px] opacity-80 sm:inline">
                            3
                          </kbd>
                        </button>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">
          Keine Curveballs für diesen Filter gefunden. Wähle oben «Beides» oder füge Bibelverse/Bücher hinzu.
        </div>
      )}
    </div>
  );
};
