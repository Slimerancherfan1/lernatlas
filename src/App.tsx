import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { BossFight } from './components/BossFight';
import { BookLibrary } from './components/BookLibrary';
import { CompanionDock } from './components/CompanionDock';
import { CurveballArena } from './components/CurveballArena';
import { DailyCompass } from './components/DailyCompass';
import { DeadlinesHub } from './components/DeadlinesHub';
import { ExamReadinessTracker } from './components/ExamReadinessTracker';
import { MyWorld } from './components/MyWorld';
import { NavigationRail } from './components/NavigationRail';
import { PrimitivesForge } from './components/PrimitivesForge';
import { SettingsModal } from './components/SettingsModal';
import { SkillTreeHub } from './components/SkillTreeHub';
import { TeddyCoach } from './components/TeddyCoach';
import { TopHud } from './components/TopHud';
import { TopicExplorer } from './components/TopicExplorer';
import { VoiceCoachModal } from './components/VoiceCoachModal';
import { WorldMap } from './components/WorldMap';
import { BridgeFocusMode } from './services/geminiBridge';
import { LearningProvider, useLearningStore } from './store/useLearningStore';
import { ActiveView, FocusRealm } from './types/learning';
import { GuideStep } from './utils/companionGuide';

const STUDY_ONLY_VIEWS: ActiveView[] = ['map', 'explorer', 'tracker', 'deadlines', 'boss'];
const PERSONAL_ONLY_VIEWS: ActiveView[] = ['bible', 'books'];

const CockpitShell: React.FC = () => {
  const { state, allTopics, toasts, dismissToast, setFocusRealm } = useLearningStore();
  const [activeView, setActiveView] = useState<ActiveView>('compass');
  const [activeSubjectId, setActiveSubjectId] = useState<string>('ph-nms');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('ling-01');
  const [highlightedPendenzId, setHighlightedPendenzId] = useState<string | null>(null);
  const [selectedVerseId, setSelectedVerseId] = useState<string | undefined>(undefined);
  const [selectedBookId, setSelectedBookId] = useState<string | undefined>(undefined);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voiceFocus, setVoiceFocus] = useState<BridgeFocusMode>('auto');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'gemini' | 'subject' | 'backup'>('gemini');

  const focusRealm: FocusRealm = state.profile.focusRealm ?? 'both';

  const selectedTopic =
    allTopics.find((t) => t.id === selectedTopicId) ??
    allTopics.find((t) => t.subjectId === activeSubjectId) ??
    allTopics[0];

  const handleNavigate = (view: ActiveView, topicId?: string) => {
    if (topicId) setSelectedTopicId(topicId);
    setActiveView(view);
  };

  const handleSelectSubject = (id: string) => {
    setActiveSubjectId(id);
    const first = allTopics.find((t) => t.subjectId === id);
    if (first) setSelectedTopicId(first.id);
  };

  const handleSelectRealm = (nextRealm: FocusRealm) => {
    setFocusRealm(nextRealm);
    if (nextRealm === 'study' && PERSONAL_ONLY_VIEWS.includes(activeView)) {
      setActiveView('compass');
    } else if (nextRealm === 'personal' && STUDY_ONLY_VIEWS.includes(activeView)) {
      setActiveView('compass');
    }
  };

  const openVoiceWithFocus = (focus: BridgeFocusMode) => {
    setVoiceFocus(focus);
    setVoiceOpen(true);
  };

  const handleNavigateToGuideStep = (step: GuideStep) => {
    if (step.pendenzId) {
      setHighlightedPendenzId(step.pendenzId);
    } else {
      setHighlightedPendenzId(null);
    }
    if (step.topicId) {
      setSelectedTopicId(step.topicId);
    }
    if (step.verseId) {
      setSelectedVerseId(step.verseId);
    }
    if (step.bookId) {
      setSelectedBookId(step.bookId);
    }
    setActiveView(step.targetView);
  };

  const realmBgClass =
    focusRealm === 'study'
      ? 'realm-bg-study'
      : focusRealm === 'personal'
      ? 'realm-bg-personal'
      : 'realm-bg-both';

  return (
    <div className={`min-h-screen text-slate-100 transition-colors duration-500 ${realmBgClass}`}>
      <TopHud
        activeSubjectId={activeSubjectId}
        focusRealm={focusRealm}
        onSelectRealm={handleSelectRealm}
        onGoHome={() => setActiveView('compass')}
        onOpenVoice={() =>
          openVoiceWithFocus(focusRealm === 'personal' ? 'bible' : 'auto')
        }
        onOpenSettings={() => {
          setSettingsTab('gemini');
          setSettingsOpen(true);
        }}
        onOpenDriveSync={() => {
          setSettingsTab('backup');
          setSettingsOpen(true);
        }}
        onOpenWorld={() => setActiveView('world')}
        onOpenSkills={() => setActiveView('skills')}
      />

      <NavigationRail
        activeView={activeView}
        activeSubjectId={activeSubjectId}
        focusRealm={focusRealm}
        onSelectView={setActiveView}
        onSelectSubject={handleSelectSubject}
        onOpenAddSubject={() => {
          setSettingsTab('subject');
          setSettingsOpen(true);
        }}
      />

      <main className="pb-28">
        <div key={activeView} className="animate-view-enter">
          {activeView === 'map' && (
            <WorldMap
              subjectId={activeSubjectId}
              onSelectTopic={(id) => {
                setSelectedTopicId(id);
                setActiveView('explorer');
              }}
              onStartModuleBoss={() => {
                setSelectedTopicId('all');
                setActiveView('boss');
              }}
            />
          )}

          {activeView === 'compass' && (
            <DailyCompass
              activeSubjectId={activeSubjectId}
              focusRealm={focusRealm}
              onSelectRealm={handleSelectRealm}
              onSelectSubject={handleSelectSubject}
              onNavigate={handleNavigate}
              onNavigateToStep={handleNavigateToGuideStep}
              onOpenVoice={() =>
                openVoiceWithFocus(focusRealm === 'personal' ? 'bible' : 'auto')
              }
            />
          )}

          {activeView === 'world' && <MyWorld focusRealm={focusRealm} />}

          {activeView === 'tracker' && (
            <ExamReadinessTracker
              activeSubjectId={activeSubjectId}
              onSelectSubject={handleSelectSubject}
              onNavigate={handleNavigate}
            />
          )}

          {activeView === 'skills' && (
            <SkillTreeHub
              focusRealm={focusRealm}
              onOpenWorld={() => setActiveView('world')}
              onOpenTracker={() => setActiveView('tracker')}
            />
          )}

          {activeView === 'deadlines' && (
            <DeadlinesHub
              highlightedPendenzId={highlightedPendenzId}
              onNavigate={handleNavigate}
              onOpenVoicePendenzen={() => openVoiceWithFocus('pendenzen')}
            />
          )}

          {activeView === 'explorer' && selectedTopic && (
            <TopicExplorer
              topic={selectedTopic}
              onBackToMap={() => setActiveView('map')}
              onOpenTopic={(id) => setSelectedTopicId(id)}
              onStartTeddy={(id) => handleNavigate('teddy', id)}
              onStartCurveball={(id) => handleNavigate('curveball', id)}
              onStartBoss={(id) => handleNavigate('boss', id)}
            />
          )}

          {activeView === 'teddy' && (
            <TeddyCoach
              initialTopicId={selectedTopicId}
              focusRealm={focusRealm}
              onOpenSettings={() => {
                setSettingsTab('gemini');
                setSettingsOpen(true);
              }}
            />
          )}

          {activeView === 'curveball' && (
            <CurveballArena
              initialTopicId={selectedTopicId}
              focusRealm={focusRealm}
              onOpenSettings={() => {
                setSettingsTab('gemini');
                setSettingsOpen(true);
              }}
            />
          )}

          {activeView === 'boss' && (
            <BossFight
              initialTopicId={selectedTopicId}
              activeSubjectId={activeSubjectId}
              onOpenSettings={() => {
                setSettingsTab('gemini');
                setSettingsOpen(true);
              }}
            />
          )}

          {activeView === 'bible' && (
            <PrimitivesForge
              initialVerseId={selectedVerseId}
              onOpenVoiceBible={() => openVoiceWithFocus('bible')}
            />
          )}

          {activeView === 'books' && (
            <BookLibrary
              initialBookId={selectedBookId}
              onOpenVoiceBooks={() => openVoiceWithFocus('books')}
            />
          )}
        </div>
      </main>

      <CompanionDock
        activeSubjectId={activeSubjectId}
        focusRealm={focusRealm}
        onNavigateToStep={handleNavigateToGuideStep}
        onNavigateDirect={handleNavigate}
        onOpenVoice={openVoiceWithFocus}
      />

      {/* XP & Level-Up Toasts (top-right, clear of bottom-right helper dock) */}
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-view-enter flex items-center justify-between gap-3 rounded-2xl border border-amber-400/50 bg-[#141f36]/95 px-4 py-3 shadow-2xl backdrop-blur-md"
          >
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <div className="text-xs">
                <div className="font-bold text-amber-200">
                  +{t.amount} XP
                  {t.coins && t.coins > 0 ? ` · +${t.coins} Münzen` : ''}
                  {t.wisdomSparks && t.wisdomSparks > 0 ? ` · +${t.wisdomSparks} ✨` : ''}
                  {t.skillPoints && t.skillPoints > 0 ? ` · +${t.skillPoints} SP` : ''}
                  {t.leveledUp ? ` · LEVEL ${t.leveledUp}! (+1 SP)` : ''}
                </div>
                <div className="text-slate-300">{t.label}</div>
              </div>
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-slate-500 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {voiceOpen && (
        <VoiceCoachModal
          initialFocus={voiceFocus}
          activeSubjectId={activeSubjectId}
          onClose={() => setVoiceOpen(false)}
          onOpenSettings={() => {
            setSettingsTab('gemini');
            setSettingsOpen(true);
          }}
          onOpenDriveSync={() => {
            setSettingsTab('backup');
            setSettingsOpen(true);
          }}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          initialTab={settingsTab}
          onClose={() => setSettingsOpen(false)}
          onSubjectCreated={(newId) => {
            setActiveSubjectId(newId);
            setActiveView('map');
          }}
        />
      )}
    </div>
  );
};

export function App() {
  return (
    <LearningProvider>
      <CockpitShell />
    </LearningProvider>
  );
}

export default App;
