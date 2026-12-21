"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  Eye,
  EyeOff,
  FileCode2,
  Folder,
  FolderOpen,
  Globe,
  HardDrive,
  Laptop,
  Loader2,
  Lock,
  MemoryStick,
  RefreshCw,
  Rocket,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Square,
  Terminal,
  Wifi,
  WifiOff,
  XCircle,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  type FundamentalsInteractiveLabKind,
  SURVIVAL_TECH_GLOSSARY,
  TECH_GLOSSARY_CATEGORY_LABELS,
  type TechGlossaryCategory,
} from "@/content/fundamentals-guide";
import type { Locale } from "@/lib/contracts";

interface FundamentalsInteractiveLabProps {
  kind: FundamentalsInteractiveLabKind;
  locale: Locale;
}

export function FundamentalsInteractiveLab({
  kind,
  locale,
}: FundamentalsInteractiveLabProps) {
  switch (kind) {
    case "hardware_paths_lab":
      return <HardwarePathsLab locale={locale} />;
    case "internet_simulator":
      return <InternetSimulatorLab locale={locale} />;
    case "terminal_simulator":
      return <TerminalSimulatorLab locale={locale} />;
    case "tech_english_glossary":
      return <TechEnglishGlossaryLab locale={locale} />;
    case "data_traps_lab":
      return <DataTrapsLab locale={locale} />;
    case "security_checklist_lab":
      return <SecurityChecklistLab locale={locale} />;
    case "ux_pwa_lab":
      return <UxPwaLab locale={locale} />;
    case "project_map_lab":
      return <ProjectMapLab locale={locale} />;
    case "coercion_lab":
      return <CoercionLab locale={locale} />;
    case "events_state_lab":
      return <EventsStateLab locale={locale} />;
    case "async_network_lab":
      return <AsyncNetworkLab locale={locale} />;
    case "sql_crud_lab":
      return <SqlCrudLab locale={locale} />;
    case "deploy_pipeline_lab":
      return <DeployPipelineLab locale={locale} />;
    case "mvp_launch_lab":
      return <MvpLaunchLab locale={locale} />;
  }
}

// ---------------------------------------------------------------------------
// 1. Hardware, Paths & Hidden Extensions Lab (Block 0 · Module 1)
// ---------------------------------------------------------------------------

interface SampleFileNode {
  id: string;
  label: string;
  hiddenExtLabel?: string;
  isDotFile?: boolean;
  isFolder?: boolean;
  absPath: string;
  relPath: string;
  note: { es: string; en: string };
}

const SAMPLE_FILES: readonly SampleFileNode[] = [
  {
    id: "root",
    label: "mi-app/",
    isFolder: true,
    absPath: "C:\\proyectos\\mi-app",
    relPath: ".",
    note: {
      es: "Carpeta del proyecto donde estás parado ahora mismo (.).",
      en: "Project folder where you are standing right now (.).",
    },
  },
  {
    id: "notas",
    label: "notas.txt",
    hiddenExtLabel: "notas",
    absPath: "C:\\proyectos\\mi-app\\notas.txt",
    relPath: "./notas.txt",
    note: {
      es: "Archivo de texto plano. Si Windows oculta .txt, solo ves 'notas'.",
      en: "Plain text file. When Windows hides .txt, you only see 'notas'.",
    },
  },
  {
    id: "double-ext",
    label: "script.js.txt",
    hiddenExtLabel: "script.js",
    absPath: "C:\\proyectos\\mi-app\\script.js.txt",
    relPath: "./script.js.txt",
    note: {
      es: "¡Trampa clásica! Con extensiones ocultas parece código (.js), pero en realidad es un .txt.",
      en: "Classic trap! With hidden extensions it looks like .js, but it is actually a .txt file.",
    },
  },
  {
    id: "env",
    label: ".env.local",
    isDotFile: true,
    absPath: "C:\\proyectos\\mi-app\\.env.local",
    relPath: "./.env.local",
    note: {
      es: "Archivo oculto que empieza con punto: guarda claves secretas fuera de GitHub.",
      en: "Hidden dot-file: stores private keys outside GitHub.",
    },
  },
  {
    id: "gitignore",
    label: ".gitignore",
    isDotFile: true,
    absPath: "C:\\proyectos\\mi-app\\.gitignore",
    relPath: "./.gitignore",
    note: {
      es: "Archivo oculto que funciona como lista de 'no subir' para Git.",
      en: "Hidden dot-file acting as Git's do-not-upload list.",
    },
  },
  {
    id: "src-index",
    label: "src/index.js",
    absPath: "C:\\proyectos\\mi-app\\src\\index.js",
    relPath: "./src/index.js",
    note: {
      es: "Dentro de la subcarpeta src/. Desde src/, volver a mi-app sería ../",
      en: "Inside subfolder src/. From src/, going back up to mi-app is ../",
    },
  },
];

const HW_ACTIONS = [
  {
    id: "idle",
    label: { es: "PC encendido", en: "PC idle" },
    disk: 38,
    ram: 22,
    cpu: 8,
    desc: {
      es: "El disco guarda todo aunque apagues. La RAM y la CPU están casi libres.",
      en: "Disk keeps everything even powered off. RAM and CPU are mostly free.",
    },
  },
  {
    id: "open_app",
    label: { es: "Abrir editor + navegador", en: "Open editor + browser" },
    disk: 38,
    ram: 74,
    cpu: 35,
    desc: {
      es: "Los programas se copian del archivador (Disco) al escritorio temporal (RAM) para usarlos rápido.",
      en: "Programs copy from the filing cabinet (Disk) onto your temporary workbench (RAM).",
    },
  },
  {
    id: "run_build",
    label: { es: "Ejecutar programa pesado", en: "Run heavy build" },
    disk: 42,
    ram: 82,
    cpu: 92,
    desc: {
      es: "El procesador (CPU) trabaja a tope ejecutando miles de pasos por segundo.",
      en: "The CPU works at full speed executing thousands of instructions per second.",
    },
  },
] as const;

function HardwarePathsLab({ locale }: { locale: Locale }) {
  const [selectedFileId, setSelectedFileId] = useState<string>("double-ext");
  const [hideWinExtensions, setHideWinExtensions] = useState<boolean>(true);
  const [hwActionId, setHwActionId] = useState<"idle" | "open_app" | "run_build">(
    "open_app",
  );

  const selectedFile =
    SAMPLE_FILES.find((f) => f.id === selectedFileId) ?? SAMPLE_FILES[0];
  const hwAction =
    HW_ACTIONS.find((a) => a.id === hwActionId) ?? HW_ACTIONS[0];

  return (
    <section
      aria-labelledby="lab-hw-heading"
      className="studio-card-3d space-y-5 rounded-2xl p-5 sm:p-6"
    >
      <div className="space-y-1">
        <h3
          id="lab-hw-heading"
          className="inline-flex items-center gap-2 text-base font-bold text-text-primary sm:text-lg"
        >
          <FolderOpen className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
          <span>
            {locale === "es"
              ? "Laboratorio interactivo: rutas, .txt oculto y RAM/Disco/CPU"
              : "Interactive lab: paths, hidden .txt, and RAM/Disk/CPU"}
          </span>
        </h3>
        <p className="text-xs text-text-secondary sm:text-sm">
          {locale === "es"
            ? "Toca un archivo del esquema y prueba el interruptor de extensiones de Windows."
            : "Tap any file in the tree and toggle Windows hidden extensions."}
        </p>
      </div>

      {/* File tree + Windows toggle */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2.5 rounded-xl border border-border-subtle bg-bg-primary p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-text-primary">
              {locale === "es" ? "Explorador clicable" : "Clickable explorer"}
            </span>
            <button
              type="button"
              aria-pressed={hideWinExtensions}
              onClick={() => setHideWinExtensions((prev) => !prev)}
              className="studio-pill-3d inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
            >
              {hideWinExtensions ? (
                <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {hideWinExtensions
                  ? locale === "es"
                    ? "Windows oculta .txt"
                    : "Windows hides .txt"
                  : locale === "es"
                    ? "Mostrar extensiones"
                    : "Show extensions"}
              </span>
            </button>
          </div>

          <ul className="space-y-1.5">
            {SAMPLE_FILES.map((file) => {
              const active = selectedFile?.id === file.id;
              const displayedName =
                hideWinExtensions && file.hiddenExtLabel
                  ? file.hiddenExtLabel
                  : file.label;
              return (
                <li key={file.id}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedFileId(file.id)}
                    className={`flex min-h-10 w-full items-center gap-2 rounded-lg border px-3 py-1.5 text-left font-mono text-xs transition-colors ${
                      active
                        ? "border-accent bg-surface-accent-tint font-bold text-accent-text"
                        : "border-transparent bg-bg-surface text-text-primary hover:border-border-subtle"
                    }`}
                  >
                    {file.isFolder ? (
                      <Folder className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
                    ) : (
                      <FileCode2
                        className={`h-4 w-4 shrink-0 ${
                          file.isDotFile
                            ? "text-status-warning-text"
                            : "text-text-secondary"
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate">{displayedName}</span>
                    {file.isDotFile && (
                      <span className="ml-auto shrink-0 rounded border border-badge-warning-border bg-badge-warning-bg px-1.5 py-0.5 text-[10px] font-semibold text-badge-warning-text">
                        {locale === "es" ? "oculto" : "hidden"}
                      </span>
                    )}
                    {hideWinExtensions && file.id === "double-ext" && (
                      <span className="ml-auto shrink-0 rounded border border-badge-error-border bg-badge-error-bg px-1.5 py-0.5 text-[10px] font-semibold text-badge-error-text">
                        ¡.txt!
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {selectedFile && (
          <div
            aria-live="polite"
            className="flex flex-col justify-between gap-3 rounded-xl border border-accent/35 bg-surface-accent-tint p-4"
          >
            <div className="space-y-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-text-secondary">
                  {locale === "es" ? "Ruta absoluta" : "Absolute path"}
                </p>
                <code className="mt-1 block overflow-x-auto rounded-lg border border-border-subtle bg-bg-surface px-3 py-2 font-mono text-xs text-text-primary">
                  {selectedFile.absPath}
                </code>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-accent-text">
                  {locale === "es"
                    ? "Ruta relativa (desde mi-app)"
                    : "Relative path (from mi-app)"}
                </p>
                <code className="mt-1 block overflow-x-auto rounded-lg border border-accent/40 bg-bg-surface px-3 py-2 font-mono text-xs font-bold text-accent-text">
                  {selectedFile.relPath}
                </code>
              </div>
              <p className="text-xs leading-relaxed text-text-primary sm:text-sm">
                {selectedFile.note[locale]}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* RAM / Disk / CPU simulator */}
      <div className="space-y-3 rounded-xl border border-border-subtle bg-bg-primary p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-text-primary sm:text-sm">
            {locale === "es"
              ? "Simulador: ¿qué trabaja al abrir un programa?"
              : "Simulator: what works when running a program?"}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {HW_ACTIONS.map((action) => (
              <button
                key={action.id}
                type="button"
                aria-pressed={hwActionId === action.id}
                onClick={() => setHwActionId(action.id)}
                className="studio-pill-3d min-h-9 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
              >
                {action.label[locale]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              key: "disk",
              label: locale === "es" ? "Disco (archivador)" : "Disk (cabinet)",
              val: hwAction.disk,
              Icon: HardDrive,
              color: "bg-accent",
            },
            {
              key: "ram",
              label: locale === "es" ? "RAM (escritorio)" : "RAM (workbench)",
              val: hwAction.ram,
              Icon: MemoryStick,
              color: "bg-status-warning",
            },
            {
              key: "cpu",
              label: locale === "es" ? "CPU (quien ejecuta)" : "CPU (worker)",
              val: hwAction.cpu,
              Icon: Cpu,
              color: "bg-status-success",
            },
          ].map(({ key, label, val, Icon, color }) => (
            <div
              key={key}
              className="rounded-xl border border-border-subtle bg-bg-surface p-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-text-primary">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Icon className="h-3.5 w-3.5 shrink-0 text-accent-text" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </span>
                <span className="font-mono text-[11px]">{val}%</span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-bg-elevated">
                <div
                  style={{ width: `${val}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${color}`}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-text-secondary">{hwAction.desc[locale]}</p>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 2. Internet, localhost:3000 & Cache Lab (Block 0 · Module 2)
// ---------------------------------------------------------------------------

function InternetSimulatorLab({ locale }: { locale: Locale }) {
  const [device, setDevice] = useState<"pc" | "phone">("phone");
  const [cacheVersion, setCacheVersion] = useState<"v1_cache" | "v2_fresh">(
    "v1_cache",
  );

  return (
    <section
      aria-labelledby="lab-net-heading"
      className="studio-card-3d space-y-5 rounded-2xl p-5 sm:p-6"
    >
      <div className="space-y-1">
        <h3
          id="lab-net-heading"
          className="inline-flex items-center gap-2 text-base font-bold text-text-primary sm:text-lg"
        >
          <Globe className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
          <span>
            {locale === "es"
              ? "Simulador: abrir localhost:3000 y limpiar caché"
              : "Simulator: opening localhost:3000 and clearing cache"}
          </span>
        </h3>
        <p className="text-xs text-text-secondary sm:text-sm">
          {locale === "es"
            ? "Alterna entre computador y celular para ver por qué falla el enlace, y prueba F5 vs Ctrl + F5."
            : "Switch between laptop and phone to see why the link fails, and test F5 vs Ctrl + F5."}
        </p>
      </div>

      {/* Device tester */}
      <div className="space-y-3 rounded-xl border border-border-subtle bg-bg-primary p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <code className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-surface px-3 py-1.5 font-mono text-xs text-text-primary">
            <Lock className="h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
            http://localhost:3000
          </code>
          <div className="flex gap-2">
            <button
              type="button"
              aria-pressed={device === "pc"}
              onClick={() => setDevice("pc")}
              className="studio-pill-3d inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <Laptop className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{locale === "es" ? "Computador" : "Laptop"}</span>
            </button>
            <button
              type="button"
              aria-pressed={device === "phone"}
              onClick={() => setDevice("phone")}
              className="studio-pill-3d inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{locale === "es" ? "Celular" : "Phone"}</span>
            </button>
          </div>
        </div>

        <div
          aria-live="polite"
          className={`rounded-xl border p-4 text-xs sm:text-sm ${
            device === "pc"
              ? "border-status-success/40 bg-status-success/10 text-text-primary"
              : "border-status-error/40 bg-status-error/10 text-text-primary"
          }`}
        >
          {device === "pc" ? (
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-status-success-text"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-bold text-status-success-text">
                  {locale === "es"
                    ? "200 OK · Abre perfectamente en el PC"
                    : "200 OK · Opens cleanly on the laptop"}
                </p>
                <p className="leading-relaxed">
                  {locale === "es"
                    ? "El computador traduce 'localhost' a 127.0.0.1 (él mismo), toca la puerta :3000 y encuentra tu app corriendo."
                    : "The laptop translates 'localhost' to 127.0.0.1 (itself), knocks on door :3000, and reaches your running app."}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5">
              <XCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-status-error-text"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-bold text-status-error-text">
                  {locale === "es"
                    ? "ERR_CONNECTION_REFUSED · Falla en el celular"
                    : "ERR_CONNECTION_REFUSED · Fails on your phone"}
                </p>
                <p className="leading-relaxed">
                  {locale === "es"
                    ? "Tu celular interpreta 'localhost' como el propio celular. Allí no hay ninguna app escuchando en el puerto :3000. Usa la IP Wi-Fi del PC (ej. http://192.168.1.15:3000)."
                    : "Your phone reads 'localhost' as itself. Nothing is listening on port :3000 there. Use the laptop's Wi-Fi IP (e.g. http://192.168.1.15:3000)."}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Cache F5 vs Ctrl + F5 */}
      <div className="space-y-3 rounded-xl border border-border-subtle bg-bg-primary p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-text-primary sm:text-sm">
            {locale === "es"
              ? "Prueba de caché: cambiaste el color a verde esmeralda"
              : "Cache demo: you updated the theme to emerald"}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={cacheVersion === "v1_cache"}
              onClick={() => setCacheVersion("v1_cache")}
              className="studio-pill-3d inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>F5</span>
            </button>
            <button
              type="button"
              aria-pressed={cacheVersion === "v2_fresh"}
              onClick={() => setCacheVersion("v2_fresh")}
              className="studio-pill-3d inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Ctrl + F5</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-surface p-4 text-xs sm:text-sm">
          {cacheVersion === "v1_cache" ? (
            <div className="space-y-2">
              <span className="inline-flex rounded-full border border-badge-warning-border bg-badge-warning-bg px-2.5 py-0.5 font-mono text-[11px] font-bold text-badge-warning-text">
                {locale === "es" ? "Copia vieja (caché v1)" : "Stale copy (cache v1)"}
              </span>
              <div className="rounded-lg bg-slate-200 px-3 py-2 font-semibold text-slate-700">
                {locale === "es"
                  ? "Diseño antiguo gris (el navegador no volvió a descargar)"
                  : "Old gray layout (browser skipped downloading)"}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <span className="inline-flex rounded-full border border-badge-success-border bg-badge-success-bg px-2.5 py-0.5 font-mono text-[11px] font-bold text-badge-success-text">
                {locale === "es" ? "Versión fresca (v2)" : "Fresh copy (v2)"}
              </span>
              <div className="rounded-lg bg-accent-solid px-3 py-2 font-semibold text-accent-foreground">
                {locale === "es"
                  ? "¡Nuevo diseño esmeralda cargado desde el servidor!"
                  : "New emerald layout downloaded fresh from the server!"}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 3. Fearless Terminal Simulator (Block 0 · Module 3)
// ---------------------------------------------------------------------------

type ShellFlavor = "powershell" | "cmd" | "bash";

function TerminalSimulatorLab({ locale }: { locale: Locale }) {
  const [shell, setShell] = useState<ShellFlavor>("powershell");
  const [cwd, setCwd] = useState<string>("mi-app");
  const [serverRunning, setServerRunning] = useState<boolean>(false);
  const [lines, setLines] = useState<string[]>(() => [
    locale === "es"
      ? "# Pulsa un botón de comando abajo para practicar sin riesgo."
      : "# Tap a command button below to practice safely.",
  ]);

  const promptPrefix =
    shell === "powershell"
      ? `PS C:\\proyectos\\${cwd}>`
      : shell === "cmd"
        ? `C:\\proyectos\\${cwd}>`
        : `ana@pc:~/proyectos/${cwd}$`;

  const runCmd = (action: "where" | "list" | "enter_src" | "up" | "clear" | "dev" | "ctrl_c" | "glued") => {
    if (action === "clear") {
      setLines([
        locale === "es"
          ? "# Pantalla despejada (tus archivos siguen intactos)."
          : "# Screen cleared (your files are untouched).",
      ]);
      return;
    }
    if (action === "ctrl_c") {
      setServerRunning(false);
      setLines((prev) => [
        ...prev.slice(-8),
        "^C",
        locale === "es"
          ? "# Proceso detenido con Ctrl + C. Ya puedes escribir otro comando."
          : "# Process stopped with Ctrl + C. You are free to type again.",
      ]);
      return;
    }
    if (serverRunning) {
      setLines((prev) => [
        ...prev.slice(-8),
        locale === "es"
          ? "# La terminal está ocupada con el servidor. Pulsa primero 'Ctrl + C'."
          : "# Terminal is busy with the server. Press 'Ctrl + C' first.",
      ]);
      return;
    }
    if (action === "where") {
      const cmd = shell === "cmd" ? "cd" : "pwd";
      const out =
        shell === "bash" ? `/home/ana/proyectos/${cwd}` : `C:\\proyectos\\${cwd}`;
      setLines((prev) => [...prev.slice(-8), `${promptPrefix} ${cmd}`, out]);
      return;
    }
    if (action === "list") {
      const cmd = shell === "cmd" ? "dir" : "ls";
      const out =
        cwd === "mi-app"
          ? "src/   notas.txt   .gitignore   package.json"
          : "app.js   estilos.css";
      setLines((prev) => [...prev.slice(-8), `${promptPrefix} ${cmd}`, out]);
      return;
    }
    if (action === "enter_src") {
      if (cwd === "mi-app") {
        setCwd("mi-app/src");
        setLines((prev) => [
          ...prev.slice(-8),
          `${promptPrefix} cd src`,
          locale === "es" ? "# Ahora estás dentro de src/" : "# Now standing inside src/",
        ]);
      } else {
        setLines((prev) => [
          ...prev.slice(-8),
          `${promptPrefix} cd src`,
          locale === "es"
            ? "# Ya estás dentro de src/. Usa 'cd ..' para subir."
            : "# Already inside src/. Use 'cd ..' to go up.",
        ]);
      }
      return;
    }
    if (action === "up") {
      if (cwd !== "mi-app") {
        setCwd("mi-app");
        setLines((prev) => [
          ...prev.slice(-8),
          `${promptPrefix} cd ..`,
          locale === "es" ? "# Subiste a mi-app/" : "# Moved up to mi-app/",
        ]);
      } else {
        setLines((prev) => [
          ...prev.slice(-8),
          `${promptPrefix} cd ..`,
          locale === "es"
            ? "# Para esta práctica nos mantenemos en mi-app/."
            : "# Staying inside mi-app/ for this practice.",
        ]);
      }
      return;
    }
    if (action === "dev") {
      setServerRunning(true);
      setLines((prev) => [
        ...prev.slice(-8),
        `${promptPrefix} npm run dev`,
        "▲ Local: http://localhost:3000  (corriendo...)",
      ]);
      return;
    }
    if (action === "glued") {
      setLines((prev) => [
        ...prev.slice(-8),
        `${promptPrefix} cd srcnpm run dev`,
        locale === "es"
          ? "Error: no se reconoce 'srcnpm'. Ejecuta 'cd src' + Enter, luego 'npm run dev'."
          : "Error: 'srcnpm' not found. Run 'cd src' + Enter, then 'npm run dev'.",
      ]);
    }
  };

  return (
    <section
      aria-labelledby="lab-term-heading"
      className="studio-card-3d space-y-4 rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3
            id="lab-term-heading"
            className="inline-flex items-center gap-2 text-base font-bold text-text-primary sm:text-lg"
          >
            <Terminal className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
            <span>
              {locale === "es"
                ? "Terminal de práctica sin riesgo"
                : "Risk-free practice terminal"}
            </span>
          </h3>
          <p className="text-xs text-text-secondary">
            {locale === "es"
              ? "Elige un estilo de consola y prueba los comandos esenciales."
              : "Pick a shell style and test the essential commands."}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["powershell", "cmd", "bash"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={shell === item}
              onClick={() => setShell(item)}
              className="studio-pill-3d min-h-9 rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold"
            >
              {item === "powershell" ? "PowerShell" : item.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Screen */}
      <div
        aria-live="polite"
        className="min-h-40 overflow-x-auto rounded-xl border border-border-subtle bg-[#0d1916] p-4 font-mono text-xs leading-relaxed text-[#d1fae5]"
      >
        {lines.map((line, i) => (
          <div
            key={i}
            className={`whitespace-pre-wrap break-words ${
              line.startsWith("Error:")
                ? "text-[#fca5a5]"
                : line.startsWith("#")
                  ? "text-[#6ee7b7]"
                  : line.startsWith("^C")
                    ? "text-[#fcd34d]"
                    : ""
            }`}
          >
            {line}
          </div>
        ))}
        <div className="mt-1 flex items-center gap-1.5 text-[#5eead4]">
          <span>{serverRunning ? "[corriendo]" : promptPrefix}</span>
          <span className="inline-block h-3.5 w-2 animate-pulse bg-[#5eead4]" />
        </div>
      </div>

      {/* Safe action buttons */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => runCmd("where")}
          className="studio-pill-3d min-h-9 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold"
        >
          {shell === "cmd" ? "cd (¿dónde estoy?)" : "pwd"}
        </button>
        <button
          type="button"
          onClick={() => runCmd("list")}
          className="studio-pill-3d min-h-9 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold"
        >
          {shell === "cmd" ? "dir" : "ls"}
        </button>
        <button
          type="button"
          onClick={() => runCmd("enter_src")}
          className="studio-pill-3d min-h-9 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold"
        >
          cd src
        </button>
        <button
          type="button"
          onClick={() => runCmd("up")}
          className="studio-pill-3d min-h-9 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold"
        >
          cd ..
        </button>
        <button
          type="button"
          onClick={() => runCmd("clear")}
          className="studio-pill-3d min-h-9 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold"
        >
          {shell === "cmd" ? "cls" : "clear"}
        </button>
        <button
          type="button"
          onClick={() => runCmd("dev")}
          className="studio-pill-3d min-h-9 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold"
        >
          npm run dev
        </button>
        <button
          type="button"
          onClick={() => runCmd("ctrl_c")}
          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-status-error/50 bg-status-error/15 px-3 py-1.5 font-mono text-xs font-bold text-status-error-text hover:bg-status-error/25"
        >
          <Square className="h-3 w-3 fill-current" aria-hidden="true" />
          <span>Ctrl + C</span>
        </button>
        <button
          type="button"
          onClick={() => runCmd("glued")}
          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-status-warning/50 bg-status-warning/15 px-3 py-1.5 text-xs font-semibold text-status-warning-text hover:bg-status-warning/25"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {locale === "es"
              ? "Probar error: 2 comandos juntos"
              : "Test glued commands error"}
          </span>
        </button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 4. Survival Tech English 40-Term Glossary + AI Verification (Block 0 · Module 4)
// ---------------------------------------------------------------------------

function TechEnglishGlossaryLab({ locale }: { locale: Locale }) {
  const [tab, setTab] = useState<"glossary" | "unblock">("glossary");
  const [query, setQuery] = useState<string>("");
  const [category, setCategory] = useState<"all" | TechGlossaryCategory>("all");
  const [checks, setChecks] = useState<Record<string, boolean>>({
    diff: false,
    run: false,
    understand: false,
  });

  const filteredTerms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SURVIVAL_TECH_GLOSSARY.filter((entry) => {
      if (category !== "all" && entry.category !== category) return false;
      if (!q) return true;
      return [
        entry.term,
        entry.pronunciation,
        entry.meaning.es,
        entry.meaning.en,
        entry.analogy.es,
        entry.analogy.en,
        entry.example,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [query, category]);

  const categories: readonly ("all" | TechGlossaryCategory)[] = [
    "all",
    "datos",
    "git",
    "web",
    "errores",
    "flujo",
  ];

  const allChecked = checks.diff && checks.run && checks.understand;

  return (
    <section
      aria-labelledby="lab-glossary-heading"
      className="studio-card-3d space-y-4 rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3
            id="lab-glossary-heading"
            className="text-base font-bold text-text-primary sm:text-lg"
          >
            {locale === "es"
              ? `Miniglosario interactivo (${SURVIVAL_TECH_GLOSSARY.length} palabras) y guía de errores`
              : `Interactive glossary (${SURVIVAL_TECH_GLOSSARY.length} terms) & error guide`}
          </h3>
          <p className="text-xs text-text-secondary">
            {locale === "es"
              ? "Filtra por palabra o tema, y aprende qué copiar al pedir ayuda a una IA."
              : "Filter by keyword or topic, and learn what to copy safely into an AI chat."}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            aria-pressed={tab === "glossary"}
            onClick={() => setTab("glossary")}
            className="studio-pill-3d min-h-9 rounded-lg px-3 py-1.5 text-xs font-semibold"
          >
            {locale === "es"
              ? `Glosario (${SURVIVAL_TECH_GLOSSARY.length})`
              : `Glossary (${SURVIVAL_TECH_GLOSSARY.length})`}
          </button>
          <button
            type="button"
            aria-pressed={tab === "unblock"}
            onClick={() => setTab("unblock")}
            className="studio-pill-3d min-h-9 rounded-lg px-3 py-1.5 text-xs font-semibold"
          >
            {locale === "es" ? "Errores e IA" : "Errors & AI"}
          </button>
        </div>
      </div>

      {tab === "glossary" ? (
        <div className="space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                locale === "es"
                  ? "Buscar palabra (ej. branch, timeout, cache, string)..."
                  : "Search word (e.g. branch, timeout, cache, string)..."
              }
              className="h-10 w-full rounded-xl border border-border-subtle bg-bg-primary pr-3 pl-9 text-sm text-text-primary placeholder:text-text-secondary/80"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={category === cat}
                onClick={() => setCategory(cat)}
                className="studio-pill-3d min-h-8 rounded-full px-3 py-1 text-[11px] font-semibold"
              >
                {cat === "all"
                  ? locale === "es"
                    ? "Todas"
                    : "All"
                  : TECH_GLOSSARY_CATEGORY_LABELS[cat][locale]}
              </button>
            ))}
          </div>

          <p className="text-[11px] font-medium text-text-secondary">
            {locale === "es"
              ? `Mostrando ${filteredTerms.length} de ${SURVIVAL_TECH_GLOSSARY.length} palabras`
              : `Showing ${filteredTerms.length} of ${SURVIVAL_TECH_GLOSSARY.length} terms`}
          </p>

          {filteredTerms.length === 0 ? (
            <div className="rounded-xl border border-border-subtle bg-bg-primary p-5 text-center text-xs text-text-secondary">
              {locale === "es"
                ? "No hay palabras que coincidan. Prueba limpiar el buscador."
                : "No matching terms. Try clearing the search filter."}
            </div>
          ) : (
            <div className="grid max-h-96 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {filteredTerms.map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-xl border border-border-subtle bg-bg-primary p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-mono text-sm font-bold text-accent-text">
                      {entry.term}
                    </span>
                    <span className="rounded-full bg-bg-elevated px-2 py-0.5 text-[10px] font-semibold text-text-secondary">
                      /{entry.pronunciation}/
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-text-primary">
                    {entry.meaning[locale]}
                  </p>
                  <p className="mt-1 text-[11px] text-text-secondary">
                    <span className="font-semibold">
                      {locale === "es" ? "Analogía: " : "Analogy: "}
                    </span>
                    {entry.analogy[locale]}
                  </p>
                  <code className="mt-1.5 block overflow-x-auto rounded bg-bg-surface px-2 py-1 font-mono text-[11px] text-text-primary">
                    {entry.example}
                  </code>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2 rounded-xl border border-border-subtle bg-bg-primary p-4">
            <p className="text-xs font-bold text-text-primary">
              {locale === "es"
                ? "Qué copiar al pedir ayuda a una IA (y qué NO)"
                : "What to copy when asking an AI (and what NOT to)"}
            </p>
            <div className="space-y-1.5 font-mono text-xs">
              <div className="flex items-start gap-2 rounded-lg border border-status-success/40 bg-status-success/10 p-2.5 text-text-primary">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-success-text" aria-hidden="true" />
                <span>
                  {locale === "es"
                    ? "SÍ: TypeError: Cannot read properties of undefined (reading 'name') — src/perfil.js:14"
                    : "YES: TypeError: Cannot read properties of undefined (reading 'name') — src/perfil.js:14"}
                </span>
              </div>
              <div className="flex items-start gap-2 rounded-lg border border-status-success/40 bg-status-success/10 p-2.5 text-text-primary">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-success-text" aria-hidden="true" />
                <span>
                  {locale === "es"
                    ? "SÍ: 'Corrí npm run dev en Windows PowerShell'"
                    : "YES: 'Ran npm run dev on Windows PowerShell'"}
                </span>
              </div>
              <div className="flex items-start gap-2 rounded-lg border border-status-error/40 bg-status-error/10 p-2.5 text-text-primary">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-status-error-text" aria-hidden="true" />
                <span>
                  {locale === "es"
                    ? "NO: API_KEY=sk-live-12345 o contraseñas de tu .env.local"
                    : "NO: API_KEY=sk-live-12345 or passwords from your .env.local"}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-border-subtle bg-bg-primary p-4">
            <p className="text-xs font-bold text-text-primary">
              {locale === "es"
                ? "Checklist antes de aceptar código de una IA"
                : "Checklist before accepting AI-generated code"}
            </p>
            {(
              [
                {
                  key: "diff",
                  es: "Leí qué archivos o líneas modificó (sin borrar cosas que ya servían).",
                  en: "I checked which files/lines changed (without deleting working code).",
                },
                {
                  key: "run",
                  es: "Lo ejecuté y probé el caso que antes fallaba.",
                  en: "I ran it and re-tested the case that used to fail.",
                },
                {
                  key: "understand",
                  es: "Entiendo en una frase por qué ocurrió el error y qué lo arregló.",
                  en: "I can explain in one sentence why it broke and what fixed it.",
                },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg border border-border-subtle bg-bg-surface px-3 py-2 text-xs text-text-primary"
              >
                <input
                  type="checkbox"
                  checked={Boolean(checks[item.key])}
                  onChange={(e) =>
                    setChecks((prev) => ({
                      ...prev,
                      [item.key]: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-[#0f766e]"
                />
                <span>{item[locale]}</span>
              </label>
            ))}
            {allChecked && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-status-success-text">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {locale === "es"
                  ? "¡Listo! Así se usa la IA con criterio profesional."
                  : "Ready! That is how you use AI with real judgment."}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 5. Data Traps Interactive Lab (Block 7 · Module 17)
// ---------------------------------------------------------------------------

const SHELF_ITEMS = ["uva", "pera", "mango", "kiwi", "fresa"] as const;
const TZ_OPTIONS = [
  { id: "bog", label: "Bogotá / Lima (UTC-5)", offsetHours: -5 },
  { id: "cdmx", label: "CDMX (UTC-6)", offsetHours: -6 },
  { id: "bue", label: "Buenos Aires (UTC-3)", offsetHours: -3 },
  { id: "mad", label: "Madrid (UTC+1)", offsetHours: 1 },
] as const;

function DataTrapsLab({ locale }: { locale: Locale }) {
  const [pickedSlot, setPickedSlot] = useState<number>(0);
  const [valA, setValA] = useState<string>("5");
  const [valB, setValB] = useState<string>("5");
  const [asText, setAsText] = useState<boolean>(true);
  const [nameA, setNameA] = useState<string>("Ana");
  const [nameB, setNameB] = useState<string>("ana");
  const [normalizeCase, setNormalizeCase] = useState<boolean>(false);
  const [tzId, setTzId] = useState<string>("bog");

  const pickedValue = SHELF_ITEMS[pickedSlot];
  const sumResult = asText
    ? `"${valA}${valB}"`
    : String((Number(valA) || 0) + (Number(valB) || 0));

  const namesMatch = normalizeCase
    ? nameA.toLowerCase() === nameB.toLowerCase()
    : nameA === nameB;

  const selectedTz = TZ_OPTIONS.find((t) => t.id === tzId) ?? TZ_OPTIONS[0];
  // Base instant: Monday 2026-12-21T02:00:00Z
  const localHourRaw = 2 + selectedTz.offsetHours;
  const isPreviousDay = localHourRaw < 0;
  const localHour = ((localHourRaw % 24) + 24) % 24;
  const formattedLocal = `${isPreviousDay ? "2026-12-20" : "2026-12-21"} · ${String(localHour).padStart(2, "0")}:00`;

  return (
    <section
      aria-labelledby="lab-traps-heading"
      className="studio-card-3d space-y-5 rounded-2xl p-5 sm:p-6"
    >
      <div className="space-y-1">
        <h3
          id="lab-traps-heading"
          className="text-base font-bold text-text-primary sm:text-lg"
        >
          {locale === "es"
            ? "Probador en vivo: las 4 trampas de datos"
            : "Live tester: the 4 data traps"}
        </h3>
        <p className="text-xs text-text-secondary">
          {locale === "es"
            ? "Juega con cada tarjeta para ver en directo por qué ocurren estos errores."
            : "Experiment with each card to see firsthand why these bugs happen."}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* 1. Zero indexing */}
        <div className="space-y-2.5 rounded-xl border border-border-subtle bg-bg-primary p-4">
          <p className="text-xs font-bold text-text-primary">
            {locale === "es" ? "1. Contar desde 0" : "1. Counting from 0"}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <button
                key={idx}
                type="button"
                aria-pressed={pickedSlot === idx}
                onClick={() => setPickedSlot(idx)}
                className="studio-pill-3d h-10 min-w-10 rounded-lg font-mono text-xs font-bold"
              >
                [{idx}]
              </button>
            ))}
          </div>
          <p className="rounded-lg border border-border-subtle bg-bg-surface px-3 py-2 font-mono text-xs text-text-primary">
            frutas[{pickedSlot}] →{" "}
            {pickedValue ? (
              <span className="font-bold text-status-success-text">
                &quot;{pickedValue}&quot;
              </span>
            ) : (
              <span className="font-bold text-status-error-text">
                undefined / IndexError
              </span>
            )}
          </p>
        </div>

        {/* 2. "5" + "5" vs 5 + 5 */}
        <div className="space-y-2.5 rounded-xl border border-border-subtle bg-bg-primary p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-text-primary">
              {locale === "es" ? "2. Texto vs. número" : "2. Text vs. number"}
            </p>
            <button
              type="button"
              aria-pressed={asText}
              onClick={() => setAsText((p) => !p)}
              className="studio-pill-3d min-h-8 rounded-lg px-2.5 text-[11px] font-semibold"
            >
              {asText
                ? locale === "es"
                  ? 'Modo texto ("5")'
                  : 'Text mode ("5")'
                : locale === "es"
                  ? "Modo número (5)"
                  : "Number mode (5)"}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={valA}
              onChange={(e) => setValA(e.target.value)}
              aria-label="Valor A"
              className="h-9 w-full rounded-lg border border-border-subtle bg-bg-surface px-2.5 font-mono text-xs text-text-primary"
            />
            <span className="font-mono font-bold text-text-secondary">+</span>
            <input
              type="text"
              value={valB}
              onChange={(e) => setValB(e.target.value)}
              aria-label="Valor B"
              className="h-9 w-full rounded-lg border border-border-subtle bg-bg-surface px-2.5 font-mono text-xs text-text-primary"
            />
          </div>
          <p className="rounded-lg border border-border-subtle bg-bg-surface px-3 py-2 font-mono text-xs text-text-primary">
            Resultado →{" "}
            <span
              className={`font-bold ${
                asText ? "text-status-warning-text" : "text-status-success-text"
              }`}
            >
              {sumResult}
            </span>
          </p>
        </div>

        {/* 3. Case sensitivity */}
        <div className="space-y-2.5 rounded-xl border border-border-subtle bg-bg-primary p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-text-primary">
              {locale === "es" ? "3. Mayúsculas / minúsculas" : "3. Letter casing"}
            </p>
            <button
              type="button"
              aria-pressed={normalizeCase}
              onClick={() => setNormalizeCase((p) => !p)}
              className="studio-pill-3d min-h-8 rounded-lg px-2.5 text-[11px] font-semibold"
            >
              {normalizeCase ? ".toLowerCase()" : locale === "es" ? "Estricto" : "Strict"}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={nameA}
              onChange={(e) => setNameA(e.target.value)}
              aria-label="Texto 1"
              className="h-9 w-full rounded-lg border border-border-subtle bg-bg-surface px-2.5 font-mono text-xs text-text-primary"
            />
            <span className="font-mono text-xs font-bold text-text-secondary">
              ===
            </span>
            <input
              type="text"
              value={nameB}
              onChange={(e) => setNameB(e.target.value)}
              aria-label="Texto 2"
              className="h-9 w-full rounded-lg border border-border-subtle bg-bg-surface px-2.5 font-mono text-xs text-text-primary"
            />
          </div>
          <p className="rounded-lg border border-border-subtle bg-bg-surface px-3 py-2 font-mono text-xs">
            {namesMatch ? (
              <span className="font-bold text-status-success-text">
                true ({locale === "es" ? "coinciden" : "match"})
              </span>
            ) : (
              <span className="font-bold text-status-error-text">
                false ({locale === "es" ? "distintos" : "different"})
              </span>
            )}
          </p>
        </div>

        {/* 4. Timezones */}
        <div className="space-y-2.5 rounded-xl border border-border-subtle bg-bg-primary p-4">
          <p className="text-xs font-bold text-text-primary">
            {locale === "es"
              ? "4. Mismo instante UTC en otra ciudad"
              : "4. Same UTC instant across cities"}
          </p>
          <code className="block rounded-lg bg-bg-elevated px-2.5 py-1.5 font-mono text-[11px] text-text-primary">
            UTC: 2026-12-21 · 02:00
          </code>
          <select
            value={tzId}
            onChange={(e) => setTzId(e.target.value)}
            aria-label={locale === "es" ? "Elegir ciudad" : "Pick city"}
            className="h-9 w-full rounded-lg border border-border-subtle bg-bg-surface px-2.5 text-xs font-semibold text-text-primary"
          >
            {TZ_OPTIONS.map((tz) => (
              <option key={tz.id} value={tz.id}>
                {tz.label}
              </option>
            ))}
          </select>
          <p className="rounded-lg border border-border-subtle bg-bg-surface px-3 py-2 font-mono text-xs text-text-primary">
            {formattedLocal}{" "}
            {isPreviousDay && (
              <span className="font-bold text-status-warning-text">
                ({locale === "es" ? "¡cambió de día!" : "day changed!"})
              </span>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 6. Security & Backups Lab (Block 7 · Module 18)
// ---------------------------------------------------------------------------

const TRIAGE_FILES = [
  {
    id: "env-local",
    name: ".env.local",
    safeToUpload: false,
    reason: {
      es: "Guarda claves privadas. Va directo en .gitignore.",
      en: "Contains private secrets. Put it in .gitignore.",
    },
  },
  {
    id: "env-example",
    name: ".env.example",
    safeToUpload: true,
    reason: {
      es: "Solo tiene nombres vacíos de variables, sin secretos reales.",
      en: "Contains only empty template keys, no real secrets.",
    },
  },
  {
    id: "passwords-txt",
    name: "claves-banco.txt",
    safeToUpload: false,
    reason: {
      es: "Nunca subas contraseñas en texto legible a un repositorio.",
      en: "Never commit plain-text passwords to a repository.",
    },
  },
  {
    id: "node-modules",
    name: "node_modules/",
    safeToUpload: false,
    reason: {
      es: "Carpeta pesada descargable con npm install. Debe ignorarse.",
      en: "Huge folder rebuilt with npm install. Always ignore it.",
    },
  },
  {
    id: "readme",
    name: "README.md",
    safeToUpload: true,
    reason: {
      es: "Explica cómo usar el proyecto. Es ideal subirlo.",
      en: "Documents how to use the project. Perfect to upload.",
    },
  },
] as const;

function simpleDemoHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const hex = (h >>> 0).toString(16).padStart(8, "0");
  return `$hash$${hex}x${(input.length * 17 + 42).toString(16)}a9`;
}

function SecurityChecklistLab({ locale }: { locale: Locale }) {
  const [decisions, setDecisions] = useState<Record<string, "upload" | "ignore">>({});
  const [samplePass, setSamplePass] = useState<string>("gato2026");

  return (
    <section
      aria-labelledby="lab-sec-heading"
      className="studio-card-3d space-y-5 rounded-2xl p-5 sm:p-6"
    >
      <div className="space-y-1">
        <h3
          id="lab-sec-heading"
          className="inline-flex items-center gap-2 text-base font-bold text-text-primary sm:text-lg"
        >
          <ShieldCheck className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
          <span>
            {locale === "es"
              ? "Clasificador .gitignore y demo de contraseñas con hash"
              : ".gitignore sorter & password hash demo"}
          </span>
        </h3>
        <p className="text-xs text-text-secondary">
          {locale === "es"
            ? "Decide qué archivo SÍ puede subir a GitHub y cuál va a la lista de 'no tocar'."
            : "Decide which file is SAFE for GitHub and which goes in the do-not-upload list."}
        </p>
      </div>

      <ul className="space-y-2">
        {TRIAGE_FILES.map((file) => {
          const picked = decisions[file.id];
          const isCorrect =
            picked !== undefined &&
            ((picked === "upload" && file.safeToUpload) ||
              (picked === "ignore" && !file.safeToUpload));

          return (
            <li
              key={file.id}
              className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-bg-primary p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <code className="font-mono text-xs font-bold text-text-primary">
                  {file.name}
                </code>
                {picked && (
                  <p
                    className={`mt-1 text-[11px] font-medium ${
                      isCorrect
                        ? "text-status-success-text"
                        : "text-status-error-text"
                    }`}
                  >
                    {isCorrect ? "✅ " : "❌ "}
                    {file.reason[locale]}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 gap-1.5">
                <button
                  type="button"
                  aria-pressed={picked === "upload"}
                  onClick={() =>
                    setDecisions((prev) => ({ ...prev, [file.id]: "upload" }))
                  }
                  className="studio-pill-3d min-h-9 rounded-lg px-2.5 text-[11px] font-semibold"
                >
                  {locale === "es" ? "Subir" : "Upload"}
                </button>
                <button
                  type="button"
                  aria-pressed={picked === "ignore"}
                  onClick={() =>
                    setDecisions((prev) => ({ ...prev, [file.id]: "ignore" }))
                  }
                  className="studio-pill-3d min-h-9 rounded-lg px-2.5 text-[11px] font-semibold"
                >
                  .gitignore
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Hash demo */}
      <div className="space-y-2.5 rounded-xl border border-border-subtle bg-bg-primary p-4">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold text-text-primary">
          <ShieldAlert className="h-4 w-4 text-accent-text" aria-hidden="true" />
          <span>
            {locale === "es"
              ? "Así NO vs. así SÍ se guarda una contraseña (hash ilustrativo)"
              : "How passwords are NOT vs. ARE stored (illustrative hash)"}
          </span>
        </p>
        <input
          type="text"
          value={samplePass}
          onChange={(e) => setSamplePass(e.target.value)}
          aria-label={locale === "es" ? "Contraseña de ejemplo" : "Sample password"}
          className="h-10 w-full rounded-lg border border-border-subtle bg-bg-surface px-3 font-mono text-xs text-text-primary"
        />
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-status-error/35 bg-status-error/10 p-2.5 font-mono text-xs text-text-primary">
            <span className="block text-[10px] font-bold uppercase text-status-error-text">
              ❌ {locale === "es" ? "Texto legible" : "Plain text"}
            </span>
            {samplePass || "(vacío)"}
          </div>
          <div className="rounded-lg border border-status-success/35 bg-status-success/10 p-2.5 font-mono text-xs text-text-primary">
            <span className="block text-[10px] font-bold uppercase text-status-success-text">
              ✅ Hash irreversible
            </span>
            <span className="break-all">{simpleDemoHash(samplePass)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 7. Usability, Contrast & PWA Lab (Block 7 · Module 19)
// ---------------------------------------------------------------------------

function UxPwaLab({ locale }: { locale: Locale }) {
  const [offline, setOffline] = useState<boolean>(true);

  return (
    <section
      aria-labelledby="lab-ux-heading"
      className="studio-card-3d space-y-5 rounded-2xl p-5 sm:p-6"
    >
      <div className="space-y-1">
        <h3
          id="lab-ux-heading"
          className="text-base font-bold text-text-primary sm:text-lg"
        >
          {locale === "es"
            ? "Comparador visual: contraste, tacto y modo offline PWA"
            : "Visual comparator: contrast, tap size, and offline PWA"}
        </h3>
        <p className="text-xs text-text-secondary">
          {locale === "es"
            ? "Compara en pantalla por qué el contraste y el tamaño importan tanto en celular."
            : "See side by side why contrast and button height matter on phones."}
        </p>
      </div>

      {/* Contrast & tap size */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-status-error/35 bg-status-error/5 p-4">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase text-status-error-text">
              ❌ {locale === "es" ? "Difícil de leer y tocar" : "Hard to read & tap"}
            </span>
            <p className="text-xs text-text-secondary">
              {locale === "es"
                ? "Blanco sobre verde claro (1.4:1) · alto 26 px."
                : "White on pale green (1.4:1) · 26 px tall."}
            </p>
          </div>
          <span className="inline-flex h-[26px] items-center rounded bg-[#a7f3d0] px-2.5 text-xs font-medium text-white">
            {locale === "es" ? "Guardar cambios" : "Save changes"}
          </span>
        </div>

        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-status-success/40 bg-status-success/5 p-4">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase text-status-success-text">
              ✅ {locale === "es" ? "Claro y cómodo (WCAG AA)" : "Clear & comfy (WCAG AA)"}
            </span>
            <p className="text-xs text-text-secondary">
              {locale === "es"
                ? "Alto contraste (>= 5.5:1) · alto 44 px."
                : "High contrast (>= 5.5:1) · 44 px tall."}
            </p>
          </div>
          <span className="studio-btn-3d inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-bold">
            {locale === "es" ? "Guardar cambios" : "Save changes"}
          </span>
        </div>
      </div>

      {/* Offline PWA toggle */}
      <div className="space-y-3 rounded-xl border border-border-subtle bg-bg-primary p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-text-primary sm:text-sm">
            {locale === "es"
              ? "Simulador PWA: ¿qué pasa si se va la señal?"
              : "PWA simulator: what happens when signal drops?"}
          </p>
          <button
            type="button"
            aria-pressed={offline}
            onClick={() => setOffline((p) => !p)}
            className="studio-pill-3d inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold"
          >
            {offline ? (
              <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Wifi className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>
              {offline
                ? locale === "es"
                  ? "Modo avión activo"
                  : "Airplane mode ON"
                : locale === "es"
                  ? "Con Wi-Fi"
                  : "Wi-Fi ON"}
            </span>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border-subtle bg-bg-surface p-3.5 text-xs">
            <p className="font-bold text-text-primary">
              {locale === "es" ? "Página web normal" : "Regular website"}
            </p>
            <p
              className={`mt-1.5 ${
                offline ? "font-semibold text-status-error-text" : "text-text-secondary"
              }`}
            >
              {offline
                ? locale === "es"
                  ? "❌ No carga: dinosaurio / sin conexión."
                  : "❌ Fails to load: offline error."
                : locale === "es"
                  ? "✅ Carga normal mientras haya internet."
                  : "✅ Loads while connected."}
            </p>
          </div>
          <div className="rounded-xl border border-status-success/40 bg-status-success/10 p-3.5 text-xs">
            <p className="font-bold text-status-success-text">
              {locale === "es" ? "PWA instalada (como Kubo)" : "Installed PWA (like Kubo)"}
            </p>
            <p className="mt-1.5 text-text-primary">
              {offline
                ? locale === "es"
                  ? "✅ Sigue abriendo gracias al Service Worker y guarda tus datos en IndexedDB."
                  : "✅ Keeps opening via Service Worker and saves locally in IndexedDB."
                : locale === "es"
                  ? "✅ Funciona rápido y sincroniza tu progreso en segundo plano."
                  : "✅ Runs fast and syncs your progress in the background."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 8. Project Folder Map Lab (Block 7 · Module 20)
// ---------------------------------------------------------------------------

const FOLDER_QUIZ = [
  {
    id: "color",
    prompt: {
      es: "Cambiar el color de un botón",
      en: "Change a button's color",
    },
    answer: "ui",
  },
  {
    id: "formula",
    prompt: {
      es: "Ajustar cómo se calcula el porcentaje",
      en: "Fix how the percentage is computed",
    },
    answer: "logic",
  },
  {
    id: "save",
    prompt: {
      es: "Cambiar dónde se guarda el progreso",
      en: "Change where progress is stored",
    },
    answer: "data",
  },
] as const;

function ProjectMapLab({ locale }: { locale: Locale }) {
  const [view, setView] = useState<"split" | "monolith">("split");
  const [selectedLayer, setSelectedLayer] = useState<"ui" | "logic" | "data">("ui");
  const [quizChoice, setQuizChoice] = useState<string>("color");

  const activeQuiz =
    FOLDER_QUIZ.find((q) => q.id === quizChoice) ?? FOLDER_QUIZ[0];

  const layerInfo = {
    ui: {
      folder: "src/components/",
      title: { es: "Interfaz / UI", en: "Interface / UI" },
      desc: {
        es: "Lo que la persona ve y toca: tarjetas, botones, barras de progreso y colores.",
        en: "What users see and tap: cards, buttons, progress bars, and colors.",
      },
    },
    logic: {
      folder: "src/lib/",
      title: { es: "Reglas y lógica", en: "Rules & logic" },
      desc: {
        es: "Cálculos, validaciones, sincronización y decisiones que no dependen del diseño.",
        en: "Math, validation, sync, and business rules independent of visual layout.",
      },
    },
    data: {
      folder: "src/content/ · storage/",
      title: { es: "Datos / Base de datos", en: "Data / Database" },
      desc: {
        es: "Textos de los módulos, archivos JSON, IndexedDB y conexión con la base de datos.",
        en: "Module texts, JSON files, IndexedDB, and database queries.",
      },
    },
  };

  const activeLayerMeta = layerInfo[selectedLayer];

  return (
    <section
      aria-labelledby="lab-map-heading"
      className="studio-card-3d space-y-4 rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3
            id="lab-map-heading"
            className="text-base font-bold text-text-primary sm:text-lg"
          >
            {locale === "es"
              ? "Mapa interactivo de carpetas antes de programar"
              : "Interactive project map before coding"}
          </h3>
          <p className="text-xs text-text-secondary">
            {locale === "es"
              ? "Compara un archivo gigante contra un proyecto ordenado por capas."
              : "Compare one giant file against a layered project structure."}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            aria-pressed={view === "monolith"}
            onClick={() => setView("monolith")}
            className="studio-pill-3d min-h-9 rounded-lg px-3 py-1.5 text-xs font-semibold"
          >
            {locale === "es" ? "1 archivo gigante" : "1 giant file"}
          </button>
          <button
            type="button"
            aria-pressed={view === "split"}
            onClick={() => setView("split")}
            className="studio-pill-3d min-h-9 rounded-lg px-3 py-1.5 text-xs font-semibold"
          >
            {locale === "es" ? "Capas separadas" : "Separated layers"}
          </button>
        </div>
      </div>

      {view === "monolith" ? (
        <div className="rounded-xl border border-status-error/40 bg-status-error/10 p-4 font-mono text-xs text-text-primary">
          <p className="font-bold text-status-error-text">
            ❌ todo-junto.tsx (2,400 líneas)
          </p>
          <p className="mt-2 leading-relaxed">
            Líneas 1–400: colores y botones
            <br />
            Líneas 401–1,200: textos mezclados con fórmulas
            <br />
            Líneas 1,201–2,400: llamadas a base de datos
          </p>
          <p className="mt-2 font-sans text-xs text-text-secondary">
            {locale === "es"
              ? "Resultado: cambiar un color puede romper sin querer el guardado de datos."
              : "Result: changing a color can accidentally break saving data."}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-border-subtle bg-bg-primary p-3.5">
            {(["ui", "logic", "data"] as const).map((layer) => (
              <button
                key={layer}
                type="button"
                aria-pressed={selectedLayer === layer}
                onClick={() => setSelectedLayer(layer)}
                className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  selectedLayer === layer
                    ? "border-accent bg-surface-accent-tint text-accent-text"
                    : "border-border-subtle bg-bg-surface text-text-primary hover:border-accent/50"
                }`}
              >
                <span className="inline-flex items-center gap-2 font-mono">
                  <Folder className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {layerInfo[layer].folder}
                </span>
                <span className="text-[11px]">{layerInfo[layer].title[locale]}</span>
              </button>
            ))}
          </div>

          <div
            aria-live="polite"
            className="flex flex-col justify-between gap-3 rounded-xl border border-accent/35 bg-surface-accent-tint p-4"
          >
            <div>
              <code className="rounded bg-accent-solid px-2 py-0.5 font-mono text-xs font-bold text-accent-foreground">
                {activeLayerMeta.folder}
              </code>
              <h4 className="mt-2 text-sm font-bold text-text-primary">
                {activeLayerMeta.title[locale]}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-text-secondary sm:text-sm">
                {activeLayerMeta.desc[locale]}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Quick scenario finder */}
      <div className="space-y-2 rounded-xl border border-border-subtle bg-bg-primary p-4">
        <p className="text-xs font-bold text-text-primary">
          {locale === "es"
            ? "¿Qué carpeta abres si necesitas...?"
            : "Which folder do you open to...?"}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {FOLDER_QUIZ.map((q) => (
            <button
              key={q.id}
              type="button"
              aria-pressed={quizChoice === q.id}
              onClick={() => {
                setQuizChoice(q.id);
                setSelectedLayer(q.answer);
                setView("split");
              }}
              className="studio-pill-3d min-h-9 rounded-lg px-3 py-1 text-xs font-semibold"
            >
              {q.prompt[locale]}
            </button>
          ))}
        </div>
        <p className="text-xs text-text-secondary">
          {locale === "es" ? "Abre: " : "Open: "}
          <code className="font-mono font-bold text-accent-text">
            {layerInfo[activeQuiz.answer].folder}
          </code>{" "}
          ({layerInfo[activeQuiz.answer].title[locale]})
        </p>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 9. Type Coercion & Strict Equality Lab (Block 8 · Module 23)
// ---------------------------------------------------------------------------

const COERCION_CASES = [
  {
    id: "num-str",
    label: '"5" vs 5',
    looseExpr: '"5" == 5',
    looseResult: "true",
    strictExpr: '"5" === 5',
    strictResult: "false",
    safeExpr: 'Number("5") === 5',
    safeResult: "true",
    note: {
      es: "Con == JavaScript convierte '5' en número sin avisar. Con === exige mismo tipo.",
      en: "With == JavaScript silently turns '5' into a number. === checks type too.",
    },
  },
  {
    id: "zero-empty",
    label: '0 vs ""',
    looseExpr: '0 == ""',
    looseResult: "true",
    strictExpr: '0 === ""',
    strictResult: "false",
    safeExpr: '"" !== "" && Number("") === 0',
    safeResult: "false",
    note: {
      es: "Trampa clásica: cadena vacía se vuelve 0 con ==. Usa === y valida si el campo viene vacío.",
      en: "Classic trap: empty string turns into 0 under ==. Use === and guard blank inputs.",
    },
  },
  {
    id: "false-zero-str",
    label: 'false vs "0"',
    looseExpr: 'false == "0"',
    looseResult: "true",
    strictExpr: 'false === "0"',
    strictResult: "false",
    safeExpr: 'Boolean("0")',
    safeResult: "true",
    note: {
      es: "Casi nadie espera que false == '0' sea true, mientras que cualquier texto no vacío es truthy.",
      en: "Almost nobody expects false == '0' to be true, while any non-empty string is truthy.",
    },
  },
  {
    id: "null-undef",
    label: "null vs undefined",
    looseExpr: "null == undefined",
    looseResult: "true",
    strictExpr: "null === undefined",
    strictResult: "false",
    safeExpr: "valor == null",
    safeResult: "true (si falta)",
    note: {
      es: "Ambos representan ausencia, pero === los distingue porque son tipos distintos.",
      en: "Both mean empty, yet === keeps them distinct because their types differ.",
    },
  },
  {
    id: "nan-nan",
    label: "NaN vs NaN",
    looseExpr: "NaN == NaN",
    looseResult: "false",
    strictExpr: "NaN === NaN",
    strictResult: "false",
    safeExpr: 'Number.isNaN(Number("abc"))',
    safeResult: "true",
    note: {
      es: "NaN nunca es igual ni a sí mismo. Para detectarlo usa siempre Number.isNaN().",
      en: "NaN is never equal to itself. Always check it with Number.isNaN().",
    },
  },
] as const;

function CoercionLab({ locale }: { locale: Locale }) {
  const [caseId, setCaseId] = useState<string>(COERCION_CASES[0].id);
  const current =
    COERCION_CASES.find((c) => c.id === caseId) ?? COERCION_CASES[0];

  return (
    <section
      aria-labelledby="lab-coercion-heading"
      className="studio-card-3d space-y-4 rounded-2xl p-5 sm:p-6"
    >
      <div className="space-y-1">
        <h3
          id="lab-coercion-heading"
          className="inline-flex items-center gap-2 text-base font-bold text-text-primary sm:text-lg"
        >
          <Zap className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
          <span>
            {locale === "es"
              ? "Probador en vivo: == vs === vs conversión explícita"
              : "Live tester: == vs === vs explicit conversion"}
          </span>
        </h3>
        <p className="text-xs text-text-secondary">
          {locale === "es"
            ? "Elige una pareja de valores para ver qué responde JavaScript en cada caso."
            : "Pick a pair to see what JavaScript returns in each comparison mode."}
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {COERCION_CASES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={caseId === item.id}
            onClick={() => setCaseId(item.id)}
            className="studio-pill-3d min-h-9 rounded-lg px-3 py-1 font-mono text-xs font-bold"
          >
            {item.label}
          </button>
        ))}
      </div>

      <div aria-live="polite" className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5 rounded-xl border border-badge-warning-border bg-bg-primary p-3.5">
          <span className="inline-flex rounded-full border border-badge-warning-border bg-badge-warning-bg px-2 py-0.5 text-[10px] font-bold text-badge-warning-text">
            {locale === "es" ? "Con coerción (==)" : "Loose (==)"}
          </span>
          <code className="block font-mono text-xs text-text-primary">
            {current.looseExpr}
          </code>
          <p className="font-mono text-sm font-bold text-status-warning-text">
            → {current.looseResult}
          </p>
        </div>

        <div className="space-y-1.5 rounded-xl border border-badge-accent-border bg-surface-accent-tint p-3.5">
          <span className="inline-flex rounded-full border border-badge-accent-border bg-badge-accent-bg px-2 py-0.5 text-[10px] font-bold text-badge-accent-text">
            {locale === "es" ? "Estricto (===)" : "Strict (===)"}
          </span>
          <code className="block font-mono text-xs text-text-primary">
            {current.strictExpr}
          </code>
          <p className="font-mono text-sm font-bold text-accent-text">
            → {current.strictResult}
          </p>
        </div>

        <div className="space-y-1.5 rounded-xl border border-badge-success-border bg-bg-primary p-3.5">
          <span className="inline-flex rounded-full border border-badge-success-border bg-badge-success-bg px-2 py-0.5 text-[10px] font-bold text-badge-success-text">
            {locale === "es" ? "Forma segura" : "Safe check"}
          </span>
          <code className="block font-mono text-xs text-text-primary">
            {current.safeExpr}
          </code>
          <p className="font-mono text-sm font-bold text-status-success-text">
            → {current.safeResult}
          </p>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">
        {current.note[locale]}
      </p>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 10. Events, Forms & Screen State Lab (Block 8 · Module 28)
// ---------------------------------------------------------------------------

function EventsStateLab({ locale }: { locale: Locale }) {
  const [nameInput, setNameInput] = useState<string>("");
  const [clicks, setClicks] = useState<number>(0);
  const [greeting, setGreeting] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [lastEvent, setLastEvent] = useState<string>(
    locale === "es" ? "Ninguno aún" : "None yet",
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) {
      setErrorMsg(
        locale === "es"
          ? "Escribe tu nombre antes de enviar."
          : "Type your name before submitting.",
      );
      setLastEvent("onSubmit (preventDefault) → validación fallida");
      return;
    }
    setErrorMsg("");
    setGreeting(locale === "es" ? `Hola, ${cleaned}` : `Hi, ${cleaned}`);
    setLastEvent("onSubmit (preventDefault) → estado actualizado");
  };

  const handleIncrement = () => {
    setClicks((c) => c + 1);
    setLastEvent("onClick → cuenta + 1");
  };

  const handleReset = () => {
    setNameInput("");
    setClicks(0);
    setGreeting("");
    setErrorMsg("");
    setLastEvent("onClick → estado reiniciado");
  };

  const liveStateJson = JSON.stringify(
    { nombre: nameInput, clicks, saludo: greeting || null, error: errorMsg || null },
    null,
    2,
  );

  return (
    <section
      aria-labelledby="lab-events-heading"
      className="studio-card-3d space-y-4 rounded-2xl p-5 sm:p-6"
    >
      <div className="space-y-1">
        <h3
          id="lab-events-heading"
          className="inline-flex items-center gap-2 text-base font-bold text-text-primary sm:text-lg"
        >
          <Send className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
          <span>
            {locale === "es"
              ? "Simulador en vivo: Evento → Estado → Pantalla"
              : "Live simulator: Event → State → Screen"}
          </span>
        </h3>
        <p className="text-xs text-text-secondary">
          {locale === "es"
            ? "Prueba enviar vacío, escribir un nombre y sumar clics sin que se recargue la página."
            : "Try submitting empty, typing a name, and incrementing clicks with zero page reloads."}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-border-subtle bg-bg-primary p-4">
          <form onSubmit={handleSubmit} className="space-y-2.5">
            <label
              htmlFor="events-lab-name"
              className="block text-xs font-bold text-text-primary"
            >
              {locale === "es" ? "Tu nombre" : "Your name"}
            </label>
            <div className="flex gap-2">
              <input
                id="events-lab-name"
                type="text"
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  setLastEvent("onChange → campo actualizado");
                }}
                placeholder={locale === "es" ? "Ej. Ana" : "e.g. Ana"}
                className="h-10 min-w-0 flex-1 rounded-xl border border-border-subtle bg-bg-surface px-3 text-sm text-text-primary placeholder:text-text-secondary/80"
              />
              <button
                type="submit"
                className="studio-btn-3d inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === "es" ? "Enviar" : "Submit"}</span>
              </button>
            </div>
            {errorMsg && (
              <p className="rounded-lg border border-badge-error-border bg-badge-error-bg px-2.5 py-1.5 text-xs font-semibold text-badge-error-text">
                {errorMsg}
              </p>
            )}
            {greeting && !errorMsg && (
              <p className="rounded-lg border border-badge-success-border bg-badge-success-bg px-2.5 py-1.5 text-xs font-bold text-badge-success-text">
                {greeting}
              </p>
            )}
          </form>

          <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-3">
            <button
              type="button"
              onClick={handleIncrement}
              className="studio-pill-3d inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold"
            >
              <span>+1 {locale === "es" ? "clic" : "click"}</span>
              <span className="font-mono">({clicks})</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="studio-pill-3d inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locale === "es" ? "Reiniciar" : "Reset"}</span>
            </button>
          </div>
        </div>

        <div
          aria-live="polite"
          className="space-y-2 rounded-xl border border-accent/35 bg-surface-accent-tint p-4"
        >
          <p className="text-[11px] font-bold uppercase tracking-wide text-accent-text">
            {locale === "es" ? "Último evento" : "Latest event"}
          </p>
          <code className="block rounded-lg border border-border-subtle bg-bg-surface px-2.5 py-1.5 font-mono text-xs text-text-primary">
            {lastEvent}
          </code>
          <p className="pt-1 text-[11px] font-bold uppercase tracking-wide text-text-secondary">
            {locale === "es" ? "Estado actual (JSON)" : "Live state (JSON)"}
          </p>
          <pre className="overflow-x-auto rounded-lg border border-border-subtle bg-bg-surface p-2.5 font-mono text-[11px] text-text-primary">
            <code>{liveStateJson}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 11. Async / Await, Loading & Network Error Lab (Block 8 · Module 29)
// ---------------------------------------------------------------------------

type AsyncScenario = "ok" | "http_404" | "offline";
type AsyncPhase = "idle" | "loading" | "success" | "error";

function AsyncNetworkLab({ locale }: { locale: Locale }) {
  const [scenario, setScenario] = useState<AsyncScenario>("ok");
  const [phase, setPhase] = useState<AsyncPhase>("idle");
  const [detail, setDetail] = useState<string>("");

  const simulateFetch = (nextScenario: AsyncScenario) => {
    setScenario(nextScenario);
    setPhase("loading");
    setDetail(
      locale === "es"
        ? "await fetch('/api/perfil') — esperando respuesta sin congelar..."
        : "await fetch('/api/perfil') — waiting without freezing UI...",
    );
    window.setTimeout(() => {
      if (nextScenario === "ok") {
        setPhase("success");
        setDetail('{ "nombre": "Ana", "progreso": 68 } · finally: loading = false');
      } else if (nextScenario === "http_404") {
        setPhase("error");
        setDetail(
          locale === "es"
            ? "res.ok === false (HTTP 404) → throw new Error(...) · finally: loading = false"
            : "res.ok === false (HTTP 404) → throw new Error(...) · finally: loading = false",
        );
      } else {
        setPhase("error");
        setDetail(
          locale === "es"
            ? "catch (err): Sin conexión a Internet · finally: loading = false"
            : "catch (err): Offline / network error · finally: loading = false",
        );
      }
    }, 550);
  };

  const phaseMeta =
    phase === "loading"
      ? {
          label: "loading",
          className:
            "border border-badge-accent-border bg-badge-accent-bg text-badge-accent-text",
        }
      : phase === "success"
        ? {
            label: "success",
            className:
              "border border-badge-success-border bg-badge-success-bg text-badge-success-text",
          }
        : phase === "error"
          ? {
              label: "error",
              className:
                "border border-badge-error-border bg-badge-error-bg text-badge-error-text",
            }
          : {
              label: "idle",
              className:
                "border border-border-subtle bg-bg-elevated text-text-primary",
            };

  return (
    <section
      aria-labelledby="lab-async-heading"
      className="studio-card-3d space-y-4 rounded-2xl p-5 sm:p-6"
    >
      <div className="space-y-1">
        <h3
          id="lab-async-heading"
          className="inline-flex items-center gap-2 text-base font-bold text-text-primary sm:text-lg"
        >
          <Globe className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
          <span>
            {locale === "es"
              ? "Simulador de estados: idle → loading → success / error"
              : "State simulator: idle → loading → success / error"}
          </span>
        </h3>
        <p className="text-xs text-text-secondary">
          {locale === "es"
            ? "Dispara una petición simulada y observa cómo finally siempre apaga el estado de carga."
            : "Trigger a mock request and watch finally always clear the loading state."}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "ok", es: "Simular 200 OK", en: "Simulate 200 OK" },
            { id: "http_404", es: "Simular 404 (res.ok)", en: "Simulate 404 (res.ok)" },
            { id: "offline", es: "Simular sin red", en: "Simulate offline" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            disabled={phase === "loading"}
            aria-pressed={scenario === item.id && phase !== "idle"}
            onClick={() => simulateFetch(item.id)}
            className={
              item.id === "ok"
                ? "studio-btn-3d inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold disabled:opacity-60"
                : "studio-pill-3d inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold disabled:opacity-60"
            }
          >
            {phase === "loading" && scenario === item.id && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            <span>{item[locale]}</span>
          </button>
        ))}
      </div>

      <div
        aria-live="polite"
        className="space-y-2.5 rounded-xl border border-border-subtle bg-bg-primary p-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-text-secondary">
            {locale === "es" ? "Estado actual:" : "Current state:"}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${phaseMeta.className}`}
          >
            {phase === "loading" && (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            )}
            {phaseMeta.label}
          </span>
        </div>
        <code className="block overflow-x-auto rounded-lg border border-border-subtle bg-bg-surface px-3 py-2 font-mono text-xs text-text-primary">
          {detail ||
            (locale === "es"
              ? "Pulsa un botón arriba para iniciar fetch()."
              : "Tap a button above to start fetch().")}
        </code>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 12. SQL CRUD & WHERE Safety Lab (Block 9 · Module 34)
// ---------------------------------------------------------------------------

type SqlOp = "select" | "insert" | "update" | "delete";

const SQL_DEMO_ROWS = [
  { id: 1, user: "Ana", lesson: "symbols-map", status: "completed" },
  { id: 2, user: "Luis", lesson: "symbols-map", status: "in_progress" },
  { id: 3, user: "Ana", lesson: "json-real", status: "in_progress" },
] as const;

function SqlCrudLab({ locale }: { locale: Locale }) {
  const [op, setOp] = useState<SqlOp>("update");
  const [withWhere, setWithWhere] = useState<boolean>(true);

  const queryText =
    op === "select"
      ? `SELECT user, lesson, status FROM progress${withWhere ? " WHERE user = 'Ana'" : ""};`
      : op === "insert"
        ? "INSERT INTO progress (user, lesson, status) VALUES ('Mia', 'sql-basico', 'in_progress');"
        : op === "update"
          ? `UPDATE progress SET status = 'completed'${withWhere ? " WHERE id = 3" : ""};`
          : `DELETE FROM progress${withWhere ? " WHERE id = 2" : ""};`;

  const affectedCount =
    op === "insert"
      ? 1
      : op === "select"
        ? withWhere
          ? 2
          : 3
        : withWhere
          ? 1
          : 3;

  const isDanger = (op === "update" || op === "delete") && !withWhere;

  return (
    <section
      aria-labelledby="lab-sql-heading"
      className="studio-card-3d space-y-4 rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3
            id="lab-sql-heading"
            className="inline-flex items-center gap-2 text-base font-bold text-text-primary sm:text-lg"
          >
            <Database className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
            <span>
              {locale === "es"
                ? "Simulador SQL: CRUD y el cinturón de WHERE"
                : "SQL simulator: CRUD and the WHERE seatbelt"}
            </span>
          </h3>
          <p className="text-xs text-text-secondary">
            {locale === "es"
              ? "Prueba las 4 operaciones y mira qué ocurre si olvidas el WHERE."
              : "Test all 4 operations and see what happens when WHERE is missing."}
          </p>
        </div>

        <button
          type="button"
          aria-pressed={withWhere}
          onClick={() => setWithWhere((p) => !p)}
          className="studio-pill-3d min-h-9 shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold"
        >
          {withWhere
            ? locale === "es"
              ? "WHERE: ACTIVADO"
              : "WHERE: ON"
            : locale === "es"
              ? "WHERE: DESACTIVADO"
              : "WHERE: OFF"}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(["select", "insert", "update", "delete"] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={op === item}
            onClick={() => setOp(item)}
            className="studio-pill-3d min-h-9 rounded-lg px-3 py-1 font-mono text-xs font-bold uppercase"
          >
            {item}
          </button>
        ))}
      </div>

      <div
        aria-live="polite"
        className={`space-y-3 rounded-xl border p-4 ${
          isDanger
            ? "border-badge-error-border bg-badge-error-bg text-badge-error-text"
            : "border-border-subtle bg-bg-primary text-text-primary"
        }`}
      >
        <code className="block overflow-x-auto rounded-lg border border-border-subtle bg-bg-surface px-3 py-2 font-mono text-xs text-text-primary">
          {queryText}
        </code>
        <p className="text-xs font-semibold">
          {isDanger
            ? locale === "es"
              ? `⚠️ ¡PELIGRO! Sin WHERE esta consulta afectaría las ${affectedCount} filas completas de la tabla.`
              : `⚠️ DANGER! Without WHERE this query hits all ${affectedCount} rows in the table.`
            : locale === "es"
              ? `Filas ${op === "select" ? "leídas" : op === "insert" ? "creadas" : op === "update" ? "actualizadas" : "borradas"}: ${affectedCount} de ${SQL_DEMO_ROWS.length}.`
              : `Rows ${op === "select" ? "read" : op === "insert" ? "inserted" : op === "update" ? "updated" : "deleted"}: ${affectedCount} of ${SQL_DEMO_ROWS.length}.`}
        </p>

        <div className="grid gap-1.5 sm:grid-cols-3">
          {SQL_DEMO_ROWS.map((row) => {
            const hit =
              op === "insert"
                ? false
                : !withWhere
                  ? true
                  : op === "select"
                    ? row.user === "Ana"
                    : op === "update"
                      ? row.id === 3
                      : row.id === 2;
            return (
              <div
                key={row.id}
                className={`rounded-lg border px-2.5 py-2 font-mono text-[11px] ${
                  hit
                    ? isDanger
                      ? "border-badge-error-border bg-bg-surface font-bold text-status-error-text"
                      : "border-badge-accent-border bg-surface-accent-tint font-bold text-text-primary"
                    : "border-border-subtle bg-bg-surface text-text-secondary"
                }`}
              >
                #{row.id} {row.user} · {row.lesson}
                <br />
                <span className="opacity-80">{row.status}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 13. Deploy Pipeline Lab (Block 9 · Module 36)
// ---------------------------------------------------------------------------

const DEPLOY_STAGES = [
  {
    id: "local",
    label: { es: "1. Local (PC)", en: "1. Local (PC)" },
    desc: {
      es: "Editas con npm run dev y verificas rápido con typecheck, test y build.",
      en: "Edit with npm run dev and verify locally with typecheck, test, and build.",
    },
  },
  {
    id: "github",
    label: { es: "2. GitHub", en: "2. GitHub" },
    desc: {
      es: "git push sube los commits al repositorio remoto y avisa a Vercel.",
      en: "git push uploads commits to the remote repo and notifies Vercel.",
    },
  },
  {
    id: "build",
    label: { es: "3. Build", en: "3. Build" },
    desc: {
      es: "Vercel ejecuta npm run build (TypeScript estricto + bundle + Service Worker).",
      en: "Vercel runs npm run build (strict TypeScript + bundle + Service Worker).",
    },
  },
  {
    id: "vercel",
    label: { es: "4. Vercel HTTPS", en: "4. Vercel HTTPS" },
    desc: {
      es: "Si el build termina en verde, publica la Preview URL o actualiza Producción.",
      en: "If the build succeeds, it publishes your Preview URL or updates Production.",
    },
  },
] as const;

function DeployPipelineLab({ locale }: { locale: Locale }) {
  const [stageId, setStageId] = useState<(typeof DEPLOY_STAGES)[number]["id"]>("build");
  const [simulateError, setSimulateError] = useState<boolean>(false);
  const current =
    DEPLOY_STAGES.find((s) => s.id === stageId) ?? DEPLOY_STAGES[0];

  return (
    <section
      aria-labelledby="lab-deploy-heading"
      className="studio-card-3d space-y-4 rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3
            id="lab-deploy-heading"
            className="inline-flex items-center gap-2 text-base font-bold text-text-primary sm:text-lg"
          >
            <Globe className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
            <span>
              {locale === "es"
                ? "Recorrido interactivo: Local → GitHub → Build → Vercel"
                : "Interactive pipeline: Local → GitHub → Build → Vercel"}
            </span>
          </h3>
          <p className="text-xs text-text-secondary">
            {locale === "es"
              ? "Toca cada estación o simula un error de compilación."
              : "Tap each stage or simulate a build failure."}
          </p>
        </div>

        <button
          type="button"
          aria-pressed={simulateError}
          onClick={() => setSimulateError((p) => !p)}
          className="studio-pill-3d min-h-9 shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold"
        >
          {simulateError
            ? locale === "es"
              ? "Error en build: SÍ"
              : "Build error: ON"
            : locale === "es"
              ? "Simular fallo en build"
              : "Simulate build error"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {DEPLOY_STAGES.map((stage) => (
          <button
            key={stage.id}
            type="button"
            aria-pressed={stageId === stage.id}
            onClick={() => setStageId(stage.id)}
            className="studio-pill-3d min-h-11 rounded-xl px-2.5 py-2 text-xs font-bold"
          >
            {stage.label[locale]}
          </button>
        ))}
      </div>

      <div
        aria-live="polite"
        className={`rounded-xl border p-4 text-xs sm:text-sm ${
          simulateError && (stageId === "build" || stageId === "vercel")
            ? "border-badge-error-border bg-badge-error-bg text-badge-error-text"
            : "border-accent/35 bg-surface-accent-tint text-text-primary"
        }`}
      >
        <p className="font-bold">
          {simulateError && stageId === "build"
            ? locale === "es"
              ? "❌ Build detenido por error de TypeScript"
              : "❌ Build halted on TypeScript error"
            : simulateError && stageId === "vercel"
              ? locale === "es"
                ? "🛡️ Producción protegida: sigue online la versión anterior"
                : "🛡️ Production protected: previous version stays online"
              : current.label[locale]}
        </p>
        <p className="mt-1 leading-relaxed">
          {simulateError && (stageId === "build" || stageId === "vercel")
            ? locale === "es"
              ? "Vercel no reemplaza tu sitio publicado cuando falla el build. Arregla el error local, corre npm run build y haz push de nuevo."
              : "Vercel never replaces your live site on a broken build. Fix it locally, run npm run build, and push again."
            : current.desc[locale]}
        </p>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 14. MVP Pre-Launch Checklist Lab (Block 9 · Module 38)
// ---------------------------------------------------------------------------

const MVP_CHECKS = [
  {
    id: "typecheck",
    es: "npm run typecheck pasó sin errores de tipos.",
    en: "npm run typecheck passed cleanly.",
  },
  {
    id: "tests",
    es: "npm test y validate:content aprobaron todos los módulos.",
    en: "npm test and validate:content passed all checks.",
  },
  {
    id: "build",
    es: "npm run build compiló limpio para producción.",
    en: "npm run build compiled cleanly for production.",
  },
  {
    id: "responsive",
    es: "Revisé contraste en modo oscuro/claro y pantalla móvil (360 px).",
    en: "Checked dark/light contrast and mobile layout (360 px).",
  },
  {
    id: "secrets",
    es: "Confirmé en git status que .env.local no está incluido.",
    en: "Confirmed in git status that .env.local is excluded.",
  },
] as const;

function MvpLaunchLab({ locale }: { locale: Locale }) {
  const [done, setDone] = useState<Record<string, boolean>>({});
  const completedCount = MVP_CHECKS.filter((c) => done[c.id]).length;
  const ready = completedCount === MVP_CHECKS.length;

  return (
    <section
      aria-labelledby="lab-mvp-heading"
      className="studio-card-3d space-y-4 rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3
            id="lab-mvp-heading"
            className="inline-flex items-center gap-2 text-base font-bold text-text-primary sm:text-lg"
          >
            <Rocket className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
            <span>
              {locale === "es"
                ? "Checklist interactivo antes de lanzar tu MVP"
                : "Interactive MVP pre-launch checklist"}
            </span>
          </h3>
          <p className="text-xs text-text-secondary">
            {locale === "es"
              ? "Marca cada paso que verificarías antes de compartir tu primera versión."
              : "Check off each step before sharing your first release."}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold ${
            ready
              ? "border border-badge-success-border bg-badge-success-bg text-badge-success-text"
              : "border border-badge-accent-border bg-badge-accent-bg text-badge-accent-text"
          }`}
        >
          {ready
            ? locale === "es"
              ? "¡MVP listo para publicar!"
              : "MVP ready to ship!"
            : `${completedCount}/${MVP_CHECKS.length}`}
        </span>
      </div>

      <div className="space-y-2">
        {MVP_CHECKS.map((item) => (
          <label
            key={item.id}
            className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2 text-xs font-medium text-text-primary sm:text-sm"
          >
            <input
              type="checkbox"
              checked={Boolean(done[item.id])}
              onChange={(e) =>
                setDone((prev) => ({ ...prev, [item.id]: e.target.checked }))
              }
              className="h-4 w-4 shrink-0 accent-[#0f766e]"
            />
            <span>{item[locale]}</span>
          </label>
        ))}
      </div>
    </section>
  );
}
