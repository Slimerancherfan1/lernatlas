import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  GraduationCap,
  Headphones,
  Loader2,
  Mic,
  MicOff,
  Play,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Users,
} from 'lucide-react';
import { useLearningStore } from '../store/useLearningStore';
import { ActiveView, PendenzCategory, PendenzItem } from '../types/learning';
import {
  computePendenzPriority,
  formatDueCountdown,
  formatEffort,
  formatWorkedAt,
  parseSpokenPendenzLocal,
  toLocalDateKey,
} from '../utils/companionGuide';
import { isSpeechRecognitionSupported, startGermanDictation } from '../utils/speechInput';
import { computePendenzReward } from '../utils/workflow';

interface DeadlinesHubProps {
  highlightedPendenzId?: string | null;
  onNavigate: (view: ActiveView, topicId?: string) => void;
  onOpenVoicePendenzen: () => void;
}

type FilterMode = 'open' | 'exams' | 'tasks' | 'done';

const EFFORT_PRESETS = [15, 30, 45, 60, 120, 180, 300];

const KIND_CHIPS: { label: string; category: PendenzCategory }[] = [
  { label: 'Prüfung', category: 'exam' },
  { label: 'Benoteter Vortrag', category: 'exam' },
  { label: 'Vortrag', category: 'task' },
  { label: 'Gruppenarbeit', category: 'task' },
  { label: 'Abgabe', category: 'task' },
  { label: 'Vorbereitung', category: 'task' },
];

export const DeadlinesHub: React.FC<DeadlinesHubProps> = ({
  highlightedPendenzId,
  onNavigate,
  onOpenVoicePendenzen,
}) => {
  const {
    state,
    allTopics,
    addPendenz,
    updatePendenz,
    setPendenzStatus,
    togglePendenzSubtask,
    addPendenzSubtask,
    setPendenzActiveSubtask,
    deletePendenz,
  } = useLearningStore();

  const resolveTargetTopic = (item: PendenzItem) => {
    const linked = item.linkedTopicIds?.[0]
      ? allTopics.find((t) => t.id === item.linkedTopicIds?.[0])
      : undefined;
    if (linked) return linked;
    if (item.subjectId) {
      return allTopics.find((t) => t.subjectId === item.subjectId);
    }
    return undefined;
  };

  const [filter, setFilter] = useState<FilterMode>('open');
  const [quickInput, setQuickInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [dictationMsg, setDictationMsg] = useState<string | null>(null);
  const stopDictationRef = useRef<(() => void) | null>(null);

  // Add / Edit form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PendenzCategory>('task');
  const [kindLabel, setKindLabel] = useState('Abgabe');
  const [dueDate, setDueDate] = useState(() => toLocalDateKey(new Date(Date.now() + 3 * 86400000)));
  const [dueTime, setDueTime] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(45);
  const [subjectId, setSubjectId] = useState('ph-nms');
  const [linkedTopicId, setLinkedTopicId] = useState('');
  const [notes, setNotes] = useState('');
  const [subtaskDrafts, setSubtaskDrafts] = useState<string[]>([]);
  const [newSubtaskInput, setNewSubtaskInput] = useState('');
  const [inlineSubtaskText, setInlineSubtaskText] = useState<Record<string, string>>({});

  const subjects = useMemo(
    () => [
      { id: 'ph-nms', name: 'Deutsch · Linguistik' },
      ...(state.profile.customSubjects ?? []).map((s) => ({ id: s.id, name: s.name })),
    ],
    [state.profile.customSubjects]
  );

  const pendenzen = state.pendenzen ?? [];

  const openItems = useMemo(
    () =>
      pendenzen
        .filter((p) => p.status !== 'done')
        .map((item) => ({ item, prio: computePendenzPriority(item) }))
        .sort((a, b) => b.prio.score - a.prio.score),
    [pendenzen]
  );

  const openExamsChrono = useMemo(
    () =>
      pendenzen
        .filter((p) => p.status !== 'done' && p.category === 'exam')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [pendenzen]
  );

  const doneItems = useMemo(
    () =>
      pendenzen
        .filter((p) => p.status === 'done')
        .sort((a, b) => (b.completedAt ?? b.createdAt).localeCompare(a.completedAt ?? a.createdAt)),
    [pendenzen]
  );

  const totalOpenMinutes = useMemo(
    () => openItems.reduce((sum, x) => sum + (x.item.estimatedMinutes || 30), 0),
    [openItems]
  );

  // Check if 2+ exams fall within 4 days of each other
  const examClusterWarning = useMemo(() => {
    for (let i = 0; i < openExamsChrono.length - 1; i++) {
      const a = computePendenzPriority(openExamsChrono[i]).daysUntilDue;
      const b = computePendenzPriority(openExamsChrono[i + 1]).daysUntilDue;
      if (Math.abs(b - a) <= 4 && b >= 0) {
        return `Achtung: "${openExamsChrono[i].title}" und "${openExamsChrono[i + 1].title}" liegen eng beieinander!`;
      }
    }
    return null;
  }, [openExamsChrono]);

  useEffect(() => {
    if (!highlightedPendenzId) return;
    const target = pendenzen.find((p) => p.id === highlightedPendenzId);
    if (target?.status === 'done') setFilter('done');
    else setFilter('open');

    const timer = setTimeout(() => {
      const el = document.getElementById(`pendenz-card-${highlightedPendenzId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
    return () => clearTimeout(timer);
  }, [highlightedPendenzId, pendenzen]);

  useEffect(() => {
    return () => {
      stopDictationRef.current?.();
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('task');
    setKindLabel('Abgabe');
    setDueDate(toLocalDateKey(new Date(Date.now() + 3 * 86400000)));
    setDueTime('');
    setEstimatedMinutes(45);
    setSubjectId('ph-nms');
    setLinkedTopicId('');
    setNotes('');
    setSubtaskDrafts([]);
    setNewSubtaskInput('');
  };

  const openEditForm = (item: PendenzItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setKindLabel(item.kindLabel);
    setDueDate(item.dueDate);
    setDueTime(item.dueTime ?? '');
    setEstimatedMinutes(item.estimatedMinutes || 45);
    setSubjectId(item.subjectId || 'ph-nms');
    setLinkedTopicId(item.linkedTopicIds?.[0] || '');
    setNotes(item.notes || '');
    setSubtaskDrafts([]);
    setShowForm(true);
  };

  const handleSmartParse = (spoken: string, autoSave = false) => {
    const clean = spoken.trim();
    if (!clean) return;
    setIsParsing(true);
    setDictationMsg(null);

    try {
      const parsed = parseSpokenPendenzLocal(clean, subjectId);

      if (autoSave) {
        addPendenz({
          title: parsed.title,
          category: parsed.category,
          kindLabel: parsed.kindLabel,
          dueDate: parsed.dueDate,
          dueTime: parsed.dueTime,
          estimatedMinutes: parsed.estimatedMinutes,
          subjectId: parsed.subjectId ?? subjectId,
          notes: parsed.notes,
        });
        setQuickInput('');
        setDictationMsg(`Direkt gespeichert: "${parsed.title}" (${parsed.dueDate})`);
      } else {
        setEditingId(null);
        setTitle(parsed.title);
        setCategory(parsed.category);
        setKindLabel(parsed.kindLabel);
        setDueDate(parsed.dueDate);
        setDueTime(parsed.dueTime ?? '');
        setEstimatedMinutes(parsed.estimatedMinutes);
        setSubjectId(parsed.subjectId ?? subjectId);
        setNotes(parsed.notes ?? '');
        setSubtaskDrafts([]);
        setShowForm(true);
        setQuickInput('');
        setDictationMsg('Erkannt! Kurz prüfen und speichern.');
      }
    } finally {
      setIsParsing(false);
    }
  };

  const toggleVoiceDictation = () => {
    if (isListening) {
      stopDictationRef.current?.();
      setIsListening(false);
      return;
    }
    setDictationMsg('Ich höre zu — sag z.B. "Bis Donnerstag Gruppenarbeit Phonologie vorbereiten, dauert 45 Minuten"...');
    setIsListening(true);
    stopDictationRef.current = startGermanDictation({
      onInterim: (text) => setQuickInput(text),
      onFinal: (finalText) => {
        setQuickInput(finalText);
        handleSmartParse(finalText, false);
      },
      onError: (msg) => setDictationMsg(msg),
      onEnd: () => setIsListening(false),
    });
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingId) {
      updatePendenz(editingId, {
        title: title.trim(),
        category,
        kindLabel: kindLabel.trim() || (category === 'exam' ? 'Prüfung' : 'Pendenz'),
        dueDate,
        dueTime: dueTime.trim() || undefined,
        estimatedMinutes: Math.max(5, Number(estimatedMinutes) || 30),
        subjectId,
        linkedTopicIds: linkedTopicId ? [linkedTopicId] : [],
        notes: notes.trim() || undefined,
      });
    } else {
      addPendenz({
        title: title.trim(),
        category,
        kindLabel: kindLabel.trim() || (category === 'exam' ? 'Prüfung' : 'Pendenz'),
        dueDate,
        dueTime: dueTime.trim() || undefined,
        estimatedMinutes: Math.max(5, Number(estimatedMinutes) || 30),
        subjectId,
        linkedTopicIds: linkedTopicId ? [linkedTopicId] : [],
        notes: notes.trim() || undefined,
        subtasks:
          subtaskDrafts.length > 0
            ? subtaskDrafts.map((label, idx) => ({
                id: `sub-${Date.now()}-${idx}`,
                label,
                done: false,
              }))
            : undefined,
      });
    }

    resetForm();
    setShowForm(false);
  };

  const filteredList = useMemo(() => {
    if (filter === 'done') return doneItems.map((item) => ({ item, prio: computePendenzPriority(item) }));
    if (filter === 'exams') return openItems.filter((x) => x.item.category === 'exam');
    if (filter === 'tasks') return openItems.filter((x) => x.item.category === 'task');
    return openItems;
  }, [filter, openItems, doneItems]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {/* Header + Voice Dictation Hero */}
      <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-br from-[#18233a] via-[#11192b] to-[#0c1220] p-5 shadow-xl sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-200">
              <CalendarClock className="h-3.5 w-3.5" />
              <span>Prüfungen, benotete Vorträge & Pendenzen</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-amber-100 sm:text-3xl">
              Dein Deadline- & Aufgaben-Radar
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-300">
              Sprich neue Aufgaben einfach rein. Fynn der Studien-Fuchs berechnet aus Frist, Benotung
              und Zeitaufwand automatisch, was jetzt als Nächstes dran ist.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onOpenVoicePendenzen}
              className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/25"
            >
              <Headphones className="h-4 w-4 text-emerald-300" />
              <span>Mit Gemini besprechen</span>
            </button>
            <button
              onClick={() => {
                resetForm();
                setShowForm((prev) => !prev);
              }}
              className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              <span>Neu erfassen</span>
            </button>
          </div>
        </div>

        {/* Voice & Quick Input Bar */}
        <div className="mt-5 rounded-2xl border border-slate-700/80 bg-slate-950/60 p-3.5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={toggleVoiceDictation}
              disabled={!isSpeechRecognitionSupported() && !isListening}
              className={`flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                isListening
                  ? 'animate-pulse bg-rose-500 text-white shadow-lg shadow-rose-500/30'
                  : 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 hover:brightness-110 disabled:opacity-50'
              }`}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              <span>{isListening ? 'Aufnahme stoppen' : 'Pendenz reinsprechen'}</span>
            </button>

            <input
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSmartParse(quickInput, false);
                }
              }}
              placeholder='z.B. "Benoteter Vortrag am 22.12. um 10:15, braucht 2 Stunden" oder "Bis Freitag Gruppenarbeit vorbereiten"'
              className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />

            <div className="flex gap-2">
              <button
                type="button"
                disabled={!quickInput.trim() || isParsing}
                onClick={() => handleSmartParse(quickInput, false)}
                className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-40"
              >
                {isParsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span>Erkennen</span>
              </button>
              <button
                type="button"
                disabled={!quickInput.trim() || isParsing}
                onClick={() => handleSmartParse(quickInput, true)}
                className="rounded-xl bg-emerald-500/20 px-3 py-2.5 text-xs font-semibold text-emerald-200 border border-emerald-400/30 transition hover:bg-emerald-500/30 disabled:opacity-40"
              >
                Sofort speichern
              </button>
            </div>
          </div>

          {dictationMsg && (
            <div className="mt-2 flex items-center gap-2 text-xs text-amber-200">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>{dictationMsg}</span>
            </div>
          )}
        </div>

        {/* Summary Stats */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-900/60 p-3">
            <div className="text-xs text-slate-400">Offene Pendenzen</div>
            <div className="mt-0.5 font-mono-code text-lg font-bold text-amber-200">
              {openItems.length}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/60 p-3">
            <div className="text-xs text-slate-400">Prüfungen & Benotet</div>
            <div className="mt-0.5 font-mono-code text-lg font-bold text-rose-300">
              {openExamsChrono.length}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/60 p-3">
            <div className="text-xs text-slate-400">Geschätzter Zeitbedarf</div>
            <div className="mt-0.5 font-mono-code text-lg font-bold text-sky-300">
              {formatEffort(totalOpenMinutes)}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/60 p-3">
            <div className="text-xs text-slate-400">Bereits abgehakt</div>
            <div className="mt-0.5 font-mono-code text-lg font-bold text-emerald-300">
              {doneItems.length}
            </div>
          </div>
        </div>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSaveForm}
          className="space-y-4 rounded-2xl border border-amber-400/40 bg-[#121c32] p-5 shadow-lg"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-amber-100">
              {editingId ? 'Pendenz bearbeiten' : 'Neue Prüfung oder Pendenz speichern'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="text-xs text-slate-400 hover:text-white"
            >
              Abbrechen
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Titel</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="z.B. Benoteter Vortrag: Sprachvariation"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Kategorie & Art</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCategory('exam')}
                  className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    category === 'exam'
                      ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                      : 'border-slate-700 bg-slate-900 text-slate-400'
                  }`}
                >
                  Prüfung / Benotet
                </button>
                <button
                  type="button"
                  onClick={() => setCategory('task')}
                  className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    category === 'task'
                      ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-slate-900 text-slate-400'
                  }`}
                >
                  Pendenz / Abgabe
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {KIND_CHIPS.map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => {
                      setKindLabel(c.label);
                      setCategory(c.category);
                    }}
                    className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                      kindLabel === c.label
                        ? 'bg-amber-400 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Datum / Deadline</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Uhrzeit (optional)</label>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Fach</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Verknüpftes Thema</label>
              <select
                value={linkedTopicId}
                onChange={(e) => setLinkedTopicId(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              >
                <option value="">Kein direktes Thema</option>
                {allTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.number}. {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Effort Presets */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">
              Geschätzter Zeitbedarf ({formatEffort(estimatedMinutes)})
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {EFFORT_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setEstimatedMinutes(mins)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    estimatedMinutes === mins
                      ? 'bg-sky-400 text-slate-950'
                      : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-sky-400/50'
                  }`}
                >
                  {formatEffort(mins)}
                </button>
              ))}
              <input
                type="number"
                min={5}
                step={5}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value) || 30)}
                className="w-24 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white"
                title="Minuten manuell"
              />
              <span className="text-xs text-slate-400">Min.</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Notizen / Details (optional)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Was muss genau abgegeben oder mit der Gruppe vorbereitet werden?"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
          </div>

          {!editingId && (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">Teilschritte (optional)</label>
              <div className="flex gap-2">
                <input
                  value={newSubtaskInput}
                  onChange={(e) => setNewSubtaskInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newSubtaskInput.trim()) {
                      e.preventDefault();
                      setSubtaskDrafts((prev) => [...prev, newSubtaskInput.trim()]);
                      setNewSubtaskInput('');
                    }
                  }}
                  placeholder="Teilschritt hinzufügen..."
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newSubtaskInput.trim()) return;
                    setSubtaskDrafts((prev) => [...prev, newSubtaskInput.trim()]);
                    setNewSubtaskInput('');
                  }}
                  className="rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                >
                  + Schritt
                </button>
              </div>
              {subtaskDrafts.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {subtaskDrafts.map((s, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-slate-200"
                    >
                      {s}
                      <button
                        type="button"
                        onClick={() =>
                          setSubtaskDrafts((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-slate-400 hover:text-rose-300"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110"
            >
              {editingId ? 'Änderungen speichern' : 'Pendenz speichern'}
            </button>
          </div>
        </form>
      )}

      {/* Prüfungs-Radar Timeline Strip */}
      <div className="rounded-2xl border border-rose-500/25 bg-[#121a2d] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-rose-200">
            <GraduationCap className="h-5 w-5 text-rose-400" />
            <span>Prüfungs- & Benotungs-Radar</span>
          </h2>
          <span className="text-xs text-slate-400">
            Prüfungen & benotete Vorträge im chronologischen Überblick
          </span>
        </div>

        {examClusterWarning && (
          <div className="mb-3 flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>{examClusterWarning}</span>
          </div>
        )}

        {openExamsChrono.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
            Keine offenen Prüfungen oder benoteten Vorträge — trag neue Termine oben ein oder sprich sie ein.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {openExamsChrono.map((exam) => {
              const due = formatDueCountdown(exam.dueDate, exam.dueTime);
              const prio = computePendenzPriority(exam);
              const examTopic = resolveTargetTopic(exam);
              return (
                <div
                  key={exam.id}
                  onClick={() => {
                    if (examTopic) onNavigate('explorer', examTopic.id);
                    else setFilter('exams');
                  }}
                  className={`cursor-pointer rounded-xl border p-3.5 transition ${
                    due.isOverdue || prio.daysUntilDue <= 3
                      ? 'border-rose-400/50 bg-rose-500/10 hover:border-amber-400/60'
                      : 'border-slate-700/80 bg-slate-900/70 hover:border-amber-400/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider">
                    <span className="text-rose-300">{exam.kindLabel}</span>
                    <span className="rounded-md bg-slate-950/80 px-2 py-0.5 font-mono-code text-amber-200">
                      {due.text}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-sm font-bold text-white">
                    <span>{exam.title}</span>
                    {examTopic && <ArrowRight className="h-3.5 w-3.5 shrink-0 text-amber-300" />}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                    <span>
                      {exam.dueDate}
                      {exam.dueTime ? ` · ${exam.dueTime}` : ''}
                    </span>
                    <span className="flex items-center gap-1 text-sky-300">
                      <Clock className="h-3 w-3" />~{formatEffort(exam.estimatedMinutes)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Filter Tabs & Prioritized Pendenzen List */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'open', label: `Alle offenen (${openItems.length})` },
                {
                  id: 'exams',
                  label: `Prüfungen & Benotet (${openExamsChrono.length})`,
                },
                {
                  id: 'tasks',
                  label: `Abgaben & Gruppen (${openItems.length - openExamsChrono.length})`,
                },
                { id: 'done', label: `Erledigt (${doneItems.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  filter === tab.id
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'border border-slate-800 bg-[#121a2d] text-slate-300 hover:border-slate-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-400">
            Sortiert nach Dringlichkeit, Benotung & Zeitbedarf
          </span>
        </div>

        {filteredList.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 bg-[#121a2d]/50 p-8 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
            <p className="mt-2 text-sm font-semibold text-slate-200">
              {filter === 'done'
                ? 'Noch keine erledigten Pendenzen in dieser Ansicht.'
                : 'Alles erledigt! Keine offenen Einträge in diesem Filter.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredList.map(({ item, prio }) => {
              const due = formatDueCountdown(item.dueDate, item.dueTime);
              const reward = computePendenzReward(item);
              const isHighlighted = highlightedPendenzId === item.id;
              const isDone = item.status === 'done';
              const targetTopic = resolveTargetTopic(item);
              const subs = item.subtasks ?? [];
              const doneSubsCount = subs.filter((s) => s.done).length;
              const workedLabel = formatWorkedAt(item.lastWorkedAt ?? item.startedAt);

              return (
                <div
                  key={item.id}
                  id={`pendenz-card-${item.id}`}
                  className={`rounded-2xl border p-4 transition sm:p-5 ${
                    isHighlighted
                      ? 'border-amber-400 bg-amber-500/10 ring-2 ring-amber-400/50 shadow-xl shadow-amber-500/10'
                      : isDone
                      ? 'border-emerald-500/25 bg-emerald-950/15 opacity-85'
                      : prio.urgencyLevel === 'overdue'
                      ? 'border-rose-500/50 bg-[#191528]'
                      : prio.urgencyLevel === 'critical'
                      ? 'border-amber-500/40 bg-[#151e34]'
                      : 'border-slate-800 bg-[#121a2d]'
                  }`}
                >
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            item.category === 'exam'
                              ? 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
                              : 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                          }`}
                        >
                          {item.category === 'exam' ? (
                            <GraduationCap className="h-3 w-3" />
                          ) : (
                            <Users className="h-3 w-3" />
                          )}
                          {item.kindLabel}
                        </span>

                        {!isDone && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono-code text-[11px] font-bold ${
                              due.isOverdue
                                ? 'bg-rose-500 text-white'
                                : prio.daysUntilDue <= 2
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-slate-800 text-amber-200'
                            }`}
                          >
                            {due.text}
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-800/90 px-2.5 py-0.5 text-[11px] text-slate-300">
                          <Clock className="h-3 w-3 text-sky-300" />
                          ~{formatEffort(item.estimatedMinutes)}
                        </span>

                        {item.status === 'in_progress' && (
                          <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                            ● In Arbeit{workedLabel ? ` · ${workedLabel}` : ''}
                          </span>
                        )}
                      </div>

                      {targetTopic ? (
                        <button
                          type="button"
                          onClick={() => onNavigate('explorer', targetTopic.id)}
                          className="group flex items-center gap-2 text-left"
                          title={`Direkt zur Übersicht: ${targetTopic.title}`}
                        >
                          <h3
                            className={`text-base font-bold transition ${
                              isDone
                                ? 'line-through text-slate-400'
                                : 'text-white group-hover:text-amber-300'
                            }`}
                          >
                            {item.title}
                          </h3>
                          <ArrowRight className="h-4 w-4 shrink-0 text-amber-300/80 transition group-hover:translate-x-0.5 group-hover:text-amber-300" />
                        </button>
                      ) : (
                        <h3
                          className={`text-base font-bold ${
                            isDone ? 'line-through text-slate-400' : 'text-white'
                          }`}
                        >
                          {item.title}
                        </h3>
                      )}

                      {!isDone && (
                        <p className="text-xs text-amber-200/90">{prio.reason}</p>
                      )}

                      {item.notes && (
                        <p className="text-xs leading-relaxed text-slate-400">{item.notes}</p>
                      )}

                      {/* Subtasks */}
                      {(subs.length > 0 || !isDone) && (
                        <div className="space-y-1.5 pt-1">
                          {subs.length > 0 && (
                            <div className="flex items-center gap-2 pb-1">
                              <div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-800">
                                <div
                                  className="h-full rounded-full bg-emerald-400 transition-all"
                                  style={{
                                    width: `${Math.round((doneSubsCount / subs.length) * 100)}%`,
                                  }}
                                />
                              </div>
                              <span className="font-mono-code text-[11px] font-bold text-emerald-300">
                                {doneSubsCount}/{subs.length} Unterschritte
                              </span>
                            </div>
                          )}

                          {subs.map((sub) => {
                            const isActiveSub = !sub.done && item.activeSubtaskId === sub.id;
                            const subWorked = formatWorkedAt(sub.workedAt);
                            return (
                              <div
                                key={sub.id}
                                className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 transition ${
                                  isActiveSub
                                    ? 'border border-amber-400/50 bg-amber-500/10'
                                    : 'hover:bg-slate-900/60'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => togglePendenzSubtask(item.id, sub.id)}
                                  className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs text-slate-300 hover:text-white"
                                >
                                  {sub.done ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                                  ) : (
                                    <Square className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                                  )}
                                  <span className={sub.done ? 'line-through text-slate-500' : ''}>
                                    {sub.label}
                                  </span>
                                </button>
                                {!isDone && !sub.done && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPendenzActiveSubtask(item.id, isActiveSub ? null : sub.id)
                                    }
                                    className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                                      isActiveSub
                                        ? 'bg-amber-400 text-slate-950'
                                        : 'border border-slate-700 bg-slate-900 text-slate-400 hover:border-amber-400/50 hover:text-amber-200'
                                    }`}
                                  >
                                    {isActiveSub ? '● In Arbeit' : 'Daran arbeiten'}
                                  </button>
                                )}
                                {sub.done && subWorked && (
                                  <span className="shrink-0 text-[10px] text-emerald-400/80">
                                    {subWorked}
                                  </span>
                                )}
                              </div>
                            );
                          })}

                          {!isDone && (
                            <div className="flex items-center gap-1.5 pt-1">
                              <input
                                value={inlineSubtaskText[item.id] ?? ''}
                                onChange={(e) =>
                                  setInlineSubtaskText((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && inlineSubtaskText[item.id]?.trim()) {
                                    e.preventDefault();
                                    addPendenzSubtask(item.id, inlineSubtaskText[item.id]);
                                    setInlineSubtaskText((prev) => ({ ...prev, [item.id]: '' }));
                                  }
                                }}
                                placeholder="+ Teilschritt notieren..."
                                className="w-56 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1 text-[11px] text-slate-200 placeholder:text-slate-600 focus:border-amber-400/50 focus:outline-none"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-end">
                      <div className="flex flex-wrap items-center gap-2">
                        {!isDone ? (
                          <>
                            {item.status === 'todo' && (
                              <button
                                onClick={() => setPendenzStatus(item.id, 'in_progress')}
                                className="flex items-center gap-1 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
                              >
                                <Play className="h-3.5 w-3.5" />
                                <span>Anfangen</span>
                              </button>
                            )}
                            <button
                              onClick={() => setPendenzStatus(item.id, 'done')}
                              title={`Erledigt (+${reward.xp} XP, +${reward.coins} Münzen)`}
                              className="flex items-center gap-1.5 rounded-xl bg-emerald-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:brightness-110"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Erledigt</span>
                              <span className="rounded bg-slate-950/15 px-1.5 py-0.2 font-mono-code text-[10px]">
                                +{reward.xp} XP · +{reward.coins}M
                              </span>
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => setPendenzStatus(item.id, 'todo')}
                            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
                          >
                            Wieder öffnen
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {targetTopic && (
                          <button
                            onClick={() => onNavigate('explorer', targetTopic.id)}
                            className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20"
                          >
                            Übersicht: Thema {targetTopic.number} →
                          </button>
                        )}
                        <button
                          onClick={() => openEditForm(item)}
                          title="Bearbeiten"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => deletePendenz(item.id)}
                          title="Löschen"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/20 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
