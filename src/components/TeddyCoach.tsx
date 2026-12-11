import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useLearningStore } from '../store/useLearningStore';
import { teddyRespond, TeddyTurn } from '../services/geminiService';

interface TeddyCoachProps {
  initialTopicId?: string;
  onOpenSettings: () => void;
}

export const TeddyCoach: React.FC<TeddyCoachProps> = ({ initialTopicId, onOpenSettings }) => {
  const { state, allTopics, recordTopicReview } = useLearningStore();
  const [selectedTopicId, setSelectedTopicId] = useState(
    initialTopicId && allTopics.some((t) => t.id === initialTopicId)
      ? initialTopicId
      : allTopics[0]?.id ?? 'ling-01'
  );

  const topic = useMemo(
    () => allTopics.find((t) => t.id === selectedTopicId) ?? allTopics[0],
    [allTopics, selectedTopicId]
  );

  const promptObj = topic.teddyPrompts[0] ?? {
    id: 'default',
    title: topic.title,
    scenario: `Erkläre mir in deinen eigenen Worten das grosse Ganze von „${topic.title}“.`,
    keyConcepts: topic.boneStructure.map((b) => b.title),
  };

  const [history, setHistory] = useState<TeddyTurn[]>([
    {
      role: 'teddy',
      text: `Hallo! Ich bin dein Lern-Teddy. ${promptObj.scenario} Leg einfach los — so einfach, dass sogar ein Kind in der Primarschule versteht, worum es geht!`,
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [masteryEstimate, setMasteryEstimate] = useState<number | null>(null);
  const [covered, setCovered] = useState<string[]>([]);
  const [offlineChecked, setOfflineChecked] = useState<string[]>([]);
  const [isListening, setIsListening] = useState(false);
  const recRef = useRef<{ stop: () => void } | null>(null);

  const handleTopicChange = (newId: string) => {
    setSelectedTopicId(newId);
    const nextTopic = allTopics.find((t) => t.id === newId) ?? allTopics[0];
    const nextPrompt = nextTopic.teddyPrompts[0];
    setHistory([
      {
        role: 'teddy',
        text: `Neues Thema: ${nextTopic.title}! ${
          nextPrompt?.scenario ?? 'Erkläre mir in deinen eigenen Worten, wie das grosse Ganze zusammenhängt.'
        }`,
      },
    ]);
    setMasteryEstimate(null);
    setCovered([]);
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

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const explanation = inputText.trim();
    if (!explanation || loading) return;

    const nextHistory: TeddyTurn[] = [...history, { role: 'user', text: explanation }];
    setHistory(nextHistory);
    setInputText('');

    if (!state.profile.apiKey) {
      // Smart offline Feynman self-check response
      const lowered = explanation.toLowerCase();
      const matched = promptObj.keyConcepts.filter((k) =>
        k
          .toLowerCase()
          .split(/[\s,/()]+/)
          .some((w) => w.length > 3 && lowered.includes(w))
      );
      const merged = Array.from(new Set([...offlineChecked, ...matched]));
      setOfflineChecked(merged);
      const reply =
        merged.length >= Math.ceil(promptObj.keyConcepts.length / 2)
          ? `Super erklärt! Ich habe schon Kernpunkte wie ${merged.join(', ')} wiedererkannt. Prüfe in der Checkliste, ob noch ein Aspekt fehlt — oder gib für echtes KI-Feedback deinen kostenlosen Gemini API-Key ein.`
          : `Spannender Start! Kannst du mir noch an einem konkreten Beispiel erklären, wie die Konzepte (${promptObj.keyConcepts.slice(0, 2).join(' & ')}) im Alltag oder Schulzimmer zusammenspielen?`;
      setHistory([...nextHistory, { role: 'teddy', text: reply }]);
      return;
    }

    setLoading(true);
    try {
      const res = await teddyRespond(
        state.profile.apiKey,
        topic,
        promptObj.title,
        promptObj.keyConcepts,
        nextHistory,
        explanation
      );
      setHistory([...nextHistory, { role: 'teddy', text: res.reply }]);
      setMasteryEstimate(res.masteryScore);
      setCovered(res.coveredConcepts);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setHistory([
        ...nextHistory,
        {
          role: 'teddy',
          text: `Upsi, meine Gemini-Verbindung hat kurz gestockt (${msg}). Prüfe deinen API-Key in Setup & Fächer!`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteSession = () => {
    const score = masteryEstimate ?? Math.round((offlineChecked.length / Math.max(1, promptObj.keyConcepts.length)) * 100);
    const quality: 1 | 2 | 3 | 4 | 5 = score >= 80 ? 5 : score >= 55 ? 4 : 3;
    recordTopicReview(topic.id, quality, `Teddybär-Session: ${topic.title}`, 'teddy');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column: Teddy Mascot, Topic Picker & Concept Checklist */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-b from-[#1a2238] to-[#111829] p-5 text-center shadow-lg">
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
                Thema wählen
              </label>
              <select
                value={selectedTopicId}
                onChange={(e) => handleTopicChange(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
              >
                {allTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.number}. {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Key Concepts Checklist */}
          <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Kernkonzepte im Blick
              </span>
              {masteryEstimate !== null && (
                <span className="font-mono-code text-xs font-bold text-emerald-300">
                  KI-Check: {masteryEstimate}%
                </span>
              )}
            </div>
            <div className="space-y-2">
              {promptObj.keyConcepts.map((kc) => {
                const isHit =
                  covered.some((c) => c.toLowerCase().includes(kc.toLowerCase().slice(0, 6))) ||
                  offlineChecked.includes(kc);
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
                    <span>{kc}</span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={handleCompleteSession}
              className="mt-4 w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-2.5 text-xs font-bold text-slate-950 transition hover:brightness-110"
            >
              Erklärung abschliessen & XP sichern
            </button>
          </div>
        </div>

        {/* Right 2 Columns: Dialogue */}
        <div className="flex h-[600px] flex-col rounded-2xl border border-slate-800 bg-[#111829] shadow-xl lg:col-span-2">
          {!state.profile.apiKey && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
              <span>
                Offline-Checklisten-Modus aktiv. Mit einem kostenlosen Gemini API-Key stellt dir der Teddy live sokratische Nachfragen!
              </span>
              <button
                onClick={onOpenSettings}
                className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950"
              >
                API-Key einfügen
              </button>
            </div>
          )}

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
                    <span>{turn.role === 'user' ? 'Du (Lehrperson)' : 'Lern-Teddy'}</span>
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
            {loading && (
              <div className="flex items-center gap-2 text-xs text-amber-300">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Teddy denkt über deine Erklärung nach...</span>
              </div>
            )}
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
              disabled={!inputText.trim() || loading}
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
