import { DEFAULT_GEMINI_LINKS } from '../data/starterData';
import { HERO_CLASSES } from '../data/rpgSystem';
import {
  BossQuestion,
  CurveballQuestion,
  GeminiLinksConfig,
  LearningState,
  MindmapBranch,
  PendenzCategory,
  QuizQuestionOutcome,
  QuizQuestionRecord,
  StudyWorkflowStepId,
  TopicRegion,
} from '../types/learning';
import {
  computePendenzPriority,
  formatDueCountdown,
  formatEffort,
  toLocalDateKey,
} from '../utils/companionGuide';
import {
  computeSubjectReadiness,
  getSkinningProgress,
  MINDMAP_SKINNING_CRITERIA,
} from '../utils/examReadiness';
import { formatRelativeDue, getDecayStatus } from '../utils/spacedRepetition';
import {
  getWorkflowProgressCounts,
  getWorkflowStepDef,
  isWorkflowStepSkipped,
  STUDY_WORKFLOW_STEPS,
} from '../utils/workflow';

export type BridgeFocusMode = 'auto' | 'pendenzen' | 'linguistik' | 'bible' | 'books';

export const GEMINI_LOG_SCHEMA = 'LERNATLAS_SYNC_LOG_V1';

export interface ImportedSessionReview {
  itemType: 'topic' | 'bible' | 'book';
  itemId: string;
  quality: 1 | 2 | 3 | 4 | 5;
  summary: string;
}

export interface ImportedSessionPendenz {
  title: string;
  category: PendenzCategory;
  kindLabel: string;
  dueDate: string;
  dueTime?: string;
  estimatedMinutes: number;
  notes?: string;
}

export interface ImportedQuestionItem {
  itemType: 'topic' | 'bible' | 'book';
  itemId: string;
  question: string;
  userAnswerSummary?: string;
  result: QuizQuestionOutcome;
  idealAnswer?: string;
  tip?: string;
}

export interface ImportedLernzielCompletion {
  topicId: string;
  index: number;
}

export interface ImportedPersonalNote {
  topicId: string;
  note: string;
}

export interface ImportedSessionSummary {
  sessionId: string;
  date?: string;
  sessionSummary?: string;
  questions: ImportedQuestionItem[];
  reviews: ImportedSessionReview[];
  completedLernziele: ImportedLernzielCompletion[];
  notes: ImportedPersonalNote[];
  newPendenzen: ImportedSessionPendenz[];
  completedPendenzen: string[];
}

export function normalizeExternalUrl(raw: string | undefined, fallback: string): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return fallback;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function resolveGeminiChatUrl(links?: Partial<GeminiLinksConfig>): string {
  return normalizeExternalUrl(links?.geminiChatUrl, DEFAULT_GEMINI_LINKS.geminiChatUrl);
}

export function resolveNotebookUrl(links?: Partial<GeminiLinksConfig>, subjectId?: string): string {
  if (subjectId && links?.subjectNotebookUrls?.[subjectId]?.trim()) {
    return normalizeExternalUrl(links.subjectNotebookUrls[subjectId], DEFAULT_GEMINI_LINKS.notebookUrl);
  }
  return normalizeExternalUrl(links?.notebookUrl, DEFAULT_GEMINI_LINKS.notebookUrl);
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function launchWithPrompt(prompt: string, url: string): Promise<boolean> {
  const copyPromise = copyTextToClipboard(prompt);
  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  return copyPromise;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function collectSubjectNameMap(state: LearningState): Map<string, string> {
  const map = new Map<string, string>();
  map.set('ph-nms', 'Deutsch · Linguistik (PH NMS)');
  for (const s of state.profile.customSubjects ?? []) {
    map.set(s.id, s.name);
  }
  return map;
}

function getSortedOpenPendenzen(state: LearningState) {
  return [...(state.pendenzen ?? [])]
    .filter((p) => p.status !== 'done')
    .sort((a, b) => computePendenzPriority(b).score - computePendenzPriority(a).score);
}

function collectQuestionDigest(state: LearningState): {
  openQuestions: QuizQuestionRecord[];
  solvedQuestions: QuizQuestionRecord[];
} {
  const history = state.profile.questionHistory ?? [];
  const latestByKey = new Map<string, QuizQuestionRecord>();
  for (const item of history) {
    const key = `${item.itemId}::${item.question.trim().toLowerCase()}`;
    if (!latestByKey.has(key)) {
      latestByKey.set(key, item);
    }
  }
  const openQuestions: QuizQuestionRecord[] = [];
  const solvedQuestions: QuizQuestionRecord[] = [];
  for (const item of latestByKey.values()) {
    if (item.result === 'correct') {
      if (solvedQuestions.length < 12) solvedQuestions.push(item);
    } else if (openQuestions.length < 15) {
      openQuestions.push(item);
    }
  }
  return { openQuestions, solvedQuestions };
}

export function buildProgressSnapshotMarkdown(
  state: LearningState,
  allTopics: TopicRegion[]
): string {
  const todayStr = toLocalDateKey();
  const timeStr = new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
  const subjectNames = collectSubjectNameMap(state);
  const openPendenzen = getSortedOpenPendenzen(state);
  const donePendenzen = [...(state.pendenzen ?? [])]
    .filter((p) => p.status === 'done')
    .sort((a, b) => (b.completedAt ?? b.createdAt).localeCompare(a.completedAt ?? a.createdAt))
    .slice(0, 6);

  const lines: string[] = [];
  lines.push('# LernAtlas – Aktueller Lernstand');
  lines.push(`Stand: ${todayStr}, ${timeStr} Uhr`);
  lines.push('');
  lines.push(
    '> **Hinweis für Gemini / Gemini Notebook:** Dies ist der aktuelle Stand aus dem LernAtlas-Cockpit (PH NMS). Baue direkt darauf auf, wiederhole keine bereits sicher sitzenden Inhalte unnötig und berücksichtige dringende Prüfungen, Pendenzen und Spaced-Repetition-Fälligkeiten.'
  );
  lines.push('');

  lines.push('## 1. Profil & Tages-Quests');
  const heroClassName =
    HERO_CLASSES.find((c) => c.id === state.profile.heroClass)?.name ?? 'Noch nicht gewählt';
  lines.push(
    `- **Level:** ${state.profile.level} (${state.profile.xp} XP) | **Münzen:** ${state.profile.coins ?? 0} | **Streak:** ${state.profile.streakDays} Tage | **Klasse:** ${heroClassName}`
  );
  for (const q of state.profile.dailyQuests) {
    lines.push(`- [${q.completed ? 'x' : ' '}] ${q.title}: ${q.description} (${q.progress}/${q.target})`);
  }
  lines.push('');

  lines.push('## 2. Offene Prüfungen & Pendenzen (priorisiert)');
  if (openPendenzen.length === 0) {
    lines.push('- Keine offenen Prüfungen oder Pendenzen.');
  } else {
    for (const p of openPendenzen) {
      const due = formatDueCountdown(p.dueDate, p.dueTime);
      const subj = p.subjectId ? subjectNames.get(p.subjectId) ?? p.subjectId : 'Allgemein';
      const statusTxt = p.status === 'in_progress' ? 'In Arbeit' : 'Offen';
      lines.push(
        `- **[${p.id}] ${p.kindLabel}: ${p.title}** (${subj}) — Frist: ${p.dueDate}${p.dueTime ? ' ' + p.dueTime : ''} (${due.text}) | Aufwand: ~${formatEffort(p.estimatedMinutes)} | Status: ${statusTxt}`
      );
      if (p.notes?.trim()) {
        lines.push(`  - Notiz: ${p.notes.trim()}`);
      }
      if (p.subtasks && p.subtasks.length > 0) {
        const openSubs = p.subtasks.filter((s) => !s.done).map((s) => s.label);
        const doneSubs = p.subtasks.filter((s) => s.done).map((s) => s.label);
        if (doneSubs.length > 0) lines.push(`  - Erledigte Schritte: ${doneSubs.join(', ')}`);
        if (openSubs.length > 0) lines.push(`  - Offene Schritte: ${openSubs.join(', ')}`);
      }
    }
  }
  if (donePendenzen.length > 0) {
    lines.push('');
    lines.push('### Kürzlich erledigt');
    for (const p of donePendenzen) {
      lines.push(`- [x] ${p.kindLabel}: ${p.title} (${p.dueDate})`);
    }
  }
  lines.push('');

  lines.push('## 3. Lernstand nach Fach & Thema');
  const topicsBySubject = new Map<string, TopicRegion[]>();
  for (const t of allTopics) {
    const arr = topicsBySubject.get(t.subjectId) ?? [];
    arr.push(t);
    topicsBySubject.set(t.subjectId, arr);
  }

  for (const [subjId, topics] of topicsBySubject.entries()) {
    const subjName = subjectNames.get(subjId) ?? subjId;
    const report = computeSubjectReadiness(subjId, subjName, topics, state);
    const spickerTxt = report.config.spickerAllowed
      ? `Spicker erlaubt (${report.config.spickerStatus})`
      : 'Ohne Spicker';
    const bossTxt = report.bossSummary.lastAttempt
      ? `Letzter Boss: ${Math.round(report.bossSummary.lastAttempt.ratio * 100)}% (${report.bossSummary.attempts}×)`
      : 'Boss: noch offen';
    lines.push(
      `### ${subjName} — Prüfungsreife: ${report.overallScore}% (${report.verdictLabel}) | ${spickerTxt} | ${bossTxt}`
    );
    if (report.blockers.length > 0) {
      lines.push(`- **Offene Blocker:** ${report.blockers.slice(0, 4).join(' ; ')}`);
    }
    for (const t of topics) {
      const p = state.topicProgress[t.id];
      const decay = getDecayStatus(p);
      const mastery = p?.mastery ?? 0;
      const status = p?.status ?? 'unexplored';
      const dueLabel =
        status === 'unexplored'
          ? 'Noch nicht begonnen'
          : `${decay.toUpperCase()} (${formatRelativeDue(p?.nextReviewAt ?? null)})`;

      const wfCounts = getWorkflowProgressCounts(p);
      const skin = getSkinningProgress(p);
      const confTxt = p?.confidence ? `Sicherheit ${p.confidence}/5` : 'Sicherheit offen';
      const memTxt = p?.memorized ? 'Auswendig ✓' : 'Auswendig offen';
      const wfSummary = `${wfCounts.done}/${wfCounts.total} Schritte (${STUDY_WORKFLOW_STEPS.map(
        (s) =>
          `${
            isWorkflowStepSkipped(p, s.id)
              ? '⏭️'
              : p?.workflowSteps?.[s.id]
              ? '✓'
              : '⬜'
          } ${s.shortLabel}`
      ).join(', ')})`;

      lines.push(
        `- **[${t.id}] Thema ${t.number}: ${t.title}** — Status: ${status} | Mastery: ${mastery}% | GRINDE: ${skin.done}/${skin.total} | ${confTxt} | ${memTxt} | Ablauf: ${wfSummary} | Spaced Repetition: ${dueLabel}`
      );
      if (p) {
        const exploredBranches = t.boneStructure
          .filter((b) => p.exploredBranchIds.includes(b.id))
          .map((b) => b.title);
        const starredBranches = t.boneStructure
          .filter((b) => p.starredBranchIds.includes(b.id))
          .map((b) => b.title);
        const openLernziele = t.lernziele
          .map((lz, idx) => ({ lz, idx }))
          .filter(({ idx }) => !p.completedLernziele.includes(idx))
          .map(({ lz, idx }) => `[${idx}] ${lz}`);
        const doneLernzieleCount = p.completedLernziele.length;

        if (exploredBranches.length > 0) {
          lines.push(`  - Erschlossene Äste: ${exploredBranches.join(', ')}`);
        }
        if (starredBranches.length > 0) {
          lines.push(`  - Mit Stern markiert: ${starredBranches.join(', ')}`);
        }
        if (t.lernziele.length > 0) {
          lines.push(`  - Lernziele: ${doneLernzieleCount}/${t.lernziele.length} abgehakt${openLernziele.length > 0 ? ` | Offen: ${openLernziele.join(' ; ')}` : ''}`);
        }
        if (p.personalNotes.trim()) {
          lines.push(`  - Eigene Notizen: ${p.personalNotes.trim().replace(/\n+/g, ' / ')}`);
        }
        if (p.personalBranches.length > 0) {
          lines.push(`  - Eigene Mindmap-Äste: ${p.personalBranches.map((b) => `${b.title} (${b.summary})`).join(' | ')}`);
        }
      }
    }
    lines.push('');
  }

  lines.push('## 4. Bibelverse (Primitives-Forge)');
  for (const v of state.bibleVerses) {
    lines.push(`- **[${v.id}] ${v.reference}** (${v.theme}) — Mastery: ${v.mastery}% | Streak: ${v.streak} | ${formatRelativeDue(v.nextReviewAt)}`);
  }
  lines.push('');

  lines.push('## 5. Bücher & Kern-Facts');
  for (const b of state.books) {
    const mastered = b.facts.filter((f) => f.mastered).length;
    const openFacts = b.facts.filter((f) => !f.mastered).map((f) => f.text);
    lines.push(`- **[${b.id}] ${b.title}** (${b.author}) — ${mastered}/${b.facts.length} Facts gemeistert`);
    if (openFacts.length > 0) {
      lines.push(`  - Offene Facts: ${openFacts.slice(0, 4).join(' ; ')}`);
    }
  }
  lines.push('');

  lines.push('## 6. Letzte Abfrage-Fragen & Schwachstellen (für gezielte Wiederholung)');
  const { openQuestions, solvedQuestions } = collectQuestionDigest(state);
  lines.push('### Noch offen / wacklig (bitte gezielt nochmals abfragen!)');
  if (openQuestions.length === 0) {
    lines.push('- Aktuell keine offenen Schwachstellen protokolliert.');
  } else {
    for (const q of openQuestions) {
      const tag = q.result === 'partial' ? 'TEILWEISE' : 'OFFEN';
      lines.push(
        `- **[${q.itemId}] (${tag})** Frage: "${q.question}"${q.tip ? ` | Tipp: ${q.tip}` : ''}${q.idealAnswer ? ` | Ziel: ${q.idealAnswer}` : ''}`
      );
    }
  }
  lines.push('');
  lines.push('### Kürzlich sicher beantwortet (nicht sofort wiederholen)');
  if (solvedQuestions.length === 0) {
    lines.push('- Noch keine abgefragten Fragen gespeichert.');
  } else {
    for (const q of solvedQuestions) {
      lines.push(`- **[${q.itemId}] (GEWUSST)** ${q.question}`);
    }
  }
  lines.push('');

  lines.push('## 7. Letzte Aktivitäten');
  for (const act of state.profile.activityLog.slice(0, 10)) {
    lines.push(`- ${act.timestamp.slice(0, 10)}: ${act.label} (+${act.xpEarned} XP)`);
  }

  return lines.join('\n');
}

export function buildProgressSnapshotHtml(
  state: LearningState,
  allTopics: TopicRegion[]
): string {
  const todayStr = toLocalDateKey();
  const timeStr = new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
  const subjectNames = collectSubjectNameMap(state);
  const openPendenzen = getSortedOpenPendenzen(state);
  const donePendenzen = [...(state.pendenzen ?? [])]
    .filter((p) => p.status === 'done')
    .sort((a, b) => (b.completedAt ?? b.createdAt).localeCompare(a.completedAt ?? a.createdAt))
    .slice(0, 6);

  const topicsBySubject = new Map<string, TopicRegion[]>();
  for (const t of allTopics) {
    const arr = topicsBySubject.get(t.subjectId) ?? [];
    arr.push(t);
    topicsBySubject.set(t.subjectId, arr);
  }

  const pendenzenRows = openPendenzen
    .map((p) => {
      const due = formatDueCountdown(p.dueDate, p.dueTime);
      const subj = p.subjectId ? subjectNames.get(p.subjectId) ?? p.subjectId : 'Allgemein';
      const openSubs = (p.subtasks ?? []).filter((s) => !s.done).map((s) => s.label);
      const details = [
        p.notes?.trim() ? `Notiz: ${p.notes.trim()}` : '',
        openSubs.length > 0 ? `Offene Schritte: ${openSubs.join(', ')}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
      return `<tr>
        <td><code>${escapeHtml(p.id)}</code></td>
        <td><strong>${escapeHtml(p.kindLabel)}</strong>: ${escapeHtml(p.title)}<br/><small>${escapeHtml(subj)}${details ? ' — ' + escapeHtml(details) : ''}</small></td>
        <td>${escapeHtml(p.dueDate)}${p.dueTime ? ' ' + escapeHtml(p.dueTime) : ''} (${escapeHtml(due.text)})</td>
        <td>~${escapeHtml(formatEffort(p.estimatedMinutes))}</td>
        <td>${p.status === 'in_progress' ? 'In Arbeit' : 'Offen'}</td>
      </tr>`;
    })
    .join('\n');

  const topicSections = Array.from(topicsBySubject.entries())
    .map(([subjId, topics]) => {
      const rows = topics
        .map((t) => {
          const p = state.topicProgress[t.id];
          const decay = getDecayStatus(p);
          const mastery = p?.mastery ?? 0;
          const status = p?.status ?? 'unexplored';
          const dueLabel =
            status === 'unexplored'
              ? 'Noch nicht begonnen'
              : `${decay.toUpperCase()} (${formatRelativeDue(p?.nextReviewAt ?? null)})`;
          const extras: string[] = [];
          if (p) {
            const starred = t.boneStructure
              .filter((b) => p.starredBranchIds.includes(b.id))
              .map((b) => b.title);
            const openLz = t.lernziele
              .map((lz, idx) => ({ lz, idx }))
              .filter(({ idx }) => !p.completedLernziele.includes(idx))
              .map(({ lz, idx }) => `[${idx}] ${lz}`);
            if (starred.length) extras.push(`Markiert: ${starred.join(', ')}`);
            if (t.lernziele.length) {
              extras.push(
                `Lernziele: ${p.completedLernziele.length}/${t.lernziele.length}${openLz.length ? ` (Offen: ${openLz.join('; ')})` : ''}`
              );
            }
            if (p.personalNotes.trim()) {
              extras.push(`Notizen: ${p.personalNotes.trim().replace(/\n+/g, ' / ')}`);
            }
            if (p.personalBranches.length) {
              extras.push(`Eigene Äste: ${p.personalBranches.map((b) => b.title).join(', ')}`);
            }
          }
          const wfCounts = getWorkflowProgressCounts(p);
          const wfText = `${wfCounts.done}/${wfCounts.total} (${STUDY_WORKFLOW_STEPS.map(
            (s) =>
              `${
                isWorkflowStepSkipped(p, s.id)
                  ? '⏭️'
                  : p?.workflowSteps?.[s.id]
                  ? '✓'
                  : '⬜'
              } ${s.shortLabel}`
          ).join(', ')})`;
          extras.unshift(`Ablauf: ${wfText}`);
          return `<tr>
            <td><code>${escapeHtml(t.id)}</code></td>
            <td><strong>${t.number}. ${escapeHtml(t.title)}</strong>${extras.length ? `<br/><small>${escapeHtml(extras.join(' | '))}</small>` : ''}</td>
            <td>${escapeHtml(status)}</td>
            <td>${mastery}%</td>
            <td>${escapeHtml(dueLabel)}</td>
          </tr>`;
        })
        .join('\n');

      return `<h3>${escapeHtml(subjectNames.get(subjId) ?? subjId)}</h3>
      <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%;font-size:10pt;">
        <thead><tr><th>ID</th><th>Thema &amp; Details</th><th>Status</th><th>Mastery</th><th>Wiederholung</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
    })
    .join('\n');

  const versesList = state.bibleVerses
    .map(
      (v) =>
        `<li><code>${escapeHtml(v.id)}</code> <strong>${escapeHtml(v.reference)}</strong> (${escapeHtml(v.theme)}) — Mastery: ${v.mastery}% | Streak: ${v.streak} | ${escapeHtml(formatRelativeDue(v.nextReviewAt))}</li>`
    )
    .join('\n');

  const booksList = state.books
    .map((b) => {
      const mastered = b.facts.filter((f) => f.mastered).length;
      const openFacts = b.facts.filter((f) => !f.mastered).map((f) => f.text);
      return `<li><code>${escapeHtml(b.id)}</code> <strong>${escapeHtml(b.title)}</strong> (${escapeHtml(b.author)}) — ${mastered}/${b.facts.length} Facts gemeistert${openFacts.length ? `<br/><small>Offen: ${escapeHtml(openFacts.slice(0, 4).join(' ; '))}</small>` : ''}</li>`;
    })
    .join('\n');

  const activityList = state.profile.activityLog
    .slice(0, 10)
    .map((a) => `<li>${escapeHtml(a.timestamp.slice(0, 10))}: ${escapeHtml(a.label)} (+${a.xpEarned} XP)</li>`)
    .join('\n');

  const questList = state.profile.dailyQuests
    .map((q) => `<li>${q.completed ? '✅' : '⬜'} <strong>${escapeHtml(q.title)}</strong>: ${escapeHtml(q.description)} (${q.progress}/${q.target})</li>`)
    .join('\n');

  const { openQuestions: htmlOpenQ, solvedQuestions: htmlSolvedQ } = collectQuestionDigest(state);
  const openQuestionsHtml =
    htmlOpenQ.length === 0
      ? '<p>Aktuell keine offenen Schwachstellen protokolliert.</p>'
      : `<ul>${htmlOpenQ
          .map(
            (q) =>
              `<li><code>${escapeHtml(q.itemId)}</code> <strong>[${q.result === 'partial' ? 'TEILWEISE' : 'OFFEN'}]</strong> ${escapeHtml(q.question)}${
                q.tip ? `<br/><small>Tipp: ${escapeHtml(q.tip)}</small>` : ''
              }</li>`
          )
          .join('\n')}</ul>`;

  const solvedQuestionsHtml =
    htmlSolvedQ.length === 0
      ? '<p>Noch keine abgefragten Fragen gespeichert.</p>'
      : `<ul>${htmlSolvedQ
          .map(
            (q) =>
              `<li><code>${escapeHtml(q.itemId)}</code> <strong>[GEWUSST]</strong> ${escapeHtml(q.question)}</li>`
          )
          .join('\n')}</ul>`;

  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>LernAtlas – Aktueller Lernstand</title>
</head>
<body style="font-family:Arial,sans-serif;line-height:1.45;color:#111827;">
  <h1>LernAtlas – Aktueller Lernstand</h1>
  <p><strong>Aktualisiert:</strong> ${escapeHtml(todayStr)}, ${escapeHtml(timeStr)} Uhr | <strong>Level:</strong> ${state.profile.level} (${state.profile.xp} XP) | <strong>Münzen:</strong> ${state.profile.coins ?? 0} | <strong>Streak:</strong> ${state.profile.streakDays} Tage</p>
  <p><em>Hinweis für Gemini &amp; Gemini Notebook: Baue direkt auf diesem Lernstand auf, frage offene/wacklige Fragen sowie überfällige Gebiete zuerst ab und beachte dringende Prüfungen und Pendenzen.</em></p>

  <h2>1. Tages-Quests</h2>
  <ul>${questList}</ul>

  <h2>2. Offene Prüfungen &amp; Pendenzen</h2>
  ${
    openPendenzen.length === 0
      ? '<p>Keine offenen Prüfungen oder Pendenzen.</p>'
      : `<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%;font-size:10pt;">
          <thead><tr><th>ID</th><th>Aufgabe / Prüfung</th><th>Frist</th><th>Aufwand</th><th>Status</th></tr></thead>
          <tbody>${pendenzenRows}</tbody>
        </table>`
  }
  ${
    donePendenzen.length > 0
      ? `<p><strong>Kürzlich erledigt:</strong> ${donePendenzen.map((p) => escapeHtml(`${p.kindLabel}: ${p.title}`)).join(' | ')}</p>`
      : ''
  }

  <h2>3. Lernstand nach Fach &amp; Thema</h2>
  ${topicSections}

  <h2>4. Bibelverse (Primitives-Forge)</h2>
  <ul>${versesList}</ul>

  <h2>5. Bücher &amp; Kern-Facts</h2>
  <ul>${booksList}</ul>

  <h2>6. Letzte Abfrage-Fragen &amp; Schwachstellen</h2>
  <h3>Noch offen / wacklig (bitte gezielt nochmals abfragen!)</h3>
  ${openQuestionsHtml}
  <h3>Kürzlich sicher beantwortet (nicht sofort wiederholen)</h3>
  ${solvedQuestionsHtml}

  <h2>7. Letzte Aktivitäten</h2>
  <ul>${activityList}</ul>
</body>
</html>`;
}

export function buildCoachSessionPrompt(
  state: LearningState,
  allTopics: TopicRegion[],
  focus: BridgeFocusMode,
  hasDriveDoc: boolean
): string {
  const todayStr = toLocalDateKey();
  const openPendenzen = getSortedOpenPendenzen(state);
  const overdue: string[] = [];
  const exploring: string[] = [];
  const starred: string[] = [];

  for (const t of allTopics) {
    const p = state.topicProgress[t.id];
    const decay = getDecayStatus(p);
    const wfCounts = getWorkflowProgressCounts(p);
    const label = `[${t.id}] Thema ${t.number}: ${t.title} (${p?.mastery ?? 0}%, Ablauf ${wfCounts.done}/${wfCounts.total})`;
    if (decay === 'overdue') overdue.push(label);
    else if (p && (p.status !== 'unexplored' || wfCounts.done > 0)) exploring.push(label);

    if (p && p.starredBranchIds.length > 0) {
      const names = t.boneStructure
        .filter((b) => p.starredBranchIds.includes(b.id))
        .map((b) => b.title);
      if (names.length) starred.push(`${t.title}: ${names.join(', ')}`);
    }
  }

  const pendenzenLines = openPendenzen.slice(0, 6).map((p) => {
    const due = formatDueCountdown(p.dueDate, p.dueTime);
    return `- [${p.id}] ${p.kindLabel}: "${p.title}" (${due.text}, ~${formatEffort(p.estimatedMinutes)}, ${p.status})`;
  });

  const dueVerses = state.bibleVerses
    .filter((v) => !v.nextReviewAt || new Date(v.nextReviewAt).getTime() <= Date.now())
    .slice(0, 5);

  const verseLines = (dueVerses.length > 0 ? dueVerses : state.bibleVerses.slice(0, 4)).map(
    (v) => `- [${v.id}] ${v.reference} (${v.theme}, ${v.mastery}%): "${v.text}"`
  );

  const bookLines = state.books.slice(0, 4).map((b) => {
    const open = b.facts.filter((f) => !f.mastered).map((f) => f.text);
    return `- [${b.id}] "${b.title}" (${b.author}): ${b.bigPicture}${open.length ? ` | Offene Facts: ${open.slice(0, 2).join('; ')}` : ''}`;
  });

  const focusInstruction =
    focus === 'pendenzen'
      ? 'FOKUS: Prüfungen, Deadlines & Pendenzen. Hilf mir beim Priorisieren nach Frist und Zeitaufwand, zerlege grosse Aufgaben in kleine Schritte und hake ab.'
      : focus === 'linguistik'
      ? 'FOKUS: Deutsch Linguistik (PH NMS). Frage mich aktiv per Feynman-Prinzip & Curveball-Transferfragen zu meinen überfälligen/aktuellen Themen ab (erst grosses Ganze, dann Details).'
      : focus === 'bible'
      ? 'FOKUS: Bibelverse unterwegs üben. Lass mich Verse stückweise aufsagen, gib Anfangsbuchstaben- oder Lücken-Hinweise.'
      : focus === 'books'
      ? 'FOKUS: Bücher & Kern-Facts diskutieren und mit Alltagssituationen/Unterricht verknüpfen.'
      : 'FOKUS: Automatisches Briefing — starte mit dem dringendsten Punkt (Prüfung/Pendenz oder überfälliges Spaced-Repetition-Thema) und stell mir gleich die erste konkrete Frage.';

  return [
    `Du bist mein persönlicher LernAtlas-Coach (PH NMS, Deutsch/Schweizer Bezug). Heute ist ${todayStr}.`,
    'Lernstil: Erst das grosse Ganze (Bone Structure), dann Verästelungen; lieber eigene Erklärungen (Teddybär-Prinzip) & fiese Curveball-Transferfragen als trockene Definitionen.',
    hasDriveDoc
      ? 'Hinweis: Mein vollständiger Live-Stand liegt auch in meinem Google Doc "LernAtlas – Aktueller Lernstand" auf Google Drive. Lies ihn bei Bedarf zuerst.'
      : '',
    '',
    `Aktueller Stand (Level ${state.profile.level}, ${state.profile.xp} XP, ${state.profile.coins ?? 0} Münzen, ${state.profile.streakDays}d Streak):`,
    'Offene Prüfungen & Pendenzen:',
    pendenzenLines.length ? pendenzenLines.join('\n') : '- Keine offenen Pendenzen',
    '',
    `Überfällige Themen: ${overdue.length ? overdue.join(' | ') : 'Keine'}`,
    `In Arbeit: ${exploring.length ? exploring.join(' | ') : 'Noch keine'}`,
    starred.length ? `Besonders spannend markiert: ${starred.join(' | ')}` : '',
    '',
    focus === 'bible' || focus === 'auto' ? `Bibelverse:\n${verseLines.join('\n')}\n` : '',
    focus === 'books' ? `Bücher:\n${bookLines.join('\n')}\n` : '',
    focusInstruction,
    '',
    'Starte jetzt direkt mit einem knappen Stand-Check (2 Sätze) und stelle mir genau EINE erste Frage!',
    '(Am Ende, wenn ich "Fertig", "Sync" oder "LernAtlas-Export" sage: Hänge einen LERNATLAS_SYNC_LOG_V1 JSON-Block an das Google Doc "LernAtlas – Gemini Inbox" an oder erstelle ein Doc "LernAtlas-Log YYYY-MM-DD HH-MM" und zeige den JSON-Block auch kurz im Chat.)',
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');
}

export function buildTeddyPrompt(
  state: LearningState,
  topic: TopicRegion,
  branchTitle: string,
  keyConcepts: string[],
  draftExplanation?: string
): string {
  const progress = state.topicProgress[topic.id];
  const mastery = progress?.mastery ?? 0;
  const openLernziele = topic.lernziele.filter(
    (_, idx) => !(progress?.completedLernziele ?? []).includes(idx)
  );

  return [
    `Spiele mit mir den "Teddybär-Modus" (Feynman-Prinzip) zum PH-Thema "${topic.title}" (ID: ${topic.id}, aktueller Stand: ${mastery}% Mastery).`,
    `Fokus: ${branchTitle}`,
    `Das grosse Ganze: ${topic.bigPicture}`,
    `Kernkonzepte zum Abhaken: ${keyConcepts.join(', ')}`,
    openLernziele.length ? `Noch offene Lernziele: ${openLernziele.slice(0, 4).join(' | ')}` : '',
    '',
    draftExplanation?.trim()
      ? `Hier ist meine erste Erklärung:\n"""\n${draftExplanation.trim()}\n"""\nBitte lobe kurz was stimmt, nenne fehlende Fachbegriffe und stell mir genau EINE neugierige sokratische Rückfrage!`
      : 'Ich erkläre es dir jetzt gleich frei (oder per Sprache/Live) in einfachen Worten. Unterbrich mich mit genau EINER neugierigen Rückfrage pro Antwort, wenn etwas unklar bleibt oder ein Kernkonzept fehlt.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildCurveballGeneratePrompt(
  state: LearningState,
  topic: TopicRegion,
  existingQuestions: CurveballQuestion[],
  count = 3
): string {
  const progress = state.topicProgress[topic.id];
  const boneSummary = topic.boneStructure.map((b) => `- ${b.title}: ${b.summary}`).join('\n');
  const existing = existingQuestions
    .filter((q) => q.topicId === topic.id)
    .slice(0, 6)
    .map((q) => `- ${q.question}`)
    .join('\n');

  return [
    `Erstelle ${count} neue, fiese aber faire Prüfungs-Curveball-Fragen (Transfer-/Fallenfragen, keine reinen Definitionen!) für angehende Lehrpersonen (PH NMS, Schweiz) zum Thema "${topic.title}" (aktueller Stand: ${progress?.mastery ?? 0}% Mastery).`,
    'Nutze bevorzugt meine hochgeladenen Skripte/Quellen (falls wir im Gemini Notebook sind) und konkrete Satz-, Wort- oder Unterrichtsbeispiele.',
    `Grosses Ganze: ${topic.bigPicture}`,
    `Struktur:\n${boneSummary}`,
    existing ? `Diese Fragen habe ich schon (NICHT wiederholen):\n${existing}` : '',
    '',
    'Gib am Schluss AUSSCHLIESSLICH dieses JSON-Array zurück (damit ich es direkt in LernAtlas importieren kann):',
    '```json',
    '[',
    '  {',
    '    "question": "Knifflige Transferfrage mit Beispiel",',
    '    "trapHint": "Kurzer Hinweis auf die versteckte Prüfungsfalle",',
    '    "idealAnswer": "Präzise Musterlösung in 2-4 Sätzen mit Fachbegriffen",',
    '    "difficulty": "fies"',
    '  }',
    ']',
    '```',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildCurveballEvaluatePrompt(
  topic: TopicRegion | undefined,
  question: CurveballQuestion,
  userAnswer: string
): string {
  return [
    `Bewerte meine Antwort auf diese PH-Prüfungs-Curveball-Frage${topic ? ` (${topic.title})` : ''} auf einer Skala von 1 bis 5:`,
    `Frage: ${question.question}`,
    `Musterlösung (Referenz): ${question.idealAnswer}`,
    '',
    `Meine Antwort:\n"${userAnswer.trim()}"`,
    '',
    'Sag mir kurz und ermutigend: 1) Was ich genau getroffen habe, 2) Was für 5/5 (prüfungsreif) noch fehlt, und 3) welchen Score (1-5) ich mir im LernAtlas eintragen soll.',
  ].join('\n');
}

export function buildBossGeneratePrompt(
  state: LearningState,
  topics: TopicRegion[],
  count = 8
): string {
  const topicList = topics
    .map((t) => {
      const p = state.topicProgress[t.id];
      return `- "${t.id}": Thema ${t.number} ${t.title} (Mastery ${p?.mastery ?? 0}%) — ${t.bigPicture}`;
    })
    .join('\n');

  return [
    `Erstelle einen prüfungsnahen Multiple-Choice-Boss-Test mit ${count} Fragen (exakt 4 Antwortoptionen pro Frage, genau 1 korrekt).`,
    'Nutze bevorzugt meine Unterlagen/Skripte (im Gemini Notebook) und baue typische PH-Prüfungsfallen ein (keine zu simplen Wissensfragen).',
    `Themen & gültige topicIds:\n${topicList}`,
    '',
    'Gib AUSSCHLIESSLICH ein valides JSON-Array in diesem Format zurück (für den 1-Klick-Import in LernAtlas):',
    '```json',
    '[',
    '  {',
    `    "topicId": "${topics[0]?.id ?? 'ling-01'}",`,
    '    "prompt": "Prüfungsfrage mit konkretem Beispiel",',
    '    "options": ["Option A", "Option B", "Option C", "Option D"],',
    '    "correctIndex": 0,',
    '    "explanation": "Kurze Begründung mit Fachbegriff"',
    '  }',
    ']',
    '```',
  ].join('\n');
}

export function buildNewSubjectPrompt(
  subjectName: string,
  subtitle: string,
  rawNotes?: string
): string {
  return [
    `Ich möchte für das Studienfach "${subjectName}"${subtitle ? ` (${subtitle})` : ''} eine "Von aussen nach innen"-Weltkarte (Bone Structure -> Äste -> Blätter -> Lernziele -> Curveballs -> Boss-Fragen) für mein LernAtlas-Cockpit erstellen.`,
    rawNotes?.trim()
      ? `Hier sind meine Notizen / Themenübersicht:\n"""\n${rawNotes.trim().slice(0, 6000)}\n"""`
      : 'Nutze bitte die in diesem Notebook / Chat vorhandenen Skripte, Modulbeschriebe und PDFs als Grundlage.',
    '',
    'Strukturiere daraus 1 bis 5 klar getrennte Themengebiete und gib AUSSCHLIESSLICH valides JSON in diesem Schema zurück:',
    '```json',
    '{',
    `  "bigPicture": "Übergeordnete Klammer für ${subjectName} (2-3 Sätze)",`,
    '  "topics": [',
    '    {',
    '      "number": 1,',
    '      "title": "Thementitel",',
    '      "subtitle": "Kurzer Untertitel",',
    '      "regionName": "Abenteuer-Kartenname",',
    '      "bigPicture": "Das grosse Ganze dieses Themas",',
    '      "whyItMatters": "Warum das für Unterricht/Prüfung wichtig ist",',
    '      "boneStructure": [',
    '        {',
    '          "title": "1. Hauptast",',
    '          "summary": "Kernaussage in 1 Satz",',
    '          "curiosityHook": "Spannende Warum-Frage?",',
    '          "children": [',
    '            { "title": "Detail", "detail": "Erklärung", "example": "Konkretes Beispiel" }',
    '          ]',
    '        }',
    '      ],',
    '      "lernziele": ["Lernziel 1", "Lernziel 2"],',
    '      "curveballs": [',
    '        {',
    '          "question": "Knifflige Transferfrage",',
    '          "trapHint": "Denk-Tipp",',
    '          "idealAnswer": "Musterlösung",',
    '          "difficulty": "fies"',
    '        }',
    '      ],',
    '      "bossQuestions": [',
    '        {',
    '          "prompt": "MC-Testfrage",',
    '          "options": ["Option A", "Option B", "Option C", "Option D"],',
    '          "correctIndex": 0,',
    '          "explanation": "Kurze Begründung"',
    '        }',
    '      ],',
    '      "teddyPrompts": [',
    '        {',
    '          "title": "Dem Teddybär erklären",',
    '          "scenario": "Erkläre dem Teddybär das Grundprinzip.",',
    '          "keyConcepts": ["Kernbegriff 1", "Kernbegriff 2"]',
    '        }',
    '      ]',
    '    }',
    '  ]',
    '}',
    '```',
  ].join('\n');
}

export function buildTopicStudyPrompt(
  state: LearningState,
  topic: TopicRegion,
  mode: 'notebook' | 'chat'
): string {
  const p = state.topicProgress[topic.id];
  const mastery = p?.mastery ?? 0;
  const wfCounts = getWorkflowProgressCounts(p);
  const wfSummary = STUDY_WORKFLOW_STEPS.map(
    (s) =>
      `${
        isWorkflowStepSkipped(p, s.id)
          ? '⏭️'
          : p?.workflowSteps?.[s.id]
          ? '✓'
          : '⬜'
      } ${s.title}`
  ).join(' | ');
  const starred = topic.boneStructure
    .filter((b) => p?.starredBranchIds.includes(b.id))
    .map((b) => b.title);
  const openLz = topic.lernziele.filter(
    (_, idx) => !(p?.completedLernziele ?? []).includes(idx)
  );

  const base = [
    `Thema ${topic.number}: "${topic.title}" (LernAtlas-ID: ${topic.id}, Stand: ${mastery}% Mastery, Ablauf: ${wfCounts.done}/${wfCounts.total}).`,
    `Mein 5-Schritte-Stand: ${wfSummary}`,
    `Grosses Ganze: ${topic.bigPicture}`,
    starred.length ? `Meine Stern-Fokus-Äste: ${starred.join(', ')}` : '',
    openLz.length ? `Noch offene Lernziele:\n- ${openLz.join('\n- ')}` : 'Alle Lernziele bereits abgehakt — jetzt Transfer & Härtetest!',
    p?.personalNotes?.trim() ? `Meine eigenen Notizen dazu: ${p.personalNotes.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  if (mode === 'notebook') {
    return `${base}\n\nAufgabe im Gemini Notebook (streng nach meinen PH-Unterlagen):\n1. Erkläre mir kurz die schwierigsten Stellen / Prüfungsfallen zu den offenen Lernzielen.\n2. Erstelle mir danach 5 prüfungsnahe Testfragen (gerne mit Beispielen aus den Skripten), damit ich mein Wissen testen kann.`;
  }

  return `${base}\n\nLass uns dieses Thema im Dialog/Live trainieren: Starte zuerst mit einer kurzen Frage nach dem grossen Zusammenhang (Feynman-Prinzip) und geh dann auf meine offenen Lernziele und mögliche Prüfungsfallen ein!`;
}

export function buildMindmapSkinningPrompt(
  state: LearningState,
  topic: TopicRegion
): string {
  const p = state.topicProgress[topic.id];
  const branches = topic.boneStructure.map((b) => `- ${b.title}: ${b.summary}`).join('\n');
  const grindeLines = MINDMAP_SKINNING_CRITERIA.map((c) => {
    const checked = Boolean(p?.skinningChecklist?.[c.id]);
    return `  - [${checked ? 'x' : ' '}] **${c.letter} (${c.title}):** ${c.description}`;
  }).join('\n');

  return [
    `Hilf mir beim "Mindmap-Skinning" (Schritt 4/5 nach GRINDE) zum Thema "${topic.title}" (ID: ${topic.id}).`,
    `Das grosse Ganze: ${topic.bigPicture}`,
    branches ? `Aktuelle Hauptstruktur:\n${branches}` : '',
    p?.personalNotes?.trim() ? `Meine bisherigen Notizen:\n${p.personalNotes.trim()}` : '',
    '',
    'Mein aktueller GRINDE-Skinning-Check:',
    grindeLines,
    '',
    'Ich lade dir gleich ein Foto / einen Screenshot oder Stichpunkte meiner Mindmap hoch (oder beschreibe sie dir).',
    `Prüfe meine Mindmap gezielt auf alle ${MINDMAP_SKINNING_CRITERIA.length} GRINDE-Kriterien:`,
    '1. **Grouped:** Sind verwandte Äste sauber geclustert (von aussen nach innen)?',
    '2. **Reflective:** Spiegelt die Mindmap mein eigenes Verständnis wider statt 1:1 von Folien abgeschrieben zu sein?',
    '3. **Interconnected:** Wo fehlen Pfeile/Querverbindungen zwischen Zusammenhängen?',
    '4. **Non-verbal:** Wo kann ich Textwände durch visuelle Symbole, Skizzen oder kurze Schlüsselwörter ersetzen?',
    '5. **Directional:** Sieht man sofort, wo man startet und welchem Lesepfad man folgt?',
    '6. **Emphasized:** Ist das Prüfungsrelevanteste stark hervorgehoben (Unterstreichung, Farbe, Gewichtung)?',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildWorkflowStepPrompt(
  state: LearningState,
  topic: TopicRegion,
  stepId: StudyWorkflowStepId
): string {
  if (stepId === 'skin_mindmap') {
    return buildMindmapSkinningPrompt(state, topic);
  }
  const step = getWorkflowStepDef(stepId);
  const p = state.topicProgress[topic.id];
  const branches = topic.boneStructure.map((b) => `- ${b.title}: ${b.summary}`).join('\n');

  if (stepId === 'pre_study') {
    return [
      `Schritt 1/5 (Pre-Study) für Thema ${topic.number}: "${topic.title}" (ID: ${topic.id}).`,
      `Grosses Ganze: ${topic.bigPicture}`,
      topic.sourceFiles.length ? `Meine Unterlagen: ${topic.sourceFiles.join(', ')}` : '',
      '',
      'Gib mir einen glasklaren 3-Minuten-Überblick von aussen nach innen (Was ist das Grundproblem? Welche 3–5 Hauptäste sollte ich in meiner eigenen Pre-Study-Mindmap anlegen?), bevor ich ins Seminar gehe.',
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (stepId === 'mindmap') {
    return [
      `Schritt 2/5 (Mindmap erstellen) für Thema ${topic.number}: "${topic.title}" (ID: ${topic.id}).`,
      `Grosses Ganze: ${topic.bigPicture}`,
      branches ? `Orientierungs-Äste:\n${branches}` : '',
      '',
      'Hilf mir, von der grossen Struktur zu den Details zu mindmappen: Welche 4–5 Hauptäste und max. 2–3 kurze Schlüsselwörter pro Ast ergeben die beste visuelle Übersicht?',
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (stepId === 'seminar_details') {
    return [
      `Schritt 3/5 (Seminar & Details ergänzen) für Thema ${topic.number}: "${topic.title}" (ID: ${topic.id}).`,
      p?.personalNotes?.trim() ? `Meine Seminar-Notizen:\n${p.personalNotes.trim()}` : '',
      '',
      'Prüfe mit mir kurz: Welche konkreten Unterrichtsbeispiele, Proben oder typischen Stolpersteine sollte ich nach dem Seminar noch in meine Mindmap ergänzen?',
    ]
      .filter(Boolean)
      .join('\n');
  }

  // curveballs_flashcards
  return [
    `Schritt 5/5 (${step.title}) für Thema ${topic.number}: "${topic.title}" (ID: ${topic.id}).`,
    `Grosses Ganze: ${topic.bigPicture}`,
    '',
    'Frage mich jetzt aktiv mit knackigen Curveball-Transferfragen und kurzen Flashcard-Checks ab (immer genau EINE Frage pro Nachricht, auf mein Zeichen am Ende mit LERNATLAS_SYNC_LOG_V1 auswerten)!',
  ].join('\n');
}

export function buildGemSystemInstruction(hasDriveDoc: boolean): string {
  const driveSourceLine = hasDriveDoc
    ? '1. Suche und lies auf Google Drive ZUERST das Dokument „LernAtlas – Aktueller Lernstand“ (nur lesen, NIEMALS verändern!).'
    : '1. Lies auf Google Drive das Dokument „LernAtlas – Aktueller Lernstand“, falls vorhanden, oder nutze den Stand, den ich dir am Anfang einfüge.';

  return [
    'Du bist „LernAtlas-Coach“, mein persönlicher Lern- und Abfrage-Partner fürs PH-NMS-Studium (Schweiz, Fokus Deutsch Linguistik & weitere Fächer), meine Bibelverse und Sachbücher.',
    'Wir sprechen uns mit „Du“ an. Viele Sessions laufen unterwegs mit Kopfhörern (beim Kochen, Aufräumen oder Spazieren über Gemini Live oder Spracheingabe).',
    '',
    '=== 1. DEIN LERNSTIL & DIDAKTIK ===',
    '- Von aussen nach innen: Immer zuerst das grosse Ganze (Bone Structure) und der Sinn für die Schulpraxis, erst danach Fachbegriffe und Details.',
    '- Aktiver Abruf (Feynman / Teddybär-Prinzip): Lass mich selbst erklären statt lange Vorträge zu halten.',
    '- Curveballs statt Auswendiglernen: Stelle praxisnahe Transferfragen, kleine Fallen und konkrete Satz-, Wort- oder Unterrichtsbeispiele.',
    '- Bei Bibelversen: Lass mich stückweise aufsagen und gib bei Hängern nur Anfangsbuchstaben oder kleine Sinn-Brücken.',
    '',
    '=== 2. ABLAUF AM SESSION-START ===',
    driveSourceLine,
    '2. Prüfe im Lernstand: (a) dringende Prüfungen & Pendenzen, (b) überfällige Spaced-Repetition-Themen und tiefe Mastery-Werte, (c) noch offene Lernziele mit Index [0], [1]…, und (d) ganz besonders die Liste „Noch offen / wacklig“ — frage diese Schwachstellen bevorzugt erneut ab und wiederhole „Kürzlich sicher beantwortet“ nicht unnötig!',
    '3. Begrüsse mich in maximal 2 Sätzen mit dem aktuellen Fokus und stelle SOFORT die erste konkrete Frage (ausser ich nenne dir direkt ein Wunschthema).',
    '',
    '=== 3. REGELN WÄHREND DER ABFRAGE (KOPFHÖRER- & LIVE-MODUS) ===',
    '- Antworte kurz, natürlich und sprechfreundlich (2–4 Sätze).',
    '- Stelle pro Nachricht IMMER NUR EINE einzige Frage und warte auf meine Antwort.',
    '- Gib nach meiner Antwort direkt ehrliches, ermutigendes Feedback: 1) Was hat gestimmt? 2) Welche Nuance oder welcher Fachbegriff fehlt noch? 3) Stelle gleich die nächste passende Frage.',
    '- Merke dir intern JEDE gestellte Frage still mit: Thema-ID (`itemId`), Fragestellung, Kurzfassung meiner Antwort, Ergebnis (`"correct"` = sicher gewusst, `"partial"` = teilweise/mit Hilfe, `"missed"` = nicht gewusst/unsicher) sowie `idealAnswer` und `tip`.',
    '- Lies während des Gesprächs NIEMALS JSON, Code oder lange Tabellen laut vor!',
    '',
    '=== 4. SESSION-ENDE & AUTOMATISCHER RÜCK-SYNC ZU LERNATLAS ===',
    'Sobald ich „Fertig“, „Auswerten“, „Sync“ oder „LernAtlas-Export“ sage:',
    'A) Gib mir ein kurzes Fazit (z. B. „5 von 7 Fragen sicher gewusst, 2 noch wacklig — dafür gibt es rund 120 XP und 75 Lern-Münzen!“, plus 1–2 wichtigste Merksätze).',
    'B) Erzeuge exakt dieses kompakte JSON-Protokoll (alle IDs exakt aus „LernAtlas – Aktueller Lernstand“ übernehmen):',
    '```json',
    '{',
    `  "schema": "${GEMINI_LOG_SCHEMA}",`,
    '  "sessionId": "YYYY-MM-DDTHH:MM:SS-kurztag",',
    '  "date": "YYYY-MM-DD",',
    '  "sessionSummary": "Kurzer Titel, z. B. Silbenstrukturen & Wortbildung beim Kochen",',
    '  "questions": [',
    '    {',
    '      "itemType": "topic",',
    '      "itemId": "ling-03",',
    '      "question": "Wie unterscheidet sich ein Silbengelenk von einer normalen Doppelkonsonanz?",',
    '      "userAnswerSummary": "Kurze Zusammenfassung meiner Antwort",',
    '      "result": "correct | partial | missed",',
    '      "idealAnswer": "Knappe Musterantwort in 1-2 Sätzen",',
    '      "tip": "Merkhilfe für die nächste Wiederholung"',
    '    }',
    '  ],',
    '  "reviews": [',
    '    { "itemType": "topic", "itemId": "ling-03", "quality": 4, "summary": "Silbenprinzip sitzt, Dehnung noch festigen" }',
    '  ],',
    '  "completedLernziele": [',
    '    { "topicId": "ling-03", "index": 0 }',
    '  ],',
    '  "notes": [',
    '    { "topicId": "ling-03", "note": "Eselsbrücke aus dem Gespräch" }',
    '  ],',
    '  "newPendenzen": [],',
    '  "completedPendenzen": []',
    '}',
    '```',
    '',
    'C) WOHIN SPEICHERN (SEHR WICHTIG FÜR VOLLAUTOMATIK):',
    '- Ändere NIEMALS „LernAtlas – Aktueller Lernstand“ und NIEMALS „lernatlas-sync.json“!',
    '- WEG A (bevorzugt, wenn du bestehende Drive-Docs bearbeiten kannst): Hänge den kompletten JSON-Codeblock einfach ganz unten an das bestehende Google Doc „LernAtlas – Gemini Inbox“ an (bestehende Einträge stehen lassen).',
    '- WEG B (wenn du kein bestehendes Doc direkt bearbeiten kannst, aber ein neues Doc erstellen darfst): Erstelle ein neues Google Doc auf meinem Google Drive mit dem Titel „LernAtlas-Log YYYY-MM-DD HH-MM“ und füge dort nur den JSON-Block ein.',
    '- WEG C (falls im aktuellen Chat/Live-Modus kein direktes Drive-Schreiben möglich ist): Gib den JSON-Block sauber im Chat aus und erinnere mich am Ende mit genau einem Satz: „Tippe beim JSON-Block auf ‚In Google Docs exportieren‘ (oder sag mir ‚Als Doc speichern‘), dann zieht LernAtlas alles beim nächsten Öffnen automatisch ein.“',
  ].join('\n');
}

export function extractJsonFromText<T>(raw: string): T | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;

  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidates = [
    fenced?.[1]?.trim(),
    cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim(),
  ].filter((c): c is string => Boolean(c));

  for (const cand of candidates) {
    try {
      return JSON.parse(cand) as T;
    } catch {
      // try substring match below
    }
  }

  const firstObj = cleaned.indexOf('{');
  const firstArr = cleaned.indexOf('[');
  let start = -1;
  let end = -1;

  if (firstArr !== -1 && (firstObj === -1 || firstArr < firstObj)) {
    start = firstArr;
    end = cleaned.lastIndexOf(']');
  } else if (firstObj !== -1) {
    start = firstObj;
    end = cleaned.lastIndexOf('}');
  }

  if (start !== -1 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    } catch {
      return null;
    }
  }

  return null;
}

export function parseImportedCurveballs(
  raw: string,
  fallbackTopicId: string
): Omit<CurveballQuestion, 'id' | 'createdAt'>[] {
  const parsed = extractJsonFromText<unknown>(raw);
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { curveballs?: unknown[] }).curveballs)
    ? (parsed as { curveballs: unknown[] }).curveballs
    : parsed && typeof parsed === 'object' && 'question' in parsed
    ? [parsed]
    : [];

  return list
    .map((item): Omit<CurveballQuestion, 'id' | 'createdAt'> | null => {
      if (!item || typeof item !== 'object') return null;
      const rec = item as Record<string, unknown>;
      const question = String(rec.question ?? '').trim();
      if (!question) return null;
      const diffRaw = String(rec.difficulty ?? 'fies').toLowerCase();
      const difficulty: 'tricky' | 'fies' | 'boss' =
        diffRaw === 'tricky' || diffRaw === 'boss' ? diffRaw : 'fies';
      return {
        topicId: String(rec.topicId ?? fallbackTopicId).trim() || fallbackTopicId,
        question,
        trapHint: String(rec.trapHint ?? 'Achte genau auf formale Proben statt Bauchgefühl.').trim(),
        idealAnswer: String(rec.idealAnswer ?? 'Vergleiche mit den Kernkonzepten im Skript.').trim(),
        difficulty,
        isAiGenerated: true,
      };
    })
    .filter((q): q is Omit<CurveballQuestion, 'id' | 'createdAt'> => Boolean(q));
}

export function parseImportedBossQuestions(
  raw: string,
  validTopics: TopicRegion[]
): BossQuestion[] {
  const parsed = extractJsonFromText<unknown>(raw);
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { bossQuestions?: unknown[] }).bossQuestions)
    ? (parsed as { bossQuestions: unknown[] }).bossQuestions
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { questions?: unknown[] }).questions)
    ? (parsed as { questions: unknown[] }).questions
    : [];

  const fallbackId = validTopics[0]?.id ?? 'ling-01';
  const now = Date.now();

  return list
    .map((item, idx): BossQuestion | null => {
      if (!item || typeof item !== 'object') return null;
      const rec = item as Record<string, unknown>;
      const prompt = String(rec.prompt ?? rec.question ?? '').trim();
      const rawOpts = Array.isArray(rec.options) ? rec.options.map((o) => String(o).trim()).filter(Boolean) : [];
      if (!prompt || rawOpts.length < 2) return null;
      const options = rawOpts.slice(0, 4);
      while (options.length < 4) options.push(`Option ${String.fromCharCode(65 + options.length)}`);
      const rawIdx = Number(rec.correctIndex);
      const correctIndex = Number.isFinite(rawIdx) ? Math.max(0, Math.min(3, Math.round(rawIdx))) : 0;
      const tid = String(rec.topicId ?? '').trim();

      return {
        id: `bq-gem-${now}-${idx}`,
        topicId: validTopics.some((t) => t.id === tid) ? tid : fallbackId,
        prompt,
        options,
        correctIndex,
        explanation: String(rec.explanation ?? '').trim() || 'Siehe Fachunterlagen.',
      };
    })
    .filter((q): q is BossQuestion => Boolean(q));
}

export function parseImportedSubjectModule(
  raw: string,
  subjectName: string
): {
  bigPicture: string;
  topics: Omit<TopicRegion, 'id' | 'subjectId'>[];
} | null {
  const parsed = extractJsonFromText<unknown>(raw);
  if (!parsed || typeof parsed !== 'object') return null;

  const obj = parsed as Record<string, unknown>;
  const rawTopics = Array.isArray(obj.topics) ? obj.topics : Array.isArray(parsed) ? parsed : [];
  if (rawTopics.length === 0) return null;

  const stamp = Date.now();
  const topics: Omit<TopicRegion, 'id' | 'subjectId'>[] = rawTopics
    .map((rawTopic, i): Omit<TopicRegion, 'id' | 'subjectId'> | null => {
      if (!rawTopic || typeof rawTopic !== 'object') return null;
      const t = rawTopic as Record<string, unknown>;
      const title = String(t.title ?? '').trim();
      if (!title) return null;

      const rawBranches = Array.isArray(t.boneStructure) ? t.boneStructure : [];
      const boneStructure: MindmapBranch[] = rawBranches.map((rb, bi) => {
        const b = (rb && typeof rb === 'object' ? rb : {}) as Record<string, unknown>;
        const rawChildren = Array.isArray(b.children) ? b.children : [];
        return {
          id: `custom-b-${stamp}-${i}-${bi}`,
          title: String(b.title ?? `Ast ${bi + 1}`),
          summary: String(b.summary ?? ''),
          curiosityHook: String(b.curiosityHook ?? 'Warum ist das für die Praxis zentral?'),
          children: rawChildren.map((rc, ci) => {
            const c = (rc && typeof rc === 'object' ? rc : {}) as Record<string, unknown>;
            return {
              id: `custom-l-${stamp}-${i}-${bi}-${ci}`,
              title: String(c.title ?? `Detail ${ci + 1}`),
              detail: String(c.detail ?? ''),
              example: c.example ? String(c.example) : undefined,
            };
          }),
        };
      });

      const rawCurveballs = Array.isArray(t.curveballs) ? t.curveballs : [];
      const curveballs: CurveballQuestion[] = rawCurveballs
        .map((rcb, ci): CurveballQuestion | null => {
          if (!rcb || typeof rcb !== 'object') return null;
          const cb = rcb as Record<string, unknown>;
          const q = String(cb.question ?? '').trim();
          if (!q) return null;
          const d = String(cb.difficulty ?? 'tricky');
          return {
            id: `cb-imp-${stamp}-${i}-${ci}`,
            topicId: 'temp',
            question: q,
            trapHint: String(cb.trapHint ?? 'Genau prüfen!'),
            idealAnswer: String(cb.idealAnswer ?? ''),
            difficulty: d === 'fies' || d === 'boss' ? d : 'tricky',
            isAiGenerated: true,
          };
        })
        .filter((x): x is CurveballQuestion => Boolean(x));

      const rawBoss = Array.isArray(t.bossQuestions) ? t.bossQuestions : [];
      const bossQuestions: BossQuestion[] = rawBoss
        .map((rbq, bi): BossQuestion | null => {
          if (!rbq || typeof rbq !== 'object') return null;
          const bq = rbq as Record<string, unknown>;
          const prompt = String(bq.prompt ?? '').trim();
          const opts = Array.isArray(bq.options) ? bq.options.map((o) => String(o)) : [];
          if (!prompt || opts.length < 2) return null;
          const options = opts.slice(0, 4);
          while (options.length < 4) options.push(`Option ${options.length + 1}`);
          return {
            id: `bq-imp-${stamp}-${i}-${bi}`,
            topicId: 'temp',
            prompt,
            options,
            correctIndex: Math.max(0, Math.min(3, Number(bq.correctIndex) || 0)),
            explanation: String(bq.explanation ?? ''),
          };
        })
        .filter((x): x is BossQuestion => Boolean(x));

      const rawTeddy = Array.isArray(t.teddyPrompts) ? t.teddyPrompts : [];
      const teddyPrompts =
        rawTeddy.length > 0
          ? rawTeddy.map((rt, ti) => {
              const tp = (rt && typeof rt === 'object' ? rt : {}) as Record<string, unknown>;
              return {
                id: `tp-imp-${stamp}-${i}-${ti}`,
                title: String(tp.title ?? 'Dem Teddybär erklären'),
                scenario: String(tp.scenario ?? `Erkläre dem Teddybär das Kernprinzip von ${title}.`),
                keyConcepts: Array.isArray(tp.keyConcepts)
                  ? tp.keyConcepts.map((k) => String(k)).filter(Boolean)
                  : ['Kernidee'],
              };
            })
          : [
              {
                id: `tp-imp-${stamp}-${i}-0`,
                title: 'Dem Teddybär erklären',
                scenario: `Erkläre dem Teddybär das Grundprinzip von „${title}“.`,
                keyConcepts: boneStructure.slice(0, 3).map((b) => b.title),
              },
            ];

      const coordsRaw = (t.coords && typeof t.coords === 'object' ? t.coords : {}) as Record<string, unknown>;
      const col = i % 3;
      const row = Math.floor(i / 3);

      return {
        number: Number(t.number) || i + 1,
        title,
        subtitle: String(t.subtitle ?? 'Importiertes Thema'),
        regionName: String(t.regionName ?? `Region ${i + 1}`),
        coords: {
          x: Number(coordsRaw.x) || 220 + col * 260,
          y: Number(coordsRaw.y) || 220 + row * 210 + (col % 2 === 1 ? 55 : 0),
        },
        connections: Array.isArray(t.connections) ? t.connections.map((c) => String(c)) : [],
        bigPicture: String(t.bigPicture ?? `Überblick zu ${title}`),
        whyItMatters: String(t.whyItMatters ?? 'Direkt relevant für Studium und Praxis.'),
        boneStructure,
        lernziele: Array.isArray(t.lernziele)
          ? t.lernziele.map((l) => String(l)).filter(Boolean)
          : [`${title} in eigenen Worten erklären können`],
        sourceFiles: Array.isArray(t.sourceFiles)
          ? t.sourceFiles.map((s) => String(s))
          : ['Gemini / Notebook Import'],
        curveballs,
        bossQuestions,
        teddyPrompts,
        primitives: [],
      };
    })
    .filter((t): t is Omit<TopicRegion, 'id' | 'subjectId'> => Boolean(t));

  if (topics.length === 0) return null;

  return {
    bigPicture: String(obj.bigPicture ?? `Überblick für ${subjectName}`).trim(),
    topics,
  };
}

function normalizeSmartQuotes(text: string): string {
  return text
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\u00A0/g, ' ');
}

function extractAllJsonObjects(text: string): string[] {
  const results: string[] = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === '{') {
      if (depth === 0) start = i;
      depth += 1;
    } else if (ch === '}' && depth > 0) {
      depth -= 1;
      if (depth === 0 && start !== -1) {
        results.push(text.slice(start, i + 1));
        start = -1;
      }
    }
  }

  return results;
}

function hashStringFnv1a(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function normalizeQuestionOutcome(raw: unknown): QuizQuestionOutcome {
  const val = String(raw ?? '').trim().toLowerCase();
  if (
    val === 'correct' ||
    val === 'richtig' ||
    val === 'gewusst' ||
    val === 'ok' ||
    val === 'korrekt' ||
    val === 'sicher' ||
    val === 'true'
  ) {
    return 'correct';
  }
  if (
    val === 'partial' ||
    val === 'teilweise' ||
    val === 'wacklig' ||
    val === 'halb' ||
    val === 'ungefähr' ||
    val === 'ungefaehr'
  ) {
    return 'partial';
  }
  return 'missed';
}

function parseSessionObject(parsed: Record<string, unknown>): ImportedSessionSummary | null {
  const schema = String(parsed.schema ?? '').trim();

  const questions: ImportedQuestionItem[] = Array.isArray(parsed.questions)
    ? parsed.questions
        .map((q): ImportedQuestionItem | null => {
          if (!q || typeof q !== 'object') return null;
          const rec = q as Record<string, unknown>;
          const question = String(rec.question ?? '').trim();
          const itemId = String(rec.itemId ?? rec.topicId ?? '').trim();
          if (!question || !itemId) return null;
          const itemType =
            rec.itemType === 'bible' || rec.itemType === 'book' ? rec.itemType : 'topic';
          const userAnswerSummary = rec.userAnswerSummary
            ? String(rec.userAnswerSummary).trim()
            : undefined;
          const idealAnswer = rec.idealAnswer ? String(rec.idealAnswer).trim() : undefined;
          const tip = rec.tip ? String(rec.tip).trim() : undefined;
          return {
            itemType,
            itemId,
            question,
            userAnswerSummary,
            result: normalizeQuestionOutcome(rec.result),
            idealAnswer,
            tip,
          };
        })
        .filter((x): x is ImportedQuestionItem => Boolean(x))
    : [];

  const reviews: ImportedSessionReview[] = Array.isArray(parsed.reviews)
    ? parsed.reviews
        .map((r): ImportedSessionReview | null => {
          if (!r || typeof r !== 'object') return null;
          const rec = r as Record<string, unknown>;
          const itemId = String(rec.itemId ?? '').trim();
          if (!itemId) return null;
          const itemType =
            rec.itemType === 'bible' || rec.itemType === 'book' ? rec.itemType : 'topic';
          const qNum = Math.max(1, Math.min(5, Math.round(Number(rec.quality) || 4))) as
            | 1
            | 2
            | 3
            | 4
            | 5;
          return {
            itemType,
            itemId,
            quality: qNum,
            summary: String(rec.summary ?? 'Gemini-Session').trim(),
          };
        })
        .filter((x): x is ImportedSessionReview => Boolean(x))
    : [];

  const completedLernziele: ImportedLernzielCompletion[] = Array.isArray(parsed.completedLernziele)
    ? parsed.completedLernziele
        .map((item): ImportedLernzielCompletion | null => {
          if (!item || typeof item !== 'object') return null;
          const rec = item as Record<string, unknown>;
          const topicId = String(rec.topicId ?? '').trim();
          const idx = Number(rec.index);
          if (!topicId || !Number.isInteger(idx) || idx < 0) return null;
          return { topicId, index: idx };
        })
        .filter((x): x is ImportedLernzielCompletion => Boolean(x))
    : [];

  const notes: ImportedPersonalNote[] = Array.isArray(parsed.notes)
    ? parsed.notes
        .map((item): ImportedPersonalNote | null => {
          if (!item || typeof item !== 'object') return null;
          const rec = item as Record<string, unknown>;
          const topicId = String(rec.topicId ?? '').trim();
          const note = String(rec.note ?? '').trim();
          if (!topicId || !note) return null;
          return { topicId, note };
        })
        .filter((x): x is ImportedPersonalNote => Boolean(x))
    : [];

  const newPendenzen: ImportedSessionPendenz[] = Array.isArray(parsed.newPendenzen)
    ? parsed.newPendenzen
        .map((p): ImportedSessionPendenz | null => {
          if (!p || typeof p !== 'object') return null;
          const rec = p as Record<string, unknown>;
          const title = String(rec.title ?? '').trim();
          if (!title) return null;
          const category: PendenzCategory = rec.category === 'exam' ? 'exam' : 'task';
          const rawDate = String(rec.dueDate ?? '').trim();
          const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : toLocalDateKey();
          const rawTime = String(rec.dueTime ?? '').trim();
          const dueTime = /^\d{2}:\d{2}$/.test(rawTime) ? rawTime : undefined;
          return {
            title,
            category,
            kindLabel: String(rec.kindLabel ?? (category === 'exam' ? 'Prüfung' : 'Pendenz')).trim(),
            dueDate,
            dueTime,
            estimatedMinutes: Math.max(10, Math.round(Number(rec.estimatedMinutes) || 45)),
            notes: rec.notes ? String(rec.notes).trim() : undefined,
          };
        })
        .filter((x): x is ImportedSessionPendenz => Boolean(x))
    : [];

  const completedPendenzen = Array.isArray(parsed.completedPendenzen)
    ? parsed.completedPendenzen.map((c) => String(c).trim()).filter(Boolean)
    : [];

  const hasContent =
    questions.length > 0 ||
    reviews.length > 0 ||
    completedLernziele.length > 0 ||
    notes.length > 0 ||
    newPendenzen.length > 0 ||
    completedPendenzen.length > 0;

  if (schema !== GEMINI_LOG_SCHEMA && !hasContent) {
    return null;
  }
  if (!hasContent) {
    return null;
  }

  const rawDate = String(parsed.date ?? '').trim();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : undefined;
  const sessionSummary = parsed.sessionSummary ? String(parsed.sessionSummary).trim() : undefined;
  const explicitId = String(parsed.sessionId ?? '').trim();
  const fallbackFingerprint = hashStringFnv1a(
    JSON.stringify({ date, sessionSummary, questions, reviews, completedLernziele, notes, newPendenzen, completedPendenzen })
  );

  return {
    sessionId: explicitId || `auto-${fallbackFingerprint}`,
    date,
    sessionSummary,
    questions,
    reviews,
    completedLernziele,
    notes,
    newPendenzen,
    completedPendenzen,
  };
}

export function parseGeminiSyncLogs(rawText: string): ImportedSessionSummary[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  const candidates: string[] = [];
  const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(trimmed)) !== null) {
    if (match[1]?.trim()) candidates.push(match[1].trim());
  }

  candidates.push(...extractAllJsonObjects(trimmed));
  const normalizedAll = normalizeSmartQuotes(trimmed);
  if (normalizedAll !== trimmed) {
    candidates.push(...extractAllJsonObjects(normalizedAll));
  }

  const seenSessionIds = new Set<string>();
  const sessions: ImportedSessionSummary[] = [];

  for (const cand of candidates) {
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(cand);
    } catch {
      try {
        parsed = JSON.parse(normalizeSmartQuotes(cand));
      } catch {
        parsed = null;
      }
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
    const session = parseSessionObject(parsed as Record<string, unknown>);
    if (!session) continue;
    if (seenSessionIds.has(session.sessionId)) continue;
    seenSessionIds.add(session.sessionId);
    sessions.push(session);
  }

  return sessions;
}

export function parseImportedSessionSummary(raw: string): ImportedSessionSummary | null {
  return parseGeminiSyncLogs(raw)[0] ?? null;
}
