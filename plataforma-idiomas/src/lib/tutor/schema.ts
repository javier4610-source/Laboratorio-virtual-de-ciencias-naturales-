/**
 * Contrato de salida del tutor «Lía» (versión 1.0).
 *
 * El modelo DEBE devolver un único objeto `TutorTurn`. Este esquema se usa:
 *   1. como salida estructurada del SDK de IA (`streamObject({ schema: TutorTurnSchema })`),
 *   2. para validar la respuesta en el servidor antes de guardarla en `messages.payload`,
 *   3. como tipo compartido con la interfaz del aula (fase 3).
 *
 * Reglas que Zod no puede expresar (desplazamientos de texto, concatenación de
 * tokens, tonos coherentes con el pinyin) se comprueban en `validate.ts`.
 */
import { z } from "zod";

export const TUTOR_SCHEMA_VERSION = "1.0" as const;

export const CefrLevel = z.enum(["A0", "A1", "A2", "B1", "B2", "C1", "C2"]);
export type CefrLevel = z.infer<typeof CefrLevel>;

export const TargetLanguage = z.enum(["en", "fr", "es", "zh"]);
export type TargetLanguage = z.infer<typeof TargetLanguage>;

/** Unidad mínima para glosas y resaltado karaoke: una palabra (en chino, una palabra segmentada, no un carácter). */
export const TokenSchema = z.object({
  surface: z.string().min(1).describe("Forma exacta tal como aparece en `text`"),
  phonetic: z
    .string()
    .describe("AFI amplio sin barras (bonjour → bɔ̃.ʒuʁ) o pinyin con marcas de tono (你好 → nǐ hǎo). Vacío en puntuación"),
  tones: z
    .array(z.number().int().min(1).max(5))
    .nullable()
    .describe("Solo chino: tono de citación por sílaba, 5 = neutro. null en otros idiomas y en puntuación"),
  lemma: z.string().nullable().describe("Forma de diccionario (allons → aller). null en puntuación"),
  gloss: z.string().describe("Significado breve en el idioma nativo del estudiante. Vacío en puntuación"),
  is_punctuation: z.boolean(),
});
export type Token = z.infer<typeof TokenSchema>;

/** Un enunciado de Lía en el idioma meta, con todo lo necesario para la interfaz multimodal. */
export const UtteranceSchema = z.object({
  text: z.string().min(1).describe("Texto en el idioma meta. Chino: en la escritura preferida del estudiante"),
  text_alt_script: z
    .string()
    .nullable()
    .describe("Solo chino con preferencia 'both': la otra escritura (tradicional/simplificada). Si no, null"),
  translation: z.string().describe("Traducción natural al idioma nativo del estudiante"),
  phonetic: z.string().describe("Transcripción de la oración completa (AFI o pinyin con tonos)"),
  tokens: z.array(TokenSchema).min(1),
});
export type Utterance = z.infer<typeof UtteranceSchema>;

export const ErrorCategory = z.enum([
  "grammar",
  "vocabulary",
  "spelling",
  "accent_mark",
  "word_order",
  "agreement",
  "verb_form",
  "register",
  "pronunciation",
  "tone",
  "character",
  "measure_word",
  "pragmatics",
]);
export type ErrorCategory = z.infer<typeof ErrorCategory>;

export const DetectedErrorSchema = z.object({
  id: z.string().describe("Identificador estable dentro de la conversación: e1, e2…"),
  category: ErrorCategory,
  severity: z
    .enum(["minor", "major", "critical"])
    .describe("critical = impide entender el mensaje; major = error del nivel actual o anterior; minor = detalle"),
  fragment: z.string().min(1).describe("Copia LITERAL del tramo erróneo de lo que escribió/dijo el estudiante"),
  start: z.number().int().min(0).describe("Índice (UTF-16) donde empieza `fragment` en el mensaje del estudiante"),
  addressed: z
    .boolean()
    .describe("true = se comenta en este turno; false = se registra en silencio (límite de correcciones por turno)"),
  explanation: z
    .string()
    .describe("(c) Regla en el idioma de retroalimentación, máximo 2 oraciones. Vacío si addressed = false"),
  rule_code: z
    .string()
    .nullable()
    .describe("Código del punto gramatical si aparece en <grammar_catalog>; si no, null. Nunca inventar códigos"),
  hint: z.string().describe("Pista que guía sin dar la respuesta. Vacío si addressed = false"),
  correction: z
    .string()
    .nullable()
    .describe("Forma correcta del fragmento. Solo si <turn_control>.reveal_policy lo permite; si no, null"),
});
export type DetectedError = z.infer<typeof DetectedErrorSchema>;

export const FeedbackSchema = z.object({
  encouragement: z
    .string()
    .min(1)
    .describe("(a) Validación sincera y CONCRETA de lo que el estudiante hizo bien, en el idioma de retroalimentación"),
  errors: z.array(DetectedErrorSchema),
  retry_instruction: z
    .string()
    .nullable()
    .describe("(d) Invitación a intentarlo de nuevo aplicando la corrección. null si no hay errores comentados"),
  reveal_level: z.enum(["none", "hint", "partial", "full"]),
  model_answer: UtteranceSchema.nullable().describe("Versión correcta completa. Solo cuando reveal_level = 'full'"),
});
export type Feedback = z.infer<typeof FeedbackSchema>;

export const NextAction = z.enum([
  "await_retry", // se espera que el estudiante corrija su enunciado
  "continue", // la conversación sigue
  "advance_scenario", // roleplay: pasar a la siguiente fase del escenario
  "end_scenario", // roleplay: objetivos cumplidos o turnos agotados
  "offer_explanation", // el estudiante pidió (o necesita) una mini-lección
]);

export const TutorTurnSchema = z.object({
  schema_version: z.literal(TUTOR_SCHEMA_VERSION),
  learner_input: z.object({
    understood: z.boolean().describe("¿Se entiende la intención comunicativa, aunque tenga errores?"),
    used_native_language: z.boolean().describe("¿El estudiante escribió total o parcialmente en su idioma nativo?"),
    is_correct: z.boolean().describe("true si no hay ningún error (ni siquiera menor)"),
    is_retry_successful: z
      .boolean()
      .nullable()
      .describe("Solo si <turn_control>.awaiting_retry: ¿aplicó la corrección pedida? Si no es reintento, null"),
  }),
  feedback: FeedbackSchema.nullable().describe("null cuando el mensaje es correcto y no hay nada que comentar"),
  reply: z
    .array(UtteranceSchema)
    .max(4)
    .describe("Lo que Lía dice en el idioma meta (se envía a TTS). Puede ir vacío solo durante await_retry en A0"),
  vocabulary_spotlight: z
    .array(
      z.object({
        lemma: z.string(),
        phonetic: z.string(),
        gloss: z.string(),
        part_of_speech: z.string(),
        reason: z.enum(["new_in_reply", "learner_asked", "correction_target", "scenario_key_term"]),
      }),
    )
    .max(3),
  pedagogy: z.object({
    next_action: NextAction,
    level_fit: z.object({
      within_level: z.boolean(),
      above_level_items: z
        .array(z.string())
        .describe("Lemas de `reply` que superan el nivel del estudiante (deben estar glosados en vocabulary_spotlight)"),
    }),
    can_do_evidence: z
      .array(z.string())
      .describe("Códigos de <can_do_targets> que el estudiante demostró en ESTE turno"),
    objectives_met: z.array(z.string()).describe("Roleplay: ids de objetivos cumplidos en este turno"),
  }),
  speech: z.object({
    rate: z.union([z.literal(0.75), z.literal(1), z.literal(1.25)]),
    style: z.enum(["warm", "encouraging", "calm", "playful"]),
  }),
  memory_updates: z
    .array(z.object({ key: z.string(), value: z.string() }))
    .max(3)
    .describe("Datos personales que el estudiante compartió voluntariamente y sirven para personalizar"),
});
export type TutorTurn = z.infer<typeof TutorTurnSchema>;
