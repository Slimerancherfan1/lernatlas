import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Headphones,
  Mic,
  MicOff,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import { parsePendenzWithGemini } from '../services/geminiService';
import { LiveFocusMode } from '../services/geminiLiveService';
import { useLearningStore } from '../store/useLearningStore';
import { ActiveView } from '../types/learning';
import {
  buildExploreQueue,
  buildStudyQueue,
  GuideStep,
  parseSpokenPendenzLocal,
  toLocalDateKey,
} from '../utils/companionGuide';
import { soundFx } from '../utils/sounds';
import { isSpeechRecognitionSupported, startGermanDictation } from '../utils/speechInput';

interface CompanionDockProps {
  onNavigateToStep: (step: GuideStep) => void;
  onNavigateDirect: (view: ActiveView, topicId?: string) => void;
  onOpenVoice: (focus: LiveFocusMode) => void;
}

const FoxSvg: React.FC<{ className?: string }> = ({ className = 'h-9 w-9' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    {/* Ears */}
    <path d="M12 28 L14 8 L28 20 Z" fill="#f97316" />
    <path d="M15 24 L16 12 L25 20 Z" fill="#fed7aa" />
    <path d="M52 28 L50 8 L36 20 Z" fill="#f97316" />
    <path d="M49 24 L48 12 L39 20 Z" fill="#fed7aa" />
    {/* Head */}
    <ellipse cx="32" cy="36" rx="22" ry="18" fill="#fb923c" />
    {/* White cheeks / snout */}
    <path
      d="M11 37 C16 34 24 38 32 52 C40 38 48 34 53 37 C49 48 41 55 32 55 C23 55 15 48 11 37 Z"
      fill="#fff7ed"
    />
    {/* Eyes */}
    <circle cx="23" cy="33" r="3.2" fill="#0f172a" />
    <circle cx="41" cy="33" r="3.2" fill="#0f172a" />
    <circle cx="24" cy="31.8" r="1.1" fill="#ffffff" />
    <circle cx="42" cy="31.8" r="1.1" fill="#ffffff" />
    {/* Nose */}
    <ellipse cx="32" cy="45" rx="3.4" ry="2.4" fill="#1e293b" />
    {/* Cheek sparkle */}
    <circle cx="18" cy="39" r="2" fill="#fdba74" opacity="0.7" />
    <circle cx="46" cy="39" r="2" fill="#fdba74" opacity="0.7" />
  </svg>
);

const OwlSvg: React.FC<{ className?: string }> = ({ className = 'h-9 w-9' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    {/* Ear tufts */}
    <path d="M13 20 L18 10 L25 18 Z" fill="#38bdf8" />
    <path d="M51 20 L46 10 L39 18 Z" fill="#38bdf8" />
    {/* Body / Head */}
    <ellipse cx="32" cy="36" rx="21" ry="20" fill="#0284c7" />
    <ellipse cx="32" cy="43" rx="14" ry="12" fill="#bae6fd" opacity="0.9" />
    {/* Eye rings */}
    <circle cx="23" cy="30" r="8.5" fill="#e0f2fe" />
    <circle cx="41" cy="30" r="8.5" fill="#e0f2fe" />
    {/* Golden pupils */}
    <circle cx="23" cy="30" r="4.5" fill="#0f172a" />
    <circle cx="41" cy="30" r="4.5" fill="#0f172a" />
    <circle cx="24.5" cy="28.5" r="1.5" fill="#fde047" />
    <circle cx="42.5" cy="28.5" r="1.5" fill="#fde047" />
    {/* Beak */}
    <path d="M29 35 L35 35 L32 41 Z" fill="#fbbf24" />
  </svg>
);

export const CompanionDock: React.FC<CompanionDockProps> = ({
  onNavigateToStep,
  onNavigateDirect,
  onOpenVoice,
}) => {
  const { state, allTopics, addPendenz, setPendenzStatus } = useLearningStore();

  const [openCompanion, setOpenCompanion] = useState<'study' | 'explore' | null>(null);
  const [studyIndex, setStudyIndex] = useState(0);
  const [exploreIndex, setExploreIndex] = useState(0);
  const [quickListening, setQuickListening] = useState(false);
  const [quickStatus, setQuickStatus] = useState<string | null>(null);
  const stopQuickVoiceRef = useRef<(() => void) | null>(null);

  const studyQueue = useMemo(() => buildStudyQueue(state, allTopics), [state, allTopics]);
  const exploreQueue = useMemo(() => buildExploreQueue(state), [state]);

  const openPendenzenCount = (state.pendenzen ?? []).filter((p) => p.status !== 'done').length;
  const dueExploreCount = exploreQueue.filter(
    (s) => s.badge.includes('fällig') || s.badge.includes('offen')
  ).length;

  const currentStudyStep = studyQueue[studyIndex % Math.max(1, studyQueue.length)];
  const currentExploreStep = exploreQueue[exploreIndex % Math.max(1, exploreQueue.length)];

  const activeStep = openCompanion === 'study' ? currentStudyStep : currentExploreStep;

  const handlePressFox = () => {
    if (openCompanion !== 'study') {
      setStudyIndex(0);
      setOpenCompanion('study');
      setQuickStatus(null);
      if (studyQueue[0]) {
        soundFx.playCompanionHop(state.profile.soundEnabled);
        onNavigateToStep(studyQueue[0]);
      }
      return;
    }
    // Already open -> hop playfully to next item!
    const nextIdx = (studyIndex + 1) % Math.max(1, studyQueue.length);
    setStudyIndex(nextIdx);
    const nextStep = studyQueue[nextIdx];
    if (nextStep) {
      soundFx.playCompanionHop(state.profile.soundEnabled);
      onNavigateToStep(nextStep);
    }
  };

  const handlePressOwl = () => {
    if (openCompanion !== 'explore') {
      setExploreIndex(0);
      setOpenCompanion('explore');
      setQuickStatus(null);
      if (exploreQueue[0]) {
        soundFx.playCompanionHop(state.profile.soundEnabled);
        onNavigateToStep(exploreQueue[0]);
      }
      return;
    }
    const nextIdx = (exploreIndex + 1) % Math.max(1, exploreQueue.length);
    setExploreIndex(nextIdx);
    const nextStep = exploreQueue[nextIdx];
    if (nextStep) {
      soundFx.playCompanionHop(state.profile.soundEnabled);
      onNavigateToStep(nextStep);
    }
  };

  const handleHopNext = () => {
    if (openCompanion === 'study') {
      const nextIdx = (studyIndex + 1) % Math.max(1, studyQueue.length);
      setStudyIndex(nextIdx);
      const nextStep = studyQueue[nextIdx];
      if (nextStep) {
        soundFx.playCompanionHop(state.profile.soundEnabled);
        onNavigateToStep(nextStep);
      }
    } else if (openCompanion === 'explore') {
      const nextIdx = (exploreIndex + 1) % Math.max(1, exploreQueue.length);
      setExploreIndex(nextIdx);
      const nextStep = exploreQueue[nextIdx];
      if (nextStep) {
        soundFx.playCompanionHop(state.profile.soundEnabled);
        onNavigateToStep(nextStep);
      }
    }
  };

  const handleCompleteAndNext = (pendenzId: string) => {
    setPendenzStatus(pendenzId, 'done');
    setStudyIndex(0);
    setQuickStatus('Super! Abgehakt — weiter zum nächsten Punkt!');
    // Predict remaining steps so navigation jumps cleanly right away
    const remaining = studyQueue.filter((s) => s.pendenzId !== pendenzId);
    if (remaining[0]) {
      setTimeout(() => {
        onNavigateToStep(remaining[0]);
      }, 180);
    }
  };

  const handleQuickFoxVoice = () => {
    if (quickListening) {
      stopQuickVoiceRef.current?.();
      setQuickListening(false);
      return;
    }
    setQuickStatus('Fynn hört zu — sprich eine neue Pendenz oder sag "erledigt"...');
    setQuickListening(true);
    stopQuickVoiceRef.current = startGermanDictation({
      onInterim: (txt) => setQuickStatus(`"${txt}"`),
      onFinal: async (finalText) => {
        const lower = finalText.toLowerCase();
        // Hands-free complete command if viewing a pendenz
        if (
          currentStudyStep?.kind === 'pendenz' &&
          currentStudyStep.pendenzId &&
          /^(erledigt|fertig|abgehakt|geschafft|abgeschlossen)\b/.test(lower)
        ) {
          handleCompleteAndNext(currentStudyStep.pendenzId);
          return;
        }

        // Otherwise create a new Pendenz via Gemini or local parser
        const subjects = [
          { id: 'ph-nms', name: 'Deutsch · Linguistik' },
          ...(state.profile.customSubjects ?? []).map((s) => ({ id: s.id, name: s.name })),
        ];
        const gem = state.profile.apiKey
          ? await parsePendenzWithGemini(state.profile.apiKey, finalText, subjects, toLocalDateKey())
          : null;
        const parsed = gem ?? parseSpokenPendenzLocal(finalText, 'ph-nms');
        addPendenz({
          title: parsed.title,
          category: parsed.category,
          kindLabel: parsed.kindLabel,
          dueDate: parsed.dueDate,
          dueTime: parsed.dueTime,
          estimatedMinutes: parsed.estimatedMinutes,
          subjectId: parsed.subjectId ?? 'ph-nms',
          notes: parsed.notes,
        });
        setStudyIndex(0);
        setQuickStatus(`Gemerkt: "${parsed.title}" (${parsed.dueDate})`);
      },
      onError: (msg) => setQuickStatus(msg),
      onEnd: () => setQuickListening(false),
    });
  };

  const activePendenz =
    activeStep?.kind === 'pendenz' && activeStep.pendenzId
      ? (state.pendenzen ?? []).find((p) => p.id === activeStep.pendenzId)
      : undefined;

  return (
    <div className="fixed bottom-4 left-4 z-40 flex flex-col items-start gap-3">
      {/* Expanded Guide Card (Speech Bubble) */}
      {openCompanion && activeStep && (
        <div
          className={`w-[min(92vw,370px)] rounded-3xl border p-4 shadow-2xl backdrop-blur-xl transition-all ${
            openCompanion === 'study'
              ? 'border-amber-400/50 bg-[#131d33]/95 shadow-amber-950/50'
              : 'border-sky-400/50 bg-[#0f1c33]/95 shadow-sky-950/50'
          }`}
        >
          {/* Bubble Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${
                  openCompanion === 'study'
                    ? 'border-amber-400/40 bg-amber-500/15'
                    : 'border-sky-400/40 bg-sky-500/15'
                }`}
              >
                {openCompanion === 'study' ? (
                  <FoxSvg className="h-8 w-8" />
                ) : (
                  <OwlSvg className="h-8 w-8" />
                )}
              </div>
              <div>
                <div className="text-xs font-bold text-white">
                  {openCompanion === 'study'
                    ? 'Fynn · Dein Studien-Fuchs'
                    : 'Ollie · Bibel & Bücher-Eule'}
                </div>
                <div className="text-[11px] text-slate-400">
                  Schritt {(openCompanion === 'study' ? studyIndex : exploreIndex) + 1} von{' '}
                  {openCompanion === 'study' ? studyQueue.length : exploreQueue.length}
                </div>
              </div>
            </div>

            <button
              onClick={() => setOpenCompanion(null)}
              aria-label="Begleiter schliessen"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Badges */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                openCompanion === 'study'
                  ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                  : 'bg-sky-400/20 text-sky-200 border border-sky-400/40'
              }`}
            >
              {activeStep.badge}
            </span>
            {activeStep.effortLabel && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-300">
                <Clock className="h-3 w-3 text-sky-300" />~{activeStep.effortLabel}
              </span>
            )}
          </div>

          {/* Title & Reasoning */}
          <div className="mt-2.5">
            <h3 className="text-sm font-bold leading-snug text-white">{activeStep.title}</h3>
            <p className="mt-0.5 text-[11px] text-slate-400">{activeStep.subtitle}</p>
            <p
              className={`mt-2 rounded-xl px-3 py-2 text-xs leading-relaxed ${
                openCompanion === 'study'
                  ? 'bg-amber-500/10 text-amber-100/95'
                  : 'bg-sky-500/10 text-sky-100/95'
              }`}
            >
              {activeStep.reason}
            </p>
          </div>

          {quickStatus && (
            <div className="mt-2 flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] text-emerald-200">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              <span>{quickStatus}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            {openCompanion === 'study' && activeStep.kind === 'pendenz' && activePendenz ? (
              <>
                {activePendenz.status === 'todo' && (
                  <button
                    onClick={() => setPendenzStatus(activePendenz.id, 'in_progress')}
                    className="flex items-center gap-1 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Anfangen</span>
                  </button>
                )}
                <button
                  onClick={() => handleCompleteAndNext(activePendenz.id)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Erledigt! & Weiter</span>
                </button>
                {activeStep.secondaryStudyView && activeStep.secondaryTopicId && (
                  <button
                    onClick={() =>
                      onNavigateDirect(activeStep.secondaryStudyView!, activeStep.secondaryTopicId)
                    }
                    className="flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Stoff</span>
                  </button>
                )}
              </>
            ) : (
              <button
                onClick={() => onNavigateToStep(activeStep)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110 ${
                  openCompanion === 'study'
                    ? 'bg-gradient-to-r from-amber-400 to-orange-400'
                    : 'bg-gradient-to-r from-sky-400 to-cyan-300'
                }`}
              >
                <span>Jetzt öffnen</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              onClick={handleHopNext}
              title="Zum nächsten Vorschlag springen"
              className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-amber-400/50 hover:text-white"
            >
              <span>Nächstes</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            {openCompanion === 'study' && isSpeechRecognitionSupported() && (
              <button
                onClick={handleQuickFoxVoice}
                title='Neue Pendenz reinsprechen (oder "erledigt" sagen)'
                className={`rounded-xl p-2 transition ${
                  quickListening
                    ? 'animate-pulse bg-rose-500 text-white'
                    : 'border border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                }`}
              >
                {quickListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
            )}

            {openCompanion === 'explore' && (
              <button
                onClick={() =>
                  onOpenVoice(activeStep.kind === 'book' ? 'books' : 'bible')
                }
                title="Per Audio-Coach unterwegs üben"
                className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-2 text-emerald-200 hover:bg-emerald-500/25"
              >
                <Headphones className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Twin Animal Companion Buttons */}
      <div className="flex items-center gap-2.5">
        {/* Button 1: Fynn der Studien-Fuchs */}
        <button
          onClick={handlePressFox}
          className={`group relative flex items-center gap-2.5 rounded-2xl border px-3.5 py-2 shadow-2xl backdrop-blur-md transition-all hover:-translate-y-0.5 ${
            openCompanion === 'study'
              ? 'border-amber-300 bg-gradient-to-r from-amber-500/30 to-orange-500/25 ring-2 ring-amber-400/40'
              : 'border-amber-400/45 bg-[#141f36]/95 hover:border-amber-300'
          }`}
          title="Klicken = Fynn führt dich zum nächsten wichtigsten Studien-Schritt!"
        >
          <div className="animate-float-gentle flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20">
            <FoxSvg className="h-8 w-8 transition group-hover:scale-110" />
          </div>
          <div className="text-left">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-100">
              <span>Fynn · Nächstes</span>
              <ArrowRight className="h-3 w-3 text-amber-300 transition group-hover:translate-x-0.5" />
            </div>
            <div className="max-w-[140px] truncate text-[10px] text-amber-200/80">
              {studyQueue[0]?.title ?? 'Studium & Pendenzen'}
            </div>
          </div>

          {openPendenzenCount > 0 && (
            <span className="absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-orange-500 px-1.5 font-mono-code text-[10px] font-bold text-white shadow">
              {openPendenzenCount}
            </span>
          )}
        </button>

        {/* Button 2: Ollie die Wissens-Eule */}
        <button
          onClick={handlePressOwl}
          className={`group relative flex items-center gap-2.5 rounded-2xl border px-3.5 py-2 shadow-2xl backdrop-blur-md transition-all hover:-translate-y-0.5 ${
            openCompanion === 'explore'
              ? 'border-sky-300 bg-gradient-to-r from-sky-500/30 to-indigo-500/25 ring-2 ring-sky-400/40'
              : 'border-sky-400/40 bg-[#121c33]/95 hover:border-sky-300'
          }`}
          title="Klicken = Ollie führt dich zu Bibelversen & Büchern!"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/20">
            <OwlSvg className="h-8 w-8 transition group-hover:scale-110" />
          </div>
          <div className="hidden text-left sm:block">
            <div className="flex items-center gap-1.5 text-xs font-bold text-sky-100">
              <span>Ollie · Bibel & Buch</span>
            </div>
            <div className="max-w-[130px] truncate text-[10px] text-sky-200/80">
              {exploreQueue[0]?.title ?? 'Verse & Bücher'}
            </div>
          </div>

          {dueExploreCount > 0 && (
            <span className="absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-sky-400 px-1.5 font-mono-code text-[10px] font-bold text-slate-950 shadow">
              {dueExploreCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
