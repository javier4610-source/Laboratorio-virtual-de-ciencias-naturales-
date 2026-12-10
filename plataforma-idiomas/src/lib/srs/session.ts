/**
 * Orden de una sesión de estudio (puro, sin E/S):
 *  · primero los repasos vencidos, intercalando una nueva cada pocas tarjetas;
 *  · las tarjetas en aprendizaje vuelven cuando vence su paso (1 min, 10 min);
 *  · si no queda nada más, se adelantan las que vencen en menos de LEARN_AHEAD;
 *  · nunca dos tarjetas seguidas de la misma palabra si hay alternativa.
 */
import type { TrainerCard } from "./types";

export const LEARN_AHEAD_MS = 20 * 60_000;
const NEW_EVERY = 4; // una nueva cada 4 repasos

export interface SessionState {
  queue: TrainerCard[]; // aún no vistas en esta sesión
  pending: TrainerCard[]; // vuelven hoy (pasos de aprendizaje)
  lastSense: string | null;
  done: number;
  again: number;
}

export function startSession(cards: TrainerCard[]): SessionState {
  const reviews = cards.filter((c) => c.memory.state !== "new").sort((a, b) => a.memory.due.localeCompare(b.memory.due));
  const fresh = cards.filter((c) => c.memory.state === "new");
  const queue: TrainerCard[] = [];
  let r = 0;
  let n = 0;
  while (r < reviews.length || n < fresh.length) {
    for (let k = 0; k < NEW_EVERY && r < reviews.length; k++) queue.push(reviews[r++]);
    if (n < fresh.length) queue.push(fresh[n++]);
  }
  return { queue, pending: [], lastSense: null, done: 0, again: 0 };
}

const dueMs = (c: TrainerCard) => new Date(c.memory.due).getTime();

/** Devuelve la próxima tarjeta y el estado sin ella, o null si la sesión terminó. */
export function nextCard(s: SessionState, now: Date): { card: TrainerCard; state: SessionState } | null {
  const t = now.getTime();
  const pending = [...s.pending].sort((a, b) => dueMs(a) - dueMs(b));
  const notSame = (c: TrainerCard) => c.word.senseId !== s.lastSense;

  const duePending = pending.filter((c) => dueMs(c) <= t);
  const pick = (list: TrainerCard[]) => list.find(notSame) ?? list[0];

  let card: TrainerCard | undefined;
  if (duePending.length) card = pick(duePending);
  else if (s.queue.length) card = pick(s.queue);
  else if (pending.length && dueMs(pending[0]) - t <= LEARN_AHEAD_MS) card = pick(pending.filter((c) => dueMs(c) - t <= LEARN_AHEAD_MS));
  if (!card) return null;

  return {
    card,
    state: {
      ...s,
      queue: s.queue.filter((c) => c.id !== card.id),
      pending: s.pending.filter((c) => c.id !== card.id),
      lastSense: card.word.senseId,
    },
  };
}

/** Registra la tarjeta ya calificada: si vuelve hoy, a `pending`. */
export function afterReview(s: SessionState, reviewed: TrainerCard, grade: number, now: Date): SessionState {
  const comesBack = dueMs(reviewed) - now.getTime() <= LEARN_AHEAD_MS;
  return {
    ...s,
    pending: comesBack ? [...s.pending.filter((c) => c.id !== reviewed.id), reviewed] : s.pending,
    done: s.done + 1,
    again: s.again + (grade === 1 ? 1 : 0),
  };
}

export const remaining = (s: SessionState) => s.queue.length + s.pending.length;
