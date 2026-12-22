"use client";

import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { type FormEvent, useState, useSyncExternalStore } from "react";
import { useAppPreferences, useAuthSync } from "@/components/shell";

interface AccountSyncCardProps {
  onSyncApplied?: () => Promise<void> | void;
}

type AuthTab = "password" | "magic_link";
type PasswordMode = "sign_in" | "sign_up" | "reset";

function subscribeNoop(): () => void {
  return () => {};
}

function getAuthQueryParamSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("auth");
}

function getAuthQueryParamServerSnapshot(): string | null {
  return null;
}

function formatSyncTimestamp(iso: string, locale: "es" | "en"): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-US", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function AccountSyncCard({ onSyncApplied }: AccountSyncCardProps) {
  const { preferences } = useAppPreferences();
  const locale = preferences.locale;
  const {
    configured,
    loading,
    user,
    syncStatus,
    pendingCount,
    lastSyncedAt,
    lastError,
    passwordRecoveryPending,
    signInWithPassword,
    signUpWithPassword,
    signInWithMagicLink,
    signInWithOAuth,
    requestPasswordReset,
    updatePassword,
    clearPasswordRecovery,
    signOut,
    syncNow,
  } = useAuthSync();

  const [authTab, setAuthTab] = useState<AuthTab>("password");
  const [passwordMode, setPasswordMode] = useState<PasswordMode>("sign_in");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showChangePassword, setShowChangePassword] = useState<boolean>(false);
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [oauthBusy, setOauthBusy] = useState<"google" | "github" | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error" | "info";
    text: string;
  } | null>(null);

  // Read `?auth=` status from `/auth/callback` without breaking static prerendering
  const authQueryParam = useSyncExternalStore(
    subscribeNoop,
    getAuthQueryParamSnapshot,
    getAuthQueryParamServerSnapshot,
  );

  const callbackNotice: {
    tone: "success" | "error" | "info";
    text: string;
  } | null =
    authQueryParam === "connected"
      ? {
          tone: "success",
          text:
            locale === "es"
              ? "Sesión iniciada correctamente. Tus datos locales se están sincronizando."
              : "Signed in successfully. Your local data is syncing now.",
        }
      : authQueryParam === "recovery"
        ? {
            tone: "info",
            text:
              locale === "es"
                ? "Enlace de recuperación verificado. Escribe tu nueva contraseña abajo."
                : "Recovery link verified. Enter your new password below.",
          }
        : authQueryParam === "error"
        ? {
            tone: "error",
            text:
              locale === "es"
                ? "No se pudo confirmar el enlace de inicio de sesión. Intenta nuevamente."
                : "Could not confirm the sign-in link. Please try again.",
          }
        : authQueryParam === "local_only"
          ? {
              tone: "info",
              text:
                locale === "es"
                  ? "Supabase no está configurado en este entorno. Sigues trabajando en modo local."
                  : "Supabase is not configured in this environment. You remain in local mode.",
            }
          : null;

  const displayedFeedback = feedback ?? callbackNotice;

  const statusBadge =
    syncStatus === "syncing"
      ? {
          label: locale === "es" ? "Sincronizando..." : "Syncing...",
          className:
            "bg-badge-accent-bg text-badge-accent-text border-badge-accent-border",
          Icon: Loader2,
          spin: true,
        }
      : syncStatus === "synced" && user
        ? {
            label: locale === "es" ? "Sincronizado" : "Synced",
            className:
              "bg-badge-success-bg text-badge-success-text border-badge-success-border",
            Icon: CheckCircle2,
            spin: false,
          }
        : syncStatus === "pending_connection"
          ? {
              label:
                locale === "es"
                  ? "Pendiente de conexión"
                  : "Pending connection",
              className:
                "bg-badge-warning-bg text-badge-warning-text border-badge-warning-border",
              Icon: CloudOff,
              spin: false,
            }
          : syncStatus === "error"
            ? {
                label:
                  locale === "es"
                    ? "Error de sincronización"
                    : "Sync error",
                className:
                  "bg-badge-error-bg text-badge-error-text border-badge-error-border",
                Icon: CloudOff,
                spin: false,
              }
            : {
                label: locale === "es" ? "Modo local" : "Local mode",
                className: "bg-bg-elevated text-text-secondary border-border-subtle",
                Icon: HardDrive,
                spin: false,
              };

  const StatusIcon = statusBadge.Icon;

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) return;

    if (passwordMode === "reset") {
      setSubmitting(true);
      setFeedback(null);
      try {
        const result = await requestPasswordReset(email);
        if (!result.ok) {
          setFeedback({
            tone: "error",
            text:
              result.message ??
              (locale === "es"
                ? "No se pudo enviar el enlace de recuperación."
                : "Could not send the recovery link."),
          });
          return;
        }
        setFeedback({
          tone: "success",
          text:
            result.message ??
            (locale === "es"
              ? "Revisa tu correo para restablecer tu contraseña."
              : "Check your email to reset your password."),
        });
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const result =
        passwordMode === "sign_in"
          ? await signInWithPassword(email, password)
          : await signUpWithPassword(email, password);

      if (!result.ok) {
        setFeedback({
          tone: "error",
          text:
            result.message ??
            (locale === "es"
              ? "No se pudo completar la autenticación."
              : "Could not complete authentication."),
        });
        return;
      }

      if (result.needsEmailConfirmation && result.message) {
        setFeedback({ tone: "info", text: result.message });
      } else {
        setFeedback({
          tone: "success",
          text:
            locale === "es"
              ? "Sesión iniciada. Tus datos locales se combinan con tu cuenta."
              : "Signed in. Your local data is being merged with your account.",
        });
        setPassword("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePasswordSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (newPassword.length < 6) {
      setFeedback({
        tone: "error",
        text:
          locale === "es"
            ? "La nueva contraseña debe tener al menos 6 caracteres."
            : "The new password must be at least 6 characters long.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({
        tone: "error",
        text:
          locale === "es"
            ? "Las contraseñas no coinciden."
            : "Passwords do not match.",
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const result = await updatePassword(newPassword);
      if (!result.ok) {
        setFeedback({
          tone: "error",
          text:
            result.message ??
            (locale === "es"
              ? "No se pudo actualizar la contraseña."
              : "Could not update the password."),
        });
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setShowChangePassword(false);
      setFeedback({
        tone: "success",
        text:
          result.message ??
          (locale === "es"
            ? "Contraseña actualizada correctamente."
            : "Password updated successfully."),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelPasswordChange = () => {
    clearPasswordRecovery();
    setShowChangePassword(false);
    setNewPassword("");
    setConfirmPassword("");
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  const handleMagicLinkSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const result = await signInWithMagicLink(email);
      if (!result.ok) {
        setFeedback({
          tone: "error",
          text:
            result.message ??
            (locale === "es"
              ? "No se pudo enviar el enlace mágico."
              : "Could not send the magic link."),
        });
        return;
      }

      setFeedback({
        tone: "success",
        text:
          result.message ??
          (locale === "es"
            ? "Revisa tu correo para abrir el enlace mágico."
            : "Check your email to open the magic link."),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuth = async (provider: "google" | "github") => {
    setOauthBusy(provider);
    setFeedback(null);
    try {
      const result = await signInWithOAuth(provider);
      if (!result.ok) {
        setFeedback({
          tone: "error",
          text:
            result.message ??
            (locale === "es"
              ? `No se pudo iniciar sesión con ${provider}.`
              : `Could not sign in with ${provider}.`),
        });
      }
    } finally {
      setOauthBusy(null);
    }
  };

  const handleSyncNow = async () => {
    setFeedback(null);
    await syncNow();
    if (onSyncApplied) {
      await onSyncApplied();
    }
  };

  const handleSignOut = async () => {
    setFeedback(null);
    await signOut();
    setFeedback({
      tone: "info",
      text:
        locale === "es"
          ? "Sesión cerrada. Tu progreso y borradores siguen guardados localmente en este dispositivo."
          : "Signed out. Your progress and drafts remain saved locally on this device.",
    });
  };

  return (
    <section
      id="account-sync"
      aria-labelledby="account-sync-heading"
      className="scroll-mt-20 space-y-4 rounded-2xl border border-border-subtle bg-bg-surface p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <Cloud
              className="h-5 w-5 shrink-0 text-accent-text"
              aria-hidden="true"
            />
            <h2
              id="account-sync-heading"
              className="text-lg font-bold tracking-tight text-text-primary"
            >
              {locale === "es"
                ? "Cuenta y sincronización"
                : "Account & sync"}
            </h2>
          </div>
          <p className="max-w-2xl text-xs leading-relaxed text-text-secondary sm:text-sm">
            {locale === "es"
              ? "La cuenta es opcional. Siempre guardamos primero en tu navegador (IndexedDB) y sincronizamos en segundo plano cuando tienes conexión."
              : "Accounts are optional. Changes are always saved locally first (IndexedDB) and synced in the background when online."}
          </p>
        </div>

        <span
          role="status"
          aria-live="polite"
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${statusBadge.className}`}
        >
          <StatusIcon
            className={`h-3.5 w-3.5 shrink-0 ${statusBadge.spin ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>{statusBadge.label}</span>
        </span>
      </div>

      {/* State 1: Supabase credentials not configured (100% local mode) */}
      {!configured ? (
        <div className="space-y-2 rounded-xl border border-border-subtle bg-bg-primary p-4">
          <div className="flex items-start gap-2.5">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-accent-text"
              aria-hidden="true"
            />
            <div className="space-y-1 text-xs leading-relaxed text-text-secondary">
              <p className="font-semibold text-text-primary">
                {locale === "es"
                  ? "Funcionando 100 % en modo local (IndexedDB)"
                  : "Running 100% in local mode (IndexedDB)"}
              </p>
              <p>
                {locale === "es"
                  ? "No hay credenciales de Supabase configuradas en este entorno. Tus lecciones, módulos de Fundamentos, borradores y preferencias se guardan sin errores en este navegador y puedes respaldarlos con JSON abajo."
                  : "No Supabase credentials are configured in this environment. Your lessons, Fundamentals modules, drafts, and preferences are saved locally with no errors, and you can back them up as JSON below."}
              </p>
              <p className="pt-1 font-mono text-[11px] text-text-primary">
                NEXT_PUBLIC_SUPABASE_URL · NEXT_PUBLIC_SUPABASE_ANON_KEY
              </p>
            </div>
          </div>
        </div>
      ) : loading ? (
        <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-primary px-4 py-3 text-xs text-text-secondary">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>
            {locale === "es"
              ? "Comprobando sesión..."
              : "Checking session..."}
          </span>
        </div>
      ) : user ? (
        /* State 2: Authenticated user */
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-bg-primary p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent-text">
                <UserCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-text-primary">
                  {user.displayName ??
                    user.email ??
                    (locale === "es" ? "Cuenta conectada" : "Connected account")}
                </p>
                {user.email && user.displayName ? (
                  <p className="truncate text-xs text-text-secondary">
                    {user.email}
                  </p>
                ) : null}
                <p className="mt-0.5 text-[11px] text-text-secondary">
                  {lastSyncedAt
                    ? locale === "es"
                      ? `Última sincronización: ${formatSyncTimestamp(lastSyncedAt, locale)}`
                      : `Last synced: ${formatSyncTimestamp(lastSyncedAt, locale)}`
                    : locale === "es"
                      ? "Listo para sincronizar"
                      : "Ready to sync"}
                  {pendingCount > 0
                    ? locale === "es"
                      ? ` · ${pendingCount} pendiente${pendingCount === 1 ? "" : "s"}`
                      : ` · ${pendingCount} pending`
                    : ""}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                disabled={syncStatus === "syncing"}
                onClick={() => void handleSyncNow()}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-accent-solid px-4 py-2 text-xs font-semibold text-accent-foreground transition-opacity hover:opacity-95 disabled:opacity-60 sm:w-auto"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 shrink-0 ${syncStatus === "syncing" ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>
                  {locale === "es" ? "Sincronizar ahora" : "Sync now"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setShowChangePassword((prev) => !prev);
                }}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-bg-elevated px-4 py-2 text-xs font-semibold text-text-primary transition-colors hover:border-accent sm:w-auto"
              >
                <KeyRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {locale === "es" ? "Cambiar contraseña" : "Change password"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-bg-elevated px-4 py-2 text-xs font-semibold text-text-primary transition-colors hover:border-accent sm:w-auto"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {locale === "es" ? "Cerrar sesión" : "Sign out"}
                </span>
              </button>
            </div>
          </div>

          {passwordRecoveryPending || showChangePassword ? (
            <form
              onSubmit={(e) => void handleUpdatePasswordSubmit(e)}
              className="space-y-3 rounded-xl border border-accent/35 bg-bg-primary p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-primary">
                  <KeyRound
                    className="h-3.5 w-3.5 shrink-0 text-accent-text"
                    aria-hidden="true"
                  />
                  <span>
                    {locale === "es"
                      ? "Define tu nueva contraseña"
                      : "Set your new password"}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={handleCancelPasswordChange}
                  className="text-xs font-semibold text-text-secondary hover:text-text-primary hover:underline"
                >
                  {locale === "es" ? "Cancelar" : "Cancel"}
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-text-secondary">
                    {locale === "es" ? "Nueva contraseña" : "New password"}
                  </span>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-10 w-full rounded-lg border border-border-subtle bg-bg-surface pl-3 pr-10 text-sm text-text-primary placeholder:text-text-secondary/60 focus:border-accent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-label={
                        showNewPassword
                          ? locale === "es"
                            ? "Ocultar nueva contraseña"
                            : "Hide new password"
                          : locale === "es"
                            ? "Mostrar nueva contraseña"
                            : "Show new password"
                      }
                      aria-pressed={showNewPassword}
                      className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-r-lg text-text-secondary transition-colors hover:text-text-primary focus:outline-none focus-visible:text-accent"
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-text-secondary">
                    {locale === "es"
                      ? "Confirmar contraseña"
                      : "Confirm password"}
                  </span>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-10 w-full rounded-lg border border-border-subtle bg-bg-surface pl-3 pr-10 text-sm text-text-primary placeholder:text-text-secondary/60 focus:border-accent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword
                          ? locale === "es"
                            ? "Ocultar confirmación de contraseña"
                            : "Hide password confirmation"
                          : locale === "es"
                            ? "Mostrar confirmación de contraseña"
                            : "Show password confirmation"
                      }
                      aria-pressed={showConfirmPassword}
                      className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-r-lg text-text-secondary transition-colors hover:text-text-primary focus:outline-none focus-visible:text-accent"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-2 text-xs font-semibold text-accent-foreground transition-opacity hover:opacity-95 disabled:opacity-60 sm:w-auto"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : null}
                <span>
                  {locale === "es"
                    ? "Guardar nueva contraseña"
                    : "Save new password"}
                </span>
              </button>
            </form>
          ) : null}

          {lastError ? (
            <p
              role="alert"
              className="rounded-xl border border-status-error/35 bg-status-error/10 px-3.5 py-2 text-xs text-status-error-text"
            >
              {lastError}
            </p>
          ) : null}
        </div>
      ) : (
        /* State 3: Supabase configured, signed out */
        <div className="space-y-4">
          {/* Tabs: Password vs Magic Link */}
          <div
            role="tablist"
            aria-label={
              locale === "es" ? "Métodos de acceso" : "Sign-in methods"
            }
            className="grid grid-cols-2 gap-1.5 rounded-xl border border-border-subtle bg-bg-primary p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={authTab === "password"}
              onClick={() => {
                setAuthTab("password");
                setFeedback(null);
              }}
              className={`min-h-9 rounded-lg px-2 text-xs font-semibold transition-colors ${
                authTab === "password"
                  ? "bg-bg-surface text-text-primary shadow-xs"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {locale === "es"
                ? "Correo y contraseña"
                : "Email & password"}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authTab === "magic_link"}
              onClick={() => {
                setAuthTab("magic_link");
                setFeedback(null);
              }}
              className={`min-h-9 rounded-lg px-2 text-xs font-semibold transition-colors ${
                authTab === "magic_link"
                  ? "bg-bg-surface text-text-primary shadow-xs"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {locale === "es" ? "Enlace mágico" : "Magic link"}
            </button>
          </div>

          {authTab === "password" ? (
            <form
              onSubmit={(e) => void handlePasswordSubmit(e)}
              className="space-y-3 rounded-xl border border-border-subtle bg-bg-primary p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-text-primary">
                  {passwordMode === "sign_in"
                    ? locale === "es"
                      ? "Inicia sesión en tu cuenta"
                      : "Sign in to your account"
                    : passwordMode === "sign_up"
                      ? locale === "es"
                        ? "Crea una cuenta opcional"
                        : "Create an optional account"
                      : locale === "es"
                        ? "Recuperar contraseña"
                        : "Reset password"}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setPasswordMode((prev) =>
                      prev === "sign_in" ? "sign_up" : "sign_in",
                    );
                  }}
                  className="text-xs font-semibold text-accent-text hover:underline"
                >
                  {passwordMode === "sign_in"
                    ? locale === "es"
                      ? "¿No tienes cuenta? Regístrate"
                      : "No account? Sign up"
                    : passwordMode === "sign_up"
                      ? locale === "es"
                        ? "¿Ya tienes cuenta? Inicia sesión"
                        : "Already have one? Sign in"
                      : locale === "es"
                        ? "Volver a iniciar sesión"
                        : "Back to sign in"}
                </button>
              </div>

              {passwordMode === "reset" ? (
                <p className="text-xs leading-relaxed text-text-secondary">
                  {locale === "es"
                    ? "Escribe tu correo y te enviaremos un enlace para definir una contraseña nueva."
                    : "Enter your email and we will send you a link to set a new password."}
                </p>
              ) : null}

              <div
                className={
                  passwordMode === "reset"
                    ? "grid gap-3"
                    : "grid gap-3 sm:grid-cols-2"
                }
              >
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-text-secondary">
                    {locale === "es" ? "Correo electrónico" : "Email"}
                  </span>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    className="h-10 w-full rounded-lg border border-border-subtle bg-bg-surface px-3 text-sm text-text-primary placeholder:text-text-secondary/60 focus:border-accent focus:outline-none"
                  />
                </label>

                {passwordMode !== "reset" ? (
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-text-secondary">
                      {locale === "es" ? "Contraseña" : "Password"}
                    </span>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={6}
                        autoComplete={
                          passwordMode === "sign_in"
                            ? "current-password"
                            : "new-password"
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="h-10 w-full rounded-lg border border-border-subtle bg-bg-surface pl-3 pr-10 text-sm text-text-primary placeholder:text-text-secondary/60 focus:border-accent focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? locale === "es"
                              ? "Ocultar contraseña"
                              : "Hide password"
                            : locale === "es"
                              ? "Mostrar contraseña"
                              : "Show password"
                        }
                        aria-pressed={showPassword}
                        className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-r-lg text-text-secondary transition-colors hover:text-text-primary focus:outline-none focus-visible:text-accent"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </label>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="submit"
                  disabled={submitting || oauthBusy !== null}
                  className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-2 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-95 disabled:opacity-60 sm:w-auto"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : null}
                  <span>
                    {passwordMode === "sign_in"
                      ? locale === "es"
                        ? "Iniciar sesión"
                        : "Sign in"
                      : passwordMode === "sign_up"
                        ? locale === "es"
                          ? "Crear cuenta"
                          : "Create account"
                        : locale === "es"
                          ? "Enviar enlace de recuperación"
                          : "Send recovery link"}
                  </span>
                </button>

                {passwordMode === "sign_in" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFeedback(null);
                      setPasswordMode("reset");
                    }}
                    className="text-xs font-semibold text-accent-text hover:underline"
                  >
                    {locale === "es"
                      ? "¿Olvidaste tu contraseña?"
                      : "Forgot your password?"}
                  </button>
                ) : null}
              </div>
            </form>
          ) : (
            <form
              onSubmit={(e) => void handleMagicLinkSubmit(e)}
              className="space-y-3 rounded-xl border border-border-subtle bg-bg-primary p-4"
            >
              <label className="block space-y-1">
                <span className="text-xs font-medium text-text-secondary">
                  {locale === "es"
                    ? "Correo electrónico para enlace mágico"
                    : "Email for magic link"}
                </span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="h-10 w-full rounded-lg border border-border-subtle bg-bg-surface px-3 text-sm text-text-primary placeholder:text-text-secondary/60 focus:border-accent focus:outline-none"
                />
              </label>

              <button
                type="submit"
                disabled={submitting || oauthBusy !== null}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-2 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-95 disabled:opacity-60 sm:w-auto"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {locale === "es"
                    ? "Enviar enlace mágico"
                    : "Send magic link"}
                </span>
              </button>
            </form>
          )}

          {/* OAuth providers (Google / GitHub) */}
          <div className="space-y-2">
            <p className="text-[11px] font-medium text-text-secondary">
              {locale === "es"
                ? "O continúa con un proveedor externo (si está activo en Supabase):"
                : "Or continue with an external provider (when enabled in Supabase):"}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={submitting || oauthBusy !== null}
                onClick={() => void handleOAuth("google")}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-bg-elevated px-4 py-2 text-xs font-semibold text-text-primary transition-colors hover:border-accent disabled:opacity-60"
              >
                {oauthBusy === "google" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <span
                    aria-hidden="true"
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-border-subtle bg-bg-surface text-[10px] font-bold"
                  >
                    G
                  </span>
                )}
                <span>
                  {locale === "es"
                    ? "Continuar con Google"
                    : "Continue with Google"}
                </span>
              </button>

              <button
                type="button"
                disabled={submitting || oauthBusy !== null}
                onClick={() => void handleOAuth("github")}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-bg-elevated px-4 py-2 text-xs font-semibold text-text-primary transition-colors hover:border-accent disabled:opacity-60"
              >
                {oauthBusy === "github" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0"
                  >
                    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                  </svg>
                )}
                <span>
                  {locale === "es"
                    ? "Continuar con GitHub"
                    : "Continue with GitHub"}
                </span>
              </button>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-text-secondary">
            {locale === "es"
              ? "Al iniciar sesión por primera vez, migramos automáticamente tus lecciones, módulos de Fundamentos, borradores y preferencias desde IndexedDB sin perder tu historial."
              : "On first sign-in, your lessons, Fundamentals modules, drafts, and preferences are migrated from IndexedDB automatically without losing history."}
          </p>
        </div>
      )}

      {displayedFeedback ? (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            displayedFeedback.tone === "success"
              ? "border-status-success/40 bg-status-success/10 text-status-success-text"
              : displayedFeedback.tone === "error"
                ? "border-status-error/40 bg-status-error/10 text-status-error-text"
                : "border-accent/35 bg-accent/10 text-accent-text"
          }`}
        >
          {displayedFeedback.text}
        </div>
      ) : null}
    </section>
  );
}
