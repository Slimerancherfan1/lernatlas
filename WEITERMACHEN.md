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
- **Git & Hosting-Setup (GitHub Pages):**
  - `vite.config.ts` nutzt `base: './'`, sodass alle Assets relativ geladen werden (`index.html`, `manifest.webmanifest`).
  - `.github/workflows/deploy.yml` baut bei jedem Push auf `main` automatisch `dist/` und veröffentlicht auf **GitHub Pages**.
  - `Publish-Lerncockpit.ps1` spiegelt das Projekt nach `%LOCALAPPDATA%\LernAtlas-git` (damit `.git` **nicht** auf Google Drive `G:\` liegt), baut mit `Build-Lerncockpit.ps1`, committet und pusht nach `origin/main`.
    ```powershell
    powershell -ExecutionPolicy Bypass -File "G:\Meine Ablage\Lernressourcen\Lerncockpit\Publish-Lerncockpit.ps1" -RepoUrl "https://github.com/<USER>/<REPO>.git"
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

6. **GitHub Pages Publishing & Automatischer Google Drive Sync:**
   - **GitHub Pages:** Relative Pfade (`base: './'`), GitHub Actions Workflow (`.github/workflows/deploy.yml`) und `Publish-Lerncockpit.ps1` (lokales Git-Arbeitsverzeichnis in `%LOCALAPPDATA%\LernAtlas-git` ohne `.git` auf Google Drive).
   - **Google Drive OAuth Auto-Sync (`src/services/googleDriveSync.ts` & `src/store/useLearningStore.ts`):**
     - Synchronisiert den gesamten Zustand (`lernatlas-sync.json` via Drive API v3, Scope `drive.file`, optional inkl. Gemini API-Key) automatisch 2,5 Sekunden nach Änderungen sowie beim Öffnen / Tab-Wechsel.
     - Konfliktsicher durch `updatedAt`-Zeitstempel (frisches Gerät startet mit `1970-01-01` und überschreibt bestehenden Drive-Stand nicht).
     - Status-Button direkt in `TopHud.tsx`, Einrichtung inkl. OAuth-Anleitung und 1-Klick-Setup-Link fürs Handy (`?gdrive_client_id=...`) in `SettingsModal.tsx` unter **Google Drive & Backup**.

---

## 3. Nächste Schritte (Wo wir direkt weiterfahren)

1. **Auf GitHub pushen & GitHub Pages aktivieren:**
   - Auf GitHub ein neues leeres Repository (z. B. `lernatlas`) anlegen.
   - `Publish-Lerncockpit.ps1 -RepoUrl "https://github.com/<DEIN-NAME>/lernatlas.git"` ausführen.
   - Auf GitHub unter **Settings → Pages → Source** auf **GitHub Actions** stellen. Danach ist die App per HTTPS unterwegs erreichbar.
2. **Google Drive Auto-Sync & Gemini API-Key verbinden:**
   - Unter **Setup & Fächer → Google Drive & Backup** deine Google OAuth Client-ID eintragen (dabei die GitHub-Pages-Origin `https://<DEIN-NAME>.github.io` in der Google Cloud Console als autorisierte JavaScript-Quelle hinterlegen) und **Mit Google Drive verbinden** klicken.
   - Unter **Setup & Fächer → Gemini API-Key** deinen API-Key einfügen (wird auf Wunsch direkt per Drive zwischen PC und Handy mitgesynct).
3. **Echte Studien-Termine eintragen & testen:**
   - Die 4 Starter-Pendenzen im Tab **Prüfungen & Pendenzen** durch deine echten Prüfungen, benoteten Vorträge, Gruppenarbeiten und Abgaben ersetzen (gerne direkt per Mikrofon reinsprechen) und mit **Fynn** durchklicken.
4. **Weitere Fächer neben Linguistik anlegen:**
   - Über **+ Fach** weitere PH-Module importieren und mit deinen Prüfungen/Pendenzen verknüpfen, damit **Fynn** fächerübergreifend priorisiert.
5. **Optionale Ausbau-Ideen für später:**
   - Wiederkehrende Pendenzen (z. B. wöchentliche Seminar-Vorbereitung) und Kalender-Export (`.ics`).
