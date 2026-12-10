/**
 * Del JSON crudo del modelo a un turno listo para mostrar y guardar:
 *   esquema → ids de error estables → validación/saneamiento → nuevo estado.
 */
import { TutorTurnSchema, type TutorTurn } from "./schema";
import { validateTutorTurn, type ValidationContext } from "./validate";
import { advanceTurnState, assignErrorIds, type TurnState } from "./turn-state";

export type FinalizeResult =
  | { ok: true; turn: TutorTurn; state: TurnState; warnings: string[] }
  | { ok: false; errors: string[] };

export function finalizeTurn(raw: unknown, state: TurnState, ctx: ValidationContext): FinalizeResult {
  const parsed = TutorTurnSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) };
  }
  const { turn: withIds, state: s1 } = assignErrorIds(parsed.data, state);
  const result = validateTutorTurn(withIds, ctx);
  if (!result.ok) return result;
  return { ok: true, turn: result.turn, state: advanceTurnState(s1, result.turn), warnings: result.warnings };
}

/** Nota para regenerar cuando la salida no supera la validación. */
export const repairNote = (errors: string[]) =>
  `<validation_feedback>Tu respuesta anterior no cumplía el formato. Corrige exactamente estos problemas y vuelve a responder al mismo mensaje:\n- ${errors
    .slice(0, 8)
    .join("\n- ")}</validation_feedback>`;
