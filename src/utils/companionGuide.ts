import {
  ActiveView,
  LearningState,
  PendenzCategory,
  PendenzItem,
  StudyWorkflowStepId,
  TopicRegion,
} from '../types/learning';
import { getDecayStatus } from './spacedRepetition';
import {
  computePendenzReward,
  getCompletedWorkflowCount,
  getNextWorkflowStep,
  getWorkflowProgressCounts,
} from './workflow';

export interface GuideStep {
  id: string;
  companion: 'study' | 'explore';
  kind: 'pendenz' | 'workflow_step' | 'topic_review' | 'boss' | 'bible' | 'book';
  title: string;
  subtitle: string;
  badge: string;
  effortLabel?: string;
  reason: string;
  fynnQuestion?: string;
  xpReward?: number;
  coinsReward?: number;
  score: number;
  targetView: ActiveView;
  pendenzId?: string;
  topicId?: string;
  workflowStep?: StudyWorkflowStepId;
  verseId?: string;
  bookId?: string;
  secondaryStudyView?: ActiveView;
  secondaryTopicId?: string;
}

export interface PendenzPriorityInfo {
  score: number;
  daysUntilDue: number;
  urgencyLevel: 'overdue' | 'critical' | 'soon' | 'planned';
  reason: string;
}

export function toLocalDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function formatEffort(minutes: number): string {
  const mins = Math.max(5, Math.round(minutes || 30));
  if (mins < 60) return `${mins} Min.`;
  const hours = mins / 60;
  const formatted = Number.isInteger(hours) ? String(hours) : hours.toFixed(1).replace('.', ',');
  return `${formatted} Std.`;
}

export function formatDueCountdown(
  dueDate: string,
  dueTime?: string,
  nowMs = Date.now()
): { text: string; days: number; isOverdue: boolean } {
  const now = new Date(nowMs);
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dueMidnight = parseLocalDate(dueDate).getTime();
  const days = Math.round((dueMidnight - todayMidnight) / (1000 * 60 * 60 * 24));

  const timeSuffix = dueTime ? ` · ${dueTime}` : '';
  if (days < -1) return { text: `Seit ${Math.abs(days)} Tagen überfällig`, days, isOverdue: true };
  if (days === -1) return { text: 'Seit gestern überfällig', days, isOverdue: true };
  if (days === 0) return { text: `Heute fällig${timeSuffix}`, days, isOverdue: false };
  if (days === 1) return { text: `Morgen${timeSuffix}`, days, isOverdue: false };
  if (days <= 7) return { text: `In ${days} Tagen${timeSuffix}`, days, isOverdue: false };
  const weeks = Math.round(days / 7);
  if (days <= 28) return { text: `In ${days} Tagen (~${weeks} Wo.)`, days, isOverdue: false };
  return { text: `In ${days} Tagen`, days, isOverdue: false };
}

export function formatWorkedAt(iso?: string | null, nowMs = Date.now()): string | null {
  if (!iso) return null;
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return null;
  const diffMin = Math.max(0, Math.floor((nowMs - ts) / 60000));
  if (diffMin < 2) return 'gerade eben';
  if (diffMin < 60) return `vor ${diffMin} Min.`;
  const d = new Date(ts);
  const now = new Date(nowMs);
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const timeStr = d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return `heute, ${timeStr}`;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();
  if (isYesterday) return `gestern, ${timeStr}`;
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`;
}

export function computePendenzPriority(
  item: PendenzItem,
  nowMs = Date.now()
): PendenzPriorityInfo {
  const { days } = formatDueCountdown(item.dueDate, item.dueTime, nowMs);

  let urgencyBase = 25;
  if (days < 0) urgencyBase = 220 + Math.abs(days) * 20;
  else if (days === 0) urgencyBase = 170;
  else if (days === 1) urgencyBase = 145;
  else if (days <= 3) urgencyBase = 115;
  else if (days <= 7) urgencyBase = 88 - days * 3;
  else if (days <= 14) urgencyBase = 62 - (days - 7) * 2;
  else urgencyBase = Math.max(18, 46 - days);

  const examBonus = item.category === 'exam' ? 35 : 0;
  const effortHours = Math.max(0.25, (item.estimatedMinutes || 30) / 60);
  const leadDaysNeeded = Math.ceil(effortHours / 1.5);
  const needsEarlyStart = days <= leadDaysNeeded + 1;
  const effortBonus = needsEarlyStart ? 30 : Math.min(12, Math.round(effortHours * 2));
  const momentumBonus = item.status === 'in_progress' ? 18 : 0;

  const score = urgencyBase + examBonus + effortBonus + momentumBonus;

  let urgencyLevel: PendenzPriorityInfo['urgencyLevel'] = 'planned';
  if (days < 0) urgencyLevel = 'overdue';
  else if (days <= 2 || (item.category === 'exam' && days <= 5)) urgencyLevel = 'critical';
  else if (days <= 7 || needsEarlyStart) urgencyLevel = 'soon';

  const effortText = formatEffort(item.estimatedMinutes || 30);
  let reason = '';
  if (days < 0) {
    reason = `Überfällig! Lieber gleich anpacken (${effortText} eingeplant).`;
  } else if (item.status === 'in_progress') {
    reason = `Bereits gestartet — zieh es direkt durch (ca. ${effortText}).`;
  } else if (needsEarlyStart && item.estimatedMinutes >= 90) {
    reason = `Braucht ~${effortText} — jetzt frühzeitig starten, damit es entspannt reicht!`;
  } else if (item.category === 'exam') {
    reason = `Benoteter Meilenstein (${item.kindLabel}) — sichere dir hier früh Punkte.`;
  } else {
    reason = `Steht als Nächstes an (~${effortText}), damit der Kopf frei bleibt.`;
  }

  return { score, daysUntilDue: days, urgencyLevel, reason };
}

export function buildStudyQueue(
  state: LearningState,
  allTopics: TopicRegion[],
  activeSubjectId?: string,
  nowMs = Date.now()
): GuideStep[] {
  const steps: GuideStep[] = [];
  const pendenzen = (state.pendenzen ?? []).filter((p) => p.status !== 'done');

  const upcomingExams = pendenzen
    .map((p) => ({ item: p, prio: computePendenzPriority(p, nowMs) }))
    .filter(({ item, prio }) => item.category === 'exam' && prio.daysUntilDue <= 21);

  for (const p of pendenzen) {
    const prio = computePendenzPriority(p, nowMs);
    const due = formatDueCountdown(p.dueDate, p.dueTime, nowMs);
    const linkedTopicId = p.linkedTopicIds?.[0];
    const reward = computePendenzReward(p);
    const totalSubs = (p.subtasks ?? []).length;
    const doneSubs = (p.subtasks ?? []).filter((s) => s.done).length;
    const activeSub = (p.subtasks ?? []).find((s) => s.id === p.activeSubtaskId && !s.done);
    const fynnQuestion =
      p.status === 'in_progress'
        ? totalSubs > 0
          ? activeSub
            ? `Du bist bereits an "${p.title}" (${doneSubs}/${totalSubs} Unterschritte erledigt). Aktueller Fokus: "${activeSub.label}".`
            : `Du bist bereits an "${p.title}" (${doneSubs}/${totalSubs} Unterschritte erledigt). Mach einfach beim nächsten Punkt weiter!`
          : `Du arbeitest bereits an "${p.title}". Zieh es direkt weiter durch oder hake es ab!`
        : `Hast du "${p.title}" schon erledigt oder möchtest du jetzt damit starten?`;
    steps.push({
      id: `pendenz-${p.id}`,
      companion: 'study',
      kind: 'pendenz',
      title: p.title,
      subtitle: `${p.kindLabel} · ${due.text}`,
      badge:
        prio.urgencyLevel === 'overdue'
          ? 'Überfällig'
          : p.category === 'exam'
          ? `${p.kindLabel} · ${due.text}`
          : due.text,
      effortLabel: formatEffort(p.estimatedMinutes || 30),
      reason: prio.reason,
      fynnQuestion,
      xpReward: reward.xp,
      coinsReward: reward.coins,
      score: prio.score,
      targetView: 'deadlines',
      pendenzId: p.id,
      secondaryStudyView: linkedTopicId ? 'explorer' : undefined,
      secondaryTopicId: linkedTopicId,
    });
  }

  const examBoostForTopic = (t: TopicRegion): { bonus: number; examTitle?: string } => {
    const matched = upcomingExams.find(
      ({ item }) =>
        item.linkedTopicIds?.includes(t.id) || (item.subjectId && item.subjectId === t.subjectId)
    );
    if (!matched) return { bonus: 0 };
    return {
      bonus: matched.prio.daysUntilDue <= 14 ? 32 : 18,
      examTitle: matched.item.title,
    };
  };

  const overdueTopics: TopicRegion[] = [];
  const inProgressTopics: TopicRegion[] = [];
  const unstartedTopics: TopicRegion[] = [];

  for (const t of allTopics) {
    const prog = state.topicProgress[t.id];
    const decay = getDecayStatus(prog);
    const wfDone = getCompletedWorkflowCount(prog);
    const nextWf = getNextWorkflowStep(prog);

    if ((prog?.repetitions ?? 0) > 0 && decay === 'overdue') {
      overdueTopics.push(t);
    } else if (wfDone > 0 && nextWf) {
      inProgressTopics.push(t);
    } else if (wfDone === 0) {
      unstartedTopics.push(t);
    }
  }

  // Sort unstarted topics so activeSubjectId (or ph-nms) comes first
  const preferredSubject = activeSubjectId || 'ph-nms';
  unstartedTopics.sort((a, b) => {
    const aPref = a.subjectId === preferredSubject ? 0 : 1;
    const bPref = b.subjectId === preferredSubject ? 0 : 1;
    if (aPref !== bPref) return aPref - bPref;
    return a.number - b.number;
  });

  // 2. Overdue Spaced Repetition
  for (const t of overdueTopics) {
    const { bonus, examTitle } = examBoostForTopic(t);
    const prog = state.topicProgress[t.id];
    steps.push({
      id: `topic-rev-${t.id}`,
      companion: 'study',
      kind: 'topic_review',
      title: `Spaced Repetition: ${t.title}`,
      subtitle: `Thema ${t.number} · Mastery ${prog?.mastery ?? 0}%`,
      badge: 'Wiederholung fällig',
      effortLabel: '15 Min.',
      reason: examTitle
        ? `Wichtig für "${examTitle}" — kurze Curveball- oder Flashcard-Auffrischung.`
        : 'Dieses Thema ist heute wieder zur Spaced-Repetition-Auffrischung fällig.',
      fynnQuestion: `Bereit für eine kurze Spaced-Repetition-Runde zu "${t.title}"?`,
      xpReward: 40,
      coinsReward: 20,
      score: 100 + bonus,
      targetView: 'curveball',
      topicId: t.id,
      secondaryStudyView: 'explorer',
      secondaryTopicId: t.id,
    });
  }

  // 3. In-progress topics -> exact next active step in workflow
  for (const t of inProgressTopics.slice(0, 4)) {
    const prog = state.topicProgress[t.id];
    const nextWf = getNextWorkflowStep(prog);
    if (!nextWf) continue;
    const wfCounts = getWorkflowProgressCounts(prog);
    const doneCount = wfCounts.done;
    const { bonus, examTitle } = examBoostForTopic(t);
    steps.push({
      id: `wf-${t.id}-${nextWf.id}`,
      companion: 'study',
      kind: 'workflow_step',
      title: `${nextWf.title}: ${t.title}`,
      subtitle: `Thema ${t.number} · Ablauf ${doneCount}/${wfCounts.total} abgeschlossen`,
      badge: `Schritt ${doneCount + 1}/${wfCounts.total} · ${nextWf.shortLabel}`,
      effortLabel: nextWf.effortLabel,
      reason: examTitle
        ? `${nextWf.description} (unterstützt "${examTitle}").`
        : nextWf.description,
      fynnQuestion: `${nextWf.fynnQuestion} (Thema ${t.number}: ${t.title})`,
      xpReward: nextWf.xp,
      coinsReward: nextWf.coins,
      score: 82 + doneCount * 3 + bonus,
      targetView: nextWf.id === 'curveballs_flashcards' ? 'curveball' : 'explorer',
      topicId: t.id,
      workflowStep: nextWf.id,
      secondaryStudyView: 'explorer',
      secondaryTopicId: t.id,
    });
  }

  // 4. Next unstarted topics -> first active step
  for (const t of unstartedTopics.slice(0, 3)) {
    const prog = state.topicProgress[t.id];
    const nextWf = getNextWorkflowStep(prog);
    if (!nextWf) continue;
    const wfCounts = getWorkflowProgressCounts(prog);
    const { bonus, examTitle } = examBoostForTopic(t);
    const isActiveSubj = t.subjectId === preferredSubject;
    steps.push({
      id: `wf-start-${t.id}`,
      companion: 'study',
      kind: 'workflow_step',
      title: `${nextWf.title}: ${t.title}`,
      subtitle: `Thema ${t.number} · ${t.regionName}`,
      badge: `Schritt 1/${wfCounts.total} · ${nextWf.shortLabel}`,
      effortLabel: nextWf.effortLabel,
      reason: examTitle
        ? `Verknüpft mit "${examTitle}" — starte mit ${nextWf.shortLabel} & verlinkten PDFs.`
        : 'Starte entspannt von aussen nach innen: PDFs/Unterlagen sichten & danach mindmappen.',
      fynnQuestion: `${nextWf.fynnQuestion} (Thema ${t.number}: ${t.title})`,
      xpReward: nextWf.xp,
      coinsReward: nextWf.coins,
      score: 58 + (isActiveSubj ? 10 : 0) + bonus,
      targetView: nextWf.id === 'curveballs_flashcards' ? 'curveball' : 'explorer',
      topicId: t.id,
      workflowStep: nextWf.id,
      secondaryStudyView: 'explorer',
      secondaryTopicId: t.id,
    });
  }

  if (steps.length === 0) {
    steps.push({
      id: 'study-boss-ready',
      companion: 'study',
      kind: 'boss',
      title: 'Modul-Endboss herausfordern',
      subtitle: 'Alle Pendenzen erledigt & Themen im 5-Schritte-Plan durch!',
      badge: 'Boss-Ready',
      effortLabel: '10 Min.',
      reason: 'Alles Wichtige ist abgehakt — gönn dir eine schnelle Boss-Runde zur Krönung!',
      fynnQuestion: 'Alles erledigt! Lust auf eine Boss-Fight-Probe?',
      xpReward: 50,
      coinsReward: 30,
      score: 40,
      targetView: 'boss',
      topicId: 'all',
    });
  }

  return steps.sort((a, b) => b.score - a.score);
}

export function buildExploreQueue(
  state: LearningState,
  nowMs = Date.now()
): GuideStep[] {
  const bibleSteps: GuideStep[] = [];
  const bookSteps: GuideStep[] = [];

  const verses = [...(state.bibleVerses ?? [])].sort((a, b) => {
    const aDue = a.nextReviewAt ? new Date(a.nextReviewAt).getTime() : 0;
    const bDue = b.nextReviewAt ? new Date(b.nextReviewAt).getTime() : 0;
    const aIsDue = aDue <= nowMs + 12 * 60 * 60 * 1000 ? 0 : 1;
    const bIsDue = bDue <= nowMs + 12 * 60 * 60 * 1000 ? 0 : 1;
    if (aIsDue !== bIsDue) return aIsDue - bIsDue;
    return a.mastery - b.mastery;
  });

  for (const v of verses) {
    const isDue = !v.nextReviewAt || new Date(v.nextReviewAt).getTime() <= nowMs + 12 * 60 * 60 * 1000;
    if (!isDue && v.mastery >= 95) continue;
    bibleSteps.push({
      id: `bible-${v.id}`,
      companion: 'explore',
      kind: 'bible',
      title: `Bibelvers: ${v.reference}`,
      subtitle: `${v.theme} · Mastery ${v.mastery}%`,
      badge: isDue ? 'Vers heute fällig' : 'Vertiefen',
      effortLabel: '5 Min.',
      reason: isDue
        ? `Perfekt für zwischendurch: mit Lückentext & Anfangsbuchstaben festigen.`
        : `Noch ${100 - v.mastery}% bis zur vollen Sicherheit — eine kurze Runde genügt.`,
      xpReward: 20,
      coinsReward: 10,
      score: isDue ? 100 - v.mastery * 0.4 : 50 - v.mastery * 0.3,
      targetView: 'bible',
      verseId: v.id,
    });
  }

  for (const b of state.books ?? []) {
    const totalFacts = b.facts.length;
    const openFacts = b.facts.filter((f) => !f.mastered).length;
    bookSteps.push({
      id: `book-${b.id}`,
      companion: 'explore',
      kind: 'book',
      title: `Buch: ${b.title}`,
      subtitle:
        openFacts > 0
          ? `${openFacts} von ${totalFacts} Kern-Facts offen`
          : `${totalFacts} Facts gemeistert · Selbsttest`,
      badge: openFacts > 0 ? 'Buch-Facts offen' : 'Wissen auffrischen',
      effortLabel: '10 Min.',
      reason:
        openFacts > 0
          ? `Schau dir die wichtigsten Erkenntnisse aus "${b.title}" an und teste dich im Quiz-Modus.`
          : `Alle Facts sitzen — mach einen kurzen Abruf-Check oder ergänze eine neue Erkenntnis.`,
      xpReward: 10,
      coinsReward: 5,
      score: openFacts > 0 ? 75 + openFacts * 4 : 35,
      targetView: 'books',
      bookId: b.id,
    });
  }

  const merged: GuideStep[] = [];
  const maxLen = Math.max(bibleSteps.length, bookSteps.length);
  for (let i = 0; i < maxLen; i++) {
    if (bibleSteps[i]) merged.push(bibleSteps[i]);
    if (bookSteps[i]) merged.push(bookSteps[i]);
  }

  if (merged.length === 0) {
    merged.push({
      id: 'explore-bible-default',
      companion: 'explore',
      kind: 'bible',
      title: 'Bibelverse & Bücher entdecken',
      subtitle: 'Primitives-Forge öffnen',
      badge: 'Freies Entdecken',
      effortLabel: '5 Min.',
      reason: 'Alle Verse und Bücher sind top gefestigt — wiederhole deinen Lieblingsvers!',
      xpReward: 20,
      coinsReward: 10,
      score: 20,
      targetView: 'bible',
    });
  }

  return merged;
}

export interface ParsedPendenzDraft {
  title: string;
  category: PendenzCategory;
  kindLabel: string;
  dueDate: string;
  dueTime?: string;
  estimatedMinutes: number;
  subjectId?: string;
  notes?: string;
}

const WEEKDAY_MAP: Record<string, number> = {
  sonntag: 0,
  montag: 1,
  dienstag: 2,
  mittwoch: 3,
  donnerstag: 4,
  freitag: 5,
  samstag: 6,
};

const MONTH_MAP: Record<string, number> = {
  januar: 1,
  februar: 2,
  märz: 3,
  maerz: 3,
  april: 4,
  mai: 5,
  juni: 6,
  juli: 7,
  august: 8,
  september: 9,
  oktober: 10,
  november: 11,
  dezember: 12,
};

export function parseSpokenPendenzLocal(
  spokenText: string,
  defaultSubjectId = 'ph-nms',
  nowDate = new Date()
): ParsedPendenzDraft {
  const raw = spokenText.trim();
  const lower = raw.toLowerCase();

  const isGraded = /\b(prüfung|pruefung|klausur|modulprüfung|test|examen|benotet|leistungsnachweis)\b/i.test(
    raw
  );
  const category: PendenzCategory = isGraded ? 'exam' : 'task';

  let kindLabel = 'Pendenz';
  if (/benotet.*vortrag|vortrag.*benotet|leistungsnachweis/i.test(raw)) {
    kindLabel = 'Benoteter Vortrag';
  } else if (/prüfung|pruefung|klausur|examen/i.test(raw)) {
    kindLabel = 'Prüfung';
  } else if (/vortrag|präsentation|referat/i.test(raw)) {
    kindLabel = 'Vortrag';
  } else if (/gruppe|gruppenarbeit|zusammen/i.test(raw)) {
    kindLabel = 'Gruppenarbeit';
  } else if (/abgabe|abgeben|einreichen|hochladen/i.test(raw)) {
    kindLabel = 'Abgabe';
  } else if (/vorbereit/i.test(raw)) {
    kindLabel = 'Vorbereitung';
  }

  const base = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
  let targetDate = new Date(base);
  targetDate.setDate(base.getDate() + 3);

  const numericDateMatch = raw.match(/\b(\d{1,2})\.(\d{1,2})\.(?:(\d{2,4}))?\b/);
  const monthNameMatch = lower.match(
    /\b(\d{1,2})\.?\s*(januar|februar|märz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember)\b/
  );
  const inDaysMatch = lower.match(/\bin\s+(\d+)\s+tag(en)?\b/);
  const inWeeksMatch = lower.match(/\bin\s+(\d+)\s+woche(n)?\b/);

  if (numericDateMatch) {
    const d = Number(numericDateMatch[1]);
    const m = Number(numericDateMatch[2]);
    let y = numericDateMatch[3] ? Number(numericDateMatch[3]) : base.getFullYear();
    if (y < 100) y += 2000;
    const cand = new Date(y, m - 1, d);
    if (!numericDateMatch[3] && cand.getTime() < base.getTime()) {
      cand.setFullYear(y + 1);
    }
    if (!Number.isNaN(cand.getTime())) targetDate = cand;
  } else if (monthNameMatch) {
    const d = Number(monthNameMatch[1]);
    const m = MONTH_MAP[monthNameMatch[2]] ?? base.getMonth() + 1;
    const cand = new Date(base.getFullYear(), m - 1, d);
    if (cand.getTime() < base.getTime()) cand.setFullYear(base.getFullYear() + 1);
    targetDate = cand;
  } else if (/\bheute\b/.test(lower)) {
    targetDate = new Date(base);
  } else if (/\bübermorgen\b|\buebermorgen\b/.test(lower)) {
    targetDate = new Date(base);
    targetDate.setDate(base.getDate() + 2);
  } else if (/\bmorgen\b/.test(lower)) {
    targetDate = new Date(base);
    targetDate.setDate(base.getDate() + 1);
  } else if (inDaysMatch) {
    targetDate = new Date(base);
    targetDate.setDate(base.getDate() + Number(inDaysMatch[1]));
  } else if (inWeeksMatch) {
    targetDate = new Date(base);
    targetDate.setDate(base.getDate() + Number(inWeeksMatch[1]) * 7);
  } else if (/\bnächste woche\b|\bnaechste woche\b/.test(lower)) {
    targetDate = new Date(base);
    targetDate.setDate(base.getDate() + 7);
  } else {
    for (const [dayName, wd] of Object.entries(WEEKDAY_MAP)) {
      if (lower.includes(dayName)) {
        const diff = (wd - base.getDay() + 7) % 7 || 7;
        targetDate = new Date(base);
        targetDate.setDate(base.getDate() + diff);
        break;
      }
    }
  }

  let dueTime: string | undefined;
  const timeMatch = raw.match(/\b(?:um\s+)?(\d{1,2})(?::|\.|h)(\d{2})\s*(?:uhr)?\b/i);
  const hourOnlyMatch = raw.match(/\bum\s+(\d{1,2})\s+uhr\b/i);
  if (timeMatch) {
    const hh = Math.min(23, Number(timeMatch[1]));
    const mm = Math.min(59, Number(timeMatch[2]));
    dueTime = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  } else if (hourOnlyMatch) {
    const hh = Math.min(23, Number(hourOnlyMatch[1]));
    dueTime = `${String(hh).padStart(2, '0')}:00`;
  }

  let estimatedMinutes = isGraded ? 120 : 45;
  const hoursMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(?:stunde|stunden|std\.?)\b/);
  const minsMatch = lower.match(/(\d+)\s*(?:minute|minuten|min\.?)\b/);
  if (/halbe\s+stunde/i.test(lower)) {
    estimatedMinutes = 30;
  } else if (hoursMatch) {
    estimatedMinutes = Math.max(15, Math.round(Number(hoursMatch[1].replace(',', '.')) * 60));
  } else if (minsMatch) {
    estimatedMinutes = Math.max(10, Number(minsMatch[1]));
  }

  const cleanedTitle = raw
    .replace(/^(ich muss noch|ich habe noch|wir haben|pendenz:?|aufgabe:?|erinnere mich an)\s+/i, '')
    .replace(/\s+(?:bis|am|für)\s+(?:heute|morgen|übermorgen|nächste woche|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  const title =
    cleanedTitle.length >= 4
      ? cleanedTitle.charAt(0).toUpperCase() + cleanedTitle.slice(1)
      : raw || 'Neue Pendenz';

  return {
    title,
    category,
    kindLabel,
    dueDate: toLocalDateKey(targetDate),
    dueTime,
    estimatedMinutes,
    subjectId: defaultSubjectId,
    notes: raw !== title ? `Gesprochen: "${raw}"` : undefined,
  };
}
