/**
 * Protocolo entre /api/tutor y el aula: una línea JSON por evento (NDJSON).
 *
 *   meta     → id de conversación, motor activo y control del turno
 *   partial  → objeto TutorTurn incompleto mientras el modelo escribe (solo texto visible)
 *   reset    → la salida no superó la validación y se está regenerando
 *   final    → TutorTurn validado y saneado (lo único que puede revelar correcciones)
 *   notice   → aviso para el aula (p. ej. la IA no está disponible y el turno lo sirve la demo)
 *   error    → fallo irrecuperable, con mensaje apto para el estudiante
 */
import type { CefrLevel, TargetLanguage, TutorTurn } from "./schema";
import type { TurnControl } from "./prompt";

export type EngineName = "claude" | "demo";

export type TutorRequest =
  | {
      kind: "start";
      language: TargetLanguage;
      level: CefrLevel;
      variant: string;
      nativeLanguage: string;
      /** Roleplay: slug del escenario. */
      scenario?: string;
    }
  | { kind: "message"; conversationId: string; text: string; modality: "text" | "voice"; sttConfidence?: number }
  | { kind: "reveal"; conversationId: string };

export interface ConversationInfo {
  conversationId: string;
  language: TargetLanguage;
  variant: string;
  level: CefrLevel;
  nativeLanguage: string;
  feedbackLanguage: string;
}

export type DeepPartial<T> = T extends (infer U)[]
  ? DeepPartial<U>[]
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> | null }
    : T;

export type TutorStreamEvent =
  | { type: "meta"; engine: EngineName; conversation: ConversationInfo; control: TurnControl; learnerMessageId: string | null }
  | { type: "partial"; turn: DeepPartial<TutorTurn> }
  | { type: "reset"; reason: string }
  | { type: "final"; turn: TutorTurn; tutorMessageId: string; warnings: string[] }
  | { type: "notice"; engine: EngineName; message: string; detail?: string }
  | { type: "error"; message: string; detail?: string };

export const encodeEvent = (e: TutorStreamEvent) => JSON.stringify(e) + "\n";

/** Lector NDJSON para el cliente. */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<TutorStreamEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (line) yield JSON.parse(line) as TutorStreamEvent;
    }
  }
  if (buffer.trim()) yield JSON.parse(buffer) as TutorStreamEvent;
}

/**
 * Vista segura de un TutorTurn parcial: elimina lo que solo puede mostrarse
 * tras la validación (correcciones y respuesta modelo), para que el streaming
 * nunca revele la solución antes de tiempo.
 */
export function redactPartial(turn: DeepPartial<TutorTurn>): DeepPartial<TutorTurn> {
  if (!turn.feedback) return turn;
  return {
    ...turn,
    feedback: {
      ...turn.feedback,
      model_answer: null,
      errors: (turn.feedback.errors ?? []).map((e) => (e ? { ...e, correction: null } : e)),
    },
  };
}
