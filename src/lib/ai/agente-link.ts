export type AgenteStudyLevel = "principiante" | "intermedio" | "avanzado";

export function getPublicAgenteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_AGENTE_URL?.trim() ?? "";
  return raw.replace(/\/+$/, "");
}

export function buildOpenInAgenteUrl(params: {
  topic: string;
  level?: AgenteStudyLevel;
}): string | null {
  const base = getPublicAgenteUrl();
  if (!base) return null;
  const search = new URLSearchParams({
    mode: "study",
    topic: params.topic,
    level: params.level ?? "principiante",
  });
  return `${base}/?${search.toString()}`;
}
