# LernAtlas (PH NMS Cockpit) – Übergabe & Weiterarbeit

> **Start-Hinweis für den nächsten Chat:**
> Lies zuerst `G:\Meine Ablage\Lernressourcen\Lerncockpit\WEITERMACHEN.md`. Dort steht der aktuelle Stand, wie das Projekt gebaut wird und wo wir direkt weiterfahren.

---

## 1. Projekt-Setup & wichtige Regeln

- **Projektordner:** `G:\Meine Ablage\Lernressourcen\Lerncockpit`
- **Tech-Stack:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, `@google/genai` (`gemini-4-hydrogen` für Text/Parsing, `gemini-4-live` für den Audio-Coach), Persistenz über `localStorage` (`lernatlas_v1_state`).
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
5. **Gemini Live Audio-Coach & UI-Integration:**
   - `src/services/geminiLiveService.ts` & `src/components/VoiceCoachModal.tsx` kennen das heutige Datum sowie alle offenen Prüfungen und Pendenzen, haben den neuen Fokus-Modus **`Prüfungen & Pendenzen`** und können per Tool-Call (`add_pendenz`, `complete_pendenz`) Aufgaben per Sprache erfassen und abhaken.
   - `NavigationRail.tsx` (neuer Tab **Prüfungen & Pendenzen** mit Zähler-Badge), `DailyCompass.tsx` (Übersicht „Nächste Prüfungen & Pendenzen“ mit 1-Klick-Abhaken), `PrimitivesForge.tsx` & `BookLibrary.tsx` (reagieren auf direkte Ziel-IDs von Ollie) und `App.tsx` sind vollständig verdrahtet.
   - Production-Build (`Build-Lerncockpit.ps1`) wurde erfolgreich ausgeführt; `dist/` ist aktuell.

6. **GitHub Pages Publishing & Automatischer Google Drive Sync (Stand 11.12.2026, live):**
   - **GitHub Pages:** Relative Pfade (`base: './'` in `vite.config.ts`, `index.html`, `manifest.webmanifest`), GitHub Actions Workflow (`.github/workflows/deploy.yml`) und `Publish-Lerncockpit.ps1` (lokales Git-Arbeitsverzeichnis in `%LOCALAPPDATA%\LernAtlas-git` ohne `.git` auf Google Drive).
   - **Live-Deployment:** Repository `https://github.com/Slimerancherfan1/lernatlas` angelegt, gepusht, GitHub Pages aktiviert und Workflow #2 (Commit `0466117`) erfolgreich auf `https://slimerancherfan1.github.io/lernatlas/` deployed (HTTP 200 verifiziert).
   - **Google Drive OAuth Auto-Sync (`src/services/googleDriveSync.ts`, `src/store/useLearningStore.ts`, `src/components/TopHud.tsx`, `src/components/SettingsModal.tsx`, `src/App.tsx`):**
     - Synchronisiert den gesamten Zustand (`lernatlas-sync.json` via Drive API v3, Scope `drive.file`, optional inkl. Gemini API-Key) automatisch 2,5 Sekunden nach Änderungen sowie beim Öffnen / Tab-Wechsel.
     - Konfliktsicher durch `updatedAt`-Zeitstempel (`src/types/learning.ts`, `src/data/starterData.ts`: frisches Gerät startet mit `1970-01-01T00:00:00.000Z` und überschreibt bestehenden Drive-Stand nicht).
     - Status-Button direkt in `TopHud.tsx` (inkl. 1-Klick-Neuverbinden), Einrichtung inkl. OAuth-Anleitung und 1-Klick-Setup-Link fürs Handy (`?gdrive_client_id=...`) in `SettingsModal.tsx` unter **Google Drive & Backup**.

---

## 3. Nächste Schritte (Wo wir direkt weiterfahren)

1. **Google Drive Auto-Sync & Gemini API-Key in der Live-App verbinden (offen):**
   - Öffne `https://slimerancherfan1.github.io/lernatlas/` → **Setup & Fächer → Google Drive & Backup**.
   - In der Google Cloud Console bei deiner OAuth-Client-ID (Webanwendung, Google Drive API aktiviert) unter **Autorisierte JavaScript-Quellen** eintragen:
     - `https://slimerancherfan1.github.io`
     - *(optional zusätzlich `http://localhost:5173` für lokale Tests)*
   - Client-ID in der App einfügen und **Mit Google Drive verbinden** klicken; danach **Setup-Link fürs Handy kopieren**, am Smartphone öffnen und dort ebenfalls verbinden.
   - Unter **Setup & Fächer → Gemini API-Key** deinen Gemini API-Key eintragen (wird mit aktiviertem Sync-Haken automatisch per Google Drive zwischen PC und Handy geteilt).
2. **Echte Studien-Termine eintragen & testen:**
   - Die 4 Starter-Pendenzen im Tab **Prüfungen & Pendenzen** durch deine echten Prüfungen, benoteten Vorträge, Gruppenarbeiten und Abgaben ersetzen (gerne direkt per Mikrofon reinsprechen) und mit **Fynn** durchklicken.
3. **Weitere Fächer neben Linguistik anlegen:**
   - Über **+ Fach** weitere PH-Module importieren und mit deinen Prüfungen/Pendenzen verknüpfen, damit **Fynn** fächerübergreifend priorisiert.
4. **Optionale Ausbau-Ideen für später:**
   - Wiederkehrende Pendenzen (z. B. wöchentliche Seminar-Vorbereitung) und Kalender-Export (`.ics`).
