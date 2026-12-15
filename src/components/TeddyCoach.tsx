import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ExternalLink,
  Headphones,
  Mic,
  MicOff,
  Send,
  Settings,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  buildTeddyPrompt,
  launchWithPrompt,
  resolveGeminiChatUrl,
  resolveNotebookUrl,
} from '../services/geminiBridge';
import { useLearningStore } from '../store/useLearningStore';
import { FocusRealm } from '../types/learning';

interface TeddyTurn {
  role: 'user' | 'teddy';
  text: string;
}

interface TeddyCoachProps {
  initialTopicId?: string;
  focusRealm?: FocusRealm;
  onOpenSettings: () => void;
}

export const TeddyCoach: React.FC<TeddyCoachProps> = ({
  initialTopicId,
  focusRealm = 'both',
  onOpenSettings,
}) => {
  const { state, allTopics, recordTopicReview, reviewBibleVerse, awardXp } = useLearningStore();

  const defaultSelection = useMemo(() => {
    if (focusRealm === 'personal') {
      if (state.bibleVerses[0]) return `verse:${state.bibleVerses[0].id}`;
      if (state.books[0]) return `book:${state.books[0].id}`;
    }
    if (initialTopicId && allTopics.some((t) => t.id === initialTopicId)) {
      return initialTopicId;
    }
    return allTopics[0]?.id ?? 'ling-01';
  }, [focusRealm, initialTopicId, allTopics, state.bibleVerses, state.books]);

  const [selectedId, setSelectedId] = useState(defaultSelection);

  useEffect(() => {
    if (focusRealm === 'personal' && !selectedId.startsWith('verse:') && !selectedId.startsWith('book:')) {
      if (state.bibleVerses[0]) setSelectedId(`verse:${state.bibleVerses[0].id}`);
      else if (state.books[0]) setSelectedId(`book:${state.books[0].id}`);
    } else if (focusRealm === 'study' && (selectedId.startsWith('verse:') || selectedId.startsWith('book:'))) {
      setSelectedId(allTopics[0]?.id ?? 'ling-01');
    }
  }, [focusRealm, selectedId, state.bibleVerses, state.books, allTopics]);

  const resolvedItem = useMemo(() => {
    if (selectedId.startsWith('verse:')) {
      const id = selectedId.slice('verse:'.length);
      const verse = state.bibleVerses.find((v) => v.id === id) ?? state.bibleVerses[0];
      if (verse) {
        return {
          kind: 'bible' as const,
          id: verse.id,
          title: `Bibelvers: ${verse.reference}`,
          scenario: `Erkläre mir ${verse.reference} („${verse.theme}“) in deinen eigenen Worten — und was der Vers für deinen Alltag bedeutet!`,
          keyConcepts:
            verse.chunks.length > 0 ? verse.chunks : [verse.reference, verse.theme, verse.text],
          topic: undefined,
        };
      }
    }
    if (selectedId.startsWith('book:')) {
      const id = selectedId.slice('book:'.length);
      const book = state.books.find((b) => b.id === id) ?? state.books[0];
      if (book) {
        return {
          kind: 'book' as const,
          id: book.id,
          title: `Buch: ${book.title}`,
          scenario: `Erkläre mir die Kernaussage von „${book.title}“ (${book.author}) so einfach, als würdest du es einer Freundin beim Kaffee erzählen!`,
          keyConcepts:
            book.facts.length > 0 ? book.facts.map((f) => f.text) : [book.bigPicture],
          topic: undefined,
        };
      }
    }
    const topic = allTopics.find((t) => t.id === selectedId) ?? allTopics[0];
    const tp = topic.teddyPrompts[0];
    return {
      kind: 'study' as const,
      id: topic.id,
      title: topic.title,
      scenario:
        tp?.scenario ?? `Erkläre mir in deinen eigenen Worten das grosse Ganze von „${topic.title}“.`,
      keyConcepts: tp?.keyConcepts ?? topic.boneStructure.map((b) => b.title),
      topic,
    };
  }, [selectedId, state.bibleVerses, state.books, allTopics]);

  const [history, setHistory] = useState<TeddyTurn[]>([
    {
      role: 'teddy',
      text: `Hallo! Ich bin dein Lern-Teddy. ${resolvedItem.scenario} Leg einfach los — klar und in eigenen Worten!`,
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [offlineChecked, setOfflineChecked] = useState<string[]>([]);
  const [copiedTarget, setCopiedTarget] = useState<'chat' | 'notebook' | null>(null);
  const [isListening, setIsListening] = useState(false);
  const recRef = useRef<{ stop: () => void } | null>(null);

  const handleTopicChange = (newId: string) => {
    setSelectedId(newId);
    let nextTitle = '';
    let nextScenario = 'Erkläre mir in deinen eigenen Worten, wie das grosse Ganze zusammenhängt.';
    if (newId.startsWith('verse:')) {
      const v = state.bibleVerses.find((x) => x.id === newId.slice(6));
      if (v) {
        nextTitle = v.reference;
        nextScenario = `Erkläre mir ${v.reference} (${v.theme}) in deinen eigenen Worten und was er dir persönlich sagt.`;
      }
    } else if (newId.startsWith('book:')) {
      const b = state.books.find((x) => x.id === newId.slice(5));
      if (b) {
        nextTitle = b.title;
        nextScenario = `Erkläre mir die wichtigste Erkenntnis aus „${b.title}“ ganz einfach!`;
      }
    } else {
      const t = allTopics.find((x) => x.id === newId) ?? allTopics[0];
      nextTitle = t.title;
      nextScenario = t.teddyPrompts[0]?.scenario ?? nextScenario;
    }

    setHistory([
      {
        role: 'teddy',
        text: `Neues Thema: ${nextTitle}! ${nextScenario}`,
      },
    ]);
    setOfflineChecked([]);
  };

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = 'de-CH';
    utt.rate = 1.02;
    window.speechSynthesis.speak(utt);
  };

  const toggleVoiceInput = () => {
    if (isListening) {
      recRef.current?.stop();
      setIsListening(false);
      return;
    }
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      alert('Spracheingabe wird in diesem Browser leider nicht unterstützt (Chrome/Edge empfohlen).');
      return;
    }

    const rec = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    };
    rec.lang = 'de-CH';
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const txt = ev.results[0]?.[0]?.transcript || '';
      setInputText((prev) => (prev ? `${prev} ${txt}` : txt));
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleLaunchLiveTeddy = (target: 'chat' | 'notebook') => {
    const userDraft =
      inputText.trim() ||
      history
        .filter((h) => h.role === 'user')
        .map((h) => h.text)
        .join('\n');

    const fallbackTopic = resolvedItem.topic ?? allTopics[0];
    const prompt = resolvedItem.topic
      ? buildTeddyPrompt(
          state,
          resolvedItem.topic,
          resolvedItem.title,
          resolvedItem.keyConcepts,
          userDraft
        )
      : `Feynman-/Teddybär-Erklärung zu "${resolvedItem.title}":\n${resolvedItem.scenario}\nKernpunkte: ${resolvedItem.keyConcepts.join(' | ')}\nMeine Erklärung bisher: ${userDraft || '(noch leer — stelle mir bitte eine einfache Einstiegsfrage!)'}`;

    const url =
      target === 'chat'
        ? resolveGeminiChatUrl(state.profile.geminiLinks)
        : resolveNotebookUrl(state.profile.geminiLinks, fallbackTopic.subjectId);
    void launchWithPrompt(prompt, url);
    setCopiedTarget(target);
    window.setTimeout(() => setCopiedTarget((prev) => (prev === target ? null : prev)), 2200);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const explanation = inputText.trim();
    if (!explanation) return;

    const nextHistory: TeddyTurn[] = [...history, { role: 'user', text: explanation }];
    setHistory(nextHistory);
    setInputText('');

    const lowered = explanation.toLowerCase();
    const matched = resolvedItem.keyConcepts.filter((k) =>
      k
        .toLowerCase()
        .split(/[\s,/()]+/)
        .some((w) => w.length > 3 && lowered.includes(w))
    );
    const merged = Array.from(new Set([...offlineChecked, ...matched]));
    setOfflineChecked(merged);
    const missing = resolvedItem.keyConcepts.filter((k) => !merged.includes(k));
    const reply =
      merged.length >= Math.ceil(resolvedItem.keyConcepts.length / 2)
        ? `Stark erklärt! Kernpunkte sind schon drin.${
            missing.length > 0 ? ` Wie passt jetzt noch „${missing[0]}“ da hinein?` : ' Klicke links auf Abschliessen oder starte oben den Live-Teddy in Gemini!'
          }`
        : `Spannender Start! Kannst du mir noch an einem konkreten Alltagsbeispiel erklären, wie das zusammenhängt?`;
    setHistory([...nextHistory, { role: 'teddy', text: reply }]);
  };

  const handleCompleteSession = () => {
    const hasUserExplanation = history.some((m) => m.role === 'user');
    if (!hasUserExplanation) {
      setHistory((prev) => [
        ...prev,
        {
          role: 'teddy',
          text: 'Erkläre mir zuerst kurz in eigenen Worten, worum es geht — danach haken wir die Session gemeinsam ab!',
        },
      ]);
      return;
    }
    const score = Math.round(
      (offlineChecked.length / Math.max(1, resolvedItem.keyConcepts.length)) * 100
    );
    const quality: 1 | 2 | 3 | 4 | 5 = score >= 80 ? 5 : score >= 55 ? 4 : 3;

    if (resolvedItem.kind === 'bible') {
      reviewBibleVerse(resolvedItem.id, quality);
    } else if (resolvedItem.kind === 'book') {
      awardXp(16, `Teddybär-Erklärung: ${resolvedItem.title}`, 'book');
    } else {
      recordTopicReview(
        resolvedItem.id,
        quality,
        `Teddybär-Session: ${resolvedItem.title}`,
        'teddy'
      );
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column: Teddy Mascot, Topic Picker & Concept Checklist */}
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl border border-amber-500/30 p-5 text-center shadow-lg">
            {/* Cute Illustrated SVG Teddy */}
            <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border border-amber-400/30 bg-amber-500/10">
              <svg viewBox="0 0 120 120" className="h-24 w-24 animate-float-gentle">
                <circle cx="32" cy="34" r="16" fill="#b47b48" />
                <circle cx="32" cy="34" r="9" fill="#e2b488" />
                <circle cx="88" cy="34" r="16" fill="#b47b48" />
                <circle cx="88" cy="34" r="9" fill="#e2b488" />
                <circle cx="60" cy="64" r="34" fill="#c68b59" />
                <ellipse cx="60" cy="74" rx="16" ry="13" fill="#f0cfa9" />
                <circle cx="46" cy="56" r="4.5" fill="#1e293b" />
                <circle cx="74" cy="56" r="4.5" fill="#1e293b" />
                <circle cx="47.5" cy="54.5" r="1.4" fill="#ffffff" />
                <circle cx="75.5" cy="54.5" r="1.4" fill="#ffffff" />
                <ellipse cx="60" cy="69" rx="6" ry="4" fill="#3b2314" />
                <path d="M53 77 Q60 83 67 77" stroke="#3b2314" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </svg>
            </div>
            <h1 className="mt-3 font-display text-xl font-bold text-amber-100">
              Teddybär-Modus
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Feynman-Prinzip: Wenn du es mir einfach erklären kannst, hast du es wirklich durchdrungen!
            </p>

            <div className="mt-4 text-left">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Thema, Bibelvers oder Buch wählen
              </label>
              <select
                value={selectedId}
                onChange={(e) => handleTopicChange(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
              >
                {focusRealm !== 'personal' && (
                  <optgroup label="Studium · Themen">
                    {allTopics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.number}. {t.title}
                      </option>
                    ))}
                  </optgroup>
                )}
                {focusRealm !== 'study' && state.bibleVerses.length > 0 && (
                  <optgroup label="Bibelverse">
                    {state.bibleVerses.map((v) => (
                      <option key={v.id} value={`verse:${v.id}`}>
                        Vers: {v.reference} ({v.theme})
                      </option>
                    ))}
                  </optgroup>
                )}
                {focusRealm !== 'study' && state.books.length > 0 && (
                  <optgroup label="Bücher & Notizen">
                    {state.books.map((b) => (
                      <option key={b.id} value={`book:${b.id}`}>
                        Buch: {b.title}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
          </div>

          {/* Key Concepts Checklist */}
          <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Kernpunkte im Blick
              </span>
              <span className="font-mono-code text-xs font-bold text-emerald-300">
                {offlineChecked.length}/{resolvedItem.keyConcepts.length}
              </span>
            </div>
            <div className="space-y-2">
              {resolvedItem.keyConcepts.map((kc) => {
                const isHit = offlineChecked.includes(kc);
                return (
                  <button
                    key={kc}
                    onClick={() =>
                      setOfflineChecked((prev) =>
                        prev.includes(kc) ? prev.filter((x) => x !== kc) : [...prev, kc]
                      )
                    }
                    className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                      isHit
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                        : 'border-slate-800 bg-slate-900/60 text-slate-300'
                    }`}
                  >
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${isHit ? 'text-emerald-400' : 'text-slate-600'}`}
                    />
                    <span className="line-clamp-2">{kc}</span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={handleCompleteSession}
              className="mt-4 w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-2.5 text-xs font-bold text-slate-950 transition hover:brightness-110"
            >
              Erklärung abschliessen &amp; XP sichern
            </button>
          </div>
        </div>

        {/* Right 2 Columns: Dialogue + Live Gemini Bridge */}
        <div className="flex h-[620px] flex-col rounded-2xl border border-slate-800 bg-[#111829] shadow-xl lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/20 bg-emerald-950/25 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 font-semibold text-emerald-200">
              <Headphones className="h-4 w-4 text-emerald-300" />
              <span>Live-Teddy in Gemini (ohne API-Limit)</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleLaunchLiveTeddy('chat')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-1 text-[11px] font-bold text-slate-950 hover:bg-emerald-300"
              >
                {copiedTarget === 'chat' ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Headphones className="h-3 w-3" />
                )}
                <span>
                  {copiedTarget === 'chat'
                    ? 'Prompt kopiert!'
                    : 'Prompt kopieren & Gemini-Chat/Live öffnen'}
                </span>
                <ExternalLink className="h-3 w-3" />
              </button>
              {resolvedItem.kind === 'study' && (
                <button
                  type="button"
                  onClick={() => handleLaunchLiveTeddy('notebook')}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
                >
                  {copiedTarget === 'notebook' ? (
                    <Check className="h-3 w-3 text-emerald-300" />
                  ) : (
                    <BookOpen className="h-3 w-3" />
                  )}
                  <span>{copiedTarget === 'notebook' ? 'Kopiert!' : 'Im Gemini Notebook erklären'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenSettings}
                title="Gemini-Links anpassen"
                className="rounded-lg border border-slate-700 bg-slate-900 p-1 text-slate-400 hover:text-amber-300"
              >
                <Settings className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
            {history.map((turn, idx) => (
              <div
                key={idx}
                className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    turn.role === 'user'
                      ? 'bg-amber-500/20 text-amber-50 border border-amber-400/30'
                      : 'bg-slate-800/90 text-slate-100 border border-slate-700/80'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-3 text-[11px] font-semibold text-slate-400">
                    <span>{turn.role === 'user' ? 'Du' : 'Lern-Teddy'}</span>
                    {turn.role === 'teddy' && (
                      <button
                        onClick={() => speakText(turn.text)}
                        className="text-slate-400 hover:text-amber-300"
                        title="Vorlesen"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p>{turn.text}</p>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="flex items-end gap-2 border-t border-slate-800 bg-[#0d1321] p-3"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              title={isListening ? 'Aufnahme stoppen' : 'Einsprechen (Mikrofon)'}
              className={`rounded-xl border p-3 transition ${
                isListening
                  ? 'border-rose-400 bg-rose-500/20 text-rose-300 animate-pulse'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(e);
                }
              }}
              rows={2}
              placeholder="Erkläre dem Teddybär das Thema frei in deinen Worten (Enter zum Senden)..."
              className="flex-1 resize-none rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />

            <button
              type="submit"
              disabled={!inputText.trim()}
              className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-3 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-40"
            >
              <Sparkles className="h-4 w-4" />
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
