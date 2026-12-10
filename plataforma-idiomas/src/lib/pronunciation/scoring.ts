/**
 * Lectura en voz alta: compara lo que reconoció el sistema de voz con la frase modelo,
 * palabra a palabra (carácter a carácter en chino), y redacta la retroalimentación
 * en cuatro pasos: (a) ánimo · (b) palabras que no se entendieron · (c) el sonido y
 * cómo articularlo · (d) otro intento.
 *
 * El reconocimiento de voz no es un juez fonético perfecto: si una palabra no se
 * reconoce, lo más probable es que su pronunciación se alejara de la esperada.
 */
import type { TargetLanguage, Utterance } from "@/lib/tutor/schema";
import { line } from "@/lib/roleplay/demo-script";
import { TONE_GUIDE } from "./drills";
import type { Tone, ToneResult } from "./tones";
import { normalizeAnswer } from "@/lib/grammar/grading";
import { stripDiacritics } from "@/lib/srs/answer";
import { explain, type Explained } from "@/lib/grammar/types";

export interface WordScore {
  /** Palabra de la frase modelo, tal cual se muestra. */
  word: string;
  status: "ok" | "wrong" | "missed";
  /** Lo que se entendió en su lugar. */
  heard?: string;
}

export interface ReadingScore {
  words: WordScore[];
  /** 0–100 */
  score: number;
  /** Palabras reconocidas que no están en la frase. */
  extra: string[];
}

/** Palabras visibles de la frase (con su puntuación pegada) y su forma comparable. */
function units(text: string, language: TargetLanguage): { shown: string; key: string }[] {
  if (language === "zh") {
    return Array.from(text)
      .filter((ch) => /\p{Script=Han}|\p{L}|\p{N}/u.test(ch))
      .map((ch) => ({ shown: ch, key: ch }));
  }
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => ({ shown: w, key: stripDiacritics(normalizeAnswer(w, language)).replace(/[-']/g, "") }))
    .filter((u) => u.key);
}

export function scoreReading(target: string, heard: string, language: TargetLanguage): ReadingScore {
  const t = units(target, language);
  const h = units(heard, language);
  // Subsecuencia común más larga.
  const L = Array.from({ length: t.length + 1 }, () => new Array<number>(h.length + 1).fill(0));
  for (let i = t.length - 1; i >= 0; i--) {
    for (let j = h.length - 1; j >= 0; j--) {
      L[i][j] = t[i].key === h[j].key ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    }
  }
  const words: WordScore[] = [];
  const extra: string[] = [];
  let i = 0, j = 0;
  let pendingT: number[] = [], pendingH: number[] = [];
  const flush = () => {
    // Entre dos aciertos: emparejar en orden las palabras fallidas con lo que se oyó.
    pendingT.forEach((ti, k) => {
      const hj = pendingH[k];
      words.push(hj !== undefined ? { word: t[ti].shown, status: "wrong", heard: h[hj].shown } : { word: t[ti].shown, status: "missed" });
    });
    pendingH.slice(pendingT.length).forEach((hj) => extra.push(h[hj].shown));
    pendingT = [];
    pendingH = [];
  };
  while (i < t.length || j < h.length) {
    if (i < t.length && j < h.length && t[i].key === h[j].key) {
      flush();
      words.push({ word: t[i].shown, status: "ok" });
      i++; j++;
    } else if (j < h.length && (i >= t.length || L[i][j + 1] >= L[i + 1][j])) {
      pendingH.push(j++);
    } else {
      pendingT.push(i++);
    }
  }
  flush();
  const ok = words.filter((w) => w.status === "ok").length;
  return { words, extra, score: t.length ? Math.round((100 * ok) / t.length) : 0 };
}

export interface PronunciationFeedback {
  encouragement: string;
  pinpoint: string | null;
  rule: string | null;
  retry: string | null;
}

/** Retroalimentación en cuatro pasos para una lectura (frase o palabra de un par mínimo). */
export function readingFeedback(
  result: ReadingScore,
  focus: { explanation: Explained; tip: Explained } | null,
  explainIn: string,
  attempt: number,
): PronunciationFeedback {
  const en = explainIn === "en";
  const q = (s: string) => `«${s}»`;
  if (result.score === 100) {
    return {
      encouragement: attempt > 1 ? (en ? "Now it's clear! Well corrected." : "¡Ahora sí se entiende todo! Bien corregido.") : en ? "Excellent: every word came through clearly." : "¡Excelente! Se entendieron todas las palabras.",
      pinpoint: null, rule: null, retry: null,
    };
  }
  const encouragement =
    result.score >= 70
      ? en ? "Very good: most of the sentence came through." : "¡Muy bien! Se entendió casi toda la frase."
      : result.score > 0
        ? en ? "Good effort: part of it came through." : "¡Buen intento! Una parte se entendió bien."
        : en ? "Thanks for trying: let's go step by step." : "Gracias por intentarlo: vamos paso a paso.";
  const wrong = result.words.filter((w) => w.status === "wrong");
  const missed = result.words.filter((w) => w.status === "missed");
  const parts: string[] = [];
  if (wrong.length) {
    parts.push(wrong.map((w) => (en ? `${q(w.word)} sounded like ${q(w.heard!)}` : `${q(w.word)} sonó como ${q(w.heard!)}`)).join("; "));
  }
  if (missed.length) {
    parts.push(en ? `${missed.map((w) => q(w.word)).join(", ")} did not come through` : `no se entendió ${missed.map((w) => q(w.word)).join(", ")}`);
  }
  const pinpoint = parts.join(" · ");
  const rule = focus ? `${explain(focus.explanation, explainIn)} ${explain(focus.tip, explainIn)}` : null;
  const retry = en ? "Listen to the model again (try 0.75×) and repeat it." : "Escucha otra vez el modelo (prueba a 0.75×) y repítelo.";
  return { encouragement, pinpoint: pinpoint.charAt(0).toUpperCase() + pinpoint.slice(1) + ".", rule, retry };
}

/** Frase o palabra del laboratorio como Utterance (tokens con AFI o pinyin, para voz y karaoke). */
export function labUtterance(text: string, phonetic: string, language: TargetLanguage): Utterance {
  if (language !== "zh") return line(language, text, phonetic, "");
  // Chino: un token por carácter, con su sílaba de pinyin.
  const syllables = phonetic.split(/\s+/).filter(Boolean);
  const spaced = Array.from(text).join(" ");
  const pinyin = Array.from(text).filter((ch) => /\p{Script=Han}/u.test(ch)).map((_, i) => syllables[i] ?? "").join("|");
  return line("zh", spaced, pinyin, "");
}


/** Retroalimentación en cuatro pasos del analizador de tonos. */
export function toneFeedback(result: ToneResult, expected: Tone, explainIn: string, attempt: number): PronunciationFeedback {
  const en = explainIn === "en";
  const g = (t: Tone) => TONE_GUIDE[t];
  if (!result.tone) {
    return {
      encouragement: en ? "Let's try that again." : "Vamos a intentarlo otra vez.",
      pinpoint: en ? "No clear voice was detected." : "No se detectó la voz con claridad.",
      rule: en ? "Say the syllable clearly and hold the vowel for about half a second, close to the microphone." : "Di la sílaba con claridad, alargando la vocal medio segundo, cerca del micrófono.",
      retry: en ? "Press the button and speak." : "Pulsa el botón y habla.",
    };
  }
  if (result.tone === expected) {
    return {
      encouragement: attempt > 1 ? (en ? "That's it! Well corrected." : "¡Ahora sí! Bien corregido.") : en ? "Great! Your pitch follows the right tone." : "¡Muy bien! Tu entonación sigue el tono correcto.",
      pinpoint: null, rule: null, retry: null,
    };
  }
  return {
    encouragement: en ? "Good try: the syllable came through." : "¡Buen intento! La sílaba se oye bien.",
    pinpoint: en
      ? `Your pitch was ${explain(g(result.tone).shape, "en")} (${explain(g(result.tone).name, "en")}), but this is the ${explain(g(expected).name, "en")}: ${explain(g(expected).shape, "en")}.`
      : `Tu voz fue ${explain(g(result.tone).shape, "es")} (${explain(g(result.tone).name, "es")}), pero aquí va el ${explain(g(expected).name, "es")}: ${explain(g(expected).shape, "es")}.`,
    rule: explain(g(expected).tip, explainIn),
    retry: en ? "Listen to the model and compare the two curves. Try again!" : "Escucha el modelo, compara las dos curvas y vuelve a intentarlo.",
  };
}

