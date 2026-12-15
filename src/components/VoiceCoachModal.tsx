import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  Copy,
  ExternalLink,
  FileText,
  Headphones,
  MessageSquare,
  RefreshCw,
  Settings,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  BridgeFocusMode,
  buildCoachSessionPrompt,
  buildProgressSnapshotMarkdown,
  copyTextToClipboard,
  launchWithPrompt,
  parseGeminiSyncLogs,
  resolveGeminiChatUrl,
  resolveNotebookUrl,
} from '../services/geminiBridge';
import { useLearningStore } from '../store/useLearningStore';
import {
  formatIntervalDays,
  previewNextTopicIntervalDays,
  previewNextVerseIntervalDays,
} from '../utils/spacedRepetition';
import { ModalPortal } from './ModalPortal';
import { computeDailyMission } from '../utils/spacedRepetition';

interface VoiceCoachModalProps {
  initialFocus?: BridgeFocusMode;
  activeSubjectId?: string;
  onClose: () => void;
  onOpenSettings: () => void;
  onOpenDriveSync: () => void;
}

export const VoiceCoachModal: React.FC<VoiceCoachModalProps> = ({
  initialFocus = 'auto',
  activeSubjectId = 'ph-nms',
  onClose,
  onOpenSettings,
  onOpenDriveSync,
}) => {
  const {
    state,
    allTopics,
    driveSync,
    recordTopicReview,
    reviewBibleVerse,
    awardXp,
    importGeminiSessions,
  } = useLearningStore();

  const [focus, setFocus] = useState<BridgeFocusMode>(initialFocus);
  const [promptDraft, setPromptDraft] = useState('');
  const [promptEdited, setPromptEdited] = useState(false);
  const [showPromptEditor, setShowPromptEditor] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [checkingInbox, setCheckingInbox] = useState(false);
  const [inboxStatusMsg, setInboxStatusMsg] = useState<string | null>(null);

  // Return-path state
  const [returnTab, setReturnTab] = useState<'quick' | 'json'>('quick');
  const [quickType, setQuickType] = useState<'topic' | 'bible' | 'book'>(
    initialFocus === 'bible' ? 'bible' : initialFocus === 'books' ? 'book' : 'topic'
  );
  const [quickItemId, setQuickItemId] = useState<string>(() => {
    if (initialFocus === 'bible') return state.bibleVerses[0]?.id ?? '';
    if (initialFocus === 'books') return state.books[0]?.id ?? '';
    return allTopics[0]?.id ?? '';
  });
  const [quickSummary, setQuickSummary] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [sessionLogs, setSessionLogs] = useState<string[]>([]);

  const mission = computeDailyMission(state, allTopics);
  const hasDriveDoc = Boolean(driveSync.status === 'synced' && driveSync.syncStatusDoc);

  const generatedPrompt = useMemo(
    () => buildCoachSessionPrompt(state, allTopics, focus, hasDriveDoc),
    [state, allTopics, focus, hasDriveDoc]
  );

  useEffect(() => {
    if (!promptEdited) {
      setPromptDraft(generatedPrompt);
    }
  }, [generatedPrompt, promptEdited]);

  useEffect(() => {
    setPromptEdited(false);
    setPromptDraft(buildCoachSessionPrompt(state, allTopics, focus, hasDriveDoc));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);

  const activePrompt = promptEdited ? promptDraft : generatedPrompt;
  const geminiChatUrl = resolveGeminiChatUrl(state.profile.geminiLinks);
  const notebookUrl = resolveNotebookUrl(state.profile.geminiLinks, activeSubjectId);

  const flashCopied = (key: string) => {
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
  };

  const handleLaunchChat = () => {
    void launchWithPrompt(activePrompt, geminiChatUrl);
    flashCopied('chat');
  };

  const handleLaunchNotebook = () => {
    void launchWithPrompt(activePrompt, notebookUrl);
    flashCopied('notebook');
  };

  const handleCopyPromptOnly = async () => {
    await copyTextToClipboard(activePrompt);
    flashCopied('prompt');
  };

  const handleCopySnapshotMd = async () => {
    const md = buildProgressSnapshotMarkdown(state, allTopics);
    await copyTextToClipboard(md);
    flashCopied('snapshot');
  };

  const handleTypeChange = (nextType: 'topic' | 'bible' | 'book') => {
    setQuickType(nextType);
    if (nextType === 'topic') setQuickItemId(allTopics[0]?.id ?? '');
    else if (nextType === 'bible') setQuickItemId(state.bibleVerses[0]?.id ?? '');
    else setQuickItemId(state.books[0]?.id ?? '');
  };

  const handleQuickLog = (quality: 1 | 2 | 3 | 4 | 5) => {
    if (!quickItemId) return;
    if (quickType === 'topic') {
      const topic = allTopics.find((t) => t.id === quickItemId);
      const label = quickSummary.trim()
        ? `Gemini-Coach: ${quickSummary.trim()}`
        : `Gemini-Coach: ${topic?.title ?? quickItemId}`;
      recordTopicReview(quickItemId, quality, label, 'voice');
      setSessionLogs((prev) => [`Gespeichert (${quality}/5): ${topic?.title ?? quickItemId}`, ...prev]);
    } else if (quickType === 'bible') {
      const verse = state.bibleVerses.find((v) => v.id === quickItemId);
      reviewBibleVerse(quickItemId, quality);
      setSessionLogs((prev) => [`Bibelvers (${quality}/5): ${verse?.reference ?? quickItemId}`, ...prev]);
    } else {
      const book = state.books.find((b) => b.id === quickItemId);
      const xp = quality >= 4 ? 18 : 10;
      awardXp(
        xp,
        quickSummary.trim()
          ? `Gemini-Coach Buch: ${quickSummary.trim()}`
          : `Gemini-Coach Buch: ${book?.title ?? quickItemId}`,
        'book'
      );
      setSessionLogs((prev) => [`Buch-Session (+${xp} XP): ${book?.title ?? quickItemId}`, ...prev]);
    }
    setQuickSummary('');
  };

  const handleImportJson = () => {
    setImportError(null);
    const parsed = parseGeminiSyncLogs(jsonInput);
    if (parsed.length === 0) {
      setImportError(
        'Konnte kein gültiges Export-JSON erkennen. Sag in Gemini am Ende einfach "Fertig" oder "LernAtlas-Export" und füge den JSON-Block hier ein.'
      );
      return;
    }

    const res = importGeminiSessions(parsed, 'Manueller JSON-Import');
    if (res.importedSessions === 0) {
      setImportError('Diese Session(s) wurden bereits importiert (Duplikat-Schutz aktiv).');
      return;
    }

    const summaryLog =
      res.logs.length > 0
        ? res.logs
        : [`${res.importedSessions} Session(s) übernommen (+${res.xpEarned} XP, +${res.coinsEarned} Münzen)`];
    setSessionLogs((prev) => [...summaryLog, ...prev]);
    setJsonInput('');
  };

  const handleCheckInbox = async () => {
    setCheckingInbox(true);
    setInboxStatusMsg(null);
    const count = await driveSync.checkGeminiInboxNow();
    setCheckingInbox(false);
    setInboxStatusMsg(
      count > 0
        ? `${count} neue Session${count === 1 ? '' : 's'} geladen!`
        : 'Alles aktuell'
    );
    window.setTimeout(() => setInboxStatusMsg(null), 3200);
  };

  return (
    <ModalPortal themeAdapt>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-emerald-400/35 bg-[#0e172a] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Gemini-Coach & Live-Bridge (Ohne API-Limit)
              </h2>
              <p className="text-xs text-slate-400">
                1 Klick kopiert deinen aktuellen Stand & öffnet Gemini Live oder dein Gemini Notebook.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              title="Gemini-Chat & Notebook URLs konfigurieren"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-amber-300"
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="space-y-4 overflow-y-auto p-5">
          {/* Focus Selector */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'auto', label: 'Automatisches Briefing' },
                { id: 'pendenzen', label: 'Prüfungen & Pendenzen' },
                { id: 'linguistik', label: 'Deutsch Linguistik' },
                { id: 'bible', label: 'Bibelverse' },
                { id: 'books', label: 'Bücher & Facts' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setFocus(opt.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  focus === opt.id
                    ? 'bg-emerald-400 text-slate-950'
                    : 'border border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Live Drive Status Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-500/30 bg-sky-950/20 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-sky-200">
              <Cloud className="h-4 w-4 shrink-0 text-sky-300" />
              {driveSync.status === 'synced' && driveSync.statusDocUrl ? (
                <span>
                  2-Wege-Sync aktiv: <strong className="text-white">Aktueller Lernstand</strong> &amp;{' '}
                  <strong className="text-white">Gemini Inbox</strong> auf Google Drive verbunden.
                </span>
              ) : (
                <span>
                  Tipp: Verbinde Google Drive Sync, damit Lernstand &amp; Gemini-Inbox automatisch hin und her laufen.
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {driveSync.statusDocUrl ? (
                <a
                  href={driveSync.statusDocUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
                >
                  <FileText className="h-3 w-3" />
                  <span>Stand-Doc</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <button
                  onClick={() => {
                    onClose();
                    onOpenDriveSync();
                  }}
                  className="rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
                >
                  Drive-Sync einrichten
                </button>
              )}
              {driveSync.inboxDocUrl && (
                <a
                  href={driveSync.inboxDocUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
                >
                  <FileText className="h-3 w-3" />
                  <span>Gemini-Inbox</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {driveSync.status === 'synced' && (
                <button
                  type="button"
                  onClick={() => void handleCheckInbox()}
                  disabled={checkingInbox}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${checkingInbox ? 'animate-spin' : ''}`} />
                  <span>{inboxStatusMsg ?? 'Gemini-Inbox prüfen'}</span>
                </button>
              )}
              <button
                onClick={handleCopySnapshotMd}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-amber-400/50"
              >
                {copiedKey === 'snapshot' ? (
                  <Check className="h-3 w-3 text-emerald-300" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>{copiedKey === 'snapshot' ? 'Stand kopiert!' : 'Stand als .md kopieren'}</span>
              </button>
            </div>
          </div>

          {/* Launch Cards: Gemini Chat/Live vs Gemini Notebook */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col justify-between rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-emerald-950/35 to-[#0b1323] p-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  <MessageSquare className="h-4 w-4" />
                  <span>Gemini-Chat & Live (Kopfhörer)</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Ideal fürs <strong>freie Sprechen unterwegs</strong>, Teddybär-Erklärungen,
                  Bibelverse & Pendenzen-Check. Prompt einfügen → am Handy direkt aufs{' '}
                  <strong>Live-Mikrofon</strong> tippen!
                </p>
              </div>
              <button
                onClick={handleLaunchChat}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg transition hover:brightness-110"
              >
                {copiedKey === 'chat' ? <Check className="h-4 w-4" /> : <Headphones className="h-4 w-4" />}
                <span>
                  {copiedKey === 'chat'
                    ? 'Briefing kopiert · Gemini öffnet!'
                    : 'Briefing kopieren & Gemini öffnen'}
                </span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-sky-400/35 bg-gradient-to-br from-sky-950/35 to-[#0b1323] p-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                  <BookOpen className="h-4 w-4" />
                  <span>Gemini Notebook (Skripte & Tests)</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Ideal für <strong>strenge PH-Skript-Treue</strong>: prüfungsnahe Quizzes,
                  Curveballs, Lernkarten & Audio-Podcasts direkt auf deinen PDFs erstellen lassen.
                </p>
              </div>
              <button
                onClick={handleLaunchNotebook}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg transition hover:brightness-110"
              >
                {copiedKey === 'notebook' ? <Check className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
                <span>
                  {copiedKey === 'notebook'
                    ? 'Briefing kopiert · Notebook öffnet!'
                    : 'Briefing kopieren & Notebook öffnen'}
                </span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Collapsible Prompt Preview */}
          <div className="rounded-2xl border border-slate-800 bg-[#0b1220]">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <button
                type="button"
                onClick={() => setShowPromptEditor((v) => !v)}
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
              >
                {showPromptEditor ? (
                  <ChevronDown className="h-4 w-4 text-amber-300" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-amber-300" />
                )}
                <span>Briefing-Prompt ansehen / anpassen ({mission.headline})</span>
              </button>
              <button
                type="button"
                onClick={handleCopyPromptOnly}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-emerald-400/50"
              >
                {copiedKey === 'prompt' ? (
                  <Check className="h-3 w-3 text-emerald-300" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>{copiedKey === 'prompt' ? 'Kopiert!' : 'Nur Prompt kopieren'}</span>
              </button>
            </div>

            {showPromptEditor && (
              <div className="border-t border-slate-800 p-3">
                <textarea
                  value={activePrompt}
                  onChange={(e) => {
                    setPromptDraft(e.target.value);
                    setPromptEdited(true);
                  }}
                  rows={8}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono-code text-[11px] leading-relaxed text-slate-200 focus:border-emerald-400 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Return Path: Rückweg ins Cockpit */}
          <div className="space-y-3 rounded-2xl border border-amber-400/30 bg-[#121b30] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                  <Sparkles className="h-4 w-4" />
                  <span>Rückweg: Fortschritt aus Gemini sichern</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Nach dem Gespräch kurz abhaken oder das JSON von „LernAtlas-Export“ einfügen.
                </p>
              </div>
              <div className="flex rounded-xl border border-slate-700 bg-slate-900 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setReturnTab('quick')}
                  className={`rounded-lg px-3 py-1 font-semibold ${
                    returnTab === 'quick' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  Schnell-Log
                </button>
                <button
                  type="button"
                  onClick={() => setReturnTab('json')}
                  className={`rounded-lg px-3 py-1 font-semibold ${
                    returnTab === 'json' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  Gemini-Export (JSON)
                </button>
              </div>
            </div>

            {returnTab === 'quick' ? (
              <div className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-3">
                  <select
                    value={quickType}
                    onChange={(e) => handleTypeChange(e.target.value as 'topic' | 'bible' | 'book')}
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                  >
                    <option value="topic">Studien-Thema</option>
                    <option value="bible">Bibelvers</option>
                    <option value="book">Buch / Fact</option>
                  </select>

                  <select
                    value={quickItemId}
                    onChange={(e) => setQuickItemId(e.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white sm:col-span-2"
                  >
                    {quickType === 'topic' &&
                      allTopics.map((t) => (
                        <option key={t.id} value={t.id}>
                          Thema {t.number}: {t.title} ({state.topicProgress[t.id]?.mastery ?? 0}%)
                        </option>
                      ))}
                    {quickType === 'bible' &&
                      state.bibleVerses.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.reference} ({v.mastery}%)
                        </option>
                      ))}
                    {quickType === 'book' &&
                      state.books.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title}
                        </option>
                      ))}
                  </select>
                </div>

                <input
                  value={quickSummary}
                  onChange={(e) => setQuickSummary(e.target.value)}
                  placeholder="Optional: kurze Notiz (z.B. 'Silbengelenk im Zug geklärt')"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-400">Wie lief es?</span>
                  {(
                    [
                      { q: 2, label: '2 · Noch wacklig', cls: 'border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25' },
                      { q: 3, label: '3 · Geht schon', cls: 'border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25' },
                      { q: 4, label: '4 · Gut erklärt', cls: 'border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25' },
                      { q: 5, label: '5 · Sitzt voll!', cls: 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30' },
                    ] as const
                  ).map((btn) => {
                    let intervalHint: string | null = null;
                    if (quickType === 'topic' && quickItemId) {
                      intervalHint = formatIntervalDays(
                        previewNextTopicIntervalDays(state.topicProgress[quickItemId], btn.q)
                      );
                    } else if (quickType === 'bible' && quickItemId) {
                      const v = state.bibleVerses.find((item) => item.id === quickItemId);
                      if (v) intervalHint = formatIntervalDays(previewNextVerseIntervalDays(v, btn.q));
                    }
                    return (
                      <button
                        key={btn.q}
                        type="button"
                        onClick={() => handleQuickLog(btn.q)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${btn.cls}`}
                      >
                        {btn.label}
                        {intervalHint ? ` (${intervalHint})` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <textarea
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                  rows={4}
                  placeholder='Füge hier das JSON von "LernAtlas-Export" aus Gemini ein...'
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono-code text-xs text-white placeholder:text-slate-500"
                />
                {importError && <div className="text-xs text-rose-300">{importError}</div>}
                <button
                  type="button"
                  disabled={!jsonInput.trim()}
                  onClick={handleImportJson}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-45"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Session-Ergebnis übernehmen</span>
                </button>
              </div>
            )}

            {sessionLogs.length > 0 && (
              <div className="space-y-1 border-t border-slate-800 pt-2">
                {sessionLogs.slice(0, 4).map((msg, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-1.5 text-xs text-emerald-300"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>{msg}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
};
