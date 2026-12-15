import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  ExternalLink,
  Headphones,
  Mic,
  MicOff,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BridgeFocusMode,
  buildCoachSessionPrompt,
  buildWorkflowStepPrompt,
  launchWithPrompt,
  resolveGeminiChatUrl,
} from '../services/geminiBridge';
import { useLearningStore } from '../store/useLearningStore';
import { ActiveView, FocusRealm } from '../types/learning';
import {
  buildExploreQueue,
  buildStudyQueue,
  GuideStep,
  parseSpokenPendenzLocal,
} from '../utils/companionGuide';
import { soundFx } from '../utils/sounds';
import { isSpeechRecognitionSupported, startGermanDictation } from '../utils/speechInput';

interface CompanionDockProps {
  activeSubjectId: string;
  focusRealm: FocusRealm;
  onNavigateToStep: (step: GuideStep, markStarted?: boolean) => void;
  onNavigateDirect: (view: ActiveView, topicId?: string) => void;
  onOpenVoice: (focus: BridgeFocusMode) => void;
}

export const FoxSvg: React.FC<{ className?: string }> = ({ className = 'h-10 w-10' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <path d="M12 28 L14 8 L28 20 Z" fill="#f97316" />
    <path d="M15 24 L16 12 L25 20 Z" fill="#fed7aa" />
    <path d="M52 28 L50 8 L36 20 Z" fill="#f97316" />
    <path d="M49 24 L48 12 L39 20 Z" fill="#fed7aa" />
    <ellipse cx="32" cy="36" rx="22" ry="18" fill="#fb923c" />
    <path
      d="M11 37 C16 34 24 38 32 52 C40 38 48 34 53 37 C49 48 41 55 32 55 C23 55 15 48 11 37 Z"
      fill="#fff7ed"
    />
    <circle cx="23" cy="33" r="3.2" fill="#1e1633" />
    <circle cx="41" cy="33" r="3.2" fill="#1e1633" />
    <circle cx="24" cy="31.8" r="1.1" fill="#ffffff" />
    <circle cx="42" cy="31.8" r="1.1" fill="#ffffff" />
    <ellipse cx="32" cy="45" rx="3.4" ry="2.4" fill="#1e1633" />
    <circle cx="18" cy="39" r="2" fill="#fdba74" opacity="0.7" />
    <circle cx="46" cy="39" r="2" fill="#fdba74" opacity="0.7" />
  </svg>
);

export const OwlSvg: React.FC<{ className?: string }> = ({ className = 'h-8 w-8' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <path d="M13 20 L18 10 L25 18 Z" fill="#8b5cf6" />
    <path d="M51 20 L46 10 L39 18 Z" fill="#8b5cf6" />
    <ellipse cx="32" cy="36" rx="21" ry="20" fill="#7c3aed" />
    <ellipse cx="32" cy="43" rx="14" ry="12" fill="#ede9fe" opacity="0.95" />
    <circle cx="23" cy="30" r="8.5" fill="#faf5ff" />
    <circle cx="41" cy="30" r="8.5" fill="#faf5ff" />
    <circle cx="23" cy="30" r="4.5" fill="#1e1633" />
    <circle cx="41" cy="30" r="4.5" fill="#1e1633" />
    <circle cx="24.5" cy="28.5" r="1.5" fill="#fde047" />
    <circle cx="42.5" cy="28.5" r="1.5" fill="#fde047" />
    <path d="M29 35 L35 35 L32 41 Z" fill="#fbbf24" />
  </svg>
);

export const CompanionDock: React.FC<CompanionDockProps> = ({
  activeSubjectId,
  focusRealm,
  onNavigateToStep,
  onNavigateDirect,
  onOpenVoice,
}) => {
  const { state, allTopics, addPendenz, setPendenzStatus, toggleWorkflowStep, driveSync } =
    useLearningStore();

  const [openCompanion, setOpenCompanion] = useState<'study' | 'explore' | null>(null);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('lernatlas_companion_dock_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [studyIndex, setStudyIndex] = useState(0);

  const setDockCollapsed = (next: boolean) => {
    setIsCollapsed(next);
    if (next) setOpenCompanion(null);
    try {
      localStorage.setItem('lernatlas_companion_dock_collapsed', next ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  };
  const [exploreIndex, setExploreIndex] = useState(0);
  const [quickListening, setQuickListening] = useState(false);
  const [quickStatus, setQuickStatus] = useState<string | null>(null);
  const stopQuickVoiceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (focusRealm === 'study' && openCompanion === 'explore') {
      setOpenCompanion(null);
    } else if (focusRealm === 'personal' && openCompanion === 'study') {
      setOpenCompanion(null);
    }
  }, [focusRealm, openCompanion]);

  const studyQueue = useMemo(
    () => buildStudyQueue(state, allTopics, activeSubjectId),
    [state, allTopics, activeSubjectId]
  );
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

  const handleCompletePendenzAndNext = (pendenzId: string) => {
    setPendenzStatus(pendenzId, 'done');
    setStudyIndex(0);
    setQuickStatus('Stark! Pendenz abgehakt — hier kommt dein nächster Schritt!');
    const remaining = studyQueue.filter((s) => s.pendenzId !== pendenzId);
    if (remaining[0]) {
      setTimeout(() => {
        onNavigateToStep(remaining[0]);
      }, 180);
    }
  };

  const handleCompleteWorkflowAndNext = (step: GuideStep) => {
    if (!step.topicId || !step.workflowStep) return;
    toggleWorkflowStep(step.topicId, step.workflowStep);
    setStudyIndex(0);
    setQuickStatus('Super! Schritt abgehakt — Fynn zeigt dir direkt, was als Nächstes dran ist.');
  };

  const handleLaunchGeminiForStep = (step: GuideStep) => {
    const topic = step.topicId ? allTopics.find((t) => t.id === step.topicId) : undefined;
    const url = resolveGeminiChatUrl(state.profile.geminiLinks);
    if (topic && step.workflowStep) {
      const prompt = buildWorkflowStepPrompt(state, topic, step.workflowStep);
      void launchWithPrompt(prompt, url);
      setQuickStatus('Aufgaben-Briefing kopiert & Gemini geöffnet!');
      return;
    }
    const hasDoc = Boolean(driveSync.status === 'synced' && driveSync.syncStatusDoc);
    const prompt = buildCoachSessionPrompt(state, allTopics, 'auto', hasDoc);
    void launchWithPrompt(prompt, url);
    setQuickStatus('Briefing kopiert & Gemini geöffnet!');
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
        if (
          currentStudyStep?.kind === 'pendenz' &&
          currentStudyStep.pendenzId &&
          /^(erledigt|fertig|abgehakt|geschafft|abgeschlossen)\b/.test(lower)
        ) {
          handleCompletePendenzAndNext(currentStudyStep.pendenzId);
          return;
        }
        if (
          currentStudyStep?.kind === 'workflow_step' &&
          currentStudyStep.topicId &&
          currentStudyStep.workflowStep &&
          /^(erledigt|fertig|abgehakt|geschafft|abgeschlossen)\b/.test(lower)
        ) {
          handleCompleteWorkflowAndNext(currentStudyStep);
          return;
        }

        const parsed = parseSpokenPendenzLocal(finalText, activeSubjectId || 'ph-nms');
        addPendenz({
          title: parsed.title,
          category: parsed.category,
          kindLabel: parsed.kindLabel,
          dueDate: parsed.dueDate,
          dueTime: parsed.dueTime,
          estimatedMinutes: parsed.estimatedMinutes,
          subjectId: parsed.subjectId ?? activeSubjectId ?? 'ph-nms',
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

  const showFox = focusRealm !== 'personal';
  const showOwl = focusRealm !== 'study';
  const totalBadgeCount = (showFox ? openPendenzenCount : 0) + (showOwl ? dueExploreCount : 0);

  if (isCollapsed) {
    return (
      <div className="pointer-events-none fixed right-4 bottom-4 z-40 sm:right-6 sm:bottom-6">
        <button
          type="button"
          onClick={() => setDockCollapsed(false)}
          title="Begleiter-Leiste (Fynn & Ollie) aufklappen"
          aria-label="Begleiter-Leiste aufklappen"
          className="pointer-events-auto group relative flex items-center gap-2 rounded-full border border-amber-300/90 bg-white/95 px-3 py-2 text-xs font-extrabold text-slate-800 shadow-xl shadow-violet-900/15 backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-amber-400 dark:border-amber-400/50 dark:bg-[#1b1331]/95 dark:text-amber-100 dark:shadow-black/50"
        >
          <div className="flex items-center -space-x-1.5">
            {showFox && <FoxSvg className="h-6 w-6" />}
            {showOwl && <OwlSvg className="h-5 w-5" />}
          </div>
          <span className="hidden sm:inline">Begleiter</span>
          <ChevronUp className="h-3.5 w-3.5 text-amber-600 transition group-hover:-translate-y-0.5 dark:text-amber-300" />
          {totalBadgeCount > 0 && (
            <span className="absolute -top-1.5 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-amber-500 px-1.5 font-mono-code text-[10px] font-extrabold text-white shadow-md">
              {totalBadgeCount}
            </span>
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-40 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {/* Expanded Guide Card (Speech Bubble) */}
      {openCompanion && activeStep && (
        <div
          className={`animate-card-pop pointer-events-auto w-[min(92vw,420px)] rounded-3xl border p-4 shadow-2xl backdrop-blur-xl ${
            openCompanion === 'study'
              ? 'border-amber-300 bg-white/96 shadow-violet-900/15 dark:border-amber-400/55 dark:bg-[#1b1331]/96 dark:shadow-black/60'
              : 'border-violet-300 bg-white/96 shadow-violet-900/15 dark:border-violet-400/55 dark:bg-[#191130]/96 dark:shadow-black/60'
          }`}
        >
          {/* Bubble Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${
                  openCompanion === 'study'
                    ? 'border-amber-300 bg-amber-50 dark:border-amber-400/50 dark:bg-amber-500/20'
                    : 'border-violet-300 bg-violet-50 dark:border-violet-400/50 dark:bg-violet-500/20'
                }`}
              >
                {openCompanion === 'study' ? (
                  <FoxSvg className="h-9 w-9" />
                ) : (
                  <OwlSvg className="h-8 w-8" />
                )}
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {openCompanion === 'study'
                    ? 'Fynn · Dein Entscheidungs-Coach'
                    : 'Ollie · Bibel & Bücher-Eule'}
                </div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-violet-300/80">
                  Vorschlag {(openCompanion === 'study' ? studyIndex : exploreIndex) + 1} von{' '}
                  {openCompanion === 'study' ? studyQueue.length : exploreQueue.length}
                </div>
              </div>
            </div>

            <button
              onClick={() => setOpenCompanion(null)}
              aria-label="Begleiter schliessen"
              className="rounded-lg p-1 text-slate-400 transition hover:bg-violet-100 hover:text-violet-800 dark:hover:bg-violet-500/20 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Badges + Fair Reward */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                openCompanion === 'study'
                  ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/20 dark:text-amber-200'
                  : 'border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-400/40 dark:bg-violet-400/20 dark:text-violet-200'
              }`}
            >
              {activeStep.badge}
            </span>
            {activeStep.effortLabel && (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-[#261c45] dark:text-violet-200">
                <Clock className="h-3 w-3 text-violet-500 dark:text-violet-300" />~
                {activeStep.effortLabel}
              </span>
            )}
            {activeStep.xpReward && activeStep.coinsReward && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[11px] font-extrabold text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                +{activeStep.xpReward} XP · <Coins className="h-3 w-3 text-amber-500" />+
                {activeStep.coinsReward}
              </span>
            )}
          </div>

          {/* Title & Reasoning */}
          <div className="mt-2.5">
            <h3 className="text-sm font-extrabold leading-snug text-slate-900 dark:text-white">
              {activeStep.title}
            </h3>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-violet-300/75">
              {activeStep.subtitle}
            </p>
            <p
              className={`mt-2 rounded-xl border px-3 py-2 text-xs leading-relaxed ${
                openCompanion === 'study'
                  ? 'border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-400/25 dark:bg-amber-500/12 dark:text-amber-100'
                  : 'border-violet-200 bg-violet-50/70 text-violet-950 dark:border-violet-400/25 dark:bg-violet-500/12 dark:text-violet-100'
              }`}
            >
              {activeStep.fynnQuestion ?? activeStep.reason}
            </p>
          </div>

          {quickStatus && (
            <div className="mt-2 flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-300" />
              <span>{quickStatus}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            {openCompanion === 'study' && activeStep.kind === 'pendenz' && activePendenz ? (
              <>
                {activePendenz.status === 'todo' ? (
                  <button
                    onClick={() => setPendenzStatus(activePendenz.id, 'in_progress')}
                    className="flex items-center gap-1 rounded-xl border border-violet-300 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-800 hover:bg-violet-100 dark:border-violet-400/40 dark:bg-violet-500/15 dark:text-violet-200"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Anfangen</span>
                  </button>
                ) : (
                  <button
                    onClick={() => onNavigateToStep(activeStep, true)}
                    className="flex items-center gap-1 rounded-xl border border-emerald-400/50 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-200"
                  >
                    <span>In Arbeit · Öffnen</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  onClick={() => handleCompletePendenzAndNext(activePendenz.id)}
                  className="game-btn-emerald flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Erledigt! & Weiter</span>
                </button>
                {activeStep.secondaryStudyView && activeStep.secondaryTopicId && (
                  <button
                    onClick={() => {
                      onNavigateToStep(activeStep, true);
                      onNavigateDirect(activeStep.secondaryStudyView!, activeStep.secondaryTopicId);
                    }}
                    className="flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Stoff</span>
                  </button>
                )}
              </>
            ) : openCompanion === 'study' &&
              activeStep.kind === 'workflow_step' &&
              activeStep.topicId &&
              activeStep.workflowStep ? (
              <>
                <button
                  onClick={() => onNavigateToStep(activeStep, true)}
                  className="game-btn-gold flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold"
                >
                  <span>Öffnen</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleCompleteWorkflowAndNext(activeStep)}
                  className="game-btn-emerald flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Abhaken & Weiter</span>
                </button>
                <button
                  onClick={() => handleLaunchGeminiForStep(activeStep)}
                  title="Passende Anweisung kopieren & Gemini öffnen"
                  className="flex items-center gap-1 rounded-xl border border-violet-300 bg-violet-50 px-2.5 py-2 text-xs font-bold text-violet-800 hover:bg-violet-100 dark:border-violet-400/40 dark:bg-violet-500/15 dark:text-violet-200"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Gemini</span>
                  <ExternalLink className="h-3 w-3 opacity-75" />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => onNavigateToStep(activeStep, true)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold ${
                    openCompanion === 'study' ? 'game-btn-gold' : 'game-btn-violet'
                  }`}
                >
                  <span>Jetzt öffnen</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                {openCompanion === 'study' && (
                  <button
                    onClick={() => handleLaunchGeminiForStep(activeStep)}
                    title="Gemini-Abfrage starten"
                    className="flex items-center gap-1 rounded-xl border border-violet-300 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-800 hover:bg-violet-100 dark:border-violet-400/40 dark:bg-violet-500/15 dark:text-violet-200"
                  >
                    <Headphones className="h-3.5 w-3.5" />
                    <span>Gemini</span>
                  </button>
                )}
              </>
            )}

            <button
              onClick={handleHopNext}
              title="Zum nächsten Vorschlag springen"
              className="flex items-center gap-1 rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-violet-400 hover:text-violet-800 dark:border-violet-500/30 dark:bg-[#231942] dark:text-violet-200 dark:hover:text-white"
            >
              <span>Nächster</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            {openCompanion === 'study' && isSpeechRecognitionSupported() && (
              <button
                onClick={handleQuickFoxVoice}
                title='Neue Pendenz reinsprechen (oder "erledigt" sagen)'
                className={`rounded-xl p-2 transition ${
                  quickListening
                    ? 'animate-pulse bg-rose-500 text-white'
                    : 'border border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200'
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
                className="rounded-xl border border-violet-300 bg-violet-50 p-2 text-violet-700 hover:bg-violet-100 dark:border-violet-400/40 dark:bg-violet-500/15 dark:text-violet-200"
              >
                <Headphones className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Compact Bottom-Right Companion Buttons */}
      <div className="pointer-events-auto flex items-center gap-2.5">
        {showFox && (
          <button
            onClick={handlePressFox}
            className={`group relative flex items-center gap-2.5 rounded-2xl border px-3.5 py-2 shadow-xl backdrop-blur-xl transition-all hover:-translate-y-1 ${
              openCompanion === 'study'
                ? 'border-amber-400 bg-gradient-to-r from-amber-50 via-yellow-50 to-white ring-2 ring-amber-400/45 dark:from-amber-500/30 dark:via-violet-900/60 dark:to-[#1d1436]'
                : 'border-amber-300 bg-white/95 shadow-violet-900/15 hover:border-amber-400 dark:border-amber-400/50 dark:bg-[#1b1331]/95 dark:shadow-black/50'
            }`}
            title="Fynn (Studium-Helfer): Klicken für deinen nächsten Schritt"
          >
            <div className="animate-float-gentle flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-orange-100 ring-1 ring-amber-300 dark:from-amber-500/25 dark:to-orange-500/20 dark:ring-amber-400/40">
              <FoxSvg className="h-7 w-7 transition group-hover:scale-110" />
            </div>
            <div className="text-left">
              <div className="flex items-center gap-1 text-xs font-extrabold text-slate-900 dark:text-amber-100">
                <span>Fynn</span>
                <ArrowRight className="h-3 w-3 text-amber-500 transition group-hover:translate-x-0.5 dark:text-amber-300" />
              </div>
              <div className="hidden max-w-[130px] truncate text-[10px] font-semibold text-amber-800/80 dark:text-amber-200/80 sm:block">
                {studyQueue[0]?.title ?? 'Studien-Helfer'}
              </div>
            </div>

            {openPendenzenCount > 0 && (
              <span className="absolute -top-2 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-amber-500 px-1.5 font-mono-code text-[10px] font-extrabold text-white shadow-md">
                {openPendenzenCount}
              </span>
            )}
          </button>
        )}

        {showOwl && (
          <button
            onClick={handlePressOwl}
            className={`group relative flex items-center gap-2 rounded-2xl border px-3.5 py-2 shadow-xl backdrop-blur-xl transition-all hover:-translate-y-1 ${
              openCompanion === 'explore'
                ? 'border-violet-400 bg-gradient-to-r from-violet-50 to-white ring-2 ring-violet-400/45 dark:from-violet-500/30 dark:to-[#1d1436]'
                : 'border-violet-200 bg-white/95 shadow-violet-900/15 hover:border-violet-400 dark:border-violet-400/45 dark:bg-[#191130]/95 dark:shadow-black/50'
            }`}
            title="Ollie (Bibel & Bücher-Helfer): Klicken für deinen nächsten Vorschlag"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-purple-100 ring-1 ring-violet-300 dark:from-violet-500/25 dark:to-purple-500/20 dark:ring-violet-400/35">
              <OwlSvg className="h-7 w-7 transition group-hover:scale-110" />
            </div>
            <div className="text-left">
              <div className="flex items-center gap-1 text-xs font-extrabold text-slate-900 dark:text-violet-100">
                <span>Ollie</span>
                <ArrowRight className="h-3 w-3 text-violet-600 transition group-hover:translate-x-0.5 dark:text-violet-300" />
              </div>
              <div className="hidden max-w-[115px] truncate text-[10px] font-semibold text-violet-700/80 dark:text-violet-200/80 sm:block">
                {focusRealm === 'personal'
                  ? exploreQueue[0]?.title ?? 'Bibel & Buch'
                  : 'Bibel & Buch'}
              </div>
            </div>

            {dueExploreCount > 0 && (
              <span className="absolute -top-2 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-600 px-1.5 font-mono-code text-[10px] font-extrabold text-white shadow-md dark:bg-amber-400 dark:text-amber-950">
                {dueExploreCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => setDockCollapsed(true)}
          title="Begleiter-Leiste einklappen"
          aria-label="Begleiter-Leiste einklappen"
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200/90 bg-white/92 text-slate-500 shadow-lg backdrop-blur-xl transition hover:border-amber-400 hover:text-slate-900 dark:border-violet-500/35 dark:bg-[#191130]/92 dark:text-violet-300 dark:hover:text-white"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
