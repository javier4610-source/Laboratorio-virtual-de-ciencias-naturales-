/**
 * Corrección tolerante de respuestas escritas (tarjetas de escritura y de huecos).
 *
 * Veredictos y calificación sugerida (el estudiante puede elegir otra):
 *   exact   → Bien     · igual tras normalizar mayúsculas, espacios y puntuación
 *   article → Bien     · solo falta o sobra el artículo («chat» por «le chat»)
 *   accent  → Difícil  · solo fallan tildes o diacríticos («cafe» por «café»)
 *   tones   → Difícil  · zh: pinyin correcto sin tonos o con algún tono mal
 *   typo    → Difícil  · una errata en palabras de 5 o más letras
 *   wrong   → Otra vez
 */
import type { TargetLanguage } from "@/lib/tutor/schema";
import { numericToMarked } from "@/lib/lexico/pinyin";
import type { Grade } from "./types";

export type Verdict = "exact" | "article" | "accent" | "tones" | "typo" | "wrong" | "empty";

export interface AnswerCheck {
  verdict: Verdict;
  suggested: Grade;
  message: string;
}

const ARTICLES: Partial<Record<TargetLanguage, RegExp>> = {
  fr: /^(le|la|les|l'|un|une|des|du|de la|de l')\s*/,
  es: /^(el|la|los|las|un|una|unos|unas)\s+/,
  en: /^(the|a|an|to)\s+/,
};

export function normalize(s: string): string {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’`´]/g, "'")
    .replace(/[¡!¿?.,;:«»"“”()…。，！？、；：]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const stripDiacritics = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC");

function stripArticle(s: string, language: TargetLanguage): string {
  const re = ARTICLES[language];
  return re ? s.replace(re, "").trim() : s;
}

export function levenshtein(a: string, b: string): number {
  const x = Array.from(a);
  const y = Array.from(b);
  let prev = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[y.length];
}

/** «ni3 hao3», «nǐ hǎo», «nihao» → sílabas sin espacios para comparar. */
function pinyinKey(s: string, keepTones: boolean): string {
  let t = normalize(s).replace(/u:|v/g, "ü");
  if (/[1-5]/.test(t)) t = numericToMarked(t.replace(/([a-zü]+[1-5]?)/g, " $1 ").trim());
  t = t.replace(/[\s'-]/g, "");
  return keepTones ? t : stripDiacritics(t);
}

const OK = (verdict: Verdict, message: string): AnswerCheck => ({ verdict, suggested: 3, message });
const HARD = (verdict: Verdict, message: string): AnswerCheck => ({ verdict, suggested: 2, message });

/**
 * @param expected  formas aceptadas (la primera es la canónica): lema, forma tradicional, forma en contexto…
 * @param pinyin    zh: pinyin marcado de la respuesta canónica (se acepta escribir en pinyin)
 */
export function checkAnswer(
  given: string,
  expected: string[],
  language: TargetLanguage,
  pinyin?: string | null,
): AnswerCheck {
  const g = normalize(given);
  if (!g) return { verdict: "empty", suggested: 1, message: "Sin respuesta." };
  const targets = expected.map(normalize).filter(Boolean);

  if (targets.includes(g)) return OK("exact", "¡Correcto!");

  if (language === "zh") {
    if (pinyin && /[a-zü]/i.test(g)) {
      if (pinyinKey(g, true) === pinyinKey(pinyin, true)) return OK("exact", "¡Correcto! (en pinyin)");
      if (pinyinKey(g, false) === pinyinKey(pinyin, false)) {
        return HARD("tones", `Sílabas correctas, pero revisa los tonos: ${pinyin}.`);
      }
    }
    return { verdict: "wrong", suggested: 1, message: "No es esa palabra." };
  }

  const bare = stripArticle(g, language);
  const match = targets.find((t) => stripArticle(t, language) === bare);
  if (match !== undefined) {
    // Sobra el artículo (lo añadió el estudiante): correcto. Falta el que se esperaba: aviso.
    return match === stripArticle(match, language)
      ? OK("exact", "¡Correcto!")
      : OK("article", "¡Correcto! Recuerda aprenderla con su artículo.");
  }
  if (targets.some((t) => stripDiacritics(stripArticle(t, language)) === stripDiacritics(bare))) {
    return HARD("accent", "Casi: revisa las tildes y los acentos.");
  }
  if (targets.some((t) => { const c = stripArticle(t, language); return Array.from(c).length >= 5 && levenshtein(stripDiacritics(c), stripDiacritics(bare)) === 1; })) {
    return HARD("typo", "Casi: hay una errata.");
  }
  return { verdict: "wrong", suggested: 1, message: "No es esa palabra." };
}

/** Tarjeta de tonos: compara tono a tono (el neutro solo coincide con el neutro). */
export function checkTones(given: number[], expected: number[]): AnswerCheck & { perSyllable: boolean[] } {
  const perSyllable = expected.map((t, i) => given[i] === t);
  const right = perSyllable.filter(Boolean).length;
  if (right === expected.length) return { ...OK("exact", "¡Tonos correctos!"), perSyllable };
  if (expected.length > 1 && right === expected.length - 1) {
    return { ...HARD("tones", "Casi: un tono no es correcto."), perSyllable };
  }
  return { verdict: "wrong", suggested: 1, message: "Los tonos no son correctos.", perSyllable };
}
