# LernAtlas – Master-Roadmap (RPG-Lern- & Spiel-Cockpit)

> **Gemeinsamer Masterplan:** Diese Datei hält unsere Vision, Design-Referenzen, Balancing- und Technik-Regeln sowie alle 6 Ausbau-Etappen fest. Nach jeder abgeschlossenen Etappe aktualisieren wir hier den Status und haken die erledigten Punkte ab.
> **Sprach-Regel:** Alle Texte in LernAtlas und in der Dokumentation bleiben konsequent in **Schweizer Hochdeutsch** (kein «ß», immer «ss»).

---

## 1. Vision & Stil-Vorgaben

- **Zielgefühl:** LernAtlas soll sich anfühlen wie ein poliertes Indie-RPG auf Steam, das man gleichzeitig im echten Leben zuverlässig fürs Studium, Bibelverse und Alltags-Belohnungen nutzt.
- **Visuelle Referenzen:**
  - **Hollow Knight:** Dunkle, edle Ritter-Atmosphäre, leuchtende Runen-Akzente, ruhige und sehr saubere UI-Elemente, kleine animierte Ritter-Figur.
  - **Hades:** Professionelles Schwarz-Karmesinrot-Gold-Design (optional umschaltbar auf Schwarz-Bernsteingelb), scharfe Rahmen, knackige Hover- und Auspack-Animationen.
  - **Cult of the Lamb & Stardew Valley:** Verbindung aus dunkler Ritter-Ästhetik und lebendiger, wachsender Insel- und Bauernhof-Welt.
  - **Spirit City: Lofi Sessions & LifeUp:** Gemütlicher Fokus-Modus mit Ambient-Stimmung sowie starkes Real-Life-Belohnungs- und Lootbox-System.

---

## 2. Balancing-, Fairness- & Technik-Regeln

- **Fairness-Prinzip (wie Taskoria):** Keine frustrierenden HP- oder Level-Strafen bei verpassten Tagen, sondern schützende Rast-Schilde und motivierender Aufbau.
- **Ökonomie-Grundregel:** 1 Stunde echte Arbeit ergibt immer ca. **18–24 Münzen** (Zielkorridor); globales Shop-Rabatt-Cap **max. 20 %**.
- **Sprach-Regel:** Konsequent Schweizer Hochdeutsch (kein «ß», immer «ss»).
- **Technik-Regel:** Bestehende Datenstrukturen (`localStorage` / `LearningState`) und der Google-Drive-Sync (`lernatlas-sync.json`, Inbox-/Outbox-Docs) dürfen nie kaputtgehen — neue Felder immer abwärtskompatibel migrieren. Builds erfolgen immer über `Build-Lerncockpit.ps1` (kein `npm install` direkt auf `G:\`).

---

## 3. Fortschritts-Übersicht

| Etappe | Titel | Status |
| :--- | :--- | :--- |
| **Etappe 1** | Kritische Bugfixes & Balancing-Fundament | Abgeschlossen |
| **Etappe 2** | Design-Relaunch «Ritter-Atelier» & Lagerfeuer-Fokus | Offen |
| **Etappe 3** | Echter RPG-Skilltree (Fähigkeiten, Gear & UI-Unlocks) | Offen |
| **Etappe 4** | Lebendige Lern-Insel & Bauernhof | Offen |
| **Etappe 5** | Abenteuer-Gilde mit mehreren modularen Minigames | Offen |
| **Etappe 6** | Real-Life-Belohnungs-Upgrade & Balancierte Brücke zum Lehrer-Cockpit | Offen |

---

## 4. Die 6 Etappen

### Etappe 1: Kritische Bugfixes & Balancing-Fundament
- [x] Alle Modals (besonders Überraschungs-Truhe) über React-Portal in `document.body` rendern, damit `fixed inset-0` immer im Viewport zentriert bleibt.
- [x] Light-Mode-Kontrast im Heiligtum der Bibelverse (Sinnabschnitte) korrigieren.
- [x] Schwebende Companions (Fynn & Ollie) als einklappbare Dock-Leiste bauen + ausreichend `padding-bottom`, damit keine Buttons mehr verdeckt werden.
- [x] Sticky-Header-Offset in der Demo-Sandbox fixen und Toast-Container unterhalb des Headers platzieren.
- [x] Doppeltes Häkchen (`✓ Abgehakt✓`) entfernen und Boss-Fight-Fragenanzahl dynamisch im Beschreibungstext anzeigen.
- [x] Bibelvers-XP nach Lernstufe staffeln (Stufe 1 wenig XP bis Stufe 4 Freier Abruf volle XP) und bei allen Spaced-Repetition-Buttons das nächste Intervall (z. B. «1 Tag», «4 Tage», «12 Tage») direkt anzeigen.
- [x] Tastatur-Shortcuts (`Space`, `1`, `2`, `3`) für Flashcards, Curveballs und Bibelverse sowie JSON-Notfall-Backup (Export/Import) ergänzen.

### Etappe 2: Design-Relaunch «Ritter-Atelier» & Lagerfeuer-Fokus
- [ ] Professionelles Schwarz-Rot-Gold-Theme (plus Schwarz-Gold-Variante) mit edlen RPG-Rahmen, klarer Typografie, dezenten Partikel-/Hover-Animationen und optionalen, abschaltbaren Web-Audio-Sounds.
- [ ] Ritter-Avatar-Profil, das ausgerüstete Items (Schild, Schwert, Umhang, Laterne) visuell darstellt.
- [ ] «Lagerfeuer-Fokus-Modus» (angelehnt an Hollow Knight / Spirit City): Ablenkungsfreier Vollbild-Pomodoro-Screen mit animiertem Ritter am Feuer und wählbaren Ambient-Sounds.
- [ ] Trophäenhalle / Bestiarium für abgeschlossene Module und besiegte Prüfungs-Bosse.

### Etappe 3: Echter RPG-Skilltree (Fähigkeiten, Gear & UI-Unlocks)
- [ ] Skilltree ausbauen, sodass Knoten spürbare Ausrüstung und Spiel-Fähigkeiten freischalten (z. B. Eisenschild, Runenschwert, Federstiefel/Doppelsprung, Laterne, Dash).
- [ ] Visuelle Website-Upgrades direkt über den Skilltree freischaltbar machen: zusätzliche UI-Themes, animierte Profil-Rahmen, Header-Wappen und Insel-Wetter/Beleuchtung.

### Etappe 4: Lebendige Lern-Insel & Bauernhof
- [ ] Lern-Insel zu einer interaktiven Ritter-Siedlung mit Bauernhof ausbauen.
- [ ] Fokus-Sessions und Lernaktionen lassen Felder wachsen und erzeugen Ressourcen (Korn, Holz, Stein, Runenerz/Kräuter, Funken).
- [ ] Anpflanzen, Ernten, stufenweiser Gebäude-Ausbau (Hof, Schmiede, Bibliothek, Heiligtum, Taverne, Handelsposten) und frei platzierbare Deko/Begleiter.
- [ ] Ernte lässt sich in Buffs, Shop-Rabatte oder Ausrüstung für die Minigames umwandeln.

### Etappe 5: Abenteuer-Gilde mit mehreren modularen Minigames
> **Umsetzungsreihenfolge:** Zuerst `GameBridge` + Gilden-Hub + Spiel 5a komplett fertigbauen, danach Spiel 5b und 5c als eigene Unter-Etappen nachziehen.

- [ ] **Architektur & Hub:** Sauberer Hub («Abenteuer-Gilde») und modulare Ordnerstruktur (`src/games/shared/`, `src/games/platformer/`, `src/games/cardDuel/`, `src/games/shadowArena/`). Alle Spiele nutzen eine gemeinsame `GameBridge` (liest freigeschaltete Skilltree-Fähigkeiten & Gear, verbraucht verdiente «Expeditions-Fackeln» und schreibt Beute wie Bauernhof-Samen, Relikte, Deko oder Skins zurück).
- [ ] **Spiel 5a – Ritter-Expedition (2D-Plattformer, Hollow-Knight-Stil):** HTML5-Canvas-Plattformer mit Sprung, Doppelsprung (Federstiefel), Dash, Schwertschlag und Schild-Block.
- [ ] **Spiel 5b – Runen-Duell (Rundenbasiertes Karten-Taktikspiel, Slay-the-Spire-Stil):** Ohne Zeitdruck (auch mobil gut spielbar). Skilltree-Knoten schalten neue Karten und passive Relikte fürs Deck frei.
- [ ] **Spiel 5c – Schatten-Arena (90-Sekunden-Wellen-Action, Hades/Survivors-Stil):** Kurzer Action-Run mit Gegnerwellen und In-Run-Upgrade-Auswahl (1 aus 3).
- [ ] **Langzeit-Motivation:** Spiel 5a ist als Erstes verfügbar; 5b und 5c werden über Insel-Gebäude, Meilensteine oder Cross-App-Unlocks freigeschaltet (im Demo-Modus alle direkt testbar). Täglich rotierender «Gilden-Auftrag» mit Bonus-Relikt.

### Etappe 6: Real-Life-Belohnungs-Upgrade & Balancierte Brücke zum Lehrer-Cockpit
- [ ] **Real-Life-Shop:** Eigene Belohnungen erstellen, konfigurierbare Lootboxen/Wundertüten mit Seltenheitsstufen (Gewöhnlich, Selten, Episch, Legendär) und starker Auspack-Animation, plus abstempelbarer Gutschein-Pass.
- [ ] **Gemeinsames JSON-Schema definieren (`cockpit_guild_sync.json`):** Zuerst das gemeinsame Sync-Schema für Google Drive sauber spezifizieren, damit es später 1:1 auch im Lehrer-Cockpit eingebunden werden kann.
- [ ] **Zentrale Cross-Cockpit-Wirtschaft:** Gemeinsamer synchronisierter Geldbeutel (Münzen) und gemeinsamer Shop-Status (Käufe, aktive Gutscheine, globales Rabatt-Cap max. 20 %), normierter Verdienst-Standard (1 h echte Arbeit = ca. 18–24 M in beiden Apps), sanftes Tages-Softcap pro App gegen einseitiges Farmen sowie erweiterter Cross-App-Ökonomie-Check (Verdienst-Verhältnis LernAtlas vs. Lehrer-Cockpit).
- [ ] **Dual-Key-Progression:** LernAtlas vergibt «Weisheits-Siegel», das Lehrer-Cockpit vergibt «Praxis-Siegel» (plus freigeschaltete Cross-Skills und Farm-Ressourcen). Normale Alltags-Funktionen bleiben immer frei nutzbar, aber Premium-Upgrades, Kombi-Skills («Gilden-Meisterschaften»), bestimmte Minigame-Unlocks und der Ressourcen-Handelsposten zwischen Lern-Insel und Lehrer-Farm benötigen Fortschritt aus beiden Cockpits.
- [ ] **Saison-Schalter:** Normal / Prüfungsphase / Schulferien, um die Balance fair an den aktuellen Alltag anzupassen.
