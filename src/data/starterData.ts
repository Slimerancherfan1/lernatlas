import {
  BibleVerse,
  BookEntry,
  DailyQuest,
  GeminiLinksConfig,
  LearningState,
  PendenzItem,
} from '../types/learning';

export const DEFAULT_GEMINI_LINKS: GeminiLinksConfig = {
  geminiChatUrl: 'https://gemini.google.com/app',
  notebookUrl: 'https://notebooklm.google.com/',
  subjectNotebookUrls: {},
  driveFolderUrl: '',
};

export const STARTER_BIBLE_VERSES: BibleVerse[] = [
  {
    id: 'verse-psalm-23',
    reference: 'Psalm 23,1–3',
    translation: 'Luther / Zürcher',
    theme: 'Vertrauen & Führung',
    text: 'Der Herr ist mein Hirte, mir wird nichts mangeln. Er weidet mich auf einer grünen Aue und führet mich zum frischen Wasser. Er erquicket meine Seele. Er führet mich auf rechter Strasse um seines Namens willen.',
    chunks: [
      'Der Herr ist mein Hirte, mir wird nichts mangeln.',
      'Er weidet mich auf einer grünen Aue und führet mich zum frischen Wasser.',
      'Er erquicket meine Seele. Er führet mich auf rechter Strasse um seines Namens willen.',
    ],
    mastery: 35,
    intervalDays: 1,
    easeFactor: 2.5,
    repetitions: 1,
    nextReviewAt: new Date().toISOString(),
    lastReviewedAt: null,
    streak: 1,
  },
  {
    id: 'verse-sprueche-3',
    reference: 'Sprüche 3,5–6',
    translation: 'BasisBibel / Elberfelder',
    theme: 'Weisheit & Wegweisung',
    text: 'Verlass dich auf den Herrn von ganzem Herzen, und verlass dich nicht auf deinen Verstand, sondern gedenke an ihn in allen deinen Wegen, so wird er dich recht führen.',
    chunks: [
      'Verlass dich auf den Herrn von ganzem Herzen,',
      'und verlass dich nicht auf deinen Verstand,',
      'sondern gedenke an ihn in allen deinen Wegen, so wird er dich recht führen.',
    ],
    mastery: 20,
    intervalDays: 1,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: new Date().toISOString(),
    lastReviewedAt: null,
    streak: 0,
  },
  {
    id: 'verse-josua-1-9',
    reference: 'Josua 1,9',
    translation: 'Luther',
    theme: 'Mut & Stärke',
    text: 'Habe ich dir nicht geboten: Sei getrost und unverzagt? Lass dir nicht grauen und entsetze dich nicht; denn der Herr, dein Gott, ist mit dir in allem, was du tun wirst.',
    chunks: [
      'Habe ich dir nicht geboten: Sei getrost und unverzagt?',
      'Lass dir nicht grauen und entsetze dich nicht;',
      'denn der Herr, dein Gott, ist mit dir in allem, was du tun wirst.',
    ],
    mastery: 0,
    intervalDays: 1,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: new Date().toISOString(),
    lastReviewedAt: null,
    streak: 0,
  },
  {
    id: 'verse-philipper-4',
    reference: 'Philipper 4,6–7',
    translation: 'Luther',
    theme: 'Frieden & Gebet',
    text: 'Sorget euch um nichts, sondern in allen Dingen lasset eure Bitten in Gebet und Flehen mit Danksagung vor Gott kundwerden! Und der Friede Gottes, der höher ist als alle Vernunft, wird eure Herzen und Sinne in Christus Jesus bewahren.',
    chunks: [
      'Sorget euch um nichts, sondern in allen Dingen lasset eure Bitten in Gebet und Flehen mit Danksagung vor Gott kundwerden!',
      'Und der Friede Gottes, der höher ist als alle Vernunft,',
      'wird eure Herzen und Sinne in Christus Jesus bewahren.',
    ],
    mastery: 0,
    intervalDays: 1,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: new Date().toISOString(),
    lastReviewedAt: null,
    streak: 0,
  },
  {
    id: 'verse-roemer-8-28',
    reference: 'Römer 8,28',
    translation: 'Luther',
    theme: 'Hoffnung & Berufung',
    text: 'Wir wissen aber, dass denen, die Gott lieben, alle Dinge zum Besten dienen, denen, die nach seinem Ratschluss berufen sind.',
    chunks: [
      'Wir wissen aber, dass denen, die Gott lieben,',
      'alle Dinge zum Besten dienen,',
      'denen, die nach seinem Ratschluss berufen sind.',
    ],
    mastery: 15,
    intervalDays: 1,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: new Date().toISOString(),
    lastReviewedAt: null,
    streak: 0,
  },
  {
    id: 'verse-jesaja-40-31',
    reference: 'Jesaja 40,31',
    translation: 'Luther',
    theme: 'Kraft & Ausdauer',
    text: 'Aber die auf den Herrn harren, kriegen neue Kraft, dass sie auffahren mit Flügeln wie Adler, dass sie laufen und nicht matt werden, dass sie wandeln und nicht müde werden.',
    chunks: [
      'Aber die auf den Herrn harren, kriegen neue Kraft,',
      'dass sie auffahren mit Flügeln wie Adler,',
      'dass sie laufen und nicht matt werden, dass sie wandeln und nicht müde werden.',
    ],
    mastery: 0,
    intervalDays: 1,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: new Date().toISOString(),
    lastReviewedAt: null,
    streak: 0,
  },
];

export const STARTER_BOOKS: BookEntry[] = [
  {
    id: 'book-make-it-stick',
    title: 'Make It Stick – Das Geheimnis des erfolgreichen Lernens',
    author: 'Peter C. Brown, Henry L. Roediger, Mark A. McDaniel',
    category: 'Lernpsychologie',
    bigPicture:
      'Echtes Lernen fühlt sich oft anstrengend an: Statt passivem Wiederlesen sorgen aktives Abrufen (Retrieval Practice), zeitlich verteiltes Wiederholen (Spaced Repetition), Verschachteln (Interleaving) und eigenes Erklären (Elaboration) für tief verankertes Wissen.',
    facts: [
      {
        id: 'f-mis-1',
        text: 'Testing Effect: Selbsttests und freie Wiedergabe verankern Wissen deutlich stärker als erneutes Lesen.',
        whyItMatters: 'Genau deshalb trainierst du hier mit Teddybär-Modus, Curveballs und Boss-Fights statt nur Folien zu lesen.',
        mastered: true,
      },
      {
        id: 'f-mis-2',
        text: 'Desirable Difficulties (Wünschenswerte Schwierigkeiten): Wenn das Gehirn beim Abruf leicht kämpfen muss, entstehen stärkere Gedächtnisspuren.',
        whyItMatters: 'Erklärt, warum knifflige Curveball-Fragen und Abfragen mit Zeitdruck so effektiv sind.',
        mastered: false,
      },
      {
        id: 'f-mis-3',
        text: 'Illusion of Competence: Flüssiges Lesen von Folien täuscht Vertrautheit mit echtem Können vor.',
        whyItMatters: 'Erst wenn du ein Thema deinem Teddybär ohne Spickzettel erklären kannst, sitzt es wirklich.',
        mastered: false,
      },
    ],
    curveballs: [
      {
        id: 'cb-mis-1',
        topicId: 'book-make-it-stick',
        question:
          'Warum schneiden Studierende, die denselben Stoff dreimal hintereinander lesen, in einer Prüfung nach einer Woche meist schlechter ab als solche, die nur einmal lesen und sich dann selbst testen?',
        trapHint: 'Stichwort: Fluency Illusion vs. Retrieval Practice.',
        idealAnswer:
          'Mehrfaches Lesen erzeugt lediglich Verarbeitungsflüssigkeit (Illusion of Competence). Aktives Abrufen zwingt das Gehirn, Abrufpfade zu rekonstruieren und Wissenslücken sofort sichtbar zu machen.',
        difficulty: 'tricky',
      },
    ],
    tags: ['lernen', 'gedächtnis', 'didaktik'],
    addedAt: new Date().toISOString(),
  },
  {
    id: 'book-sprachdidaktik',
    title: 'Sprachwelt & Die Sprachstarken – Didaktischer Leitfaden',
    author: 'PH NMS / Deutschschweizer Sprachlehrmittel',
    category: 'Fachdidaktik Deutsch',
    bigPicture:
      'Moderne Deutschdidaktik im Lehrplan 21 führt Schülerinnen und Schüler forschend und entdeckend an Sprache heran: Über Proben (Verschiebe-, Ersatz-, Weglassprobe) und Baumuster (z.B. Trochäus-Silbenmodell) entdecken Kinder Sprachstrukturen selbst, statt nur Regeln auswendig zu lernen.',
    facts: [
      {
        id: 'f-sd-1',
        text: 'LP21 Kompetenzbereich D.5 «Sprache(n) im Fokus» trennt Verfahren/Proben (D.5.A) von Grammatikbegriffen (D.5.D) und Rechtschreibregeln (D.5.E).',
        whyItMatters: 'Zeigt die direkte Brücke zwischen Linguistik-Vorlesung und deinem eigenen Primar-/Sek-Unterricht.',
        mastered: false,
      },
      {
        id: 'f-sd-2',
        text: '«Wasser» ist in der Schweiz didaktisch heikel für das Silbengelenk (Baumuster 3), weil wir <ss> auch nach langem Vokal/Diphthong schreiben (z.B. heisser Sommer).',
        whyItMatters: 'Typische PH-Prüfungsfalle: Sprachwelt-Beispiele immer kritisch mit dem CH-Regelwerk abgleichen!',
        mastered: false,
      },
    ],
    curveballs: [],
    tags: ['ph-nms', 'lehrplan21', 'sprachwelt'],
    addedAt: new Date().toISOString(),
  },
];

export function buildDefaultDailyQuests(todayStr: string): { quests: DailyQuest[]; date: string } {
  return {
    date: todayStr,
    quests: [
      {
        id: 'quest-discover',
        title: 'Nebel lichten',
        description: 'Erkunde 1 neues Gebiet oder öffne einen neuen Mindmap-Ast.',
        target: 1,
        progress: 0,
        xpReward: 40,
        completed: false,
        actionView: 'map',
      },
      {
        id: 'quest-teddy-or-cb',
        title: 'Aktiver Abruf',
        description: 'Meistere 1 Curveball-Frage oder erkläre dem Teddybär ein Thema.',
        target: 1,
        progress: 0,
        xpReward: 60,
        completed: false,
        actionView: 'curveball',
      },
      {
        id: 'quest-bible',
        title: 'Wort im Herzen',
        description: 'Repetiere 1 Bibelvers in der Primitives-Forge.',
        target: 1,
        progress: 0,
        xpReward: 45,
        completed: false,
        actionView: 'bible',
      },
    ],
  };
}

function offsetDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function buildStarterPendenzen(): PendenzItem[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'pend-gruppenarbeit-rechtschreibung',
      title: 'Gruppenarbeit vorbereiten: Rechtschreibprinzipien',
      category: 'task',
      kindLabel: 'Gruppenarbeit',
      dueDate: offsetDays(2),
      dueTime: '18:00',
      estimatedMinutes: 45,
      subjectId: 'ph-nms',
      linkedTopicIds: ['ling-08'],
      notes: 'Beispiele zu Silbengelenk und Morphemkonstanz fürs gemeinsame Dokument sammeln.',
      subtasks: [
        { id: 'sub-1', label: '3 CH-Sonderfälle notieren', done: false },
        { id: 'sub-2', label: 'Stichpunkte in Gruppen-Doc stellen', done: false },
      ],
      status: 'todo',
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: 'pend-abgabe-wortarten',
      title: 'Seminar-Abgabe: Kurze Reflexion zu Wortarten',
      category: 'task',
      kindLabel: 'Abgabe',
      dueDate: offsetDays(5),
      dueTime: '23:59',
      estimatedMinutes: 30,
      subjectId: 'ph-nms',
      linkedTopicIds: ['ling-06'],
      notes: 'Kurze Analyse anhand der Wortartenproben hochladen.',
      status: 'todo',
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: 'pend-vortrag-sprachvariation',
      title: 'Benoteter Vortrag: Sprachvariation & Dialekte',
      category: 'exam',
      kindLabel: 'Benoteter Vortrag',
      dueDate: offsetDays(9),
      dueTime: '10:15',
      estimatedMinutes: 120,
      subjectId: 'ph-nms',
      linkedTopicIds: ['ling-09'],
      notes: '10-Minuten-Input zu Mundart vs. Standardsprache in der Schule (zählt als Leistungsnachweis).',
      subtasks: [
        { id: 'sub-v1', label: 'Roten Faden (Bone Structure) festlegen', done: false },
        { id: 'sub-v2', label: 'Folien & Hörbeispiel vorbereiten', done: false },
        { id: 'sub-v3', label: 'Einmal frei dem Teddybär vortragen', done: false },
      ],
      status: 'todo',
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: 'pend-pruefung-linguistik',
      title: 'Modulprüfung: Grundlagen Linguistik',
      category: 'exam',
      kindLabel: 'Prüfung',
      dueDate: offsetDays(21),
      dueTime: '09:00',
      estimatedMinutes: 300,
      subjectId: 'ph-nms',
      linkedTopicIds: ['ling-01', 'ling-02', 'ling-03'],
      notes: 'Schriftliche Modulprüfung über alle 11 Themen — Curveballs und Boss-Fight trainieren!',
      status: 'todo',
      createdAt: nowIso,
      completedAt: null,
    },
  ];
}

export function createInitialLearningState(): LearningState {
  const todayStr = new Date().toISOString().slice(0, 10);
  const { quests, date } = buildDefaultDailyQuests(todayStr);

  return {
    profile: {
      xp: 65,
      coins: 35,
      level: 1,
      streakDays: 1,
      lastActiveDate: todayStr,
      soundEnabled: true,
      geminiLinks: {
        ...DEFAULT_GEMINI_LINKS,
        subjectNotebookUrls: {},
      },
      dailyQuests: quests,
      questsDate: date,
      customSubjects: [],
      customTopics: [],
      customCurveballs: [],
      customBossQuestions: [],
      bossTrophies: [],
      activityLog: [
        {
          id: 'act-init',
          timestamp: new Date().toISOString(),
          type: 'discover',
          label: 'Expedition Grundlagen Linguistik gestartet',
          xpEarned: 65,
        },
      ],
      questionHistory: [],
      geminiSessions: [],
      processedGeminiSessionIds: [],
    },
    topicProgress: {
      'ling-01': {
        topicId: 'ling-01',
        status: 'exploring',
        mastery: 30,
        easeFactor: 2.5,
        intervalDays: 1,
        repetitions: 1,
        nextReviewAt: new Date().toISOString(), // Due now for immediate Spaced Repetition demo
        lastReviewedAt: new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(),
        exploredBranchIds: ['ling-01-b1'],
        starredBranchIds: ['ling-01-b3'],
        completedLernziele: [0],
        personalBranches: [],
        personalNotes: '',
        masteredPrimitives: [],
      },
    },
    bibleVerses: STARTER_BIBLE_VERSES,
    books: STARTER_BOOKS,
    pendenzen: buildStarterPendenzen(),
    updatedAt: '1970-01-01T00:00:00.000Z',
  };
}
