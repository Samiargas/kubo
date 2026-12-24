"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Locale } from "@/lib/contracts";
import { splitSpeechChunks, stripMarkdownForSpeech } from "./speech-utils";

export type VoiceGender = "female" | "male";
export type VoiceAccent = "es-CO" | "es-MX" | "es-ES";
export type VoiceRate = 0.85 | 1 | 1.15 | 1.3;

export interface VoicePreferences {
  gender: VoiceGender;
  accent: VoiceAccent;
  rate: VoiceRate;
}

export const VOICE_ACCENTS: readonly VoiceAccent[] = [
  "es-CO",
  "es-MX",
  "es-ES",
] as const;

export const VOICE_RATES: readonly VoiceRate[] = [0.85, 1, 1.15, 1.3] as const;

export const KUBO_VOICE_CATALOG: Record<
  VoiceAccent,
  { label: { es: string; en: string }; female: string; male: string }
> = {
  "es-CO": {
    label: { es: "Colombia", en: "Colombia" },
    female: "Salomé",
    male: "Gonzalo",
  },
  "es-MX": {
    label: { es: "México", en: "Mexico" },
    female: "Dalia",
    male: "Jorge",
  },
  "es-ES": {
    label: { es: "España", en: "Spain" },
    female: "Elvira",
    male: "Álvaro",
  },
};

const VOICE_PREFS_KEY = "kubo_voice_prefs_v1";
const DEFAULT_VOICE_PREFS: VoicePreferences = {
  gender: "female",
  accent: "es-CO",
  rate: 1,
};

let cachedVoicePrefs: VoicePreferences = DEFAULT_VOICE_PREFS;
let voicePrefsLoaded = false;
const voicePrefsListeners = new Set<() => void>();

function loadVoicePrefsFromStorage(): VoicePreferences {
  if (typeof window === "undefined") return DEFAULT_VOICE_PREFS;
  try {
    const raw = window.localStorage.getItem(VOICE_PREFS_KEY);
    if (!raw) return DEFAULT_VOICE_PREFS;
    const parsed = JSON.parse(raw) as Partial<VoicePreferences>;
    const gender: VoiceGender = parsed.gender === "male" ? "male" : "female";
    const accent: VoiceAccent = VOICE_ACCENTS.includes(parsed.accent as VoiceAccent)
      ? (parsed.accent as VoiceAccent)
      : "es-CO";
    const rate: VoiceRate = VOICE_RATES.includes(parsed.rate as VoiceRate)
      ? (parsed.rate as VoiceRate)
      : 1;
    return { gender, accent, rate };
  } catch {
    return DEFAULT_VOICE_PREFS;
  }
}

function getVoicePrefsSnapshot(): VoicePreferences {
  if (!voicePrefsLoaded && typeof window !== "undefined") {
    cachedVoicePrefs = loadVoicePrefsFromStorage();
    voicePrefsLoaded = true;
  }
  return cachedVoicePrefs;
}

function getVoicePrefsServerSnapshot(): VoicePreferences {
  return DEFAULT_VOICE_PREFS;
}

function subscribeVoicePrefs(listener: () => void): () => void {
  voicePrefsListeners.add(listener);
  return () => {
    voicePrefsListeners.delete(listener);
  };
}

export function updateVoicePreferences(patch: Partial<VoicePreferences>): VoicePreferences {
  const current = getVoicePrefsSnapshot();
  const next: VoicePreferences = {
    gender: patch.gender ?? current.gender,
    accent: patch.accent ?? current.accent,
    rate: patch.rate ?? current.rate,
  };
  cachedVoicePrefs = next;
  voicePrefsLoaded = true;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors.
    }
  }
  for (const listener of voicePrefsListeners) {
    listener();
  }
  return next;
}

export function useVoicePreferences() {
  const prefs = useSyncExternalStore(
    subscribeVoicePrefs,
    getVoicePrefsSnapshot,
    getVoicePrefsServerSnapshot,
  );
  return {
    voicePrefs: prefs,
    updateVoicePrefs: updateVoicePreferences,
  };
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly [index: number]: { readonly transcript: string };
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function subscribeNoop(): () => void {
  return () => {};
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function getVoiceInputSupportSnapshot(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

function getSpeechSynthesisSupportSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return typeof Audio !== "undefined" || "speechSynthesis" in window;
}

function getServerFalseSnapshot(): boolean {
  return false;
}

// Estado global compartido para que solo suene un audio a la vez en toda la app.
interface TtsGlobalState {
  speakingId: string | null;
  loadingId: string | null;
}

let ttsState: TtsGlobalState = { speakingId: null, loadingId: null };
let speechSessionId = 0;
let activeAudio: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeAbort: AbortController | null = null;
const ttsListeners = new Set<() => void>();

function notifyTtsListeners() {
  for (const listener of ttsListeners) {
    listener();
  }
}

function setTtsState(next: TtsGlobalState) {
  ttsState = next;
  notifyTtsListeners();
}

function subscribeTtsState(listener: () => void): () => void {
  ttsListeners.add(listener);
  return () => {
    ttsListeners.delete(listener);
  };
}

function getTtsStateSnapshot(): TtsGlobalState {
  return ttsState;
}

const SERVER_TTS_STATE: TtsGlobalState = { speakingId: null, loadingId: null };
function getTtsStateServerSnapshot(): TtsGlobalState {
  return SERVER_TTS_STATE;
}

export function stopAllSpeech() {
  speechSessionId += 1;
  if (activeAbort) {
    activeAbort.abort();
    activeAbort = null;
  }
  if (activeAudio) {
    try {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.src = "";
    } catch {
      // Ignore.
    }
    activeAudio = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore.
    }
  }
  if (ttsState.speakingId !== null || ttsState.loadingId !== null) {
    setTtsState({ speakingId: null, loadingId: null });
  }
}

export function useVoiceInput({
  locale = "es",
  onFinalTranscript,
}: {
  locale?: Locale;
  onFinalTranscript: (transcript: string) => void;
}) {
  const supported = useSyncExternalStore(
    subscribeNoop,
    getVoiceInputSupportSnapshot,
    getServerFalseSnapshot,
  );
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const callbackRef = useRef(onFinalTranscript);

  useEffect(() => {
    callbackRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore on unmount.
      }
      recognitionRef.current = null;
    };
  }, []);

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore if already ended.
    }
    setIsListening(false);
    setInterimText("");
  }, []);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError(
        locale === "en"
          ? "Your browser does not support voice input. Try Chrome or Edge."
          : "Tu navegador no soporta dictado por voz. Prueba Chrome o Edge.",
      );
      return;
    }

    if (typeof window !== "undefined" && !window.isSecureContext) {
      setError(
        locale === "en"
          ? "Microphone requires a secure connection (HTTPS or localhost)."
          : "El micrófono requiere una conexión segura (HTTPS o localhost).",
      );
      return;
    }

    setError(null);
    setInterimText("");
    stopAllSpeech();

    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore prior session abort errors.
    }

    const recognition = new Ctor();
    recognition.lang = locale === "en" ? "en-US" : "es-CO";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let interim = "";
      let finalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res?.[0]?.transcript ?? "";
        if (res?.isFinal) {
          finalChunk += text;
        } else {
          interim += text;
        }
      }
      setInterimText(interim.trim());
      if (finalChunk.trim()) {
        callbackRef.current(finalChunk.trim());
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        setError(
          locale === "en"
            ? "Microphone permission denied. Allow microphone access in your browser site settings and reload."
            : "Permiso de micrófono denegado. Permite el acceso al micrófono en la configuración del sitio en tu navegador y recarga.",
        );
      } else if (event.error === "audio-capture") {
        setError(
          locale === "en"
            ? "No microphone was found or it is being used by another app."
            : "No se detectó un micrófono o está siendo usado por otra aplicación.",
        );
      } else if (event.error === "network") {
        setError(
          locale === "en"
            ? "Voice recognition needs an active internet connection."
            : "El reconocimiento de voz requiere conexión a internet.",
        );
      } else if (event.error === "no-speech") {
        setError(
          locale === "en"
            ? "No speech detected. Try speaking closer to the microphone."
            : "No se detectó voz. Intenta hablar más cerca del micrófono.",
        );
      } else if (event.error !== "aborted") {
        setError(
          locale === "en"
            ? "Could not start the microphone. Please try again."
            : "No se pudo iniciar el micrófono. Intenta de nuevo.",
        );
      }
      setIsListening(false);
      setInterimText("");
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimText("");
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setError(
        locale === "en"
          ? "Could not open the microphone."
          : "No se pudo abrir el micrófono.",
      );
      setIsListening(false);
    }
  }, [locale]);

  const clearError = useCallback(() => setError(null), []);

  return { supported, isListening, interimText, error, start, stop, clearError };
}

const NEURAL_CHUNK_CHARS = 1200;
const BROWSER_CHUNK_CHARS = 220;

const FEMALE_VOICE_HINTS = [
  "salome",
  "dalia",
  "elvira",
  "elena",
  "sabina",
  "helena",
  "laura",
  "paloma",
  "jenny",
  "aria",
  "samantha",
  "female",
  "mujer",
];

const MALE_VOICE_HINTS = [
  "gonzalo",
  "jorge",
  "alvaro",
  "tomas",
  "raul",
  "pablo",
  "diego",
  "carlos",
  "guy",
  "andrew",
  "david",
  "male",
  "hombre",
];

function pickBestBrowserVoice(
  voices: SpeechSynthesisVoice[],
  gender: VoiceGender,
  langTag: string,
): SpeechSynthesisVoice | null {
  const prefix = langTag.slice(0, 2).toLowerCase();
  const candidates = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(prefix),
  );
  if (candidates.length === 0) return null;

  const targetHints = gender === "male" ? MALE_VOICE_HINTS : FEMALE_VOICE_HINTS;
  const oppositeHints =
    gender === "male" ? FEMALE_VOICE_HINTS : MALE_VOICE_HINTS;
  const langLower = langTag.toLowerCase();

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;

  for (const voice of candidates) {
    const name = voice.name.toLowerCase();
    const vLang = voice.lang.toLowerCase();
    let score = 0;

    if (
      name.includes("natural") ||
      name.includes("online") ||
      name.includes("neural")
    ) {
      score += 50;
    } else if (name.includes("google")) {
      score += 30;
    }
    if (!voice.localService) score += 15;
    if (vLang === langLower) score += 20;
    if (targetHints.some((h) => name.includes(h))) score += 25;
    if (oppositeHints.some((h) => name.includes(h))) score -= 20;

    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }

  return best ?? candidates[0] ?? null;
}

function speakWithBrowserFallback(
  id: string,
  plain: string,
  gender: VoiceGender,
  langTag: string,
  rate: VoiceRate,
  sessionId: number,
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    if (sessionId === speechSessionId) {
      setTtsState({ speakingId: null, loadingId: null });
    }
    return;
  }

  const chunks = splitSpeechChunks(plain, BROWSER_CHUNK_CHARS);
  if (chunks.length === 0) {
    if (sessionId === speechSessionId) {
      setTtsState({ speakingId: null, loadingId: null });
    }
    return;
  }

  window.speechSynthesis.cancel();
  const voices = window.speechSynthesis.getVoices();
  const bestVoice = pickBestBrowserVoice(voices, gender, langTag);
  setTtsState({ speakingId: id, loadingId: null });

  const speakAt = (index: number) => {
    if (sessionId !== speechSessionId) return;
    const chunk = chunks[index];
    if (!chunk) {
      setTtsState({ speakingId: null, loadingId: null });
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunk);
    utterance.lang = langTag;
    utterance.rate = rate;
    if (bestVoice) {
      utterance.voice = bestVoice;
    } else {
      utterance.pitch = gender === "male" ? 0.85 : 1.08;
    }

    utterance.onend = () => {
      if (sessionId !== speechSessionId) return;
      if (index + 1 < chunks.length) {
        speakAt(index + 1);
      } else {
        setTtsState({ speakingId: null, loadingId: null });
      }
    };
    utterance.onerror = () => {
      if (sessionId !== speechSessionId) return;
      setTtsState({ speakingId: null, loadingId: null });
    };

    window.speechSynthesis.speak(utterance);
  };

  speakAt(0);
}

async function fetchNeuralTtsBlob(
  text: string,
  gender: VoiceGender,
  accent: "es-CO" | "es-MX" | "es-ES" | "en-US",
  rate: VoiceRate,
  signal: AbortSignal,
): Promise<Blob> {
  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, gender, accent, rate }),
    cache: "no-store",
    signal,
  });

  if (!res.ok) {
    throw new Error(`TTS HTTP ${res.status}`);
  }

  const blob = await res.blob();
  if (blob.size === 0) {
    throw new Error("Empty audio");
  }
  return blob;
}

function playAudioBlob(blob: Blob, sessionId: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (sessionId !== speechSessionId) {
      resolve();
      return;
    }

    const audioUrl = URL.createObjectURL(blob);
    const audio = new Audio(audioUrl);
    activeAudio = audio;
    activeAudioUrl = audioUrl;

    const cleanup = () => {
      if (activeAudio === audio) {
        activeAudio = null;
      }
      if (activeAudioUrl === audioUrl) {
        URL.revokeObjectURL(audioUrl);
        activeAudioUrl = null;
      } else {
        URL.revokeObjectURL(audioUrl);
      }
    };

    audio.onended = () => {
      cleanup();
      resolve();
    };

    audio.onerror = () => {
      cleanup();
      reject(new Error("Audio playback error"));
    };

    audio.play().catch((err: unknown) => {
      cleanup();
      reject(err);
    });
  });
}

export function useSpeechSynthesis({ locale = "es" }: { locale?: Locale } = {}) {
  const supported = useSyncExternalStore(
    subscribeNoop,
    getSpeechSynthesisSupportSnapshot,
    getServerFalseSnapshot,
  );
  const state = useSyncExternalStore(
    subscribeTtsState,
    getTtsStateSnapshot,
    getTtsStateServerSnapshot,
  );

  const stopSpeaking = useCallback(() => {
    stopAllSpeech();
  }, []);

  const speak = useCallback(
    async (
      id: string,
      markdownText: string,
      overridePrefs?: Partial<VoicePreferences>,
    ) => {
      if (typeof window === "undefined") return;

      stopAllSpeech();
      const sessionId = speechSessionId;
      const plain = stripMarkdownForSpeech(markdownText, locale);
      if (!plain) return;

      const chunks = splitSpeechChunks(plain, NEURAL_CHUNK_CHARS);
      if (chunks.length === 0) return;

      const saved = getVoicePrefsSnapshot();
      const gender: VoiceGender = overridePrefs?.gender ?? saved.gender;
      const accent: "es-CO" | "es-MX" | "es-ES" | "en-US" =
        locale === "en" ? "en-US" : (overridePrefs?.accent ?? saved.accent);
      const rate: VoiceRate = overridePrefs?.rate ?? saved.rate;

      const controller = new AbortController();
      activeAbort = controller;
      setTtsState({ speakingId: null, loadingId: id });

      let nextBlobPromise: Promise<Blob> | null = fetchNeuralTtsBlob(
        chunks[0] ?? "",
        gender,
        accent,
        rate,
        controller.signal,
      );

      for (let i = 0; i < chunks.length; i += 1) {
        if (sessionId !== speechSessionId || controller.signal.aborted) {
          return;
        }

        try {
          const currentBlob = await (nextBlobPromise ??
            fetchNeuralTtsBlob(
              chunks[i] ?? "",
              gender,
              accent,
              rate,
              controller.signal,
            ));

          if (sessionId !== speechSessionId || controller.signal.aborted) {
            return;
          }

          // Prefetch the next chunk while the current audio plays for smooth transitions.
          if (i + 1 < chunks.length) {
            nextBlobPromise = fetchNeuralTtsBlob(
              chunks[i + 1] ?? "",
              gender,
              accent,
              rate,
              controller.signal,
            );
            // Prevent unhandled rejection if aborted before awaiting.
            nextBlobPromise.catch(() => {});
          } else {
            nextBlobPromise = null;
          }

          setTtsState({ speakingId: id, loadingId: null });
          await playAudioBlob(currentBlob, sessionId);
        } catch (err) {
          if (
            sessionId !== speechSessionId ||
            controller.signal.aborted ||
            (err instanceof DOMException && err.name === "AbortError")
          ) {
            return;
          }
          if (activeAbort === controller) {
            activeAbort = null;
          }
          const remaining = chunks.slice(i).join("\n\n");
          speakWithBrowserFallback(
            id,
            remaining,
            gender,
            accent,
            rate,
            sessionId,
          );
          return;
        }
      }

      if (activeAbort === controller) {
        activeAbort = null;
      }
      if (sessionId === speechSessionId) {
        setTtsState({ speakingId: null, loadingId: null });
      }
    },
    [locale],
  );

  const toggleSpeak = useCallback(
    (
      id: string,
      markdownText: string,
      overridePrefs?: Partial<VoicePreferences>,
    ) => {
      if (ttsState.speakingId === id || ttsState.loadingId === id) {
        stopAllSpeech();
        return;
      }
      void speak(id, markdownText, overridePrefs);
    },
    [speak],
  );

  return {
    supported,
    speakingId: state.speakingId,
    loadingId: state.loadingId,
    speak,
    toggleSpeak,
    stopSpeaking,
  };
}
