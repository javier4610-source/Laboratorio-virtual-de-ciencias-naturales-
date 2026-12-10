/**
 * Corrección de los ejercicios de gramática y retroalimentación en cuatro pasos,
 * la misma pedagogía que Lía en el aula:
 *   (a) valida el esfuerzo · (b) señala el fragmento exacto · (c) explica la regla
 *   en el idioma del estudiante · (d) pide otro intento. Al tercer fallo se revela.
 */
import type { TargetLanguage } from "@/lib/tutor/schema";
import { stripDiacritics } from "@/lib/srs/answer";
import { explain, type Exercise, type Explained, type GrammarPoint } from "./types";

export const MAX_ATTEMPTS = 3;

const PUNCT = /[¡!¿?.,;:«»"“”()…。，！？、；：]/g;

export function normalizeAnswer(s: string, language: TargetLanguage): string {
  let t = s.normalize("NFC").toLowerCase().replace(/[’`´]/g, "'").replace(PUNCT, " ");
  t = t.replace(/\s*'\s*/g, "'").replace(/\s+/g, " ").trim();
  if (language === "zh") t = t.replace(/\s+/g, "");
  return t;
}

export function tokenize(s: string, language: TargetLanguage): string[] {
  const n = normalizeAnswer(s, language);
  if (!n) return [];
  return language === "zh" ? Array.from(n) : n.split(" ");
}

/** Respuestas aceptadas de un ejercicio. */
export function acceptedAnswers(ex: Exercise): string[] {
  switch (ex.kind) {
    case "choice": return [ex.answer];
    case "gap": return ex.answers;
    case "order": return ex.answers;
    case "fix": return ex.answers;
  }
}

/** La frase completa con la respuesta (para leerla en voz alta o mostrarla al final). */
export function fullSentence(ex: Exercise, answer = acceptedAnswers(ex)[0]): string {
  if ((ex.kind === "choice" || ex.kind === "gap") && ex.prompt.includes("___")) return ex.prompt.replace("___", answer);
  return answer;
}

export interface Grade {
  correct: boolean;
  /** Solo fallan tildes o diacríticos. */
  accentOnly: boolean;
  /** Respuesta aceptada más parecida a la del estudiante. */
  closest: string;
  /** Fragmentos de la respuesta del estudiante que no encajan. */
  wrong: string[];
  /** Fragmentos de la respuesta correcta que faltan. */
  missing: string[];
  /** Error típico reconocido. */
  mistake: Explained | null;
}

interface Diff { wrong: string[]; missing: string[]; distance: number }

/** Diferencias por palabras (por caracteres en chino) con la subsecuencia común más larga. */
export function diffTokens(given: string[], expected: string[], language: TargetLanguage): Diff {
  const n = given.length;
  const m = expected.length;
  const L = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      L[i][j] = given[i] === expected[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    }
  }
  const keepG = new Array<boolean>(n).fill(false);
  const keepE = new Array<boolean>(m).fill(false);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (given[i] === expected[j]) { keepG[i] = keepE[j] = true; i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  const sep = language === "zh" ? "" : " ";
  const groups = (toks: string[], keep: boolean[]) => {
    const out: string[] = [];
    let cur: string[] = [];
    toks.forEach((tk, k) => {
      if (!keep[k]) cur.push(tk);
      else if (cur.length) { out.push(cur.join(sep)); cur = []; }
    });
    if (cur.length) out.push(cur.join(sep));
    return out;
  };
  const lcs = L[0][0];
  return { wrong: groups(given, keepG), missing: groups(expected, keepE), distance: n + m - 2 * lcs };
}

function matchesMistake(given: string, match: string, language: TargetLanguage): boolean {
  const g = normalizeAnswer(given, language);
  const m = normalizeAnswer(match, language);
  if (!m) return false;
  if (g === m) return true;
  return language === "zh" ? g.includes(m) : ` ${g} `.includes(` ${m} `);
}

export function gradeAnswer(ex: Exercise, given: string, language: TargetLanguage): Grade {
  const answers = acceptedAnswers(ex);
  const g = normalizeAnswer(given, language);
  if (answers.some((a) => normalizeAnswer(a, language) === g)) {
    return { correct: true, accentOnly: false, closest: given, wrong: [], missing: [], mistake: null };
  }
  const accentOnly = !!g && answers.some((a) => stripDiacritics(normalizeAnswer(a, language)) === stripDiacritics(g));

  // Comparar con la respuesta completa: en ejercicios de hueco, la frase entera da mejor contexto.
  const gt = tokenize(given, language);
  let best: { answer: string; diff: Diff } | null = null;
  for (const a of answers) {
    const diff = diffTokens(gt, tokenize(a, language), language);
    if (!best || diff.distance < best.diff.distance) best = { answer: a, diff };
  }
  const mistake = ex.mistakes?.find((mk) => matchesMistake(given, mk.match, language))?.note ?? null;
  return {
    correct: false,
    accentOnly,
    closest: best?.answer ?? answers[0],
    wrong: best?.diff.wrong ?? [],
    missing: best?.diff.missing ?? [],
    mistake,
  };
}

// ---------------------------------------------------------------------------
// Retroalimentación en cuatro pasos

export interface Feedback {
  encouragement: string; // (a)
  pinpoint: string; // (b)
  rule: string; // (c)
  retry: string | null; // (d); null si ya se revela la respuesta
  reveal: string | null; // respuesta correcta (tercer intento)
}

const PRAISE: Record<"es" | "en", { near: string[]; far: string[]; correct: string[]; correctAfter: string[] }> = {
  es: {
    near: ["¡Casi! Vas muy bien encaminado.", "¡Muy cerca! Solo falta un detalle.", "¡Buen intento! Está casi perfecto."],
    far: ["¡Buen intento! Equivocarse es parte de aprender.", "Gracias por intentarlo: vamos a verlo juntos.", "¡Sigue así! Este punto cuesta al principio."],
    correct: ["¡Correcto!", "¡Perfecto!", "¡Muy bien!"],
    correctAfter: ["¡Ahora sí! Bien corregido.", "¡Eso es! Lo has corregido tú."],
  },
  en: {
    near: ["Almost! You're on the right track.", "Very close! Just one detail.", "Good try! It's nearly perfect."],
    far: ["Good try! Mistakes are part of learning.", "Thanks for trying: let's look at it together.", "Keep going! This one is tricky at first."],
    correct: ["Correct!", "Perfect!", "Well done!"],
    correctAfter: ["That's it! Well corrected.", "Yes! You fixed it yourself."],
  },
};

const pickOne = (list: string[], seed: string) => list[Array.from(seed).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % list.length];

export function praise(seed: string, explainIn: string, afterRetry: boolean): string {
  const p = PRAISE[explainIn === "en" ? "en" : "es"];
  return pickOne(afterRetry ? p.correctAfter : p.correct, seed);
}

export function feedbackFor(
  ex: Exercise,
  grade: Grade,
  attempt: number,
  point: GrammarPoint,
  explainIn: string,
  given: string,
): Feedback {
  const en = explainIn === "en";
  const p = PRAISE[en ? "en" : "es"];
  const near = grade.accentOnly || (grade.wrong.length + grade.missing.length <= 1);
  const encouragement = pickOne(near ? p.near : p.far, `${ex.id}:${attempt}`);
  const q = (s: string) => `«${s}»`;

  let pinpoint: string;
  if (grade.accentOnly) {
    pinpoint = en ? `Check the accents in ${q(given.trim())}.` : `Revisa las tildes en ${q(given.trim())}.`;
  } else if (ex.kind === "choice") {
    pinpoint = en ? `${q(given)} is not the right option here.` : `${q(given)} no es la opción correcta aquí.`;
  } else if (!given.trim()) {
    pinpoint = en ? "Write your answer first." : "Escribe primero tu respuesta.";
  } else if (grade.wrong.length) {
    pinpoint = en
      ? `Look at ${grade.wrong.map(q).join(" and ")}.`
      : `Fíjate en ${grade.wrong.map(q).join(" y ")}.`;
  } else if (grade.missing.length) {
    pinpoint = en ? "Something is missing in your sentence." : "Falta algo en tu frase.";
  } else {
    pinpoint = en ? "The word order is not right yet." : "El orden de las palabras aún no es correcto.";
  }

  const rule = explain(grade.mistake ?? point.summary, explainIn);
  if (attempt >= MAX_ATTEMPTS) {
    return { encouragement, pinpoint, rule, retry: null, reveal: fullSentence(ex, grade.closest) };
  }
  let retry = en ? "Try again!" : "¡Inténtalo otra vez!";
  if (attempt === MAX_ATTEMPTS - 1 && ex.kind !== "choice" && ex.kind !== "order") {
    // Segunda pista: el comienzo de la parte que falla.
    const target = grade.missing[0] ?? grade.closest;
    const start = Array.from(target).slice(0, Math.max(1, Math.ceil(Array.from(target).length / 3))).join("");
    retry += en ? ` Hint: it starts with ${q(start + "…")}.` : ` Pista: empieza por ${q(start + "…")}.`;
  }
  return { encouragement, pinpoint, rule, retry, reveal: null };
}
