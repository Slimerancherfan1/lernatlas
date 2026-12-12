import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  GitBranch,
  Headphones,
  Lightbulb,
  Plus,
  Sparkles,
  Star,
  Swords,
  Zap,
} from 'lucide-react';
import {
  buildTopicStudyPrompt,
  launchWithPrompt,
  resolveGeminiChatUrl,
  resolveNotebookUrl,
} from '../services/geminiBridge';
import { useLearningStore } from '../store/useLearningStore';
import { TopicRegion } from '../types/learning';
import { downloadMarkdownFile, exportTopicToObsidianMarkdown } from '../utils/obsidian';
import { formatRelativeDue } from '../utils/spacedRepetition';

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
    addPersonalBranch,
    updatePersonalNotes,
    markQuestionMastered,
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
  const [copiedBtn, setCopiedBtn] = useState<'notebook' | 'chat' | null>(null);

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

  const allBranches = [...topic.boneStructure, ...(progress?.personalBranches ?? [])];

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
              <span>{copiedBtn === 'chat' ? 'Kopiert!' : 'Gemini Live'}</span>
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
          Mindmap-Verästelungen & Lernziele
        </button>
        <button
          onClick={() => setActiveTab('primitives')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'primitives'
              ? 'border border-amber-400/40 bg-amber-500/20 text-amber-100'
              : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          Primitives (Optional: {topic.primitives.length} Grundbegriffe)
        </button>
      </div>

      {activeTab === 'mindmap' ? (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left 2 Columns: Expandable Outside-In Mindmap Tree */}
          <div className="space-y-4 lg:col-span-2">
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
                    Speichern (+20 XP)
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
                              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                                Erschlossen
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

          {/* Right Column: Lernziele, Personal Notes & Source Files */}
          <div className="space-y-5">
            {/* PH Lernziele */}
            <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-4">
              <h3 className="mb-3 font-display text-base font-bold text-amber-100">
                Prüfungs-Lernziele
              </h3>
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
            <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-4">
              <h3 className="mb-2 font-display text-base font-bold text-amber-100">
                Eigene Gedanken / Eselsbrücken
              </h3>
              <textarea
                value={progress?.personalNotes ?? ''}
                onChange={(e) => updatePersonalNotes(topic.id, e.target.value)}
                rows={4}
                placeholder="Notiere hier eigene Beispiele, Querverbindungen oder Fragen (wird beim Obsidian-Export mitgenommen)..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 p-3 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            {/* Abfrage-Verlauf (Gemini-Fragen zu diesem Thema) */}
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

            {/* Source Files */}
            <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-4">
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <FileText className="h-3.5 w-3.5" />
                <span>Verknüpfte PH-Unterlagen</span>
              </h3>
              <ul className="space-y-1.5">
                {topic.sourceFiles.map((f) => (
                  <li
                    key={f}
                    className="truncate rounded-lg bg-slate-900/70 px-2.5 py-1.5 font-mono-code text-[11px] text-slate-300"
                    title={f}
                  >
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : (
        /* Optional Primitives Tab */
        <div className="rounded-2xl border border-slate-800 bg-[#121a2d] p-5">
          <div className="mb-4">
            <h2 className="font-display text-lg font-bold text-amber-100">
              Kompakte Primitives (nur die wichtigsten Kernbegriffe)
            </h2>
            <p className="text-xs text-slate-400">
              Kein endloser Karteikarten-Stapel – nur die wenigen Grundbegriffe, die sitzen müssen,
              damit du frei kombinieren kannst.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {topic.primitives.map((prim) => {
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
                    <div className="mt-2 rounded-lg bg-slate-950/70 px-2.5 py-1.5 font-mono-code text-[11px] text-slate-300">
                      {prim.example}
                    </div>
                  </div>
                  <button
                    onClick={() => togglePrimitiveMastered(topic.id, prim.id)}
                    className={`mt-4 rounded-lg py-1.5 text-xs font-semibold transition ${
                      done
                        ? 'bg-emerald-500/20 text-emerald-200'
                        : 'bg-slate-800 text-slate-300 hover:bg-amber-400 hover:text-slate-950'
                    }`}
                  >
                    {done ? '✓ Sitzt im Kopf' : 'Als verstanden abhaken'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
