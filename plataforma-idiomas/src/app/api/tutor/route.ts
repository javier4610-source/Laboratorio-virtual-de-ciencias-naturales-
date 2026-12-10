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
import { claudeConfigured, runClaudeTurn, TutorRefusalError, TUTOR_MODEL } from "@/lib/tutor/engine-claude";
import { runDemoTurn, streamDemoTurn } from "@/lib/tutor/engine-demo";
import { CefrLevel, TargetLanguage, type TutorTurn } from "@/lib/tutor/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RequestSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("start"),
    language: TargetLanguage,
    level: CefrLevel,
    variant: z.string().regex(/^[a-z]{2}-[A-Z]{2}$/),
    nativeLanguage: z.string().regex(/^[a-z]{2,3}$/),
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
    conv = await store.create({ userId, language: r.language, variant: r.variant, level: r.level, nativeLanguage: r.nativeLanguage });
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

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const enc = new TextEncoder();
      const send = (e: TutorStreamEvent) => controller.enqueue(enc.encode(encodeEvent(e)));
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
        });
      } finally {
        controller.close();
      }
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
    session: { mode: "free_talk" },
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

  a.send({
    type: "meta",
    engine: a.engine,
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

  const validation = {
    learnerMessage: a.learnerText,
    targetLanguage: conv.language,
    control,
    speechRate,
    grammarCodes: new Set(extras.grammarCatalog.map((g) => g.code)),
    canDoCodes: new Set(extras.canDoTargets.map((c) => c.code)),
    scenarioObjectiveIds: new Set<string>(),
  };

  let errors: string[] = [];
  for (let attemptGen = 0; attemptGen <= MAX_REGENERATIONS; attemptGen++) {
    if (attemptGen > 0) a.send({ type: "reset", reason: "Reformulando la respuesta…" });

    let raw: unknown;
    let telemetry = { model: "demo", promptVersion: PROMPT_VERSION } as {
      model: string; promptVersion: string; inputTokens?: number; outputTokens?: number; firstTokenMs?: number | null;
    };
    if (a.engine === "claude") {
      const res = await runClaudeTurn({
        history,
        contextBlock: block,
        repairNote: attemptGen > 0 ? repairNote(errors) : undefined,
        onPartial: (turn) => a.send({ type: "partial", turn: redactPartial(turn) }),
        signal: a.signal,
      });
      raw = res.raw;
      telemetry = { model: res.model || TUTOR_MODEL, promptVersion: PROMPT_VERSION, inputTokens: res.inputTokens, outputTokens: res.outputTokens, firstTokenMs: res.firstTokenMs };
    } else {
      const turn: TutorTurn = runDemoTurn({ input, control, speechRate, tutorTurnsSoFar: Math.max(0, conv.tutorTurns - 1) });
      for await (const partial of streamDemoTurn(turn)) a.send({ type: "partial", turn: redactPartial(partial) });
      raw = turn;
    }

    const result = finalizeTurn(raw, conv.state, validation);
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
