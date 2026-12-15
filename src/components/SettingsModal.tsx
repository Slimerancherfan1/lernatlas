import React, { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Cloud,
  CloudDownload,
  CloudOff,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Link2,
  Loader2,
  LogOut,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { computeActiveRpgBonuses } from '../data/rpgSystem';
import { UI_THEME_CATALOG } from '../data/skillUnlocks';
import {
  buildGemSystemInstruction,
  buildNewSubjectPrompt,
  buildProgressSnapshotMarkdown,
  copyTextToClipboard,
  launchWithPrompt,
  parseImportedSubjectModule,
  resolveGeminiChatUrl,
  resolveNotebookUrl,
} from '../services/geminiBridge';
import {
  BackupPreviewInfo,
  parseBackupPreview,
  useLearningStore,
} from '../store/useLearningStore';
import { downloadMarkdownFile } from '../utils/obsidian';
import { ModalPortal } from './ModalPortal';

interface SettingsModalProps {
  initialTab?: 'gemini' | 'subject' | 'backup';
  onClose: () => void;
  onSubjectCreated: (subjectId: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  initialTab = 'gemini',
  onClose,
  onSubjectCreated,
}) => {
  const {
    state,
    allTopics,
    updateGeminiLinks,
    setSubjectNotebookUrl,
    addCustomSubjectWithTopics,
    exportBackupJson,
    importBackupJson,
    resetAllData,
    isDemoMode,
    enterDemoMode,
    recalibrateEconomyWallet,
    driveSync,
    themeMode,
    setThemeMode,
    toggleSound,
  } = useLearningStore();

  const [tab, setTab] = useState<'gemini' | 'subject' | 'backup'>(initialTab);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [clientIdInput, setClientIdInput] = useState(driveSync.clientId);
  const [clientIdSaved, setClientIdSaved] = useState(false);
  const [copiedMobileLink, setCopiedMobileLink] = useState(false);
  const [copiedOrigin, setCopiedOrigin] = useState(false);
  const [checkingInbox, setCheckingInbox] = useState(false);
  const [inboxNotice, setInboxNotice] = useState<string | null>(null);
  const [backupStatus, setBackupStatus] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );
  const [pendingBackup, setPendingBackup] = useState<{
    rawJson: string;
    preview: BackupPreviewInfo;
  } | null>(null);
  const [showPasteBackup, setShowPasteBackup] = useState(false);
  const [pasteBackupInput, setPasteBackupInput] = useState('');
  const [copiedBackupJson, setCopiedBackupJson] = useState(false);

  // New subject fields
  const [subjName, setSubjName] = useState('');
  const [subjSubtitle, setSubjSubtitle] = useState('');
  const [subjNotes, setSubjNotes] = useState('');
  const [subjJsonInput, setSubjJsonInput] = useState('');
  const [subjError, setSubjError] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const links = state.profile.geminiLinks;
  const subjects = useMemo(
    () => [
      { id: 'ph-nms', name: 'Deutsch · Linguistik (PH NMS)' },
      ...(state.profile.customSubjects ?? []).map((s) => ({ id: s.id, name: s.name })),
    ],
    [state.profile.customSubjects]
  );

  const flashCopied = (id: string) => {
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
  };

  const handleCopySnapshot = async () => {
    await copyTextToClipboard(buildProgressSnapshotMarkdown(state, allTopics));
    flashCopied('snapshot');
  };

  const handleDownloadSnapshot = () => {
    const md = buildProgressSnapshotMarkdown(state, allTopics);
    downloadMarkdownFile(`LernAtlas-Stand-${new Date().toISOString().slice(0, 10)}.md`, md);
  };

  const handleCopyGemInstruction = async () => {
    const hasDoc = Boolean(driveSync.status === 'synced' && driveSync.syncStatusDoc);
    await copyTextToClipboard(buildGemSystemInstruction(hasDoc));
    flashCopied('gem');
  };

  const gemInstructionPreview = useMemo(
    () =>
      buildGemSystemInstruction(
        Boolean(driveSync.status === 'synced' && driveSync.syncStatusDoc)
      ),
    [driveSync.status, driveSync.syncStatusDoc]
  );

  const handleCheckInbox = async () => {
    setCheckingInbox(true);
    setInboxNotice(null);
    const count = await driveSync.checkGeminiInboxNow();
    setCheckingInbox(false);
    setInboxNotice(
      count > 0
        ? `${count} neue Session${count === 1 ? '' : 's'} importiert!`
        : 'Keine neuen Sessions gefunden'
    );
    window.setTimeout(() => setInboxNotice(null), 3500);
  };

  const handleCreateSubjectManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjName.trim()) return;
    setSubjError(null);

    const newId = addCustomSubjectWithTopics(
      {
        name: subjName.trim(),
        subtitle: subjSubtitle.trim() || 'Eigenes Modul',
        accentColor: '#34d399',
        bigPicture:
          subjNotes.trim().slice(0, 320) ||
          `Überblicks-Gerüst für ${subjName.trim()} — von aussen nach innen aufgebaut.`,
      },
      [
        {
          number: 1,
          title: `${subjName.trim()} – Überblick & Grundstruktur`,
          subtitle: 'Startregion',
          regionName: 'Basislager',
          coords: { x: 420, y: 320 },
          connections: [],
          bigPicture:
            subjNotes.trim().slice(0, 320) ||
            `Hier sammelst du zuerst das grosse Ganze von ${subjName.trim()}, bevor du in Details einsteigst.`,
          whyItMatters: 'Verbindet Fachwissen direkt mit deiner Unterrichtspraxis.',
          boneStructure: [
            {
              id: `b-${Date.now()}`,
              title: '1. Kernideen & Fragestellungen',
              summary: 'Worum geht es in diesem Fach im Kern?',
              curiosityHook: 'Welche Frage aus dem Schulalltag beantwortet dieses Gebiet?',
              children: [],
            },
          ],
          lernziele: ['Das grosse Ganze in eigenen Worten dem Teddybär erklären können'],
          sourceFiles: ['Eigene Notizen'],
          curveballs: [],
          bossQuestions: [],
          teddyPrompts: [
            {
              id: `tp-${Date.now()}`,
              title: 'Überblick erklären',
              scenario: `Erkläre dem Teddybär, warum ${subjName.trim()} aufgebaut ist, wie es ist.`,
              keyConcepts: ['Kernidee', 'Praxisbezug'],
            },
          ],
          primitives: [],
        },
      ]
    );
    onSubjectCreated(newId);
    onClose();
  };

  const handleLaunchSubjectPrompt = (target: 'notebook' | 'chat') => {
    const name = subjName.trim() || 'Neues PH-Fach';
    const prompt = buildNewSubjectPrompt(name, subjSubtitle.trim(), subjNotes);
    const url =
      target === 'notebook' ? resolveNotebookUrl(links) : resolveGeminiChatUrl(links);
    void launchWithPrompt(prompt, url);
    flashCopied(`subj-${target}`);
  };

  const handleImportSubjectJson = () => {
    setSubjError(null);
    const name = subjName.trim() || 'Neues Fach';
    const parsed = parseImportedSubjectModule(subjJsonInput, name);
    if (!parsed) {
      setSubjError(
        'Konnte das Weltkarten-JSON nicht lesen. Kopiere einfach den kompletten JSON-Block aus Gemini / Notebook hier hinein.'
      );
      return;
    }
    const newId = addCustomSubjectWithTopics(
      {
        name,
        subtitle: subjSubtitle.trim() || 'Aus Gemini / Notebook importiert',
        accentColor: '#34d399',
        bigPicture: parsed.bigPicture,
      },
      parsed.topics
    );
    onSubjectCreated(newId);
    onClose();
  };

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const now = new Date();
    const stamp = `${now.toISOString().slice(0, 10)}-${String(now.getHours()).padStart(2, '0')}${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lernatlas-notfall-backup-${stamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupStatus({
      kind: 'success',
      text: `Notfall-Backup exportiert (lernatlas-notfall-backup-${stamp}.json).`,
    });
  };

  const handleCopyBackupJson = async () => {
    try {
      await navigator.clipboard.writeText(exportBackupJson());
      setCopiedBackupJson(true);
      setBackupStatus({ kind: 'success', text: 'Backup-JSON in die Zwischenablage kopiert.' });
      window.setTimeout(() => setCopiedBackupJson(false), 2200);
    } catch {
      setBackupStatus({
        kind: 'error',
        text: 'Zwischenablage nicht verfügbar — bitte über «Als JSON exportieren» herunterladen.',
      });
    }
  };

  const stageBackupForReview = (rawJson: string) => {
    const parsed = parseBackupPreview(rawJson);
    if (!parsed.ok) {
      setPendingBackup(null);
      setBackupStatus({ kind: 'error', text: parsed.error });
      return;
    }
    setBackupStatus(null);
    setPendingBackup({ rawJson, preview: parsed.preview });
  };

  const handleUploadBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const txt = await file.text();
    stageBackupForReview(txt);
    e.target.value = '';
  };

  const handleConfirmRestoreBackup = () => {
    if (!pendingBackup) return;
    if (importBackupJson(pendingBackup.rawJson)) {
      setPendingBackup(null);
      setPasteBackupInput('');
      setShowPasteBackup(false);
      setBackupStatus({
        kind: 'success',
        text: isDemoMode
          ? 'Backup erfolgreich in die Demo-Sandbox geladen (echte Daten bleiben unberührt).'
          : 'Notfall-Backup erfolgreich wiederhergestellt!',
      });
    } else {
      setBackupStatus({ kind: 'error', text: 'Wiederherstellung fehlgeschlagen: ungültiges Backup.' });
    }
  };

  return (
    <ModalPortal themeAdapt>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-amber-400/30 bg-[#101829] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 className="font-display text-xl font-bold text-amber-100">
            Setup, Gemini-Links & Fächer
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-800 bg-[#0d1321] px-6 py-2.5">
          <button
            onClick={() => setTab('gemini')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'gemini' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Gemini & Notebook
          </button>
          <button
            onClick={() => setTab('subject')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'subject' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            + Neues Fach / Modul
          </button>
          <button
            onClick={() => setTab('backup')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'backup' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Google Drive & Backup
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {tab === 'gemini' && (
            <div className="space-y-5">
              {/* Design-Theme & Audio (Ritter-Atelier) */}
              <div className="rounded-2xl border border-amber-500/30 bg-amber-950/15 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-amber-200">
                      Design-Theme («Ritter-Atelier») & Web-Audio
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Wähle zwischen Schwarz-Karmesinrot-Gold, Schwarz-Bernsteingold oder Tageslicht-Hell.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleSound}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                      state.profile.soundEnabled
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                        : 'border-slate-600 bg-slate-800 text-slate-300'
                    }`}
                  >
                    Web-Audio: {state.profile.soundEnabled ? 'An' : 'Aus'}
                  </button>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {UI_THEME_CATALOG.map((opt) => {
                    const active = themeMode === opt.id;
                    const unlocked = computeActiveRpgBonuses(state.profile).unlockedThemeIds.includes(
                      opt.id
                    );
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => setThemeMode(opt.id)}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          active
                            ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                            : unlocked
                            ? 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-amber-400/50'
                            : 'cursor-not-allowed border-slate-800 bg-slate-950/60 text-slate-500 opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold">{opt.name}</span>
                          <span className="flex items-center gap-1">
                            {opt.swatches.map((hex, i) => (
                              <span
                                key={i}
                                className="h-2.5 w-2.5 rounded-full border border-white/25"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] opacity-80">
                          {unlocked
                            ? opt.tagline
                            : `Über Skilltree: «${opt.requiredSkillName ?? opt.requiredSkillId}»`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Links Configuration */}
              <div className="space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/15 p-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-200">
                    <MessageSquare className="h-4 w-4 text-emerald-400" />
                    <span>Gemini-Projekt / eigenes Gem (für Live-Abfragen)</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    Hinterlege hier den Link zu deinem eigenen <strong>Gemini-Projekt</strong> (mit Projekt-Anweisungen) oder{' '}
                    <strong>Gem</strong> (z. B. <code className="rounded bg-slate-800 px-1 py-0.5 font-mono-code text-amber-200">https://gemini.google.com/...</code>) — ideal für aktives Abfragen unterwegs mit Kopfhörern.
                  </p>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="url"
                      value={links.geminiChatUrl}
                      onChange={(e) => updateGeminiLinks({ geminiChatUrl: e.target.value })}
                      placeholder="https://gemini.google.com/app"
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono-code text-xs text-white focus:border-emerald-400 focus:outline-none"
                    />
                    <a
                      href={resolveGeminiChatUrl(links)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      <span>Testen</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-sky-200">
                    <BookOpen className="h-4 w-4 text-sky-400" />
                    <span>Standard Gemini Notebook (NotebookLM)</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    Dein Haupt-Notebook für Skripte, Quizzes, Curveballs & Audio-Podcasts.
                  </p>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="url"
                      value={links.notebookUrl}
                      onChange={(e) => updateGeminiLinks({ notebookUrl: e.target.value })}
                      placeholder="https://notebooklm.google.com/..."
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono-code text-xs text-white focus:border-sky-400 focus:outline-none"
                    />
                    <a
                      href={resolveNotebookUrl(links)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                    >
                      <span>Öffnen</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>

                {/* Per-subject Notebook URLs */}
                <div className="space-y-2 border-t border-slate-800 pt-3">
                  <div className="text-xs font-bold text-slate-200">
                    Eigener Notebook-Link pro Fach (optional)
                  </div>
                  {subjects.map((subj) => (
                    <div key={subj.id} className="flex flex-col gap-1 sm:flex-row sm:items-center">
                      <span className="w-48 shrink-0 truncate text-xs text-slate-300">
                        {subj.name}
                      </span>
                      <input
                        type="url"
                        value={links.subjectNotebookUrls?.[subj.id] ?? ''}
                        onChange={(e) => setSubjectNotebookUrl(subj.id, e.target.value)}
                        placeholder="Falls leer, wird Standard-Notebook genutzt"
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono-code text-[11px] text-white"
                      />
                    </div>
                  ))}
                </div>

                {/* Optional Drive Folder URL */}
                <div className="border-t border-slate-800 pt-3">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                    <FolderOpen className="h-3.5 w-3.5 text-amber-300" />
                    <span>Google Drive Lernordner-Link (optional)</span>
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      type="url"
                      value={links.driveFolderUrl}
                      onChange={(e) => updateGeminiLinks({ driveFolderUrl: e.target.value })}
                      placeholder="https://drive.google.com/drive/folders/..."
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono-code text-xs text-white"
                    />
                    {links.driveFolderUrl.trim() && (
                      <a
                        href={links.driveFolderUrl.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200"
                      >
                        <span>Ordner</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Lernstand-Brücke Card */}
              <div className="space-y-3 rounded-2xl border border-amber-400/30 bg-[#0d1526] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
                    <FileText className="h-4 w-4 text-amber-400" />
                    <span>2-Wege-Lernstand-Brücke für Gemini &amp; Notebook</span>
                  </div>
                  {driveSync.status === 'synced' && (
                    <button
                      type="button"
                      onClick={() => void handleCheckInbox()}
                      disabled={checkingInbox}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3 w-3 ${checkingInbox ? 'animate-spin' : ''}`} />
                      <span>{inboxNotice ?? 'Gemini-Inbox jetzt prüfen'}</span>
                    </button>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-slate-300">
                  LernAtlas arbeitet automatisch mit zwei getrennten Google Docs auf deinem Drive — so überschreiben sich Website und Gemini nie gegenseitig:
                </p>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-sky-500/30 bg-sky-950/20 p-3 text-xs">
                    <div className="font-bold text-sky-200">1. LernAtlas → Gemini (Lesen)</div>
                    <div className="mt-0.5 text-[11px] text-slate-300">
                      <strong className="text-white">„LernAtlas – Aktueller Lernstand“</strong>: wird automatisch von der Website aktuell gehalten.
                    </div>
                    {driveSync.statusDocUrl && (
                      <a
                        href={driveSync.statusDocUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 rounded-lg bg-sky-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-sky-300"
                      >
                        <span>Stand-Doc öffnen</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3 text-xs">
                    <div className="font-bold text-emerald-200">2. Gemini → LernAtlas (Schreiben)</div>
                    <div className="mt-0.5 text-[11px] text-slate-300">
                      <strong className="text-white">„LernAtlas – Gemini Inbox“</strong>: hier hängt Gemini (oder neue <code className="text-amber-200">LernAtlas-Log</code>-Docs) Session-Ergebnisse an.
                    </div>
                    {driveSync.inboxDocUrl && (
                      <a
                        href={driveSync.inboxDocUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 rounded-lg bg-emerald-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-emerald-300"
                      >
                        <span>Inbox-Doc öffnen</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopySnapshot}
                    className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
                  >
                    {copiedId === 'snapshot' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>
                      {copiedId === 'snapshot'
                        ? 'Aktueller Stand kopiert!'
                        : 'Lernstand als Markdown kopieren'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadSnapshot}
                    className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400/50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Als .md herunterladen</span>
                  </button>
                </div>

                <details open className="rounded-xl border border-emerald-500/30 bg-slate-900/75 p-3.5 text-xs text-slate-300">
                  <summary className="cursor-pointer font-bold text-emerald-300">
                    Gemini-Projekt / Gem Master-Anweisung (fertig zum Kopieren)
                  </summary>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-300">
                    Kopiere diese komplette Anweisung in dein <strong>Gemini-Projekt</strong> (oder Gem) und verknüpfe deinen Google-Drive-Ordner bzw. die beiden Docs <strong className="text-white">„LernAtlas – Aktueller Lernstand“</strong> &amp; <strong className="text-white">„LernAtlas – Gemini Inbox“</strong>.
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyGemInstruction}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-emerald-300"
                    >
                      {copiedId === 'gem' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedId === 'gem' ? 'Master-Anweisung kopiert!' : 'Master-Anweisung in 1 Klick kopieren'}</span>
                    </button>
                  </div>
                  <textarea
                    readOnly
                    value={gemInstructionPreview}
                    rows={8}
                    className="mt-2.5 w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 font-mono-code text-[10px] leading-relaxed text-slate-200 focus:outline-none"
                  />
                </details>
              </div>
            </div>
          )}

          {tab === 'subject' && (
            <div className="space-y-5">
              <form onSubmit={handleCreateSubjectManual} className="space-y-4">
                <p className="text-xs text-slate-300">
                  Lege weitere Studienfächer an (z. B. <strong>Mathematik</strong> oder{' '}
                  <strong>Psychologie & Didaktik</strong>) — entweder sofort als leeres Gerüst oder über
                  dein Gemini Notebook direkt aus deinen Modul-Skripten.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={subjName}
                    onChange={(e) => setSubjName(e.target.value)}
                    placeholder="Fachname (z.B. Mathematik)"
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                  />
                  <input
                    value={subjSubtitle}
                    onChange={(e) => setSubjSubtitle(e.target.value)}
                    placeholder="Untertitel (z.B. PH NMS · Arithmetik & Didaktik)"
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                  />
                </div>
                <textarea
                  value={subjNotes}
                  onChange={(e) => setSubjNotes(e.target.value)}
                  rows={4}
                  placeholder="Optional: Themenliste, Modul-Infos oder Obsidian-Notizen einfügen..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={!subjName.trim()}
                  className="flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Neues Fach sofort als Basis-Karte anlegen</span>
                </button>
              </form>

              {/* Gemini / Notebook Import Bridge */}
              <div className="space-y-3 rounded-2xl border border-sky-500/30 bg-[#0d1526] p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                  <Sparkles className="h-4 w-4" />
                  <span>Mit Gemini / Notebook aus Skripten generieren & importieren</span>
                </div>
                <p className="text-xs text-slate-300">
                  1. Fachname oben eintragen · 2. Prompt ins Notebook (oder Chat) kopieren · 3. Das
                  erzeugte JSON hier einfügen:
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleLaunchSubjectPrompt('notebook')}
                    className="flex items-center gap-1.5 rounded-xl bg-sky-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300"
                  >
                    {copiedId === 'subj-notebook' ? <Check className="h-3.5 w-3.5" /> : <BookOpen className="h-3.5 w-3.5" />}
                    <span>
                      {copiedId === 'subj-notebook'
                        ? 'Prompt kopiert!'
                        : 'Prompt kopieren & Notebook öffnen'}
                    </span>
                    <ExternalLink className="h-3 w-3" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLaunchSubjectPrompt('chat')}
                    className="flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    {copiedId === 'subj-chat' ? <Check className="h-3.5 w-3.5" /> : <MessageSquare className="h-3.5 w-3.5" />}
                    <span>
                      {copiedId === 'subj-chat'
                        ? 'Prompt kopiert!'
                        : 'Prompt kopieren & Gemini Chat öffnen'}
                    </span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>

                <textarea
                  value={subjJsonInput}
                  onChange={(e) => setSubjJsonInput(e.target.value)}
                  rows={4}
                  placeholder='Füge hier das Weltkarten-JSON aus Gemini / Notebook ein...'
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono-code text-xs text-white placeholder:text-slate-500"
                />

                {subjError && <div className="text-xs text-rose-300">{subjError}</div>}

                <button
                  type="button"
                  disabled={!subjJsonInput.trim()}
                  onClick={handleImportSubjectJson}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-45"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Weltkarte aus JSON importieren</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'backup' && (
            <div className="space-y-5">
              {/* Google Drive Auto-Sync */}
              <div className="space-y-4 rounded-2xl border border-sky-500/30 bg-[#0d1526] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-sky-200">
                      <Cloud className="h-4 w-4 text-sky-400" />
                      <span>Google Drive Auto-Sync (PC & Handy)</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Speichert deinen gesamten Stand automatisch in{' '}
                      <code className="rounded bg-slate-800 px-1 py-0.5 font-mono-code text-sky-200">
                        lernatlas-sync.json
                      </code>{' '}
                      sowie optional als lesbares Google Doc für Gemini & Notebook.
                    </p>
                  </div>
                </div>

                {/* Status Banner */}
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                    driveSync.status === 'synced'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : driveSync.status === 'syncing' || driveSync.status === 'connecting'
                      ? 'border-amber-400/40 bg-amber-500/10 text-amber-200'
                      : driveSync.status === 'error' || driveSync.status === 'offline'
                      ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                      : 'border-slate-700 bg-slate-900/70 text-slate-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-semibold">
                      {driveSync.status === 'syncing' || driveSync.status === 'connecting' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : driveSync.status === 'offline' || driveSync.status === 'error' ? (
                        <CloudOff className="h-3.5 w-3.5" />
                      ) : (
                        <Cloud className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {driveSync.status === 'synced' && 'Verbunden & synchronisiert'}
                        {driveSync.status === 'connecting' && 'Verbinde mit Google Drive...'}
                        {driveSync.status === 'syncing' && 'Synchronisiere mit Google Drive...'}
                        {driveSync.status === 'auth_required' &&
                          'Google Drive bereit — bitte kurz neu verbinden'}
                        {driveSync.status === 'disconnected' && 'Noch nicht verbunden'}
                        {driveSync.status === 'unconfigured' && 'OAuth Client-ID benötigt'}
                        {driveSync.status === 'offline' && 'Offline (lokal zwischengespeichert)'}
                        {driveSync.status === 'error' && 'Sync-Fehler'}
                      </span>
                    </div>
                    {driveSync.userEmail && (
                      <span className="font-mono-code text-[11px] opacity-85">
                        {driveSync.userEmail}
                      </span>
                    )}
                  </div>
                  {driveSync.lastSyncedAt && (
                    <div className="mt-1 text-[11px] opacity-80">
                      Letzter Sync:{' '}
                      {new Date(driveSync.lastSyncedAt).toLocaleString('de-CH', {
                        dateStyle: 'short',
                        timeStyle: 'medium',
                      })}
                      {driveSync.hasPendingChanges ? ' · Ungespeicherte Änderungen...' : ''}
                    </div>
                  )}
                  {driveSync.errorMessage && (
                    <div className="mt-1.5 text-[11px] text-rose-200">{driveSync.errorMessage}</div>
                  )}
                </div>

                {/* OAuth Client-ID Input */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Google OAuth Client-ID (Webanwendung)
                  </label>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={clientIdInput}
                      onChange={(e) => {
                        setClientIdInput(e.target.value);
                        setClientIdSaved(false);
                      }}
                      placeholder="1234567890-abcdef.apps.googleusercontent.com"
                      className="min-w-[220px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono-code text-xs text-white focus:border-sky-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        driveSync.setClientId(clientIdInput);
                        setClientIdSaved(true);
                        setTimeout(() => setClientIdSaved(false), 2000);
                      }}
                      className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-sky-400/50 hover:text-white"
                    >
                      {clientIdSaved ? 'Gespeichert!' : 'ID speichern'}
                    </button>
                  </div>
                </div>

                {/* Live Status & Inbox Google Docs Toggle */}
                <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-200">
                    <input
                      type="checkbox"
                      checked={driveSync.syncStatusDoc}
                      onChange={(e) => driveSync.setSyncStatusDoc(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-sky-400 focus:ring-sky-400"
                    />
                    <span>
                      2-Wege Google Docs aktiv halten (<strong>„Aktueller Lernstand“</strong> schreiben &amp;{' '}
                      <strong>„Gemini Inbox“</strong> + neue <code className="text-amber-200">LernAtlas-Log</code>-Docs automatisch einlesen)
                    </span>
                  </label>

                  {(driveSync.statusDocUrl || driveSync.inboxDocUrl || driveSync.status === 'synced') && (
                    <div className="flex flex-wrap items-center gap-2 pl-6">
                      {driveSync.statusDocUrl && (
                        <a
                          href={driveSync.statusDocUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
                        >
                          <FileText className="h-3 w-3" />
                          <span>Aktueller Lernstand</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {driveSync.inboxDocUrl && (
                        <a
                          href={driveSync.inboxDocUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
                        >
                          <FileText className="h-3 w-3" />
                          <span>Gemini Inbox</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {driveSync.status === 'synced' && (
                        <>
                          <button
                            type="button"
                            onClick={() => void driveSync.syncStatusDocNow()}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-sky-400/50"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>Stand-Doc aktualisieren</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCheckInbox()}
                            disabled={checkingInbox}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
                          >
                            <RefreshCw className={`h-3 w-3 ${checkingInbox ? 'animate-spin' : ''}`} />
                            <span>{inboxNotice ?? 'Gemini-Inbox jetzt prüfen'}</span>
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  <p className="pl-6 text-[11px] leading-relaxed text-slate-400">
                    Hinweis: Falls du Drive-Sync schon früher verbunden hast, klicke einmal unten auf{' '}
                    <strong className="text-slate-200">„Konto wechseln“</strong>, um die erweiterte Leseberechtigung (<code className="text-sky-200">drive.readonly</code>) freizugeben — damit erkennt LernAtlas auch neu von Gemini erstellte <code className="text-amber-200">LernAtlas-Log</code>-Google-Docs automatisch.
                  </p>
                </div>

                {/* Primary Drive Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  {driveSync.status !== 'synced' &&
                  driveSync.status !== 'syncing' &&
                  driveSync.status !== 'connecting' ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (clientIdInput.trim() !== driveSync.clientId) {
                          driveSync.setClientId(clientIdInput);
                        }
                        void driveSync.connect('');
                      }}
                      disabled={!clientIdInput.trim()}
                      className="flex items-center gap-2 rounded-xl bg-sky-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300 disabled:opacity-45"
                    >
                      <Cloud className="h-4 w-4" />
                      <span>Mit Google Drive verbinden</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => void driveSync.syncNow()}
                        disabled={driveSync.status === 'syncing' || driveSync.status === 'connecting'}
                        className="flex items-center gap-1.5 rounded-xl bg-sky-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${
                            driveSync.status === 'syncing' ? 'animate-spin' : ''
                          }`}
                        />
                        <span>Jetzt synchronisieren</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void driveSync.connect('select_account')}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-sky-400/50"
                      >
                        Konto wechseln
                      </button>

                      <button
                        type="button"
                        onClick={driveSync.disconnect}
                        className="flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-400 hover:text-white"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Trennen</span>
                      </button>
                    </>
                  )}

                  {driveSync.clientId && (
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${window.location.origin}${window.location.pathname}?gdrive_client_id=${encodeURIComponent(
                          driveSync.clientId
                        )}`;
                        void navigator.clipboard?.writeText(url);
                        setCopiedMobileLink(true);
                        setTimeout(() => setCopiedMobileLink(false), 2000);
                      }}
                      className="flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
                    >
                      {copiedMobileLink ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {copiedMobileLink ? 'Setup-Link kopiert!' : 'Setup-Link fürs Handy kopieren'}
                      </span>
                    </button>
                  )}
                </div>

                {/* Manual Pull/Push Overrides when connected */}
                {(driveSync.status === 'synced' || driveSync.status === 'error') &&
                  driveSync.clientId && (
                    <div className="flex flex-wrap gap-2 border-t border-slate-800/80 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            confirm(
                              'Aktuellen lokalen Stand durch die Datei auf Google Drive ersetzen?'
                            )
                          ) {
                            void driveSync.pullFromDrive();
                          }
                        }}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:border-sky-400/50 hover:text-white"
                      >
                        <CloudDownload className="h-3.5 w-3.5 text-sky-300" />
                        <span>Stand aus Drive laden</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void driveSync.pushToDrive()}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:border-amber-400/50 hover:text-white"
                      >
                        <CloudUpload className="h-3.5 w-3.5 text-amber-300" />
                        <span>Lokal in Drive speichern</span>
                      </button>
                    </div>
                  )}

                {/* Collapsible OAuth Setup Guide */}
                <details className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-300">
                  <summary className="cursor-pointer font-semibold text-sky-300">
                    Noch keine OAuth Client-ID? So richtest du sie in 2 Minuten ein
                  </summary>
                  <ol className="mt-2.5 list-decimal space-y-1.5 pl-4 text-[11px] leading-relaxed text-slate-300">
                    <li>
                      Öffne die{' '}
                      <a
                        href="https://console.cloud.google.com/apis/credentials"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-amber-300 underline"
                      >
                        Google Cloud Console (Anmeldedaten)
                        <ExternalLink className="h-3 w-3" />
                      </a>{' '}
                      und aktiviere unter <strong>APIs & Dienste</strong> die{' '}
                      <strong>Google Drive API</strong>.
                    </li>
                    <li>
                      Unter <strong>OAuth-Zustimmungsbildschirm</strong>: Zielgruppe{' '}
                      <em>Extern</em> wählen und deine Gmail-Adresse als <em>Testnutzer</em>{' '}
                      hinzufügen.
                    </li>
                    <li>
                      Klicke <strong>Anmeldedaten erstellen → OAuth-Client-ID → Webanwendung</strong>.
                    </li>
                    <li>
                      Trage unter <strong>Autorisierte JavaScript-Quellen</strong> sowohl{' '}
                      <code className="rounded bg-slate-800 px-1 py-0.5 font-mono-code text-amber-200">
                        http://localhost:5173
                      </code>{' '}
                      als auch deine GitHub-Pages-Origin (z. B.{' '}
                      <code className="rounded bg-slate-800 px-1 py-0.5 font-mono-code text-amber-200">
                        https://DEIN-NAME.github.io
                      </code>
                      ) ein. Aktuelle Origin:{' '}
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(window.location.origin);
                          setCopiedOrigin(true);
                          setTimeout(() => setCopiedOrigin(false), 1800);
                        }}
                        className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 font-mono-code text-sky-200 hover:bg-slate-700"
                      >
                        <span>{window.location.origin}</span>
                        {copiedOrigin ? (
                          <Check className="h-3 w-3 text-emerald-300" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </li>
                    <li>
                      Kopiere die Client-ID (endet auf{' '}
                      <code className="rounded bg-slate-800 px-1 py-0.5 font-mono-code text-amber-200">
                        .apps.googleusercontent.com
                      </code>
                      ) oben ins Feld und klicke <strong>Mit Google Drive verbinden</strong>.
                    </li>
                  </ol>
                </details>
              </div>

              {/* Manual JSON Emergency Backup */}
              <div className="space-y-3 border-t border-slate-800 pt-4">
                <div className="text-xs font-bold text-slate-300">
                  JSON-Notfall-Backup (Export &amp; Import)
                </div>
                <p className="text-xs text-slate-400">
                  Zusätzlich zum Auto-Sync wird alles lokal im Browser gespeichert. Erstelle jederzeit
                  ein vollständiges JSON-Notfall-Backup oder stelle einen gesicherten Stand mit Vorschau
                  wieder her.
                </p>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
                  >
                    <Download className="h-4 w-4" />
                    <span>Lernstand als JSON exportieren</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyBackupJson()}
                    className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:border-amber-400/50"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{copiedBackupJson ? 'Kopiert!' : 'JSON kopieren'}</span>
                  </button>

                  <input
                    ref={fileRef}
                    type="file"
                    accept=".json"
                    onChange={handleUploadBackup}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-semibold text-white hover:border-amber-400/50"
                  >
                    <Upload className="h-4 w-4" />
                    <span>JSON-Datei importieren</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPasteBackup((v) => !v)}
                    className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-300 hover:border-sky-400/50 hover:text-white"
                  >
                    <span>{showPasteBackup ? 'Eingabefeld schliessen' : 'JSON-Text einfügen'}</span>
                  </button>
                </div>

                {showPasteBackup && (
                  <div className="space-y-2 rounded-xl border border-slate-700 bg-slate-900/70 p-3">
                    <textarea
                      value={pasteBackupInput}
                      onChange={(e) => setPasteBackupInput(e.target.value)}
                      rows={4}
                      placeholder="Gesichertes LernAtlas-JSON hier einfügen..."
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 font-mono-code text-xs text-white placeholder:text-slate-500"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={!pasteBackupInput.trim()}
                        onClick={() => stageBackupForReview(pasteBackupInput)}
                        className="rounded-xl bg-sky-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-300 disabled:opacity-45"
                      >
                        Vorschau prüfen
                      </button>
                    </div>
                  </div>
                )}

                {pendingBackup && (
                  <div className="space-y-2.5 rounded-2xl border border-amber-400/50 bg-amber-500/10 p-4 text-xs">
                    <div className="font-bold text-amber-200">
                      Backup-Vorschau — wirklich wiederherstellen?
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-slate-200 sm:grid-cols-4">
                      <div>
                        <span className="text-slate-400">Level:</span>{' '}
                        <strong>Lv.{pendingBackup.preview.level}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">XP / Münzen:</span>{' '}
                        <strong>
                          {pendingBackup.preview.xp} XP · {pendingBackup.preview.coins} M
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Themen / Pendenzen:</span>{' '}
                        <strong>
                          {pendingBackup.preview.topicsCount} / {pendingBackup.preview.pendenzenCount}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Bibel / Bücher:</span>{' '}
                        <strong>
                          {pendingBackup.preview.versesCount} / {pendingBackup.preview.booksCount}
                        </strong>
                      </div>
                    </div>
                    {pendingBackup.preview.exportedAt && (
                      <div className="text-[11px] text-slate-400">
                        Exportiert am:{' '}
                        {new Date(pendingBackup.preview.exportedAt).toLocaleString('de-CH')}
                      </div>
                    )}
                    {isDemoMode && (
                      <div className="rounded-lg border border-sky-400/40 bg-sky-500/10 px-2.5 py-1.5 text-[11px] text-sky-200">
                        Hinweis: Du bist in der Demo-Sandbox. Das Backup wird nur temporär in die
                        Demo geladen — deine echten Daten bleiben geschützt.
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleConfirmRestoreBackup}
                        className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-300"
                      >
                        Backup jetzt wiederherstellen
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingBackup(null)}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white"
                      >
                        Abbrechen
                      </button>
                    </div>
                  </div>
                )}

                {backupStatus && (
                  <div
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                      backupStatus.kind === 'success'
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                        : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                    }`}
                  >
                    {backupStatus.text}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      enterDemoMode('midgame');
                      onClose();
                    }}
                    className="flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Demo-Sandbox starten (gefahrlos testen)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (
                        confirm(
                          'Münzen & XP auf die neue ausbalancierte v4-Ökonomie neu kalibrieren? Alle deine Themen, Pendenzen & Insel-Bauwerke bleiben 100% erhalten!'
                        )
                      ) {
                        recalibrateEconomyWallet();
                        onClose();
                      }
                    }}
                    className="flex items-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-500/15 px-3 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Ökonomie-Guthaben neu kalibrieren</span>
                  </button>

                  <button
                    onClick={() => {
                      if (confirm('Wirklich deinen gesamten Lernstand zurücksetzen?')) {
                        resetAllData();
                        onClose();
                      }
                    }}
                    className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Fortschritt komplett zurücksetzen</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
    </ModalPortal>
  );
};
