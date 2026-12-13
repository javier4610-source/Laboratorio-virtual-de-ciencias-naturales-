/**
 * Ampliación grande del vocabulario local (≈4000 entradas por idioma, A1 → C2), en tres tandas:
 * 1.ª (archivos a-c, ≈1000), 2.ª (archivos d-f, ≈2000) y 3.ª (g-j, ≈1000 expresiones coloquiales y jerga). Se carga bajo demanda, un idioma cada vez,
 * para no engordar la página. Las tandas van una detrás de otra: los ids (por posición) no cambian.
 */
import type { TargetLanguage } from "@/lib/tutor/schema";
import { parseCompact, type CompactEntry } from "./parse";

type Chunk = Promise<{ default: string }>;
const SOURCES: Record<TargetLanguage, () => [Chunk[], Chunk[], Chunk[]]> = {
  fr: () => [[import("./fr-a"), import("./fr-b"), import("./fr-c")], [import("./fr-d"), import("./fr-e"), import("./fr-f")], [import("./fr-g"), import("./fr-h"), import("./fr-i"), import("./fr-j")]],
  en: () => [[import("./en-a"), import("./en-b"), import("./en-c")], [import("./en-d"), import("./en-e"), import("./en-f")], [import("./en-g"), import("./en-h"), import("./en-i"), import("./en-j")]],
  es: () => [[import("./es-a"), import("./es-b"), import("./es-c")], [import("./es-d"), import("./es-e"), import("./es-f")], [import("./es-g"), import("./es-h"), import("./es-i"), import("./es-j")]],
  zh: () => [[import("./zh-a"), import("./zh-b"), import("./zh-c")], [import("./zh-d"), import("./zh-e"), import("./zh-f")], [import("./zh-g"), import("./zh-h"), import("./zh-i"), import("./zh-j")]],
};

/** Tanda de expresiones coloquiales y jerga (3.ª tanda, archivos g-j). */
export const COLLOQUIAL_WAVE = 3;

export async function loadBigDeck(language: TargetLanguage): Promise<CompactEntry[]> {
  const waves = SOURCES[language]();
  const parts = await Promise.all(waves.map((w) => Promise.all(w)));
  const join = (ps: { default: string }[]) => ps.map((p) => p.default).join("\n");
  return parts.flatMap((ps, i) => parseCompact(language, join(ps), i + 1));
}
