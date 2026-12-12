/**
 * Clases del curso guiado, inspiradas en la metodología Assimil: un diálogo breve y completo por clase,
 * con líneas numeradas, traducción, notas que remiten a las líneas y ejercicios; cada módulo tiene
 * dos clases con diálogo y una tercera de repaso («segunda ola»: del español al idioma meta).
 * Los diálogos son originales y usan el vocabulario y la gramática del módulo.
 *
 * Formato (un archivo por idioma, se carga bajo demanda):
 *   ## A1-1 · Título de la clase · tema          ← tema = clave de la ilustración (lesson-art)
 *   @ Léa=f Marc=m                              ← reparto: f (voz femenina) o m (masculina)
 *   Léa: Bonjour ! | ¡Hola!                     ← personaje: texto | traducción
 *   王明: 你好！ | nǐ hǎo | ¡Hola!               ← chino: texto | pinyin (una sílaba por carácter) | traducción
 *   > 1,3: Nota que remite a las líneas 1 y 3.
 *   ? Frase del ejercicio | traducción           ← chino: frase | pinyin | traducción
 * Traducciones y notas en español (en inglés en el curso de español).
 */
import type { TargetLanguage } from "@/lib/tutor/schema";
import type { CourseModule } from "../index";

export type Voice = "f" | "m";

export interface LessonLine {
  n: number;
  speaker: string;
  text: string;
  pinyin: string | null;
  /** Pronunciación en AFI (inglés, francés y español; generada en lessons/pron). */
  ipa: string | null;
  translation: string;
}

export interface LessonNote {
  refs: number[];
  text: string;
}

export interface LessonExercise {
  text: string;
  pinyin: string | null;
  ipa: string | null;
  translation: string;
}

export interface Lesson {
  /** «A1-1.1», «A1-1.2». */
  id: string;
  moduleId: string;
  /** 1 o 2 dentro del módulo (la 3 es el repaso, que se genera). */
  index: number;
  title: string;
  theme: string;
  cast: Record<string, Voice>;
  lines: LessonLine[];
  notes: LessonNote[];
  exercises: LessonExercise[];
}

export type LessonBank = Record<string, Lesson[]>;

/** Clases por módulo: dos con diálogo y una de repaso. */
export const LESSONS_PER_MODULE = 3;
export const DIALOGUES_PER_MODULE = 2;

/** Número de la clase en todo el curso («Lección 14»), como en Assimil. */
export const lessonNumber = (mod: Pick<CourseModule, "order">, idx: number) => mod.order * LESSONS_PER_MODULE + idx + 1;

const MODULE_ID = /^(A1|A2|B1|B2|C1|C2)-[1-6]$/;

export function parseLessons(language: TargetLanguage, raw: string): LessonBank {
  const out: LessonBank = {};
  let cur: Lesson | null = null;
  const fail = (msg: string, line: string): never => {
    throw new Error(`Clases (${language}): ${msg} «${line.slice(0, 70)}»`);
  };
  const close = () => {
    if (!cur) return;
    if (!cur.lines.length) fail("clase sin diálogo", cur.id);
    (out[cur.moduleId] ??= []).push(cur);
    cur = null;
  };
  for (const lineRaw of raw.split("\n")) {
    const line = lineRaw.trim();
    if (!line || line.startsWith("#!")) continue;
    if (line.startsWith("## ")) {
      close();
      const f = line.slice(3).split("·").map((s) => s.trim());
      if (f.length !== 3 || f.some((x) => !x)) fail("cabecera con formato incorrecto", line);
      const [moduleId, title, theme] = f;
      if (!MODULE_ID.test(moduleId)) fail("módulo desconocido", line);
      const index = (out[moduleId]?.length ?? 0) + 1;
      cur = { id: `${moduleId}.${index}`, moduleId, index, title, theme, cast: {}, lines: [], notes: [], exercises: [] };
      continue;
    }
    if (!cur) fail("línea fuera de una clase", line);
    const lesson = cur as Lesson;
    if (line.startsWith("@")) {
      for (const part of line.slice(1).trim().split(/\s+/)) {
        const m = /^(.+)=([fm])$/.exec(part);
        if (!m) fail("reparto con formato incorrecto", line);
        lesson.cast[m![1]] = m![2] as Voice;
      }
      continue;
    }
    if (line.startsWith(">")) {
      const m = /^>\s*([\d,\s–-]+):\s*(.+)$/.exec(line);
      if (!m) fail("nota con formato incorrecto", line);
      const refs = m![1].split(",").flatMap((r) => {
        const [a, b] = r.split(/[–-]/).map((x) => Number(x.trim()));
        return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a];
      });
      lesson.notes.push({ refs, text: m![2].trim() });
      continue;
    }
    const fields = (s: string) => s.split("|").map((x) => x.trim());
    const want = language === "zh" ? 3 : 2;
    if (line.startsWith("?")) {
      const f = fields(line.slice(1));
      if (f.length !== want || f.some((x) => !x)) fail(`ejercicio con ${f.length} campos`, line);
      lesson.exercises.push(language === "zh" ? { text: f[0], pinyin: f[1], ipa: null, translation: f[2] } : { text: f[0], pinyin: null, ipa: null, translation: f[1] });
      continue;
    }
    const colon = line.indexOf(":");
    if (colon < 1) fail("línea de diálogo sin personaje", line);
    const speaker = line.slice(0, colon).trim();
    if (!(speaker in lesson.cast)) fail(`personaje «${speaker}» sin voz en el reparto`, line);
    const f = fields(line.slice(colon + 1));
    if (f.length !== want || f.some((x) => !x)) fail(`línea con ${f.length} campos`, line);
    lesson.lines.push({
      n: lesson.lines.length + 1,
      speaker,
      text: f[0],
      pinyin: language === "zh" ? f[1] : null,
      ipa: null,
      translation: f[want - 1],
    });
  }
  close();
  return out;
}

const LOADERS: Record<TargetLanguage, () => Promise<{ default: string }>> = {
  fr: () => import("./fr"),
  en: () => import("./en"),
  es: () => import("./es"),
  zh: () => import("./zh"),
};

/** Pronunciación en AFI de las clases (el chino lleva pinyin en el propio texto). */
const PRON_LOADERS: Partial<Record<TargetLanguage, () => Promise<{ default: string }>>> = {
  fr: () => import("./pron/fr"),
  en: () => import("./pron/en"),
  es: () => import("./pron/es"),
};

/** Añade a cada línea y ejercicio su AFI. Filas: «A1-1.1:3|AFI» (línea 3) o «A1-1.1:e2|AFI» (ejercicio 2). */
export function attachPronunciation(bank: LessonBank, raw: string): LessonBank {
  const map = new Map<string, string>();
  for (const row of raw.split("\n")) {
    const bar = row.indexOf("|");
    if (bar > 0) map.set(row.slice(0, bar).trim(), row.slice(bar + 1).trim());
  }
  for (const lessons of Object.values(bank)) {
    for (const l of lessons) {
      for (const line of l.lines) line.ipa = map.get(`${l.id}:${line.n}`) ?? null;
      l.exercises.forEach((e, i) => { e.ipa = map.get(`${l.id}:e${i + 1}`) ?? null; });
    }
  }
  return bank;
}

const CACHE: Partial<Record<TargetLanguage, LessonBank>> = {};
export async function loadLessons(language: TargetLanguage): Promise<LessonBank> {
  if (!CACHE[language]) {
    const [text, pron] = await Promise.all([LOADERS[language](), PRON_LOADERS[language]?.()]);
    const bank = parseLessons(language, text.default);
    CACHE[language] = pron ? attachPronunciation(bank, pron.default) : bank;
  }
  return CACHE[language]!;
}

/** Solo para pruebas y scripts. */
export function registerLessons(language: TargetLanguage, bank: LessonBank) {
  CACHE[language] = bank;
}

/** Ejercicio «rellena los huecos» generado del diálogo: una palabra por línea elegida. */
export interface GapItem {
  line: LessonLine;
  before: string;
  answer: string;
  after: string;
}

const WORDISH = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

/**
 * Elige hasta `count` líneas (las más largas, en orden del diálogo) y oculta en cada una la palabra
 * que conviene practicar: la más larga de las que el vocabulario conoce (`known`), o la más larga
 * que no sea un nombre propio. En chino, `known` da las palabras (sin espacios en el texto).
 */
export function gapItems(lesson: Lesson, language: TargetLanguage, known: (text: string) => string[] = () => [], count = 3): GapItem[] {
  const names = new Set(Object.keys(lesson.cast).map((n) => n.toLowerCase()));
  const candidates = lesson.lines
    .map((line) => {
      let pool = known(line.text).filter((w) => !names.has(w.toLowerCase()));
      if (!pool.length && language !== "zh") {
        pool = (line.text.match(WORDISH) ?? []).filter((w, i) => w.length >= 4 && !names.has(w.toLowerCase()) && !(i > 0 && /^\p{Lu}/u.test(w)));
      }
      const answer = [...pool].sort((a, b) => b.length - a.length)[0];
      return answer ? { line, answer } : null;
    })
    .filter((x): x is { line: LessonLine; answer: string } => !!x);
  const picked = [...candidates].sort((a, b) => b.line.text.length - a.line.text.length).slice(0, count).sort((a, b) => a.line.n - b.line.n);
  return picked.flatMap(({ line, answer }) => {
    const esc = answer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const at = language === "zh" ? line.text.indexOf(answer) : line.text.search(new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])`, "u"));
    return at < 0 ? [] : [{ line, answer, before: line.text.slice(0, at), after: line.text.slice(at + answer.length) }];
  });
}
