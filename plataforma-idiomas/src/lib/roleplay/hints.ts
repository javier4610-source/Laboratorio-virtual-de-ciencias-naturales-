/**
 * Escenas interactivas: frases sugeridas y pistas según el próximo objetivo pendiente.
 * Usa las pistas léxicas (`cues`) del guion de cada escena para relacionar cada frase útil
 * con el objetivo que ayuda a cumplir.
 */
import type { TargetLanguage } from "@/lib/tutor/schema";
import { ROLEPLAY_DEMO } from "./demo-script";
import type { Scenario } from "./scenarios";

/** Frase útil que cumple el objetivo (o null si ninguna encaja). */
export function phraseFor(scenario: Scenario, language: TargetLanguage, objectiveId: string): string | null {
  const cue = ROLEPLAY_DEMO[scenario.slug]?.[language]?.cues[objectiveId];
  const phrases = scenario.phrases[language] ?? [];
  if (!cue) return null;
  return phrases.find((p) => cue.test(p)) ?? null;
}

/** Hasta `n` frases: primero las que sirven para el siguiente objetivo, luego las demás. */
export function suggestionsFor(scenario: Scenario, language: TargetLanguage, pending: string[], n = 3): string[] {
  const phrases = scenario.phrases[language] ?? [];
  const cues = ROLEPLAY_DEMO[scenario.slug]?.[language]?.cues ?? {};
  const score = (p: string) => {
    const i = pending.findIndex((id) => cues[id]?.test(p));
    return i < 0 ? 99 : i;
  };
  return [...phrases]
    .map((p, i) => ({ p, s: score(p), i }))
    .sort((a, b) => a.s - b.s || a.i - b.i)
    .slice(0, n)
    .map((x) => x.p);
}
