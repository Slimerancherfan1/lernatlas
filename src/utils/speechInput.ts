// Safe wrapper around Web Speech API (Chrome / Edge / Safari) for German voice dictation

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null;
}

export interface DictationCallbacks {
  onInterim?: (text: string) => void;
  onFinal: (text: string) => void;
  onError?: (message: string) => void;
  onEnd?: () => void;
}

export function startGermanDictation(callbacks: DictationCallbacks): () => void {
  const Ctor = getRecognitionCtor();
  if (!Ctor) {
    callbacks.onError?.(
      'Spracherkennung wird von diesem Browser nicht direkt unterstützt (Chrome/Edge empfohlen).'
    );
    callbacks.onEnd?.();
    return () => {};
  }

  const recognition = new Ctor();
  recognition.lang = 'de-CH';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  let finalTranscript = '';
  let stopped = false;

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      const text = res[0]?.transcript ?? '';
      if (res.isFinal) {
        finalTranscript += (finalTranscript ? ' ' : '') + text.trim();
      } else {
        interim += text;
      }
    }
    const combined = [finalTranscript, interim].filter(Boolean).join(' ').trim();
    if (combined) callbacks.onInterim?.(combined);
  };

  recognition.onerror = (event) => {
    const code = event.error;
    const msg =
      code === 'not-allowed'
        ? 'Mikrofon-Zugriff wurde blockiert. Bitte erlaube das Mikrofon im Browser.'
        : code === 'no-speech'
        ? 'Keine Sprache erkannt — versuche es einfach noch einmal.'
        : `Spracherkennung Fehler: ${code}`;
    callbacks.onError?.(msg);
  };

  recognition.onend = () => {
    if (!stopped && finalTranscript.trim()) {
      callbacks.onFinal(finalTranscript.trim());
    }
    callbacks.onEnd?.();
  };

  try {
    recognition.start();
  } catch (err) {
    callbacks.onError?.(err instanceof Error ? err.message : 'Konnte Mikrofon nicht starten.');
    callbacks.onEnd?.();
  }

  return () => {
    stopped = true;
    try {
      recognition.stop();
    } catch {
      // ignore
    }
  };
}
