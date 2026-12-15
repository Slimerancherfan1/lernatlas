import React, { useEffect, useRef, useState } from 'react';
import { BossFight } from './components/BossFight';
import { BookLibrary } from './components/BookLibrary';
import { CampfireFocusModal } from './components/CampfireFocusModal';
import { CompanionDock } from './components/CompanionDock';
import { CurveballArena } from './components/CurveballArena';
import { DailyCompass } from './components/DailyCompass';
import { DeadlinesHub } from './components/DeadlinesHub';
import { DemoControlBar } from './components/DemoControlBar';
import { ExamReadinessTracker } from './components/ExamReadinessTracker';
import { GameJuiceOverlay } from './components/GameJuiceOverlay';
import { MyWorld } from './components/MyWorld';
import { NavigationRail } from './components/NavigationRail';
import { PrimitivesForge } from './components/PrimitivesForge';
import { RealLifeShop } from './components/RealLifeShop';
import { RpgAtmosphereLayer } from './components/RpgAtmosphereLayer';
import { SettingsModal } from './components/SettingsModal';
import { SkillTreeHub } from './components/SkillTreeHub';
import { TeddyCoach } from './components/TeddyCoach';
import { TopHud } from './components/TopHud';
import { TopicExplorer } from './components/TopicExplorer';
import { TrophyHallBestiary } from './components/TrophyHallBestiary';
import { VoiceCoachModal } from './components/VoiceCoachModal';
import { WorldMap } from './components/WorldMap';
import { BridgeFocusMode } from './services/geminiBridge';
import { LearningProvider, useLearningStore } from './store/useLearningStore';
import { ActiveView, FocusRealm } from './types/learning';
import { GuideStep } from './utils/companionGuide';

const STUDY_ONLY_VIEWS: ActiveView[] = ['map', 'explorer', 'tracker', 'deadlines', 'boss'];
const PERSONAL_ONLY_VIEWS: ActiveView[] = ['bible', 'books'];

const CockpitShell: React.FC = () => {
  const { state, allTopics, setFocusRealm, markQuestStarted } = useLearningStore();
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
  const [campfireOpen, setCampfireOpen] = useState(false);
  const headerStackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = headerStackRef.current;
    if (!el || typeof window === 'undefined') return;
    const updateHeight = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty('--cockpit-header-height', `${h}px`);
      }
    };
    updateHeight();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateHeight) : null;
    ro?.observe(el);
    window.addEventListener('resize', updateHeight);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateHeight);
    };
  }, []);

  const focusRealm: FocusRealm = state.profile.focusRealm ?? 'both';

  const selectedTopic =
    allTopics.find((t) => t.id === selectedTopicId) ??
    allTopics.find((t) => t.subjectId === activeSubjectId) ??
    allTopics[0];

  const handleNavigate = (view: ActiveView, topicId?: string) => {
    if (topicId) {
      setSelectedTopicId(topicId);
      const matchedTopic = allTopics.find((t) => t.id === topicId);
      if (matchedTopic) {
        setActiveSubjectId(matchedTopic.subjectId);
      }
    }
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

  const handleNavigateToGuideStep = (step: GuideStep, markStarted = false) => {
    if (markStarted) {
      markQuestStarted(step);
    }
    if (step.pendenzId) {
      setHighlightedPendenzId(step.pendenzId);
      const pend = (state.pendenzen ?? []).find((p) => p.id === step.pendenzId);
      const targetTid = pend?.linkedTopicIds?.[0];
      if (targetTid) {
        setSelectedTopicId(targetTid);
      }
      if (pend?.subjectId) {
        setActiveSubjectId(pend.subjectId);
      }
    } else {
      setHighlightedPendenzId(null);
    }
    if (step.topicId) {
      setSelectedTopicId(step.topicId);
      const matchedTopic = allTopics.find((t) => t.id === step.topicId);
      if (matchedTopic) {
        setActiveSubjectId(matchedTopic.subjectId);
      }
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
    <div
      className={`relative min-h-screen text-[var(--text-primary)] transition-colors duration-500 ${realmBgClass}`}
    >
      <RpgAtmosphereLayer />
      <div ref={headerStackRef} className="sticky top-0 z-40">
        <DemoControlBar />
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
          onOpenShop={() => setActiveView('shop')}
          onOpenSkills={() => setActiveView('skills')}
          onOpenCampfire={() => setCampfireOpen(true)}
        />
      </div>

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

      <main className="pb-36 sm:pb-32">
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
              onNavigateToStep={(step, markStarted) =>
                handleNavigateToGuideStep(step, markStarted)
              }
              onOpenVoice={() =>
                openVoiceWithFocus(focusRealm === 'personal' ? 'bible' : 'auto')
              }
              onOpenCampfire={() => setCampfireOpen(true)}
            />
          )}

          {activeView === 'world' && (
            <MyWorld focusRealm={focusRealm} onOpenShop={() => setActiveView('shop')} />
          )}

          {activeView === 'shop' && (
            <RealLifeShop onNavigate={(view) => handleNavigate(view)} />
          )}

          {activeView === 'tracker' && (
            <div className="theme-adapt">
              <ExamReadinessTracker
                activeSubjectId={activeSubjectId}
                onSelectSubject={handleSelectSubject}
                onNavigate={handleNavigate}
              />
            </div>
          )}

          {activeView === 'skills' && (
            <div className="theme-adapt">
              <SkillTreeHub
                focusRealm={focusRealm}
                onOpenWorld={() => setActiveView('world')}
                onOpenShop={() => setActiveView('shop')}
                onOpenTracker={() => setActiveView('tracker')}
                onOpenCampfire={() => setCampfireOpen(true)}
              />
            </div>
          )}

          {activeView === 'trophies' && (
            <div className="theme-adapt">
              <TrophyHallBestiary
                onSelectSubject={handleSelectSubject}
                onNavigate={(view) => handleNavigate(view)}
              />
            </div>
          )}

          {activeView === 'deadlines' && (
            <div className="theme-adapt">
              <DeadlinesHub
                highlightedPendenzId={highlightedPendenzId}
                onNavigate={handleNavigate}
                onOpenVoicePendenzen={() => openVoiceWithFocus('pendenzen')}
              />
            </div>
          )}

          {activeView === 'explorer' && selectedTopic && (
            <div className="theme-adapt">
              <TopicExplorer
                topic={selectedTopic}
                onBackToMap={() => setActiveView('map')}
                onOpenTopic={(id) => setSelectedTopicId(id)}
                onStartTeddy={(id) => handleNavigate('teddy', id)}
                onStartCurveball={(id) => handleNavigate('curveball', id)}
                onStartBoss={(id) => handleNavigate('boss', id)}
              />
            </div>
          )}

          {activeView === 'teddy' && (
            <div className="theme-adapt">
              <TeddyCoach
                initialTopicId={selectedTopicId}
                focusRealm={focusRealm}
                onOpenSettings={() => {
                  setSettingsTab('gemini');
                  setSettingsOpen(true);
                }}
              />
            </div>
          )}

          {activeView === 'curveball' && (
            <div className="theme-adapt">
              <CurveballArena
                initialTopicId={selectedTopicId}
                focusRealm={focusRealm}
                onOpenSettings={() => {
                  setSettingsTab('gemini');
                  setSettingsOpen(true);
                }}
              />
            </div>
          )}

          {activeView === 'boss' && (
            <div className="theme-adapt">
              <BossFight
                initialTopicId={selectedTopicId}
                activeSubjectId={activeSubjectId}
                onOpenSettings={() => {
                  setSettingsTab('gemini');
                  setSettingsOpen(true);
                }}
                onOpenTrophies={() => setActiveView('trophies')}
              />
            </div>
          )}

          {activeView === 'bible' && (
            <div className="theme-adapt">
              <PrimitivesForge
                initialVerseId={selectedVerseId}
                onOpenVoiceBible={() => openVoiceWithFocus('bible')}
              />
            </div>
          )}

          {activeView === 'books' && (
            <div className="theme-adapt">
              <BookLibrary
                initialBookId={selectedBookId}
                onOpenVoiceBooks={() => openVoiceWithFocus('books')}
              />
            </div>
          )}
        </div>
      </main>

      <CompanionDock
        activeSubjectId={activeSubjectId}
        focusRealm={focusRealm}
        onNavigateToStep={(step, markStarted) =>
          handleNavigateToGuideStep(step, markStarted)
        }
        onNavigateDirect={handleNavigate}
        onOpenVoice={openVoiceWithFocus}
      />

      <GameJuiceOverlay />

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

      {campfireOpen && (
        <CampfireFocusModal onClose={() => setCampfireOpen(false)} />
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
