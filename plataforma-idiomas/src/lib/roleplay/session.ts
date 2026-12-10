/**
 * Modo de la sesión del tutor: conversación libre o una escena de roleplay, con los
 * textos del escenario en el idioma de explicación y los objetivos ya cumplidos.
 */
import { explain } from "@/lib/grammar/types";
import type { SessionContextInput } from "@/lib/tutor/prompt";
import { scenarioBySlug } from "./scenarios";

export function sessionFor(conv: {
  scenario: string | null;
  nativeLanguage: string;
  objectivesMet: readonly string[];
  /** Turnos de Lía ya guardados en la conversación (incluida la apertura). */
  tutorTurns: number;
}): SessionContextInput["session"] {
  const scenario = scenarioBySlug(conv.scenario);
  if (!scenario) return { mode: "free_talk" };
  const lang = conv.nativeLanguage;
  const met = new Set(conv.objectivesMet);
  return {
    mode: "roleplay",
    scenario: {
      slug: scenario.slug,
      title: explain(scenario.title, lang),
      setting: explain(scenario.setting, lang),
      tutorRole: explain(scenario.tutorRole, lang),
      learnerRole: explain(scenario.learnerRole, lang),
      objectives: scenario.objectives.map((o) => ({ id: o.id, description: explain(o.description, lang), met: met.has(o.id) })),
      // Turnos de Lía ya usados en la escena, sin contar la apertura.
      turnsUsed: Math.max(0, conv.tutorTurns - 1),
      maxTurns: scenario.maxTurns,
    },
  };
}
