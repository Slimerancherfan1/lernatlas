import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Headphones,
  Mic,
  PhoneOff,
  Radio,
  Send,
  Settings,
  Volume2,
  X,
} from 'lucide-react';
import { useLearningStore } from '../store/useLearningStore';
import {
  GeminiLiveCoachController,
  LiveFocusMode,
  LiveReviewEvent,
  LiveTranscriptLine,
} from '../services/geminiLiveService';
import { computeDailyMission } from '../utils/spacedRepetition';

interface VoiceCoachModalProps {
  initialFocus?: LiveFocusMode;
  onClose: () => void;
  onOpenSettings: () => void;
}

export const VoiceCoachModal: React.FC<VoiceCoachModalProps> = ({
  initialFocus = 'auto',
  onClose,
  onOpenSettings,
}) => {
  const {
    state,
    allTopics,
    recordTopicReview,
    reviewBibleVerse,
    awardXp,
    addPendenz,
    setPendenzStatus,
  } = useLearningStore();
  const [focus, setFocus] = useState<LiveFocusMode>(initialFocus);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'disconnected' | 'error'>('idle');
  const [statusMsg, setStatusMsg] = useState('Bereit für deine Kopfhörer-Session.');
  const [transcripts, setTranscripts] = useState<LiveTranscriptLine[]>([]);
  const [reviews, setReviews] = useState<LiveReviewEvent[]>([]);
  const [pendenzLogs, setPendenzLogs] = useState<string[]>([]);
  const [quickText, setQuickText] = useState('');
  const controllerRef = useRef<GeminiLiveCoachController | null>(null);

  const mission = computeDailyMission(state, allTopics);

  useEffect(() => {
    return () => {
      controllerRef.current?.stop();
    };
  }, []);

  const handleStartLive = async () => {
    if (!state.profile.apiKey) {
      // Demo Web Speech Briefing when no API key is configured yet
      const demoLine = `Hey! Ich sehe deinen aktuellen Stand. ${mission.headline}. ${mission.reason} Bereit? Erklär mir in eigenen Worten die Grundidee!`;
      setStatus('connected');
      setStatusMsg('Offline-Demo aktiv (Web Speech)');
      setTranscripts((prev) => [
        ...prev,
        { id: `demo-${Date.now()}`, speaker: 'gemini', text: demoLine },
      ]);
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(demoLine);
        u.lang = 'de-CH';
        window.speechSynthesis.speak(u);
      }
      return;
    }

    controllerRef.current?.stop();
    const ctrl = new GeminiLiveCoachController();
    controllerRef.current = ctrl;
    setTranscripts([]);
    setReviews([]);
    setPendenzLogs([]);

    await ctrl.start(state.profile.apiKey, state, allTopics, focus, {
      onStatus: (st, detail) => {
        setStatus(st);
        if (detail) setStatusMsg(detail);
      },
      onTranscript: (line) => {
        setTranscripts((prev) => [...prev.slice(-30), line]);
      },
      onReviewLogged: (ev) => {
        setReviews((prev) => [ev, ...prev]);
        if (ev.itemType === 'topic') {
          recordTopicReview(ev.itemId, ev.quality, `Audio-Coach: ${ev.summary}`, 'voice');
        } else if (ev.itemType === 'bible') {
          reviewBibleVerse(ev.itemId, ev.quality);
        } else {
          awardXp(30, `Audio-Coach Buch: ${ev.summary}`, 'voice');
        }
      },
      onPendenzAdded: (ev) => {
        addPendenz({
          title: ev.title,
          category: ev.category,
          kindLabel: ev.kindLabel,
          dueDate: ev.dueDate,
          dueTime: ev.dueTime,
          estimatedMinutes: ev.estimatedMinutes,
          subjectId: 'ph-nms',
          notes: ev.notes,
        });
        setPendenzLogs((prev) => [`Neu erfasst: ${ev.title} (${ev.dueDate})`, ...prev]);
      },
      onPendenzCompleted: ({ pendenzIdOrTitle }) => {
        const needle = pendenzIdOrTitle.toLowerCase();
        const openList = (state.pendenzen ?? []).filter((p) => p.status !== 'done');
        const match =
          openList.find((p) => p.id === pendenzIdOrTitle) ??
          openList.find((p) => p.title.toLowerCase().includes(needle) || needle.includes(p.title.toLowerCase()));
        if (match) {
          setPendenzStatus(match.id, 'done');
          setPendenzLogs((prev) => [`Abgehakt: ${match.title}`, ...prev]);
        }
      },
    });
  };

  const handleStop = () => {
    controllerRef.current?.stop();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setStatus('idle');
    setStatusMsg('Session beendet.');
  };

  const handleSendQuickText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    setTranscripts((prev) => [
      ...prev,
      { id: `txt-${Date.now()}`, speaker: 'user', text: quickText.trim() },
    ]);
    controllerRef.current?.sendTextMessage(quickText.trim());
    setQuickText('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-emerald-400/35 bg-[#0e172a] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Unterwegs-Audio-Coach (Gemini 4 Live)
              </h2>
              <p className="text-xs text-slate-400">
                Sprich direkt per Kopfhörer — Gemini kennt deinen Lernstand & Spaced Repetition.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              handleStop();
              onClose();
            }}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* No API Key Notice */}
        {!state.profile.apiKey && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/25 bg-amber-500/10 px-5 py-2.5 text-xs text-amber-200">
            <span>
              Für echtes bidirektionales Voice-Streaming (Gemini 4 Live) braucht es deinen kostenlosen API-Key.
            </span>
            <button
              onClick={() => {
                handleStop();
                onClose();
                onOpenSettings();
              }}
              className="flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950"
            >
              <Settings className="h-3 w-3" />
              <span>Key einfügen</span>
            </button>
          </div>
        )}

        {/* Focus Selector & Live Orb */}
        <div className="space-y-4 overflow-y-auto p-5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'auto', label: 'Automatisches Briefing' },
                { id: 'pendenzen', label: 'Prüfungen & Pendenzen' },
                { id: 'linguistik', label: 'Nur Deutsch Linguistik' },
                { id: 'bible', label: 'Bibelverse abfragen' },
                { id: 'books', label: 'Bücher & Facts' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setFocus(opt.id)}
                disabled={status === 'connected' || status === 'connecting'}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  focus === opt.id
                    ? 'bg-emerald-400 text-slate-950'
                    : 'border border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                } disabled:opacity-60`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Pulsing Voice Orb */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800 bg-[#09101d] py-6">
            <div className="relative flex h-24 w-24 items-center justify-center">
              {status === 'connected' && (
                <span className="animate-pulse-ring absolute inset-0 rounded-full border-2 border-emerald-400/70" />
              )}
              <button
                onClick={status === 'connected' ? handleStop : handleStartLive}
                className={`relative z-10 flex h-20 w-20 items-center justify-center rounded-full shadow-xl transition ${
                  status === 'connected'
                    ? 'bg-gradient-to-br from-rose-500 to-orange-500 text-white'
                    : 'bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 hover:scale-105'
                }`}
              >
                {status === 'connected' ? (
                  <PhoneOff className="h-7 w-7" />
                ) : (
                  <Mic className="h-7 w-7" />
                )}
              </button>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-200">
              <Radio className={`h-3.5 w-3.5 ${status === 'connected' ? 'animate-pulse text-emerald-400' : 'text-slate-500'}`} />
              <span>{statusMsg}</span>
            </div>
          </div>

          {/* Logged Mastery & Pendenzen Updates */}
          {(reviews.length > 0 || pendenzLogs.length > 0) && (
            <div className="space-y-1.5">
              {pendenzLogs.map((msg, i) => (
                <div
                  key={`pl-${i}`}
                  className="flex items-center justify-between rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
                >
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-amber-300" />
                    {msg}
                  </span>
                </div>
              ))}
              {reviews.map((r, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200"
                >
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    Fortschritt gespeichert: {r.summary}
                  </span>
                  <span className="font-mono-code font-bold">{r.quality}/5</span>
                </div>
              ))}
            </div>
          )}

          {/* Live Transcript */}
          <div className="max-h-52 space-y-2 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
            {transcripts.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-500">
                <Volume2 className="h-4 w-4" />
                <span>
                  Tippe auf das Mikrofon — Gemini startet sofort mit deinem Stand ({mission.headline}).
                </span>
              </div>
            ) : (
              transcripts.map((t) => (
                <div
                  key={t.id}
                  className={`text-xs leading-relaxed ${
                    t.speaker === 'user' ? 'text-amber-200' : 'text-emerald-200'
                  }`}
                >
                  <strong className="uppercase">{t.speaker === 'user' ? 'Du: ' : 'Gemini: '}</strong>
                  {t.text}
                </div>
              ))
            )}
          </div>

          {/* Optional Text Fallback Input during Live Session */}
          {status === 'connected' && state.profile.apiKey && (
            <form onSubmit={handleSendQuickText} className="flex gap-2">
              <input
                value={quickText}
                onChange={(e) => setQuickText(e.target.value)}
                placeholder="Oder still eine kurze Textantwort senden (z.B. im Zug)..."
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-400 px-3 py-2 text-xs font-bold text-slate-950"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
