import { TopicRegion } from '../types/learning';

export const MODULE_BIG_PICTURE = {
  subjectId: 'ph-nms',
  title: 'Deutsch: Grundlagen Linguistik (PH NMS)',
  lecturer: 'Prof. Dr. Constanze Vorwerg · Bezug: Lehrplan 21 & Sprachwelt / Die Sprachstarken',
  overview:
    'Sprache ist kein loser Haufen von Regeln, sondern ein hierarchisches System aus sechs Schichten – vom kleinsten Laut bis zum ganzen Gespräch. Wer als Lehrperson dieses Gerüst („Bone Structure“) von aussen nach innen durchschaut, versteht nicht nur die Grammatik und Rechtschreibung selbst, sondern kann Kinderfehler diagnostizieren und forschend-entdeckenden Deutschunterricht gestalten.',
  layers: [
    {
      step: '1. Fundament & Zeichen',
      topics: 'Thema 1 (Sprache & Zeichen)',
      summary: 'Deskriptiver Blick, Semiotik (Index/Ikon/Symbol) & de Saussures bilaterales Zeichen.',
    },
    {
      step: '2. Laut & Silbe',
      topics: 'Thema 2 (Phonologie/Graphematik) → Thema 3 (Silben)',
      summary: 'Wie Laute gebildet werden, wie Alphabetschrift Laute abbildet und wie der Trochäus Silben ordnet.',
    },
    {
      step: '3. Wort & Bedeutung',
      topics: 'Thema 4 (Wortbildung) → Thema 5 (Wortschatz/Semantik)',
      summary: 'Morpheme als Bausteine, neue Lexeme (Komposition/Derivation/Konversion) & mentale Bedeutungsnetze.',
    },
    {
      step: '4. Satz & Orthographie',
      topics: 'Thema 6 (Wortarten) → Thema 7 (Syntax) → Thema 8 (Rechtschreibprinzipien)',
      summary: 'Fünf-Wortarten-Lehre, Satzglieder/Feldermodell & wie alle Ebenen die Rechtschreibung steuern.',
    },
    {
      step: '5. Sprachgebrauch & Realität',
      topics: 'Thema 9 (Varietäten/CH) → Thema 10 (Mündlichkeit/Schriftlichkeit) → Thema 11 (Gespräche & Texte)',
      summary: 'Schweizerdeutsch vs. Standard, konzeptionelle Mündlichkeit/Schriftlichkeit, Kohärenz & Textmuster.',
    },
  ],
};

export const LINGUISTIK_TOPICS: TopicRegion[] = [
  {
    id: 'ling-01',
    subjectId: 'ph-nms',
    number: 1,
    title: 'Sprache, Linguistik & Zeichen',
    subtitle: 'Einführung ins Modul & Semiotik',
    regionName: 'Kap der Zeichen',
    coords: { x: 140, y: 170 },
    connections: ['ling-02', 'ling-05', 'ling-09'],
    bigPicture:
      'Bevor wir Laute, Wörter oder Sätze zerlegen, klären wir die Grundfrage: Was ist Sprache überhaupt? Die Linguistik beschreibt Sprache wertfrei (deskriptiv, nicht vorschreibend) als mehrschichtiges Zeichensystem, in dem Ausdruck und Inhalt durch gesellschaftliche Konvention verknüpft sind.',
    whyItMatters:
      'Im COACTIV-Professionalitätsmodell und Lehrplan 21 (D.5 Sprache(n) im Fokus) bildet wissenschaftliches Fachwissen das Fundament: Erst wenn du verstehst, warum ein Kind bei „S O N N E“ noch Zeichnung und Schrift verwechselt (Dehn 2007), kannst du den Schriftspracherwerb gezielt begleiten.',
    sourceFiles: [
      '00_Einführung_Modul_FOLIEN.pdf',
      '01 Linguistik_Sprache_FOLIEN.pdf',
      '01_Dt_Ling_Dossier_Sprache.pdf',
    ],
    boneStructure: [
      {
        id: 'ling-01-b1',
        title: '1. Deskriptive Linguistik & COACTIV-Rolle',
        summary:
          'Sprachwissenschaft beschreibt und erklärt reale Sprachsysteme wertfrei, statt Normen vorzuschreiben.',
        curiosityHook:
          'Warum darf eine Linguistin nicht sagen „Das ist schlechtes Deutsch“, obwohl sie Lehrerinnen ausbildet?',
        children: [
          {
            id: 'ling-01-b1-l1',
            title: 'Deskriptiv vs. Präskriptiv',
            detail:
              'Deskriptiv = wertfrei beobachten und erklären, wie Sprache funktioniert. Präskriptiv = vorschreiben, was als „richtig“ oder „guter Stil“ gilt (z.B. Orthographie-Regelwerk).',
            example: 'Methoden: Segmentieren (Zerlegen), Klassifizieren, Sprachcorpora & Experimente.',
          },
          {
            id: 'ling-01-b1-l2',
            title: 'Fachwissen vs. Alltagswissen (COACTIV)',
            detail:
              'Lehrpersonen brauchen profundes Fachwissen über das Sprachsystem, das weit über das Zielwissen der SuS hinausgeht.',
            example: 'LP21 Kompetenzbereiche: Hören, Lesen, Sprechen, Schreiben, Sprache(n) im Fokus, Literatur im Fokus.',
          },
        ],
      },
      {
        id: 'ling-01-b2',
        title: '2. Semiotik & 3 Zeichentypen nach Peirce',
        summary:
          'Zeichen machen Dinge geistig verfügbar, ohne dass die Dinge physisch anwesend sind.',
        curiosityHook:
          'Was unterscheidet einen Rauchpilz am Horizont von einem Smiley und dem Wort „Feuer“?',
        children: [
          {
            id: 'ling-01-b2-l1',
            title: 'Index / Symptom (Folge-Verhältnis)',
            detail:
              'Anzeiger mit kausaler Wenn-dann- oder Ursache-Wirkung-Relation zum Bezeichneten.',
            example: 'Rauch → Feuer; Lächeln → Freude; Fieber → Krankheit.',
          },
          {
            id: 'ling-01-b2-l2',
            title: 'Ikon (Ähnlichkeitsverhältnis)',
            detail:
              'Bildzeichen, das durch äussere Ähnlichkeit auf das Objekt verweist.',
            example: 'Piktogramm, Porträtfoto, frühe Hieroglyphen.',
          },
          {
            id: 'ling-01-b2-l3',
            title: 'Symbol (weder Ähnlichkeit noch Folge)',
            detail:
              'Rein willkürliche, erlernte Konvention innerhalb einer Gemeinschaft.',
            example: 'Wörter wie «Sonne», Ziffern, Verkehrszeichen wie «Einfahrt verboten».',
          },
        ],
      },
      {
        id: 'ling-01-b3',
        title: '3. Das bilaterale Zeichen (de Saussure) & Strukturalismus',
        summary:
          'Jedes Sprachzeichen ist wie eine Münze mit zwei untrennbaren Seiten: Ausdruck (Bezeichnendes) und Inhalt (Bezeichnetes).',
        curiosityHook:
          'Warum heisst ein Baum auf Deutsch „Baum“, auf Französisch „arbre“ – und warum kannst du ihn trotzdem nicht einfach umtaufen?',
        children: [
          {
            id: 'ling-01-b3-l1',
            title: 'Arbitrarität, Konventionalität, Assoziativität',
            detail:
              'Arbiträr = willkürliche Beziehung zwischen Lautfolge und Bedeutung; Konventionell = feste Übereinkunft der Sprachgemeinschaft; Assoziativ = feste Verknüpfung im Gedächtnis.',
          },
          {
            id: 'ling-01-b3-l2',
            title: 'Strukturalismus: Langue vs. Parole',
            detail:
              'Bedeutung entsteht durch Abgrenzung im System (Berg vs. Hügel/Tal). Langue = das zugrundeliegende Regelsystem; Parole = das konkrete Sprechen.',
          },
          {
            id: 'ling-01-b3-l3',
            title: '6 Sprachebenen (nach Crystal)',
            detail:
              'Hierarchie von unten nach oben: Phonetik/Phonologie → Graphematik → Morphologie → Syntax → Semantik → Diskurs/Pragmatik.',
          },
        ],
      },
    ],
    lernziele: [
      'Deskriptive Herangehensweise in der Linguistik im Unterschied zur präskriptiven erklären',
      'Mehrschichtigkeit von Sprache anhand der sprachlichen Ebenen nennen und unterscheiden',
      'Das bilaterale Zeichenmodell nach de Saussure (Ausdrucks- und Inhaltsseite) erklären',
      'Arbitrarität, Konventionalität und Assoziativität erläutern',
      'Die 3 Zeichentypen nach Peirce (Index, Ikon, Symbol) Beispielen begründet zuordnen',
    ],
    curveballs: [
      {
        id: 'cb-01-1',
        topicId: 'ling-01',
        question:
          'Ein Kind malt zur Aufgabe „Schreib Sonne!“ eine gelbe Sonne und sagt stolz: „Das ist S-O-N-N-E.“ Welcher Zeichentyp nach Peirce liegt beim Gemalten vor, welcher bei der Schrift – und warum verwechselt das Kind beides?',
        trapHint: 'Unterscheide Ähnlichkeitsrelation (Ikon) und willkürliche Konvention (Symbol).',
        idealAnswer:
          'Die gemalte Sonne ist ein Ikon (Ähnlichkeitsbeziehung). Geschriebene Buchstaben wie <Sonne> sind hingegen Symbole (arbiträr und konventionell auf Laute bezogen). Kinder müssen im Schriftspracherwerb erst entdecken, dass Schrift nicht die Welt abbildet, sondern gesprochene Sprache repräsentiert.',
        difficulty: 'tricky',
      },
      {
        id: 'cb-01-2',
        topicId: 'ling-01',
        question:
          'Ein Kollege sagt: „De Saussure behauptet, Sprachzeichen seien arbiträr. Also kann ich ab morgen einfach ‚Stuhl‘ sagen, wenn ich ‚Tisch‘ meine!“ Widerlege ihn mit de Saussures eigenem Modell.',
        trapHint: 'Arbitrarität gilt nie allein – was stabilisiert das Zeichen?',
        idealAnswer:
          'Arbitrarität bedeutet nicht individuelle Beliebigkeit, sondern fehlende naturgegebene Motiviertheit. Dem steht die Konventionalität gegenüber: Die Sprachgemeinschaft hat sich kollektiv auf die stabile Verbindung von Ausdruck und Inhalt geeinigt, und genau so ist sie im Gedächtnis assoziativ verankert.',
        difficulty: 'tricky',
      },
      {
        id: 'cb-01-3',
        topicId: 'ling-01',
        question:
          'Was bedeutet die strukturalistische Aussage „Ein Begriff wie ‚Berg‘ erhält seine Bedeutung durch Absetzung, nicht durch das Ding in der Landschaft“?',
        trapHint: 'Denke an «langue» und Nachbarbegriffe wie Hügel, Tal, Senke.',
        idealAnswer:
          'Im Strukturalismus existiert kein Zeichen isoliert. Die Bedeutung von „Berg“ definiert sich über Relationen und Gegensätze innerhalb des Sprachsystems (langue) gegenüber „Hügel“, „Tal“ oder „Senke“.',
        difficulty: 'fies',
      },
    ],
    bossQuestions: [
      {
        id: 'bq-01-1',
        topicId: 'ling-01',
        prompt: 'Welche Aussage beschreibt die Herangehensweise der modernen Linguistik korrekt?',
        options: [
          'Sie beschreibt Sprachgebrauch und Sprachsysteme wertfrei (deskriptiv).',
          'Sie legt verbindlich fest, was guter Stil und richtiges Deutsch ist (präskriptiv).',
          'Sie beschäftigt sich ausschliesslich mit geschriebener Hochliteratur.',
          'Sie lehnt empirische Methoden wie Corpora und Experimente ab.',
        ],
        correctIndex: 0,
        explanation:
          'Linguistik arbeitet deskriptiv: Sie segmentiert, klassifiziert und untersucht Sprache empirisch, ohne vorzuschreiben.',
      },
      {
        id: 'bq-01-2',
        topicId: 'ling-01',
        prompt: 'Ein unwillkürliches Zittern vor Kälte zeigt einem Beobachter, dass jemand friert. Welcher Zeichentyp nach Peirce ist das Zittern?',
        options: ['Ikon', 'Symbol', 'Index / Symptom', 'Allograph'],
        correctIndex: 2,
        explanation: 'Zwischen Frieren und Zittern besteht eine natürliche Ursache-Folge-Relation → Index/Symptom.',
      },
      {
        id: 'bq-01-3',
        topicId: 'ling-01',
        prompt: 'Welche drei Merkmale kennzeichnen bei de Saussure das Verhältnis von Bezeichnendem und Bezeichnetem?',
        options: [
          'ikonisch, indexikalisch, biologisch',
          'arbiträr, konventionell, assoziativ',
          'phonetisch, graphematisch, orthographisch',
          'präskriptiv, normativ, historisch',
        ],
        correctIndex: 1,
        explanation:
          'Laut Vorlesung Folie 11: Arbitrarität (willkürlich), Konventionalität (Übereinkunft) und Assoziativität (Verknüpfung im Gedächtnis).',
      },
    ],
    teddyPrompts: [
      {
        id: 'tp-01-1',
        title: 'Das bilaterale Zeichen & Peirce einfach erklärt',
        scenario:
          'Dein Teddybär versteht nicht, warum ein gemalter Apfel etwas anderes ist als das geschriebene Wort „Apfel“ und warum Linguistinnen Dialekte nicht als „falsch“ bezeichnen.',
        keyConcepts: ['deskriptiv vs. präskriptiv', 'Ikon vs. Symbol vs. Index', 'Bezeichnendes & Bezeichnetes', 'Arbitrarität & Konventionalität'],
      },
    ],
    primitives: [
      {
        id: 'pr-01-1',
        term: 'Deskriptiv vs. Präskriptiv',
        definition: 'Wertfreie Beschreibung vs. normative Vorschrift.',
        example: 'Linguistik untersucht auch «weil + Hauptsatzstellung» deskriptiv.',
      },
      {
        id: 'pr-01-2',
        term: 'Bilaterales Zeichen',
        definition: 'Einheit aus Bezeichnendem (Ausdrucksseite) und Bezeichnetem (Inhaltsseite) nach de Saussure.',
        example: 'Lautfolge [baʊm] ↔ Vorstellung «Baum».',
      },
      {
        id: 'pr-01-3',
        term: 'Index / Ikon / Symbol',
        definition: 'Peirce-Zeichentypen: Folge-Relation / Ähnlichkeit / willkürliche Konvention.',
        example: 'Rauch (Index), Foto (Ikon), Wort «Feuer» (Symbol).',
      },
    ],
  },

  {
    id: 'ling-02',
    subjectId: 'ph-nms',
    number: 2,
    title: 'Phonologie & Graphematik',
    subtitle: 'Lautsystem, IPA & Schriftprinzip',
    regionName: 'Echotal der Laute',
    coords: { x: 355, y: 125 },
    connections: ['ling-01', 'ling-03', 'ling-08'],
    bigPicture:
      'Alphabetische Schrift bildet Laute ab – aber nicht 1:1. Phonetik untersucht die physikalische Bildung der Laute (Phone [ ]), Phonologie ihre bedeutungsunterscheidende Funktion im System (Phoneme / /), und Graphematik zeigt, wie Buchstaben (Grapheme < >) systematisch auf Phoneme verweisen.',
    whyItMatters:
      'Warum können Kinder Wörter mit [m, n, f, s, ʃ] viel leichter lautgetreu verschriften als Wörter mit [p, t, k, b, d, g]? Weil Nasale und Reibelaute Dauerkonsonanten sind, während Stopplaute nur beim Sprengen des Verschlusses kurz existieren! Dieses Wissen steuert deinen Erstlese- und Rechtschreibunterricht.',
    sourceFiles: [
      '02a Phonologie_Vl.Linguistik_FOLIEN.pdf',
      '02b Graphematik_Vl.Linguistik_FOLIEN.pdf',
      '02 ÜBUNGSAUFGABEN_Phonologie.docx',
      '02 LÖSUNG_ÜBUNGSAUFGABEN_Phonologie.pdf',
    ],
    boneStructure: [
      {
        id: 'ling-02-b1',
        title: '1. Phonetik vs. Phonologie (Phon, Phonem, Allophon)',
        summary:
          'Materielle Lautbildung vs. abstrakte Funktion zur Bedeutungsunterscheidung.',
        curiosityHook:
          'Warum sind der ich-Laut [ç] und der ach-Laut [x] zwar verschiedene Phone, aber dasselbe Phonem /x/?',
        children: [
          {
            id: 'ling-02-b1-l1',
            title: 'Notationskonventionen',
            detail:
              'Eckige Klammern [ ] = Phonetik (konkrete Laute/Phone); Schrägstriche / / = Phonologie (abstrakte Phoneme); Spitze Klammern < > = Graphematik (Schriftzeichen).',
            example: "['kɪndɪʃ] vs. /'kɪndɪʃ/ vs. <kindisch>",
          },
          {
            id: 'ling-02-b1-l2',
            title: 'Minimalpaartest & Allophone',
            detail:
              'Phoneme lassen sich nur über Minimalpaare ermitteln (Wortpaare, die sich in genau einem Laut unterscheiden und verschiedene Bedeutungen haben). Allophone sind Varianten desselben Phonems ohne Bedeutungswechsel.',
            example: 'Gasse/Kasse (/g/ vs. /k/); biete/bitte (/i:/ vs. /ɪ/). Allophone: [ç] vs. [x] oder Zungen-/Zäpfchen-R.',
          },
        ],
      },
      {
        id: 'ling-02-b2',
        title: '2. Klassifikation von Konsonanten & Vokalen',
        summary:
          'Konsonanten sind Hindernislaute (3 Kriterien), Vokale sind Öffnungslaute (4 Kriterien).',
        curiosityHook:
          'Warum verwechseln Schweizer Kinder besonders oft <g>/<k> oder <d>/<t> beim Schreiben?',
        children: [
          {
            id: 'ling-02-b2-l1',
            title: '3 Kriterien der Konsonanten',
            detail:
              '1. Artikulationsart (Stopplaute/Plosive, Reibelaute/Frikative, Nasale, Approximanten, Vibranten). 2. Artikulationsstelle (bilabial, labiodental, alveolar, velar…). 3. Fortis vs. Lenis (starker vs. schwacher Luftstrom; in CH-Varietäten oft stimmlos-unbehaucht vs. stimmlos!).',
            example: 'Kanne [k] vs. Tanne [t]: beide harte Stopplaute (Fortes), nur Stelle verschieden (velar vs. alveolar).',
          },
          {
            id: 'ling-02-b2-l2',
            title: '4 Kriterien der Vokale & Schwa',
            detail:
              '1. Quantität/Gespanntheit (lang [:] vs. kurz). 2. Zungenhöhe (hoch/geschlossen bis tief/offen). 3. Zungenlage (vorn, zentral, hinten). 4. Lippenrundung. Sonderfälle: Schwa [ə] und a-Schwa [ɐ] (im Schweizerhochdeutschen wird <er> meist als [ər/əʀ] statt [ɐ] gesprochen!).',
            example: 'Wal [a:] vs. Wall [a]; Ofen [o:] vs. offen [ɔ]; Spiez [ʃpiəts] mit fallendem Diphthong.',
          },
        ],
      },
      {
        id: 'ling-02-b3',
        title: '3. Graphematik, GPK & Phonologische Bewusstheit',
        summary:
          'Das phonologische Prinzip als Gerüst unserer Alphabetschrift – und warum es keine 1:1-Zuordnung gibt.',
        curiosityHook:
          'Warum steht im Satz „Die kleine Hexe holt Kekse – Wachs – klecks – flugs“ fünfmal derselbe Klang [ks] mit fünf verschiedenen Schreibungen?',
        children: [
          {
            id: 'ling-02-b3-l1',
            title: 'Schriftsysteme & Graphem-Phonem-Korrespondenz',
            detail:
              'Logographisch (Wort/Morphem) vs. Silbisch (Silbe) vs. Alphabetisch (Laut). Grapheme können 1 Buchstabe (<a>), Digraph (<ch>) oder Trigraph (<sch>) sein. Allographe sind Varianten wie <G/g>.',
            example: '/ks/ → <x> (Hexe), <ks> (Kekse), <chs> (Wachs), <cks> (Klecks), <gs> (flugs).',
          },
          {
            id: 'ling-02-b3-l2',
            title: 'Phonologische Bewusstheit & Alphabetische Strategie',
            detail:
              'Im weiteren Sinne: Reime erkennen, Silben klatschen. Im engeren Sinne: Anlaute vergleichen/erkennen, Phoneme synthetisieren. Wichtiger Prädiktor für Lese-/Schreiberfolg (Förderung schon im Kindergarten!).',
            example: 'Dauerkonsonanten [m, n, f, s, ʃ] sind zum Mitsprechen beim alphabetischen Schreiben am leichtesten.',
          },
        ],
      },
    ],
    lernziele: [
      'Phon, Phonem, Allophon und Minimalpaar anhand von Beispielen erläutern',
      'Grundlegenden artikulatorischen Unterschied zwischen Konsonant (Hindernis) und Vokal (Öffnung) benennen',
      'Konsonanten nach 3 Kriterien (Art, Stelle, Fortis/Lenis) und Vokale nach 4 Kriterien vergleichen',
      'Das phonologische Prinzip (GPK) und Abweichungen davon analysieren',
      'Phonologische Bewusstheit (i.e.S. / i.w.S.) und alphabetische Strategie erklären',
    ],
    curveballs: [
      {
        id: 'cb-02-1',
        topicId: 'ling-02',
        question:
          'Warum empfiehlt die Didaktik beim alphabetischen Schreiben zuerst Wörter mit [m], [n], [f], [s] oder [ʃ] statt Wörter mit [b], [p], [d], [t], [k]?',
        trapHint: 'Achte auf die Artikulationsart: Was passiert beim Mitsprechen?',
        idealAnswer:
          'Nasale ([m, n]) und Reibelaute ([f, s, ʃ]) sind Dauerkonsonanten: Sie können beim Schreiben beliebig lange ausgehalten und mitgesprochen werden. Stopplaute ([b, p, d, t, k]) existieren nur im Moment der Verschlusslösung und sind nicht dehnbar.',
        difficulty: 'tricky',
      },
      {
        id: 'cb-02-2',
        topicId: 'ling-02',
        question:
          'Warum bevorzugt Prof. Vorwerg im Schweizer Kontext das Begriffspaar „Fortis vs. Lenis“ statt „stimmlos vs. stimmhaft“?',
        trapHint: 'Wie spricht man [b, d, g] vs. [p, t, k] in vielen Deutschschweizer Mundarten?',
        idealAnswer:
          'In vielen süddeutschen und Schweizer Mundarten sind auch die Lenes [b, d, g] stimmlos und unbehaucht. Das eigentliche Unterscheidungsmerkmal ist daher die Artikulationsstärke (schwacher vs. starker Luftstrom: Lenis vs. Fortis), nicht die Stimmhaftigkeit.',
        difficulty: 'fies',
      },
      {
        id: 'cb-02-3',
        topicId: 'ling-02',
        question:
          'Ein Kind in deiner 1. Klasse kann super Reime finden und Silben klatschen, scheitert aber beim Heraushören des ersten Lauts von „Maus“. Welcher Teilbereich der phonologischen Bewusstheit fehlt?',
        trapHint: 'Unterscheide „im weiteren Sinne“ und „im engeren Sinne“.',
        idealAnswer:
          'Reimen und Silbengliedern gehören zur phonologischen Bewusstheit im weiteren Sinne. Anlaute erkennen/vergleichen und Phoneme isolieren gehört zur phonologischen Bewusstheit im engeren Sinne – und genau diese ist entscheidend für den alphabetischen Schrifterwerb.',
        difficulty: 'tricky',
      },
    ],
    bossQuestions: [
      {
        id: 'bq-02-1',
        topicId: 'ling-02',
        prompt: 'Wodurch unterscheiden sich [g] in «Gasse» und [k] in «Kasse» artikulatorisch?',
        options: [
          'Nur durch die Artikulationsstelle (alveolar vs. velar)',
          'Durch die Artikulationsart (Nasal vs. Reibelaut)',
          'Beide sind velare Stopplaute und unterscheiden sich in der Artikulationsstärke (Lenis vs. Fortis)',
          'Durch die Lippenrundung',
        ],
        correctIndex: 2,
        explanation:
          'Lösung Übungsaufgaben Phonologie: Beide sind velare Stopplaute (weicher Gaumen), [g] ist Lenis (schwächerer Luftstrom), [k] ist Fortis (stärkerer Luftstrom).',
      },
      {
        id: 'bq-02-2',
        topicId: 'ling-02',
        prompt: 'Woran erkennt man im IPA, dass es sich um eine phonologische Analyse (Abstraktion) statt um eine konkrete phonetische Realisierung handelt?',
        options: ['Eckige Klammern [ ... ]', 'Spitze Klammern < ... >', 'Schrägstriche / ... /', 'Geschweifte Klammern { ... }'],
        correctIndex: 2,
        explanation: 'Phone = [ ], Phoneme = / /, Grapheme = < >, Morpheme = { }.',
      },
      {
        id: 'bq-02-3',
        topicId: 'ling-02',
        prompt: 'Welches Phänomen beschreibt die Paare <Schal>/<Schall> und <Miete>/<Mitte>?',
        options: [
          'Allophone desselben Vokalphonems',
          'Minimalpaare zur Unterscheidung langer und kurzer Vokalphoneme',
          'Silbentrennendes <h>',
          'Flexionsallomorphe',
        ],
        correctIndex: 1,
        explanation: 'Sie unterscheiden sich nur in der Vokalquantität/-qualität und bewirken einen Bedeutungsunterschied.',
      },
    ],
    teddyPrompts: [
      {
        id: 'tp-02-1',
        title: 'Warum „schreiben wie man spricht“ nicht reicht',
        scenario:
          'Teddy fragt: „Wenn wir doch Buchstaben für Laute haben – warum ist Phonetik und Phonologie dann überhaupt ein eigenes Thema, und was hat das mit [ks] in Hexe und Kekse zu tun?“',
        keyConcepts: ['Phon vs. Phonem vs. Graphem', 'Minimalpaar', 'Dauerkonsonanten vs. Stopplaute', 'GPK ohne 1:1-Zuordnung'],
      },
    ],
    primitives: [
      { id: 'pr-02-1', term: 'Phon [ ] vs. Phonem / /', definition: 'Konkret gesprochener Sprachlaut vs. kleinste bedeutungsunterscheidende Einheit.', example: '[ç]/[x] sind Allophone von /x/.' },
      { id: 'pr-02-2', term: 'Minimalpaar', definition: 'Zwei Wörter mit verschiedener Bedeutung, die sich nur in einem Phonem unterscheiden.', example: 'Gasse – Kasse; Beet – Bett.' },
      { id: 'pr-02-3', term: 'Graphem < >', definition: 'Kleinste bedeutungsunterscheidende Einheit der Schrift (Einzelbuchstabe, Di- oder Trigraph).', example: '<a>, <ch>, <sch>.' },
    ],
  },

  {
    id: 'ling-03',
    subjectId: 'ph-nms',
    number: 3,
    title: 'Silbenstrukturen',
    subtitle: 'Schriftspracherwerb & Silbisches Prinzip',
    regionName: 'Gipfel des Trochäus',
    coords: { x: 585, y: 120 },
    connections: ['ling-02', 'ling-04', 'ling-08'],
    bigPicture:
      'Warum schreibt man „Mitte“ mit <tt>, „gehen“ mit <h> und „Kamm“ mit <mm>, obwohl man kein doppeltes [t] oder [h] hört? Das silbische Prinzip liefert den Bauplan: Deutsche Wörter folgen rhythmisch meist dem Trochäus (Hauptsilbe + Nebensilbe), und unsere Schrift markiert Silbengrenzen und offene vs. geschlossene Hauptsilben sichtbar.',
    whyItMatters:
      'In „Sprachwelt“ arbeiten Primarschüler mit den 4 trochäischen Baumustern (Hauptsilbe offen vs. geschlossen, Silbengelenk). Und in der Schweiz lauern fiese Fallen: „Wasser“ oder „heiss“ folgen anderen Konsonantenlängen als im Standarddeutschen!',
    sourceFiles: [
      '03a EINLEITUNG_Schriftspracherwerb_Vl.Linguistik_FOLIEN.pdf',
      '03b Silbenstrukturen_Vl.Linguistik_FOLIEN.pdf',
      'zum silbischen Prinzip.pdf',
      'Übungsaufgaben silbisches Prinzip.docx',
      'LÖSUNG_Übungsaufgaben silbisches Prinzip.pdf',
    ],
    boneStructure: [
      {
        id: 'ling-03-b1',
        title: '1. Graphematik, Orthographie & Tiefe des Schriftsystems',
        summary:
          'Deutsch liegt in der orthographischen Tiefe zwischen sehr flachen Systemen (Spanisch/Finnisch) und tiefen Systemen (Englisch/Französisch).',
        curiosityHook:
          'Warum lernen Kinder in Finnland viel schneller lesen als in England – und wo steht die Schweiz?',
        children: [
          {
            id: 'ling-03-b1-l1',
            title: 'Graphematik vs. Orthographie',
            detail:
              'Graphematik beschreibt die Systematik und Prinzipien von Schriftsystemen. Orthographie ist deren staatlich/gesellschaftlich verbindliche Normierung.',
          },
          {
            id: 'ling-03-b1-l2',
            title: 'Orthographische Tiefe (2 Aspekte)',
            detail:
              'Vorhersagbarkeit beim Lesen (Graphem→Phonem) ist im Deutschen relativ hoch; die Komplexität beim Schreiben (Phonem→Graphem) ist jedoch hoch, weil weitere Prinzipien neben dem Lautprinzip wirken.',
            example: 'Basisschrift in BE: erst Einzelbuchstaben, dann mit Schwung (teil-)verbunden.',
          },
        ],
      },
      {
        id: 'ling-03-b2',
        title: '2. Aufbau der Silbe & Trochäus-Baumuster',
        summary:
          'Silbe = Anfangsrand (Onset) + Kern (Nukleus: immer Vokalbuchstabe!) + Endrand (Koda). Der Trochäus (betont–unbetont) dominiert.',
        curiosityHook:
          'Warum hört sich „Im Sturm isch jeder Hafe guet“ von Patent Ochsner für Deutsche manchmal an wie „jeder Affe“?',
        children: [
          {
            id: 'ling-03-b2-l1',
            title: 'Offene vs. geschlossene Silben',
            detail:
              'Offene Silbe endet auf Vokal (Ro-se, So-fa) → im Standarddeutschen in betonter Silbe IMMER langer Vokal. Geschlossene Silbe endet auf Konsonant (Wol-ke, Gast). Im Berndeutschen gilt diese Kopplung oft NICHT (suure vs. sure)!',
          },
          {
            id: 'ling-03-b2-l2',
            title: 'Konsonantenverdopplung: 2 Erklärungsansätze',
            detail:
              'Ansatz A (Silbengelenk / Sprachwelt): Ein ambisilbischer Konsonant verbindet Haupt- und Nebensilbe (Hal-le, Wet-ter). Ansatz B (Vokalkürze): Schreibgeminaten markieren kurzen betonten Vokal vor nur einem folgenden Konsonanten (kam vs. Kamm vs. Kampf).',
            example: 'Sonderformen: /k/ → <ck> (Zucker), /ts/ → <tz> (Schatz). Komplexe Grapheme <ch, sch, ng> werden NIE verdoppelt!',
          },
        ],
      },
      {
        id: 'ling-03-b3',
        title: '3. Trennungs-h, Dehnungs-h & Schweizer Besonderheit',
        summary:
          'Stumme <h>-Markierungen zeigen Silbengrenzen (Pflicht) oder Vokallänge (Lernwörter).',
        curiosityHook:
          'Warum ist „Wasser“ in der Schweiz ein schlechtes Einstiegsbeispiel für das Silbengelenk?',
        children: [
          {
            id: 'ling-03-b3-l1',
            title: 'Silbentrennendes <h> (Trennungs-h)',
            detail:
              'Steht zwischen langem Vokal der Hauptsilbe und dem Vokal der Nebensilbe (ge-hen, zie-hen, Kü-he), um *geen zu verhindern. Achtung: Im Schweizer Hochdeutsch oft fälschlich als „Leseaussprache“ mitgesprochen!',
          },
          {
            id: 'ling-03-b3-l2',
            title: 'Dehnungs-h & Vokalverdopplung (KANN-Regel)',
            detail:
              'Dehnungs-h steht nur vor <l, m, n, r> (Wahl, lahm, Sohn, Ohr), aber nicht in der Mehrzahl möglicher Wörter → Lernwörter (wie Aal, Boot, Schnee).',
          },
          {
            id: 'ling-03-b3-l3',
            title: 'CH-Falle: <ss> vs. <ß> & Trennregeln',
            detail:
              'In D/A steht nach langem Vokal/Diphthong <ß> (Buße, Straße), in der Schweiz immer <ss> (Busse = Strafe UND Transportmittel!). Bei «Wasser» denken CH-Kinder an das scharfe Fortis-[s] auch nach langem Vokal («heisser Sommer»).',
          },
        ],
      },
    ],
    lernziele: [
      'Unterschied zwischen Graphematik und Orthographie sowie orthographische Tiefe erklären',
      'Silbenstruktur (Anfangsrand, Kern, Endrand) und offene vs. geschlossene Silben bestimmen',
      'Konsonantenverdopplung mit beiden Erklärungsansätzen (Silbengelenk vs. Vokalkürze) erläutern',
      'Trennungs-h und Dehnungs-h sicher unterscheiden und vor welchen Buchstaben Dehnungs-h vorkommt',
      'Sonderfälle (<ck>, <tz>, keine Verdopplung bei <ch, sch, ng>, CH-<ss> vs. <ß>) anwenden',
    ],
    curveballs: [
      {
        id: 'cb-03-1',
        topicId: 'ling-03',
        question:
          'Warum ist das Wort „Wasser“ in der Schweiz ein schlechtes didaktisches Beispiel zur Einführung von Baumuster 3 (Doppelkonsonant / Silbengelenk)?',
        trapHint: 'Vergleiche mit „heisser Sommer“ und der Schweizer Abschaffung des <ß>.',
        idealAnswer:
          'Weil wir in der Schweiz auch nach langem Vokal oder Diphthong ein Doppel-s schreiben, sobald ein stimmloses Fortis-[s] folgt (z.B. heisser Sommer, Strasse). SuS können aus <ss> daher in der Schweiz nicht eindeutig auf ein Silbengelenk nach kurzem Vokal schliessen.',
        difficulty: 'fies',
      },
      {
        id: 'cb-03-2',
        topicId: 'ling-03',
        question:
          'Unterscheide „gehen“ vs. „Sohn“ vs. „Floh“: Wo liegt ein silbentrennendes <h> vor, wo ein Dehnungs-h?',
        trapHint: 'Prüfe die zweisilbige Form (Flöhe!) und was nach dem <h> kommt (<l, m, n, r> vs. Vokal).',
        idealAnswer:
          '«gehen» hat ein silbentrennendes <h> (zwischen zwei Vokalen: ge-hen). «Sohn» hat ein Dehnungs-h vor <n> (kein Vokal im Plural Söhne!). «Floh» hat wegen «Flö-he» ein vererbtes silbentrennendes <h> (Verbindung zum morphologischen Prinzip!).',
        difficulty: 'boss',
      },
      {
        id: 'cb-03-3',
        topicId: 'ling-03',
        question:
          'Folgt die schriftliche Silbentrennung am Zeilenende (z.B. „He-xe“, „imp-fen“) immer den gesprochenen Sprechsilben?',
        trapHint: 'Sprich „impfen“ und „Hexe“ langsam und höre auf die echte Silbengrenze!',
        idealAnswer:
          'Nein! Bei «Hexe» [hɛk.sə] liegt die Sprechsilbengrenze mitten im <x> ([k|s]), getrennt wird aber «He-xe». Bei «impfen» oder «beissen» weicht die orthographische Trennung ebenfalls von der Sprechsilbe ab.',
        difficulty: 'tricky',
      },
    ],
    bossQuestions: [
      {
        id: 'bq-03-1',
        topicId: 'ling-03',
        prompt: 'Vor welchen vier Konsonantenbuchstaben kann im Deutschen ein Dehnungs-h auftreten?',
        options: ['<b, d, g, p>', '<l, m, n, r>', '<f, s, t, z>', '<k, m, p, t>'],
        correctIndex: 1,
        explanation: 'Lösung Silbisches Prinzip Aufg. 8: Nur vor den Sonoranten <l, m, n, r> (Wahl, lahm, Sohn, Ohr).',
      },
      {
        id: 'bq-03-2',
        topicId: 'ling-03',
        prompt: 'Warum wird bei «Büsche» oder «wachen» der Konsonant nach kurzem betontem Vokal NICHT verdoppelt?',
        options: [
          'Weil der Vokal lang ist.',
          'Weil komplexe Grapheme (<sch>, <ch>, <ng>) nie verdoppelt werden.',
          'Weil es sich um ein Fremdwort handelt.',
          'Weil die zweite Silbe betont ist (Iambus).',
        ],
        correctIndex: 1,
        explanation: 'Komplexe Mehrgraphen (<sch>, <ch>, <ng>) werden im Deutschen nicht verdoppelt.',
      },
      {
        id: 'bq-03-3',
        topicId: 'ling-03',
        prompt: 'Welche Aussage zum Wort «Rum» im Vergleich zu «Ruhm» trifft im Standarddeutschen zu?',
        options: [
          'Beide haben einen langen Vokal, nur mit/ohne Dehnungs-h.',
          '«Rum» wird standarddeutsch mit kurzem, ungedehntem [ʊ] gesprochen, «Ruhm» mit langem [u:].',
          '«Ruhm» besitzt ein silbentrennendes <h>.',
          'Im Berndeutschen gibt es gar keine Langkonsonanten.',
        ],
        correctIndex: 1,
        explanation: 'Aus LÖSUNG Silbisches Prinzip: Standarddeutsch hat «Rum» kurzes [ʊ] [ʁʊm] (anders als oft im süddt./CH-Raum).',
      },
    ],
    teddyPrompts: [
      {
        id: 'tp-03-1',
        title: 'Wie das Silben-Baumuster Rechtschreibung logisch macht',
        scenario:
          'Teddy wundert sich, warum „kam“ ein m hat, „Kamm“ zwei m, aber „Kampf“ wieder nur eins – und was ein Trochäus damit zu tun hat.',
        keyConcepts: ['Trochäus (Haupt- & Nebensilbe)', 'offene vs. geschlossene Silbe', 'Silbengelenk vs. Vokalkürze', 'Trennungs-h vs. Dehnungs-h'],
      },
    ],
    primitives: [
      { id: 'pr-03-1', term: 'Trochäus', definition: 'Rhythmische Worteinheit aus betonter Hauptsilbe + unbetonter Nebensilbe.', example: 'Ro-se, Wol-ke, Was-ser.' },
      { id: 'pr-03-2', term: 'Dehnungs-h Regel', definition: 'Kann nur vor <l, m, n, r> stehen; immer Lernwort.', example: 'Wahl, Rahmen, Sohn, Ohr.' },
      { id: 'pr-03-3', term: 'Verdopplungs-Sonderformen', definition: '/k/ → <ck>, /ts/ → <tz>; keine Verdopplung bei <ch, sch, ng>.', example: 'Zucker, Katze; aber: Dach, Busch, jung.' },
    ],
  },

  {
    id: 'ling-04',
    subjectId: 'ph-nms',
    number: 4,
    title: 'Wortbildung & Morphologie',
    subtitle: 'Morpheme, Verfahren & Stammkonstanz',
    regionName: 'Schmiede der Morpheme',
    coords: { x: 825, y: 175 },
    connections: ['ling-03', 'ling-05', 'ling-06', 'ling-08'],
    bigPicture:
      'Wörter bestehen nicht nur aus Silben, sondern aus Sinn-Bausteinen: Morphemen. Die Morphologie teilt sich in Flexion (Formen desselben Lexems bilden) und Wortbildung (neue Lexeme erschaffen via Komposition, Derivation, Konversion, Kurzwort & Partikelverb). Dadurch bleibt die Schreibung über ganze Wortfamilien stabil.',
    whyItMatters:
      'Warum schreiben wir „Standard“ mit <d> und „Bäume“ mit <äu>? Nicht wegen dem Ohr, sondern wegen dem Stammprinzip (morphologische Bewusstheit: standardisieren, Baum). Ausserdem hilft Suffix-Wissen Kindern direkt bei der Gross- und Kleinschreibung (-heit, -ung, -keit → Nomen!).',
    sourceFiles: [
      '04a Wortbildung.als.Teil.der.Morphologie_Vl.Linguistik_FOLIEN.pdf',
      '04b Wortbildungstypen_Vl.Linguistik_FOLIEN.pdf',
      '04c Das.morphologische.Prinzip.der.Rechtschreibung_Vl.Linguistik_FOLIEN.pdf',
      'Arbeitsblatt_Morphologie.1_LÖSUNG.pdf',
    ],
    boneStructure: [
      {
        id: 'ling-04-b1',
        title: '1. Wort, Lexem, Morphem & Allomorph',
        summary:
          'Silbische und morphologische Segmentierung stimmen oft NICHT überein (win-dig vs. wind-ig).',
        curiosityHook:
          'Warum zählt „(des) Buchs / (des) Buches“ als ein einziges Lexem – und was sind darin die Allomorphe?',
        children: [
          {
            id: 'ling-04-b1-l1',
            title: 'Lexem vs. Wortform',
            detail:
              'Lexem = abstrakte Wortschatzeinheit (Wörterbuch-Stichwort/Nennform). Wortform = konkrete gebeugte Ausprägung im Satz (Turm, Türme, Türmen).',
          },
          {
            id: 'ling-04-b1-l2',
            title: 'Morphem-Typen & Allomorphe',
            detail:
              'Morphem = kleinste bedeutungstragende/funktionale Einheit. Typen: Stamm-Morphem (SM), Präfix (WP/FP), Suffix (WS/FS), plus bedeutungsleere Fugenelemente (KEIN Morphem!). Allomorphe sind Varianten desselben Morphems ({rot/röt}, {sammel/samml}, {-es/-s}).',
            example: 'Schön(SM)-heit(WS)-s(Fugenelement)-wahn(SM); ge(FP)-dach(SM)-t(FS).',
          },
        ],
      },
      {
        id: 'ling-04-b2',
        title: '2. Die 5 Wortbildungsverfahren',
        summary:
          'Der produktivste Motor für neue Wörter im Deutschen (ca. 30 % in Zeitungstexten sind Wortbildungen).',
        curiosityHook:
          'Warum ist „(das) Essen“ eine syntaktische Konversion, „(der) Blick“ eine lexikalische – und „Spitze“ gar keine Konversion?',
        children: [
          {
            id: 'ling-04-b2-l1',
            title: 'Komposition (Zusammensetzung)',
            detail:
              'Bestimmungswort (links) + Grundwort (rechts, bestimmt Wortart & Genus!). Manchmal mit Fugenelement (-s-, -n-, -er-).',
            example: 'Autobahntankstelle; Verkauf-s-schlager; CH Zugsmitte vs. D Zugmitte.',
          },
          {
            id: 'ling-04-b2-l2',
            title: 'Derivation (Ableitung)',
            detail:
              'Basis + Wortbildungsaffix (Präfigierung oder Suffigierung). Signal-Suffixe helfen bei Wortartbestimmung (-ung, -heit, -keit, -schaft, -nis → Nomen; -bar, -lich, -haft, -los → Adjektiv).',
            example: 'Warum fehlt -er bei den Nomen-Signalen? Weil -er auch Komparativ/Flexion ist (roter Ball, schneller)!',
          },
          {
            id: 'ling-04-b2-l3',
            title: 'Konversion, Kurzwort & Partikelverb',
            detail:
              'Konversion = reiner Wortartwechsel ohne neues Affix (lexikalisch: Blick, gärtnern; syntaktisch: das Essen, alles Gute). Kurzwort: Velo < Veloziped, Uni. Partikelverb: trennbar & Anfangsbetonung (ANfangen, an-zu-fangen) vs. untrennbares Präfixverb (beGINNen).',
          },
        ],
      },
      {
        id: 'ling-04-b3',
        title: '3. Morphologisches Prinzip (Stammkonstanz)',
        summary:
          'Morpheme werden möglichst immer gleich geschrieben, auch wenn die Aussprache variiert.',
        curiosityHook:
          'Warum klingen „(der) Schaft“ und „(sie) schafft“ komplett identisch, werden aber verschieden geschrieben?',
        children: [
          {
            id: 'ling-04-b3-l1',
            title: 'Vier Anwendungen der Schemakonstanz',
            detail:
              '1. Umlaut-Schreibung <ä>/<äu> (Bälle ← Ball, hässlich ← Hass). 2. Auslautverhärtung (Rad ← Rades, Standard ← standardisieren). 3. Doppelkonsonanten auch einsilbig/vor Konsonant (schafft ← schaffen vs. Schaft). 4. Zusammentreffen gleicher Konsonanten (Festtag, zerreissen, Stamm-morphem).',
          },
        ],
      },
    ],
    lernziele: [
      'Lexem, Wortform, Morphem und Allomorph definieren und abgrenzen',
      'Wortformen in Morpheme segmentieren und nach Typ + Funktion (Wortbildung vs. Flexion) klassifizieren',
      'Alle 5 Wortbildungsverfahren an schwierigen Beispielen analysieren',
      'Partikelverben und Präfixverben morphologisch, syntaktisch und prosodisch unterscheiden',
      'Bedeutsamkeit von Stammkonstanz und Signalmorphemen für die Rechtschreibung erläutern',
    ],
    curveballs: [
      {
        id: 'cb-04-1',
        topicId: 'ling-04',
        question:
          'Auf Arbeitsblatt Morphologie 1 stehen nebeneinander: „(der) Blick“, „(das) Essen“, „(die) Spitze“ (von spitz) und „spitzen“. Welches davon ist KEINE Konversion – und warum?',
        trapHint: 'Zähle die Morpheme! Hat sich am Stamm etwas angefügt?',
        idealAnswer:
          '«(die) Spitze» ist KEINE Konversion, sondern eine Derivation (Suffigierung) aus dem Stamm {spitz} + Wortbildungssuffix {-e}. Bei «spitzen» hingegen ist das {-en} nur die Infinitiv-Flexionsendung (Stammkonversion von spitz → spitz-). «Blick» ist lexikalische, «das Essen» syntaktische Konversion.',
        difficulty: 'boss',
      },
      {
        id: 'cb-04-2',
        topicId: 'ling-04',
        question:
          'Warum ist das Nomen-Suffix „-er“ in der Liste der typischen Wortart-Signalsuffixe zur Gross-/Kleinschreibung ungeeignet?',
        trapHint: 'Denke an «ein roter Ball», «schneller laufen» und Pluralformen.',
        idealAnswer:
          'Weil <-er> hochgradig mehrdeutig ist: Es tritt häufig als Flexionssuffix bei Adjektiven (ein rot-er Ball, schnell-er), bei Substantiven im Plural (die Rinder) und bei Ableitungen wie «zwanziger» auf – es signalisiert also nicht eindeutig ein Nomen.',
        difficulty: 'fies',
      },
      {
        id: 'cb-04-3',
        topicId: 'ling-04',
        question:
          'Vergleiche „(er) umfährt das Schild“ und „(er) fährt das Schild um“. Wie hängen Wortakzent und Morphologie/Syntax hier zusammen?',
        trapHint: 'Prüfe Präfixverb vs. Partikelverb im Partizip II und mit «zu».',
        idealAnswer:
          '«umFÄHRT» (Betonung auf Stamm, untrennbar, Partizip II: umfahren) ist ein Präfixverb (= fährt drum herum). «UMfährt» (Betonung auf Partikel, trennbar: umzufahren, umgefahren) ist ein Partikelverb (= fährt es platt)!',
        difficulty: 'tricky',
      },
    ],
    bossQuestions: [
      {
        id: 'bq-04-1',
        topicId: 'ling-04',
        prompt: 'Wie wird das Wort «Versammlungsräume» korrekt morphologisch segmentiert und klassifiziert?',
        options: [
          'Ver(WP) - samml(SM) - ung(WS) - s(WS) - räum(SM) - e(FS)',
          'Ver(WP) - samml(SM) - ung(WS) - s(Fugenelement) - räum(SM) - e(FS)',
          'Versamml(SM) - ungs(WS) - räum(SM) - e(WS)',
          'Ver(FP) - samml(SM) - ung(WS) - s(Fugenelement) - räum(SM) - e(FS)',
        ],
        correctIndex: 1,
        explanation:
          'Lösung Morphologie 2: Ver (Wortbildungspräfix), samml (SM), ung (Wortbildungssuffix), s (bedeutungsleeres Fugenelement, kein Morphem!), räum (SM, Allomorph zu raum), e (Flexionssuffix Plural).',
      },
      {
        id: 'bq-04-2',
        topicId: 'ling-04',
        prompt: 'Welches Wort ist durch Kurzwortbildung entstanden?',
        options: ['Velo', 'Versuch', 'gärtnern', 'Autobahntankstelle'],
        correctIndex: 0,
        explanation: '«Velo» entstand durch Verkürzung von «Veloziped». «Versuch» und «gärtnern» sind Konversionen.',
      },
      {
        id: 'bq-04-3',
        topicId: 'ling-04',
        prompt: 'Welche Wortform aus «Aufgabe: Wortfamilien» gehört NICHT zum Stammmorphem {fahr}?',
        options: ['Fährte', 'abfahren', 'Pfarrer', 'befahren'],
        correctIndex: 2,
        explanation: '«Pfarrer» (von Pfarre/lat. parochia) und «fahl» gehören nicht zur Wortfamilie {fahr}. «Fährte» schon ({fahr/fähr}).',
      },
    ],
    teddyPrompts: [
      {
        id: 'tp-04-1',
        title: 'Morpheme vs. Silben & die 5 Wortbildungsarten',
        scenario:
          'Teddy denkt, „wind-ig“ und „win-dig“ seien dasselbe, und fragt sich, wie aus alten Wörtern im Deutschen immer wieder neue Wörter gebaut werden.',
        keyConcepts: ['Lexem vs. Wortform', 'Morphem & Fugenelement (kein Morphem!)', 'Komposition, Derivation, Konversion, Partikelverb, Kurzwort', 'Stammkonstanz'],
      },
    ],
    primitives: [
      { id: 'pr-04-1', term: 'Morphem', definition: 'Kleinste bedeutungstragende oder funktionale Einheit der Sprache.', example: 'un-be-kehr-bar-keit' },
      { id: 'pr-04-2', term: 'Fugenelement', definition: 'Bedeutungsleeres Bindeglied in Komposita; zählt daher NICHT als Morphem.', example: 'Schönheit-s-wahn, Kind-er-wagen' },
      { id: 'pr-04-3', term: 'Allomorph', definition: 'Unterschiedliche lautliche/schriftliche Realisierung desselben Morphems.', example: '{sammel/samml}, {bart/bärt}, {-s/-es}' },
    ],
  },

  {
    id: 'ling-05',
    subjectId: 'ph-nms',
    number: 5,
    title: 'Wortschatz & Semantik',
    subtitle: 'Mentales Lexikon, Bedeutung & Relationen',
    regionName: 'Netz der Bedeutungen',
    coords: { x: 960, y: 340 },
    connections: ['ling-01', 'ling-04', 'ling-06', 'ling-11'],
    bigPicture:
      'Unser Wortschatz (mentales Lexikon) ist keine alphabetische Liste, sondern ein hochorganisiertes semantisches Netz. Hier unterscheiden wir Umfang (rezeptiv vs. produktiv) von Tiefe (Polysemie vs. Homonymie, Konkreta vs. Abstrakta) und ordnen Bedeutungsbeziehungen wie Synonymie, Hyponymie und Antonymie.',
    whyItMatters:
      'Wortschatz ist laut Feilke und LP21 der stärkste Motor für Leseverständnis und Schulerfolg. Gleichzeitig erklärt der Unterschied zwischen Konkreta und Abstrakta, warum Kinder im 1. Zyklus konkrete Nomen grossschreiben lernen (LP21 D.4.F.1.a), während abstrakte Nomen wie „Liebe“, „Wut“ oder „Länge“ erst später sicher beherrscht werden.',
    sourceFiles: ['07 Linguistik_Wortschatz.Semantik_FOLIEN.pdf'],
    boneStructure: [
      {
        id: 'ling-05-b1',
        title: '1. Lexik, Mentales Lexikon & Wortschatzdidaktik',
        summary:
          'Wortschatz lebt rezeptiv (verstehen) und produktiv (gebrauchen) – im Kopf verknüpft nach Klang, Grammatik und Bedeutung.',
        curiosityHook:
          'Warum sollte man im Unterricht nicht mehr von „passivem vs. aktivem“ Wortschatz sprechen?',
        children: [
          {
            id: 'ling-05-b1-l1',
            title: '3 Arten von Lexemen & Herkunft',
            detail:
              '1. Einfache Lexeme (Haus). 2. Komplexe Lexeme (Hochhaus, Behausung). 3. Wortgruppenlexeme / Idiome (ins Gras beissen). Quellen: Wortbildung (Hauptquelle!), Entlehnung (Smartphone), Bedeutungserweiterung (herunterladen), Urschöpfung (selten: Kuckuck).',
          },
          {
            id: 'ling-05-b1-l2',
            title: 'Rezeptiv vs. Produktiv & 3 Speicherinfos',
            detail:
              'Statt „passiv“ sagt man „rezeptiv“ (Verstehen ist ein aktiver Prozess!). Zu jedem Lexem speichern wir: (1) phonologisches Wissen, (2) grammatisches Wissen, (3) semantisches Wissen.',
          },
        ],
      },
      {
        id: 'ling-05-b2',
        title: '2. Semiotisches Dreieck, Konkreta & Abstrakta',
        summary:
          'Wörter beziehen sich auf die Welt (Referenz) nicht direkt, sondern über das geistige Konzept im Kopf.',
        curiosityHook:
          'Warum ist „Stunde“ oder „Schlag“ eigentlich ein Abstraktum – und warum interessiert das den Lehrplan 21?',
        children: [
          {
            id: 'ling-05-b2-l1',
            title: 'Konzept & Referenz',
            detail:
              'Ausdruck verweist auf Konzept (Vorstellung/Bedeutung); über das Konzept referieren wir auf konkrete Dinge oder Sachverhalte.',
          },
          {
            id: 'ling-05-b2-l2',
            title: 'Konkreta vs. Abstrakta (LP21-Stufung)',
            detail:
              'Konkreta = Gegenständliches (Mensch, Tasse, Basel, Milch). Abstrakta = Nichtgegenständliches: Gefühle/Zustände (Liebe, Angst), Handlungen (Schlag, Wurf), Vorgänge (Schlaf, Reise), Eigenschaften (Würde, Länge), Wissenschaften (Linguistik), Mass-/Zeitangaben (Meter, Jahr).',
          },
        ],
      },
      {
        id: 'ling-05-b3',
        title: '3. Wortschatztiefe: Polysemie, Homonymie & Relationen',
        summary:
          'Wörter definiert man über Oberbegriff + Unterscheidungsmerkmale und verknüpft sie im semantischen Netz.',
        curiosityHook:
          'Was unterscheidet die zwei Bedeutungen von „Wurzel“ (Zahn vs. Mathematik) von den zwei Bedeutungen von „Kiefer“ (Baum vs. Knochen)?',
        children: [
          {
            id: 'ling-05-b3-l1',
            title: 'Polysemie vs. Homonymie',
            detail:
              'Polysemie (Vieldeutigkeit): EIN Lexem mit mehreren zusammenhängenden Lesarten (Wurzel: Pflanze/Zahn/Zahl/Wort; Pferd: Tier/Turngerät/Schach). Homonymie (Gleichnamigkeit): MEHRERE verschiedene Lexeme mit zufällig gleicher Form (der/die Kiefer; Reif = Tau vs. Schmuck; weiss).',
          },
          {
            id: 'ling-05-b3-l2',
            title: 'Semantische Relationen',
            detail:
              'Synonymie (total vs. partiell mit verschiedener Konnotation: Gesicht/Antlitz/Visage). Hyponymie (Hyperonym Blume → Hyponym Tulpe ↔ Kohyponym Nelke). Antonymie (Gegensatzrelation).',
          },
        ],
      },
    ],
    lernziele: [
      'Rezeptiven und produktiven Wortschatz sowie Umfang vs. Tiefe unterscheiden',
      'Die drei Arten von Lexemen (einfach, komplex, Wendung) und Wege der Wortschatzerweiterung nennen',
      'Konkreta und Abstrakta sicher unterscheiden und den Bezug zur Grossschreibung im LP21 erklären',
      'Polysemie und Homonymie sauber abgrenzen und an Wörterbucheinträgen erklären',
      'Semantische Relationen (Synonymie inkl. Konnotation, Hyponymie/Hyperonym/Kohyponym, Antonymie) anwenden',
    ],
    curveballs: [
      {
        id: 'cb-05-1',
        topicId: 'ling-05',
        question:
          'Ein Schüler schreibt im Aufsatz „Das hat genau einen meter gedauert“ (kleines m bei Meter). Warum passiert dieser Fehler häufig bei Nomen wie Meter, Stunde, Schlag oder Angst?',
        trapHint: 'Prüfe die Unterscheidung Konkreta vs. Abstrakta im Lehrplan 21.',
        idealAnswer:
          'Mass- und Zeitangaben (Meter, Stunde), Handlungen (Schlag) und Zustände (Angst) sind Abstrakta, keine greifbaren Gegenstände. Im Lehrplan 21 lernen Kinder zuerst die Grossschreibung konkreter Nomen (D.4.F.1.a) und erst später gebräuchlicher abstrakter Nomen (D.4.F.1.b / D.5.E.2.d).',
        difficulty: 'tricky',
      },
      {
        id: 'cb-05-2',
        topicId: 'ling-05',
        question:
          'Im Wörterbuch steht „grün“ in EINEM Eintrag mit 6 Lesarten (Farbe, frisch, unreif, politisch…), „Kiefer“ hingegen in ZWEI separaten Einträgen (1. Baum, 2. Anatomie). Welches linguistische Prinzip steckt dahinter?',
        trapHint: 'Gibt es eine gemeinsame semantische Brücke oder ist die Gleichheit zufällig?',
        idealAnswer:
          'Bei «grün» liegt Polysemie vor: ein einziges Lexem, dessen Bedeutungsvarianten erkennbar miteinander verknüpft sind (1 Eintrag). Bei «Kiefer» liegt Homonymie vor: zwei historisch/semantisch unabhängige Lexeme mit zufällig gleicher Ausdrucksseite (2 separate Einträge).',
        difficulty: 'fies',
      },
      {
        id: 'cb-05-3',
        topicId: 'ling-05',
        question:
          '„Gesicht“, „Antlitz“ und „Visage“ referieren auf denselben Körperteil. Warum sind sie dennoch keine totalen Synonyme?',
        trapHint: 'Was schwingt neben der sachlichen Bedeutung (Denotation) mit?',
        idealAnswer:
          'Sie sind nur partielle Synonyme, weil sie unterschiedliche Konnotationen (Wertungen, Stilebenen: neutral vs. gehoben vs. abwertend) mitführen und daher nicht in jedem Kontext austauschbar sind.',
        difficulty: 'tricky',
      },
    ],
    bossQuestions: [
      {
        id: 'bq-05-1',
        topicId: 'ling-05',
        prompt: 'In welchem Verhältnis stehen «Rose» und «Nelke» zueinander, wenn «Blume» ihr gemeinsamer Oberbegriff ist?',
        options: [
          'Rose ist das Hyperonym zu Nelke.',
          'Sie sind Kohyponyme unter dem Hyperonym «Blume».',
          'Sie bilden ein Homonym-Paar.',
          'Sie sind totale Synonyme.',
        ],
        correctIndex: 1,
        explanation: 'Beide sind Unterbegriffe (Hyponyme) desselben Oberbegriffs (Hyperonym Blume) → Kohyponyme.',
      },
      {
        id: 'bq-05-2',
        topicId: 'ling-05',
        prompt: 'Welches Wortpaar illustriert eine Homonymie (keine Polysemie)?',
        options: [
          'Wurzel (Pflanze) – Wurzel (Zahl)',
          'Pferd (Tier) – Pferd (Turngerät)',
          '(ich) weiss – weiss (Farbe)',
          'grün (Farbe) – grün (unreif)',
        ],
        correctIndex: 2,
        explanation: '«weiss» (Verb wissen) und «weiss» (Farbadjektiv) haben keine semantische Gemeinsamkeit → verschiedene Lexeme (Homonymie).',
      },
      {
        id: 'bq-05-3',
        topicId: 'ling-05',
        prompt: 'Durch welches Verfahren entstehen im Deutschen die meisten neuen Lexeme?',
        options: ['Urschöpfung / Lautmalerei', 'Wortbildung', 'Entlehnung aus dem Englischen', 'Bedeutungsverengung'],
        correctIndex: 1,
        explanation: 'Folie 11: Die meisten neuen Lexeme entstehen durch Wortbildung.',
      },
    ],
    teddyPrompts: [
      {
        id: 'tp-05-1',
        title: 'Das mentale Lexikon & Polysemie vs. Homonymie',
        scenario:
          'Teddy fragt: „Wenn ich ein neues Wort lerne, wie speichert mein Kopf das ab – und was ist der Unterschied zwischen ‚Pferd‘ in der Turnhalle und ‚Kiefer‘ im Wald?“',
        keyConcepts: ['rezeptiv vs. produktiv', '3 Speicherinformationen', 'Polysemie vs. Homonymie', 'Hyperonym / Hyponym / Kohyponym'],
      },
    ],
    primitives: [
      { id: 'pr-05-1', term: 'Polysemie vs. Homonymie', definition: '1 Lexem mit verwandten Lesarten vs. mehrere zufällig gleichlautende/-geschriebene Lexeme.', example: 'Wurzel (Polysem) vs. der/die Kiefer (Homonym).' },
      { id: 'pr-05-2', term: 'Hyperonym / Hyponym / Kohyponym', definition: 'Oberbegriff / Unterbegriff / nebengeordnete Unterbegriffe.', example: 'Blume → Tulpe & Nelke.' },
      { id: 'pr-05-3', term: 'Konkretum vs. Abstraktum', definition: 'Gegenständliches Nomen vs. Nichtgegenständliches (Gefühl, Zeit, Handlung, Eigenschaft).', example: 'Tisch vs. Liebe, Stunde, Schlag.' },
    ],
  },

  {
    id: 'ling-06',
    subjectId: 'ph-nms',
    number: 6,
    title: 'Wortarten & Satzstruktur',
    subtitle: 'Flexion, 5-Wortarten-Lehre & Proben',
    regionName: 'Zitadelle der Wortarten',
    coords: { x: 800, y: 495 },
    connections: ['ling-04', 'ling-05', 'ling-07', 'ling-08'],
    bigPicture:
      'Warum versagt die alte „Namenwort/Tuwort/Wiewort“-Regel bei Wörtern wie „Schlaf“, „schlafen“ und „schläfrig“? Weil die moderne Linguistik (und LP21!) nicht nach der Bedeutung einteilt, sondern nach der Flexion und syntaktischen Position: der Fünf-Wortarten-Lehre nach Glinz. Und Sätze sind keine Wörterketten, sondern geschachtelte Wortgruppen um ein finites Verb.',
    whyItMatters:
      'Mit den formalen Proben (Treppengedicht, Erweiterungsprobe, Verschiebeprobe, Ersatzprobe, Weglassprobe) aus „Die Sprachstarken“ und „Sprachwelt“ gibst du Kindern Werkzeuge in die Hand, mit denen sie jedes Wort und Satzglied selbst erforschen können.',
    sourceFiles: [
      '06a Wortarten.und.Satzstruktur_Flexionslehre_FOLIEN.pdf',
      '06b Wortarten.und.Satzstruktur_Wortarten_FOLIEN.pdf',
      '06c Wortarten.und.Satzstruktur_Satzstruktur_FOLIEN.pdf',
      'Dossier Wortarten.pdf',
      'Arbeitsblatt_Morphologie.2_LÖSUNG.pdf',
      'Lösung_Wortartenbestimmung.pdf',
    ],
    boneStructure: [
      {
        id: 'ling-06-b1',
        title: '1. Flexionslehre: Deklination, Konjugation, Komparation',
        summary:
          'Wie Wörter durch Suffixe, Partizip-II-Zirkumfix oder Stamm-Abwandlung grammatische Merkmale anzeigen.',
        curiosityHook:
          'Woran erkennst du bei „(sie) sang“ oder „Mütter“, welche Flexionsmittel gleichzeitig wirken?',
        children: [
          {
            id: 'ling-06-b1-l1',
            title: '3 Arten der Flexion',
            detail:
              'Deklination (Nomen, Pronomen, Adjektiv: Kasus, Numerus, Genus). Konjugation (Verb: Person, Numerus, Tempus, Modus). Komparation (Adjektiv: Positiv, Komparativ, Superlativ).',
          },
          {
            id: 'ling-06-b1-l2',
            title: 'Mittel der Flexion & innere Abwandlung',
            detail:
              '1. Flexionssuffix (-s, -st, -te). 2. Flexionspräfix nur bei Partizip II (ge-stell-t; linguistisch ein Zirkumfix). 3. Innere Abwandlung: Ablaut (schiebe–schob), Umlaut (Nagel–Nägel), Vokalhebung (werfe–wirfst).',
            example: 'Starke Verben (Vokalwechsel: fand, gefunden) vs. schwache Verben (-t-: machte) vs. gemischte (kannte, gekannt).',
          },
        ],
      },
      {
        id: 'ling-06-b2',
        title: '2. Die Fünf-Wortarten-Lehre (nach Glinz / LP21)',
        summary:
          'Statt schwammiger 10 Wortarten: Klare Entscheidungsleiter über Flexion und Satzrolle.',
        curiosityHook:
          'Warum ist „eigentlich“ manchmal ein Adjektiv und manchmal eine Partikel – und wie ordnet man „viel / einige“ ein?',
        children: [
          {
            id: 'ling-06-b2-l1',
            title: 'Die 4 flektierbaren Wortarten',
            detail:
              '1. Verb: konjugierbar nach Tempus (finit vs. infinit: Infinitiv, Partizip I/II). 2. Nomen: deklinierbar + FESTES Genus (50–60 % unseres Wortschatzes). 3. Pronomen/Artikel: deklinierbar + übernimmt Genus des Nomens (Begleiter/Stellvertreter, 10 Unterarten!). 4. Adjektiv: deklinierbar (stark/schwach/gemischt), steht zwischen Begleiter und Nomen, meist steigerbar.',
          },
          {
            id: 'ling-06-b2-l2',
            title: 'Nicht flektierbare Wörter (LP21: Partikeln)',
            detail:
              'Unterarten nach Funktion: Präpositionen (regieren Kasus: mit, wegen), beiordnende Konjunktionen (und, aber), unterordnende Konjunktionen/Subjunktionen (weil, dass), Interjektionen (ach, pfui), Adverbien (können ALLEIN ins Vorfeld vor das finite Verb: Heute regnet es), Partikeln i.e.S. (halt, ja, gar, Infinitiv-zu).',
          },
        ],
      },
      {
        id: 'ling-06-b3',
        title: '3. Hierarchische Satzstruktur: Wortgruppen, Satzglieder, Attribute',
        summary:
          'Sätze bestehen aus dem finiten Verb und verschiebbaren Wortgruppen (Phrasen) mit einem Kern.',
        curiosityHook:
          'Warum ist „meiner Kollegin“ in „Die Schwester meiner Kollegin“ KEIN Satzglied, sondern ein Attribut?',
        children: [
          {
            id: 'ling-06-b3-l1',
            title: '4 Wortgruppen-Formen (nach dem Kern)',
            detail:
              'Nominalgruppe (NG: der kleine rote Ball), Präpositionalgruppe (PG: vor einem Monat), Adjektivgruppe (AdjG: viel zu klein), Adverbgruppe (AdvG: ganz hinten).',
          },
          {
            id: 'ling-06-b3-l2',
            title: 'Satzglieder vs. Attribute & Proben (LP21 D.5.A)',
            detail:
              'Satzglieder (Subjekt, Objekte, Adverbiale, Prädikativ) hängen direkt vom Verb ab und sind ins Vorfeld verschiebbar. Attribute sind unselbständige Teile INNERHALB eines Satzglieds. Proben: Verschiebeprobe, Vorfeldprobe, Ersatzprobe, Weglassprobe.',
          },
        ],
      },
    ],
    lernziele: [
      'Flexionsmorpheme und innere Abwandlung (Ablaut, Umlaut, Vokalhebung) erkennen und bestimmen',
      'Wörter sicher nach der Fünf-Wortarten-Lehre bestimmen (inkl. Artikel und Partikel-Unterarten)',
      'Inhaltliche vs. formale Proben zur Wortarten- und Satzgliedbestimmung erklären und anwenden',
      'Wortgruppen der Form nach (NG, PG, AdjG, AdvG) und der Funktion nach (Satzglied vs. Attribut) bestimmen',
      'Finite vs. infinite Verbformen und starke/schwache/gemischte Adjektivdeklination unterscheiden',
    ],
    curveballs: [
      {
        id: 'cb-06-1',
        topicId: 'ling-06',
        question:
          'Im Satz „Das ist ja komisch“ und „Heute regnet es“ sind weder „ja“ noch „heute“ flektierbar. Mit welchem einfachen Satztest beweist du, dass „heute“ ein Adverb ist, „ja“ aber eine Partikel im engeren Sinne?',
        trapHint: 'Teste, was allein VOR dem finiten Verb (im Vorfeld) stehen kann!',
        idealAnswer:
          'Vorfeldprobe: Adverbien können allein vor dem finiten Verb stehen («Heute regnet es»). Partikeln i.e.S. (Abtönungspartikeln wie «ja», «halt», «eben», «gar») können NICHT allein im Vorfeld stehen (*Ja ist das komisch).',
        difficulty: 'fies',
      },
      {
        id: 'cb-06-2',
        topicId: 'ling-06',
        question:
          'Warum heisst die Adjektivendung in „neuer Wein“ stark, in „der neue Wein“ aber schwach?',
        trapHint: 'Wer übernimmt die Markierung von Kasus, Numerus und Genus?',
        idealAnswer:
          'Ohne Artikel muss das Adjektiv selbst Kasus, Numerus und Genus eindeutig markieren → starke Deklination (-er). Steht ein bestimmter Artikel davor («der»), übernimmt dieser Begleiter die Markierung bereits, sodass das Adjektiv nur eine schwache Endung (-e) braucht.',
        difficulty: 'tricky',
      },
      {
        id: 'cb-06-3',
        topicId: 'ling-06',
        question:
          'Im Satz „Meine Lieblingslektüre ist das Buch von Astrid Lindgren“ stehen zwei Nominalgruppen im Nominativ Singular. Wie beweist du mit einer formalen Probe, welche das Subjekt ist?',
        trapHint: 'Aus Lehrtext Wortgruppen: Was passiert bei einer Kongruenz-Ersatzprobe mit dem Plural?',
        idealAnswer:
          'Ersatzprobe (Kongruenztest): Setze «das Buch» in den Plural → «Meine Lieblingslektüre SIND die Bücher von Astrid Lindgren». Da das finite Verb mit dem Subjekt in Person/Numerus kongruieren muss und auf «sind» wechselt, ist «das Buch von Astrid Lindgren» das Subjekt (und «Meine Lieblingslektüre» das Prädikativ).',
        difficulty: 'boss',
      },
    ],
    bossQuestions: [
      {
        id: 'bq-06-1',
        topicId: 'ling-06',
        prompt: 'Zu welcher Wortartengruppe gehört «obwohl» in der Fünf-Wortarten-Lehre?',
        options: [
          'Adverb',
          'Präposition',
          'Nicht flektierbar (Partikel i.w.S.): unterordnende Konjunktion / Subjunktion',
          'Relativpronomen',
        ],
        correctIndex: 2,
        explanation: '«obwohl» ist nicht flektierbar und leitet einen Nebensatz ein → unterordnende Konjunktion.',
      },
      {
        id: 'bq-06-2',
        topicId: 'ling-06',
        prompt: 'Welche Aussage zur Unterscheidung von Nomen und Pronomen trifft nach Glinz zu?',
        options: [
          'Nomen haben ein festes Genus; Pronomen übernehmen das Genus des Nomens, das sie begleiten oder vertreten.',
          'Pronomen sind im Gegensatz zu Nomen nicht deklinierbar.',
          'Nomen stehen nach dem Kasus, Pronomen nach dem Tempus.',
          'Artikel gehören zu den Adjektiven.',
        ],
        correctIndex: 0,
        explanation: 'Nomen = festes Genus (der Mond, die Sonne); Pronomen/Artikel = variables Genus je nach Bezugsnomen.',
      },
      {
        id: 'bq-06-3',
        topicId: 'ling-06',
        prompt: 'Welches Flexionsmittel liegt beim Wechsel «werfe – wirfst» (2./3. Ps. Sg. Präsens) vor?',
        options: ['Ablaut', 'Umlaut', 'Vokalhebung', 'Zirkumfix'],
        correctIndex: 2,
        explanation: 'Folie 10 Flexionslehre: e → i im Präsensstamm (werfe/wirfst, sehe/siehst, gebe/gibst) = Vokalhebung.',
      },
    ],
    teddyPrompts: [
      {
        id: 'tp-06-1',
        title: 'Die 5-Wortarten-Maschine & warum Proben besser als Bauchgefühl sind',
        scenario:
          'Teddy sortiert Wörter immer nach „Dinge = Nomen, Tätigkeiten = Verb“. Zeige ihm anhand von „das Laufen“ und „Liebe“, warum wir stattdessen Flexion und formale Proben nutzen.',
        keyConcepts: ['Fünf-Wortarten-Lehre', 'festes vs. variables Genus', 'Adverb vs. Konjunktion vs. Präposition', 'Satzglied vs. Attribut'],
      },
    ],
    primitives: [
      { id: 'pr-06-1', term: 'Fünf Wortarten (Glinz)', definition: 'Verb (Tempus), Nomen (Kasus+festes Genus), Pronomen (Kasus+variables Genus), Adjektiv (Kasus+zwischen Begleiter/Nomen), Partikel (unflektierbar).', example: 'LP21-Standard.' },
      { id: 'pr-06-2', term: 'Ablaut / Umlaut / Vokalhebung', definition: 'Innere Stammabwandlungen bei der Flexion.', example: 'schiebe–schob / Nagel–Nägel / gebe–gibst.' },
      { id: 'pr-06-3', term: 'Attribut vs. Satzglied', definition: 'Satzglied hängt vom Verb ab (verschiebbar); Attribut hängt von einem Wort im Satzglied ab.', example: 'Die Schwester [meiner Kollegin].' },
    ],
  },

  {
    id: 'ling-07',
    subjectId: 'ph-nms',
    number: 7,
    title: 'Satzarten & Wortstellung',
    subtitle: 'Feldermodell, Satzklammer & Nebensätze',
    regionName: 'Brücke der Satzklammer',
    coords: { x: 560, y: 585 },
    connections: ['ling-06', 'ling-08', 'ling-10'],
    bigPicture:
      'Warum steht das deutsche Verb mal vorne, mal an zweiter Stelle und im Nebensatz ganz hinten – und warum klammert es andere Wörter ein? Das topologische Feldermodell (Vorfeld · Linke Klammer · Mittelfeld · Rechte Klammer · Nachfeld) macht jeden deutschen Satz auf einen Blick durchschaubar.',
    whyItMatters:
      'Wer das Feldermodell und den Verbenfächer (Ergänzungen vs. freie Angaben) versteht, löst zwei der grössten Stolpersteine im Deutschunterricht auf einmal: sicheren Satzbau beim Schreiben (Satzklammer, Variieren von Satzanfängen) und logische Kommasetzung (Nebensatz = Einleiteelement + Verb-Endstellung).',
    sourceFiles: [
      '07 Lehrtext_Wortgruppen_V2.pdf',
      '07 Dossier_Didaktische.Beispiele.zur.Arbeit.mit.Syntax.pdf',
      '07 Arbeitsblatt_Syntax.docx',
      '07 Arbeitsblatt_Syntax_LÖSUNG.pdf',
    ],
    boneStructure: [
      {
        id: 'ling-07-b1',
        title: '1. Satzglieder, Ergänzungen & freie Angaben',
        summary:
          'Das Hauptverb bestimmt den Bauplan des Satzes: Was verlangt es zwingend (Ergänzungen), und was kann man immer hinzufügen (freie Angaben)?',
        curiosityHook:
          'Fast alle Adverbiale sind freie Angaben – ausser einer ganz bestimmten Art! Welche ist eine Ergänzung des Verbs?',
        children: [
          {
            id: 'ling-07-b1-l1',
            title: 'Ergänzungen vs. freie Angaben (Verbenfächer)',
            detail:
              'Subjekt und alle Objekte (Akk, Dat, Gen, Präp) sind vom Verb angeforderte Ergänzungen. Adverbiale sind freie Angaben – MIT EINER AUSNAHME: Lokaladverbiale auf die Frage «wohin?» (z.B. stellen: Stelle die Vase AUF DEN TISCH).',
          },
          {
            id: 'ling-07-b1-l2',
            title: 'V2-Stellung & Satzäquivalente',
            detail:
              'Ein vollständiger (ausgebauter) Aussagesatz hat genau eine finite Verbform an Position II (V2-Stellung). Davor steht genau EIN Satzglied im Vorfeld (ausser beim Satzäquivalent wie „Doch.“ oder „Hilfe!“).',
          },
        ],
      },
      {
        id: 'ling-07-b2',
        title: '2. Das Feldermodell (Topologisches Modell)',
        summary:
          'Die verbalen Teile bilden eine Satzklammer, die den Satz in Vorfeld, Mittelfeld und Nachfeld gliedert.',
        curiosityHook:
          'Warum funktioniert das Feldermodell sowohl für „Sie ging ergriffen weg“ als auch für „Er hatte es bisher nicht machen können mit seinem Einkommen“?',
        children: [
          {
            id: 'ling-07-b2-l1',
            title: 'Die 5 Felder im Hauptsatz',
            detail:
              'Vorfeld (VF: max. 1 Satzglied im Aussagesatz, leer bei Entscheidungsfrage/Imperativ) · Linke Klammer (LK: finites Verb) · Mittelfeld (MF: übrige Satzglieder) · Rechte Klammer (RK: infinite Verben, Verbpartikel wie «weg») · Nachfeld (NF: Ausklammerungen/Nebensätze).',
            example: '[Vor ein paar hundert Jahren](VF) [hat](LK) [sich in einer kleinen Stadt eine seltsame Geschichte](MF) [zugetragen](RK).',
          },
          {
            id: 'ling-07-b2-l2',
            title: 'Satzklammer im Nebensatz',
            detail:
              'LK = unterordnende Konjunktion / Relativpronomen / Fragewort; RK = gesamte Verbgruppe inkl. finites Verb am Ende (VE-Stellung)!',
            example: '[Obwohl](LK) [mir das Buch gut](MF) [gefallen hat](RK), ...',
          },
        ],
      },
      {
        id: 'ling-07-b3',
        title: '3. Nebensätze & Komma-Logik',
        summary:
          'Satzgefüge verbinden Hauptsatz und untergeordnete Nebensätze (Konjunktional-, Relativ-, indirekte Fragesätze).',
        curiosityHook:
          'Warum steht im Satz „Voller Freude hat das kleine Mädchen das Paket geöffnet“ zwar «Voller Freude» ganz vorn, ist aber laut Lösung auf dem Syntax-Arbeitsblatt trotzdem Teil der NG bzw. eine freie Angabe ohne Komma?',
        children: [
          {
            id: 'ling-07-b3-l1',
            title: 'Nebensatz-Erkennungszeichen',
            detail:
              'Einleiteelement (Subjunktion wie obwohl/seit, Frageadverb warum, Relativpronomen das/wer) + Verb-Endstellung (VE). Eingeschobene Nebensätze brauchen BEIDSEITIG ein Komma!',
            example: 'Er hat, seit du ihn damals gefragt hast, noch nichts hören lassen.',
          },
        ],
      },
    ],
    lernziele: [
      'Wortgruppen nach Form (NG, PG, AdjG, AdvG) und syntaktischer Funktion (inkl. Präpositional- & Genitivobjekt) bestimmen',
      'Ergänzungen des Verbs von freien Angaben abgrenzen (inkl. wohin?-Ausnahme)',
      'Sätze korrekt in das topologische Feldermodell (VF, LK, MF, RK, NF) einteilen',
      'Hauptsatz (V2) und Nebensatz (VE) anhand der Satzklammer unterscheiden und Nebensätze richtig durch Kommas abgrenzen',
    ],
    curveballs: [
      {
        id: 'cb-07-1',
        topicId: 'ling-07',
        question:
          'Auf dem Syntax-Arbeitsblatt steht: „Sie ging ergriffen weg.“ Was steht hier in der Rechten Klammer (RK), obwohl doch nur ein einziges Verb im Präsens/Präteritum da ist?',
        trapHint: 'Was für ein Verb ist «weggehen»?',
        idealAnswer:
          '«weg» ist eine abgetrennte Verbpartikel des Partikelverbs «weggehen»! Im Feldermodell bildet das finite Verb («ging») die Linke Klammer und die Verbpartikel («weg») die Rechte Klammer; «ergriffen» steht im Mittelfeld.',
        difficulty: 'fies',
      },
      {
        id: 'cb-07-2',
        topicId: 'ling-07',
        question:
          '„Nicht alle Fragen im Verbenfächer passen zu jedem Verb.“ Warum gehört die Frage „wohin?“ bei „stellen“ zu den Ergänzungen, „wann?“ aber zu den freien Angaben?',
        trapHint: 'Teste, ob der Satz «Ich stelle die Vase.» ohne Zielangabe grammatisch vollständig klingt.',
        idealAnswer:
          'Während temporale/kausale/modale Adverbiale bei fast jedem Verb beliebig ergänzt werden können (freie Angaben), fordert ein Verb wie «stellen» oder «legen» zwingend ein Lokaladverbial der Richtung (wohin?). Deshalb ist «wohin?» hier eine vom Verb angeforderte Ergänzung.',
        difficulty: 'tricky',
      },
      {
        id: 'cb-07-3',
        topicId: 'ling-07',
        question:
          'Analysiere im Satz „Sie warteten auf den Bus“ vs. „Sie warteten auf dem Bahnsteig“ die Funktion der Präpositionalgruppe!',
        trapHint: 'Ersetze die PG einmal durch ein Adverb („dort“) und einmal durch „auf ihn / darauf“!',
        idealAnswer:
          '«auf dem Bahnsteig» lässt sich durch «dort» (wo?) ersetzen → Adverbial des Ortes (freie Angabe). Bei «auf den Bus» ist die Präposition «auf» fest vom Verb «warten auf» regiert (ersetzbar durch «darauf / auf ihn») → Präpositionalobjekt!',
        difficulty: 'boss',
      },
    ],
    bossQuestions: [
      {
        id: 'bq-07-1',
        topicId: 'ling-07',
        prompt: 'Welcher Satzteil steht in «Er hatte es bisher nicht machen können mit seinem Einkommen.» im Nachfeld (NF)?',
        options: ['Er', 'es bisher nicht', 'machen können', 'mit seinem Einkommen'],
        correctIndex: 3,
        explanation:
          'Lösung Syntax Aufg. 6: Er (VF) | hatte (LK) | es bisher nicht (MF) | machen können (RK) | mit seinem Einkommen (NF).',
      },
      {
        id: 'bq-07-2',
        topicId: 'ling-07',
        prompt: 'Welche Wortgruppen-Form und Funktion hat «des Betrugs» in «Man bezichtigte ihn des Betrugs»?',
        options: [
          'Präpositionalgruppe, Adverbial des Grundes',
          'Nominalgruppe, Genitivobjekt (wessen?)',
          'Nominalgruppe, Genitivattribut',
          'Adjektivgruppe, Akkusativobjekt',
        ],
        correctIndex: 1,
        explanation: 'Lösung Syntax Aufg. 3: «des Betrugs» hängt direkt vom Verb «bezichtigen» ab → Genitivobjekt (Nominalgruppe).',
      },
      {
        id: 'bq-07-3',
        topicId: 'ling-07',
        prompt: 'Was bildet im eingeleiteten Nebensatz die Linke Klammer (LK)?',
        options: [
          'Immer das Subjekt',
          'Das finite Verb',
          'Das einleitende Element (Subjunktion, Relativpronomen oder Fragewort)',
          'Die Verbpartikel',
        ],
        correctIndex: 2,
        explanation: 'Im Nebensatz besetzt das Einleiteelement die LK, alle verbalen Teile rücken gemeinsam in die RK (VE).',
      },
    ],
    teddyPrompts: [
      {
        id: 'tp-07-1',
        title: 'Die Satzklammer & das Feldermodell visualisieren',
        scenario:
          'Teddy findet deutsche Sätze total verwirrend, weil das Wichtige beim Verb oft ganz am Schluss kommt („hat … eingekauft“). Erkläre ihm die 5 Felder wie eine Bühne!',
        keyConcepts: ['Vorfeld (max. 1 Satzglied)', 'Linke & Rechte Satzklammer', 'Mittelfeld & Nachfeld', 'Nebensatz mit VE-Stellung'],
      },
    ],
    primitives: [
      { id: 'pr-07-1', term: 'Feldermodell', definition: 'VF · LK (finit) · MF · RK (infinit/Partikel) · NF.', example: '[Heute] [hat] [sie lange] [gearbeitet] [im Büro].' },
      { id: 'pr-07-2', term: 'V2- vs. VE-Stellung', definition: 'Hauptsatz: finites Verb an Position 2; eingeleiteter Nebensatz: finites Verb am Ende.', example: 'Sie lacht, weil er einen Witz erzählt.' },
      { id: 'pr-07-3', term: 'Präpositionalobjekt vs. Adverbial', definition: 'Verbregierte Präposition (worauf?) vs. freie Orts-/Zeit-/Grund-Angabe (wo?/wann?).', example: 'warten auf (+Objekt) vs. warten im (+Adverbial).' },
    ],
  },

  {
    id: 'ling-08',
    subjectId: 'ph-nms',
    number: 8,
    title: 'Vertiefung Rechtschreibprinzipien',
    subtitle: 'Alle 6 Prinzipien & die grosse Synthese',
    regionName: 'Festung der Orthographie',
    coords: { x: 350, y: 420 },
    connections: ['ling-02', 'ling-03', 'ling-04', 'ling-06', 'ling-07'],
    bigPicture:
      'Hier laufen alle Stränge zusammen! Deutsche Rechtschreibung folgt sechs geordneten Prinzipien: phonologisch, silbisch, morphologisch, syntaktisch, etymologisch und semantisch. Wenn Kinder „Farat“ schreiben, nutzen sie eine Strategie – und du erkennst präzise, welches graphematische Prinzip noch fehlt.',
    whyItMatters:
      'In der schriftlichen PH-Prüfung (siehe Gesamtlernziele Vorlesung 8) reicht es NIE zu sagen „Schreibt man gross, weil es ein Nomen ist“ – du musst das Prinzip nennen UND anhand von Proben/Signalen (Artikel, Erweiterungsprobe, Satzgliedfunktion, Partikelverb-Test) begründen!',
    sourceFiles: [
      '08 Linguistik_Vertiefung.Rechtschreibprinzipien_FOLIEN.pdf',
      '08 Arbeitsblatt_Vertiefung_graphematische.Prinzipien_LÖSUNG.pdf',
      '08 Dossier_Vertiefung.Rechtschreibprinzipien_Hinweise.Sprachwelt.pdf',
      'Lernziele_Gesamtthema_Rechtschreibung.Graphematik.pdf',
    ],
    boneStructure: [
      {
        id: 'ling-08-b1',
        title: '1. Prinzip vs. Regel vs. Strategie',
        summary:
          'Drei Begriffe, die an Prüfungen sauber getrennt werden müssen.',
        curiosityHook:
          'Warum widersprechen sich bei „Schi / Ski“ zwei Prinzipien – und wie löst eine Regel den Konflikt?',
        children: [
          {
            id: 'ling-08-b1-l1',
            title: 'Prinzip · Regel · Strategie',
            detail:
              'Prinzip = übergeordnete Grundidee (z.B. phonologisch vs. etymologisch bei Schi/Ski). Regel = konkrete Norm-Festlegung (z.B. Amtliches Regelwerk §108). Strategie = kognitive Vorgehensweise des Schreibenden (z.B. „Farat“ = alphabetische Strategie; „Fahrrad“ = morphologische Strategie).',
          },
        ],
      },
      {
        id: 'ling-08-b2',
        title: '2. Die 6 graphematischen Prinzipien im Überblick',
        summary:
          'Wortebene (phonologisch, silbisch, morphologisch, etymologisch, semantisch) + Satzebene (syntaktisch).',
        curiosityHook:
          'Warum schreiben wir „Maschine“ trotz langem [i:] nur mit <i> statt <ie>, und „sieht“ sogar mit <ieh>?',
        children: [
          {
            id: 'ling-08-b2-l1',
            title: 'Phonologisch · Silbisch · Morphologisch',
            detail:
              'Phonologisch: GPK-Basis (Schlaf, neu) + regelhafte Abweichung (Stuhl: [ʃ] vor t → <s>). Silbisch: Doppelkonsonant, Trennungs-h, Dehnungs-h (sehr, immer). Morphologisch: Stammkonstanz (Bäume ← Baum, Standard ← standardisieren, sieht ← sehen mit <h>, Festtag).',
          },
          {
            id: 'ling-08-b2-l2',
            title: 'Etymologisch · Semantisch · Pragmatisch',
            detail:
              'Etymologisch (Herkunftsprinzip): Maschine (mit <i> trotz [i:]), Ski, Café. Semantisch: Unterscheidung gleichklingender Wörter (Laib/Leib, malen/mahlen, loswerden = idiomatisiert vs. los werden). Pragmatisch: Höflichkeitsanrede (Sie, Ihnen).',
          },
        ],
      },
      {
        id: 'ling-08-b3',
        title: '3. Das syntaktische Prinzip (3 Grossbaustellen)',
        summary:
          'Satzbeziehungen steuern Gross-/Kleinschreibung, Getrennt-/Zusammenschreibung und Kommasetzung.',
        curiosityHook:
          'Warum schreibt man „Er spricht Spanisch“ gross, „Er spricht spanisch“ aber oft klein – und „frei lassen“ vs. „freilassen“?',
        children: [
          {
            id: 'ling-08-b3-l1',
            title: 'Gross- und Kleinschreibung (Nominalgruppen-Test)',
            detail:
              'Gross geschrieben wird der Kern einer Nominalgruppe: erkennbar an Begleiter/Artikel (das Tanzen, nichts Schöneres, das Ganze), Erweiterungsprobe mit Adjektiv, oder Funktion als kasusbestimmtes Satzglied. Klein: Pronomen (niemand, die beiden), unbestimmte Zahladjektive (viele), rückbezügliches Adjektiv (den grössten [Fisch]).',
          },
          {
            id: 'ling-08-b3-l2',
            title: 'Getrennt- vs. Zusammenschreibung',
            detail:
              'Getrennt: Verb+Verb (sitzen geblieben, lesen lernen), selbständige Adjektive auf Frage WIE? (den Platz frei lassen), Nomen+Verb (Bier trinken, Auto fahren). Zusammen: Partikelverben (zurückzubekommen, freigelassen [Gefangener!], loswerden = übertragene Gesamtbedeutung) und Komposita (angsterfüllt vs. von Angst erfüllt).',
          },
          {
            id: 'ling-08-b3-l3',
            title: '3 Grundregeln der Kommasetzung (Amtliches Regelwerk)',
            detail:
              '1. Abgrenzung gleichrangiger Teilsätze/Wortgruppen (Ausnahme: und, oder, sowie…; ACHTUNG: Komma vor «aber»!). 2. Abgrenzung von Nebensätzen (Subjunktion + VE) und eingeleiteten Infinitivgruppen (um…zu, oder von Nomen abhängig: den Plan, abzureisen). 3. Zusätze/Nachträge. Kein Komma zwischen Satzgliedern (In Ghana erworbene Doktortitel werden…).',
          },
        ],
      },
    ],
    lernziele: [
      'Graphematisches Prinzip, Strategie und orthographische Regel sauber abgrenzen',
      'Alle 6 Prinzipien nennen, erklären und an Wortbeispielen kombinierend analysieren',
      'Gross-/Kleinschreibung und Getrennt-/Zusammenschreibung mit syntaktischen Proben begründen',
      'Die 3 Grundprinzipien der Kommasetzung erklären und in Sätzen fehlerfrei anwenden',
    ],
    curveballs: [
      {
        id: 'cb-08-1',
        topicId: 'ling-08',
        question:
          'Korrigiere und begründe mit dem Prinzip: „Seit Jahren versucht Britta, ihre Freiheit zurück zu bekommen.“',
        trapHint: 'Teste mit der Verschiebeprobe / Erweiterungsprobe, ob «zurück» selbständig ist.',
        idealAnswer:
          'Korrekt: «zurückzubekommen» (zusammen!). Begründung (syntaktisches Prinzip): Es handelt sich um ein Partikelverb (Adverb zurück + Verb bekommen). Bei Neutralbetonung ist «zurück» nicht ins Vorfeld verschiebbar und zwischen Partikel und Verb lassen sich keine Satzglieder einschieben.',
        difficulty: 'fies',
      },
      {
        id: 'cb-08-2',
        topicId: 'ling-08',
        question:
          '„Können Sie diesen Platz bitte frei lassen?“ vs. „Man kann die Vögel nicht einfach freilassen.“ Erkläre den Unterschied!',
        trapHint: 'Wende beim ersten Satz die Frageprobe «WIE?» an; prüfe beim zweiten, ob «frei» eigenständig erfragbar ist.',
        idealAnswer:
          'Im 1. Satz («frei lassen»): Adjektiv als Modaladverbial («Wie lassen wir den Platz? → frei»), daher getrennt. Im 2. Satz («freilassen»): Partikelverb mit übertragener Gesamtbedeutung («in die Freiheit entlassen»), «frei» hat keine eigene Satzgliedfunktion, daher zusammen.',
        difficulty: 'boss',
      },
      {
        id: 'cb-08-3',
        topicId: 'ling-08',
        question:
          'Warum steht im Satz „Diese Pressekonferenz war … möglicherweise die Verrückteste“ ein Fehler – obwohl direkt davor der Artikel „die“ steht?',
        trapHint: 'Worauf bezieht sich «die verrückteste» zurück? (Ellipse!)',
        idealAnswer:
          'Korrekt: «die verrückteste» (klein!). Trotz des Artikels bezieht sich der Superlativ als Attribut elliptisch auf das vorausgehende Nomen «Fernsehstunde» (die verrückteste [Fernsehstunde]) und wird deshalb kleingeschrieben.',
        difficulty: 'boss',
      },
    ],
    bossQuestions: [
      {
        id: 'bq-08-1',
        topicId: 'ling-08',
        prompt: 'Warum schreibt man in «(sie) sieht» und «befiehl» das lange /i:/ als <ieh> statt <ie>?',
        options: [
          'Silbisches Prinzip (silbentrennendes h in diesen Wortformen)',
          'Morphologisches Prinzip (Stammkonstanz vom Infinitiv sehen / befehlen mit h)',
          'Etymologisches Prinzip (Entlehnung aus dem Französischen)',
          'Syntaktisches Prinzip',
        ],
        correctIndex: 1,
        explanation:
          'Lösung Arbeitsblatt Aufg. 5d: Morphologische Konstanz! Im Infinitiv (se-hen, befeh-len) steht das <h> im Stamm und bleibt in den gebeugten Formen erhalten.',
      },
      {
        id: 'bq-08-2',
        topicId: 'ling-08',
        prompt: 'In welchem Satz muss zwingend ein Komma stehen?',
        options: [
          'In Ghana erworbene Doktortitel werden nicht automatisch anerkannt.',
          'Heute trinkt er aber nicht mehr gerne Himbeersaft.',
          'Peter trank als Kind gerne Himbeersaft aber heute nicht mehr.',
          'Sie liest gerne Romane und hört Musik.',
        ],
        correctIndex: 2,
        explanation:
          'Lösung Aufg. 7: Vor der nebenordnenden Konjunktion «aber» steht ein Komma (…, aber heute nicht mehr). In Satz 1 steht nur ein erweitertes Satzglied im Vorfeld (kein Nebensatz!).',
      },
      {
        id: 'bq-08-3',
        topicId: 'ling-08',
        prompt: 'Welches Prinzip erklärt die Zusammenschreibung von «das Tätigsein» und «zum Auf-und-davon-Laufen»?',
        options: [
          'Nominalisierung von Wortgruppen mit Infinitiv (syntaktisches Prinzip)',
          'Etymologisches Prinzip',
          'Silbisches Prinzip',
          'Phonologisches Prinzip',
        ],
        correctIndex: 0,
        explanation: 'Lösung Aufg. 6a: Nominalisierte Wortgruppen mit Infinitiv schreibt man zusammen bzw. mit Bindestrichen.',
      },
    ],
    teddyPrompts: [
      {
        id: 'tp-08-1',
        title: 'Das Geheimnis hinter «Farat» und den 6 Prinzipien',
        scenario:
          'Teddy schaut auf den Aufsatz eines Zweitklässlers, der „Farat“ und „die größte“ statt „Fahrrad“ und „die Größte“ schreibt. Erkläre ihm, welche Prinzipien das Kind schon nutzt und welche noch fehlen.',
        keyConcepts: ['Prinzip vs. Regel vs. Strategie', 'phonologisch + silbisch + morphologisch', 'syntaktisches Prinzip (Erweiterungsprobe)', 'Partikelverb vs. Adjektiv+Verb'],
      },
    ],
    primitives: [
      { id: 'pr-08-1', term: '6 Prinzipien', definition: 'Phonologisch, silbisch, morphologisch, syntaktisch, etymologisch, semantisch (+ pragmatisch).', example: 'Schi (phon.) vs. Ski (etym.).' },
      { id: 'pr-08-2', term: 'Syntaktische Grossschreibung', definition: 'Gross = Kern einer Nominalgruppe (Artikel-/Erweiterungsprobe), ausser elliptischer Rückbezug auf Nomen.', example: 'das Ganze; aber: der grösste [Fisch].' },
      { id: 'pr-08-3', term: 'Komma-Ausnahme «aber»', definition: 'Und/oder/sowie ersetzen das Komma bei Gleichrangigkeit – «aber» NICHT!', example: 'Er sang laut, aber falsch.' },
    ],
  },

  {
    id: 'ling-09',
    subjectId: 'ph-nms',
    number: 9,
    title: 'Sprachvariation & Varietäten',
    subtitle: 'Schweizerdeutsch, Sprachgeschichte & Plurizentrik',
    regionName: 'Archipel der Varietäten',
    coords: { x: 145, y: 515 },
    connections: ['ling-01', 'ling-08', 'ling-10'],
    bigPicture:
      '„Deutsch“ ist keine uniforme Einheitsmasse, sondern ein Kontinuum aus regionalen Dialekten, sozialen Gruppensprachen und nationalen Standardvarietäten (Deutschland, Österreich, Schweiz). Wer Sprachwandel seit dem Althochdeutschen versteht, sieht sofort, warum Schweizerdeutsch konservativere Vokale hat und Schweizerhochdeutsch eine vollwertige Standardvarietät ist.',
    whyItMatters:
      'In der Deutschschweiz lebst du in einer medialen Diglossie: Mundart und Hochdeutsch existieren nebeneinander mit klaren Funktionen. Für deinen Unterricht heisst das: Schweizerhochdeutsch (Helvetismen wie Trottoir, Velo, bostitchen) ist KEIN „schlechtes Deutsch“, sondern unsere legitime nationale Standardvarietät (LP21)!',
    sourceFiles: [
      'Linguistik Sprachvariation.Varietäten.des.Deutschen_FOLIEN.pdf',
      'Schweizerdeutsch - Sprache oder Dialekt_.pdf',
      'Variantenwörterbuch.des.Deutschen_Buchstabe.L.pdf',
    ],
    boneStructure: [
      {
        id: 'ling-09-b1',
        title: '1. Sprachvariation & Varietäten-Dimensionen',
        summary:
          'Varietäten hängen von Region, sozialer Gruppe oder Kommunikationssituation ab – und auch Standarddeutsch ist eine Varietät.',
        curiosityHook:
          'Warum hat der Satz „Täfeli / Bonbon / Zältli / Zückerli“ vier verschiedene Wörter für dieselbe Sache?',
        children: [
          {
            id: 'ling-09-b1-l1',
            title: '3 Faktoren der Varietätenbildung',
            detail:
              '1. Geographisch (Dialekte, nationale Standardvarietäten). 2. Sozial (Soziolekte, Jugendsprache). 3. Situativ/funktional (Register, Stil).',
          },
          {
            id: 'ling-09-b1-l2',
            title: 'Dialekt-Standard-Verhältnisse (Ammon 2003)',
            detail:
              '(a) Dialektschwund (Norddeutschland). (b) Dialekt-Standard-Kontinuum (Süddeutschland/Österreich: fliessender Übergang). (c) Diglossie (Deutschschweiz: Mundart & Standard existieren funktional getrennt nebeneinander).',
          },
        ],
      },
      {
        id: 'ling-09-b2',
        title: '2. Sprachgeschichte & Warum Schweizerdeutsch so klingt',
        summary:
          'Althochdeutsch (750–1150) → Mittelhochdeutsch (1150–1350) → Frühneuhochdeutsch (1350–1750) → Neuhochdeutsch.',
        curiosityHook:
          'Warum sagen wir auf Schweizerdeutsch „Huus, Chrüz, guet“ statt „Haus, Kreuz, gut“?',
        children: [
          {
            id: 'ling-09-b2-l1',
            title: 'Ahd. Lautverschiebung & alemannische Extremverschiebung',
            detail:
              'Die 2. (althochdeutsche) Lautverschiebung trennte Deutsch vom Englischen/Niederdeutschen (p→f/pf, t→s/ts, k→x). Das Hoch-/Höchstalemannische setzte sie extrem konsequent um: sogar /k/ im Anlaut wurde zu /x/ (Kreuz → Chrüz, Kalb → Chalb)!',
          },
          {
            id: 'ling-09-b2-l2',
            title: 'Fnhd. Diphthongierung & Monophthongierung ausgelassen!',
            detail:
              'Während sich im Standarddeutschen mhd. î/û/iu zu ei/au/eu diphthongierten (hûs → Haus) und ie/uo/üe zu Langvokalen wurden (guot → gut), behielten die Schweizer Dialekte die alten mhd. Langvokale (Huus, my, tüür) und Diphthonge (lieb, guet, süess) bei!',
          },
        ],
      },
      {
        id: 'ling-09-b3',
        title: '3. Plurizentrik, Helvetismen & „Sprache oder Dialekt?“',
        summary:
          'Deutsch ist eine plurizentrische Sprache mit gleichberechtigten nationalen Zentren (D, A, CH).',
        curiosityHook:
          'Ist Schweizerdeutsch nun eine eigene Sprache oder ein Dialekt – und wie speichert unser Gehirn beides?',
        children: [
          {
            id: 'ling-09-b3-l1',
            title: 'Plurizentrik & Helvetismen',
            detail:
              'Unterschiede auf allen Ebenen: Lexik (Trottoir, bostitchen), Phonetik (Chemie [xemi:]), Morphosyntax (der Spachtel vs. die Spachtel; Diminutiv -li; parkieren), Orthographie (Weisswein ohne ß), Semantik (Sessel = Polstersessel/Behördensitz), Pragmatik (Hoi/Salü). Gemeinsame Wörter heissen „gemeindeutsch“.',
          },
          {
            id: 'ling-09-b3-l2',
            title: 'Vorwerg (2019): Sprache oder Dialekt?',
            detail:
              '1. Linguistische Distanz nicht gross genug für eigene Sprache. 2. Kein Ausbau als normierte Schriftsprache für Wissenschaft/Gesetze. 3. ABER Autonomie (man korrigiert Mundart nicht Richtung Hochdeutsch). Psycholinguistik: Kognate Wörter (Buch/Buech) werden gemeinsam als eins gespeichert, erfordern aber Sprachkontrolle wie bei Bilingualen.',
          },
        ],
      },
    ],
    lernziele: [
      'Begriffe Sprachvariation, Varietät, Dialekt, Standardsprache und Diglossie definieren',
      'Perioden des Deutschen und zentrale Lautwandel (ahd. Lautverschiebung, fnhd. Diphthongierung) auf das Alemannische beziehen',
      'Plurizentrik des Standarddeutschen und Helvetismen auf verschiedenen Sprachebenen mit Beispielen erläutern',
      'Kriterien zur Frage „Schweizerdeutsch: Sprache oder Dialekt?“ (inkl. Psycholinguistik) abwägen',
    ],
    curveballs: [
      {
        id: 'cb-09-1',
        topicId: 'ling-09',
        question:
          'Warum schliessen sich in der Diskussion um „Schweizerdeutsch: Sprache oder Dialekt?“ die soziolinguistischen Kriterien (2) Ausbau und (3) Autonomie scheinbar widersprüchlich entgegen?',
        trapHint: 'Was macht eine ausgebaute Schriftsprache aus vs. was passiert, wenn jemand Berndeutsch mit hochdeutschen Endungen spricht?',
        idealAnswer:
          'Einerseits fehlt dem Schweizerdeutschen der Ausbau zu einer normierten Schriftsprache für Verwaltung, Wissenschaft und Hochliteratur (Kriterium gegen eigene Sprache). Andererseits besitzt es hohe Autonomie: Man korrigiert Schweizerdeutsch nicht am Standarddeutschen als Massstab (wie sonst bei Dialekten üblich).',
        difficulty: 'boss',
      },
      {
        id: 'cb-09-2',
        topicId: 'ling-09',
        question:
          'Eine deutsche Schülerin wundert sich, warum ein Berner „Zugsmitte“ und „bostitchen“ im offiziellen Schulaufsatz schreiben darf. Wie erklärst du das mit dem Variantenwörterbuch?',
        trapHint: 'Begriffe: Plurizentrik, nationale Standardvarietät, spezifische Helvetismen.',
        idealAnswer:
          'Deutsch ist eine plurizentrische Sprache mit mehreren gleichberechtigten nationalen Zentren (D, A, CH). Schweizerhochdeutsch ist unsere vollwertige Standardvarietät – spezifische Helvetismen wie «bostitchen» oder «Zugsmitte» sind keine Fehler, sondern im Duden/Variantenwörterbuch kodifizierte Standardsprache.',
        difficulty: 'tricky',
      },
      {
        id: 'cb-09-3',
        topicId: 'ling-09',
        question:
          'Warum hat das Berndeutsche bei «Huus» und «guet» den älteren Sprachstand bewahrt als das Neuhochdeutsche «Haus» und «gut»?',
        trapHint: 'Was geschah im Frühneuhochdeutschen ab 1350 von Kärnten aus?',
        idealAnswer:
          'Die frühneuhochdeutsche Diphthongierung (mhd. û → nhd. au) und Monophthongierung (mhd. uo → nhd. u) breiteten sich zwar über weite Teile des deutschen Sprachraums aus, erreichten aber grosse Teile des alemannischen Mundartgebiets (Schweiz, Elsass) nicht.',
        difficulty: 'fies',
      },
    ],
    bossQuestions: [
      {
        id: 'bq-09-1',
        topicId: 'ling-09',
        prompt: 'Welcher Typ beschreibt das Verhältnis von Dialekt und Standardsprache in der Deutschschweiz?',
        options: ['Dialektschwund', 'Dialekt-Standard-Kontinuum', 'Diglossie', 'Kreolisierung'],
        correctIndex: 2,
        explanation: 'In der Deutschschweiz existiert eine Diglossie: Mundart und Standard existieren ohne Zwischenstufen mit klaren Funktionsbereichen nebeneinander.',
      },
      {
        id: 'bq-09-2',
        topicId: 'ling-09',
        prompt: 'Was fand Prof. Vorwerg psycholinguistisch zur Verarbeitung von Schweizerdeutsch und Standarddeutsch heraus?',
        options: [
          'Beide werden wie zwei völlig getrennte Fremdsprachen im Gehirn abgelegt.',
          'Kognate Wörter (Buch/Buech) werden gemeinsam als eins gespeichert, erfordern aber Sprachkontrolle wie bei Bilingualen.',
          'Schweizer Kinder verstehen Standarddeutsch erst ab der 4. Klasse.',
          'Eine Varietät beeinflusst die andere niemals.',
        ],
        correctIndex: 1,
        explanation: 'Vorwerg (2019): Kognate werden gemeinsam gespeichert, die Sprachkontrolle funktioniert aber ähnlich wie bei Bilingualen.',
      },
      {
        id: 'bq-09-3',
        topicId: 'ling-09',
        prompt: 'Welches Phänomen zeigt das Wortpaar «Kalb – Chalb»?',
        options: [
          'Frühneuhochdeutsche Diphthongierung',
          'Alemannische Extremverschiebung (/k/ im Anlaut → /x/)',
          'Niederdeutsche Lautbewahrung',
          'Auslautverhärtung im Mittelhochdeutschen',
        ],
        correctIndex: 1,
        explanation: 'Hoch-/Höchstalemannische Dialekte verschoben auch anlautendes /k/ zu /x/ (ahd. Lautverschiebung extrem umgesetzt).',
      },
    ],
    teddyPrompts: [
      {
        id: 'tp-09-1',
        title: 'Warum Schweizerhochdeutsch kein „fehlerhaftes Deutsch“ ist',
        scenario:
          'Teddy fragt: „Warum sprechen alle in der Schweiz Mundart, schreiben aber Hochdeutsch – und ist ‚Trottoir‘ jetzt Dialekt oder Standarddeutsch?“',
        keyConcepts: ['Diglossie', 'Plurizentrik & Helvetismen', 'alemannische Lautgeschichte (Huus/guet/Chalb)', 'Ausbau vs. Autonomie'],
      },
    ],
    primitives: [
      { id: 'pr-09-1', term: 'Diglossie', definition: 'Koexistenz zweier klar getrennter Varietäten für unterschiedliche Situationen (CH: Mundart vs. Standard).', example: 'Pausenhof vs. Tagesschau/Schulbuch.' },
      { id: 'pr-09-2', term: 'Plurizentrik & Helvetismus', definition: 'Mehrere gleichberechtigte Standardzentren (D, A, CH); CH-Standardbesonderheit = Helvetismus.', example: 'bostitchen, Velo, Trottoir.' },
      { id: 'pr-09-3', term: 'Fnhd. Diphthongierung (im CH-Dialekt nicht)', definition: 'mhd. î, û, iu → nhd. ei, au, eu; im Schweizerdeutschen als Langvokale erhalten.', example: 'mhd. hûs → nhd. Haus, CH Huus.' },
    ],
  },

  {
    id: 'ling-10',
    subjectId: 'ph-nms',
    number: 10,
    title: 'Mündlichkeit & Schriftlichkeit',
    subtitle: 'Mediale vs. konzeptionelle Dimension & Bildungssprache',
    regionName: 'Leuchtturm der Modalitäten',
    coords: { x: 560, y: 315 },
    connections: ['ling-07', 'ling-09', 'ling-11'],
    bigPicture:
      'Gesprochen ist nicht gleich „locker“ und geschrieben nicht gleich „komplex“! Koch und Oesterreicher trennen das Medium (Schallwellen vs. Schriftzeichen) vom Konzept (Sprache der Nähe vs. Sprache der Distanz). Eine WhatsApp an Freunde ist medial schriftlich, aber konzeptionell mündlich – und genau diese konzeptionelle Schriftlichkeit bildet den Kern von Bildungssprache.',
    whyItMatters:
      'Viele Kinder scheitern in Mathe oder NMG nicht an den Zahlen, sondern an der konzeptionell schriftlichen Bildungssprache in Aufgabenstellungen! Und wenn ein Kind im Dialog „Seiltanzen“ auf „Was macht eine Kuh?“ antwortet, ist das keine kaputte Grammatik, sondern eine funktional vollständige Antwortellipse.',
    sourceFiles: [
      '10 Linguistik Mündlichkeit.Schriftlichkeit_Präsentation.pdf',
      '10 Aufgabenblatt Sprachmodalität.docx',
      '10 LÖSUNG Aufgabenblatt Sprachmodalität.pdf',
    ],
    boneStructure: [
      {
        id: 'ling-10-b1',
        title: '1. Prototypische Mündlichkeit vs. Schriftlichkeit',
        summary:
          'Gesprochene Sprache ist phylogenetisch/ontogenetisch primär, flüchtig & synchron; Schrift ist „zerdehnte Kommunikation“.',
        curiosityHook:
          'Warum ist Schreiben für das Gehirn von Kindern so viel anstrengender als Erzählen?',
        children: [
          {
            id: 'ling-10-b1-l1',
            title: 'Verbal · Paraverbal · Nonverbal (LP21 D.1 / D.3)',
            detail:
              'Verbal = Wörter/Sätze (Inhalt & Form). Paraverbal = stimmlich neben der Sprache (Tonfall, Tempo, Lautstärke, Lachen, Räuspern). Nonverbal = visuell/sprachunabhängig (Mimik, Gestik, Blick, Proxemik).',
          },
          {
            id: 'ling-10-b1-l2',
            title: 'Zerdehnte Kommunikation & Situationsentbundenheit',
            detail:
              'In der Schrift fehlen gemeinsamer Wahrnehmungsraum, direktes Hörer-Feedback sowie para-/nonverbale Hinweise. Alle Informationen müssen explizit sprachlich verschlüsselt werden (keine blossen Zeigwörter wie «da drüben»!).',
          },
        ],
      },
      {
        id: 'ling-10-b2',
        title: '2. Ellipsen & Merkmale gesprochener Sprache',
        summary:
          'Gesprochene Sprache hat eine eigene Grammatik mit Gliederungssignalen, Selbstreparaturen und Ellipsen.',
        curiosityHook:
          'Sind elliptische Sätze wie „Und morgen?“ oder „Seiltanzen“ eigentlich unvollständig?',
        children: [
          {
            id: 'ling-10-b2-l1',
            title: 'Strukturell unvollständig, funktional vollständig!',
            detail:
              'Ellipsen lassen Satzteile weg, die aus dem Kontext erschliessbar sind. Syntaktische Ellipsen: aus Sprachkontext (Antwortellipse: „Nur in meiner Freizeit!“; Nachfrageellipse: „Und morgen?“). Situative Ellipsen: aus aktueller Situation („Komme gleich!“).',
          },
          {
            id: 'ling-10-b2-l2',
            title: 'Helmig (1972): Fünftklässler mündlich vs. schriftlich',
            detail:
              'Mündlich: Reihung mit «und dann», Denkpausen («eh»), Selbstreparaturen, saloppe Verkürzungen («ham wer»), viel mehr Text. Schriftlich: knapper, variierende Satzanfänge, Satzgefüge (Unterordnung), explizite Bezüge.',
          },
        ],
      },
      {
        id: 'ling-10-b3',
        title: '3. Koch & Oesterreicher: Medial vs. Konzeptionell & Bildungssprache',
        summary:
          'Die 2x2-Matrix trennt den Kanal (medial) von der sprachlichen Machart (konzeptionell).',
        curiosityHook:
          'Wohin gehören die Nachrichten, die zwei Mädchen während eines NMG-Tests heimlich per SMS austauschen?',
        children: [
          {
            id: 'ling-10-b3-l1',
            title: 'Die 4 Felder (Schulbeispiele)',
            detail:
              'Medial mündlich + konzeptionell mündlich: Streit auf Pausenhof. Medial mündlich + konzeptionell schriftlich: wissenschaftlicher Vortrag / Tagesschau. Medial schriftlich + konzeptionell mündlich: Verliebten-SMS an Freundin. Medial schriftlich + konzeptionell schriftlich: Sachtext „Wasser“.',
          },
          {
            id: 'ling-10-b3-l2',
            title: 'Bildungssprache als Schlüssel für Schulerfolg',
            detail:
              'Hohe Informationsdichte, komplexe Satzgefüge, Fach-/Bildungswörter, wenig Kontext-Redundanz. Wer Bildungssprache nicht versteht, scheitert oft schon am Lesen der Mathematikaufgabe – und kann sein Wissen in Prüfungen nicht zeigen.',
          },
        ],
      },
    ],
    lernziele: [
      'Oralität/Literalität sowie verbale, paraverbale und nonverbale Kommunikationsmittel abgrenzen',
      'Prototypische Unterschiede zwischen gesprochener und geschriebener Sprache (inkl. zerdehnter Kommunikation) nennen',
      'Syntaktische (Antwort-/Nachfrage-) und situative Ellipsen erkennen und funktional bewerten',
      'Mediale und konzeptionelle Mündlichkeit/Schriftlichkeit (Koch & Oesterreicher) auf Schulbeispiele anwenden',
      'Bedeutung der Bildungssprache für alle Schulfächer begründen',
    ],
    curveballs: [
      {
        id: 'cb-10-1',
        topicId: 'ling-10',
        question:
          'Ein Schüler schreibt als Antwort auf die Frage „Was macht eine Kuh mit einem Lasso?“ nur: „Seiltanzen“. Ist das eine fehlerhafte, unvollständige Äusserung?',
        trapHint: 'Unterscheide strukturell vs. funktional (und achte auf die Verbform!).',
        idealAnswer:
          'Nein! Ellipsen sind nur in struktureller Hinsicht unvollständig; funktional sind sie völlig vollständig, weil das Fehlende («Was sie macht, ist…») im Sprachkontext rekonstruiert wird. Es handelt sich um eine syntaktische Antwortellipse – bemerkenswert ist, dass auf eine Präsens-Frage hier ein Infinitiv folgt.',
        difficulty: 'tricky',
      },
      {
        id: 'cb-10-2',
        topicId: 'ling-10',
        question:
          'Warum rechnen wir „Lachen“, „Seufzen“ und „Sprechtempo“ zu den PARAVERBALEN Mitteln und nicht zu den nonverbalen?',
        trapHint: 'Wie werden paraverbale Signale produziert und wahrgenommen (griech. pará)?',
        idealAnswer:
          'Paraverbale Mittel entstehen wie die gesprochene Sprache mit den Artikulationsorganen (Stimme/Laut) und werden auditiv wahrgenommen. Nonverbale Mittel (Mimik, Gestik, Blickkontakt) sind dagegen nicht-lautlich und werden visuell aufgenommen.',
        difficulty: 'fies',
      },
      {
        id: 'cb-10-3',
        topicId: 'ling-10',
        question:
          'Eine Schülerin hält ein frei abgelesenes Referat, das wie ein Lehrbuch klingt. Ein anderer schreibt seiner besten Freundin eine Sprachnachricht vs. WhatsApp voller Emojis und Satzabbrüche. Ordne beides nach Koch & Oesterreicher ein!',
        trapHint: 'Frage getrennt nach Medium (Schall vs. Schrift) und Konzeption (Nähe vs. Distanz).',
        idealAnswer:
          'Das Referat ist medial mündlich (gesprochen), aber konzeptionell schriftlich (geplant, komplex, situationsentbunden). Die WhatsApp ist medial schriftlich (getippt), aber konzeptionell mündlich (Nähe, Ellipsen, situativ).',
        difficulty: 'tricky',
      },
    ],
    bossQuestions: [
      {
        id: 'bq-10-1',
        topicId: 'ling-10',
        prompt: 'Was bedeutet Ehlichs Begriff der „zerdehnten Kommunikation“ für geschriebene Sprache?',
        options: [
          'Dass man beim Vorlesen Vokale besonders lang zieht.',
          'Dass Produktion und Rezeption zeitlich und räumlich entkoppelt sind.',
          'Dass Kinder beim Schreiben mehr Zeit brauchen als beim Sprechen.',
          'Dass Sätze durch Einschübe möglichst lang gemacht werden.',
        ],
        correctIndex: 1,
        explanation: 'Zerdehnt = Verständigung über Raum und Zeit hinweg; Schreiber und Leser sind nicht am selben Ort zur selben Zeit.',
      },
      {
        id: 'bq-10-2',
        topicId: 'ling-10',
        prompt: 'Welcher Kommunikationsanteil gehört zu den paraverbalen Mitteln?',
        options: ['Mimik', 'Blickverhalten', 'Stimmhöhe und Sprechtempo', 'Wortwahl'],
        correctIndex: 2,
        explanation: 'Wortwahl = verbal; Mimik/Blick = nonverbal; Stimmhöhe, Tonfall, Tempo, Räuspern = paraverbal.',
      },
      {
        id: 'bq-10-3',
        topicId: 'ling-10',
        prompt: 'Welche Aussage zur geschriebenen Version der Helmig-Erzählung (5. Klasse) stimmt?',
        options: [
          'Sie enthält mehr Füllwörter wie «eh» und «und dann».',
          'Sie ist deutlich länger als die mündliche Version.',
          'Sie nutzt Satzgefüge (Unterordnung) und stärker variierende Satzanfänge bei viel weniger Text.',
          'Sie verzichtet völlig auf Nebensätze.',
        ],
        correctIndex: 2,
        explanation: 'Lösung Aufgabenblatt Aufg. 1: Geschriebene Fassung ist kürzer, variiert Satzanfänge und baut Satzgefüge mit Nebensätzen.',
      },
    ],
    teddyPrompts: [
      {
        id: 'tp-10-1',
        title: 'Medial vs. Konzeptionell & warum Bildungssprache entscheidend ist',
        scenario:
          'Teddy denkt: „Alles was man spricht, ist mündlich, und alles was auf Papier steht, ist schriftlich – Punkt.“ Zeige ihm Koch & Oesterreicher und warum Kinder für Matheaufgaben Bildungssprache brauchen!',
        keyConcepts: ['verbal / paraverbal / nonverbal', 'zerdehnte Kommunikation', 'medial vs. konzeptionell', 'Ellipsen & Bildungssprache'],
      },
    ],
    primitives: [
      { id: 'pr-10-1', term: 'Medial vs. Konzeptionell', definition: 'Kanal (gesprochen/geschrieben) vs. sprachlicher Stil (Nähe/Distanz).', example: 'Chat = medial schriftlich, konzeptionell mündlich.' },
      { id: 'pr-10-2', term: 'Paraverbal vs. Nonverbal', definition: 'Stimmliche Begleitsignale (auditiv) vs. Körpersprache/Blick (visuell).', example: 'Tonfall vs. Gestik.' },
      { id: 'pr-10-3', term: 'Ellipse', definition: 'Strukturell unvollständige, aber funktional vollständige Äusserung.', example: 'Antwortellipse: „Und morgen?“ – „Gerne!“' },
    ],
  },

  {
    id: 'ling-11',
    subjectId: 'ph-nms',
    number: 11,
    title: 'Gespräche & Texte',
    subtitle: 'Turns, Kohärenz, Kohäsion & Textmuster',
    regionName: 'Krone der Diskurswelt',
    coords: { x: 800, y: 650 },
    connections: ['ling-05', 'ling-07', 'ling-10'],
    bigPicture:
      'Auf der höchsten Ebene der Sprache verbinden sich Sätze zu Gesprächen (interaktiv, mündlich, Zug um Zug) und Texten (monologisch, schriftlich, „Gewebe“ aus Sätzen). Während Kohärenz den gedanklichen Sinnzusammenhang bezeichnet, liefert die Kohäsion die sprachlichen Wegweiser dafür.',
    whyItMatters:
      'Hier verbindet sich die gesamte Linguistik mit deiner Unterrichtspraxis für Sprechen, Lesen und Schreiben: Wie baust du echte Sprechanlässe im Klassenrat (statt 80 % Lehrperson-Redeanteil)? Und woran erkennst du, warum ein Kindertext zwar lokal logisch klingt, aber keinen roten Faden (globale Kohärenz) hat?',
    sourceFiles: [
      '11 Linguistik Gespräche.und.Texte_FOLIEN.pdf',
      '11 LEHRTEXT_Texte.pdf',
      '11 DOSSIER_Impulse.Gesprächskompetenz.pdf',
      '11 DOSSIER_Impulse.Schreibkompetenz.pdf',
    ],
    boneStructure: [
      {
        id: 'ling-11-b1',
        title: '1. Gespräche: Turns, Muster & Gesprächskompetenz',
        summary:
          'Gespräche sind interaktiv und gemeinsam konstruiert – gesteuert über Gesprächsschritte (Turns) und thematische Muster.',
        curiosityHook:
          'Warum reicht es nicht, im Unterricht „Lehrerfragen“ zu stellen, um echte Gesprächskompetenz zu fördern?',
        children: [
          {
            id: 'ling-11-b1-l1',
            title: 'Gesprächsstruktur & Becker-Mrotzek',
            detail:
              'Grundeinheit: Turn (Gesprächsschritt) mit Übergabepunkt & Zuhöraktivitäten. Gesprächskompetenz umfasst basale Fähigkeiten (Wortschatz/Syntax) UND diskursive Fähigkeiten (Sprechhandlungsziele erkennen/verfolgen).',
          },
          {
            id: 'ling-11-b1-l2',
            title: '4 Muster thematischer Entfaltung (Brinker) & Klassenrat',
            detail:
              'Deskriptiv (Beschreiben), Narrativ (Erzählen), Explikativ (Erklären), Argumentativ (Begründen). Im Unterricht braucht es „echte“ schüleraktivierende Sprechanlässe (z.B. Klassenrat, DO-FINE Erzählförderung), um den hohen Redeanteil der Lehrperson zu senken.',
          },
        ],
      },
      {
        id: 'ling-11-b2',
        title: '2. Textkohärenz (Sinn) vs. Textkohäsion (Sprachliche Mittel)',
        summary:
          '„Text“ kommt von lat. texere („weben“). Kohärenz ist im Kopf (Sinn), Kohäsion steht auf dem Papier (Signale).',
        curiosityHook:
          'Warum versteht man „Hans kommt nicht. Er ist krank.“ ohne „weil“ – aber bei „Anna kommt. Sie ist krank.“ braucht man zwingend ein „obwohl“?',
        children: [
          {
            id: 'ling-11-b2-l1',
            title: 'Lokale vs. globale Kohärenz',
            detail:
              'Lokal: Verknüpfung benachbarter Sätze (Koreferenz auf denselben Referenten + semantische Relationen wie Grund/Folge). Global: Gesamtzusammenhang/Makrostruktur. Der Hamburger-Mount-Everest-Text (Text 2b) ist lokal kohärent, aber global INKOHÄRENT!',
          },
          {
            id: 'ling-11-b2-l2',
            title: '2 Arten von Kohäsionsmitteln',
            detail:
              '1. Verweismittel (Wiederaufnahme): Pronomen (er, die), definiter Artikel (ein Auto → der Wagen), Relativpronomen, Adverbien (Berlin → dort), syntaktische Ellipsen. 2. Verknüpfungsmittel: Konjunktionen (denn, obwohl, damit), Anschlussadverbien (deswegen, trotzdem). Dazu textstrukturierende Mittel (Titel, Absätze, „im Folgenden“).',
          },
        ],
      },
      {
        id: 'ling-11-b3',
        title: '3. Textsorten, Textmuster, Lesen & Schreibprozess',
        summary:
          'Textmuster sind ideale Baupläne im Kopf, Textsorten konkrete Texte – und Schreiben gliedert sich in vier didaktische Phasen.',
        curiosityHook:
          'Welche zwei Fähigkeiten aus dem mündlichen Alter sind das stärkste „Sprungbrett“ für spätere Schreibqualität?',
        children: [
          {
            id: 'ling-11-b3-l1',
            title: 'Textfunktionen, Textmuster & Lesekompetenz',
            detail:
              'Fiktional (Epik/Lyrik/Dramatik) vs. Gebrauchstexte (Informations-, Appell-, Kontakt-, Deklarations-, Obligationstexte). Lesekompetenz verbindet hierarchieniedrige Prozesse (Dekodieren/Flüssigkeit) mit hierarchiehohen (globale Kohärenz bilden).',
          },
          {
            id: 'ling-11-b3-l2',
            title: '4 Schreibphasen (Dossier Schreibkompetenz)',
            detail:
              'A. Texte planen → B. Texte formulieren → C. Texte inhaltlich überarbeiten → D. Texte sprachformal überarbeiten. Mündlicher Wortschatz und Erzählfähigkeit sind das Sprungbrett in die Schriftlichkeit.',
          },
        ],
      },
    ],
    lernziele: [
      'Begriffe «Gespräch» und «Text» sowie Turn und Gesprächskompetenz (basale vs. diskursive Fähigkeiten) erklären',
      'Die 4 Muster thematischer Entfaltung nach Brinker nennen und unterscheiden',
      'Lokale vs. globale Kohärenz von Textkohäsion sauber abgrenzen',
      'Kohäsionsmittel in Verweismittel (Wiederaufnahme) und Verknüpfungsmittel klassifizieren und analysieren',
      'Textsorte vs. Textmuster unterscheiden sowie hierarchieniedrige vs. -hohe Leseprozesse benennen',
    ],
    curveballs: [
      {
        id: 'cb-11-1',
        topicId: 'ling-11',
        question:
          'Vergleiche: (1) „Hans kommt nicht. Er ist krank.“ vs. (2) „Anna kommt. Sie ist krank.“ Warum funktioniert (1) ohne Konjunktion, während (2) irritiert, bis man „obwohl“ einfügt?',
        trapHint: 'Welche logische Relation ergänzt unser Weltwissen automatisch – und welche muss an der Textoberfläche markiert werden?',
        idealAnswer:
          'Kausale Relationen (Grund/Folge) erschliessen Leser spontan über ihr Weltwissen aus dem Sinnzusammenhang (implizite Kohärenz). Konzessive Relationen (Gegengrund/Einschränkung wie «obwohl») widersprechen der Erwartung und müssen daher durch ein Verknüpfungsmittel (Kohäsionsmittel) explizit gemacht werden.',
        difficulty: 'boss',
      },
      {
        id: 'cb-11-2',
        topicId: 'ling-11',
        question:
          'Analysiere folgenden Mini-Text: „Julian holte die Picknicksachen aus dem Auto. Die Apfelschorle war warm.“ Welcher Kohärenz-Typ verbindet beide Sätze?',
        trapHint: 'Ist «Apfelschorle» genau dasselbe Ding wie «Picknicksachen», oder ein Teil davon?',
        idealAnswer:
          'Aus Aufgabe 1 Lösung: Es liegt eine partielle (teilweise) Koreferenz vor – unser Weltwissen ordnet die Apfelschorle als Teilmenge der Picknicksachen ein.',
        difficulty: 'fies',
      },
      {
        id: 'cb-11-3',
        topicId: 'ling-11',
        question:
          'Ein kurzer Text springt von einer Freundin in Hamburg → Bibliotheken in Hamburg → Jungen gehen ins Schwimmbad → Berge im Sommer → Mount Everest. Was hat dieser Text, und was fehlt ihm?',
        trapHint: 'Prüfe lokale vs. globale Kohärenz!',
        idealAnswer:
          'Der Text besitzt lokale Kohärenz (jeder Satz knüpft an ein Element des vorherigen Satzes an), aber KEINE globale Kohärenz (keine Makrostruktur, kein gemeinsames Gesamtthema).',
        difficulty: 'tricky',
      },
    ],
    bossQuestions: [
      {
        id: 'bq-11-1',
        topicId: 'ling-11',
        prompt: 'Welcher Unterschied besteht zwischen Kohärenz und Kohäsion?',
        options: [
          'Kohärenz ist nur mündlich, Kohäsion nur schriftlich.',
          'Kohärenz bezeichnet den inhaltlichen Sinnzusammenhang; Kohäsion sind die sprachlichen Mittel, die ihn an der Oberfläche signalisieren.',
          'Kohäsion bezieht sich immer auf globale Texte, Kohärenz nur auf einzelne Wörter.',
          'Beide Begriffe sind totale Synonyme.',
        ],
        correctIndex: 1,
        explanation: 'Lehrtext Texte: Kohärenz = semantisch-inhaltlicher Zusammenhang; Kohäsion = explizite sprachliche Verweis- und Verknüpfungsmittel.',
      },
      {
        id: 'bq-11-2',
        topicId: 'ling-11',
        prompt: 'Welche zwei Untergruppen bilden die Kohäsionsmittel?',
        options: [
          'Verweismittel (z.B. Pronomen, Ellipse) und Verknüpfungsmittel (z.B. Konjunktionen, deswegen)',
          'Konsonanten und Vokale',
          'Nomen und Adjektive',
          'Deskriptive und narrative Texte',
        ],
        correctIndex: 0,
        explanation: 'Lehrtext S. 2–3: Verweismittel (Referenz/Wiederaufnahme) und Verknüpfungsmittel (Relation zwischen Sätzen).',
      },
      {
        id: 'bq-11-3',
        topicId: 'ling-11',
        prompt: 'Welche der vier Grundformen thematischer Entfaltung nach Brinker passt typischerweise zu einem Lehrbuchkapitel, das Ursache-Wirkung ableitet?',
        options: ['narrativ', 'explikativ', 'obligatorisch', 'phonologisch'],
        correctIndex: 1,
        explanation: 'Brinker unterscheidet deskriptiv (beschreibend), narrativ (erzählend), explikativ (erklärend/ableitend) und argumentativ (begründend).',
      },
    ],
    teddyPrompts: [
      {
        id: 'tp-11-1',
        title: 'Warum ein Text ein „Gewebe“ ist: Kohärenz vs. Kohäsion',
        scenario:
          'Teddy hat den verrückten Hamburg-Mount-Everest-Text gelesen und sagt: „Irgendwie passt doch jeder Satz zum nächsten – warum fühlt sich das trotzdem nicht wie ein richtiger Text an?“',
        keyConcepts: ['Gespräch (Turn) vs. Text (zerdehnt)', 'lokale vs. globale Kohärenz', 'Verweis- vs. Verknüpfungsmittel', '4 Entfaltungsmuster (Brinker)'],
      },
    ],
    primitives: [
      { id: 'pr-11-1', term: 'Kohärenz vs. Kohäsion', definition: 'Inhaltlicher Sinnzusammenhang (im Kopf) vs. sprachliche Signale auf der Textoberfläche.', example: 'Kausalität (implizit) vs. «denn» (Kohäsionsmittel).' },
      { id: 'pr-11-2', term: 'Turn (Gesprächsschritt)', definition: 'Grundeinheit des Gesprächs bis zum Sprecherwechsel.', example: 'Besteht aus Äusserungseinheiten + Übergabepunkt.' },
      { id: 'pr-11-3', term: '4 Entfaltungsmuster (Brinker)', definition: 'Deskriptiv, narrativ, explikativ, argumentativ.', example: 'Nachricht (deskriptiv) vs. Lehrbuch (explikativ).' },
    ],
  },
];
