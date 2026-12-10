/**
 * Lía sin servidor: el mismo turno de demostración que sirve /api/tutor, pero ejecutado en
 * el navegador con la conversación en memoria. Lo usa la versión estática (GitHub Pages),
 * que no tiene API. Emite los mismos eventos que el flujo NDJSON del servidor.
 */
import { MemoryStore, type ConversationStore } from "@/lib/server/store";
import { scenarioBySlug } from "@/lib/roleplay/scenarios";
import { buildSessionContext, defaultSpeechRate, feedbackLanguage } from "./prompt";
import { runDemoTurn, streamDemoTurn } from "./engine-demo";
import { finalizeTurn } from "./pipeline";
import { redactPartial, type TutorRequest, type TutorStreamEvent } from "./protocol";
import { buildTurnInput, currentAttempt } from "./turn-input";

const store: ConversationStore = new MemoryStore();

export async function* runLocalTutor(request: TutorRequest, signal?: AbortSignal): AsyncGenerator<TutorStreamEvent> {
  let learnerText = "";
  let sessionStart = false;
  let requestedAnswer = false;
  let modality: "text" | "voice" = "text";
  let sttConfidence: number | undefined;

  let conv;
  if (request.kind === "start") {
    if (request.scenario && !scenarioBySlug(request.scenario)) throw new Error("Escenario desconocido");
    conv = await store.create({
      userId: null, language: request.language, variant: request.variant, level: request.level,
      nativeLanguage: request.nativeLanguage, scenario: request.scenario ?? null,
    });
    sessionStart = true;
  } else {
    conv = await store.get(request.conversationId, null);
    if (!conv) throw new Error("Conversación no encontrada. Empieza una nueva.");
    if (request.kind === "message") {
      learnerText = request.text.trim().slice(0, 2000);
      modality = request.modality;
      sttConfidence = request.sttConfidence;
    } else {
      if (!conv.state.pending.length || !conv.lastLearnerText) throw new Error("No hay ninguna corrección pendiente");
      learnerText = conv.lastLearnerText;
      requestedAnswer = true;
    }
  }

  let learnerMessageId: string | null = null;
  if (!sessionStart && !requestedAnswer) {
    learnerMessageId = await store.appendLearner(conv, { text: learnerText, modality, sttConfidence, attempt: currentAttempt(conv) });
  }

  const extras = await store.extras(conv, learnerText);
  const input = buildTurnInput(conv, extras, { learnerText, sessionStart, requestedAnswer, modality, sttConfidence });
  const { control } = buildSessionContext(input);
  const speechRate = conv.settings.speechRateOverride ?? defaultSpeechRate(conv.level);

  yield {
    type: "meta",
    engine: "demo",
    control,
    learnerMessageId,
    conversation: {
      conversationId: conv.id, language: conv.language, variant: conv.variant, level: conv.level,
      nativeLanguage: conv.nativeLanguage, feedbackLanguage: feedbackLanguage(input.learner),
    },
  };

  const turn = runDemoTurn({ input, control, speechRate, tutorTurnsSoFar: Math.max(0, conv.tutorTurns - 1) });
  for await (const partial of streamDemoTurn(turn)) {
    if (signal?.aborted) return;
    yield { type: "partial", turn: redactPartial(partial) };
  }

  const result = finalizeTurn(turn, conv.state, {
    learnerMessage: learnerText,
    targetLanguage: conv.language,
    control,
    speechRate,
    grammarCodes: new Set(extras.grammarCatalog.map((g) => g.code)),
    canDoCodes: new Set(extras.canDoTargets.map((c) => c.code)),
    scenarioObjectiveIds: new Set((input.session.scenario?.objectives ?? []).map((o) => o.id)),
    lenient: true,
  });
  if (!result.ok) throw new Error(`Respuesta de la demostración no válida: ${result.errors.join("; ")}`);
  const tutorMessageId = await store.appendTutor(conv, result.turn, result.state, { model: "demo", promptVersion: "local" });
  yield { type: "final", turn: result.turn, tutorMessageId, warnings: result.warnings };
}
