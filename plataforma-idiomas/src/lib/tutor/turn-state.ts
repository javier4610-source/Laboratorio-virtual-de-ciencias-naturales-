/**
 * Estado pedagógico de una conversación entre turnos: qué errores esperan un
 * reintento y en qué intento va el estudiante. Lógica pura (sin E/S), común al
 * almacenamiento en memoria y a Supabase (columna conversations.turn_state).
 */
import type { TutorTurn } from "./schema";
import type { PendingError } from "./prompt";

export interface TurnState {
  pending: PendingError[];
  /** Número de intento que tendrá el PRÓXIMO mensaje del estudiante respecto a `pending`. */
  nextAttempt: number;
  /** Contador para ids de error únicos en toda la conversación. */
  errorSeq: number;
  objectivesMet: string[];
}

export const initialTurnState = (): TurnState => ({ pending: [], nextAttempt: 1, errorSeq: 0, objectivesMet: [] });

/** Más allá de este intento se deja de insistir y se retoma la conversación. */
export const MAX_ATTEMPTS = 4;

/**
 * Renombra los ids de errores NUEVOS (los que no estaban pendientes) a e1, e2…
 * únicos en la conversación. Los pendientes conservan su id para poder seguirlos.
 */
export function assignErrorIds(turn: TutorTurn, state: TurnState): { turn: TutorTurn; state: TurnState } {
  if (!turn.feedback) return { turn, state };
  const pendingIds = new Set(state.pending.map((p) => p.id));
  let seq = state.errorSeq;
  const used = new Set<string>();
  const errors = turn.feedback.errors.map((e) => {
    if (pendingIds.has(e.id) && !used.has(e.id)) {
      used.add(e.id);
      return e;
    }
    // El modelo no conservó el id pero es el mismo error (misma regla, o misma categoría y fragmento).
    const same = state.pending.find(
      (p) =>
        !used.has(p.id) &&
        ((p.rule_code !== null && p.rule_code === e.rule_code) || (p.category === e.category && p.fragment === e.fragment)),
    );
    if (same) {
      used.add(same.id);
      return { ...e, id: same.id };
    }
    seq += 1;
    return { ...e, id: `e${seq}` };
  });
  return { turn: { ...turn, feedback: { ...turn.feedback, errors } }, state: { ...state, errorSeq: seq } };
}

/** Calcula el estado tras un turno validado del tutor. */
export function advanceTurnState(state: TurnState, turn: TutorTurn): TurnState {
  const objectivesMet = [...new Set([...state.objectivesMet, ...turn.pedagogy.objectives_met])];
  const addressed = turn.feedback?.errors.filter((e) => e.addressed) ?? [];

  if (turn.pedagogy.next_action !== "await_retry" || addressed.length === 0) {
    return { ...state, pending: [], nextAttempt: 1, objectivesMet };
  }
  const wasPending = new Set(state.pending.map((p) => p.id));
  const continuing = addressed.some((e) => wasPending.has(e.id));
  const nextAttempt = continuing ? state.nextAttempt + 1 : 2;
  if (nextAttempt > MAX_ATTEMPTS) {
    return { ...state, pending: [], nextAttempt: 1, objectivesMet };
  }
  return {
    ...state,
    objectivesMet,
    nextAttempt,
    pending: addressed.map((e) => ({ id: e.id, category: e.category, fragment: e.fragment, rule_code: e.rule_code })),
  };
}

/** Texto plano de un turno del tutor, para el historial que se reenvía al modelo. */
export function tutorTurnAsText(turn: TutorTurn): string {
  const parts: string[] = [];
  if (turn.feedback) {
    parts.push(turn.feedback.encouragement);
    for (const e of turn.feedback.errors.filter((x) => x.addressed)) {
      parts.push(`[${e.id}: «${e.fragment}» — ${e.explanation}]`);
    }
    if (turn.feedback.retry_instruction) parts.push(turn.feedback.retry_instruction);
  }
  parts.push(...turn.reply.map((u) => u.text));
  return parts.join("\n");
}
