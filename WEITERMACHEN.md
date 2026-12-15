# LernAtlas (PH NMS Cockpit) – Übergabe & Weiterarbeit

> **Start-Hinweis für den nächsten Chat:**
> Lies zuerst `G:\Meine Ablage\Lernressourcen\Lerncockpit\WEITERMACHEN.md`. Dort steht der aktuelle Stand, wie das Projekt gebaut wird und wo wir direkt weiterfahren.

---

## 1. Projekt-Setup & wichtige Regeln

- **Projektordner:** `G:\Meine Ablage\Lernressourcen\Lerncockpit`
- **Tech-Stack:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4 (komplett ohne kostenpflichtige/limitierte Gemini-API — stattdessen Zero-API Bridge zu **Gemini-Chat / Gemini Live / eigenes Gem** und **Gemini Notebook** + Google Drive Auto-Sync), Persistenz über `localStorage` (`lernatlas_v1_state`).
- **Build-Regel (WICHTIG):**
  - `node_modules` liegt bewusst **nicht** auf Google Drive (`G:\`), sondern lokal unter `%LOCALAPPDATA%\LernAtlas-build`, damit Google Drive nicht tausende Dateien synchronisiert.
  - **Immer** über das PowerShell-Skript bauen (niemals `npm install` direkt auf `G:\`):
    ```powershell
    powershell -ExecutionPolicy Bypass -File "G:\Meine Ablage\Lernressourcen\Lerncockpit\Build-Lerncockpit.ps1"
    ```
  - Das Skript spiegelt den Code nach `%LOCALAPPDATA%\LernAtlas-build`, führt `tsc -b && vite build` aus und kopiert das fertige `dist/`-Verzeichnis zurück nach `G:\Meine Ablage\Lernressourcen\Lerncockpit\dist`.
- **Lokal starten / Website ansehen:**
  - `Start-Lerncockpit.bat` (bzw. `node server.mjs`) liefert den Ordner `dist/` direkt unter `http://localhost:5173` aus.
  - Nach jedem `Build-Lerncockpit.ps1`-Lauf genügt im Browser ein Reload (`F5`), um die neueste Version zu sehen.
- **Git & Hosting-Setup (GitHub Pages — LIVE):**
  - **Live-URL (HTTPS):** `https://slimerancherfan1.github.io/lernatlas/`
  - **GitHub-Repository:** `https://github.com/Slimerancherfan1/lernatlas` (Owner: `Slimerancherfan1`, Repo: `lernatlas`, Public, Branch `main`)
  - **GitHub Pages & Actions:** Source steht auf **GitHub Actions**. `.github/workflows/deploy.yml` (*Deploy LernAtlas to GitHub Pages*) baut bei jedem Push auf `main` automatisch `dist/` und deployt auf GitHub Pages (verifiziert erfolgreich auf Commit `0466117`).
  - `vite.config.ts` nutzt `base: './'`, sodass alle Assets relativ geladen werden (`index.html`, `manifest.webmanifest`).
  - `Publish-Lerncockpit.ps1` spiegelt das Projekt nach `%LOCALAPPDATA%\LernAtlas-git` (damit `.git` **nicht** auf Google Drive `G:\` liegt), baut mit `Build-Lerncockpit.ps1`, committet und pusht auf `origin/main` (wählt bei gesetztem `$env:GIT_SSL_CAINFO` automatisch `http.sslbackend=openssl`). Da `origin` bereits eingerichtet ist, reicht für künftige Updates:
    ```powershell
    powershell -ExecutionPolicy Bypass -File "G:\Meine Ablage\Lernressourcen\Lerncockpit\Publish-Lerncockpit.ps1"
    ```

---

## 2. Was bisher umgesetzt wurde (Stand 11.12.2026)

### Kern-Cockpit (Basis)
- **Weltkarte & Themen-Explorer (`WorldMap.tsx`, `TopicExplorer.tsx`):** 11 Linguistik-Themen (PH NMS Deutsch, `src/data/linguistikData.ts`) mit „Bone Structure“-Mindmap, persönlichen Ästen/Notizen, Lernzielen und Spaced-Repetition-Verfallsstatus (`spacedRepetition.ts`).
- **Lern-Modi:**
  - **Teddybär-Coach (`TeddyCoach.tsx`):** Feynman-Erklärmodus mit KI-Rückfragen.
  - **Curveball-Arena (`CurveballArena.tsx`):** Knifflige Transferfragen & eigene Curveballs.
  - **Boss-Fight (`BossFight.tsx`):** Multiple-Choice-Prüfungssimulation & Trophäen.
  - **Bibelverse (`PrimitivesForge.tsx`):** Chunking, Lückentext, Anfangsbuchstaben & freier Abruf mit SM-2-Wiederholung.
  - **Bücher & Notizen (`BookLibrary.tsx`):** Kern-Facts, Quiz-Modus & Obsidian-Markdown-Import/Export (`obsidian.ts`).
- **Gamification & Extras:** XP, Level, Tages-Streak, Tages-Quests, Web-Audio-Soundeffekte (`sounds.ts`), Setup für eigene Fächer aus Notizen & JSON-Backup (`SettingsModal.tsx`).

### Neu umgesetzt (11.12.2026): Prüfungen, Pendenzen & Tier-Begleiter
1. **Datenmodell & Starter-Daten (`src/types/learning.ts`, `src/data/starterData.ts`, `src/store/useLearningStore.ts`):**
   - Neuer View `'deadlines'` sowie `PendenzItem` mit Kategorie (`'exam'` für Prüfungen, benotete Vorträge & Leistungsnachweise; `'task'` für Abgaben, Gruppenarbeiten, unbenotete Vorträge, Vorbereitungen).
   - Felder für Fälligkeitsdatum (`dueDate`), optionale Uhrzeit (`dueTime`), geschätzten Zeitbedarf in Minuten (`estimatedMinutes`), verknüpftes Fach/Thema, Notizen, abhakbare Teilschritte (`subtasks`) und Status (`'todo' | 'in_progress' | 'done'`).
   - 4 editierbare Starter-Einträge (`buildStarterPendenzen`) inkl. automatischer Migration bestehender `localStorage`-Stände und Backups.
2. **Deadlines- & Pendenzen-Hub (`src/components/DeadlinesHub.tsx`):**
   - **Prüfungs- & Benotungs-Radar:** Chronologische Übersicht über alle Prüfungen & benoteten Vorträge inkl. Cluster-Warnung bei eng aufeinanderliegenden Terminen.
   - **Spracheingabe („Pendenz reinsprechen“):** Web-Speech-Diktat (`de-CH` in `src/utils/speechInput.ts`) mit intelligentem Parsing über `parsePendenzWithGemini` (`src/services/geminiService.ts`) oder Offline-Fallback `parseSpokenPendenzLocal` (`src/utils/companionGuide.ts`).
   - **Aufwand-Presets, Teilschritte & Themen-Sprung:** Schnellauswahl für geschätzten Zeitaufwand, Subtasks und direkter Sprung zum verknüpften Lernstoff.
3. **Zeitaufwand-bewusste Priorisierung (`src/utils/companionGuide.ts`):**
   - `computePendenzPriority` kombiniert Dringlichkeit (Überfällig / Tage bis Deadline), Benotung (`exam`-Bonus), benötigte Vorlaufzeit (`estimatedMinutes`) und bereits gestartete Aufgaben (`in_progress`).
   - `buildStudyQueue` (Studium) und `buildExploreQueue` (Bibelverse & Bücher) berechnen jederzeit den sinnvollsten nächsten Schritt.
4. **Zwei spielerische Tierchen-Buttons (`src/components/CompanionDock.tsx`):**
   - **Fynn der Studien-Fuchs (`Fynn · Nächstes`):** Ein Klick öffnet Fynns Sprechblase und springt direkt zur wichtigsten Pendenz, Prüfung oder fälligen Spaced-Repetition-Lektion. Über **`Anfangen`**, **`Erledigt! & Weiter`** (hakt ab, vergibt XP und springt sofort zum nächsten Punkt) und **`Nächstes`** (oder erneutes Klicken auf Fynn) lässt sich alles per Knopfdruck abarbeiten. Inklusive Schnell-Mikrofon für neue Pendenzen oder *„erledigt“*-Sprachbefehl.
   - **Ollie die Wissens-Eule (`Ollie · Bibel & Buch`):** Zweiter Begleiter-Button abseits der Studium-Pendenzen — hüpft abwechselnd durch fällige Bibelverse und Bücher mit offenen Facts und kann direkt den Audio-Coach im passenden Modus starten.
5. **Zero-API Gemini-Chat / Live & Gemini Notebook Bridge (`src/services/geminiBridge.ts`):**
   - Die direkte Gemini-API (`@google/genai`, API-Key, `geminiService.ts`, `geminiLiveService.ts`) wurde komplett entfernt, damit keine Free-Tier-Limits mehr bremsen.
   - Stattdessen gibt es überall 1-Klick-Buttons (**Briefing kopieren & Gemini öffnen** / **… & Notebook öffnen**), die den aktuellen Lernstand direkt in die Zwischenablage legen und deinen konfigurierten **Gemini-Chat / eigenes Gem** oder dein **Gemini Notebook** (auch pro Fach!) öffnen.
   - **Rückweg ins Cockpit:** In `VoiceCoachModal.tsx` (Schnell-Log + JSON-Import für `"LernAtlas-Export"`), `CurveballArena.tsx` (Curveball-JSON-Import), `BossFight.tsx` (Testfragen-JSON-Import & sofortiger Countdown-Start) und `SettingsModal.tsx` (neues Fach aus JSON-Weltkarte importieren).
6. **GitHub Pages Publishing & Automatischer Google Drive + Lernstand-Doc Sync (live):**
   - **GitHub Pages:** Relative Pfade (`base: './'` in `vite.config.ts`, `index.html`, `manifest.webmanifest`), GitHub Actions Workflow (`.github/workflows/deploy.yml`) und `Publish-Lerncockpit.ps1` (lokales Git-Arbeitsverzeichnis in `%LOCALAPPDATA%\LernAtlas-git` ohne `.git` auf Google Drive).
   - **Live-Deployment:** Repository `https://github.com/Slimerancherfan1/lernatlas`, live auf `https://slimerancherfan1.github.io/lernatlas/`.
   - **Google Drive OAuth Auto-Sync (`src/services/googleDriveSync.ts`, `src/store/useLearningStore.ts`, `src/components/TopHud.tsx`, `src/components/SettingsModal.tsx`, `src/App.tsx`):**
     - Synchronisiert den gesamten Zustand (`lernatlas-sync.json` via Drive API v3, Scopes `drive.file` + `drive.readonly`) automatisch 2,5 Sekunden nach Änderungen sowie beim Öffnen / Tab-Wechsel.
     - **2-Wege-Google-Docs-Brücke (Outbox/Inbox):**
       - **Website → Gemini:** Aktualisiert automatisch **`LernAtlas – Aktueller Lernstand`** (inkl. Lern-Münzen, Lernziel-Indizes `[0]`, `[1]`… und zuletzt gewusster vs. noch offener/wackliger Fragen).
       - **Gemini → Website:** Legt einmalig **`LernAtlas – Gemini Inbox`** an und scannt beim Sync sowohl diese Inbox als auch neu von Gemini erzeugte `LernAtlas-Log`-Google-Docs auf `LERNATLAS_SYNC_LOG_V1`-Blöcke (mit `sessionId`-Deduplizierung).
     - Status-Button direkt in `TopHud.tsx` (inkl. 1-Klick-Neuverbinden), Einrichtung inkl. OAuth-Anleitung, Gemini-Projekt/Gem-Links, fertiger Master-Anweisung (`buildGemSystemInstruction`) und 1-Klick-Setup-Link fürs Handy (`?gdrive_client_id=...`) in `SettingsModal.tsx`.
7. **Neu umgesetzt (12.12.2026): Fragen-Protokoll (Gewusst vs. Offen), Lern-Münzen & Gemini-Projekt-Workflow:**
   - **Pro-Frage-Verlauf (`QuizQuestionRecord`, `GeminiSessionRecord`, `DailyCompass.tsx`, `TopicExplorer.tsx`):** Jede in Gemini gestellte Abfrage-Frage wird als `correct` (✅), `partial` (🟡) oder `missed` (❌) gespeichert, im Kompass und direkt beim jeweiligen Thema angezeigt und lässt sich per 1 Klick (`✓ Verstanden` / `✓ Sitzt jetzt`) abhaken.
   - **Lern-Münzen (`coins` in `UserProfile`, `TopHud.tsx`, Toasts):** Zusätzlich zu XP gibt es jetzt ersammelte Lern-Münzen im HUD (auch für abgefragte Gemini-Fragen und -Sessions).
8. **Neu umgesetzt (12.12.2026, v2): Fair-Economy-Reset, 5-Schritte-Lernablauf, Fynn-Zentrum, klickbare PH-PDFs & Phase 1 Lern-Welt:**
   - **v2 Fair-Economy-Reset & Anti-Farming (`stateVersion: 2`, `useLearningStore.ts`, `workflow.ts`):** Einmalige Migration setzt alte Start-/Klick-XP & Münzen auf `0` zurück. Kein XP/Geld mehr für blosses Anklicken von Themen, Mindmap-Ästen oder Erstellen von Notizen/Pendenzen. Belohnungen gibt es ausschliesslich für echtes Abschliessen/Abhaken (reversibel via `claimedRewardIds`, ausgewogen nach Zeitaufwand und Benotung).
   - **5-Schritte-Lernablauf pro Thema (`STUDY_WORKFLOW_STEPS` in `workflow.ts`, `TopicExplorer.tsx`, `DailyCompass.tsx`):** `1. Pre-Study` → `2. Mindmap` → `3. Seminar & Details` → `4. Mindmap skinnen` (inkl. 1-Klick-Skinning-Prompt für Gemini) → `5. Curveballs & Flashcards` (inkl. Flip-Flashcard-Abfragemodus).
   - **Fynn als präsentes Zentrum (`CompanionDock.tsx`, `DailyCompass.tsx`, `companionGuide.ts`):** Startansicht ist jetzt **`Fynn · Jetzt tun`** (`activeView: 'compass'`). Der grosse Fynn-Button schwebt mittig unten, nimmt Entscheidungen ab und hakt Pendenzen sowie Workflow-Schritte direkt ab.
   - **Klickbare PH-Unterlagen & PDF/ZIP-Server (`server.mjs`, `googleDriveSync.ts`, `TopicExplorer.tsx`):** Alle `sourceFiles` sind direkt anklickbar (gespeicherter Direktlink → lokaler `/api/ph-file`-Server inkl. ZIP-Direktauslieferung aus `../NMS` → Google-Drive-Suche via `findDriveFileByName`), plus eigene Links/Mindmaps pro Thema.
   - **Echte Dezember-Termine & Module (`starterData.ts`):** Enthält neben Deutsch Linguistik die Module **NMG**, **Didaktik** und **Psychologie · Entwicklung & Lernen** sowie die 6 konkreten Abgaben & Vorträge (Spracherwerb-Reflexion morgen 13.12., NMG-PPT/Psychologie/Didaktik am 14.12., NMG-Vortrag & Deutsch-Reflexion am 16.12.).
   - **Phase 1 „Meine Lern-Welt“ (`MyWorld.tsx`, `TopHud.tsx`):** Klick auf die Münzen öffnet die eigene 2D-Lerninsel mit Fynn und 6 freischaltbaren Bauwerken (`WORLD_ITEMS`).
9. **Neu umgesetzt (12.12.2026, v3): Realistischer Prüfungsreife-Tracker, GRINDE-Skinning, Spicker, Klassen, Skilltree-Netz & Meilensteine:**
   - **Prüfungsreife-Tracker & System-Lernplan (`ExamReadinessTracker.tsx`, `src/utils/examReadiness.ts`):** Ehrliche 0–100%-Prüfungsreife-Ampel pro Fach (**Deutsch ohne Spicker**, **Psychologie & Bildungssoziologie mit Spicker-Tracking**, **NMG**, **Didaktik**) inkl. 6-Säulen-Auswertung, Illusion-of-Competence-Warnung, Sicherheitsgefühl (1–5), Auswendig-Check, Curveball-Quote, 5-Punkte-**GRINDE-Skinning** (`Gruppiert`, `Verknüpft/Interconnected`, `Non-verbal/Visuell`, `Directional`, `Emphasized`), verknüpftem **Bosskampf-Verlauf** (inkl. nicht bestandener Versuche) und 4-Phasen-Lernplan mit dauerhafter **Spaced-Repetition & Pre-Study Basis-Routine**.
   - **Neues Fach Bildungssoziologie (`starterData.ts`):** Direkt mit Starter-Themen und Spicker-Setup integriert.
   - **RPG-Klassen, 49-Knoten Skilltree-Netz & 24 Meilensteine (`SkillTreeHub.tsx`, `src/data/rpgSystem.ts`):** 4 Klassen (*Ritter*, *Kämpfer*, *Architekt*, *Chronist*), interaktives SVG-Skilltree-Netz über 6 Zweige (inkl. **Reallife-Meisterschaft**, Boss-Zeitbonus, 50/50-Boss-Joker, Insel-Shop-Rabatt & Münz-/XP-Multiplikatoren) sowie 24 Meilensteine mit Skillpoints & Münzbelohnungen.
10. **Neu umgesetzt (13.12.2026): Real-Life Belohnungs-Shop & Interaktive Überraschungswelt (`RealLifeShop.tsx`, `SurpriseSpotWidget.tsx`, `src/data/realLifeShop.ts`):**
    - **Balancierter Real-Life Shop (ca. 3:1 Lernen zu Freizeit):** 14 alltagsnahe Belohnungen (20/45/90 Min. Gaming-Pässe, Medien-Break, Barista-Pause, Snack, Wunsch-Essen, Power-Nap, Freizeit-Hobby mit ✨-Tausch, Ausschlaf-Joker, Feierabend, kleiner Wunsch-Kauf, halber Lernfrei-Tag, Wundertüte) plus **eigene Real-Life-Belohnungen** mit Live-Lernzeit-Balance-Anzeige und Tages-/Wochen-Limits.
    - **Gutschein-Rucksack & Live-Genuss-Timer (`GameJuiceOverlay.tsx`):** Gekaufte oder gewonnene Belohnungen landen als Gutscheine im Rucksack und lassen sich mit einem schwebenden Countdown-Timer schuldgefühlsfrei einlösen.
    - **Interaktive Überraschungswelt:** Tägliche **Direkt-Belohnungen** (z. B. Workflow-Schritte oder Pendenz erledigen → sofort Gaming-Pass), verdiente **3-Truhen-Auswahl** nach 5 echten Lernaktionen, **Fynns Wander-Markt** mit rotierendem Tages-Deal & Rabatt-Coupons sowie tägliche **versteckte Entdeckungs-Spots** quer durch das Cockpit (`SurpriseSpotWidget.tsx`).
    - **RPG-Verzahnung:** Skilltree-Knoten (*Handy-Bannkreis*, *Bewegungs-Reset*, *Meister des Alltags*, *Insel-Rabatt I*, *Schatz-Kompass*, *Welten-Erbauer*) geben bis zu -10% Real-Life-Shop-Rabatt & +20% Schatz-Glück (max. 20% Gesamtrabatt inkl. Klassen-Perk/Tages-Deal/Coupon); jede Klasse hat einen eigenen Shop-Vorteil; 3 neue Real-Life-/Überraschungs-Achievements.
11. **Neu umgesetzt (15.12.2026, v4): Ökonomie-Rebalance, Next-Level Gamification & Sandboxed Demo-Modus:**
    - **Fair-Economy v4 (`rpgSystem.ts`, `realLifeShop.ts`, `workflow.ts`, `spacedRepetition.ts`, `examReadiness.ts`, `useLearningStore.ts`):** Basis-XP & Münzen um ~40–50% gestrafft (~18–22 M & 60–75 XP pro Fokus-Stunde), steilere Level-Kurve, strenge RPG-Caps (max. +12% globale Münzen, +15% Kategorie-Münzen, +15% globale XP, max. 20% Real-Life-Rabatt), Real-Life- & Insel-Preise auf nachhaltige 3,5:1–4:1 Balance kalibriert.
    - **Anti-Exploit-Fixes:** Exakte Rückbuchung von skalierten XP/Münzen bei Abhaken/Enthaken (`claimedRewardGrants`), Flashcards/Lernziele füllen keine Schatztruhe/Direkt-Quest mehr, Wiederholungs-Dämpfung auch auf Buch-Aktionen, Teddy-Coach verlangt mindestens 1 eigene Erklärung.
    - **Neue Gamification-Features:** **Fokus-Quest / Deep-Work Arena** (`FocusSprintWidget.tsx`, 15/25/45 Min. Sprints), **Tages-Flow-Combo & Kritische Treffer (`⚡ CRIT!`)**, **Wochen-Raid (Weekly Challenge)**, **🛡️ Streak-Schilde** (automatischer Streak-Schutz), **Boss-Combo-Schild** sowie **Fynn-Interaktion** auf der Lern-Insel.
    - **Sandboxed Demo-Modus (`DemoControlBar.tsx`, `demoPresets.ts`):** Über `🧪 Demo` im Header oder `?demo=midgame` startbar — 100% isoliert von echten Daten & Google Drive Sync, mit 3 Szenarien (`Tag 1`, `Woche 2`, `Endspurt`), `+1h Lernen`, `+1 Tag` und **Ökonomie-Check**.

---

## 3. Ausbau-Phasen für die gamifizierte Lern-Welt (Roadmap)

- **Phase 1 (Aktiv):** 2D-Lerninsel & Münz-Ausbau (Lagerfeuer, Fuchsbau, Garten der Stille, Mindmap-Atelier, Ollies Lese-Baumhaus, PH-Wissensbibliothek, Sternwarte, Leuchtturm) durch verdiente Lern-Münzen & ✨ Weisheits-Funken.
- **Phase 2 (Aktiv):** Gefährten-Upgrades & Ausrüstung für Fynn/Ollie/Held, Modul-Trophäen sowie der **Real-Life Belohnungs-Shop & die interaktive Überraschungswelt** (Direkt-Belohnungen, Schatztruhen, Wander-Markt & Geheim-Spots).
- **Phase 3 (Ausbau · Story & Begehbare Welt):** Begehbare 2D-/Isometrie-Insel (mit Fynn & Ollie direkt über die Insel laufen und Gebäude als Lern-Portale betreten) **verknüpft mit einer fortlaufenden Story-Kampagne** — erzählerische Kapitel-Quests rund um Module, Prüfungen und besondere Überraschungs-Events.
- **Phase 4 (Zukunft · Ökosystem & 3D):**
  - **Cross-System Shop- & Coin-Verknüpfung:** Verknüpfung zwischen **LernAtlas** und deinem **Lehrersystem für den Unterricht**, sodass Shop-Coins und Shop-Belohnungen systemübergreifend zusammenspielen und sauber aufeinander abgestimmt sind.
  - **Echtes 3D-Adventure** (z. B. Three.js / React Three Fiber), in dem jedes PH-Modul eine eigene begehbare 3D-Landschaft darstellt.

---

## 4. Nächste Schritte (Wo wir direkt weiterfahren)

1. **Drive-Sync einmalig verbinden/prüfen:** In LernAtlas → **Setup & Fächer → Google Drive & Backup** kurz prüfen, dass Drive auf `Verbunden & synchronisiert` steht (v2-Reset überschreibt automatisch alte v1-Stände auf Drive).
2. **NMG-Vortrag-Datum prüfen:** Falls der NMG-Vortrag doch an einem anderen Tag liegt (aktuell als `2026-12-16` hinterlegt), unter **Prüfungen & Pendenzen** mit 1 Klick anpassen.
3. **Unterlagen direkt verknüpfen:** Bei NMG, Didaktik und Psychologie über **+ Link / Mindmap** in den jeweiligen Themen direkt deine PDFs/PowerPoints/Mindmaps hinterlegen.
4. **Wiederkehrende Pendenzen & Phase 2 der Lern-Welt** bei Bedarf als nächstes angehen.
