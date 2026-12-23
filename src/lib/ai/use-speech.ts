"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Locale } from "@/lib/contracts";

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
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function getServerFalseSnapshot(): boolean {
  return false;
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

    setError(null);
    setInterimText("");

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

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
            ? "Microphone permission denied. Enable it in your browser."
            : "Permiso de micrófono denegado. Habilítalo en el navegador.",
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

function stripMarkdownForSpeech(input: string, locale: Locale): string {
  const codeFallback =
    locale === "en" ? " Code block omitted. " : " Bloque de código omitido. ";
  return input
    .replace(/```[\s\S]*?```/g, codeFallback)
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#>*_~|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function useSpeechSynthesis({ locale = "es" }: { locale?: Locale } = {}) {
  const supported = useSyncExternalStore(
    subscribeNoop,
    getSpeechSynthesisSupportSnapshot,
    getServerFalseSnapshot,
  );
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, []);

  const speak = useCallback(
    (id: string, markdownText: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }

      window.speechSynthesis.cancel();
      const plain = stripMarkdownForSpeech(markdownText, locale);
      if (!plain) return;

      const utterance = new SpeechSynthesisUtterance(plain);
      const targetLang = locale === "en" ? "en" : "es";
      utterance.lang = locale === "en" ? "en-US" : "es-CO";
      const voices = window.speechSynthesis.getVoices();
      const matchedVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith(targetLang),
      );
      if (matchedVoice) utterance.voice = matchedVoice;

      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);
      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    },
    [locale],
  );

  const toggleSpeak = useCallback(
    (id: string, markdownText: string) => {
      if (speakingId === id) {
        stopSpeaking();
        return;
      }
      speak(id, markdownText);
    },
    [speakingId, speak, stopSpeaking],
  );

  return { supported, speakingId, speak, toggleSpeak, stopSpeaking };
}
