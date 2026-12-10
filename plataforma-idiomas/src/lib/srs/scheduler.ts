/**
 * Planificador FSRS-6 (ts-fsrs) para las tarjetas de vocabulario.
 *
 * Se usa igual en el servidor (antes de llamar a apply_srs_review) y en el navegador
 * (modo local sin cuentas), así que es código puro, sin E/S.
 */
import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type FSRS, type Grade as FsrsGrade } from "ts-fsrs";
import { DEFAULT_PARAMS, type CardMemory, type Grade, type SchedulerParams, type SrsStateName } from "./types";

const STATE_TO_FSRS: Record<SrsStateName, State> = {
  new: State.New,
  learning: State.Learning,
  review: State.Review,
  relearning: State.Relearning,
};
const FSRS_TO_STATE: Record<State, SrsStateName> = {
  [State.New]: "new",
  [State.Learning]: "learning",
  [State.Review]: "review",
  [State.Relearning]: "relearning",
};
const GRADE_TO_RATING: Record<Grade, FsrsGrade> = { 1: Rating.Again, 2: Rating.Hard, 3: Rating.Good, 4: Rating.Easy };

const cache = new Map<string, FSRS>();

export function schedulerFor(params: SchedulerParams = DEFAULT_PARAMS): FSRS {
  const key = JSON.stringify(params);
  let s = cache.get(key);
  if (!s) {
    s = fsrs(
      generatorParameters({
        request_retention: params.desiredRetention,
        maximum_interval: params.maximumIntervalDays,
        enable_fuzz: params.enableFuzz,
        enable_short_term: true,
        learning_steps: params.learningSteps as never,
        relearning_steps: params.relearningSteps as never,
        ...(params.weights ? { w: params.weights } : {}),
      }),
    );
    if (cache.size > 20) cache.clear();
    cache.set(key, s);
  }
  return s;
}

export function newMemory(now: Date): CardMemory {
  return fromFsrsCard(createEmptyCard(now), 0);
}

export function toFsrsCard(m: CardMemory): Card {
  return {
    due: new Date(m.due),
    stability: m.stability,
    difficulty: m.difficulty,
    elapsed_days: m.elapsedDays,
    scheduled_days: m.scheduledDays,
    learning_steps: m.learningStep,
    reps: m.reps,
    lapses: m.lapses,
    state: STATE_TO_FSRS[m.state],
    last_review: m.lastReview ? new Date(m.lastReview) : undefined,
  };
}

export function fromFsrsCard(c: Card, lapses = c.lapses): CardMemory {
  return {
    state: FSRS_TO_STATE[c.state],
    due: c.due.toISOString(),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsedDays: c.elapsed_days,
    scheduledDays: c.scheduled_days,
    learningStep: c.learning_steps,
    reps: c.reps,
    lapses,
    lastReview: c.last_review ? c.last_review.toISOString() : null,
  };
}

/** Resultado de calificar una tarjeta; `rpc` son los argumentos de apply_srs_review. */
export interface Scheduled {
  memory: CardMemory;
  rpc: {
    p_rating: Grade;
    p_new_state: SrsStateName;
    p_new_due: string;
    p_new_stability: number;
    p_new_difficulty: number;
    p_elapsed_days: number;
    p_scheduled_days: number;
    p_learning_step: number;
  };
}

export function review(memory: CardMemory, grade: Grade, now: Date, params?: SchedulerParams): Scheduled {
  const { card } = schedulerFor(params).next(toFsrsCard(memory), now, GRADE_TO_RATING[grade]);
  // Misma regla que la función SQL: un lapso es «Otra vez» sobre una tarjeta en repaso.
  const lapses = memory.lapses + (grade === 1 && memory.state === "review" ? 1 : 0);
  const next = { ...fromFsrsCard(card, lapses), reps: memory.reps + 1, lastReview: now.toISOString() };
  return {
    memory: next,
    rpc: {
      p_rating: grade,
      p_new_state: next.state,
      p_new_due: next.due,
      p_new_stability: next.stability,
      p_new_difficulty: next.difficulty,
      p_elapsed_days: next.elapsedDays,
      p_scheduled_days: next.scheduledDays,
      p_learning_step: next.learningStep,
    },
  };
}

/** Próxima fecha para cada botón (para mostrar «10 min», «2 d»… bajo cada uno). */
export function preview(memory: CardMemory, now: Date, params?: SchedulerParams): Record<Grade, Date> {
  const r = schedulerFor({ ...(params ?? DEFAULT_PARAMS), enableFuzz: false }).repeat(toFsrsCard(memory), now);
  return { 1: r[Rating.Again].card.due, 2: r[Rating.Hard].card.due, 3: r[Rating.Good].card.due, 4: r[Rating.Easy].card.due };
}

/** Probabilidad actual de recordar (0–1), o null si la tarjeta es nueva. */
export function retrievability(memory: CardMemory, now: Date, params?: SchedulerParams): number | null {
  if (memory.state === "new") return null;
  return schedulerFor(params).get_retrievability(toFsrsCard(memory), now, false);
}

/** «<1 min», «10 min», «3 h», «2 d», «1,5 meses», «1 año» */
export function formatInterval(from: Date, to: Date): string {
  const minutes = Math.max(0, (to.getTime() - from.getTime()) / 60_000);
  if (minutes < 1) return "<1 min";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = minutes / 60;
  if (hours < 24) return `${Math.round(hours)} h`;
  const days = hours / 24;
  if (days < 30) return `${Math.round(days)} d`;
  const months = days / 30.44;
  if (months < 12) return `${fmt(months)} ${months < 1.95 ? "mes" : "meses"}`;
  const years = days / 365.25;
  return `${fmt(years)} ${years < 1.95 ? "año" : "años"}`;
}
const fmt = (n: number) => (n < 10 ? n.toFixed(1).replace(".0", "").replace(".", ",") : String(Math.round(n)));

/**
 * Convierte los `interval[]` de Postgres (salida «00:01:00», «1 day», «2 days 03:00:00»)
 * a pasos de ts-fsrs («1m», «1d»…). Los valores no reconocidos se ignoran.
 */
export function pgIntervalsToSteps(values: unknown): string[] | null {
  if (!Array.isArray(values)) return null;
  const steps: string[] = [];
  for (const v of values) {
    const minutes = pgIntervalMinutes(String(v));
    if (minutes === null || minutes <= 0) continue;
    if (minutes % 1440 === 0) steps.push(`${minutes / 1440}d`);
    else if (minutes % 60 === 0) steps.push(`${minutes / 60}h`);
    else steps.push(`${Math.max(1, Math.round(minutes))}m`);
  }
  return steps;
}

export function pgIntervalMinutes(text: string): number | null {
  const t = text.trim().toLowerCase();
  let minutes = 0;
  let matched = false;
  const days = /(-?\d+)\s*days?/.exec(t);
  if (days) { minutes += Number(days[1]) * 1440; matched = true; }
  const hms = /(\d+):(\d{2})(?::(\d{2}(?:\.\d+)?))?/.exec(t);
  if (hms) { minutes += Number(hms[1]) * 60 + Number(hms[2]) + Number(hms[3] ?? 0) / 60; matched = true; }
  for (const [re, factor] of [[/(\d+)\s*(?:mins?|minutes?)/, 1], [/(\d+)\s*(?:hours?|hrs?)/, 60]] as const) {
    const m = re.exec(t);
    if (m && !hms) { minutes += Number(m[1]) * factor; matched = true; }
  }
  return matched ? minutes : null;
}
