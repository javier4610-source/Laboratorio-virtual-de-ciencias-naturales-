/**
 * Validación determinista de una ficha enriquecida (etapa 5).
 *   - errores  → la ficha se vuelve a pedir al modelo
 *   - avisos   → entra como borrador y va a revisión humana
 */
import { hanCount, numericToMarked, tonesOf } from "./pinyin";
import type { EnrichedItem } from "./enriquecimiento";
import { levelIndex, type LeveledEntry, type Level } from "./tipos";

/** Longitud máxima de oración por nivel (cefr_level_specs.max_tutor_sentence_len). */
export const MAX_SENTENCE: Record<Level, number> = { A0: 6, A1: 10, A2: 14, B1: 18, B2: 24, C1: 30, C2: 40 };

export interface ValidationOutcome {
  /** La ficha se vuelve a pedir. */
  errors: string[];
  /** Defectos menores: la ficha entra como borrador ('draft'). */
  warnings: string[];
  /** Informativas para quien revisa; no cambian el estado. */
  notes: string[];
}

const norm = (s: string) => s.normalize("NFC").toLowerCase();
const wordCount = (s: string) => s.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;

/** ¿Contiene la oración la palabra (o una de sus formas, o su raíz)? */
function containsWord(sentence: string, entry: LeveledEntry): boolean {
  const s = norm(sentence);
  if (entry.language === "zh") return s.includes(entry.lemma) || (!!entry.traditional && s.includes(entry.traditional));
  const candidates = [entry.lemma, ...(entry.forms ?? [])].map(norm);
  if (candidates.some((c) => new RegExp(`(?<!\\p{L})${c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "u").test(s))) return true;
  // Flexión no listada (p. ej. un tiempo verbal poco frecuente): raíz de al menos 4 letras.
  const stem = norm(entry.lemma).slice(0, Math.max(4, entry.lemma.length - 3));
  return stem.length >= 4 && s.includes(stem);
}

export function validateEnriched(item: EnrichedItem, entry: LeveledEntry, translationLangs: string[]): ValidationOutcome {
  const errors: string[] = [];
  const warnings: string[] = [];
  const notes: string[] = [];
  const zh = entry.language === "zh";

  if (norm(item.lemma) !== norm(entry.lemma)) errors.push(`lemma distinto («${item.lemma}» ≠ «${entry.lemma}»)`);
  if (item.senses.length > 3) warnings.push(`${item.senses.length} acepciones (se conservan 3)`);

  // Pronunciación
  if (zh) {
    if (item.pronunciation.ipa) warnings.push("AFI en chino: se ignora (fuente de verdad: pinyin)");
    if (entry.pinyinNumeric) {
      const n = entry.pinyinNumeric.split(" ").length;
      if (n !== hanCount(entry.lemma)) warnings.push(`pinyin con ${n} sílabas para ${hanCount(entry.lemma)} caracteres`);
      if (tonesOf(entry.pinyinNumeric).some((t) => t < 1 || t > 5)) errors.push("tonos fuera de rango");
    } else {
      errors.push("falta el pinyin de la fuente");
    }
  } else {
    const ipa = item.pronunciation.ipa?.trim();
    if (!ipa) errors.push("falta el AFI");
    else if (/[/[\]]/.test(ipa)) warnings.push("AFI con barras o corchetes (se limpian)");
    if (!entry.ipa) notes.push("AFI generado por el modelo (sin diccionario)");
    const st = item.pronunciation.stressed_syllable;
    if (st != null && (st < 1 || st > item.pronunciation.syllables.length)) errors.push(`stressed_syllable ${st} fuera de rango`);
  }

  // Género
  if (item.gender && (zh || entry.language === "en")) warnings.push("género en un idioma sin género gramatical (se anula)");
  if (!item.gender && item.pos === "noun" && (entry.language === "fr" || entry.language === "es")) warnings.push("sustantivo sin género");

  // Acepciones
  item.senses.slice(0, 3).forEach((s, i) => {
    const at = `acepción ${i + 1}`;
    if (!s.definition.trim()) errors.push(`${at}: definición vacía`);
    for (const l of translationLangs) {
      const tr = (s.translations as Record<string, string[]>)[l];
      if (!tr?.length || tr.some((t) => !t.trim())) errors.push(`${at}: falta la traducción a ${l}`);
      const ex = (s.example.translations as Record<string, string>)[l];
      if (!ex?.trim()) errors.push(`${at}: falta la traducción del ejemplo a ${l}`);
    }
    const ex = s.example.text.trim();
    if (!ex) errors.push(`${at}: ejemplo vacío`);
    else if (!containsWord(ex, entry)) warnings.push(`${at}: el ejemplo no contiene la palabra («${ex}»)`);
    const level = s.cefr && levelIndex(s.cefr) > levelIndex(entry.level) ? s.cefr : entry.level;
    const len = zh ? hanCount(ex) : wordCount(ex);
    if (len > MAX_SENTENCE[level] + (zh ? 6 : 2)) warnings.push(`${at}: ejemplo largo para ${level} (${len})`);
    if (!s.example.phonetic.trim()) errors.push(`${at}: ejemplo sin transcripción`);
  });

  return { errors, warnings, notes };
}

/** Pinyin marcado de la ficha (la fuente es la numérica). */
export const markedPinyin = (entry: LeveledEntry) => (entry.pinyinNumeric ? numericToMarked(entry.pinyinNumeric) : null);
