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
import { ActiveView } from './types/learning';
import { GuideStep } from './utils/companionGuide';

const CockpitShell: React.FC = () => {
  const { allTopics, toasts, dismissToast } = useLearningStore();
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

  const selectedTopic =
    allTopics.find((t) => t.id === selectedTopicId) ??
    allTopics.find((t) => t.subjectId === activeSubjectId) ??
    allTopics[0];

  const handleNavigate = (view: ActiveView, topicId?: string) => {
    if (topicId) setSelectedTopicId(topicId);
    setActiveView(view);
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

  return (
    <div className="min-h-screen bg-[#0b111e] text-slate-100">
      <TopHud
        activeSubjectId={activeSubjectId}
        onOpenVoice={() => openVoiceWithFocus('auto')}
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
        onSelectView={setActiveView}
        onSelectSubject={(id) => {
          setActiveSubjectId(id);
          const first = allTopics.find((t) => t.subjectId === id);
          if (first) setSelectedTopicId(first.id);
        }}
        onOpenAddSubject={() => {
          setSettingsTab('subject');
          setSettingsOpen(true);
        }}
      />

      <main className="pb-36">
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
            onNavigate={handleNavigate}
            onNavigateToStep={handleNavigateToGuideStep}
            onOpenVoice={() => openVoiceWithFocus('auto')}
          />
        )}

        {activeView === 'world' && <MyWorld />}

        {activeView === 'tracker' && (
          <ExamReadinessTracker
            activeSubjectId={activeSubjectId}
            onSelectSubject={(id) => {
              setActiveSubjectId(id);
              const first = allTopics.find((t) => t.subjectId === id);
              if (first) setSelectedTopicId(first.id);
            }}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'skills' && (
          <SkillTreeHub onOpenWorld={() => setActiveView('world')} />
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
            onOpenSettings={() => {
              setSettingsTab('gemini');
              setSettingsOpen(true);
            }}
          />
        )}

        {activeView === 'curveball' && (
          <CurveballArena
            initialTopicId={selectedTopicId}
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
      </main>

      <CompanionDock
        activeSubjectId={activeSubjectId}
        onNavigateToStep={handleNavigateToGuideStep}
        onNavigateDirect={handleNavigate}
        onOpenVoice={openVoiceWithFocus}
      />

      {/* XP & Level-Up Toasts */}
      <div className="fixed right-4 bottom-28 z-50 flex flex-col gap-2 sm:bottom-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-center justify-between gap-3 rounded-2xl border border-amber-400/50 bg-[#141f36]/95 px-4 py-3 shadow-2xl backdrop-blur-md"
          >
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <div className="text-xs">
                <div className="font-bold text-amber-200">
                  +{t.amount} XP{t.coins && t.coins > 0 ? ` · +${t.coins} Münzen` : ''}
                  {t.leveledUp ? ` · LEVEL ${t.leveledUp}!` : ''}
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
