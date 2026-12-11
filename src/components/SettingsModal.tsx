import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudOff,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Loader2,
  LogOut,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useLearningStore } from '../store/useLearningStore';
import { generateModuleFromNotes, sanitizeApiKey, testGeminiConnection } from '../services/geminiService';

function maskApiKey(key: string): string {
  const clean = sanitizeApiKey(key);
  if (clean.length <= 10) return '••••••••';
  return `${clean.slice(0, 6)}••••${clean.slice(-4)}`;
}

interface SettingsModalProps {
  initialTab?: 'api' | 'subject' | 'backup';
  onClose: () => void;
  onSubjectCreated: (subjectId: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  initialTab = 'api',
  onClose,
  onSubjectCreated,
}) => {
  const {
    state,
    setApiKey,
    addCustomSubjectWithTopics,
    exportBackupJson,
    importBackupJson,
    resetAllData,
    driveSync,
  } = useLearningStore();

  const [tab, setTab] = useState<'api' | 'subject' | 'backup'>(initialTab);
  const [keyInput, setKeyInput] = useState(state.profile.apiKey);
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    setKeyInput(state.profile.apiKey);
  }, [state.profile.apiKey]);

  const [clientIdInput, setClientIdInput] = useState(driveSync.clientId);
  const [clientIdSaved, setClientIdSaved] = useState(false);
  const [copiedMobileLink, setCopiedMobileLink] = useState(false);
  const [copiedOrigin, setCopiedOrigin] = useState(false);

  // New subject fields
  const [subjName, setSubjName] = useState('');
  const [subjSubtitle, setSubjSubtitle] = useState('');
  const [subjNotes, setSubjNotes] = useState('');
  const [creatingSubj, setCreatingSubj] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleSaveKeyOnly = () => {
    const clean = sanitizeApiKey(keyInput);
    if (!clean) {
      setSavedNotice(null);
      setTestResult({ ok: false, message: 'Bitte zuerst einen API-Key einfügen.' });
      return;
    }
    setKeyInput(clean);
    setApiKey(clean);
    setTestResult(null);
    setSavedNotice('API-Key dauerhaft gespeichert! Er bleibt nach jedem Neustart erhalten.');
  };

  const handleSaveAndTestKey = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = sanitizeApiKey(keyInput);
    if (!clean) {
      setSavedNotice(null);
      setTestResult({ ok: false, message: 'Bitte zuerst einen API-Key eingeben.' });
      return;
    }
    setKeyInput(clean);
    setApiKey(clean);
    setSavedNotice('API-Key dauerhaft gespeichert!');
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testGeminiConnection(clean);
      if (res.ok) {
        setTestResult(res);
      } else {
        setTestResult({
          ok: false,
          message: `${res.message} (Hinweis: Der Key wurde trotzdem lokal gespeichert.)`,
        });
      }
    } finally {
      setTesting(false);
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjName.trim()) return;
    setCreatingSubj(true);

    try {
      if (state.profile.apiKey && subjNotes.trim()) {
        const generated = await generateModuleFromNotes(
          state.profile.apiKey,
          subjName.trim(),
          subjNotes.trim()
        );
        const newId = addCustomSubjectWithTopics(
          {
            name: subjName.trim(),
            subtitle: subjSubtitle.trim() || 'Eigenes PH-Modul',
            accentColor: '#34d399',
            bigPicture: generated.bigPicture,
          },
          generated.topics
        );
        onSubjectCreated(newId);
        onClose();
        return;
      }

      // Offline starter structure when no API key or no notes pasted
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
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Konnte Fach nicht anlegen');
    } finally {
      setCreatingSubj(false);
    }
  };

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lernatlas-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const txt = await file.text();
    if (importBackupJson(txt)) {
      alert('Backup erfolgreich wiederhergestellt!');
      onClose();
    } else {
      alert('Ungültige Backup-Datei.');
    }
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-amber-400/30 bg-[#101829] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 className="font-display text-xl font-bold text-amber-100">
            Setup, Gemini-KI & Fächer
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
            onClick={() => setTab('api')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'api' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Gemini API-Key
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
          {tab === 'api' && (
            <div className="space-y-4">
              {state.profile.apiKey && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-medium text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span>
                    API-Key ist dauerhaft gespeichert ({maskApiKey(state.profile.apiKey)}) – du musst ihn nicht erneut einfügen.
                  </span>
                </div>
              )}

              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-4 text-xs leading-relaxed text-slate-200">
                <div className="mb-1.5 font-bold text-emerald-300">
                  So bekommst du in 60 Sekunden einen kostenlosen Gemini API-Key:
                </div>
                <ol className="list-decimal space-y-1 pl-4">
                  <li>
                    Öffne{' '}
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-amber-300 underline"
                    >
                      Google AI Studio (aistudio.google.com/apikey)
                      <ExternalLink className="h-3 w-3" />
                    </a>{' '}
                    und melde dich mit deinem Google-Konto an.
                  </li>
                  <li>
                    Klicke auf <strong>„API-Schlüssel erstellen“</strong> (Create API key).
                  </li>
                  <li>
                    Kopiere den Key (
                    <code className="rounded bg-slate-800 px-1 py-0.5 font-mono-code text-amber-200">
                      AIza...
                    </code>
                    ) und füge ihn hier unten ein – er wird lokal in deinem Browser (und optional in
                    deinem Google Drive Sync) dauerhaft gespeichert.
                  </li>
                </ol>
              </div>

              <form onSubmit={handleSaveAndTestKey} className="space-y-4">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                    <KeyRound className="h-3.5 w-3.5 text-amber-300" />
                    <span>Dein Gemini API-Key</span>
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={keyInput}
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      onChange={(e) => {
                        const val = e.target.value;
                        setKeyInput(val);
                        if (val !== state.profile.apiKey) {
                          setSavedNotice(null);
                        }
                      }}
                      onPaste={(e) => {
                        const pasted = e.clipboardData?.getData('text') ?? '';
                        const cleaned = sanitizeApiKey(pasted);
                        if (cleaned.startsWith('AIza') && cleaned.length >= 25) {
                          e.preventDefault();
                          setKeyInput(cleaned);
                          setApiKey(cleaned);
                          setTestResult(null);
                          setSavedNotice('API-Key automatisch erkannt & dauerhaft gespeichert!');
                        }
                      }}
                      placeholder="AIzaSy..."
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pr-10 pl-3.5 font-mono-code text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((prev) => !prev)}
                      aria-label={showKey ? 'API-Key verbergen' : 'API-Key anzeigen'}
                      title={showKey ? 'API-Key verbergen' : 'API-Key anzeigen'}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                    >
                      {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    disabled={testing}
                    className="flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                  >
                    {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    <span>Speichern & Verbindung testen</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveKeyOnly}
                    disabled={testing}
                    className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    <span>Nur speichern</span>
                  </button>

                  {(keyInput || state.profile.apiKey) && (
                    <button
                      type="button"
                      onClick={() => {
                        setKeyInput('');
                        setApiKey('');
                        setTestResult(null);
                        setSavedNotice(null);
                      }}
                      className="rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-400 hover:text-white"
                    >
                      Key entfernen
                    </button>
                  )}
                </div>
              </form>

              {savedNotice && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs text-emerald-200">
                  {savedNotice}
                </div>
              )}

              {testResult && (
                <div
                  className={`rounded-xl border p-3 text-xs ${
                    testResult.ok
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                  }`}
                >
                  {testResult.message}
                </div>
              )}
            </div>
          )}

          {tab === 'subject' && (
            <form onSubmit={handleCreateSubject} className="space-y-4">
              <p className="text-xs text-slate-300">
                Lege weitere Studienfächer an (z.B. <strong>Mathematik</strong> oder{' '}
                <strong>Psychologie & Didaktik</strong>). Wenn du Notizen oder Lernziele einfügst
                und ein Gemini-Key aktiv ist, baut dir Gemini automatisch eine Bone Structure mit
                Curveballs!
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
                rows={5}
                placeholder="Optional: Füge hier Themenliste, Modul-Infos oder Obsidian-Notizen ein..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-xs text-white"
              />
              <button
                type="submit"
                disabled={!subjName.trim() || creatingSubj}
                className="flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
              >
                {creatingSubj ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : state.profile.apiKey && subjNotes.trim() ? (
                  <Sparkles className="h-4 w-4" />
                ) : (
                  <PlusCircle className="h-4 w-4" />
                )}
                <span>
                  {state.profile.apiKey && subjNotes.trim()
                    ? 'Mit Gemini als Weltkarte generieren'
                    : 'Neues Fach anlegen'}
                </span>
              </button>
            </form>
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
                      Speichert deinen gesamten Stand automatisch in deiner Datei{' '}
                      <code className="rounded bg-slate-800 px-1 py-0.5 font-mono-code text-sky-200">
                        lernatlas-sync.json
                      </code>{' '}
                      auf Google Drive (inkl. Pendenzen, XP, Mindmaps, Bibelverse & Bücher).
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

                {/* API Key Sync Toggle */}
                <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={driveSync.syncApiKey}
                    onChange={(e) => driveSync.setSyncApiKey(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-sky-400 focus:ring-sky-400"
                  />
                  <span>
                    Gemini API-Key auch über mein Google Drive synchronisieren (PC ↔ Handy)
                  </span>
                </label>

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
                      als auch deine GitHub-Pages-Origin (z.B.{' '}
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

              {/* Manual JSON Backup */}
              <div className="space-y-3 border-t border-slate-800 pt-4">
                <div className="text-xs font-bold text-slate-300">Manuelles JSON-Backup</div>
                <p className="text-xs text-slate-400">
                  Zusätzlich zum Auto-Sync wird alles lokal im Browser gespeichert. Du kannst deinen
                  Stand jederzeit auch direkt als JSON-Datei sichern oder wiederherstellen.
                </p>

                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={handleDownloadBackup}
                    className="flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
                  >
                    <Download className="h-4 w-4" />
                    <span>Lernstand als JSON exportieren</span>
                  </button>

                  <input
                    ref={fileRef}
                    type="file"
                    accept=".json"
                    onChange={handleUploadBackup}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-semibold text-white hover:border-amber-400/50"
                  >
                    <Upload className="h-4 w-4" />
                    <span>JSON-Backup importieren</span>
                  </button>
                </div>

                <div className="pt-2">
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
  );
};
