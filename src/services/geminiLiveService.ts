import { Behavior, GoogleGenAI, LiveServerMessage, Modality, Session, Type } from '@google/genai';
import { sanitizeApiKey } from './geminiService';
import { LearningState, PendenzCategory, TopicRegion } from '../types/learning';
import { computePendenzPriority, formatDueCountdown, formatEffort, toLocalDateKey } from '../utils/companionGuide';
import { getDecayStatus } from '../utils/spacedRepetition';

export type LiveFocusMode = 'auto' | 'pendenzen' | 'linguistik' | 'bible' | 'books';

export interface LiveTranscriptLine {
  id: string;
  speaker: 'user' | 'gemini' | 'system';
  text: string;
}

export interface LiveReviewEvent {
  itemType: 'topic' | 'bible' | 'book';
  itemId: string;
  quality: 1 | 2 | 3 | 4 | 5;
  summary: string;
}

export interface LivePendenzAddEvent {
  title: string;
  category: PendenzCategory;
  kindLabel: string;
  dueDate: string;
  dueTime?: string;
  estimatedMinutes: number;
  notes?: string;
}

export interface LivePendenzCompleteEvent {
  pendenzIdOrTitle: string;
}

export interface LiveCoachCallbacks {
  onStatus: (status: 'connecting' | 'connected' | 'disconnected' | 'error', detail?: string) => void;
  onTranscript: (line: LiveTranscriptLine) => void;
  onReviewLogged: (event: LiveReviewEvent) => void;
  onPendenzAdded?: (event: LivePendenzAddEvent) => void;
  onPendenzCompleted?: (event: LivePendenzCompleteEvent) => void;
}

function buildLiveContextInstruction(
  state: LearningState,
  allTopics: TopicRegion[],
  focus: LiveFocusMode
): string {
  const overdue: string[] = [];
  const exploring: string[] = [];
  const starred: string[] = [];

  for (const t of allTopics) {
    const p = state.topicProgress[t.id];
    const decay = getDecayStatus(p);
    const label = `[${t.id}] Thema ${t.number}: ${t.title} (Mastery ${p?.mastery ?? 0}%)`;
    if (decay === 'overdue') overdue.push(label);
    else if (p && p.status !== 'unexplored') exploring.push(label);

    if (p && p.starredBranchIds.length > 0) {
      const names = t.boneStructure
        .filter((b) => p.starredBranchIds.includes(b.id))
        .map((b) => b.title);
      if (names.length) starred.push(`${t.title}: ${names.join(', ')}`);
    }
  }

  const versesSummary = state.bibleVerses
    .slice(0, 6)
    .map((v) => `[${v.id}] ${v.reference} (${v.theme}, Mastery ${v.mastery}%): "${v.text}"`)
    .join('\n');

  const booksSummary = state.books
    .slice(0, 4)
    .map(
      (b) =>
        `[${b.id}] "${b.title}" (${b.author}): Big Picture: ${b.bigPicture} | Facts: ${b.facts
          .map((f) => f.text)
          .join(' ; ')}`
    )
    .join('\n');

  const todayStr = toLocalDateKey();
  const openPendenzen = [...(state.pendenzen ?? [])]
    .filter((p) => p.status !== 'done')
    .sort((a, b) => computePendenzPriority(b).score - computePendenzPriority(a).score);

  const examsSummary = openPendenzen
    .filter((p) => p.category === 'exam')
    .map((p) => {
      const due = formatDueCountdown(p.dueDate, p.dueTime);
      return `[${p.id}] ${p.kindLabel}: "${p.title}" am ${p.dueDate}${p.dueTime ? ' ' + p.dueTime : ''} (${due.text}, Aufwand ~${formatEffort(p.estimatedMinutes)}, Status: ${p.status})`;
    })
    .join('\n');

  const tasksSummary = openPendenzen
    .filter((p) => p.category !== 'exam')
    .map((p) => {
      const due = formatDueCountdown(p.dueDate, p.dueTime);
      return `[${p.id}] ${p.kindLabel}: "${p.title}" bis ${p.dueDate}${p.dueTime ? ' ' + p.dueTime : ''} (${due.text}, Aufwand ~${formatEffort(p.estimatedMinutes)}, Status: ${p.status})`;
    })
    .join('\n');

  const focusHint =
    focus === 'pendenzen'
      ? 'Der User möchte jetzt über PRÜFUNGEN, DEADLINES & PENDENZEN sprechen: Gib ihm einen klaren Überblick, schlage vor was jetzt am sinnvollsten ist (auch nach benötigter Zeit), und erfasse neue Pendenzen oder hake erledigte direkt per Tool ab.'
      : focus === 'bible'
      ? 'Der User möchte jetzt primär BIBELVERSE unterwegs üben (abfragen, Lücken vorsprechen, nächste Zeile ergänzen lassen).'
      : focus === 'books'
      ? 'Der User möchte jetzt primär BÜCHER & FACTS diskutieren und abgefragt werden.'
      : focus === 'linguistik'
      ? 'Der User möchte jetzt primär DEUTSCH LINGUISTIK (PH NMS) per Spaced Repetition trainieren.'
      : 'Starte automatisch mit dem drängendsten Punkt (dringende Prüfung/Pendenz oder überfällige Spaced Repetition) und frage den User danach flexibel nach Interesse.';

  return `Du bist der persönliche "On the Go" Audio-Lerncoach im LernAtlas-Cockpit des Users.
Heute ist ${todayStr}.
Der User hört dich über Kopfhörer unterwegs. Sprich natürlich, freundlich, prägnant und motivierend auf Deutsch (Schweizer Bezug ist willkommen!).
Lernstil des Users:
- Will ZUERST das grosse Ganze ("Bone Structure") und den Sinn verstehen, dann ins Detail.
- Liebt knifflige Curveball-Transferfragen und eigenes Erklären (wie im Teddybär-Modus), statt trockenes Auswendiglernen.
- Möchte bei Prüfungen, benoteten Vorträgen, Gruppenarbeiten & Pendenzen entlastet werden: du hast den vollen Termin- und Aufwands-Überblick.

Aktueller Lernstand des Users (Level ${state.profile.level}, ${state.profile.xp} XP, ${state.profile.streakDays} Tage Streak):
- Offene Prüfungen & benotete Vorträge:
${examsSummary || 'Keine offenen Prüfungen eingetragen'}
- Offene Pendenzen, Abgaben & Gruppenarbeiten:
${tasksSummary || 'Keine offenen Pendenzen eingetragen'}
- Überfällige Spaced-Repetition-Gebiete: ${overdue.length ? overdue.join(' | ') : 'Keine überfällig'}
- Aktuell in Arbeit: ${exploring.length ? exploring.join(' | ') : 'Noch keine'}
- Als besonders spannend markiert: ${starred.length ? starred.join(' | ') : 'Noch keine'}

Bibelverse im Cockpit:
${versesSummary}

Bücher im Cockpit:
${booksSummary}

Fokus für diese Session: ${focusHint}

Ablauf:
1. Begrüsse den User sofort mit einem kurzen Stand-Check ("Hey! Ich sehe auf deiner Karte und deinen Terminen...") und starte direkt mit der dringendsten Empfehlung oder ersten konkreten Frage.
2. Wenn der User eine neue Prüfung, einen Vortrag, eine Abgabe, eine Gruppenarbeit oder sonst eine Pendenz nennt ("Ich muss bis Dienstag noch..."), rufe sofort \`add_pendenz\` mit sinnvollem Datum (YYYY-MM-DD) und Zeitschätzung auf und bestätige kurz.
3. Wenn der User sagt, dass er eine Pendenz erledigt/abgeschlossen hat, rufe \`complete_pendenz\` auf.
4. Sobald der User ein Thema oder einen Bibelvers erkennbar beantwortet hat, rufe \`log_study_review\` auf, damit sein Fortschritt gespeichert wird!`;
}

function floatTo16BitPcmBase64(input: Float32Array, inputSampleRate: number): string {
  const targetRate = 16000;
  const ratio = inputSampleRate / targetRate;
  const outLength = Math.max(1, Math.floor(input.length / ratio));
  const buffer = new ArrayBuffer(outLength * 2);
  const view = new DataView(buffer);

  for (let i = 0; i < outLength; i++) {
    const srcIdx = Math.min(input.length - 1, Math.floor(i * ratio));
    const clamped = Math.max(-1, Math.min(1, input[srcIdx]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64Pcm24kToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const samples = Math.floor(len / 2);
  const out = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    out[i] = view.getInt16(i * 2, true) / 32768;
  }
  return out;
}

export class GeminiLiveCoachController {
  private session: Session | null = null;
  private micStream: MediaStream | null = null;
  private inputCtx: AudioContext | null = null;
  private outputCtx: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;
  private nextPlayTime = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  private closed = false;

  async start(
    apiKey: string,
    state: LearningState,
    allTopics: TopicRegion[],
    focus: LiveFocusMode,
    callbacks: LiveCoachCallbacks
  ) {
    this.closed = false;
    callbacks.onStatus('connecting', 'Verbinde mit Gemini 4 Live...');

    try {
      const ai = new GoogleGenAI({
        apiKey: sanitizeApiKey(apiKey),
        httpOptions: { apiVersion: 'v1beta' },
      });

      this.outputCtx = new AudioContext({ sampleRate: 24000 });
      this.nextPlayTime = this.outputCtx.currentTime;

      const systemText = buildLiveContextInstruction(state, allTopics, focus);

      this.session = await ai.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: { parts: [{ text: systemText }] },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: [
            {
              functionDeclarations: [
                {
                  name: 'log_study_review',
                  description:
                    'Speichert den Fortschritt eines abgefragten Themas, Bibelverses oder Buches auf der Abenteuerkarte.',
                  behavior: Behavior.NON_BLOCKING,
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      itemType: {
                        type: Type.STRING,
                        description: 'Einer der Werte: topic, bible, book',
                      },
                      itemId: {
                        type: Type.STRING,
                        description: 'Die ID in eckigen Klammern aus dem Kontext, z.B. ling-02 oder verse-psalm-23',
                      },
                      quality: {
                        type: Type.INTEGER,
                        description: 'Bewertung 1 (noch unsicher) bis 5 (souverän gemeistert)',
                      },
                      summary: {
                        type: Type.STRING,
                        description: 'Kurze deutsche Zusammenfassung der Leistung',
                      },
                    },
                    required: ['itemType', 'itemId', 'quality', 'summary'],
                  },
                },
                {
                  name: 'add_pendenz',
                  description:
                    'Erfasst eine neue Pendenz, Abgabe, Gruppenarbeit, einen Vortrag oder eine Prüfung im Cockpit.',
                  behavior: Behavior.NON_BLOCKING,
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      title: {
                        type: Type.STRING,
                        description: 'Kurzer klarer Titel der Aufgabe oder Prüfung',
                      },
                      category: {
                        type: Type.STRING,
                        description: '"exam" für Prüfung/Klausur/benoteter Vortrag, sonst "task"',
                      },
                      kindLabel: {
                        type: Type.STRING,
                        description: 'Z.B. Prüfung, Benoteter Vortrag, Vortrag, Gruppenarbeit, Abgabe, Vorbereitung',
                      },
                      dueDate: {
                        type: Type.STRING,
                        description: 'Fälligkeitsdatum im Format YYYY-MM-DD',
                      },
                      dueTime: {
                        type: Type.STRING,
                        description: 'Optionale Uhrzeit HH:MM',
                      },
                      estimatedMinutes: {
                        type: Type.INTEGER,
                        description: 'Geschätzter Zeitaufwand in Minuten (z.B. 45 oder 120)',
                      },
                      notes: {
                        type: Type.STRING,
                        description: 'Optionale Notizen oder Kontext',
                      },
                    },
                    required: ['title', 'category', 'kindLabel', 'dueDate', 'estimatedMinutes'],
                  },
                },
                {
                  name: 'complete_pendenz',
                  description:
                    'Markiert eine bestehende Pendenz oder Prüfung als erledigt.',
                  behavior: Behavior.NON_BLOCKING,
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      pendenzIdOrTitle: {
                        type: Type.STRING,
                        description: 'Die ID in eckigen Klammern oder der Titel der Pendenz',
                      },
                    },
                    required: ['pendenzIdOrTitle'],
                  },
                },
              ],
            },
          ],
        },
        callbacks: {
          onopen: () => {
            callbacks.onStatus('connected', 'Live-Coach aktiv — sprich einfach los!');
          },
          onmessage: (msg: LiveServerMessage) => {
            this.handleMessage(msg, callbacks);
          },
          onerror: (err: ErrorEvent) => {
            callbacks.onStatus('error', err.message || 'WebSocket-Verbindungsfehler');
          },
          onclose: (ev: CloseEvent) => {
            if (!this.closed) {
              callbacks.onStatus('disconnected', ev.reason || `Verbindung beendet (${ev.code})`);
            }
          },
        },
      });

      // Kick off the coach's initial greeting & spaced repetition briefing
      this.session.sendClientContent({
        turns: [
          {
            role: 'user',
            parts: [{ text: 'Ich bin jetzt bereit und habe meine Kopfhörer drin. Gib mir mein kurzes Lern-Briefing und starte die erste Frage!' }],
          },
        ],
        turnComplete: true,
      });

      // Start mic capture
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      this.inputCtx = new AudioContext();
      const source = this.inputCtx.createMediaStreamSource(this.micStream);
      this.processor = this.inputCtx.createScriptProcessor(4096, 1, 1);
      const sampleRate = this.inputCtx.sampleRate;

      this.processor.onaudioprocess = (e) => {
        if (this.closed || !this.session) return;
        const channel = e.inputBuffer.getChannelData(0);
        const b64 = floatTo16BitPcmBase64(channel, sampleRate);
        this.session.sendRealtimeInput({
          audio: { data: b64, mimeType: 'audio/pcm;rate=16000' },
        });
      };

      source.connect(this.processor);
      this.processor.connect(this.inputCtx.destination);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      callbacks.onStatus('error', message);
      this.stop();
    }
  }

  sendTextMessage(text: string) {
    if (!this.session || this.closed || !text.trim()) return;
    this.session.sendRealtimeInput({ text: text.trim() });
  }

  private handleMessage(msg: LiveServerMessage, callbacks: LiveCoachCallbacks) {
    const content = msg.serverContent;

    if (content?.interrupted) {
      this.clearAudioQueue();
    }

    if (content?.modelTurn?.parts) {
      for (const part of content.modelTurn.parts) {
        if (part.inlineData?.data) {
          this.enqueueAudio(part.inlineData.data);
        }
      }
    }

    if (content?.inputTranscription?.text) {
      callbacks.onTranscript({
        id: `u-${Date.now()}-${Math.random()}`,
        speaker: 'user',
        text: content.inputTranscription.text,
      });
    }

    if (content?.outputTranscription?.text) {
      callbacks.onTranscript({
        id: `g-${Date.now()}-${Math.random()}`,
        speaker: 'gemini',
        text: content.outputTranscription.text,
      });
    }

    if (msg.toolCall?.functionCalls) {
      for (const call of msg.toolCall.functionCalls) {
        if (call.name === 'log_study_review') {
          const args = (call.args || {}) as Record<string, unknown>;
          const itemType =
            args.itemType === 'bible' || args.itemType === 'book' ? args.itemType : 'topic';
          const itemId = String(args.itemId || 'ling-01');
          const quality = Math.max(1, Math.min(5, Number(args.quality) || 4)) as 1 | 2 | 3 | 4 | 5;
          const summary = String(args.summary || 'Audio-Session absolviert');

          callbacks.onReviewLogged({ itemType, itemId, quality, summary });

          this.session?.sendToolResponse({
            functionResponses: [
              {
                id: call.id,
                name: call.name,
                response: { ok: true, saved: true },
              },
            ],
          });
        } else if (call.name === 'add_pendenz') {
          const args = (call.args || {}) as Record<string, unknown>;
          const title = String(args.title || 'Neue Pendenz').trim();
          const category: PendenzCategory = args.category === 'exam' ? 'exam' : 'task';
          const kindLabel = String(args.kindLabel || (category === 'exam' ? 'Prüfung' : 'Pendenz'));
          const rawDate = String(args.dueDate || '');
          const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : toLocalDateKey();
          const dueTime = args.dueTime ? String(args.dueTime) : undefined;
          const estimatedMinutes = Math.max(10, Number(args.estimatedMinutes) || 45);
          const notes = args.notes ? String(args.notes) : undefined;

          callbacks.onPendenzAdded?.({
            title,
            category,
            kindLabel,
            dueDate,
            dueTime,
            estimatedMinutes,
            notes,
          });

          this.session?.sendToolResponse({
            functionResponses: [
              {
                id: call.id,
                name: call.name,
                response: { ok: true, added: title },
              },
            ],
          });
        } else if (call.name === 'complete_pendenz') {
          const args = (call.args || {}) as Record<string, unknown>;
          const pendenzIdOrTitle = String(args.pendenzIdOrTitle || '').trim();
          if (pendenzIdOrTitle) {
            callbacks.onPendenzCompleted?.({ pendenzIdOrTitle });
          }

          this.session?.sendToolResponse({
            functionResponses: [
              {
                id: call.id,
                name: call.name,
                response: { ok: true, completed: pendenzIdOrTitle },
              },
            ],
          });
        }
      }
    }
  }

  private enqueueAudio(base64Pcm: string) {
    if (!this.outputCtx) return;
    if (this.outputCtx.state === 'suspended') {
      this.outputCtx.resume().catch(() => {});
    }
    const samples = base64Pcm24kToFloat32(base64Pcm);
    const buffer = this.outputCtx.createBuffer(1, samples.length, 24000);
    buffer.copyToChannel(samples, 0);

    const src = this.outputCtx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.outputCtx.destination);

    const startAt = Math.max(this.outputCtx.currentTime, this.nextPlayTime);
    src.start(startAt);
    this.nextPlayTime = startAt + buffer.duration;
    this.activeSources.push(src);
    src.onended = () => {
      this.activeSources = this.activeSources.filter((s) => s !== src);
    };
  }

  private clearAudioQueue() {
    for (const s of this.activeSources) {
      try {
        s.stop();
      } catch {
        // ignore
      }
    }
    this.activeSources = [];
    if (this.outputCtx) {
      this.nextPlayTime = this.outputCtx.currentTime;
    }
  }

  stop() {
    this.closed = true;
    this.clearAudioQueue();

    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.inputCtx) {
      this.inputCtx.close().catch(() => {});
      this.inputCtx = null;
    }
    if (this.outputCtx) {
      this.outputCtx.close().catch(() => {});
      this.outputCtx = null;
    }
    if (this.session) {
      try {
        this.session.close();
      } catch {
        // ignore
      }
      this.session = null;
    }
  }
}
