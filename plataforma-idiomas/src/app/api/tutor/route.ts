/**
 * POST /api/tutor — orquestador de un turno de Lía. Responde en NDJSON (ver protocol.ts).
 *
 *   start   → crea la conversación y Lía saluda
 *   message → el estudiante escribe o habla; Lía responde/corrige
 *   reveal  → «Ver respuesta»: reevalúa el último mensaje con revelación completa
 */
import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { getAuthContext } from "@/lib/supabase/server";
import type { ConversationRecord, ConversationStore } from "@/lib/server/store";
import { HISTORY_WINDOW } from "@/lib/server/store";
import {
  buildSessionContext,
  defaultSpeechRate,
  feedbackLanguage,
  PROMPT_VERSION,
  type SessionContextInput,
} from "@/lib/tutor/prompt";
import { encodeEvent, redactPartial, type EngineName, type TutorStreamEvent } from "@/lib/tutor/protocol";
import { finalizeTurn, repairNote } from "@/lib/tutor/pipeline";
import {
  claudeConfigured, describeClaudeError, noteClaudeFailure, noteClaudeSuccess, recentClaudeFailure,
  runClaudeTurn, TutorRefusalError, TUTOR_MODEL,
} from "@/lib/tutor/engine-claude";

/** Fallo del motor con explicación para quien administra la plataforma. */
class TutorEngineError extends Error {}
import { runDemoTurn, streamDemoTurn } from "@/lib/tutor/engine-demo";
import { CefrLevel, TargetLanguage, type TutorTurn } from "@/lib/tutor/schema";
import { scenarioBySlug } from "@/lib/roleplay/scenarios";
import { sessionFor } from "@/lib/roleplay/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RequestSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("start"),
    language: TargetLanguage,
    level: CefrLevel,
    variant: z.string().regex(/^[a-z]{2}-[A-Z]{2}$/),
    nativeLanguage: z.string().regex(/^[a-z]{2,3}$/),
    scenario: z.string().refine((slug) => scenarioBySlug(slug) !== null, "Escenario desconocido").optional(),
  }),
  z.object({
    kind: z.literal("message"),
    conversationId: z.string().uuid(),
    text: z.string().trim().min(1).max(2000),
    modality: z.enum(["text", "voice"]),
    sttConfidence: z.number().min(0).max(1).optional(),
  }),
  z.object({ kind: z.literal("reveal"), conversationId: z.string().uuid() }),
]);

const LANGUAGE_NAMES: Record<string, string> = {
  es: "español", en: "English", fr: "français", zh: "中文", pt: "português", de: "Deutsch", it: "italiano",
};

const MAX_REGENERATIONS = 1;

export async function POST(req: Request) {
  const body = RequestSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Petición no válida" }, { status: 400 });

  const auth = await getAuthContext();
  if (!auth.ok) return Response.json({ error: "Inicia sesión para hablar con Lía" }, { status: 401 });
  const { store, userId } = auth;
  const engine: EngineName = claudeConfigured() ? "claude" : "demo";

  let conv: ConversationRecord | null;
  let learnerText = "";
  let sessionStart = false;
  let requestedAnswer = false;
  let modality: "text" | "voice" = "text";
  let sttConfidence: number | undefined;
  const r = body.data;

  if (r.kind === "start") {
    conv = await store.create({ userId, language: r.language, variant: r.variant, level: r.level, nativeLanguage: r.nativeLanguage, scenario: r.scenario ?? null });
    sessionStart = true;
  } else {
    conv = await store.get(r.conversationId, userId);
    if (!conv) return Response.json({ error: "Conversación no encontrada" }, { status: 404 });
    if (r.kind === "message") {
      learnerText = r.text;
      modality = r.modality;
      sttConfidence = r.sttConfidence;
    } else {
      if (!conv.state.pending.length || !conv.lastLearnerText) {
        return Response.json({ error: "No hay ninguna corrección pendiente" }, { status: 409 });
      }
      learnerText = conv.lastLearnerText;
      requestedAnswer = true;
    }
  }
  const conversation = conv;

  // Si el estudiante sale de la página a mitad de turno, el flujo se cierra: el turno
  // sigue (para guardarse en la conversación) pero ya no se envía nada.
  let open = true;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const enc = new TextEncoder();
      const send = (e: TutorStreamEvent) => {
        if (!open) return;
        try {
          controller.enqueue(enc.encode(encodeEvent(e)));
        } catch {
          open = false;
        }
      };
      try {
        await runTurn({ conv: conversation, store, engine, learnerText, sessionStart, requestedAnswer, modality, sttConfidence, send, signal: req.signal });
      } catch (err) {
        console.error("[tutor]", err);
        send({
          type: "error",
          message:
            err instanceof TutorRefusalError
              ? "Lía no puede responder a ese mensaje. Probemos con otro tema."
              : "Lía no ha podido responder. Inténtalo de nuevo en un momento.",
          detail: err instanceof TutorRefusalError ? undefined : err instanceof Error ? err.message : String(err),
        });
      } finally {
        if (open) {
          try { controller.close(); } catch {}
        }
      }
    },
    cancel() {
      open = false;
    },
  });

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" },
  });
}

interface TurnArgs {
  conv: ConversationRecord;
  store: ConversationStore;
  engine: EngineName;
  learnerText: string;
  sessionStart: boolean;
  requestedAnswer: boolean;
  modality: "text" | "voice";
  sttConfidence?: number;
  send: (e: TutorStreamEvent) => void;
  signal: AbortSignal;
}

async function runTurn(a: TurnArgs) {
  const { conv, store } = a;
  const isNewMessage = !a.sessionStart && !a.requestedAnswer;
  const attempt = conv.state.pending.length ? conv.state.nextAttempt : 1;

  // Historial ANTES de añadir el mensaje actual (el actual va dentro del contexto).
  const history = toAnthropicHistory(conv);

  let learnerMessageId: string | null = null;
  if (isNewMessage) {
    learnerMessageId = await store.appendLearner(conv, {
      text: a.learnerText, modality: a.modality, sttConfidence: a.sttConfidence, attempt,
    });
  }

  const extras = await store.extras(conv, a.learnerText);
  const input: SessionContextInput = {
    learner: {
      nativeLanguage: conv.nativeLanguage,
      nativeLanguageName: LANGUAGE_NAMES[conv.nativeLanguage] ?? conv.nativeLanguage,
      targetLanguage: conv.language,
      targetVariant: conv.variant,
      level: conv.level,
      zhScript: conv.settings.zhScript,
      correctionIntensity: conv.settings.correctionIntensity,
      feedbackLanguageMode: conv.settings.feedbackLanguageMode,
      speechRateOverride: conv.settings.speechRateOverride,
      displayName: conv.settings.displayName,
    },
    session: sessionFor({ scenario: conv.scenario, nativeLanguage: conv.nativeLanguage, objectivesMet: conv.state.objectivesMet, tutorTurns: conv.tutorTurns }),
    retry: {
      pendingErrorIds: conv.state.pending.map((p) => p.id),
      pendingErrors: conv.state.pending,
      attemptNumber: attempt,
      learnerRequestedAnswer: a.requestedAnswer,
    },
    message: { text: a.learnerText, modality: a.modality, sttConfidence: a.sttConfidence, sessionStart: a.sessionStart },
    grammarCatalog: extras.grammarCatalog,
    canDoTargets: extras.canDoTargets,
    knownErrorPatterns: extras.knownErrorPatterns,
    learnerMemory: conv.memory,
    lexiconHints: extras.lexiconHints,
  };
  const { block, control } = buildSessionContext(input);
  const speechRate = conv.settings.speechRateOverride ?? defaultSpeechRate(conv.level);

  // Si Claude falló hace poco por un problema de infraestructura, este turno lo sirve la demo.
  let engine: EngineName = a.engine;
  const recent = engine === "claude" ? recentClaudeFailure() : null;
  if (recent) engine = "demo";

  a.send({
    type: "meta",
    engine,
    control,
    learnerMessageId,
    conversation: {
      conversationId: conv.id,
      language: conv.language,
      variant: conv.variant,
      level: conv.level,
      nativeLanguage: conv.nativeLanguage,
      feedbackLanguage: feedbackLanguage(input.learner),
    },
  });
  if (recent) {
    a.send({ type: "notice", engine: "demo", message: "La tutora IA no está disponible; este turno lo responde el modo demostración.", detail: recent.detail });
  }

  const validation = {
    learnerMessage: a.learnerText,
    targetLanguage: conv.language,
    control,
    speechRate,
    grammarCodes: new Set(extras.grammarCatalog.map((g) => g.code)),
    canDoCodes: new Set(extras.canDoTargets.map((c) => c.code)),
    scenarioObjectiveIds: new Set((input.session.scenario?.objectives ?? []).map((o) => o.id)),
  };

  let errors: string[] = [];
  for (let attemptGen = 0; attemptGen <= MAX_REGENERATIONS; attemptGen++) {
    if (attemptGen > 0) a.send({ type: "reset", reason: "Reformulando la respuesta…" });

    let raw: unknown;
    let telemetry = { model: "demo", promptVersion: PROMPT_VERSION } as {
      model: string; promptVersion: string; inputTokens?: number; outputTokens?: number; firstTokenMs?: number | null;
    };
    let claudeRes: Awaited<ReturnType<typeof runClaudeTurn>> | null = null;
    if (engine === "claude") {
      let sentPartial = false;
      try {
        claudeRes = await runClaudeTurn({
          history,
          contextBlock: block,
          repairNote: attemptGen > 0 ? repairNote(errors) : undefined,
          onPartial: (turn) => {
            sentPartial = true;
            a.send({ type: "partial", turn: redactPartial(turn) });
          },
          signal: a.signal,
        });
        noteClaudeSuccess();
      } catch (err) {
        if (err instanceof TutorRefusalError || a.signal.aborted) throw err;
        const failure = describeClaudeError(err);
        console.error(`[tutor] Claude falló (${failure.code}): ${failure.detail}`, err);
        if (!failure.canFallback) throw new TutorEngineError(failure.detail);
        noteClaudeFailure(failure);
        if (sentPartial) a.send({ type: "reset", reason: "Cambiando al modo demostración…" });
        a.send({ type: "notice", engine: "demo", message: "La tutora IA no está disponible; este turno lo responde el modo demostración.", detail: failure.detail });
        engine = "demo";
      }
    }
    if (claudeRes) {
      raw = claudeRes.raw;
      telemetry = { model: claudeRes.model || TUTOR_MODEL, promptVersion: PROMPT_VERSION, inputTokens: claudeRes.inputTokens, outputTokens: claudeRes.outputTokens, firstTokenMs: claudeRes.firstTokenMs };
    } else {
      const turn: TutorTurn = runDemoTurn({ input, control, speechRate, tutorTurnsSoFar: Math.max(0, conv.tutorTurns - 1) });
      for await (const partial of streamDemoTurn(turn)) a.send({ type: "partial", turn: redactPartial(partial) });
      raw = turn;
    }

    const result = finalizeTurn(raw, conv.state, { ...validation, lenient: attemptGen === MAX_REGENERATIONS });
    if (result.ok) {
      if (result.warnings.length) console.info("[tutor] avisos del validador:", result.warnings);
      const tutorMessageId = await store.appendTutor(conv, result.turn, result.state, telemetry);
      a.send({ type: "final", turn: result.turn, tutorMessageId, warnings: result.warnings });
      return;
    }
    errors = result.errors;
    console.warn("[tutor] salida rechazada:", errors);
  }
  throw new Error(`Salida del tutor inválida tras regenerar: ${errors.join("; ")}`);
}

function toAnthropicHistory(conv: ConversationRecord): Anthropic.Beta.BetaMessageParam[] {
  const entries = conv.history.slice(-HISTORY_WINDOW);
  const out: Anthropic.Beta.BetaMessageParam[] = [];
  for (const e of entries) {
    out.push({ role: e.role === "learner" ? "user" : "assistant", content: e.text || "…" });
  }
  // La API exige que la conversación empiece con un mensaje del usuario.
  if (out[0]?.role === "assistant") out.unshift({ role: "user", content: "(Comienza la sesión.)" });
  return out;
}
