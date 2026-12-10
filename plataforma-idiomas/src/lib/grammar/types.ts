/**
 * Práctica de gramática: tipos del contenido.
 *
 * Los `code` coinciden con `grammar_points.code` y con los `rule_code` que cita Lía
 * (src/lib/server/catalog.ts), así que una corrección del aula enlaza con su práctica.
 * Las explicaciones están en español e inglés (idiomas de explicación principales);
 * para otros idiomas de explicación se usa el español.
 */
import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";

/** Texto en los idiomas de explicación. */
export interface Explained {
  es: string;
  en: string;
}

/** Error típico previsto: si la respuesta coincide, se explica en concreto. */
export interface Mistake {
  /** Respuesta (o fragmento) equivocada, tal como la escribiría el estudiante. */
  match: string;
  note: Explained;
}

interface ExerciseBase {
  id: string;
  /** Traducción de la frase (ayuda opcional). */
  translation: Explained;
  /** Enunciado propio si no basta con el genérico del tipo de ejercicio. */
  instruction?: Explained;
  mistakes?: Mistake[];
}

/** Elegir la opción correcta para el hueco «___» (o la frase correcta si no hay hueco). */
export interface ChoiceExercise extends ExerciseBase {
  kind: "choice";
  prompt: string;
  options: string[];
  answer: string;
}

/** Escribir lo que falta en «___»; `hint` es la forma base: «(aller)». */
export interface GapExercise extends ExerciseBase {
  kind: "gap";
  prompt: string;
  hint?: string;
  answers: string[];
}

/** Ordenar las palabras para formar la frase. */
export interface OrderExercise extends ExerciseBase {
  kind: "order";
  words: string[];
  answers: string[];
}

/** Corregir la frase (tiene exactamente un error). */
export interface FixExercise extends ExerciseBase {
  kind: "fix";
  sentence: string;
  answers: string[];
}

export type Exercise = ChoiceExercise | GapExercise | OrderExercise | FixExercise;

export interface GrammarExample {
  text: string;
  /** Pinyin con tonos (chino). */
  phonetic?: string;
  translation: Explained;
}

export interface GrammarPoint {
  code: string;
  language: TargetLanguage;
  level: CefrLevel;
  title: Explained;
  /** La regla, como mucho 3 oraciones. */
  summary: Explained;
  structure?: string;
  examples: GrammarExample[];
  exercises: Exercise[];
}

export const explain = (t: Explained, lang: string): string => (lang === "en" ? t.en : t.es);
