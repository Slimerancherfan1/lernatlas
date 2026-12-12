import {
  BibleVerse,
  BookEntry,
  CustomSubject,
  DailyQuest,
  GeminiLinksConfig,
  LearningState,
  PendenzItem,
  TopicRegion,
} from '../types/learning';

export const DEFAULT_GEMINI_LINKS: GeminiLinksConfig = {
  geminiChatUrl: 'https://gemini.google.com/app',
  notebookUrl: 'https://notebooklm.google.com/',
  subjectNotebookUrls: {},
  driveFolderUrl: '',
};

export const LEGACY_STARTER_PENDENZ_IDS = [
  'pend-gruppenarbeit-rechtschreibung',
  'pend-abgabe-wortarten',
  'pend-vortrag-sprachvariation',
  'pend-pruefung-linguistik',
];

export const STARTER_CUSTOM_SUBJECTS: CustomSubject[] = [
  {
    id: 'subj-nmg',
    name: 'NMG',
    subtitle: 'Natur, Mensch, Gesellschaft · PH NMS',
    accentColor: '#34d399',
    bigPicture:
      'Natur, Mensch, Gesellschaft verbindet Perspektiven aus Naturwissenschaft, Geografie, Geschichte und Ethik für deinen Primar-/Sek-Unterricht.',
    createdAt: '2026-12-12T00:00:00.000Z',
  },
  {
    id: 'subj-didaktik',
    name: 'Didaktik',
    subtitle: 'Allgemeine & Fachdidaktik · PH NMS',
    accentColor: '#38bdf8',
    bigPicture:
      'Unterricht planen, Lernprozesse strukturieren, Aufträge klar formulieren und Schülerinnen und Schüler gezielt begleiten.',
    createdAt: '2026-12-12T00:00:00.000Z',
  },
  {
    id: 'subj-psychologie',
    name: 'Psychologie · Entwicklung & Lernen',
    subtitle: 'Entwicklungs- & Lernpsychologie · PH NMS',
    accentColor: '#c084fc',
    bigPicture:
      'Wie Kinder und Jugendliche sich entwickeln, beobachten, denken und nachhaltig lernen — als Grundlage für jede Förderplanung.',
    createdAt: '2026-12-12T00:00:00.000Z',
  },
];

export const STARTER_CUSTOM_TOPICS: TopicRegion[] = [
  {
    id: 'nmg-01',
    subjectId: 'subj-nmg',
    number: 1,
    title: 'NMG – Vortrag & Modulüberblick',
    subtitle: 'Präsentation & Kernstrukturen',
    regionName: 'Gipfel der Perspektiven',
    coords: { x: 420, y: 310 },
    connections: [],
    bigPicture:
      'Hier bündelst du deine PowerPoint, Unterlagen und deine eigene Mindmap für den NMG-Vortrag und das Modul.',
    whyItMatters: 'Hilft dir, den Vortrag sicher, anschaulich und frei strukturiert zu halten.',
    boneStructure: [
      {
        id: 'nmg-01-b1',
        title: '1. Kernbotschaft & Roter Faden',
        summary: 'Welche zentrale Frage beantwortet dein NMG-Vortrag in 1–2 Sätzen?',
        curiosityHook: 'Was sollen Zuhörende nach dem Vortrag unbedingt mitnehmen?',
        children: [],
      },
      {
        id: 'nmg-01-b2',
        title: '2. Präsentation & Beispiele',
        summary: 'PowerPoint visuell klar aufbauen und mit konkreten Unterrichtsbeispielen verankern.',
        curiosityHook: 'Welche Folie lässt sich durch ein starkes Bild oder Beispiel noch klarer machen?',
        children: [],
      },
    ],
    lernziele: [
      'PowerPoint-Struktur und roten Faden klar aufbauen',
      'Vortrag frei und mit Blick auf die Zuhörenden üben',
    ],
    sourceFiles: ['NMG Unterlagen & PowerPoint verknüpfen'],
    curveballs: [],
    bossQuestions: [],
    teddyPrompts: [
      {
        id: 'tp-nmg-01',
        title: 'NMG-Vortrag frei proben',
        scenario: 'Erkläre dem Teddybär deinen NMG-Vortrag einmal frei ohne Ablesen.',
        keyConcepts: ['Einstieg', 'Kernidee', 'Beispiel', 'Schluss'],
      },
    ],
    primitives: [],
  },
  {
    id: 'did-01',
    subjectId: 'subj-didaktik',
    number: 1,
    title: 'Didaktik – Modulüberblick & Auftrag',
    subtitle: 'Planung, Aufträge & Weiterarbeit',
    regionName: 'Brücke zur Praxis',
    coords: { x: 420, y: 310 },
    connections: [],
    bigPicture:
      'Sammelt das grosse Ganze deiner Didaktik-Unterlagen, damit Seminar-Aufträge und deine eigene Mindmap nahtlos ineinandergreifen.',
    whyItMatters: 'Gute Didaktik macht den Unterschied zwischen Stoff abarbeiten und echtem Verstehen.',
    boneStructure: [
      {
        id: 'did-01-b1',
        title: '1. Zielsetzung & Aufgabenstellung',
        summary: 'Was ist das konkrete Lernziel des aktuellen Didaktik-Auftrags?',
        curiosityHook: 'Welche Kriterien machen die Abgabe bereit für die nächste Seminar-Runde?',
        children: [],
      },
    ],
    lernziele: [
      'Didaktik-Auftrag strukturieren und rechtzeitig abgeben',
      'Erkenntnisse in einer eigenen Mindmap von aussen nach innen festhalten',
    ],
    sourceFiles: ['Didaktik Unterlagen verknüpfen'],
    curveballs: [],
    bossQuestions: [],
    teddyPrompts: [
      {
        id: 'tp-did-01',
        title: 'Didaktik-Auftrag erklären',
        scenario: 'Erkläre dem Teddybär kurz, worum es im aktuellen Didaktik-Auftrag geht.',
        keyConcepts: ['Lernziel', 'Aufbau', 'Umsetzung'],
      },
    ],
    primitives: [],
  },
  {
    id: 'psy-01',
    subjectId: 'subj-psychologie',
    number: 1,
    title: 'Entwicklung & Lernen – Beobachtung & Grundlagen',
    subtitle: 'Beobachtungsauftrag & Lernpsychologie',
    regionName: 'Tal der Beobachtung',
    coords: { x: 420, y: 310 },
    connections: [],
    bigPicture:
      'Verbindet Entwicklungs- und Lernpsychologie mit dem konkreten Beobachtungsauftrag — von der genauen Beobachtung zur fachlichen Deutung.',
    whyItMatters: 'Beobachtung und Deutung sauber zu trennen ist eine Kernkompetenz jeder Lehrperson.',
    boneStructure: [
      {
        id: 'psy-01-b1',
        title: '1. Beobachtung vs. Interpretation',
        summary: 'Zuerst neutral beschreiben, was sichtbar passiert — erst danach psychologisch deuten.',
        curiosityHook: 'Wo schleicht sich im Beobachtungsbericht schnell eine Bewertung statt einer Beobachtung ein?',
        children: [],
      },
    ],
    lernziele: [
      'Beobachtungsauftrag sauber auswerten und beschreiben',
      'Beobachtungen mit Entwicklungs- und Lerntheorien verknüpfen',
    ],
    sourceFiles: ['Psychologie Entwicklung & Lernen Unterlagen verknüpfen'],
    curveballs: [],
    bossQuestions: [],
    teddyPrompts: [
      {
        id: 'tp-psy-01',
        title: 'Beobachtungsauftrag auf den Punkt bringen',
        scenario: 'Erkläre dem Teddybär die wichtigste Erkenntnis aus deinem Beobachtungsauftrag.',
        keyConcepts: ['Beobachtung', 'Deutung', 'Entwicklung', 'Lernen'],
      },
    ],
    primitives: [],
  },
];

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
    mastery: 0,
    intervalDays: 1,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: new Date().toISOString(),
    lastReviewedAt: null,
    streak: 0,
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
    mastery: 0,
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
    mastery: 0,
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
        mastered: false,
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
        id: 'quest-workflow',
        title: 'Lernschritt abschliessen',
        description: 'Hake 1 Schritt im 5-Schritte-Ablauf ab (Pre-Study, Mindmap, Skinning oder Curveballs).',
        target: 1,
        progress: 0,
        xpReward: 25,
        completed: false,
        actionView: 'compass',
      },
      {
        id: 'quest-active-recall',
        title: 'Aktiver Abruf',
        description: 'Schliesse 1 Curveball-, Teddybär-, Boss- oder Gemini-Runde ab.',
        target: 1,
        progress: 0,
        xpReward: 30,
        completed: false,
        actionView: 'curveball',
      },
      {
        id: 'quest-pendenz-or-bible',
        title: 'Dranbleiben',
        description: 'Hake 1 Pendenz ab oder übe 1 Bibelvers.',
        target: 1,
        progress: 0,
        xpReward: 25,
        completed: false,
        actionView: 'deadlines',
      },
    ],
  };
}

export function buildStarterPendenzen(): PendenzItem[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'pend-spracherwerb-reflexion',
      title: 'Reflexion zum Spracherwerb',
      category: 'task',
      kindLabel: 'Abgabe',
      dueDate: '2026-12-13',
      dueTime: '20:00',
      estimatedMinutes: 60,
      subjectId: 'ph-nms',
      notes: 'Bis morgen (Sonntag, 13.12.) erledigen.',
      status: 'todo',
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: 'pend-nmg-vortrag-ppt',
      title: 'NMG-Vortrag: PowerPoint & Unterlagen fertigstellen',
      category: 'task',
      kindLabel: 'Vorbereitung',
      dueDate: '2026-12-14',
      dueTime: '18:00',
      estimatedMinutes: 120,
      subjectId: 'subj-nmg',
      linkedTopicIds: ['nmg-01'],
      notes: 'Bis Montag fertigstellen, damit wir den NMG-Vortrag (am 16.12.) danach üben können.',
      subtasks: [
        { id: 'sub-nmg-1', label: 'PowerPoint-Folien fertigstellen', done: false },
        { id: 'sub-nmg-2', label: 'Struktur & Sprechnotizen prüfen', done: false },
        { id: 'sub-nmg-3', label: 'Vortrag gemeinsam üben', done: false },
      ],
      status: 'todo',
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: 'pend-psychologie-beobachtungsauftrag',
      title: 'Psychologie (Entwicklung & Lernen): Beobachtungsauftrag',
      category: 'exam',
      kindLabel: 'Abgabe',
      dueDate: '2026-12-14',
      dueTime: '23:59',
      estimatedMinutes: 90,
      subjectId: 'subj-psychologie',
      linkedTopicIds: ['psy-01'],
      notes: 'Muss bis Montag (14.12.) abgegeben sein — noch fertig daran arbeiten.',
      subtasks: [
        { id: 'sub-psy-1', label: 'Beobachtungen auswerten', done: false },
        { id: 'sub-psy-2', label: 'Bericht fertig ausformulieren', done: false },
        { id: 'sub-psy-3', label: 'Fristgerecht abgeben', done: false },
      ],
      status: 'todo',
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: 'pend-didaktik-abgabe',
      title: 'Didaktik: Abgabe zum Weiterarbeiten',
      category: 'task',
      kindLabel: 'Abgabe',
      dueDate: '2026-12-14',
      dueTime: '18:00',
      estimatedMinutes: 60,
      subjectId: 'subj-didaktik',
      linkedTopicIds: ['did-01'],
      notes:
        'Spätestens Dienstag (15.12.) sicher abgeben — idealerweise schon bis Montag (14.12.) fertig, damit wir damit weiterarbeiten können.',
      status: 'todo',
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: 'pend-nmg-vortrag-termin',
      title: 'NMG-Vortrag halten',
      category: 'exam',
      kindLabel: 'Vortrag',
      dueDate: '2026-12-16',
      dueTime: '10:00',
      estimatedMinutes: 60,
      subjectId: 'subj-nmg',
      linkedTopicIds: ['nmg-01'],
      notes:
        'Termin am Mittwoch, 16.12. (im Sprachinput als "16. November" genannt — auf 16.12. gesetzt, bei Bedarf einfach anpassen).',
      status: 'todo',
      createdAt: nowIso,
      completedAt: null,
    },
    {
      id: 'pend-deutsch-reflexion',
      title: 'Deutsch: Reflexion abgeben',
      category: 'task',
      kindLabel: 'Abgabe',
      dueDate: '2026-12-16',
      dueTime: '23:59',
      estimatedMinutes: 60,
      subjectId: 'ph-nms',
      notes: 'Reflexion von Deutsch muss bis am 16.12. fertig gemacht sein.',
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
    stateVersion: 2,
    profile: {
      xp: 0,
      coins: 0,
      level: 1,
      streakDays: 0,
      lastActiveDate: todayStr,
      soundEnabled: true,
      geminiLinks: {
        ...DEFAULT_GEMINI_LINKS,
        subjectNotebookUrls: {},
      },
      dailyQuests: quests,
      questsDate: date,
      customSubjects: STARTER_CUSTOM_SUBJECTS,
      customTopics: STARTER_CUSTOM_TOPICS,
      customCurveballs: [],
      customBossQuestions: [],
      bossTrophies: [],
      activityLog: [],
      questionHistory: [],
      geminiSessions: [],
      processedGeminiSessionIds: [],
      claimedRewardIds: [],
      resourceLinks: {},
      unlockedWorldItems: [],
    },
    topicProgress: {},
    bibleVerses: STARTER_BIBLE_VERSES,
    books: STARTER_BOOKS,
    pendenzen: buildStarterPendenzen(),
    updatedAt: '1970-01-01T00:00:00.000Z',
  };
}
