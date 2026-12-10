/**
 * Almacenamiento de conversaciones del tutor.
 *
 *   MemoryStore   → sin Supabase (desarrollo y demo): vive en la memoria del proceso.
 *   SupabaseStore → producción: tablas conversations, messages, learner_errors,
 *                   tutor_memory (ver supabase/migrations). Escribe con service_role
 *                   DESPUÉS de verificar al usuario con su sesión.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CefrLevel, TargetLanguage, TutorTurn } from "@/lib/tutor/schema";
import type { CorrectionIntensity } from "@/lib/tutor/prompt";
import { initialTurnState, type TurnState } from "@/lib/tutor/turn-state";
import { grammarForLevel, STATIC_CAN_DO, type CanDoEntry, type GrammarEntry } from "./catalog";

export interface LearnerSettings {
  displayName?: string;
  correctionIntensity: CorrectionIntensity;
  feedbackLanguageMode: "native" | "target_from_b2";
  zhScript: "simplified" | "traditional" | "both";
  speechRateOverride: 0.75 | 1 | 1.25 | null;
}

export interface HistoryEntry {
  role: "learner" | "tutor";
  text: string;
}

export interface ConversationRecord {
  id: string;
  userId: string | null;
  language: TargetLanguage;
  variant: string;
  level: CefrLevel;
  nativeLanguage: string;
  settings: LearnerSettings;
  state: TurnState;
  memory: Record<string, string>;
  history: HistoryEntry[];
  tutorTurns: number;
  lastLearnerText: string | null;
  lastLearnerMessageId: string | null;
  /** Roleplay: slug del escenario (null en conversación libre). */
  scenario: string | null;
}

export interface KnownErrorPattern {
  ruleCode: string | null;
  category: string;
  occurrences: number;
  examples: string[];
}

export interface TurnExtras {
  grammarCatalog: GrammarEntry[];
  canDoTargets: CanDoEntry[];
  knownErrorPatterns: KnownErrorPattern[];
  lexiconHints: Array<{ lemma: string; phonetic: string; tones?: number[] }>;
}

export interface TutorTelemetry {
  model: string;
  promptVersion: string;
  inputTokens?: number;
  outputTokens?: number;
  firstTokenMs?: number | null;
}

export interface CreateConversation {
  userId: string | null;
  language: TargetLanguage;
  variant: string;
  level: CefrLevel;
  nativeLanguage: string;
  scenario?: string | null;
}

export interface ConversationStore {
  readonly kind: "memory" | "supabase";
  create(init: CreateConversation): Promise<ConversationRecord>;
  get(id: string, userId: string | null): Promise<ConversationRecord | null>;
  appendLearner(
    conv: ConversationRecord,
    msg: { text: string; modality: "text" | "voice"; sttConfidence?: number; attempt: number },
  ): Promise<string>;
  appendTutor(
    conv: ConversationRecord,
    turn: TutorTurn,
    nextState: TurnState,
    telemetry: TutorTelemetry,
  ): Promise<string>;
  extras(conv: ConversationRecord, learnerText: string): Promise<TurnExtras>;
}

const DEFAULT_SETTINGS: LearnerSettings = {
  correctionIntensity: "balanced",
  feedbackLanguageMode: "native",
  zhScript: "simplified",
  speechRateOverride: null,
};

/** Cuántas entradas del historial se reenvían al modelo (el resto se resume). */
export const HISTORY_WINDOW = 10;

const applyMemoryUpdates = (memory: Record<string, string>, turn: TutorTurn) => {
  const next = { ...memory };
  for (const { key, value } of turn.memory_updates) next[key.slice(0, 40)] = value.slice(0, 200);
  return next;
};

// ===========================================================================
// Memoria
// ===========================================================================

interface MemoryError {
  conversationId: string;
  category: string;
  ruleCode: string | null;
  example: string;
}

const g = globalThis as unknown as { __tutorMemory?: { convs: Map<string, ConversationRecord>; errors: MemoryError[] } };
const mem = (g.__tutorMemory ??= { convs: new Map<string, ConversationRecord>(), errors: [] as MemoryError[] });

export class MemoryStore implements ConversationStore {
  readonly kind = "memory" as const;

  async create(init: CreateConversation): Promise<ConversationRecord> {
    // Límite sencillo para no crecer sin fin en un proceso de larga duración.
    if (mem.convs.size > 500) mem.convs.delete(mem.convs.keys().next().value!);
    const conv: ConversationRecord = {
      id: crypto.randomUUID(),
      ...init,
      scenario: init.scenario ?? null,
      settings: { ...DEFAULT_SETTINGS },
      state: initialTurnState(),
      memory: {},
      history: [],
      tutorTurns: 0,
      lastLearnerText: null,
      lastLearnerMessageId: null,
    };
    mem.convs.set(conv.id, conv);
    return conv;
  }

  async get(id: string, userId: string | null) {
    const conv = mem.convs.get(id);
    return conv && conv.userId === userId ? conv : null;
  }

  async appendLearner(conv: ConversationRecord, msg: { text: string }) {
    const id = crypto.randomUUID();
    conv.history.push({ role: "learner", text: msg.text });
    conv.lastLearnerText = msg.text;
    conv.lastLearnerMessageId = id;
    return id;
  }

  async appendTutor(conv: ConversationRecord, turn: TutorTurn, nextState: TurnState) {
    conv.history.push({ role: "tutor", text: turn.reply.map((u) => u.text).join(" ") });
    conv.history = conv.history.slice(-HISTORY_WINDOW * 2);
    conv.state = nextState;
    conv.tutorTurns += 1;
    conv.memory = applyMemoryUpdates(conv.memory, turn);
    for (const e of turn.feedback?.errors ?? []) {
      mem.errors.push({ conversationId: conv.id, category: e.category, ruleCode: e.rule_code, example: e.fragment });
    }
    if (mem.errors.length > 5000) mem.errors.splice(0, mem.errors.length - 5000);
    return crypto.randomUUID();
  }

  async extras(conv: ConversationRecord): Promise<TurnExtras> {
    const counts = new Map<string, KnownErrorPattern>();
    for (const e of mem.errors.filter((x) => x.conversationId === conv.id)) {
      const key = `${e.category}|${e.ruleCode}`;
      const p = counts.get(key) ?? { ruleCode: e.ruleCode, category: e.category, occurrences: 0, examples: [] };
      p.occurrences += 1;
      if (p.examples.length < 3) p.examples.push(e.example);
      counts.set(key, p);
    }
    return {
      grammarCatalog: grammarForLevel(conv.language, conv.level),
      canDoTargets: STATIC_CAN_DO,
      knownErrorPatterns: [...counts.values()].sort((a, b) => b.occurrences - a.occurrences),
      lexiconHints: [],
    };
  }
}

// ===========================================================================
// Supabase
// ===========================================================================

type Row = Record<string, unknown>;

export class SupabaseStore implements ConversationStore {
  readonly kind = "supabase" as const;
  constructor(private readonly db: SupabaseClient) {}

  private async settingsFor(userId: string): Promise<{ settings: LearnerSettings; native: string }> {
    const { data } = await this.db
      .from("profiles")
      .select("display_name, native_language, zh_script, tts_rate_override, correction_intensity, feedback_language_mode")
      .eq("id", userId)
      .single();
    const p = (data ?? {}) as Row;
    return {
      native: (p.native_language as string) ?? "es",
      settings: {
        displayName: (p.display_name as string) ?? undefined,
        correctionIntensity: (p.correction_intensity as CorrectionIntensity) ?? "balanced",
        feedbackLanguageMode: (p.feedback_language_mode as LearnerSettings["feedbackLanguageMode"]) ?? "native",
        zhScript: (p.zh_script as LearnerSettings["zhScript"]) ?? "simplified",
        speechRateOverride: p.tts_rate_override == null ? null : (Number(p.tts_rate_override) as 0.75 | 1 | 1.25),
      },
    };
  }

  async create(init: CreateConversation): Promise<ConversationRecord> {
    if (!init.userId) throw new Error("SupabaseStore requiere un usuario autenticado");
    const { settings, native } = await this.settingsFor(init.userId);

    // La matrícula fija el nivel y la variante reales; si no existe, se crea en A0.
    let { data: enrollment } = await this.db
      .from("enrollments")
      .select("id, current_level, target_variant")
      .eq("user_id", init.userId)
      .eq("language_code", init.language)
      .maybeSingle();
    if (!enrollment) {
      const created = await this.db
        .from("enrollments")
        .insert({ user_id: init.userId, language_code: init.language, target_variant: init.variant })
        .select("id, current_level, target_variant")
        .single();
      if (created.error) throw created.error;
      enrollment = created.data;
    }
    const level = enrollment.current_level as CefrLevel;

    let scenarioId: string | null = null;
    if (init.scenario) {
      const { data: sc, error: scError } = await this.db
        .from("roleplay_scenarios")
        .select("id")
        .eq("slug", init.scenario)
        .maybeSingle();
      if (scError) throw scError;
      if (!sc) throw new Error(`El escenario «${init.scenario}» no está en la base de datos: aplica las migraciones pendientes`);
      scenarioId = sc.id as string;
    }

    const { data: conv, error } = await this.db
      .from("conversations")
      .insert({
        user_id: init.userId,
        enrollment_id: enrollment.id,
        language_code: init.language,
        mode: scenarioId ? "roleplay" : "free_talk",
        scenario_id: scenarioId,
        level_at_start: level,
      })
      .select("id")
      .single();
    if (error) throw error;

    const { data: memRow } = await this.db
      .from("tutor_memory")
      .select("facts")
      .eq("user_id", init.userId)
      .eq("language_code", init.language)
      .maybeSingle();

    return {
      id: conv.id as string,
      userId: init.userId,
      language: init.language,
      variant: enrollment.target_variant as string,
      level,
      nativeLanguage: native,
      settings,
      state: initialTurnState(),
      memory: ((memRow?.facts as Record<string, string>) ?? {}),
      history: [],
      tutorTurns: 0,
      lastLearnerText: null,
      lastLearnerMessageId: null,
      scenario: scenarioId ? init.scenario! : null,
    };
  }

  async get(id: string, userId: string | null): Promise<ConversationRecord | null> {
    if (!userId) return null;
    const { data: c } = await this.db
      .from("conversations")
      .select("id, user_id, language_code, level_at_start, turn_state, enrollments(target_variant, current_level), roleplay_scenarios(slug)")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (!c) return null;
    const { settings, native } = await this.settingsFor(userId);
    const { data: msgs } = await this.db
      .from("messages")
      .select("id, role, content_text")
      .eq("conversation_id", id)
      .order("created_at", { ascending: false })
      .limit(HISTORY_WINDOW * 2);
    const ordered = ((msgs ?? []) as Row[]).reverse();
    const lastLearner = [...ordered].reverse().find((m) => m.role === "learner");
    const { count } = await this.db
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", id)
      .eq("role", "tutor");
    const { data: memRow } = await this.db
      .from("tutor_memory")
      .select("facts")
      .eq("user_id", userId)
      .eq("language_code", c.language_code)
      .maybeSingle();
    const enr = (Array.isArray(c.enrollments) ? c.enrollments[0] : c.enrollments) as Row | null;

    return {
      id: c.id as string,
      userId,
      language: c.language_code as TargetLanguage,
      variant: (enr?.target_variant as string) ?? "",
      level: ((enr?.current_level as CefrLevel) ?? (c.level_at_start as CefrLevel)),
      nativeLanguage: native,
      settings,
      state: { ...initialTurnState(), ...((c.turn_state as Partial<TurnState>) ?? {}) },
      memory: ((memRow?.facts as Record<string, string>) ?? {}),
      history: ordered.map((m) => ({ role: m.role === "learner" ? "learner" : "tutor", text: m.content_text as string })),
      tutorTurns: count ?? 0,
      lastLearnerText: (lastLearner?.content_text as string) ?? null,
      lastLearnerMessageId: (lastLearner?.id as string) ?? null,
      scenario: ((Array.isArray(c.roleplay_scenarios) ? c.roleplay_scenarios[0] : c.roleplay_scenarios) as Row | null)?.slug as string ?? null,
    };
  }

  async appendLearner(
    conv: ConversationRecord,
    msg: { text: string; modality: "text" | "voice"; sttConfidence?: number; attempt: number },
  ) {
    const { data, error } = await this.db
      .from("messages")
      .insert({
        conversation_id: conv.id,
        user_id: conv.userId,
        role: "learner",
        input_modality: msg.modality,
        content_text: msg.text,
        stt_confidence: msg.sttConfidence ?? null,
        attempt_number: Math.min(msg.attempt, 5),
        retry_of_message_id: conv.state.pending.length ? conv.lastLearnerMessageId : null,
      })
      .select("id")
      .single();
    if (error) throw error;
    conv.history.push({ role: "learner", text: msg.text });
    conv.lastLearnerText = msg.text;
    conv.lastLearnerMessageId = data.id as string;
    return data.id as string;
  }

  async appendTutor(conv: ConversationRecord, turn: TutorTurn, nextState: TurnState, t: TutorTelemetry) {
    const text = turn.reply.map((u) => u.text).join(" ");
    const { data, error } = await this.db
      .from("messages")
      .insert({
        conversation_id: conv.id,
        user_id: conv.userId,
        role: "tutor",
        content_text: text || "…",
        payload: turn,
        model: t.model,
        prompt_version: t.promptVersion,
        input_tokens: t.inputTokens ?? null,
        output_tokens: t.outputTokens ?? null,
        latency_first_token_ms: t.firstTokenMs ?? null,
      })
      .select("id")
      .single();
    if (error) throw error;

    // Errores: los del mensaje del estudiante que se acaba de evaluar.
    const errors = turn.feedback?.errors ?? [];
    if (errors.length && conv.lastLearnerMessageId) {
      await this.db.from("learner_errors").insert(
        errors.map((e) => ({
          user_id: conv.userId,
          language_code: conv.language,
          message_id: conv.lastLearnerMessageId,
          category: e.category,
          severity: e.severity,
          fragment: e.fragment,
          span_start: e.start,
          span_end: e.start + e.fragment.length,
          correction: e.correction,
          rule_code: e.rule_code,
          was_addressed: e.addressed,
        })),
      );
    }
    // Reintento logrado: los errores pendientes quedan resueltos.
    if (turn.learner_input.is_retry_successful && conv.state.pending.length) {
      await this.db
        .from("learner_errors")
        .update({ resolved: true, attempts_to_resolve: conv.state.nextAttempt })
        .eq("user_id", conv.userId)
        .is("resolved", null)
        .in("fragment", conv.state.pending.map((p) => p.fragment));
    }

    await this.db.from("conversations").update({ turn_state: nextState, objectives_met: nextState.objectivesMet }).eq("id", conv.id);

    if (turn.memory_updates.length) {
      const memory = applyMemoryUpdates(conv.memory, turn);
      await this.db
        .from("tutor_memory")
        .upsert({ user_id: conv.userId, language_code: conv.language, facts: memory, updated_at: new Date().toISOString() });
      conv.memory = memory;
    }

    conv.history.push({ role: "tutor", text });
    conv.state = nextState;
    conv.tutorTurns += 1;
    return data.id as string;
  }

  async extras(conv: ConversationRecord, learnerText: string): Promise<TurnExtras> {
    const levels = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];
    const i = levels.indexOf(conv.level);
    const near = levels.slice(Math.max(0, i - 1), i + 1);

    const [grammar, canDo, patterns, hints] = await Promise.all([
      this.db.from("grammar_points").select("code, title, level").eq("language_code", conv.language).in("level", near),
      this.db.from("can_do_descriptors").select("code, description").eq("level", conv.level).limit(12),
      this.db
        .from("v_error_profile")
        .select("rule_code, category, occurrences, recent_examples")
        .eq("user_id", conv.userId)
        .eq("language_code", conv.language)
        .order("occurrences", { ascending: false })
        .limit(5),
      this.lexiconHints(conv, learnerText),
    ]);

    const ui = conv.nativeLanguage;
    const pickText = (v: unknown) =>
      typeof v === "object" && v ? ((v as Record<string, string>)[ui] ?? Object.values(v as Record<string, string>)[0] ?? "") : String(v ?? "");

    return {
      grammarCatalog: grammar.data?.length
        ? (grammar.data as Row[]).map((r) => ({ code: r.code as string, title: pickText(r.title), level: r.level as CefrLevel }))
        : grammarForLevel(conv.language, conv.level),
      canDoTargets: canDo.data?.length
        ? (canDo.data as Row[]).map((r) => ({ code: r.code as string, description: pickText(r.description) }))
        : STATIC_CAN_DO,
      knownErrorPatterns: ((patterns.data ?? []) as Row[]).map((r) => ({
        ruleCode: (r.rule_code as string) ?? null,
        category: r.category as string,
        occurrences: Number(r.occurrences),
        examples: (r.recent_examples as string[]) ?? [],
      })),
      lexiconHints: hints,
    };
  }

  /** Transcripciones del diccionario para las palabras del mensaje (fuente de verdad fonética). */
  private async lexiconHints(conv: ConversationRecord, text: string): Promise<TurnExtras["lexiconHints"]> {
    const words =
      conv.language === "zh"
        ? [...new Set(text.match(/\p{Script=Han}{1,4}/gu) ?? [])]
        : [...new Set((text.toLowerCase().match(/[\p{L}'’-]+/gu) ?? []).filter((w) => w.length > 2))];
    if (!words.length) return [];
    const { data } = await this.db
      .from("lexemes")
      .select("lemma, lexeme_pronunciations(ipa, pinyin_marked, tones, variant, is_primary)")
      .eq("language_code", conv.language)
      .in("lemma", words.slice(0, 30));
    return ((data ?? []) as Row[]).flatMap((l) => {
      const prons = (l.lexeme_pronunciations as Row[]) ?? [];
      const p = prons.find((x) => x.variant === conv.variant) ?? prons.find((x) => x.is_primary) ?? prons[0];
      if (!p) return [];
      return [{
        lemma: l.lemma as string,
        phonetic: ((p.ipa ?? p.pinyin_marked) as string) ?? "",
        ...(p.tones ? { tones: p.tones as number[] } : {}),
      }];
    });
  }
}
