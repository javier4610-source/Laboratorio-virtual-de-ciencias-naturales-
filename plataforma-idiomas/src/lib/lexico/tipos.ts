/**
 * Tipos del pipeline de población del banco léxico (fase 4).
 * Cada etapa lee y escribe JSONL con estos registros en datos/lexico/<idioma>/.
 */
import { z } from "zod";

export const LEVELS = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type Level = (typeof LEVELS)[number];
export const levelIndex = (l: Level) => LEVELS.indexOf(l);

/** Unidades nuevas por nivel (= cefr_level_specs.new_lexemes_in_level, migración 0001). */
export const LEVEL_QUOTAS: Record<Level, number> = { A0: 150, A1: 550, A2: 800, B1: 1000, B2: 1100, C1: 800, C2: 600 };

export const TARGET_LANGUAGES = ["en", "fr", "es", "zh"] as const;
export type Lang = (typeof TARGET_LANGUAGES)[number];

/** = enum public.part_of_speech */
export const POS = [
  "noun", "proper_noun", "verb", "auxiliary", "adjective", "adverb", "pronoun", "determiner", "article",
  "preposition", "conjunction", "interjection", "numeral", "classifier", "particle", "prefix", "suffix",
  "phrase", "idiom", "phrasal_verb", "collocation", "chengyu",
] as const;
export type Pos = (typeof POS)[number];

export const REGISTERS = ["neutral", "formal", "colloquial", "slang", "business", "academic", "literary", "technical", "vulgar", "archaic"] as const;

/** Etapa 1: candidato procedente de las fuentes (sin IA). */
export interface Candidate {
  language: Lang;
  lemma: string;
  /** Lista de origen y su identificador (importación idempotente). */
  source: string;
  sourceRef: string;
  /** Rango de frecuencia dentro del idioma (1 = la más frecuente). */
  rank: number;
  zipf?: number;
  forms?: string[];
  /** Pistas de las fuentes (no se guardan tal cual: orientan al modelo). */
  posHint?: Pos | null;
  glossHints?: string[];
  /** Nivel según una lista graduada (CEFRLex) si se aportó. */
  gradedLevel?: Level | null;
  /** Chino */
  hskLevel?: number | null; // 1-7 (7 = banda 7-9 de HSK 3.0)
  traditional?: string | null;
  pinyinNumeric?: string | null;
  measureWords?: string[];
  /** Pronunciación de un diccionario (Wiktionary), si se aportó. */
  ipa?: string | null;
}

/** Etapa 2: decisión del triaje (modelo) sobre cada candidato. */
export const TriageItemSchema = z.object({
  lemma: z.string().describe("El lema tal como se recibió"),
  keep: z.boolean().describe("¿Debe entrar en un curso general de idioma?"),
  reason: z.enum(["ok", "proper_noun", "abbreviation", "foreign_word", "offensive", "not_a_word", "inflected_form", "too_specialized"]),
  corrected_lemma: z.string().nullable().describe("Lema correcto si el recibido es una forma flexionada o está mal lematizado; si no, null"),
  pos: z.enum(POS).describe("Categoría principal en el uso más frecuente"),
  cefr: z.enum(LEVELS).describe("Nivel MCER en el que un estudiante suele aprender esta palabra (A0 = primeras 150 palabras)"),
});
export type TriageItem = z.infer<typeof TriageItemSchema>;
export const TriageOutputSchema = z.object({ items: z.array(TriageItemSchema) });

/** Etapa 3: candidato nivelado (entra en el banco). */
export interface LeveledEntry extends Candidate {
  pos: Pos;
  level: Level;
  llmLevel: Level | null;
  /** Motivos por los que conviene revisión humana. */
  flags: string[];
}
