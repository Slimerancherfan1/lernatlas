import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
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

interface CurveballArenaProps {
  initialTopicId?: string;
  onOpenSettings: () => void;
}

export const CurveballArena: React.FC<CurveballArenaProps> = ({
  initialTopicId,
  onOpenSettings,
}) => {
  const {
    state,
    allTopics,
    addCustomCurveball,
    addCustomCurveballsBatch,
    recordTopicReview,
    recordTopicCurveballResult,
  } = useLearningStore();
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

  // New custom curveball fields
  const [newTopicId, setNewTopicId] = useState(initialTopicId ?? allTopics[0]?.id ?? 'ling-01');
  const [newQuestion, setNewQuestion] = useState('');
  const [newHint, setNewHint] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [newDiff, setNewDiff] = useState<'tricky' | 'fies' | 'boss'>('fies');

  const questions = useMemo(() => {
    const builtIn = allTopics.flatMap((t) => t.curveballs);
    const combined = [...state.profile.customCurveballs, ...builtIn];
    if (filterTopicId === 'all') return combined;
    return combined.filter((q) => q.topicId === filterTopicId);
  }, [allTopics, state.profile.customCurveballs, filterTopicId]);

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
    const fallbackTopicId = filterTopicId === 'all' ? allTopics[0]?.id ?? 'ling-01' : filterTopicId;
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
    recordTopicCurveballResult(currentQ.topicId, quality >= 3);
    recordTopicReview(
      currentQ.topicId,
      quality,
      `Curveball gelöst (${currentTopic?.title ?? 'Linguistik'})`,
      'curveball'
    );
    setActiveIndex((i) => (i + 1) % Math.max(1, questions.length));
    resetCardState();
  };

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
    setFilterTopicId(newTopicId);
    setActiveIndex(0);
    resetCardState();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-500/30 bg-[#121a2d] p-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
            <Zap className="h-4 w-4" />
            <span>Prüfungs-Dojo</span>
          </div>
          <h1 className="mt-0.5 font-display text-2xl font-bold text-white">
            Curveball-Arena
          </h1>
          <p className="text-xs text-slate-400">
            Knifflige Transferfragen aus deinen PH-Lösungen & eigene fiese Prüfungsfallen.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterTopicId}
            onChange={(e) => {
              setFilterTopicId(e.target.value);
              setActiveIndex(0);
              resetCardState();
            }}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
          >
            <option value="all">Alle Gebiete ({questions.length})</option>
            {allTopics.map((t) => (
              <option key={t.id} value={t.id}>
                Thema {t.number}: {t.title}
              </option>
            ))}
          </select>

          <button
            onClick={() => setShowCreateForm((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Eigener Curveball</span>
          </button>

          <button
            onClick={() => setShowGeminiImport((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Mit Gemini generieren & importieren</span>
          </button>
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
                1. Prompt kopieren & im Notebook auf deinen Skripten ausführen · 2. JSON-Antwort hier einfügen:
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
            Eigene Prüfungs-Curveball-Frage entwerfen (+25 XP)
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={newTopicId}
              onChange={(e) => setNewTopicId(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              {allTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  Thema {t.number}: {t.title}
                </option>
              ))}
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
            placeholder="Deine Curveball-Frage (z.B. ein kniffliger Satz oder ein scheinbarer Widerspruch)..."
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
            placeholder="Deine Musterlösung (Begründung mit Fachbegriffen)..."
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
      {currentQ && (
        <div className="rounded-2xl border border-slate-800 bg-[#111829] p-6 shadow-xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-slate-800 px-2.5 py-1 font-mono-code text-xs text-amber-200">
                Frage {(activeIndex % questions.length) + 1} / {questions.length}
              </span>
              {currentTopic && (
                <span className="text-xs font-semibold text-slate-400">
                  Thema {currentTopic.number}: {currentTopic.title}
                </span>
              )}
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
              placeholder="Formuliere hier deine Prüfungsantwort (Fachbegriff + Probe + Begründung)..."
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

                <button
                  onClick={() => handleLaunchEvaluate('notebook')}
                  disabled={!userAnswer.trim()}
                  className="flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 disabled:opacity-40"
                  title="Antwort im Gemini Notebook anhand der Skripte prüfen"
                >
                  {copiedId === 'eval-notebook' ? <Check className="h-3.5 w-3.5" /> : <BookOpen className="h-3.5 w-3.5" />}
                  <span>{copiedId === 'eval-notebook' ? 'Kopiert!' : 'Notebook'}</span>
                </button>

                <button
                  onClick={() => setShowIdeal((v) => !v)}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:text-white"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>{showIdeal ? 'Musterlösung verbergen' : 'Musterlösung zeigen'}</span>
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
                <div className="mb-2 text-xs text-slate-300">
                  Wie sicher warst du? (Aktualisiert dein Spaced Repetition Intervall & gibt XP)
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleSelfRate(2)}
                    className="rounded-lg border border-orange-400/40 bg-orange-500/15 px-3 py-1.5 text-xs font-semibold text-orange-200 hover:bg-orange-500/25"
                  >
                    In die Falle getappt (morgen wieder)
                  </button>
                  <button
                    onClick={() => handleSelfRate(4)}
                    className="rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                  >
                    Grundidee getroffen (+45 XP)
                  </button>
                  <button
                    onClick={() => handleSelfRate(5)}
                    className="rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30"
                  >
                    Prüfungsreif geknackt! (+45 XP)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
