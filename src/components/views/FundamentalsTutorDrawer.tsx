"use client";

import {
  AlertCircle,
  Bot,
  ExternalLink,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  X,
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
import { MarkdownContent } from "@/components/workspace/MarkdownContent";
import type {
  FundamentalsLevel,
  FundamentalsModule,
} from "@/content/fundamentals-guide";
import {
  type AgenteStudyLevel,
  buildOpenInAgenteUrl,
} from "@/lib/ai/agente-link";
import { createBrowserTutorClient } from "@/lib/ai/client";
import { DEFAULT_TUTOR_LIMITS } from "@/lib/ai/limits";
import {
  TutorClientError,
  type TutorDeliveryMode,
} from "@/lib/ai/types";
import type { Locale, TutorConversationMessage } from "@/lib/contracts";

interface FundamentalsTutorDrawerProps {
  module: FundamentalsModule;
  locale: Locale;
}

interface DrawerMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: TutorDeliveryMode;
  notice?: string;
}

interface ModuleThreadState {
  messages: DrawerMessage[];
  lastMode: TutorDeliveryMode | null;
  lastProvider?: string;
  lastNotice?: string;
}

const EMPTY_THREAD: ModuleThreadState = {
  messages: [],
  lastMode: null,
};

function mapModuleLevelToAgente(level: FundamentalsLevel): AgenteStudyLevel {
  if (level === "zero" || level === "basic") return "principiante";
  if (level === "pro_foundations") return "avanzado";
  return "intermedio";
}

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `fund-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const QUICK_PROMPTS = [
  {
    id: "analogy",
    label: {
      es: "Analogía cotidiana",
      en: "Everyday analogy",
    },
    prompt: {
      es: "Explícamelo con una analogía cotidiana",
      en: "Explain this to me with an everyday analogy",
    },
  },
  {
    id: "example",
    label: {
      es: "Ejemplo práctico",
      en: "Practical example",
    },
    prompt: {
      es: "Dame un ejemplo práctico corto",
      en: "Give me a short practical example",
    },
  },
  {
    id: "check",
    label: {
      es: "Pregunta de comprobación",
      en: "Check question",
    },
    prompt: {
      es: "Hazme una pregunta rápida para comprobar si entendí",
      en: "Ask me a quick question to check if I understood",
    },
  },
] as const;

export function FundamentalsTutorDrawer({
  module,
  locale,
}: FundamentalsTutorDrawerProps) {
  const auth = useAuthSync();
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [threadsByModule, setThreadsByModule] = useState<
    Record<string, ModuleThreadState>
  >({});

  const [tutorClient] = useState(() => createBrowserTutorClient());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const thread = threadsByModule[module.id] ?? EMPTY_THREAD;
  const agenteLevel = useMemo(
    () => mapModuleLevelToAgente(module.level),
    [module.level],
  );
  const openInAgenteUrl = useMemo(
    () =>
      buildOpenInAgenteUrl({
        topic: module.title[locale],
        level: agenteLevel,
      }),
    [module.title, locale, agenteLevel],
  );

  // Close drawer on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  // Auto-scroll when messages arrive
  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [isOpen, thread.messages.length, isLoading]);

  const sendQuestion = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isLoading) return;

      const currentModuleId = module.id;
      setErrorMessage(null);
      setIsLoading(true);

      const historyForRequest: TutorConversationMessage[] = (
        threadsByModule[currentModuleId]?.messages ?? []
      )
        .slice(-DEFAULT_TUTOR_LIMITS.maxPromptHistoryTurns)
        .map((m) => ({
          role: m.role,
          content: m.content.slice(0, 3_900),
        }));

      const userMsg: DrawerMessage = {
        id: createId(),
        role: "user",
        content: trimmed,
      };

      setThreadsByModule((prev) => {
        const current = prev[currentModuleId] ?? EMPTY_THREAD;
        return {
          ...prev,
          [currentModuleId]: {
            ...current,
            messages: [...current.messages, userMsg],
          },
        };
      });

      try {
        const reply = await tutorClient.ask({
          lessonId: currentModuleId,
          packId: "pack-fundamentals",
          locale,
          mode: "concept_question",
          userCode: "",
          userMessage: trimmed,
          hintLevel: 1,
          conversationHistory: historyForRequest,
          topicContext: {
            title: module.title[locale],
            summary: module.summary[locale].slice(0, 580),
            level: agenteLevel,
          },
        });

        const assistantMsg: DrawerMessage = {
          id: createId(),
          role: "assistant",
          content: reply.message,
          mode: reply.mode,
          notice: reply.notice,
        };

        setThreadsByModule((prev) => {
          const current = prev[currentModuleId] ?? EMPTY_THREAD;
          return {
            ...prev,
            [currentModuleId]: {
              messages: [...current.messages, assistantMsg],
              lastMode: reply.mode,
              lastProvider: reply.provider,
              lastNotice: reply.notice,
            },
          };
        });
      } catch (err) {
        if (err instanceof TutorClientError) {
          setErrorMessage(err.message);
        } else {
          setErrorMessage(
            locale === "es"
              ? "No se pudo consultar al tutor. Intenta de nuevo."
              : "Could not reach the tutor. Please try again.",
          );
        }
      } finally {
        setIsLoading(false);
      }
    },
    [agenteLevel, isLoading, locale, module, threadsByModule, tutorClient],
  );

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    const text = inputValue;
    setInputValue("");
    void sendQuestion(text);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      if (!inputValue.trim()) return;
      const text = inputValue;
      setInputValue("");
      void sendQuestion(text);
    }
  };

  const handleClear = () => {
    setErrorMessage(null);
    setThreadsByModule((prev) => ({
      ...prev,
      [module.id]: EMPTY_THREAD,
    }));
  };

  const isMiAgenteConnected =
    thread.lastMode === "ai_provider" &&
    Boolean(thread.lastProvider?.startsWith("mi-agente"));
  const needsSignIn = auth.configured && !auth.user;

  return (
    <>
      {/* Floating trigger button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={
            locale === "es"
              ? `Abrir Tutor IA para ${module.title.es}`
              : `Open AI Tutor for ${module.title.en}`
          }
          className="studio-btn-3d fixed bottom-24 right-4 z-40 inline-flex min-h-12 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold shadow-lg lg:bottom-6 lg:right-6"
        >
          <Bot className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{locale === "es" ? "Tutor IA" : "AI Tutor"}</span>
          <Sparkles className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden="true" />
        </button>
      )}

      {/* Slide-over drawer dialog */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
          onClick={() => setIsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="fundamentals-tutor-heading"
            className="flex h-full w-full max-w-md flex-col border-l border-border-subtle bg-bg-primary text-text-primary shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <header className="shrink-0 space-y-2 border-b border-border-subtle bg-bg-surface px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                    <Bot className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2
                      id="fundamentals-tutor-heading"
                      className="truncate text-sm font-bold text-text-primary"
                    >
                      {locale === "es" ? "Tutor IA" : "AI Tutor"} · {module.order}.{" "}
                      {module.title[locale]}
                    </h2>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${
                          isMiAgenteConnected
                            ? "border-status-success/40 bg-status-success/10 text-status-success"
                            : thread.lastMode === "ai_provider"
                              ? "border-status-success/40 bg-status-success/10 text-status-success"
                              : "border-border-subtle bg-bg-elevated text-text-secondary"
                        }`}
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {isMiAgenteConnected
                            ? locale === "es"
                              ? "Mi Agente conectado"
                              : "Mi Agente connected"
                            : thread.lastMode === "provider_unavailable" ||
                                thread.lastMode === "offline_fallback"
                              ? locale === "es"
                                ? "Modo local"
                                : "Local mode"
                              : locale === "es"
                                ? "Listo con Mi Agente"
                                : "Ready with Mi Agente"}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {thread.messages.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClear}
                      disabled={isLoading}
                      aria-label={
                        locale === "es"
                          ? "Limpiar conversación"
                          : "Clear conversation"
                      }
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-text-secondary transition-colors hover:border-accent hover:text-text-primary disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label={
                      locale === "es" ? "Cerrar Tutor IA" : "Close AI Tutor"
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated text-text-secondary transition-colors hover:border-accent hover:text-text-primary"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {openInAgenteUrl && (
                <a
                  href={openInAgenteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated px-2.5 py-1 text-[11px] font-semibold text-text-secondary transition-colors hover:border-accent hover:text-accent"
                >
                  <span>
                    {locale === "es"
                      ? "Abrir en Mi Agente"
                      : "Open in Mi Agente"}
                  </span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}

              {needsSignIn && (
                <div className="rounded-lg border border-status-warning/40 bg-status-warning/10 px-2.5 py-2 text-[11px] leading-relaxed text-text-primary">
                  <p>
                    {locale === "es"
                      ? "Inicia sesión en Kubo para activar las respuestas de tu Tutor IA (Mi Agente). Mientras tanto puedes usar el modo local."
                      : "Sign in to Kubo to unlock AI responses from Mi Agente. Local mode stays available meanwhile."}
                  </p>
                  <Link
                    href="/progress"
                    onClick={() => setIsOpen(false)}
                    className="mt-1 inline-flex font-semibold text-accent-text underline underline-offset-2"
                  >
                    {locale === "es" ? "Iniciar sesión" : "Sign in"}
                  </Link>
                </div>
              )}
            </header>

            {/* Messages area */}
            <div
              role="log"
              aria-live="polite"
              aria-busy={isLoading}
              className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4"
            >
              {thread.messages.length === 0 && (
                <div className="rounded-xl border border-dashed border-border-subtle bg-bg-surface/70 p-3 text-xs leading-relaxed text-text-secondary">
                  <p className="font-semibold text-text-primary">
                    {locale === "es"
                      ? `¿Qué duda tienes sobre "${module.title.es}"?`
                      : `Any question about "${module.title.en}"?`}
                  </p>
                  <p className="mt-1">
                    {locale === "es"
                      ? "Usa uno de los accesos rápidos o escribe tu pregunta. El tutor conoce el resumen y nivel de este módulo."
                      : "Pick a quick prompt below or type your question. The tutor already has this module's summary and level."}
                  </p>
                </div>
              )}

              {thread.messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <article
                    key={msg.id}
                    className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[92%] rounded-xl border px-3 py-2.5 text-xs ${
                        isUser
                          ? "border-accent bg-accent text-accent-foreground"
                          : "border-border-subtle bg-bg-surface text-text-primary"
                      }`}
                    >
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide opacity-80">
                        {isUser
                          ? locale === "es"
                            ? "Tú"
                            : "You"
                          : locale === "es"
                            ? "Tutor IA"
                            : "AI Tutor"}
                      </p>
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
                      {!isUser &&
                        (msg.notice ||
                          (needsSignIn &&
                            msg.mode === "provider_unavailable")) && (
                          <p className="mt-2 border-t border-border-subtle pt-1.5 text-[10px] text-text-secondary">
                            {needsSignIn && msg.mode === "provider_unavailable"
                              ? locale === "es"
                                ? "Inicia sesión en Kubo para recibir respuestas de Mi Agente."
                                : "Sign in to Kubo to receive responses from Mi Agente."
                              : msg.notice}
                          </p>
                        )}
                    </div>
                  </article>
                );
              })}

              {isLoading && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-surface px-3 py-2 text-xs text-text-secondary">
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin text-accent"
                    aria-hidden="true"
                  />
                  <span>
                    {locale === "es"
                      ? "Consultando a Mi Agente..."
                      : "Asking Mi Agente..."}
                  </span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick chips + composer */}
            <div className="shrink-0 space-y-2.5 border-t border-border-subtle bg-bg-surface p-3">
              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-status-error/40 bg-status-error/10 px-2.5 py-2 text-xs text-status-error"
                >
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <p>{errorMessage}</p>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => void sendQuestion(item.prompt[locale])}
                    className="rounded-lg border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-[11px] font-medium text-text-primary transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
                  >
                    {item.label[locale]}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="space-y-1.5">
                <label htmlFor="fundamentals-tutor-input" className="sr-only">
                  {locale === "es"
                    ? "Escribe tu pregunta sobre este módulo"
                    : "Type your question about this module"}
                </label>
                <div className="flex items-end gap-2">
                  <textarea
                    id="fundamentals-tutor-input"
                    rows={2}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isLoading}
                    maxLength={DEFAULT_TUTOR_LIMITS.maxUserMessageChars}
                    placeholder={
                      locale === "es"
                        ? "Pregunta sobre este módulo..."
                        : "Ask about this module..."
                    }
                    className="min-w-0 flex-1 resize-none rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-accent"
                  />
                  <button
                    type="submit"
                    disabled={isLoading || !inputValue.trim()}
                    aria-label={locale === "es" ? "Enviar" : "Send"}
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-accent-foreground transition-opacity hover:opacity-95 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{locale === "es" ? "Enviar" : "Send"}</span>
                  </button>
                </div>
                <p className="text-[10px] text-text-secondary">
                  {locale === "es"
                    ? "Ctrl+Enter para enviar"
                    : "Ctrl+Enter to send"}
                </p>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
