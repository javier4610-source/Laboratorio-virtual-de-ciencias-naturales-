import "server-only";
/**
 * Entrenador con cuentas (Supabase). Todo va con el cliente de SESIÓN del usuario:
 * las funciones SQL usan auth.uid() y RLS; el estado FSRS se calcula aquí con ts-fsrs
 * y se guarda con apply_srs_review(), que comprueba la concurrencia.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { CefrLevel, type TargetLanguage } from "@/lib/tutor/schema";
import { cardFromRow, memoryFromRow, type CardDetailRow } from "./content";
import { pgIntervalsToSteps, review as schedule } from "./scheduler";
import {
  DEFAULT_PARAMS, isTrainerCardType,
  type DeckStats, type Grade, type QueueResponse, type SchedulerParams, type SrsStateName,
} from "./types";

export class SrsError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/**
 * Traduce los errores de Supabase. El más habitual al instalar: la base de datos no
 * tiene aún las funciones del entrenador (PostgREST PGRST202 / Postgres 42883).
 */
export function dbError(context: string, error: { code?: string; message: string }): SrsError {
  if (error.code === "PGRST202" || error.code === "42883" || /could not find the function|function .* does not exist/i.test(error.message)) {
    return new SrsError(
      "A la base de datos le faltan las funciones del entrenador: aplica las migraciones pendientes " +
        "(supabase db push, o ejecuta supabase/migrations/20261210000011_entrenador_vocabulario.sql en el editor SQL de Supabase).",
      503,
    );
  }
  return new SrsError(`${context}: ${error.message}`, 500);
}

export async function loadParams(db: SupabaseClient, language: TargetLanguage): Promise<SchedulerParams> {
  const { data } = await db
    .from("srs_parameters")
    .select("desired_retention, maximum_interval_days, learning_steps, relearning_steps, enable_fuzz, weights, new_cards_per_day")
    .eq("language_code", language)
    .maybeSingle();
  if (!data) return DEFAULT_PARAMS;
  return {
    desiredRetention: Number(data.desired_retention),
    maximumIntervalDays: data.maximum_interval_days,
    learningSteps: pgIntervalsToSteps(data.learning_steps) ?? DEFAULT_PARAMS.learningSteps,
    relearningSteps: pgIntervalsToSteps(data.relearning_steps) ?? DEFAULT_PARAMS.relearningSteps,
    enableFuzz: data.enable_fuzz,
    weights: data.weights,
    newCardsPerDay: data.new_cards_per_day,
  };
}

interface StatsRow {
  due: number; fresh: number; learning: number; mature: number; total: number;
  reviews_today: number; new_available: number; allowance: number;
}

async function deckStats(db: SupabaseClient, language: TargetLanguage): Promise<StatsRow> {
  const { data, error } = await db.rpc("srs_deck_stats", { p_language: language });
  if (error) throw dbError("No se pudieron leer las estadísticas", error);
  return data as StatsRow;
}

const toStats = (s: StatsRow): DeckStats => ({
  due: s.due, fresh: s.fresh, learning: s.learning, mature: s.mature, total: s.total, reviewsToday: s.reviews_today,
});

async function levelFor(db: SupabaseClient, language: TargetLanguage, requested: string | null): Promise<CefrLevel> {
  const parsed = CefrLevel.safeParse(requested);
  if (parsed.success) return parsed.data;
  const { data } = await db.from("enrollments").select("current_level").eq("language_code", language).maybeSingle();
  return CefrLevel.safeParse(data?.current_level).data ?? "A1";
}

export async function loadQueue(
  db: SupabaseClient,
  language: TargetLanguage,
  options: { level: string | null; explainIn: string },
): Promise<QueueResponse & { added: number }> {
  const params = await loadParams(db, language);
  let stats = await deckStats(db, language);

  // Reponer palabras del banco hasta cubrir el cupo diario de nuevas.
  let added = 0;
  const missing = stats.allowance - stats.new_available;
  if (missing > 0) {
    const level = await levelFor(db, language, options.level);
    const { data, error } = await db.rpc("srs_add_from_bank", { p_language: language, p_max_level: level, p_count: missing });
    if (error) throw dbError("No se pudieron añadir palabras del banco", error);
    added = Number(data ?? 0);
    if (added > 0) stats = await deckStats(db, language);
  }

  const { data: queue, error: qErr } = await db.rpc("get_review_queue", { p_language: language, p_limit: 200 });
  if (qErr) throw dbError("No se pudo leer la cola de repaso", qErr);
  const ids = (queue as Array<{ card_id: string; card_type: string }>)
    .filter((q) => isTrainerCardType(q.card_type))
    .map((q) => q.card_id);
  if (!ids.length) return { cards: [], stats: toStats(stats), params, added };

  const { data: details, error: dErr } = await db.rpc("srs_card_details", { p_card_ids: ids, p_explain: options.explainIn });
  if (dErr) throw dbError("No se pudo leer el detalle de las tarjetas", dErr);
  const cards = (details as Array<{ card: CardDetailRow }>).map((d) => cardFromRow(d.card));
  return { cards, stats: toStats(stats), params, added };
}

interface CardRow {
  id: string; sense_id: string; language_code: TargetLanguage; card_type: string;
  state: SrsStateName; due: string; stability: number; difficulty: number; elapsed_days: number;
  scheduled_days: number; learning_step: number; reps: number; lapses: number; last_review_at: string | null;
}

export async function submitReview(
  db: SupabaseClient,
  input: { cardId: string; grade: Grade; expectedLastReview: string | null; durationMs: number | null },
) {
  const { data: row, error } = await db
    .from("srs_cards")
    .select("id, sense_id, language_code, card_type, state, due, stability, difficulty, elapsed_days, scheduled_days, learning_step, reps, lapses, last_review_at")
    .eq("id", input.cardId)
    .maybeSingle<CardRow>();
  if (error) throw new SrsError(error.message, 500);
  if (!row) throw new SrsError("La tarjeta no existe.", 404);

  const params = await loadParams(db, row.language_code);
  const before = memoryFromRow(row);
  const { rpc } = schedule(before, input.grade, new Date(), params);

  const { data: updated, error: rErr } = await db.rpc("apply_srs_review", {
    p_card_id: row.id,
    p_expected_last_review: input.expectedLastReview,
    p_duration_ms: input.durationMs,
    ...rpc,
  });
  if (rErr) {
    if (rErr.code === "40001") throw new SrsError("Esta tarjeta ya se había calificado (¿otra pestaña?).", 409);
    if (rErr.code === "P0002") throw new SrsError("La tarjeta no existe.", 404);
    throw dbError("No se pudo guardar el repaso", rErr);
  }
  const memory = memoryFromRow(updated as CardRow);

  let unlocked = 0;
  if (row.card_type === "recognition" && memory.state === "review" && before.state !== "review") {
    const { data } = await db.rpc("srs_unlock_siblings", { p_sense_id: row.sense_id });
    unlocked = Number(data ?? 0);
  }
  return { memory, unlocked };
}

export async function addLemma(db: SupabaseClient, language: TargetLanguage, lemma: string) {
  const { data, error } = await db.rpc("srs_add_lemma", { p_language: language, p_lemma: lemma, p_origin: "tutor" });
  if (error) throw dbError("No se pudo añadir la palabra", error);
  return data
    ? { added: true, message: `«${lemma}» está en tu repaso.` }
    : { added: false, message: `«${lemma}» aún no está publicada en el banco léxico.` };
}
