/**
 * Utilidades de contenido para las tarjetas: hueco en la oración de ejemplo,
 * distractores de la tarjeta de escucha y conversión de las filas de la base de datos.
 */
import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";
import { numericToMarked, tonesOf } from "@/lib/lexico/pinyin";
import type { CardMemory, SrsStateName, TrainerCard, TrainerCardType, WordContent } from "./types";

/** Forma de la palabra que se oculta en el ejemplo, o null si el ejemplo no la contiene. */
export function clozeTarget(word: WordContent): string | null {
  const ex = word.example;
  if (!ex) return null;
  const lower = ex.text.toLocaleLowerCase();
  for (const candidate of [ex.target, word.lemma, word.lemmaAlt]) {
    if (candidate && lower.includes(candidate.toLocaleLowerCase())) return candidate;
  }
  return null;
}

/** Divide el ejemplo en [antes, palabra, después] para pintar el hueco. */
export function splitCloze(word: WordContent): [string, string, string] | null {
  const target = clozeTarget(word);
  if (!target || !word.example) return null;
  const text = word.example.text;
  const i = text.toLocaleLowerCase().indexOf(target.toLocaleLowerCase());
  return [text.slice(0, i), text.slice(i, i + target.length), text.slice(i + target.length)];
}

/** Elige `n` significados distintos del correcto entre las demás palabras (determinista por id). */
export function distractors(card: TrainerCard, pool: WordContent[], n = 3): string[] {
  const right = new Set(card.word.translations.map((t) => t.toLowerCase()));
  const options: string[] = [];
  const seen = new Set<string>();
  const seed = hash(card.id);
  const others = pool
    .filter((w) => w.senseId !== card.word.senseId && w.translations.length)
    .map((w, i) => ({ w, k: hash(`${seed}:${w.senseId}:${i}`) }))
    .sort((a, b) => a.k - b.k);
  for (const { w } of others) {
    const t = w.translations[0];
    if (right.has(t.toLowerCase()) || seen.has(t.toLowerCase())) continue;
    seen.add(t.toLowerCase());
    options.push(t);
    if (options.length === n) break;
  }
  return options;
}

/** Baraja determinista (la misma tarjeta muestra siempre el mismo orden). */
export function shuffled<T>(items: T[], seedText: string): T[] {
  return items
    .map((item, i) => ({ item, k: hash(`${seedText}:${i}`) }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.item);
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ---------------------------------------------------------------------------
// Filas de srs_card_details() (supabase/migrations/…0011) → TrainerCard

export interface CardDetailRow {
  id: string;
  card_type: string;
  state: SrsStateName;
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_step: number;
  reps: number;
  lapses: number;
  last_review_at: string | null;
  sense_id: string;
  language_code: TargetLanguage;
  lemma: string;
  lemma_traditional: string | null;
  pos: string;
  gender: string | null;
  cefr_level: CefrLevel;
  definition: string | null;
  ipa: string | null;
  pinyin_numeric: string | null;
  pinyin_marked: string | null;
  tones: number[] | null;
  translations: string[] | null;
  example: {
    text: string;
    phonetic: string | null;
    translation: string | null;
    tokens: Array<{ surface?: string; lemma?: string | null }> | null;
  } | null;
}

export function memoryFromRow(r: Pick<CardDetailRow, "state" | "due" | "stability" | "difficulty" | "elapsed_days" | "scheduled_days" | "learning_step" | "reps" | "lapses" | "last_review_at">): CardMemory {
  return {
    state: r.state,
    due: new Date(r.due).toISOString(),
    stability: Number(r.stability),
    difficulty: Number(r.difficulty),
    elapsedDays: r.elapsed_days,
    scheduledDays: r.scheduled_days,
    learningStep: r.learning_step,
    reps: r.reps,
    lapses: r.lapses,
    lastReview: r.last_review_at ? new Date(r.last_review_at).toISOString() : null,
  };
}

export function cardFromRow(r: CardDetailRow): TrainerCard {
  const zh = r.language_code === "zh";
  const ex = r.example;
  // Forma en contexto: el token cuyo lema es el de la palabra («mangeons» para «manger»).
  const token = ex?.tokens?.find((t) => t.lemma && t.lemma.toLowerCase() === r.lemma.toLowerCase() && t.surface);
  const phonetic = zh
    ? (r.pinyin_marked ?? (r.pinyin_numeric ? numericToMarked(r.pinyin_numeric) : ""))
    : (r.ipa ?? "");
  const word: WordContent = {
    senseId: r.sense_id,
    language: r.language_code,
    lemma: r.lemma,
    lemmaAlt: r.lemma_traditional,
    pos: r.pos,
    gender: r.gender,
    level: r.cefr_level,
    phonetic,
    tones: zh ? (r.tones?.length ? r.tones.map(Number) : r.pinyin_numeric ? tonesOf(r.pinyin_numeric) : null) : null,
    translations: r.translations ?? [],
    definition: r.definition,
    example: ex
      ? { text: ex.text, phonetic: ex.phonetic ?? "", translation: ex.translation ?? "", target: token?.surface ?? null }
      : null,
  };
  return { id: r.id, type: r.card_type as TrainerCardType, word, memory: memoryFromRow(r) };
}

const TONE_OF_MARK: Record<string, number> = { "̄": 1, "́": 2, "̌": 3, "̀": 4 };

/** «jīn tiān» → [1, 1]; null si el número de sílabas no coincide con `expected`. */
export function tonesFromMarked(pinyin: string, expected?: number): number[] | null {
  const syllables = pinyin.trim().split(/[\s'·-]+/).filter(Boolean);
  if (!syllables.length || (expected !== undefined && syllables.length !== expected)) return null;
  return syllables.map((s) => {
    const mark = Array.from(s.normalize("NFD")).find((c) => c in TONE_OF_MARK);
    return mark ? TONE_OF_MARK[mark] : 5;
  });
}
