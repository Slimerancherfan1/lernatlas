import { GoogleGenAI } from '@google/genai';
import {
  BossQuestion,
  CurveballQuestion,
  MindmapBranch,
  PendenzCategory,
  TopicRegion,
} from '../types/learning';

const TEXT_MODEL = 'gemini-4-hydrogen';

function extractJsonObject<T>(raw: string): T | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    const match = raw.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (!match) return null;
    try {
      return JSON.parse(match[1]) as T;
    } catch {
      return null;
    }
  }
}

export function sanitizeApiKey(raw: string): string {
  return raw.trim().replace(/^["']+|["']+$/g, '').replace(/\s+/g, '');
}

export async function testGeminiConnection(apiKey: string): Promise<{ ok: boolean; message: string }> {
  const cleanKey = sanitizeApiKey(apiKey);
  if (!cleanKey) {
    return { ok: false, message: 'Bitte zuerst einen API-Key eingeben.' };
  }
  try {
    const client = new GoogleGenAI({ apiKey: cleanKey });
    const interaction = await client.interactions.create({
      model: TEXT_MODEL,
      input: 'Antworte nur mit: Verbindung zu Gemini 4 Hydrogen aktiv!',
    });
    return {
      ok: true,
      message: interaction.output_text?.trim() || 'Verbindung erfolgreich hergestellt!',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, message: `Fehler: ${msg}` };
  }
}

export interface TeddyTurn {
  role: 'user' | 'teddy';
  text: string;
}

export interface TeddyResponseResult {
  reply: string;
  masteryScore: number;
  coveredConcepts: string[];
  missingHint: string;
}

export async function teddyRespond(
  apiKey: string,
  topic: TopicRegion,
  branchTitle: string,
  keyConcepts: string[],
  history: TeddyTurn[],
  userExplanation: string
): Promise<TeddyResponseResult> {
  const client = new GoogleGenAI({ apiKey: sanitizeApiKey(apiKey) });

  const transcript = history
    .map((h) => `${h.role === 'user' ? 'Lehrperson' : 'Teddy'}: ${h.text}`)
    .join('\n');

  const systemInstruction = `Du bist ein neugieriger, warmherziger digitaler Teddybär, der von seinem Lernpartner (angehende Lehrperson an der PH NMS) ein Thema aus "${topic.title}" erklärt bekommt (Feynman-Methode).
Fokus-Ast: "${branchTitle}".
Das grosse Ganze dieses Themas: ${topic.bigPicture}
Wichtige Kernkonzepte zur Prüfung (ohne sie einfach abzulesen): ${keyConcepts.join(', ')}.

Aufgabe:
1. Lobe kurz und konkret, was in der Erklärung schon richtig und anschaulich war.
2. Falls ein Kernkonzept noch fehlt oder ungenau ist, stelle genau EINE neugierige, sokratische Rückfrage wie ein interessierter Schüler/Teddy (auf Deutsch, inkl. Schweizer Bezug wo sinnvoll).
3. Schätze ein, wie viel Prozent der Kernkonzepte bereits klar erklärt wurden (0-100).

Gib AUSSCHLIESSLICH valides JSON in diesem Schema zurück:
{
  "reply": "Deine herzliche, präzise Teddy-Antwort mit max. 1 Rückfrage (3-5 Sätze)",
  "masteryScore": 0-100,
  "coveredConcepts": ["Liste erkannter Kernkonzepte"],
  "missingHint": "Kurzer Hinweis, was noch vertieft werden könnte (oder leer wenn alles sitzt)"
}`;

  const prompt = `${transcript ? `Bisheriger Dialog:\n${transcript}\n\n` : ''}Neue Erklärung der Lehrperson:\n"${userExplanation}"`;

  const interaction = await client.interactions.create({
    model: TEXT_MODEL,
    system_instruction: systemInstruction,
    input: prompt,
  });

  const text = interaction.output_text || '';
  const parsed = extractJsonObject<TeddyResponseResult>(text);
  if (parsed && parsed.reply) {
    return {
      reply: parsed.reply,
      masteryScore: Math.max(0, Math.min(100, Number(parsed.masteryScore) || 55)),
      coveredConcepts: Array.isArray(parsed.coveredConcepts) ? parsed.coveredConcepts : [],
      missingHint: parsed.missingHint || '',
    };
  }

  return {
    reply: text || 'Oh, spannend erklärt! Kannst du mir noch ein konkretes Beispiel aus dem Unterricht dazu nennen?',
    masteryScore: 60,
    coveredConcepts: [],
    missingHint: '',
  };
}

export async function generateCurveball(
  apiKey: string,
  topic: TopicRegion,
  existingQuestions: CurveballQuestion[]
): Promise<Omit<CurveballQuestion, 'id' | 'createdAt'>> {
  const client = new GoogleGenAI({ apiKey: sanitizeApiKey(apiKey) });

  const boneSummary = topic.boneStructure
    .map((b) => `- ${b.title}: ${b.summary}`)
    .join('\n');

  const existingList = existingQuestions.slice(0, 6).map((q) => `- ${q.question}`).join('\n');

  const prompt = `Erstelle EINE neue, fiese aber faire Prüfungs-Curveball-Frage (Transferfrage, keine reine Definition!) für angehende Lehrpersonen (PH NMS) zum Thema "${topic.title}".
Das grosse Ganze: ${topic.bigPicture}
Struktur:
${boneSummary}
Lernziele: ${topic.lernziele.join(' | ')}

Bereits vorhandene Fragen (NICHT wiederholen):
${existingList}

Gib AUSSCHLIESSLICH valides JSON zurück:
{
  "question": "Die knifflige Praxis-/Transferfrage (gerne mit konkretem Satz-, Wort- oder Unterrichtsbeispiel)",
  "trapHint": "Kurzer Denk-Tipp zur versteckten Prüfungsfalle",
  "idealAnswer": "Präzise, prüfungsreife Musterlösung (2-4 Sätze mit Fachbegriffen)",
  "difficulty": "fies"
}`;

  const interaction = await client.interactions.create({
    model: TEXT_MODEL,
    input: prompt,
  });

  const parsed = extractJsonObject<{
    question: string;
    trapHint: string;
    idealAnswer: string;
    difficulty?: 'tricky' | 'fies' | 'boss';
  }>(interaction.output_text || '');

  if (!parsed?.question) {
    throw new Error('Konnte keine Curveball-Frage aus der Antwort parsen.');
  }

  return {
    topicId: topic.id,
    question: parsed.question,
    trapHint: parsed.trapHint || 'Achte genau auf formale Proben statt Bauchgefühl.',
    idealAnswer: parsed.idealAnswer || '',
    difficulty: parsed.difficulty === 'tricky' || parsed.difficulty === 'boss' ? parsed.difficulty : 'fies',
    isAiGenerated: true,
  };
}

export interface CurveballEvalResult {
  score: 1 | 2 | 3 | 4 | 5;
  feedback: string;
  caughtWell: string;
  missedPoint: string;
}

export async function evaluateCurveballAnswer(
  apiKey: string,
  question: CurveballQuestion,
  userAnswer: string
): Promise<CurveballEvalResult> {
  const client = new GoogleGenAI({ apiKey: sanitizeApiKey(apiKey) });

  const prompt = `Du bewertest eine Antwort auf eine PH-Prüfungs-Curveball-Frage.
Frage: ${question.question}
Musterlösung: ${question.idealAnswer}
Antwort der Studierenden: "${userAnswer}"

Bewerte fair, konkret und ermutigend (Deutsch). Skala 1 bis 5 (5 = prüfungsreif perfekt, 3 = Grundidee richtig aber Fachbegriff/Detail fehlt, 1-2 = Falle übersehen).
Antworte NUR mit JSON:
{
  "score": 4,
  "feedback": "Kurzes Gesamtfeedback (2 Sätze)",
  "caughtWell": "Was genau getroffen wurde",
  "missedPoint": "Was für 100% noch ergänzt werden sollte (oder 'Nichts Wesentliches' bei 5)"
}`;

  const interaction = await client.interactions.create({
    model: TEXT_MODEL,
    input: prompt,
  });

  const parsed = extractJsonObject<CurveballEvalResult>(interaction.output_text || '');
  if (parsed && parsed.feedback) {
    const s = Math.max(1, Math.min(5, Math.round(Number(parsed.score) || 3))) as 1 | 2 | 3 | 4 | 5;
    return {
      score: s,
      feedback: parsed.feedback,
      caughtWell: parsed.caughtWell || '',
      missedPoint: parsed.missedPoint || '',
    };
  }

  return {
    score: 3,
    feedback: interaction.output_text || 'Gute Überlegung! Vergleiche noch einmal mit den Fachbegriffen der Musterlösung.',
    caughtWell: '',
    missedPoint: '',
  };
}

export async function generateBossQuestions(
  apiKey: string,
  topics: TopicRegion[],
  count = 5
): Promise<BossQuestion[]> {
  const client = new GoogleGenAI({ apiKey: sanitizeApiKey(apiKey) });

  const context = topics
    .map((t) => `[${t.id}] Thema ${t.number} ${t.title}: ${t.bigPicture}`)
    .join('\n');

  const prompt = `Erstelle ${count} knackige Multiple-Choice-Prüfungsfragen (mit genau 4 Antwortoptionen, exakt 1 korrekt) über diese Themen:
${context}

Antworte NUR mit einem JSON-Array:
[
  {
    "topicId": "ling-01",
    "prompt": "Frage mit präzisem Beispiel",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctIndex": 0,
    "explanation": "Kurze Begründung mit Fachbegriff"
  }
]`;

  const interaction = await client.interactions.create({
    model: TEXT_MODEL,
    input: prompt,
  });

  const arr = extractJsonObject<
    Array<{
      topicId?: string;
      prompt: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }>
  >(interaction.output_text || '');

  if (!Array.isArray(arr) || arr.length === 0) {
    throw new Error('Keine Boss-Fragen generiert.');
  }

  return arr.map((item, idx) => ({
    id: `bq-ai-${Date.now()}-${idx}`,
    topicId: topics.some((t) => t.id === item.topicId) ? item.topicId! : topics[0].id,
    prompt: item.prompt,
    options: Array.isArray(item.options) && item.options.length === 4 ? item.options : ['A', 'B', 'C', 'D'],
    correctIndex: Math.max(0, Math.min(3, Number(item.correctIndex) || 0)),
    explanation: item.explanation || '',
  }));
}

export async function generateModuleFromNotes(
  apiKey: string,
  subjectName: string,
  rawNotes: string
): Promise<{
  bigPicture: string;
  topics: Omit<TopicRegion, 'id' | 'subjectId'>[];
}> {
  const client = new GoogleGenAI({ apiKey: sanitizeApiKey(apiKey) });

  const prompt = `Ein Student lernt "von aussen nach innen" (zuerst das grosse Ganze / Bone Structure, dann Verästelungen).
Fach: "${subjectName}"
Notizen / Themenübersicht des Users:
"""
${rawNotes.slice(0, 8000)}
"""

Strukturiere daraus 1 kompaktes Überblicks-Thema (oder bis zu 3 Themen, wenn deutlich getrennt) als Abenteuer-Gebiet.
Antworte NUR mit JSON:
{
  "bigPicture": "Übergeordnete Klammer des Fachs (2-3 Sätze)",
  "topics": [
    {
      "number": 1,
      "title": "Thementitel",
      "subtitle": "Kurzer Untertitel",
      "regionName": "Abenteuer-Kartenname (z.B. Tal der Gleichungen)",
      "coords": { "x": 360, "y": 320 },
      "connections": [],
      "bigPicture": "Das grosse Ganze dieses Themas",
      "whyItMatters": "Warum das für Praxis/Prüfung wichtig ist",
      "boneStructure": [
        {
          "id": "b1",
          "title": "1. Hauptast",
          "summary": "Kernaussage",
          "curiosityHook": "Spannende Warum-Frage?",
          "children": [
            { "id": "l1", "title": "Detail", "detail": "Erklärung", "example": "Beispiel" }
          ]
        }
      ],
      "lernziele": ["Lernziel 1", "Lernziel 2"],
      "sourceFiles": ["Eigene Notizen"],
      "curveballs": [
        {
          "id": "cb1",
          "topicId": "temp",
          "question": "Knifflige Transferfrage",
          "trapHint": "Hinweis",
          "idealAnswer": "Musterlösung",
          "difficulty": "tricky"
        }
      ],
      "bossQuestions": [
        {
          "id": "bq1",
          "topicId": "temp",
          "prompt": "Testfrage",
          "options": ["A", "B", "C", "D"],
          "correctIndex": 0,
          "explanation": "Begründung"
        }
      ],
      "teddyPrompts": [
        {
          "id": "tp1",
          "title": "Dem Teddybär erklären",
          "scenario": "Erkläre dem Teddybär das Grundprinzip.",
          "keyConcepts": ["Kernbegriff 1", "Kernbegriff 2"]
        }
      ],
      "primitives": []
    }
  ]
}`;

  const interaction = await client.interactions.create({
    model: TEXT_MODEL,
    input: prompt,
  });

  const parsed = extractJsonObject<{
    bigPicture: string;
    topics: Omit<TopicRegion, 'id' | 'subjectId'>[];
  }>(interaction.output_text || '');

  if (!parsed || !Array.isArray(parsed.topics) || parsed.topics.length === 0) {
    throw new Error('Konnte die Notizen nicht in eine Bone-Structure umwandeln.');
  }

  // Ensure valid branch ids
  const normalized = parsed.topics.map((t, i) => ({
    ...t,
    number: t.number || i + 1,
    coords: t.coords || { x: 260 + i * 260, y: 320 + (i % 2 === 0 ? -70 : 70) },
    boneStructure: (t.boneStructure || []).map((b, bi): MindmapBranch => ({
      ...b,
      id: `custom-b-${Date.now()}-${i}-${bi}`,
      children: (b.children || []).map((c, ci) => ({
        ...c,
        id: `custom-l-${Date.now()}-${i}-${bi}-${ci}`,
      })),
    })),
    primitives: t.primitives || [],
    sourceFiles: t.sourceFiles || ['Eigene Notizen'],
    connections: t.connections || [],
  }));

  return {
    bigPicture: parsed.bigPicture || `Überblick für ${subjectName}`,
    topics: normalized,
  };
}

export interface ParsedGeminiPendenz {
  title: string;
  category: PendenzCategory;
  kindLabel: string;
  dueDate: string;
  dueTime?: string;
  estimatedMinutes: number;
  subjectId?: string;
  notes?: string;
  subtasks?: string[];
}

export async function parsePendenzWithGemini(
  apiKey: string,
  spokenText: string,
  subjects: { id: string; name: string }[],
  todayIso: string
): Promise<ParsedGeminiPendenz | null> {
  const cleanKey = sanitizeApiKey(apiKey);
  if (!cleanKey || !spokenText.trim()) return null;
  try {
    const client = new GoogleGenAI({ apiKey: cleanKey });
    const subjList = subjects.map((s) => `${s.id}: ${s.name}`).join(' | ');
    const prompt = `Du extrahierst eine Studien-Pendenz / Prüfung / Abgabe / Gruppenarbeit aus gesprochener Sprache.
Heute ist ${todayIso}.
Verfügbare Fächer: ${subjList}
Gesprochener Text: "${spokenText}"

Regeln:
- "category" ist "exam" für Prüfungen, Klausuren, Tests, Leistungsnachweise oder benotete Vorträge; sonst "task".
- "kindLabel" ist z.B. "Prüfung", "Benoteter Vortrag", "Vortrag", "Gruppenarbeit", "Abgabe", "Vorbereitung" oder "Pendenz".
- "dueDate" immer im Format YYYY-MM-DD (falls kein Datum genannt, +3 Tage ab heute).
- "estimatedMinutes" realistisch schätzen (z.B. Prüfung 240, benoteter Vortrag 120, Abgabe/Gruppenarbeit 45, oder genannte Zeit).

Antworte NUR mit validem JSON:
{
  "title": "Klarer kurzer Titel",
  "category": "exam" | "task",
  "kindLabel": "Prüfung",
  "dueDate": "YYYY-MM-DD",
  "dueTime": "HH:MM oder null",
  "estimatedMinutes": 60,
  "subjectId": "passende subjectId oder ph-nms",
  "notes": "Optionale Details aus dem Gesprochenen",
  "subtasks": ["Optionaler Teilschritt 1"]
}`;

    const interaction = await client.interactions.create({
      model: TEXT_MODEL,
      input: prompt,
    });

    const parsed = extractJsonObject<{
      title?: string;
      category?: string;
      kindLabel?: string;
      dueDate?: string;
      dueTime?: string | null;
      estimatedMinutes?: number;
      subjectId?: string;
      notes?: string;
      subtasks?: string[];
    }>(interaction.output_text || '');

    if (!parsed?.title || !parsed.dueDate) return null;
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(parsed.dueDate) ? parsed.dueDate : todayIso;
    return {
      title: parsed.title.trim(),
      category: parsed.category === 'exam' ? 'exam' : 'task',
      kindLabel: parsed.kindLabel?.trim() || (parsed.category === 'exam' ? 'Prüfung' : 'Pendenz'),
      dueDate: validDate,
      dueTime: parsed.dueTime && /^\d{2}:\d{2}$/.test(parsed.dueTime) ? parsed.dueTime : undefined,
      estimatedMinutes: Math.max(10, Math.round(Number(parsed.estimatedMinutes) || 45)),
      subjectId: subjects.some((s) => s.id === parsed.subjectId) ? parsed.subjectId : subjects[0]?.id,
      notes: parsed.notes?.trim() || undefined,
      subtasks: Array.isArray(parsed.subtasks)
        ? parsed.subtasks.map((s) => String(s).trim()).filter(Boolean)
        : undefined,
    };
  } catch {
    return null;
  }
}
