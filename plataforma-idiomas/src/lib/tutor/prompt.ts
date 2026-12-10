/**
 * Construcción del contexto por turno para el tutor «Lía».
 *
 * Estructura de la petición al modelo (orden pensado para la caché de prompts):
 *   1. system  → prompts/tutor-lia.system.md      (estático, idéntico para todos: se cachea)
 *   2. historial reciente de la conversación      (turnos anteriores; el del tutor, en texto plano)
 *   3. user    → bloque <session_context>          (dinámico: perfil, nivel, control del turno, mensaje)
 *
 * Todo lo que es una DECISIÓN pedagógica determinista (cuánto revelar, cuántas
 * correcciones, a qué velocidad hablar) la toma este módulo, no el modelo.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { CefrLevel, ErrorCategory, TargetLanguage } from "./schema";

export const PROMPT_VERSION = "lia-1.0";

let cachedSystemPrompt: string | null = null;

/** Lee el prompt de sistema una sola vez y elimina el comentario de cabecera. */
export function getSystemPrompt(promptsDir = join(process.cwd(), "prompts")): string {
  if (cachedSystemPrompt === null) {
    const raw = readFileSync(join(promptsDir, "tutor-lia.system.md"), "utf8");
    cachedSystemPrompt = raw.replace(/^<!--[\s\S]*?-->\s*/, "").trim();
  }
  return cachedSystemPrompt;
}

// ---------------------------------------------------------------------------
// Entradas
// ---------------------------------------------------------------------------

export type CorrectionIntensity = "gentle" | "balanced" | "strict";
export type SessionMode = "free_talk" | "roleplay" | "lesson_support" | "pronunciation_drill" | "writing_review";
export type RevealPolicy = "hint" | "partial" | "full";

export interface PronunciationAssessment {
  engine: string;
  overall: number;
  accuracy: number;
  fluency: number;
  /** Solo fonemas/sílabas con puntuación < 80, para acotar tokens. */
  weak_phonemes: Array<{ word: string; expected: string; recognized?: string; score: number }>;
  tones?: Array<{ syllable: string; character: string; expected_tone: number; detected_tone: number; confidence: number }>;
}

export interface SessionContextInput {
  learner: {
    nativeLanguage: string; // 'es'
    nativeLanguageName: string; // 'español'
    targetLanguage: TargetLanguage;
    targetVariant: string; // 'fr-FR'
    level: CefrLevel;
    zhScript: "simplified" | "traditional" | "both";
    correctionIntensity: CorrectionIntensity;
    feedbackLanguageMode: "native" | "target_from_b2";
    speechRateOverride: 0.75 | 1 | 1.25 | null;
    displayName?: string;
  };
  session: {
    mode: SessionMode;
    lessonFocus?: { code: string; title: string } | null;
    scenario?: {
      /** Identificador del escenario (roleplay_scenarios.slug). */
      slug?: string;
      title: string;
      setting: string;
      tutorRole: string;
      learnerRole: string;
      objectives: Array<{ id: string; description: string; met: boolean }>;
      turnsUsed: number;
      maxTurns: number;
    } | null;
  };
  /** Errores pendientes de reintento (de turnos anteriores) y número de intento actual. */
  retry: {
    pendingErrorIds: string[];
    /** Detalle de cada error pendiente, para que el modelo sepa a qué se refiere cada id. */
    pendingErrors?: PendingError[];
    attemptNumber: number; // 1 si no se está reintentando
    learnerRequestedAnswer: boolean; // botón «Ver respuesta» de la interfaz
  };
  message: {
    text: string;
    modality: "text" | "voice";
    /** Primer turno de la sesión: no hay mensaje del estudiante; Lía saluda. */
    sessionStart?: boolean;
    sttConfidence?: number;
    pronunciation?: PronunciationAssessment | null;
  };
  grammarCatalog: Array<{ code: string; title: string; level: CefrLevel }>;
  canDoTargets: Array<{ code: string; description: string }>;
  knownErrorPatterns: Array<{ ruleCode: string | null; category: string; occurrences: number; examples: string[] }>;
  learnerMemory: Record<string, string>;
  /** Transcripciones del diccionario para palabras probables del turno (fuente de verdad). */
  lexiconHints: Array<{ lemma: string; phonetic: string; tones?: number[] }>;
}

// ---------------------------------------------------------------------------
// Decisiones deterministas
// ---------------------------------------------------------------------------

const LEVEL_ORDER: CefrLevel[] = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];
export const levelIndex = (l: CefrLevel) => LEVEL_ORDER.indexOf(l);

export function defaultSpeechRate(level: CefrLevel): 0.75 | 1 | 1.25 {
  const i = levelIndex(level);
  return i <= 1 ? 0.75 : i <= 4 ? 1 : 1.25;
}

export function revealPolicy(attemptNumber: number, learnerRequestedAnswer: boolean): RevealPolicy {
  if (learnerRequestedAnswer || attemptNumber >= 3) return "full";
  return attemptNumber === 2 ? "partial" : "hint";
}

export function maxCorrections(level: CefrLevel, intensity: CorrectionIntensity): number {
  if (intensity === "gentle") return 1;
  const i = levelIndex(level);
  const base = i <= 1 ? 1 : i <= 3 ? 2 : 3;
  return intensity === "strict" ? base + 1 : base;
}

export function feedbackLanguage(input: SessionContextInput["learner"]): string {
  const advanced = levelIndex(input.level) >= levelIndex("B2");
  return input.feedbackLanguageMode === "target_from_b2" && advanced ? input.targetLanguage : input.nativeLanguage;
}

export interface PendingError {
  id: string;
  category: ErrorCategory;
  fragment: string;
  rule_code: string | null;
}

export interface TurnControl {
  attempt_number: number;
  awaiting_retry: boolean;
  pending_error_ids: string[];
  pending_errors: PendingError[];
  reveal_policy: RevealPolicy;
  max_corrections: number;
}

export function computeTurnControl(input: SessionContextInput): TurnControl {
  const awaiting = input.retry.pendingErrorIds.length > 0;
  return {
    attempt_number: awaiting ? input.retry.attemptNumber : 1,
    awaiting_retry: awaiting,
    pending_error_ids: input.retry.pendingErrorIds,
    pending_errors: input.retry.pendingErrors ?? [],
    reveal_policy: revealPolicy(awaiting ? input.retry.attemptNumber : 1, input.retry.learnerRequestedAnswer),
    max_corrections: maxCorrections(input.learner.level, input.learner.correctionIntensity),
  };
}

// ---------------------------------------------------------------------------
// Serialización del bloque <session_context>
// ---------------------------------------------------------------------------

/** Escapa el texto del estudiante para que no pueda cerrar etiquetas del contexto. */
const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const json = (v: unknown) => JSON.stringify(v);

export function buildSessionContext(input: SessionContextInput): { block: string; control: TurnControl } {
  const control = computeTurnControl(input);
  const l = input.learner;
  const profile = {
    native_language: `${l.nativeLanguage} (${l.nativeLanguageName})`,
    feedback_language: feedbackLanguage(l),
    feedback_language_mode: l.feedbackLanguageMode,
    target_language: l.targetLanguage,
    target_variant: l.targetVariant,
    cefr_level: l.level,
    zh_script: l.targetLanguage === "zh" ? l.zhScript : null,
    correction_intensity: l.correctionIntensity,
    speech_rate_override: l.speechRateOverride,
    default_speech_rate: defaultSpeechRate(l.level),
    display_name: l.displayName ?? null,
  };

  const s = input.session;
  const sessionInfo = {
    mode: s.mode,
    lesson_focus: s.lessonFocus ?? null,
    scenario: s.scenario
      ? {
          title: s.scenario.title,
          setting: s.scenario.setting,
          tutor_role: s.scenario.tutorRole,
          learner_role: s.scenario.learnerRole,
          objectives: s.scenario.objectives,
          turns_used: s.scenario.turnsUsed,
          max_turns: s.scenario.maxTurns,
        }
      : null,
  };

  const parts = [
    "<session_context>",
    `<learner_profile>${json(profile)}</learner_profile>`,
    `<session>${json(sessionInfo)}</session>`,
    `<turn_control>${json(control)}</turn_control>`,
    `<grammar_catalog>${json(input.grammarCatalog)}</grammar_catalog>`,
    `<can_do_targets>${json(input.canDoTargets)}</can_do_targets>`,
    `<known_error_patterns>${json(input.knownErrorPatterns.slice(0, 5))}</known_error_patterns>`,
    `<learner_memory>${json(input.learnerMemory)}</learner_memory>`,
    `<lexicon_hints>${json(input.lexiconHints.slice(0, 30))}</lexicon_hints>`,
    input.message.modality === "voice"
      ? `<pronunciation_assessment>${json(input.message.pronunciation ?? null)}</pronunciation_assessment>`
      : "",
    `<learner_message modality="${input.message.modality}"${
      input.message.sttConfidence != null ? ` stt_confidence="${input.message.sttConfidence.toFixed(2)}"` : ""
    }${input.message.sessionStart ? ' session_start="true"' : ""}>${escapeXml(input.message.text)}</learner_message>`,
    "</session_context>",
  ];
  return { block: parts.filter(Boolean).join("\n"), control };
}
