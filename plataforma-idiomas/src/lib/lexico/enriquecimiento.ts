/**
 * Esquema de salida del enriquecimiento (etapa 4). Se construye por idioma porque
 * las claves de `translations` dependen de los idiomas pedidos.
 *
 * Límites de la salida estructurada (API): sin campos opcionales, ≤ 16 campos con
 * unión (los `nullable`). Aquí: gender, ipa, stressed_syllable, sense.cefr y una nota
 * por idioma de explicación (4–7) → muy por debajo del límite.
 */
import { z } from "zod";
import { LEVELS, POS, REGISTERS, type Lang } from "./tipos";

export const GENDERS = ["masculine", "feminine", "neuter", "common", "epicene"] as const;

export function enrichmentSchema(translationLangs: string[], explanationLangs: string[]) {
  const translations = z.object(Object.fromEntries(translationLangs.map((l) => [l, z.array(z.string())])));
  const sentenceTranslations = z.object(Object.fromEntries(translationLangs.map((l) => [l, z.string()])));
  const notes = z.object(Object.fromEntries(explanationLangs.map((l) => [l, z.string().nullable()])));
  const item = z.object({
    lemma: z.string(),
    pos: z.enum(POS),
    gender: z.enum(GENDERS).nullable(),
    registers: z.array(z.enum(REGISTERS)),
    domains: z.array(z.string()),
    pronunciation: z.object({
      ipa: z.string().nullable(),
      syllables: z.array(z.string()),
      stressed_syllable: z.number().int().nullable(),
    }),
    measure_words: z.array(z.string()),
    usage_notes: notes,
    senses: z
      .array(
        z.object({
          definition: z.string(),
          cefr: z.enum(LEVELS).nullable(),
          translations,
          example: z.object({ text: z.string(), phonetic: z.string(), translations: sentenceTranslations }),
        }),
      )
      .min(1),
  });
  return { item, output: z.object({ items: z.array(item) }) };
}

export type EnrichedItem = z.infer<ReturnType<typeof enrichmentSchema>["item"]>;

/** Idiomas a los que se traduce: los otros tres idiomas meta + extras configurables. */
export function translationLanguagesFor(lang: Lang, extra: string[] = []): string[] {
  return [...(["es", "en", "fr", "zh"] as const).filter((l) => l !== lang), ...extra];
}

/** Idiomas de las notas de uso: español e inglés (salvo el propio idioma meta). */
export function explanationLanguagesFor(lang: Lang): string[] {
  return ["es", "en"].filter((l) => l !== lang);
}
