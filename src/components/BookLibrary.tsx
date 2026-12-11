import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  Headphones,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useLearningStore } from '../store/useLearningStore';
import {
  downloadMarkdownFile,
  exportBookToObsidianMarkdown,
  parseObsidianMarkdown,
} from '../utils/obsidian';

interface BookLibraryProps {
  initialBookId?: string;
  onOpenVoiceBooks: () => void;
}

export const BookLibrary: React.FC<BookLibraryProps> = ({
  initialBookId,
  onOpenVoiceBooks,
}) => {
  const { state, addBook, toggleBookFact, addBookFact, deleteBook, awardXp } = useLearningStore();
  const [selectedId, setSelectedId] = useState(initialBookId || state.books[0]?.id || '');

  useEffect(() => {
    if (initialBookId) {
      setSelectedId(initialBookId);
    }
  }, [initialBookId]);
  const [showAddBook, setShowAddBook] = useState(false);
  const [quizMode, setQuizMode] = useState(false);
  const [quizReveal, setQuizReveal] = useState<Record<string, boolean>>({});
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Add Book form
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('Sachbuch / Pädagogik');
  const [bigPicture, setBigPicture] = useState('');
  const [fact1, setFact1] = useState('');

  // Quick Add Fact
  const [newFactText, setNewFactText] = useState('');
  const [newFactWhy, setNewFactWhy] = useState('');

  const activeBook = useMemo(
    () => state.books.find((b) => b.id === selectedId) ?? state.books[0],
    [state.books, selectedId]
  );

  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addBook({
      title: title.trim(),
      author: author.trim() || 'Unbekannt',
      category: category.trim(),
      bigPicture: bigPicture.trim() || 'Kernaussage folgt...',
      facts: fact1.trim()
        ? [{ id: `f-${Date.now()}`, text: fact1.trim(), whyItMatters: 'Wichtiger Buch-Fact', mastered: false }]
        : [],
      curveballs: [],
      tags: ['buch'],
    });
    setTitle('');
    setAuthor('');
    setBigPicture('');
    setFact1('');
    setShowAddBook(false);
  };

  const handleAddFact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBook || !newFactText.trim()) return;
    addBookFact(
      activeBook.id,
      newFactText.trim(),
      newFactWhy.trim() || 'Für Praxis & Verständnis'
    );
    awardXp(10, `Buch-Fact ergänzt: ${activeBook.title}`, 'book');
    setNewFactText('');
    setNewFactWhy('');
  };

  const handleObsidianUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseObsidianMarkdown(file.name, text);
    addBook({
      title: parsed.title,
      author: parsed.author,
      category: 'Obsidian-Import',
      bigPicture: parsed.bigPicture,
      facts: parsed.facts.map((f, idx) => ({
        id: `obs-${Date.now()}-${idx}`,
        text: f.text,
        whyItMatters: f.whyItMatters,
        mastered: false,
      })),
      curveballs: [],
      tags: parsed.tags,
    });
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-[#121a2d] p-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <BookOpen className="h-4 w-4" />
            <span>Wissensarchiv</span>
          </div>
          <h1 className="mt-0.5 font-display text-2xl font-bold text-white">
            Bibliothek der Bücher & Obsidian-Notizen
          </h1>
          <p className="text-xs text-slate-400">
            Halte zu jedem Buch das grosse Ganze + zentrale Facts fest, lasse sie dich abfragen und tausche .md-Notizen mit Obsidian aus.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".md,.txt"
            onChange={handleObsidianUpload}
            className="hidden"
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-purple-500/15 px-3.5 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-500/25"
          >
            <Upload className="h-4 w-4" />
            <span>Obsidian .md importieren</span>
          </button>

          <button
            onClick={onOpenVoiceBooks}
            className="flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
          >
            <Headphones className="h-4 w-4" />
            <span>Bücher abfragen</span>
          </button>

          <button
            onClick={() => setShowAddBook((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
          >
            <Plus className="h-4 w-4" />
            <span>Neues Buch</span>
          </button>
        </div>
      </div>

      {showAddBook && (
        <form
          onSubmit={handleAddBook}
          className="space-y-3 rounded-2xl border border-amber-400/40 bg-[#152036] p-5"
        >
          <div className="text-sm font-bold text-amber-200">Neues Buch oder Notiz-Sammlung</div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Buchtitel"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
            <input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Autor:in"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Kategorie"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
          </div>
          <textarea
            value={bigPicture}
            onChange={(e) => setBigPicture(e.target.value)}
            rows={2}
            placeholder="Das grosse Ganze: Worum geht es im Kern und warum lohnt es sich?"
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
          />
          <input
            value={fact1}
            onChange={(e) => setFact1(e.target.value)}
            placeholder="Erster wichtiger Fact / Takeaway (optional)"
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddBook(false)}
              className="px-3 py-1.5 text-xs text-slate-400"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950"
            >
              Buch speichern (+30 XP)
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Book List */}
        <div className="space-y-2.5">
          {state.books.map((b) => {
            const active = activeBook?.id === b.id;
            const masteredCount = b.facts.filter((f) => f.mastered).length;
            return (
              <div
                key={b.id}
                className={`group flex items-start justify-between rounded-xl border p-3.5 transition ${
                  active
                    ? 'border-amber-400/60 bg-[#18243c]'
                    : 'border-slate-800 bg-[#111829] hover:border-slate-700'
                }`}
              >
                <button
                  onClick={() => {
                    setSelectedId(b.id);
                    setQuizMode(false);
                    setQuizReveal({});
                  }}
                  className="flex-1 text-left"
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300/80">
                    {b.category}
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-white">{b.title}</div>
                  <div className="text-xs text-slate-400">{b.author}</div>
                  <div className="mt-1.5 font-mono-code text-[11px] text-emerald-300">
                    {masteredCount}/{b.facts.length} Facts verankert
                  </div>
                </button>
                <button
                  onClick={() => deleteBook(b.id)}
                  title="Buch löschen"
                  className="ml-2 rounded p-1 text-slate-600 opacity-0 transition hover:text-rose-400 group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Active Book Detail */}
        {activeBook && (
          <div className="space-y-5 rounded-2xl border border-slate-800 bg-[#121a2d] p-6 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  {activeBook.category}
                </span>
                <h2 className="mt-0.5 font-display text-2xl font-bold text-white">
                  {activeBook.title}
                </h2>
                <p className="text-xs text-slate-400">von {activeBook.author}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    downloadMarkdownFile(
                      `${activeBook.title.replace(/[^\wäöüÄÖÜ-]+/g, '_')}.md`,
                      exportBookToObsidianMarkdown(activeBook)
                    )
                  }
                  className="flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-purple-500/15 px-3 py-1.5 text-xs font-semibold text-purple-200 hover:bg-purple-500/25"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Obsidian .md</span>
                </button>

                <button
                  onClick={() => {
                    setQuizMode((q) => !q);
                    setQuizReveal({});
                  }}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                    quizMode
                      ? 'bg-emerald-400 text-slate-950'
                      : 'border border-amber-400/40 bg-amber-500/15 text-amber-200'
                  }`}
                >
                  {quizMode ? 'Zurück zur Übersicht' : 'Facts-Quiz starten'}
                </button>
              </div>
            </div>

            {/* Big Picture */}
            <div className="rounded-xl border border-amber-500/25 bg-[#0f172a]/90 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Das grosse Ganze
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                {activeBook.bigPicture}
              </p>
            </div>

            {/* Facts List or Self-Quiz */}
            <div className="space-y-3">
              <h3 className="font-display text-base font-bold text-amber-100">
                {quizMode ? 'Aktiver Abruf: Erinnerst du dich an diese Facts?' : 'Zentrale Buch-Facts'}
              </h3>

              {activeBook.facts.map((fact) => {
                const revealed = !quizMode || Boolean(quizReveal[fact.id]);
                return (
                  <div
                    key={fact.id}
                    className={`rounded-xl border p-4 transition ${
                      fact.mastered
                        ? 'border-emerald-500/35 bg-emerald-950/20'
                        : 'border-slate-800 bg-slate-900/70'
                    }`}
                  >
                    {revealed ? (
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium text-white">{fact.text}</p>
                          <p className="mt-1 text-xs text-emerald-300/90">
                            Relevanz: {fact.whyItMatters}
                          </p>
                        </div>
                        <button
                          onClick={() => toggleBookFact(activeBook.id, fact.id)}
                          className="shrink-0 rounded-lg p-1 text-slate-400 hover:text-emerald-300"
                          title="Als verankert markieren"
                        >
                          <CheckCircle2
                            className={`h-5 w-5 ${
                              fact.mastered ? 'text-emerald-400' : 'text-slate-600'
                            }`}
                          />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-xs text-slate-300">
                          <strong>Hinweis (Wozu wichtig?):</strong> {fact.whyItMatters}
                        </div>
                        <button
                          onClick={() =>
                            setQuizReveal((prev) => ({ ...prev, [fact.id]: true }))
                          }
                          className="shrink-0 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950"
                        >
                          Fact aufdecken
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Add Fact Form */}
              {!quizMode && (
                <form
                  onSubmit={handleAddFact}
                  className="grid gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-900/40 p-3 sm:grid-cols-5"
                >
                  <input
                    value={newFactText}
                    onChange={(e) => setNewFactText(e.target.value)}
                    placeholder="Neuen Buch-Fact notieren..."
                    className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white sm:col-span-2"
                  />
                  <input
                    value={newFactWhy}
                    onChange={(e) => setNewFactWhy(e.target.value)}
                    placeholder="Warum wichtig?"
                    className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white sm:col-span-2"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-amber-400 hover:text-slate-950"
                  >
                    + Fact (+10 XP)
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
