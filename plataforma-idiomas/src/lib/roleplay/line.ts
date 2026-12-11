/** Construcción de frases del guion de demostración (tokens, AFI y pinyin). */
import type { TargetLanguage, Utterance } from "@/lib/tutor/schema";
import { toneOfSyllable } from "@/lib/tutor/validate";

const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*|[^\s\p{L}\p{N}]/gu;
const IS_WORD = /[\p{L}\p{N}]/u;

/**
 * Frase con sus tokens.
 * - Alfabéticos: `phonetic` es una transcripción AFI por palabra, separadas por espacios.
 * - Chino: `text` lleva las palabras separadas por espacios y `phonetic` el pinyin de cada
 *   palabra separado por «|» (sílabas con espacios).
 */
export function line(lang: TargetLanguage, text: string, phonetic: string, translation: string): Utterance {
  if (lang === "zh") {
    const words = text.split(/\s+/).filter(Boolean);
    const phon = phonetic.split("|").map((p) => p.trim());
    let k = 0;
    const tokens = words.map((surface) => {
      if (!IS_WORD.test(surface)) return { surface, phonetic: "", tones: null, lemma: null, gloss: "", is_punctuation: true };
      const p = phon[k++];
      if (p === undefined) throw new Error(`Falta el pinyin de «${surface}» en «${text}»`);
      return { surface, phonetic: p, tones: p.split(/\s+/).map(toneOfSyllable), lemma: surface, gloss: "", is_punctuation: false };
    });
    if (k !== phon.length) throw new Error(`Sobra pinyin en «${text}»`);
    return { text: words.join(""), text_alt_script: null, translation, phonetic: phon.join(" "), tokens };
  }
  const words = text.match(WORD) ?? [];
  const phon = phonetic.split(/\s+/).filter(Boolean);
  let k = 0;
  const tokens = words.map((surface) => {
    if (!IS_WORD.test(surface)) return { surface, phonetic: "", tones: null, lemma: null, gloss: "", is_punctuation: true };
    const p = phon[k++];
    if (p === undefined) throw new Error(`Falta la transcripción de «${surface}» en «${text}»`);
    return { surface, phonetic: p, tones: null, lemma: surface.toLowerCase(), gloss: "", is_punctuation: false };
  });
  if (k !== phon.length) throw new Error(`Sobra transcripción en «${text}»`);
  return { text, text_alt_script: null, translation, phonetic: phon.join(" "), tokens };
}
