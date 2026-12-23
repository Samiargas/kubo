"use client";

import {
  AlertCircle,
  Bot,
  Bug,
  Compass,
  ExternalLink,
  FileSearch,
  Loader2,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import {
  type FormEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuthSync } from "@/components/shell";
import { buildOpenInAgenteUrl } from "@/lib/ai/agente-link";
import { createBrowserTutorClient } from "@/lib/ai/client";
import { DEFAULT_TUTOR_LIMITS } from "@/lib/ai/limits";
import {
  TutorClientError,
  type TutorDeliveryMode,
  type TutorHintLevel,
  type TutorQuotaInfo,
  type TutorResponse,
} from "@/lib/ai/types";
import { useSpeechSynthesis, useVoiceInput } from "@/lib/ai/use-speech";
import type {
  ExecutionResult,
  Locale,
  TutorConversationMessage,
  TutorRequest,
  UniversalAdapterLanguage,
  UniversalLesson,
} from "@/lib/contracts";
import { MarkdownContent } from "./MarkdownContent";

export interface TutorChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: TutorDeliveryMode;
  hintLevelUsed?: number;
  notice?: string;
  truncatedCode?: boolean;
  createdAt: string;
}

export interface TutorSessionState {
  messages: TutorChatMessage[];
  lastMode: TutorDeliveryMode | null;
  lastProvider?: string;
  lastNotice?: string;
  quota?: TutorQuotaInfo;
}

export const EMPTY_TUTOR_SESSION: TutorSessionState = {
  messages: [],
  lastMode: null,
};

interface TutorPanelProps {
  lesson: UniversalLesson;
  packId: string;
  language: UniversalAdapterLanguage;
  locale: Locale;
  userCode: string;
  lastExecution: ExecutionResult | null;
  session: TutorSessionState;
  onUpdateSession: (
    updater: (prev: TutorSessionState) => TutorSessionState,
  ) => void;
}

interface QuickActionConfig {
  id: string;
  mode: TutorRequest["mode"];
  label: { es: string; en: string };
  prompt: { es: string; en: string };
  Icon: typeof Bug;
}

const QUICK_ACTIONS: readonly QuickActionConfig[] = [
  {
    id: "explain-error",
    mode: "explain_error",
    label: {
      es: "¿Qué dice este error?",
      en: "What does this error mean?",
    },
    prompt: {
      es: "¿Qué dice este error y por dónde debería empezar a buscar la causa?",
      en: "What does this error mean and where should I start looking for the cause?",
    },
    Icon: Bug,
  },
  {
    id: "guiding-question",
    mode: "hint",
    label: {
      es: "Dame una pregunta guía",
      en: "Give me a guiding question",
    },
    prompt: {
      es: "Dame una pregunta guía breve para destrabar el siguiente paso sin darme la solución.",
      en: "Give me one brief guiding question to unblock my next step without giving me the solution.",
    },
    Icon: Compass,
  },
  {
    id: "review-logic",
    mode: "review_code",
    label: {
      es: "Revisa mi lógica",
      en: "Review my logic",
    },
    prompt: {
      es: "Revisa mi lógica actual y dime qué caso o paso debería cuestionar primero.",
      en: "Review my current logic and tell me which step or edge case I should question first.",
    },
    Icon: FileSearch,
  },
];

const HINT_LEVELS: readonly TutorHintLevel[] = [1, 2, 3];

function effectiveModeIsUnavailable(mode: TutorDeliveryMode | null): boolean {
  return mode === "provider_unavailable";
}

function createMessageId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function TutorPanel({
  lesson,
  packId,
  language,
  locale,
  userCode,
  lastExecution,
  session,
  onUpdateSession,
}: TutorPanelProps) {
  const auth = useAuthSync();
  const [inputValue, setInputValue] = useState<string>("");
  const [hintLevel, setHintLevel] = useState<TutorHintLevel>(1);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [autoSpeak, setAutoSpeak] = useState<boolean>(false);
  const inputRef = useRef<string>("");
  const autoSpeakRef = useRef<boolean>(false);
  const tts = useSpeechSynthesis({ locale });

  useEffect(() => {
    inputRef.current = inputValue;
  }, [inputValue]);

  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
  }, [autoSpeak]);

  const openInAgenteUrl = useMemo(
    () => buildOpenInAgenteUrl({ topic: lesson.title[locale] }),
    [lesson.title, locale],
  );
  const needsSignInForAgente =
    auth.configured && !auth.user && effectiveModeIsUnavailable(session.lastMode);

  const [tutorClient] = useState(() => createBrowserTutorClient());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // SSR-safe online/offline listener
  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncOnline = () => setIsOnline(navigator.onLine !== false);
    syncOnline();
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);
    return () => {
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("offline", syncOnline);
    };
  }, []);

  // Scroll to newest message when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [session.messages.length, isLoading]);

  const codeCharCount = userCode.length;
  const codeWillBeTruncated = codeCharCount > DEFAULT_TUTOR_LIMITS.maxPromptCodeChars;
  const codeExceedsAccepted = codeCharCount > DEFAULT_TUTOR_LIMITS.maxAcceptedCodeChars;
  const messageCharCount = inputValue.trim().length;
  const messageExceedsLimit =
    messageCharCount > DEFAULT_TUTOR_LIMITS.maxUserMessageChars;

  const hasExecutionError = Boolean(
    lastExecution && lastExecution.status !== "passed",
  );

  const effectiveStatusMode: TutorDeliveryMode | "ready" = useMemo(() => {
    if (!isOnline) return "offline_fallback";
    return session.lastMode ?? "ready";
  }, [isOnline, session.lastMode]);

  const sendTutorQuery = useCallback(
    async (mode: TutorRequest["mode"], rawMessage: string) => {
      const trimmed = rawMessage.trim();
      if (!trimmed || isLoading) return;

      setErrorMessage(null);
      setIsLoading(true);

      const historyForRequest: TutorConversationMessage[] = session.messages
        .slice(-DEFAULT_TUTOR_LIMITS.maxPromptHistoryTurns)
        .map((m) => ({
          role: m.role,
          content: m.content.slice(0, 3_900),
        }));

      const userChatEntry: TutorChatMessage = {
        id: createMessageId(),
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      onUpdateSession((prev) => ({
        ...prev,
        messages: [...prev.messages, userChatEntry],
      }));

      const requestPayload: TutorRequest = {
        lessonId: lesson.id,
        packId,
        locale,
        mode,
        userCode,
        userMessage: trimmed,
        lastExecution: lastExecution ?? undefined,
        hintLevel,
        conversationHistory: historyForRequest,
      };

      try {
        const reply: TutorResponse = await tutorClient.ask(
          requestPayload,
          lesson,
        );

        const assistantEntry: TutorChatMessage = {
          id: createMessageId(),
          role: "assistant",
          content: reply.message,
          mode: reply.mode,
          hintLevelUsed: reply.hintLevelUsed,
          notice: reply.notice,
          truncatedCode: reply.truncatedCode,
          createdAt: reply.generatedAt,
        };

        onUpdateSession((prev) => ({
          messages: [...prev.messages, assistantEntry],
          lastMode: reply.mode,
          lastProvider: reply.provider,
          lastNotice: reply.notice,
          quota: reply.quota ?? prev.quota,
        }));

        if (autoSpeakRef.current) {
          tts.speak(assistantEntry.id, reply.message);
        }
      } catch (err) {
        if (err instanceof TutorClientError) {
          setErrorMessage(err.message);
          if (err.quota) {
            onUpdateSession((prev) => ({ ...prev, quota: err.quota }));
          }
        } else {
          setErrorMessage(
            locale === "es"
              ? "No se pudo completar tu consulta al tutor. Intenta de nuevo."
              : "Could not complete your tutor request. Please try again.",
          );
        }
      } finally {
        setIsLoading(false);
      }
    },
    [
      isLoading,
      session.messages,
      onUpdateSession,
      lesson,
      packId,
      locale,
      userCode,
      lastExecution,
      hintLevel,
      tts,
      tutorClient,
    ],
  );

  const handleVoiceTranscript = useCallback(
    (transcript: string) => {
      const clean = transcript
        .trim()
        .slice(0, DEFAULT_TUTOR_LIMITS.maxUserMessageChars);
      if (!clean) return;
      const current = inputRef.current.trim();
      if (!current && !codeExceedsAccepted) {
        void sendTutorQuery("concept_question", clean);
        return;
      }
      setInputValue(
        `${current} ${clean}`.slice(0, DEFAULT_TUTOR_LIMITS.maxUserMessageChars),
      );
    },
    [codeExceedsAccepted, sendTutorQuery],
  );

  const voice = useVoiceInput({
    locale,
    onFinalTranscript: handleVoiceTranscript,
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!inputValue.trim() || messageExceedsLimit || codeExceedsAccepted) {
      return;
    }
    const text = inputValue;
    setInputValue("");
    void sendTutorQuery("concept_question", text);
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      if (!inputValue.trim() || messageExceedsLimit || codeExceedsAccepted) {
        return;
      }
      const text = inputValue;
      setInputValue("");
      void sendTutorQuery("concept_question", text);
    }
  };

  const handleClearConversation = () => {
    setErrorMessage(null);
    onUpdateSession((prev) => ({
      ...EMPTY_TUTOR_SESSION,
      quota: prev.quota,
    }));
  };

  const statusBadge = useMemo(() => {
    if (effectiveStatusMode === "offline_fallback") {
      return {
        tone: "warning" as const,
        label:
          locale === "es"
            ? "Modo local (sin conexión)"
            : "Local mode (offline)",
      };
    }
    if (effectiveStatusMode === "provider_unavailable") {
      return {
        tone: "warning" as const,
        label:
          locale === "es"
            ? "Modo local (sin API key)"
            : "Local mode (no API key)",
      };
    }
    if (effectiveStatusMode === "ai_provider") {
      const isMiAgente = Boolean(session.lastProvider?.startsWith("mi-agente"));
      return {
        tone: "success" as const,
        label: isMiAgente
          ? locale === "es"
            ? "Mi Agente IA conectado"
            : "Mi Agente AI connected"
          : locale === "es"
            ? "Tutor IA socrático conectado"
            : "Socratic AI tutor connected",
      };
    }
    return {
      tone: "neutral" as const,
      label:
        locale === "es"
          ? "Guía socrática (respaldo local activo)"
          : "Socratic guide (local fallback ready)",
    };
  }, [effectiveStatusMode, locale, session.lastProvider]);

  return (
    <section
      aria-labelledby="tutor-panel-heading"
      className="flex h-full min-h-0 flex-col bg-bg-primary text-text-primary"
    >
      {/* Header: title, honest mode status, clear button */}
      <div className="shrink-0 space-y-2 border-b border-border-subtle bg-bg-surface px-3 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
              <Bot className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="tutor-panel-heading"
                className="truncate text-sm font-semibold text-text-primary"
              >
                {locale === "es" ? "Tutor socrático" : "Socratic tutor"}
              </h2>
              <p className="truncate text-[11px] text-text-secondary">
                {locale === "es"
                  ? "Una pregunta guía a la vez · sin revelar la solución"
                  : "One guiding question at a time · never spoils the solution"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {tts.supported && (
              <button
                type="button"
                onClick={() => {
                  setAutoSpeak((prev) => {
                    const next = !prev;
                    if (!next) tts.stopSpeaking();
                    return next;
                  });
                }}
                aria-pressed={autoSpeak}
                aria-label={
                  autoSpeak
                    ? locale === "es"
                      ? "Desactivar lectura automática"
                      : "Disable auto-read"
                    : locale === "es"
                      ? "Activar lectura automática"
                      : "Enable auto-read"
                }
                title={
                  autoSpeak
                    ? locale === "es"
                      ? "Lectura automática activa"
                      : "Auto-read active"
                    : locale === "es"
                      ? "Leer respuestas en voz alta"
                      : "Read answers aloud"
                }
                className={`inline-flex shrink-0 items-center justify-center rounded-md border p-1 transition-colors ${
                  autoSpeak
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-border-subtle bg-bg-elevated text-text-secondary hover:border-accent hover:text-text-primary"
                }`}
              >
                {autoSpeak ? (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            )}
            {openInAgenteUrl && (
              <a
                href={openInAgenteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border-subtle bg-bg-elevated px-2 py-1 text-[11px] font-medium text-text-secondary transition-colors hover:border-accent hover:text-accent"
              >
                <span>{locale === "es" ? "Mi Agente" : "Mi Agente"}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
            {session.messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearConversation}
                disabled={isLoading}
                aria-label={
                  locale === "es"
                    ? "Limpiar conversación del tutor"
                    : "Clear tutor conversation"
                }
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border-subtle bg-bg-elevated px-2 py-1 text-[11px] font-medium text-text-secondary transition-colors hover:border-accent hover:text-text-primary disabled:opacity-50"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>{locale === "es" ? "Limpiar" : "Clear"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Honest connection / local-mode status & quota strip */}
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]"
        >
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-medium ${
              statusBadge.tone === "success"
                ? "border-status-success/40 bg-status-success/10 text-status-success"
                : statusBadge.tone === "warning"
                  ? "border-status-warning/40 bg-status-warning/10 text-status-warning"
                  : "border-border-subtle bg-bg-elevated text-text-secondary"
            }`}
          >
            {effectiveStatusMode === "offline_fallback" ? (
              <WifiOff className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>{statusBadge.label}</span>
          </span>

          {session.quota && (
            <span className="font-mono text-text-secondary">
              {locale === "es"
                ? `Cuota hoy: ${session.quota.remainingDaily}/${session.quota.dailyLimit}`
                : `Today left: ${session.quota.remainingDaily}/${session.quota.dailyLimit}`}
            </span>
          )}
        </div>

        {/* Honest fallback explanation banner when operating locally/without API key */}
        {(effectiveStatusMode === "offline_fallback" ||
          effectiveStatusMode === "provider_unavailable") && (
          <div className="space-y-1.5 rounded-lg border border-status-warning/40 bg-status-warning/10 px-2.5 py-2 text-[11px] leading-relaxed text-text-primary">
            <p>
              {needsSignInForAgente
                ? locale === "es"
                  ? "Inicia sesión para activar el Tutor IA con Mi Agente. Mientras tanto sigues teniendo pistas socráticas locales."
                  : "Sign in to enable the Mi Agente AI Tutor. Local Socratic hints remain available in the meantime."
                : (session.lastNotice ??
                  (!isOnline
                    ? locale === "es"
                      ? "Estás sin conexión: las respuestas se generan localmente usando las pistas y diagnósticos guardados en la lección."
                      : "You are offline: answers are generated locally using the lesson's saved hints and diagnostics."
                    : locale === "es"
                      ? "Sin proveedor IA conectado: el tutor responde en modo local con las pistas progresivas de esta lección."
                      : "No AI provider connected: the tutor is replying in local mode using this lesson's progressive hints."))}
            </p>
            {needsSignInForAgente && (
              <Link
                href="/progress"
                className="inline-flex items-center gap-1 font-semibold text-accent-text underline underline-offset-2 hover:opacity-90"
              >
                {locale === "es" ? "Ir a iniciar sesión" : "Go to sign in"}
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Scrollable conversation area */}
      <div
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-busy={isLoading}
        aria-label={
          locale === "es"
            ? "Conversación con el tutor socrático"
            : "Conversation with Socratic tutor"
        }
        className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 sm:p-4"
      >
        {/* Clear privacy notice */}
        <div
          role="note"
          aria-label={locale === "es" ? "Aviso de privacidad" : "Privacy notice"}
          className="flex items-start gap-2 rounded-xl border border-border-subtle bg-bg-surface p-2.5 text-xs text-text-secondary"
        >
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-accent"
            aria-hidden="true"
          />
          <div className="min-w-0 space-y-1">
            <p className="font-semibold text-text-primary">
              {locale === "es"
                ? "Privacidad y control de envío"
                : "Privacy & send control"}
            </p>
            <p className="leading-relaxed">
              {locale === "es"
                ? "Solo al pulsar «Enviar» o un botón rápido se comparte tu pregunta, tu fragmento actual de código (hasta 4 000 caracteres para el modelo) y el último error de ejecución. No enviamos nada mientras escribes ni exponemos llaves API en el navegador."
                : "Only when you click \"Send\" or a quick action are your question, current code snippet (up to 4,000 chars sent to the model), and latest execution error shared. Nothing is sent while typing and no API keys exist in the browser."}
            </p>
            <p className="font-mono text-[11px] text-text-secondary">
              {locale === "es"
                ? `Adjunto al enviar: ${language} (${codeCharCount} car.)${hasExecutionError ? " + último error" : ""}`
                : `Attached on send: ${language} (${codeCharCount} chars)${hasExecutionError ? " + latest error" : ""}`}
              {codeWillBeTruncated && !codeExceedsAccepted
                ? locale === "es"
                  ? " · se recortará a 4 000 car."
                  : " · will be trimmed to 4,000 chars"
                : ""}
            </p>
          </div>
        </div>

        {/* Empty welcome card */}
        {session.messages.length === 0 && (
          <div className="rounded-xl border border-dashed border-border-subtle bg-bg-surface/70 p-3 text-xs leading-relaxed text-text-secondary">
            <p className="font-semibold text-text-primary">
              {locale === "es"
                ? "¿Cómo te puedo ayudar en esta lección?"
                : "How can I help with this lesson?"}
            </p>
            <p className="mt-1">
              {locale === "es"
                ? "Elige uno de los botones rápidos o haz una pregunta concreta sobre tu código. Te guiaré con una pregunta o pista breve a la vez para que descubras la solución por tu cuenta."
                : "Pick one of the quick buttons below or ask a specific question about your code. I will guide you with one short question or clue at a time so you discover the solution yourself."}
            </p>
          </div>
        )}

        {/* Messages list */}
        {session.messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <article
              key={msg.id}
              aria-label={
                isUser
                  ? locale === "es"
                    ? "Tu pregunta"
                    : "Your question"
                  : locale === "es"
                    ? "Respuesta del tutor"
                    : "Tutor reply"
              }
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[92%] rounded-xl border px-3 py-2.5 text-xs ${
                  isUser
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border-subtle bg-bg-surface text-text-primary"
                }`}
              >
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wide opacity-80">
                  <span>
                    {isUser
                      ? locale === "es"
                        ? "Tú"
                        : "You"
                      : locale === "es"
                        ? "Tutor socrático"
                        : "Socratic tutor"}
                  </span>
                  {!isUser && (
                    <div className="flex items-center gap-2">
                      {msg.hintLevelUsed && (
                        <span className="font-mono">
                          {locale === "es"
                            ? `Nivel ${msg.hintLevelUsed}/3`
                            : `Level ${msg.hintLevelUsed}/3`}
                        </span>
                      )}
                      {tts.supported && (
                        <button
                          type="button"
                          onClick={() => tts.toggleSpeak(msg.id, msg.content)}
                          aria-label={
                            tts.speakingId === msg.id || tts.loadingId === msg.id
                              ? locale === "es"
                                ? "Detener lectura"
                                : "Stop reading"
                              : locale === "es"
                                ? "Escuchar respuesta"
                                : "Listen to answer"
                          }
                          className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-[10px] font-medium normal-case tracking-normal text-text-secondary transition-colors hover:bg-bg-elevated hover:text-accent"
                        >
                          {tts.loadingId === msg.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          ) : tts.speakingId === msg.id ? (
                            <VolumeX className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Volume2 className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>
                            {tts.loadingId === msg.id
                              ? locale === "es"
                                ? "Cargando…"
                                : "Loading…"
                              : tts.speakingId === msg.id
                                ? locale === "es"
                                  ? "Detener"
                                  : "Stop"
                                : locale === "es"
                                  ? "Escuchar"
                                  : "Listen"}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {isUser ? (
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {msg.content}
                  </p>
                ) : (
                  <MarkdownContent
                    content={msg.content}
                    className="text-xs text-text-primary"
                  />
                )}

                {!isUser && msg.truncatedCode && (
                  <p className="mt-2 border-t border-border-subtle pt-1.5 text-[11px] text-text-secondary">
                    {locale === "es"
                      ? "Nota: tu código se recortó a 4 000 caracteres para mantener el consumo de tokens controlado."
                      : "Note: your code was trimmed to 4,000 characters to stay within the token budget."}
                  </p>
                )}
              </div>
            </article>
          );
        })}

        {isLoading && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-surface px-3 py-2 text-xs text-text-secondary">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" aria-hidden="true" />
            <span>
              {locale === "es"
                ? "Preparando una pregunta guía..."
                : "Preparing a guiding question..."}
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom controls: quick buttons, hint level, error alert & composer */}
      <div className="shrink-0 space-y-2.5 border-t border-border-subtle bg-bg-surface p-3">
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-status-error/40 bg-status-error/10 px-2.5 py-2 text-xs text-status-error"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <p className="leading-snug">{errorMessage}</p>
          </div>
        )}

        {codeExceedsAccepted && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-status-warning/40 bg-status-warning/10 px-2.5 py-2 text-xs text-status-warning"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <p className="leading-snug">
              {locale === "es"
                ? `Tu código supera los ${DEFAULT_TUTOR_LIMITS.maxAcceptedCodeChars} caracteres permitidos por el tutor. Reduce texto innecesario antes de consultar.`
                : `Your code exceeds the tutor's ${DEFAULT_TUTOR_LIMITS.maxAcceptedCodeChars}-character limit. Trim extra text before asking.`}
            </p>
          </div>
        )}

        {/* Quick Socratic help buttons */}
        <div
          role="group"
          aria-label={
            locale === "es"
              ? "Acciones rápidas de ayuda socrática"
              : "Quick Socratic help actions"
          }
          className="flex flex-wrap gap-1.5"
        >
          {QUICK_ACTIONS.map(({ id, mode, label, prompt, Icon }) => (
            <button
              key={id}
              type="button"
              disabled={isLoading || codeExceedsAccepted}
              onClick={() => void sendTutorQuery(mode, prompt[locale])}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-left text-xs font-medium text-text-primary transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              <span>{label[locale]}</span>
            </button>
          ))}
        </div>

        {/* Hint level selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-medium text-text-secondary">
            {locale === "es" ? "Nivel de guía:" : "Guidance depth:"}
          </span>
          <div
            role="group"
            aria-label={
              locale === "es" ? "Nivel de pista del tutor" : "Tutor hint level"
            }
            className="inline-flex items-center gap-1"
          >
            {HINT_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                aria-pressed={hintLevel === lvl}
                onClick={() => setHintLevel(lvl)}
                className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold transition-colors ${
                  hintLevel === lvl
                    ? "bg-accent text-accent-foreground"
                    : "border border-border-subtle bg-bg-primary text-text-secondary hover:text-text-primary"
                }`}
              >
                {locale === "es" ? `N${lvl}` : `L${lvl}`}
              </button>
            ))}
          </div>
        </div>

        {voice.isListening && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-2 rounded-lg border border-accent/50 bg-accent/10 px-2.5 py-1.5 text-[11px] text-text-primary"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-accent" />
              <span className="font-semibold text-accent">
                {locale === "es" ? "Escuchando…" : "Listening…"}
              </span>
              {voice.interimText && (
                <span className="truncate text-text-secondary">
                  {voice.interimText}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={voice.stop}
              className="shrink-0 rounded border border-accent/40 px-2 py-0.5 text-[10px] font-semibold text-accent"
            >
              {locale === "es" ? "Detener" : "Stop"}
            </button>
          </div>
        )}

        {voice.error && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-status-warning/40 bg-status-warning/10 px-2.5 py-1.5 text-[11px] text-text-primary">
            <span>{voice.error}</span>
            <button
              type="button"
              onClick={voice.clearError}
              className="shrink-0 font-semibold underline"
            >
              {locale === "es" ? "Cerrar" : "Close"}
            </button>
          </div>
        )}

        {/* Message form */}
        <form onSubmit={handleSubmit} className="space-y-1.5">
          <label htmlFor="tutor-message-input" className="sr-only">
            {locale === "es"
              ? "Escribe tu pregunta para el tutor socrático"
              : "Type your question for the Socratic tutor"}
          </label>
          <div className="flex items-end gap-2">
            <textarea
              id="tutor-message-input"
              rows={2}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleTextareaKeyDown}
              disabled={isLoading}
              maxLength={DEFAULT_TUTOR_LIMITS.maxUserMessageChars + 100}
              aria-describedby="tutor-input-meta"
              placeholder={
                locale === "es"
                  ? "Pregunta o dicta una orden..."
                  : "Ask or speak a command..."
              }
              className="min-w-0 flex-1 resize-none rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-accent"
            />
            <button
              type="button"
              disabled={isLoading || !voice.supported || codeExceedsAccepted}
              onClick={() => (voice.isListening ? voice.stop() : voice.start())}
              aria-label={
                !voice.supported
                  ? locale === "es"
                    ? "Micrófono no disponible en este navegador"
                    : "Microphone not supported in this browser"
                  : voice.isListening
                    ? locale === "es"
                      ? "Detener micrófono"
                      : "Stop microphone"
                    : locale === "es"
                      ? "Hablar para dar una orden"
                      : "Speak a command"
              }
              title={
                !voice.supported
                  ? locale === "es"
                    ? "Usa Chrome o Edge para dictado por voz"
                    : "Use Chrome or Edge for voice input"
                  : voice.isListening
                    ? locale === "es"
                      ? "Detener micrófono"
                      : "Stop microphone"
                    : locale === "es"
                      ? "Dar orden por voz"
                      : "Voice command"
              }
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                voice.isListening
                  ? "animate-pulse border-accent bg-accent text-accent-foreground"
                  : "border-border-subtle bg-bg-elevated text-text-secondary hover:border-accent hover:text-accent"
              }`}
            >
              {voice.isListening ? (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="submit"
              disabled={
                isLoading ||
                messageCharCount === 0 ||
                messageExceedsLimit ||
                codeExceedsAccepted
              }
              aria-label={
                locale === "es"
                  ? "Enviar pregunta al tutor"
                  : "Send question to tutor"
              }
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-accent-foreground transition-opacity hover:opacity-95 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{locale === "es" ? "Enviar" : "Send"}</span>
            </button>
          </div>
          <div
            id="tutor-input-meta"
            className="flex items-center justify-between gap-2 text-[10px] text-text-secondary"
          >
            <span>
              {locale === "es"
                ? "Ctrl+Enter para enviar"
                : "Ctrl+Enter to send"}
            </span>
            <span
              className={`font-mono ${
                messageExceedsLimit ? "font-semibold text-status-error" : ""
              }`}
            >
              {messageCharCount}/{DEFAULT_TUTOR_LIMITS.maxUserMessageChars}
            </span>
          </div>
        </form>
      </div>
    </section>
  );
}
