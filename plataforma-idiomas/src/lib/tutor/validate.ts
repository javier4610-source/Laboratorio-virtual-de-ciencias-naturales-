/**
 * Validación y saneamiento de la salida del tutor ANTES de mostrarla o guardarla.
 *
 * Filosofía: el modelo propone, el servidor dispone. Lo que se puede comprobar de
 * forma determinista se comprueba aquí; si es reparable se repara (y se anota un
 * aviso para la telemetría); si no, se rechaza y se pide un reintento al modelo.
 */
import { TutorTurnSchema, type TutorTurn, type Utterance } from "./schema";
import type { TurnControl } from "./prompt";

export interface ValidationContext {
  learnerMessage: string;
  targetLanguage: "en" | "fr" | "es" | "zh";
  control: TurnControl;
  speechRate: 0.75 | 1 | 1.25;
  grammarCodes: ReadonlySet<string>;
  canDoCodes: ReadonlySet<string>;
  scenarioObjectiveIds: ReadonlySet<string>;
  /**
   * Último intento de generación: los fallos de detalle (un tono, una transcripción)
   * se reparan en lugar de rechazar el turno entero. En los intentos anteriores se
   * rechazan para que el modelo los corrija él mismo.
   */
  lenient?: boolean;
}

export type ValidationResult =
  | { ok: true; turn: TutorTurn; warnings: string[] }
  | { ok: false; errors: string[] };

// ---------------------------------------------------------------------------
// Utilidades de pinyin
// ---------------------------------------------------------------------------

const TONE_MARKS: Record<string, number> = {};
for (const [tone, chars] of [
  [1, "āēīōūǖĀĒĪŌŪǕ"],
  [2, "áéíóúǘÁÉÍÓÚǗ"],
  [3, "ǎěǐǒǔǚǍĚǏǑǓǙ"],
  [4, "àèìòùǜÀÈÌÒÙǛ"],
] as const) {
  for (const c of chars) TONE_MARKS[c] = tone;
}

/** Tono de una sílaba en pinyin con diacríticos (sin marca = 5, neutro). */
export function toneOfSyllable(syllable: string): number {
  for (const c of syllable.normalize("NFC")) if (TONE_MARKS[c]) return TONE_MARKS[c];
  return 5;
}

const HAN = /^\p{Script=Han}+$/u;
/** Caracteres con cambio de tono que los manuales SÍ marcan en el pinyin. */
const SANDHI_MARKED = new Set(["一", "不"]);

// ---------------------------------------------------------------------------
// Comprobaciones
// ---------------------------------------------------------------------------

const stripSpaces = (s: string) => s.replace(/\s+/g, "");
const unescapeXml = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

const PUNCT_NO_SPACE_BEFORE = /^[.,!?;:…)\]}»。，！？；：、）」』]/u;

/** Reconstruye el texto a partir de los tokens (lo que se muestra y se resalta). */
function textFromTokens(u: Utterance, lang: ValidationContext["targetLanguage"]): string {
  if (lang === "zh") return u.tokens.map((t) => t.surface).join("");
  return u.tokens
    .map((t, i) => (i > 0 && !(t.is_punctuation && PUNCT_NO_SPACE_BEFORE.test(t.surface)) ? " " : "") + t.surface)
    .join("")
    .replace(/([¿¡«(]) /gu, "$1");
}

/**
 * Comprueba una frase. Con `repair`, corrige lo reparable y lo anota en `warnings`;
 * sin él, cada problema va a `problems` (rechazo y regeneración).
 */
function checkUtterance(
  u: Utterance,
  where: string,
  lang: ValidationContext["targetLanguage"],
  problems: string[],
  warnings: string[],
  repair: boolean,
) {
  const report = (msg: string, fix?: () => void) => {
    if (repair && fix) {
      fix();
      warnings.push(`${msg} (reparado)`);
    } else if (repair) {
      warnings.push(msg);
    } else {
      problems.push(msg);
    }
  };

  const joined = u.tokens.map((t) => t.surface).join("");
  if (stripSpaces(joined) !== stripSpaces(u.text)) {
    report(`${where}: los tokens no reproducen el texto («${joined}» ≠ «${u.text}»)`, () => {
      u.text = textFromTokens(u, lang);
    });
  }
  for (const [i, t] of u.tokens.entries()) {
    const at = `${where}.tokens[${i}] «${t.surface}»`;
    if (t.is_punctuation) continue;
    if (!t.phonetic.trim()) report(`${at}: falta la transcripción`);
    if (lang !== "zh") {
      if (t.tones !== null) report(`${at}: 'tones' debe ser null fuera del chino`, () => (t.tones = null));
      continue;
    }
    if (!HAN.test(t.surface)) continue; // cifras o letras latinas dentro de un texto chino
    const chars = Array.from(t.surface);
    const syllables = t.phonetic.trim().split(/[\s']+/).filter(Boolean);
    const fromPinyin = () => (t.tones = syllables.map(toneOfSyllable));
    if (syllables.length !== chars.length) {
      // Sin una sílaba por carácter no se puede alinear; se muestra el pinyin tal cual, sin colores.
      report(`${at}: 'phonetic' debe tener una sílaba por carácter separada por espacios`, () => (t.tones = null));
      continue;
    }
    if (!t.tones || t.tones.length !== chars.length) {
      report(`${at}: se esperaban ${chars.length} tonos`, fromPinyin);
      continue;
    }
    const mismatch = chars.findIndex((ch, k) => !SANDHI_MARKED.has(ch) && toneOfSyllable(syllables[k]) !== t.tones![k]);
    if (mismatch >= 0) {
      // El pinyin es lo que ve el estudiante: los colores se alinean con él.
      report(`${at}: el pinyin «${syllables[mismatch]}» no coincide con tones[${mismatch}] = ${t.tones[mismatch]}`, fromPinyin);
    }
  }
}

/** Límites que la API no impone en la salida estructurada: se recortan antes de validar. */
function trimOverflow(raw: unknown, warnings: string[]): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const r = structuredClone(raw) as Record<string, unknown>;
  const cap = (key: string, max: number) => {
    const v = r[key];
    if (Array.isArray(v) && v.length > max) {
      warnings.push(`${key}: ${v.length} elementos, se conservan ${max}`);
      r[key] = v.slice(0, max);
    }
  };
  cap("reply", 4);
  cap("vocabulary_spotlight", 3);
  cap("memory_updates", 3);
  const dropEmpty = (u: unknown) => {
    if (u && typeof u === "object" && Array.isArray((u as { tokens?: unknown }).tokens)) {
      const utt = u as { tokens: { surface?: unknown }[] };
      utt.tokens = utt.tokens.filter((t) => typeof t?.surface === "string" && t.surface.length > 0);
    }
  };
  if (Array.isArray(r.reply)) r.reply.forEach(dropEmpty);
  const fb = r.feedback as { model_answer?: unknown } | null | undefined;
  if (fb && typeof fb === "object") dropEmpty(fb.model_answer);
  return r;
}

/**
 * Valida y sanea un TutorTurn.
 *  - Errores irreparables (esquema, tokens incoherentes) → ok: false (el llamador reintenta la generación).
 *  - Desviaciones de política (revelar de más, exceso de correcciones, códigos inventados) → se corrigen.
 */
export function validateTutorTurn(raw: unknown, ctx: ValidationContext): ValidationResult {
  const warnings: string[] = [];
  const parsed = TutorTurnSchema.safeParse(trimOverflow(raw, warnings));
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) };
  }
  const turn = structuredClone(parsed.data);
  const fatal: string[] = [];
  const repair = !!ctx.lenient;

  turn.reply.forEach((u, i) => checkUtterance(u, `reply[${i}]`, ctx.targetLanguage, fatal, warnings, repair));
  if (turn.feedback?.model_answer) {
    checkUtterance(turn.feedback.model_answer, "model_answer", ctx.targetLanguage, fatal, warnings, repair);
  }
  if (fatal.length) return { ok: false, errors: fatal };

  const fb = turn.feedback;
  if (fb) {
    const pending = new Set(ctx.control.pending_error_ids);

    for (const e of fb.errors) {
      // 1. Desplazamientos: el fragmento debe estar donde dice el modelo; si no, se reubica.
      const fragment = unescapeXml(e.fragment);
      e.fragment = fragment;
      if (ctx.learnerMessage.slice(e.start, e.start + fragment.length) !== fragment) {
        const found = ctx.learnerMessage.indexOf(fragment);
        if (found === -1) {
          warnings.push(`${e.id}: el fragmento «${fragment}» no está en el mensaje; se descarta`);
          e.addressed = false;
          e.start = -1;
        } else {
          warnings.push(`${e.id}: desplazamiento corregido ${e.start} → ${found}`);
          e.start = found;
        }
      }
      // 2. Códigos de regla inventados.
      if (e.rule_code && !ctx.grammarCodes.has(e.rule_code)) {
        warnings.push(`${e.id}: rule_code desconocido «${e.rule_code}» → null`);
        e.rule_code = null;
      }
      // 3. Política de revelación (errores nuevos siempre en 'hint').
      const policy = pending.has(e.id) ? ctx.control.reveal_policy : "hint";
      if (policy === "hint" && e.correction !== null) {
        warnings.push(`${e.id}: reveló la corrección antes de tiempo; se oculta`);
        e.correction = null;
      }
    }
    fb.errors = fb.errors.filter((e) => e.start >= 0);

    // 4. Cupo de correcciones por turno: las de mayor gravedad se quedan.
    const rank = { critical: 0, major: 1, minor: 2 } as const;
    const addressed = fb.errors.filter((e) => e.addressed).sort((a, b) => rank[a.severity] - rank[b.severity]);
    for (const e of addressed.slice(ctx.control.max_corrections)) {
      warnings.push(`${e.id}: excede el cupo de ${ctx.control.max_corrections} correcciones; se registra sin mostrar`);
      e.addressed = false;
    }

    // 5. La respuesta modelo completa solo con política 'full'.
    if (fb.model_answer && ctx.control.reveal_policy !== "full") {
      warnings.push("model_answer revelado sin política 'full'; se oculta");
      fb.model_answer = null;
    }
    const anyCorrection = fb.errors.some((e) => e.addressed && e.correction !== null);
    fb.reveal_level = fb.model_answer ? "full" : anyCorrection ? "partial" : fb.errors.some((e) => e.addressed) ? "hint" : "none";

    if (!fb.errors.some((e) => e.addressed) && turn.pedagogy.next_action === "await_retry") {
      warnings.push("await_retry sin errores comentados → continue");
      turn.pedagogy.next_action = "continue";
      fb.retry_instruction = null;
    }
  }

  // 6. Evidencias y objetivos: solo los que el servidor ofreció.
  turn.pedagogy.can_do_evidence = turn.pedagogy.can_do_evidence.filter((c) => ctx.canDoCodes.has(c));
  turn.pedagogy.objectives_met = turn.pedagogy.objectives_met.filter((o) => ctx.scenarioObjectiveIds.has(o));

  // 7. La velocidad la decide el perfil, no el modelo.
  if (turn.speech.rate !== ctx.speechRate) {
    warnings.push(`speech.rate ${turn.speech.rate} → ${ctx.speechRate}`);
    turn.speech.rate = ctx.speechRate;
  }

  return { ok: true, turn, warnings };
}

/** Lemas del tutor para contrastar con la base de datos (función SQL lemmas_above_level). */
export function collectReplyLemmas(turn: TutorTurn): string[] {
  const lemmas = turn.reply.flatMap((u) => u.tokens.filter((t) => !t.is_punctuation && t.lemma).map((t) => t.lemma!));
  return [...new Set(lemmas)];
}
