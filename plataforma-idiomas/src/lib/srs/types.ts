/**
 * Entrenador de vocabulario: tipos compartidos por el planificador FSRS, los dos
 * almacenes (Supabase y local) y la interfaz.
 */
import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";

/** Tipos de tarjeta que el entrenador sabe presentar (subconjunto del enum `card_type`). */
export const TRAINER_CARD_TYPES = ["recognition", "recall", "listening", "cloze", "tone"] as const;
export type TrainerCardType = (typeof TRAINER_CARD_TYPES)[number];

export type SrsStateName = "new" | "learning" | "review" | "relearning";

/** 1 Otra vez · 2 Difícil · 3 Bien · 4 Fácil (igual que `srs_review_logs.rating`). */
export type Grade = 1 | 2 | 3 | 4;
export const GRADES: Grade[] = [1, 2, 3, 4];

/** Estado de memoria de una tarjeta: espejo de las columnas FSRS de `srs_cards`. */
export interface CardMemory {
  state: SrsStateName;
  due: string; // ISO
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningStep: number;
  reps: number;
  lapses: number;
  lastReview: string | null; // ISO; también es el testigo de concurrencia de apply_srs_review
}

export interface CardExample {
  text: string;
  phonetic: string;
  translation: string;
  /** Forma exacta de la palabra dentro de `text` (para la tarjeta de huecos). */
  target: string | null;
}

/** Lo que la interfaz necesita para presentar la palabra (independiente del tipo de tarjeta). */
export interface WordContent {
  senseId: string;
  language: TargetLanguage;
  lemma: string;
  lemmaAlt: string | null; // zh: forma tradicional
  pos: string;
  gender: string | null;
  level: CefrLevel;
  /** AFI amplio sin barras, o pinyin con marcas de tono. */
  phonetic: string;
  /** zh: tono de citación por sílaba (5 = neutro). */
  tones: number[] | null;
  /** Traducciones en el idioma de explicación del estudiante, la preferente primero. */
  translations: string[];
  definition: string | null;
  example: CardExample | null;
  /** Símbolo o emoji que ilustra la palabra (opcional). */
  emoji?: string | null;
  /** Ampliación local: tanda a la que pertenece (para repartirla entre los módulos del curso). */
  wave?: number | null;
}

export interface TrainerCard {
  id: string;
  type: TrainerCardType;
  word: WordContent;
  memory: CardMemory;
}

export interface SchedulerParams {
  desiredRetention: number;
  maximumIntervalDays: number;
  learningSteps: string[]; // formato ts-fsrs: «1m», «10m», «1h», «1d»
  relearningSteps: string[];
  enableFuzz: boolean;
  weights: number[] | null;
  newCardsPerDay: number;
}

export const DEFAULT_PARAMS: SchedulerParams = {
  desiredRetention: 0.9,
  maximumIntervalDays: 36500,
  learningSteps: ["1m", "10m"],
  relearningSteps: ["10m"],
  enableFuzz: true,
  weights: null,
  newCardsPerDay: 20,
};

export interface DeckStats {
  due: number; // repasos pendientes ahora
  fresh: number; // nuevas disponibles hoy
  learning: number;
  mature: number; // en repaso con intervalo ≥ 21 días
  total: number;
  reviewsToday: number;
}

export interface QueueResponse {
  cards: TrainerCard[];
  stats: DeckStats;
  params: SchedulerParams;
}

export interface ReviewResult {
  card: TrainerCard;
  /** Tarjetas hermanas desbloqueadas (producción, escucha, huecos, tonos). */
  unlocked: number;
}

export const isTrainerCardType = (t: string): t is TrainerCardType =>
  (TRAINER_CARD_TYPES as readonly string[]).includes(t);

/**
 * Progresión receptiva → productiva: cada palabra empieza con una tarjeta de
 * reconocimiento; cuando esta se gradúa (primer paso a «review») se desbloquean
 * las demás. Misma regla que `unlock_srs_siblings()` en la base de datos.
 */
export function siblingTypes(language: TargetLanguage, hasClozeExample: boolean): TrainerCardType[] {
  const types: TrainerCardType[] = ["recall", "listening"];
  if (hasClozeExample) types.push("cloze");
  if (language === "zh") types.push("tone");
  return types;
}

export const CARD_TYPE_LABEL: Record<TrainerCardType, string> = {
  recognition: "Significado",
  recall: "Escritura",
  listening: "Escucha",
  cloze: "En contexto",
  tone: "Tonos",
};
