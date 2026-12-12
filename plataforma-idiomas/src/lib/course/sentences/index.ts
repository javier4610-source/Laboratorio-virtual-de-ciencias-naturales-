/**
 * Frases completas de cada módulo del curso: oraciones adaptadas al nivel que combinan el
 * vocabulario del nivel con el punto gramatical del módulo. Una por línea:
 *   módulo | frase | traducción              (francés, inglés, español)
 *   módulo | frase | pinyin | traducción     (chino: pinyin con marcas de tono)
 * Traducciones al español (al inglés en el curso de español). Se cargan bajo demanda.
 */
import type { TargetLanguage } from "@/lib/tutor/schema";
import type { CourseExample } from "../index";

export type SentenceBank = Record<string, CourseExample[]>;

export function parseSentences(language: TargetLanguage, raw: string): SentenceBank {
  const out: SentenceBank = {};
  for (const lineRaw of raw.split("\n")) {
    const line = lineRaw.trim();
    if (!line || line.startsWith("#")) continue;
    const f = line.split("|").map((s) => s.trim());
    const want = language === "zh" ? 4 : 3;
    if (f.length !== want || f.some((x) => !x)) throw new Error(`Frase con ${f.length} campos (${language}): «${line.slice(0, 60)}»`);
    const id = f[0];
    if (!/^(A1|A2|B1|B2|C1|C2)-[1-6]$/.test(id)) throw new Error(`Módulo desconocido (${language}): ${id}`);
    const ex: CourseExample =
      language === "zh" ? { text: f[1], pinyin: f[2], translation: f[3] } : { text: f[1], pinyin: null, translation: f[2] };
    (out[id] ??= []).push(ex);
  }
  return out;
}

const LOADERS: Record<TargetLanguage, () => Promise<{ default: string }>> = {
  fr: () => import("./fr"),
  en: () => import("./en"),
  es: () => import("./es"),
  zh: () => import("./zh"),
};

const CACHE: Partial<Record<TargetLanguage, SentenceBank>> = {};
export async function loadSentences(language: TargetLanguage): Promise<SentenceBank> {
  if (!CACHE[language]) CACHE[language] = parseSentences(language, (await LOADERS[language]()).default);
  return CACHE[language]!;
}

/** Solo para pruebas y scripts. */
export function registerSentences(language: TargetLanguage, bank: SentenceBank) {
  CACHE[language] = bank;
}
