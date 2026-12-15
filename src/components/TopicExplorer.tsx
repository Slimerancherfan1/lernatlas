import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Coins,
  Download,
  ExternalLink,
  FileText,
  GitBranch,
  Headphones,
  Layers,
  Lightbulb,
  Link2,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
  Square,
  Star,
  Swords,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  buildMindmapSkinningPrompt,
  buildTopicStudyPrompt,
  launchWithPrompt,
  resolveGeminiChatUrl,
  resolveNotebookUrl,
} from '../services/geminiBridge';
import { useLearningStore } from '../store/useLearningStore';
import { StudyWorkflowStepId, TopicRegion } from '../types/learning';
import { isEditableEventTarget } from '../utils/keyboard';
import { downloadMarkdownFile, exportTopicToObsidianMarkdown } from '../utils/obsidian';
import { formatWorkedAt } from '../utils/companionGuide';
import { getSkinningProgress, MINDMAP_SKINNING_CRITERIA } from '../utils/examReadiness';
import { formatRelativeDue } from '../utils/spacedRepetition';
import {
  getWorkflowProgressCounts,
  isWorkflowStepSkipped,
  STUDY_WORKFLOW_STEPS,
} from '../utils/workflow';

interface TopicExplorerProps {
  topic: TopicRegion;
  onBackToMap: () => void;
  onOpenTopic: (topicId: string) => void;
  onStartTeddy: (topicId: string) => void;
  onStartCurveball: (topicId: string) => void;
  onStartBoss: (topicId: string) => void;
}

export const TopicExplorer: React.FC<TopicExplorerProps> = ({
  topic,
  onBackToMap,
  onOpenTopic,
  onStartTeddy,
  onStartCurveball,
  onStartBoss,
}) => {
  const {
    state,
    allTopics,
    markBranchExplored,
    toggleBranchStar,
    toggleLernziel,
    togglePrimitiveMastered,
    toggleWorkflowStep,
    toggleWorkflowStepSkipped,
    toggleSkinningCriterion,
    setTopicConfidence,
    toggleTopicMemorized,
    togglePendenzSubtask,
    addPendenzSubtask,
    setPendenzActiveSubtask,
    setPendenzStatus,
    setResourceLink,
    addTopicResource,
    deleteTopicResource,
    addTopicPrimitive,
    resolveDriveFileUrl,
    addPersonalBranch,
    updatePersonalNotes,
    markQuestionMastered,
    driveSync,
  } = useLearningStore();

  const progress = state.topicProgress[topic.id];
  const [activeTab, setActiveTab] = useState<'mindmap' | 'primitives'>('mindmap');
  const [questionFilter, setQuestionFilter] = useState<'all' | 'open'>('all');
  const [expandedBranches, setExpandedBranches] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    if (topic.boneStructure[0]) init[topic.boneStructure[0].id] = true;
    return init;
  });

  // Add personal branch state
  const [showAddBranch, setShowAddBranch] = useState(false);
  const [branchTitle, setBranchTitle] = useState('');
  const [branchSummary, setBranchSummary] = useState('');
  const [branchDetail, setBranchDetail] = useState('');
  const [copiedBtn, setCopiedBtn] = useState<'notebook' | 'chat' | 'skin' | null>(null);

  // Resource links & local PH file detection
  const [localPhFiles, setLocalPhFiles] = useState<string[]>([]);
  const [resolvingFile, setResolvingFile] = useState<string | null>(null);
  const [editingFileLink, setEditingFileLink] = useState<string | null>(null);
  const [fileLinkDraft, setFileLinkDraft] = useState('');
  const [showAddResource, setShowAddResource] = useState(false);
  const [newResLabel, setNewResLabel] = useState('');
  const [newResUrl, setNewResUrl] = useState('');
  const [newResKind, setNewResKind] = useState<'pdf' | 'drive' | 'mindmap' | 'link'>('pdf');

  // Flashcards mode & add custom flashcard
  const [flashcardQuizMode, setFlashcardQuizMode] = useState(false);
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [flashcardFlipped, setFlashcardFlipped] = useState(false);
  const [showAddPrimitive, setShowAddPrimitive] = useState(false);
  const [newPrimTerm, setNewPrimTerm] = useState('');
  const [newPrimDef, setNewPrimDef] = useState('');
  const [newPrimExample, setNewPrimExample] = useState('');
  const [inlineSubtaskInputs, setInlineSubtaskInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isLocal =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (!isLocal) return;
    fetch('/api/ph-files')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { available?: boolean; files?: Array<{ name: string }> } | null) => {
        if (data?.files) {
          setLocalPhFiles(data.files.map((f) => f.name));
        }
      })
      .catch(() => {
        // ignore when static preview without API
      });
  }, []);

  const handleLaunchTopicBridge = (mode: 'notebook' | 'chat') => {
    const prompt = buildTopicStudyPrompt(state, topic, mode);
    const url =
      mode === 'notebook'
        ? resolveNotebookUrl(state.profile.geminiLinks, topic.subjectId)
        : resolveGeminiChatUrl(state.profile.geminiLinks);
    void launchWithPrompt(prompt, url);
    setCopiedBtn(mode);
    window.setTimeout(() => setCopiedBtn((prev) => (prev === mode ? null : prev)), 2000);
  };

  const handleLaunchSkinningBridge = () => {
    const prompt = buildMindmapSkinningPrompt(state, topic);
    const url = resolveGeminiChatUrl(state.profile.geminiLinks);
    void launchWithPrompt(prompt, url);
    setCopiedBtn('skin');
    window.setTimeout(() => setCopiedBtn((prev) => (prev === 'skin' ? null : prev)), 2000);
  };

  const handleOpenSourceFile = async (fileName: string) => {
    const saved = state.profile.resourceLinks?.[fileName];
    if (saved) {
      window.open(saved, '_blank', 'noopener,noreferrer');
      return;
    }

    const isLocal =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const normalize = (s: string) =>
      s
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9.]+/g, '');
    const hasLocal =
      isLocal && localPhFiles.some((f) => f === fileName || normalize(f) === normalize(fileName));

    if (hasLocal) {
      window.open(`/api/ph-file?name=${encodeURIComponent(fileName)}`, '_blank', 'noopener,noreferrer');
      return;
    }

    if (driveSync.clientId) {
      setResolvingFile(fileName);
      const foundUrl = await resolveDriveFileUrl(fileName);
      setResolvingFile(null);
      if (foundUrl) {
        window.open(foundUrl, '_blank', 'noopener,noreferrer');
        return;
      }
    }

    const driveSearch = `https://drive.google.com/drive/search?q=${encodeURIComponent(
      fileName.replace(/\.[^.]+$/, '')
    )}`;
    window.open(driveSearch, '_blank', 'noopener,noreferrer');
  };

  const handleWorkflowQuickAction = (stepId: StudyWorkflowStepId) => {
    if (stepId === 'pre_study') {
      document.getElementById('topic-resources-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (stepId === 'mindmap') {
      setActiveTab('mindmap');
      setTimeout(() => {
        document.getElementById('topic-mindmap-tree')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else if (stepId === 'seminar_details') {
      setActiveTab('mindmap');
      setTimeout(() => {
        document.getElementById('topic-notes-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    } else if (stepId === 'skin_mindmap') {
      handleLaunchSkinningBridge();
    } else if (stepId === 'curveballs_flashcards') {
      onStartCurveball(topic.id);
    }
  };

  const allBranches = [...topic.boneStructure, ...(progress?.personalBranches ?? [])];
  const allPrimitives = [...topic.primitives, ...(progress?.personalPrimitives ?? [])];
  const wfCounts = getWorkflowProgressCounts(progress);
  const wfDoneCount = wfCounts.done;
  const wfTotalCount = wfCounts.total;
  const skinningStatus = getSkinningProgress(progress);
  const mindmapSkipped = isWorkflowStepSkipped(progress, 'mindmap');
  const skinningSkipped = isWorkflowStepSkipped(progress, 'skin_mindmap') || mindmapSkipped;
  const linkedOpenPendenzen = (state.pendenzen ?? []).filter(
    (p) =>
      p.status !== 'done' &&
      (p.linkedTopicIds?.includes(topic.id) ||
        (p.subjectId === topic.subjectId &&
          allTopics.filter((t) => t.subjectId === topic.subjectId).length === 1))
  );

  const handleToggleBranch = (branchId: string) => {
    setExpandedBranches((prev) => {
      const nextOpen = !prev[branchId];
      if (nextOpen) {
        markBranchExplored(topic.id, branchId);
      }
      return { ...prev, [branchId]: nextOpen };
    });
  };

  const handleExportObsidian = () => {
    const md = exportTopicToObsidianMarkdown(
      topic,
      progress,
      state.profile.customCurveballs,
      allTopics
    );
    downloadMarkdownFile(`Thema-${topic.number}-${topic.title.replace(/[^\wäöüÄÖÜ-]+/g, '_')}.md`, md);
  };

  const handleAddBranchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchTitle.trim()) return;
    addPersonalBranch(topic.id, branchTitle.trim(), branchSummary.trim(), branchDetail.trim());
    setBranchTitle('');
    setBranchSummary('');
    setBranchDetail('');
    setShowAddBranch(false);
  };

  const handleAddResourceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newResLabel.trim() || !newResUrl.trim()) return;
    const rawUrl = newResUrl.trim();
    const url = /^https?:\/\//i.test(rawUrl) || rawUrl.startsWith('/') ? rawUrl : `https://${rawUrl}`;
    addTopicResource(topic.id, {
      label: newResLabel.trim(),
      url,
      kind: newResKind,
    });
    setNewResLabel('');
    setNewResUrl('');
    setShowAddResource(false);
  };

  const handleAddPrimitiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrimTerm.trim() || !newPrimDef.trim()) return;
    addTopicPrimitive(topic.id, newPrimTerm.trim(), newPrimDef.trim(), newPrimExample.trim());
    setNewPrimTerm('');
    setNewPrimDef('');
    setNewPrimExample('');
    setShowAddPrimitive(false);
  };

  const connectedTopics = topic.connections
    .map((id) => allTopics.find((t) => t.id === id))
    .filter((t): t is TopicRegion => Boolean(t));

  const topicQuestions = (state.profile.questionHistory ?? []).filter(
    (q) => q.itemId === topic.id
  );
  const filteredTopicQuestions =
    questionFilter === 'open'
      ? topicQuestions.filter((q) => q.result !== 'correct')
      : topicQuestions;

  const activeFlashcard = allPrimitives[flashcardIndex % Math.max(1, allPrimitives.length)];

  useEffect(() => {
    if (activeTab !== 'primitives' || !flashcardQuizMode || !activeFlashcard || showAddPrimitive) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isEditableEventTarget(e.target)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlashcardFlipped((v) => !v);
      } else if (flashcardFlipped && e.key === '1') {
        e.preventDefault();
        setFlashcardFlipped(false);
        setFlashcardIndex((i) => i + 1);
      } else if (flashcardFlipped && (e.key === '2' || e.key === '3')) {
        e.preventDefault();
        const already = progress?.masteredPrimitives.includes(activeFlashcard.id);
        if (!already) {
          togglePrimitiveMastered(topic.id, activeFlashcard.id);
        }
        setFlashcardFlipped(false);
        setFlashcardIndex((i) => i + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    flashcardQuizMode,
    activeFlashcard,
    showAddPrimitive,
    flashcardFlipped,
    progress?.masteredPrimitives,
    togglePrimitiveMastered,
    topic.id,
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {/* Header Bar */}
      <div className="rounded-2xl border border-amber-500/30 bg-[#121a2d] p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onBackToMap}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400/50 hover:text-amber-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Zurück zur Karte</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleLaunchTopicBridge('notebook')}
              className="flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
              title="Themen-Stand kopieren & im Gemini Notebook üben"
            >
              {copiedBtn === 'notebook' ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <BookOpen className="h-3.5 w-3.5" />
              )}
              <span>{copiedBtn === 'notebook' ? 'Kopiert!' : 'Notebook'}</span>
              <ExternalLink className="h-3 w-3 opacity-75" />
            </button>
            <button
              onClick={() => handleLaunchTopicBridge('chat')}
              className="flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
              title="Themen-Stand kopieren & im Gemini-Chat / Live trainieren"
            >
              {copiedBtn === 'chat' ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <Headphones className="h-3.5 w-3.5" />
              )}
              <span>{copiedBtn === 'chat' ? 'Kopiert!' : 'Gemini-Abfrage'}</span>
              <ExternalLink className="h-3 w-3 opacity-75" />
            </button>
            <button
              onClick={handleExportObsidian}
              className="flex items-center gap-1.5 rounded-lg border border-purple-400/40 bg-purple-500/15 px-3 py-1.5 text-xs font-semibold text-purple-200 hover:bg-purple-500/25"
              title="Als Obsidian-Markdown (.md) mit [[Wikilinks]] herunterladen"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Obsidian .md</span>
            </button>
            <button
              onClick={() => onStartTeddy(topic.id)}
              className="flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Teddybär</span>
            </button>
            <button
              onClick={() => onStartCurveball(topic.id)}
              className="flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Curveballs</span>
            </button>
            <button
              onClick={() => onStartBoss(topic.id)}
              className="flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
            >
              <Swords className="h-3.5 w-3.5" />
              <span>Boss-Fight</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <span>{topic.regionName}</span>
              <span>·</span>
              <span>Thema {topic.number}</span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              {topic.title}
            </h1>
            <p className="mt-0.5 text-sm text-slate-400">{topic.subtitle}</p>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-slate-700/80 bg-slate-900/70 px-4 py-2.5">
            <div>
              <div className="text-[11px] text-slate-400">Ablauf</div>
              <div className="font-mono-code text-lg font-bold text-amber-300">
                {wfDoneCount}/{wfTotalCount}
              </div>
            </div>
            <div className="h-8 w-px bg-slate-700" />
            <div>
              <div className="text-[11px] text-slate-400">Mastery</div>
              <div className="font-mono-code text-lg font-bold text-emerald-300">
                {progress?.mastery ?? 0}%
              </div>
            </div>
            <div className="h-8 w-px bg-slate-700" />
            <div>
              <div className="text-[11px] text-slate-400">Spaced Repetition</div>
              <div className="text-xs font-semibold text-amber-200">
                {formatRelativeDue(progress?.nextReviewAt ?? null)}
              </div>
            </div>
          </div>
        </div>

        {/* Outside-In Big Picture Card */}
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-amber-500/25 bg-[#0f172a]/90 p-4">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <GitBranch className="h-3.5 w-3.5" />
              <span>1. Das grosse Ganze (Bone Structure)</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-200">{topic.bigPicture}</p>
          </div>
          <div className="rounded-xl border border-emerald-500/25 bg-[#0f172a]/90 p-4">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <Lightbulb className="h-3.5 w-3.5" />
              <span>2. Warum lernst du das für deinen Unterricht?</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-200">{topic.whyItMatters}</p>
          </div>
        </div>

        {/* Connected Regions */}
        {connectedTopics.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400">Verknüpft im Wissensnetz:</span>
            {connectedTopics.map((ct) => (
              <button
                key={ct.id}
                onClick={() => onOpenTopic(ct.id)}
                className="rounded-full border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-slate-200 transition hover:border-amber-400/60 hover:text-amber-200"
              >
                {ct.number}. {ct.title}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Linked Active Quests & Unterschritte */}
      {linkedOpenPendenzen.length > 0 && (
        <div className="rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-[#132238] via-[#121a2d] to-[#101829] p-5 shadow-lg">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-emerald-200 sm:text-lg">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                <span>Aktive Quests &amp; Unterschritte zu diesem Thema</span>
              </h2>
              <p className="text-xs text-slate-400">
                Wähle den Unterschritt, an dem du gerade arbeitest, oder hake erledigte Punkte direkt hier ab.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {linkedOpenPendenzen.map((pend) => {
              const subs = pend.subtasks ?? [];
              const doneSubs = subs.filter((s) => s.done).length;
              const workedTxt = formatWorkedAt(pend.lastWorkedAt ?? pend.startedAt);
              return (
                <div
                  key={pend.id}
                  className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          pend.status === 'in_progress'
                            ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                            : 'border border-amber-400/40 bg-amber-500/15 text-amber-200'
                        }`}
                      >
                        {pend.status === 'in_progress' ? '● In Arbeit' : 'Offen'}
                      </span>
                      {workedTxt && (
                        <span className="text-[11px] text-slate-400">
                          Zuletzt bearbeitet: {workedTxt}
                        </span>
                      )}
                      <span className="text-sm font-bold text-white">{pend.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {subs.length > 0 && (
                        <span className="rounded-full bg-slate-800 px-2.5 py-0.5 font-mono-code text-[11px] font-bold text-emerald-300">
                          {doneSubs}/{subs.length} Unterschritte
                        </span>
                      )}
                      {pend.status === 'todo' && (
                        <button
                          type="button"
                          onClick={() => setPendenzStatus(pend.id, 'in_progress')}
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-200 hover:bg-sky-500/25"
                        >
                          <Play className="h-3 w-3" />
                          <span>Anfangen</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPendenzStatus(pend.id, 'done')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:brightness-110"
                      >
                        <Check className="h-3 w-3" />
                        <span>Quest abschliessen</span>
                      </button>
                    </div>
                  </div>

                  {subs.length > 0 && (
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {subs.map((sub) => {
                        const isActiveSub = !sub.done && pend.activeSubtaskId === sub.id;
                        const subWorked = formatWorkedAt(sub.workedAt);
                        return (
                          <div
                            key={sub.id}
                            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition ${
                              sub.done
                                ? 'border-emerald-500/30 bg-emerald-950/20 text-slate-400'
                                : isActiveSub
                                ? 'border-amber-400/60 bg-amber-500/10 text-white'
                                : 'border-slate-800 bg-slate-950/60 text-slate-200'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => togglePendenzSubtask(pend.id, sub.id)}
                              className="flex min-w-0 flex-1 items-center gap-2 text-left"
                            >
                              {sub.done ? (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                              ) : (
                                <Square className="h-4 w-4 shrink-0 text-slate-500" />
                              )}
                              <span className={`truncate ${sub.done ? 'line-through text-slate-500' : 'font-semibold'}`}>
                                {sub.label}
                              </span>
                            </button>
                            {!sub.done && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPendenzActiveSubtask(pend.id, isActiveSub ? null : sub.id)
                                }
                                className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                                  isActiveSub
                                    ? 'bg-amber-400 text-slate-950'
                                    : 'border border-slate-700 bg-slate-800 text-slate-300 hover:border-amber-400/50 hover:text-amber-200'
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
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      value={inlineSubtaskInputs[pend.id] ?? ''}
                      onChange={(e) =>
                        setInlineSubtaskInputs((prev) => ({
                          ...prev,
                          [pend.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && inlineSubtaskInputs[pend.id]?.trim()) {
                          e.preventDefault();
                          addPendenzSubtask(pend.id, inlineSubtaskInputs[pend.id]);
                          setInlineSubtaskInputs((prev) => ({ ...prev, [pend.id]: '' }));
                        }
                      }}
                      placeholder="+ Unterschritt hinzufügen (z.B. Folien kürzen)..."
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!inlineSubtaskInputs[pend.id]?.trim()) return;
                        addPendenzSubtask(pend.id, inlineSubtaskInputs[pend.id]);
                        setInlineSubtaskInputs((prev) => ({ ...prev, [pend.id]: '' }));
                      }}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400/50"
                    >
                      + Schritt
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Lernablauf Pipeline (abwählbar pro Schritt) */}
      <div className="rounded-2xl border border-amber-400/35 bg-[#121a2d] p-5 shadow-lg">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-amber-100 sm:text-lg">
              <Layers className="h-5 w-5 text-amber-400" />
              <span>Dein Lernablauf (Schritte einzeln abwählbar · abhaken = XP &amp; Münzen)</span>
            </h2>
            <p className="text-xs text-slate-400">
              Pre-Study → eigene Mindmap → Seminar-Details → Mindmap skinnen → Curveballs &amp; Flashcards (nicht benötigte Schritte einfach mit «Nicht nötig» abwählen)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {wfCounts.skipped > 0 && (
              <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                {wfCounts.skipped} abgewählt
              </span>
            )}
            <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 font-mono-code text-xs font-bold text-emerald-200">
              {wfDoneCount} / {wfTotalCount} abgeschlossen
            </span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {STUDY_WORKFLOW_STEPS.map((step) => {
            const done = Boolean(progress?.workflowSteps?.[step.id]);
            const skipped = isWorkflowStepSkipped(progress, step.id);
            return (
              <div
                key={step.id}
                className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                  skipped
                    ? 'border-slate-800/80 bg-slate-950/50 opacity-65'
                    : done
                    ? 'border-emerald-400/50 bg-emerald-950/25'
                    : 'border-slate-800 bg-slate-900/70 hover:border-amber-400/40'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`text-xs font-bold ${
                        skipped
                          ? 'line-through text-slate-500'
                          : done
                          ? 'text-emerald-200'
                          : 'text-amber-200'
                      }`}
                    >
                      {step.title}
                    </span>
                    {skipped ? (
                      <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                        Optional
                      </span>
                    ) : (
                      <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono-code text-[10px] text-amber-300">
                        +{step.xp} / +{step.coins}M
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
                    {skipped ? 'Für dieses Thema/Projekt als nicht nötig abgewählt.' : step.description}
                  </p>
                </div>

                <div className="mt-3 flex flex-col gap-1.5">
                  {!skipped && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleWorkflowQuickAction(step.id)}
                        className="flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:border-sky-400/50 hover:text-sky-200"
                      >
                        <span>
                          {step.id === 'pre_study'
                            ? 'PDFs ansehen'
                            : step.id === 'mindmap'
                            ? 'Struktur öffnen'
                            : step.id === 'seminar_details'
                            ? 'Notizen / Details'
                            : step.id === 'skin_mindmap'
                            ? copiedBtn === 'skin'
                              ? 'Skin-Prompt kopiert!'
                              : 'Skinning in Gemini'
                            : 'Curveballs starten'}
                        </span>
                        {step.id === 'skin_mindmap' && <ExternalLink className="h-3 w-3" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleWorkflowStep(topic.id, step.id)}
                        className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition ${
                          done
                            ? 'bg-emerald-400 text-slate-950 hover:brightness-95'
                            : 'border border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-400 hover:text-slate-950'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{done ? 'Abgehakt' : 'Abschliessen'}</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleWorkflowStepSkipped(topic.id, step.id)}
                    className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                      skipped
                        ? 'border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    {skipped ? (
                      <>
                        <RotateCcw className="h-3 w-3" />
                        <span>Wieder aktivieren</span>
                      </>
                    ) : (
                      <>
                        <Ban className="h-3 w-3" />
                        <span>Nicht nötig</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* GRINDE Skinning (6 English Criteria) + Sicherheit + Auswendig */}
        <div className="mt-4 grid gap-3 border-t border-slate-800/80 pt-4 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                Mindmap-Qualität (GRINDE-Check)
              </span>
              {!skinningSkipped && (
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono-code text-[11px] font-bold ${
                    skinningStatus.isPerfect
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'bg-slate-800 text-amber-200'
                  }`}
                >
                  {skinningStatus.done}/{skinningStatus.total}{' '}
                  {skinningStatus.isPerfect ? 'Perfekt geskinnt ✓' : 'offen'}
                </span>
              )}
            </div>
            {skinningSkipped ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-900/50 px-3 py-2.5 text-xs text-slate-400">
                <span>Mindmap &amp; GRINDE-Check für dieses Thema abgewählt.</span>
                <button
                  type="button"
                  onClick={() => {
                    if (mindmapSkipped) toggleWorkflowStepSkipped(topic.id, 'mindmap');
                    if (isWorkflowStepSkipped(progress, 'skin_mindmap')) {
                      toggleWorkflowStepSkipped(topic.id, 'skin_mindmap');
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-200 hover:bg-sky-500/25"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Wieder aktivieren</span>
                </button>
              </div>
            ) : (
              <div className="grid gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
                {MINDMAP_SKINNING_CRITERIA.map((crit) => {
                  const checked = Boolean(
                    progress?.skinningChecklist?.[crit.id] || skinningStatus.isPerfect
                  );
                  return (
                    <button
                      key={crit.id}
                      type="button"
                      title={crit.description}
                      onClick={() => toggleSkinningCriterion(topic.id, crit.id)}
                      className={`rounded-xl border p-2 text-left transition ${
                        checked
                          ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-amber-400/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-xs font-bold">
                        <span className="truncate">{crit.letter} · {crit.shortTitle}</span>
                        {checked && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3 lg:col-span-5">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Sicherheitsgefühl (1–5)
              </div>
              <div className="mt-1 flex items-center gap-1">
                {([1, 2, 3, 4, 5] as const).map((lvl) => {
                  const active = (progress?.confidence ?? 0) === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setTopicConfidence(topic.id, lvl)}
                      className={`h-7 w-7 rounded-lg border font-mono-code text-xs font-bold transition ${
                        active
                          ? 'border-amber-400 bg-amber-400 text-slate-950'
                          : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Prüfungs-Abruf
              </div>
              <button
                type="button"
                onClick={() => toggleTopicMemorized(topic.id)}
                className={`mt-1 flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                  progress?.memorized
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-amber-400/50'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                <span>{progress?.memorized ? 'Auswendig' : 'Sitzt auswendig'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setActiveTab('mindmap')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'mindmap'
              ? 'border border-amber-400/40 bg-amber-500/20 text-amber-100'
              : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          Mindmap-Struktur, PDFs &amp; Lernziele
        </button>
        <button
          onClick={() => setActiveTab('primitives')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'primitives'
              ? 'border border-amber-400/40 bg-amber-500/20 text-amber-100'
              : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          Flashcards &amp; Grundbegriffe ({allPrimitives.length})
        </button>
      </div>

      {activeTab === 'mindmap' ? (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left 2 Columns: Expandable Outside-In Mindmap Tree */}
          <div id="topic-mindmap-tree" className="space-y-4 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-amber-100">
                Verästelungen (Von aussen nach innen)
              </h2>
              <button
                onClick={() => setShowAddBranch((v) => !v)}
                className="flex items-center gap-1 rounded-lg border border-dashed border-amber-400/50 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Eigenen Ast hinzufügen</span>
              </button>
            </div>

            {showAddBranch && (
              <form
                onSubmit={handleAddBranchSubmit}
                className="space-y-3 rounded-xl border border-amber-400/40 bg-[#162137] p-4"
              >
                <div className="text-xs font-bold text-amber-200">
                  Eigene Mindmap-Verästelung ergänzen
                </div>
                <input
                  value={branchTitle}
                  onChange={(e) => setBranchTitle(e.target.value)}
                  placeholder="Ast-Titel (z.B. Eselsbrücke fürs Berndeutsche)"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
                <input
                  value={branchSummary}
                  onChange={(e) => setBranchSummary(e.target.value)}
                  placeholder="Kernaussage in 1 Satz"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
                <textarea
                  value={branchDetail}
                  onChange={(e) => setBranchDetail(e.target.value)}
                  rows={2}
                  placeholder="Details, Beispiele oder eigene Verbindung..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddBranch(false)}
                    className="rounded-lg px-3 py-1.5 text-xs text-slate-400 hover:text-white"
                  >
                    Abbrechen
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-amber-400 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
                  >
                    Ast speichern
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {allBranches.map((branch) => {
                const isOpen = Boolean(expandedBranches[branch.id]);
                const isExplored = progress?.exploredBranchIds.includes(branch.id);
                const isStarred = progress?.starredBranchIds.includes(branch.id);

                return (
                  <div
                    key={branch.id}
                    className={`rounded-2xl border transition ${
                      isOpen
                        ? 'border-amber-400/50 bg-[#141e33]'
                        : 'border-slate-800 bg-[#111829] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 p-4">
                      <button
                        onClick={() => handleToggleBranch(branch.id)}
                        className="flex flex-1 items-start gap-3 text-left"
                      >
                        <div className="mt-0.5 rounded-lg bg-slate-800 p-1 text-amber-300">
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-bold text-white">{branch.title}</span>
                            {isExplored && (
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                                Angeschaut
                              </span>
                            )}
                            {branch.isUserAdded && (
                              <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-purple-200">
                                Eigener Ast
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm text-slate-300">{branch.summary}</p>
                          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-300/90">
                            <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                            <span>{branch.curiosityHook}</span>
                          </p>
                        </div>
                      </button>

                      <button
                        onClick={() => toggleBranchStar(topic.id, branch.id)}
                        title="Für späteres Vertiefen nach Interesse vormerken"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-amber-300"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            isStarred ? 'fill-amber-400 text-amber-400' : ''
                          }`}
                        />
                      </button>
                    </div>

                    {isOpen && branch.children.length > 0 && (
                      <div className="space-y-2.5 border-t border-slate-800/90 bg-[#0d1424]/70 p-4 pl-11">
                        {branch.children.map((leaf) => (
                          <div
                            key={leaf.id}
                            className="relative rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 before:absolute before:top-5 before:-left-4 before:h-px before:w-4 before:bg-amber-500/40"
                          >
                            <div className="text-sm font-bold text-emerald-200">{leaf.title}</div>
                            <p className="mt-1 text-sm leading-relaxed text-slate-200">
                              {leaf.detail}
                            </p>
                            {leaf.example && (
                              <div className="mt-2 rounded-lg bg-slate-950/70 px-3 py-1.5 font-mono-code text-xs text-amber-200/90">
                                Beispiel: {leaf.example}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Clickable PDFs, Lernziele, Personal Notes & Abfrage-Verlauf */}
          <div className="space-y-5">
            {/* Clickable Source Files & Custom Links */}
            <div
              id="topic-resources-panel"
              className="rounded-2xl border border-sky-500/30 bg-[#121a2d] p-4"
            >
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
                  <FileText className="h-3.5 w-3.5" />
                  <span>Verknüpfte PDFs &amp; PH-Unterlagen</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddResource((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2 py-1 text-[10px] font-bold text-sky-200 hover:bg-sky-500/25"
                >
                  <Plus className="h-3 w-3" />
                  <span>Link / Mindmap</span>
                </button>
              </div>

              {showAddResource && (
                <form
                  onSubmit={handleAddResourceSubmit}
                  className="mb-3 space-y-2 rounded-xl border border-sky-400/35 bg-slate-900/90 p-3 text-xs"
                >
                  <input
                    value={newResLabel}
                    onChange={(e) => setNewResLabel(e.target.value)}
                    placeholder="Name (z.B. Meine Mindmap / Skript PDF)"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                  />
                  <input
                    value={newResUrl}
                    onChange={(e) => setNewResUrl(e.target.value)}
                    placeholder="Link (Google Drive, PDF, Mindmap-URL...)"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono-code text-[11px] text-white"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={newResKind}
                      onChange={(e) =>
                        setNewResKind(e.target.value as 'pdf' | 'drive' | 'mindmap' | 'link')
                      }
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200"
                    >
                      <option value="pdf">PDF / Skript</option>
                      <option value="mindmap">Mindmap</option>
                      <option value="drive">Google Drive</option>
                      <option value="link">Web-Link</option>
                    </select>
                    <button
                      type="submit"
                      className="rounded-lg bg-sky-400 px-3 py-1 font-bold text-slate-950 hover:bg-sky-300"
                    >
                      Hinzufügen
                    </button>
                  </div>
                </form>
              )}

              <ul className="space-y-2">
                {topic.sourceFiles.map((f) => {
                  const hasCustomUrl = Boolean(state.profile.resourceLinks?.[f]);
                  const isEditing = editingFileLink === f;
                  const isResolving = resolvingFile === f;

                  return (
                    <li
                      key={f}
                      className="rounded-xl border border-slate-800 bg-slate-900/75 p-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => void handleOpenSourceFile(f)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left font-mono-code text-[11px] text-sky-200 hover:text-amber-200"
                          title="Direkt öffnen (lokale PDF/ZIP, gespeicherter Link oder Google Drive)"
                        >
                          {isResolving ? (
                            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-amber-300" />
                          ) : (
                            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                          )}
                          <span className="truncate underline decoration-sky-500/40 underline-offset-2">
                            {f}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (isEditing) {
                              setEditingFileLink(null);
                            } else {
                              setEditingFileLink(f);
                              setFileLinkDraft(state.profile.resourceLinks?.[f] ?? '');
                            }
                          }}
                          title="Direkten Link für diese Datei hinterlegen"
                          className={`rounded-md p-1 transition ${
                            hasCustomUrl
                              ? 'text-emerald-300 hover:bg-slate-800'
                              : 'text-slate-500 hover:bg-slate-800 hover:text-slate-200'
                          }`}
                        >
                          <Link2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {isEditing && (
                        <div className="mt-2 flex gap-1.5">
                          <input
                            type="url"
                            value={fileLinkDraft}
                            onChange={(e) => setFileLinkDraft(e.target.value)}
                            placeholder="https://drive.google.com/..."
                            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono-code text-[10px] text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setResourceLink(f, fileLinkDraft);
                              setEditingFileLink(null);
                            }}
                            className="rounded-lg bg-emerald-400 px-2.5 py-1 text-[10px] font-bold text-slate-950"
                          >
                            OK
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}

                {(progress?.customResources ?? []).map((res) => (
                  <li
                    key={res.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-2"
                  >
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-w-0 flex-1 items-center gap-2 text-xs font-semibold text-emerald-200 hover:text-amber-200"
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span className="truncate">{res.label}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.2 text-[9px] uppercase text-slate-300">
                        {res.kind ?? 'link'}
                      </span>
                    </a>
                    <button
                      type="button"
                      onClick={() => deleteTopicResource(topic.id, res.id)}
                      className="rounded p-1 text-slate-500 hover:text-rose-300"
                      title="Link entfernen"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* PH Lernziele */}
            <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-amber-100">
                  Prüfungs-Lernziele
                </h3>
                <span className="text-[10px] font-semibold text-emerald-300">
                  +10 XP · +5 M pro Ziel
                </span>
              </div>
              <div className="space-y-2">
                {topic.lernziele.map((lz, idx) => {
                  const checked = progress?.completedLernziele.includes(idx) ?? false;
                  return (
                    <button
                      key={idx}
                      onClick={() => toggleLernziel(topic.id, idx)}
                      className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left text-xs transition ${
                        checked
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
                          : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <CheckCircle2
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          checked ? 'text-emerald-400' : 'text-slate-600'
                        }`}
                      />
                      <span>{lz}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Personal Notes */}
            <div
              id="topic-notes-panel"
              className="rounded-2xl border border-slate-800 bg-[#121a2d] p-4"
            >
              <h3 className="mb-2 font-display text-base font-bold text-amber-100">
                Eigene Gedanken / Seminar-Details
              </h3>
              <textarea
                value={progress?.personalNotes ?? ''}
                onChange={(e) => updatePersonalNotes(topic.id, e.target.value)}
                rows={4}
                placeholder="Notiere hier Details aus dem Seminar, eigene Beispiele oder Skinning-Ideen (wird beim Obsidian-Export mitgenommen)..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 p-3 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            {/* Abfrage-Verlauf */}
            <div className="rounded-2xl border border-emerald-500/25 bg-[#121a2d] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-emerald-200">
                  Abfrage-Verlauf ({topicQuestions.length})
                </h3>
                {topicQuestions.length > 0 && (
                  <div className="flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setQuestionFilter('all')}
                      className={`rounded-md px-2 py-0.5 font-semibold ${
                        questionFilter === 'all'
                          ? 'bg-emerald-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Alle
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuestionFilter('open')}
                      className={`rounded-md px-2 py-0.5 font-semibold ${
                        questionFilter === 'open'
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Noch offen
                    </button>
                  </div>
                )}
              </div>

              {filteredTopicQuestions.length === 0 ? (
                <p className="text-xs text-slate-400">
                  {topicQuestions.length === 0
                    ? 'Noch keine abgefragten Gemini-Fragen zu diesem Thema gespeichert.'
                    : 'Alle protokollierten Fragen zu diesem Thema sitzen bereits!'}
                </p>
              ) : (
                <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
                  {filteredTopicQuestions.map((q) => (
                    <div
                      key={q.id}
                      className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                            q.result === 'correct'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : q.result === 'partial'
                              ? 'bg-amber-500/20 text-amber-200'
                              : 'bg-rose-500/20 text-rose-200'
                          }`}
                        >
                          {q.result === 'correct'
                            ? '✅ Gewusst'
                            : q.result === 'partial'
                            ? '🟡 Teilweise'
                            : '❌ Noch üben'}
                        </span>
                        <span className="font-mono-code text-[10px] text-slate-500">
                          {q.timestamp.slice(0, 10)}
                        </span>
                      </div>
                      <div className="mt-1.5 font-semibold text-slate-100">{q.question}</div>
                      {q.userAnswerSummary && (
                        <div className="mt-1 text-[11px] text-slate-300">
                          Deine Antwort: {q.userAnswerSummary}
                        </div>
                      )}
                      {(q.idealAnswer || q.tip) && (
                        <div className="mt-1 text-[11px] text-slate-400">
                          {q.idealAnswer ? `Ziel: ${q.idealAnswer}` : ''}
                          {q.idealAnswer && q.tip ? ' · ' : ''}
                          {q.tip ? `Tipp: ${q.tip}` : ''}
                        </div>
                      )}
                      {q.result !== 'correct' && (
                        <button
                          type="button"
                          onClick={() => markQuestionMastered(q.id)}
                          className="mt-2 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200 hover:bg-emerald-400 hover:text-slate-950"
                        >
                          ✓ Sitzt jetzt
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Flashcards & Grundbegriffe Tab */
        <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-amber-100">
                Flashcards &amp; Kernbegriffe
              </h2>
              <p className="text-xs text-slate-400">
                Nur die wichtigsten Grundbegriffe — wahlweise im Flashcard-Abfragemodus oder als Übersicht (+5 XP / +3 M pro Karte).
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {allPrimitives.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFlashcardQuizMode((v) => !v);
                    setFlashcardFlipped(false);
                  }}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    flashcardQuizMode
                      ? 'bg-amber-400 text-slate-950'
                      : 'border border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>{flashcardQuizMode ? 'Alle Karten zeigen' : 'Flashcard-Abfrage starten'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowAddPrimitive((v) => !v)}
                className="flex items-center gap-1 rounded-xl border border-dashed border-sky-400/50 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/20"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Eigene Flashcard</span>
              </button>
            </div>
          </div>

          {showAddPrimitive && (
            <form
              onSubmit={handleAddPrimitiveSubmit}
              className="mb-5 grid gap-3 rounded-xl border border-sky-400/40 bg-slate-900/80 p-4 md:grid-cols-3"
            >
              <input
                value={newPrimTerm}
                onChange={(e) => setNewPrimTerm(e.target.value)}
                placeholder="Vorderseite / Begriff"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
              <input
                value={newPrimDef}
                onChange={(e) => setNewPrimDef(e.target.value)}
                placeholder="Rückseite / Erklärung"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
              <div className="flex gap-2">
                <input
                  value={newPrimExample}
                  onChange={(e) => setNewPrimExample(e.target.value)}
                  placeholder="Beispiel (optional)"
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-sky-400 px-3 py-2 text-xs font-bold text-slate-950"
                >
                  Speichern
                </button>
              </div>
            </form>
          )}

          {allPrimitives.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
              Noch keine Flashcards für dieses Thema hinterlegt — lege oben einfach deine erste eigene Flashcard an!
            </div>
          ) : flashcardQuizMode && activeFlashcard ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-amber-400/40 bg-slate-900/90 p-6 text-center shadow-xl">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Flashcard {(flashcardIndex % allPrimitives.length) + 1} von {allPrimitives.length}
              </div>
              <h3 className="mt-3 font-display text-2xl font-bold text-white">
                {activeFlashcard.term}
              </h3>

              {!flashcardFlipped ? (
                <button
                  type="button"
                  onClick={() => setFlashcardFlipped(true)}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-2.5 text-xs font-bold text-slate-950 hover:brightness-110"
                >
                  <span>Antwort aufdecken</span>
                  <kbd className="hidden rounded border border-amber-950/30 bg-amber-950/10 px-1.5 py-0.5 font-mono-code text-[10px] sm:inline">
                    Space
                  </kbd>
                </button>
              ) : (
                <div className="mt-5 space-y-3 border-t border-slate-800 pt-4 text-left">
                  <p className="text-sm leading-relaxed text-slate-100">
                    {activeFlashcard.definition}
                  </p>
                  {activeFlashcard.example && (
                    <div className="rounded-lg bg-slate-950 px-3 py-2 font-mono-code text-xs text-amber-200">
                      Beispiel: {activeFlashcard.example}
                    </div>
                  )}
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFlashcardFlipped(false);
                        setFlashcardIndex((i) => i + 1);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:text-white"
                    >
                      <span>Nochmal später</span>
                      <kbd className="hidden rounded border border-slate-600 bg-slate-900/70 px-1 font-mono-code text-[10px] opacity-80 sm:inline">
                        1
                      </kbd>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const already = progress?.masteredPrimitives.includes(activeFlashcard.id);
                        if (!already) {
                          togglePrimitiveMastered(topic.id, activeFlashcard.id);
                        }
                        setFlashcardFlipped(false);
                        setFlashcardIndex((i) => i + 1);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 hover:brightness-110"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>
                        {progress?.masteredPrimitives.includes(activeFlashcard.id)
                          ? 'Sitzt! Weiter'
                          : 'Sitzt! (+5 XP, +3 M)'}
                      </span>
                      <kbd className="hidden rounded border border-emerald-950/30 bg-emerald-950/10 px-1 font-mono-code text-[10px] sm:inline">
                        2 / 3
                      </kbd>
                    </button>
                  </div>
                </div>
              )}
              <div className="mt-4 hidden text-[11px] text-slate-400 sm:block">
                Tastatur: Space = Aufdecken · 1 = Nochmal später · 2 / 3 = Sitzt!
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {allPrimitives.map((prim) => {
                const done = progress?.masteredPrimitives.includes(prim.id) ?? false;
                return (
                  <div
                    key={prim.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                      done
                        ? 'border-emerald-500/40 bg-emerald-500/10'
                        : 'border-slate-700 bg-slate-900/70'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold text-amber-200">{prim.term}</div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                        {prim.definition}
                      </p>
                      {prim.example && (
                        <div className="mt-2 rounded-lg bg-slate-950/70 px-2.5 py-1.5 font-mono-code text-[11px] text-slate-300">
                          {prim.example}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => togglePrimitiveMastered(topic.id, prim.id)}
                      className={`mt-4 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                        done
                          ? 'bg-emerald-500/20 text-emerald-200'
                          : 'bg-slate-800 text-slate-300 hover:bg-amber-400 hover:text-slate-950'
                      }`}
                    >
                      {done ? (
                        <span>✓ Sitzt im Kopf</span>
                      ) : (
                        <>
                          <span>Als verstanden abhaken</span>
                          <span className="inline-flex items-center gap-0.5 text-[10px] opacity-80">
                            (+5 XP / <Coins className="h-2.5 w-2.5" />3)
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
