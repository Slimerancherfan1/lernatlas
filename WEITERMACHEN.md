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

---

## 3. Nächste Schritte (Wo wir direkt weiterfahren)

1. **Lokalen Build mit `Publish-Lerncockpit.ps1` auf GitHub Pages veröffentlichen (sobald gewünscht).**
2. **Drive-Sync einmalig auf neuen Scope aktualisieren & Gemini-Projekt einrichten:**
   - In LernAtlas → **Setup & Fächer → Google Drive & Backup** einmal auf **Konto wechseln** klicken, damit `drive.readonly` für externe `LernAtlas-Log`-Docs aktiv ist.
   - Im **Gemini-Projekt** (für aktive Sprach-/Kopfhörer-Abfragen) die kopierbare **Master-Anweisung** aus **Setup & Fächer → Gemini & Notebook** einfügen und deinen Google-Drive-Ordner / die Docs verknüpfen (`Gemini Notebook` bleibt parallel für Podcasts & Skript-Deep-Dives).
3. **Echte Studien-Termine eintragen & testen:**
   - Die 4 Starter-Pendenzen im Tab **Prüfungen & Pendenzen** durch deine echten Prüfungen, benoteten Vorträge, Gruppenarbeiten und Abgaben ersetzen (gerne direkt per Mikrofon reinsprechen) und mit **Fynn** durchklicken.
4. **Weitere Fächer neben Linguistik anlegen:**
   - Über **+ Fach** weitere PH-Module importieren und mit deinen Prüfungen/Pendenzen verknüpfen, damit **Fynn** fächerübergreifend priorisiert.
5. **Optionale Ausbau-Ideen für später:**
   - Wiederkehrende Pendenzen (z. B. wöchentliche Seminar-Vorbereitung) und Kalender-Export (`.ics`) und ein Shop/Belohnungen für die ersammelten Lern-Münzen.
