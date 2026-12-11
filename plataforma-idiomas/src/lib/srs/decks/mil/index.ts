/**
 * Ampliación grande del vocabulario local (≈1000 palabras por idioma, A1 → C2).
 * Se carga bajo demanda, un idioma cada vez, para no engordar la página.
 */
import type { TargetLanguage } from "@/lib/tutor/schema";
import { parseCompact, type CompactEntry } from "./parse";

type Chunk = Promise<{ default: string }>;
const SOURCES: Record<TargetLanguage, () => Chunk[]> = {
  fr: () => [import("./fr-a"), import("./fr-b"), import("./fr-c")],
  en: () => [import("./en-a"), import("./en-b"), import("./en-c")],
  es: () => [import("./es-a"), import("./es-b"), import("./es-c")],
  zh: () => [import("./zh-a"), import("./zh-b"), import("./zh-c")],
};

export async function loadBigDeck(language: TargetLanguage): Promise<CompactEntry[]> {
  const parts = await Promise.all(SOURCES[language]());
  return parseCompact(language, parts.map((p) => p.default).join("\n"));
}
