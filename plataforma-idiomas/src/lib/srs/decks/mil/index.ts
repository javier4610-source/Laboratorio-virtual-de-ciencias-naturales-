/**
 * Ampliación grande del vocabulario local (≈3000 palabras por idioma, A1 → C2), en dos tandas:
 * 1.ª (archivos a-c, ≈1000) y 2.ª (archivos d-f, ≈2000). Se carga bajo demanda, un idioma cada vez,
 * para no engordar la página. Las tandas van una detrás de otra: los ids (por posición) no cambian.
 */
import type { TargetLanguage } from "@/lib/tutor/schema";
import { parseCompact, type CompactEntry } from "./parse";

type Chunk = Promise<{ default: string }>;
const SOURCES: Record<TargetLanguage, () => [Chunk[], Chunk[]]> = {
  fr: () => [[import("./fr-a"), import("./fr-b"), import("./fr-c")], [import("./fr-d"), import("./fr-e"), import("./fr-f")]],
  en: () => [[import("./en-a"), import("./en-b"), import("./en-c")], [import("./en-d"), import("./en-e"), import("./en-f")]],
  es: () => [[import("./es-a"), import("./es-b"), import("./es-c")], [import("./es-d"), import("./es-e"), import("./es-f")]],
  zh: () => [[import("./zh-a"), import("./zh-b"), import("./zh-c")], [import("./zh-d"), import("./zh-e"), import("./zh-f")]],
};

export async function loadBigDeck(language: TargetLanguage): Promise<CompactEntry[]> {
  const [w1, w2] = SOURCES[language]();
  const [p1, p2] = await Promise.all([Promise.all(w1), Promise.all(w2)]);
  const join = (ps: { default: string }[]) => ps.map((p) => p.default).join("\n");
  return [...parseCompact(language, join(p1), 1), ...parseCompact(language, join(p2), 2)];
}
