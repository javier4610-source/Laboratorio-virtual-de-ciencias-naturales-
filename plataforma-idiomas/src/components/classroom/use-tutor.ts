"use client";
/**
 * Estado de la conversación en el aula: envía turnos a /api/tutor y consume el
 * streaming NDJSON. Las correcciones solo se muestran a partir del evento «final»
 * (validado en el servidor); los parciales ya llegan sin ellas.
 */
import { useCallback, useRef, useState } from "react";
import type { DetectedError, TutorTurn } from "@/lib/tutor/schema";
import type { TurnControl } from "@/lib/tutor/prompt";
import {
  readEvents,
  type ConversationInfo,
  type DeepPartial,
  type EngineName,
  type TutorRequest,
  type TutorStreamEvent,
} from "@/lib/tutor/protocol";

export interface LearnerItem {
  kind: "learner";
  id: string;
  text: string;
  modality: "text" | "voice";
  /** Errores detectados por Lía en ESTE mensaje (tras el turno final). */
  errors: DetectedError[];
}

export interface TutorItem {
  kind: "tutor";
  id: string;
  status: "streaming" | "final" | "error";
  partial: DeepPartial<TutorTurn>;
  turn: TutorTurn | null;
  error?: string;
  /** Causa técnica (para quien administra la plataforma). */
  errorDetail?: string;
  isReveal: boolean;
}

export type ChatItem = LearnerItem | TutorItem;

export interface SessionStats {
  turns: number;
  errorsAddressed: number;
  errorsResolved: number;
}

/** Versión estática (GitHub Pages): no hay /api propia. */
export const STATIC_SITE = process.env.NEXT_PUBLIC_STATIC === "1";
/**
 * Servidor con la IA real para la versión estática (p. ej. https://academia-lia.onrender.com).
 * Sin él, o si no responde, Lía corre en el navegador en modo demostración.
 */
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
/** Un servidor gratuito dormido tarda en despertar: margen amplio para el primer turno. */
const START_TIMEOUT_MS = 90_000;
/** En qué motor vive cada conversación de la versión estática. */
const conversationBackend = new Map<string, "remote" | "local">();

/** Despierta el servidor de IA en cuanto se abre la página (los gratuitos se duermen). */
export function warmUpTutorServer() {
  if (STATIC_SITE && API_URL) fetch(`${API_URL}/api/estado`, { cache: "no-store" }).catch(() => {});
}

async function* serverEvents(url: string, request: TutorRequest, signal: AbortSignal): AsyncGenerator<TutorStreamEvent> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
  if (res.status === 401 && !STATIC_SITE) {
    window.location.href = "/login";
    return;
  }
  if (!res.ok || !res.body) {
    const msg = ((await res.json().catch(() => ({}))) as { error?: string }).error;
    throw Object.assign(new Error(msg ?? "Lía no está disponible ahora mismo."), { status: res.status });
  }
  yield* readEvents(res.body);
}

async function* localEvents(request: TutorRequest, signal: AbortSignal): AsyncGenerator<TutorStreamEvent> {
  const { runLocalTutor } = await import("@/lib/tutor/local-tutor");
  for await (const ev of runLocalTutor(request, signal)) {
    if (ev.type === "meta") conversationBackend.set(ev.conversation.conversationId, "local");
    yield ev;
  }
}

async function* tutorEvents(request: TutorRequest, signal: AbortSignal): AsyncGenerator<TutorStreamEvent> {
  if (!STATIC_SITE) {
    yield* serverEvents("/api/tutor", request, signal);
    return;
  }
  const backend = request.kind === "start" ? (API_URL ? "remote" : "local") : (conversationBackend.get(request.conversationId) ?? "local");
  if (backend === "local") {
    yield* localEvents(request, signal);
    return;
  }
  if (request.kind !== "start") {
    yield* serverEvents(`${API_URL}/api/tutor`, request, signal);
    return;
  }
  // Inicio: si el servidor de IA no contesta (dormido, caído, sin red), la sesión sigue en el navegador.
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), START_TIMEOUT_MS);
  signal.addEventListener("abort", () => timeout.abort(), { once: true });
  let started = false;
  try {
    for await (const ev of serverEvents(`${API_URL}/api/tutor`, request, timeout.signal)) {
      if (ev.type === "meta") {
        started = true;
        clearTimeout(timer);
        conversationBackend.set(ev.conversation.conversationId, "remote");
      }
      yield ev;
    }
  } catch (err) {
    if (started || signal.aborted) throw err;
    const limited = (err as { status?: number }).status === 429;
    yield {
      type: "notice",
      engine: "demo",
      message: limited ? (err as Error).message : "La tutora IA no está disponible ahora mismo; esta sesión la responde el modo demostración.",
    };
    yield* localEvents(request, signal);
  } finally {
    clearTimeout(timer);
  }
}

let localId = 0;
const nextId = (p: string) => `${p}-${Date.now().toString(36)}-${(localId++).toString(36)}`;

export function useTutor({ onFinal }: { onFinal?: (turn: TutorTurn, item: TutorItem) => void } = {}) {
  const [items, setItems] = useState<ChatItem[]>([]);
  const [conversation, setConversation] = useState<ConversationInfo | null>(null);
  const [engine, setEngine] = useState<EngineName | null>(null);
  const [control, setControl] = useState<TurnControl | null>(null);
  /** Aviso del servidor (p. ej. la IA no está disponible y responde la demo). */
  const [serverNotice, setServerNotice] = useState<{ message: string; detail?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState<SessionStats>({ turns: 0, errorsAddressed: 0, errorsResolved: 0 });
  const abortRef = useRef<AbortController | null>(null);
  const convRef = useRef<ConversationInfo | null>(null);

  const patchTutor = (id: string, patch: Partial<TutorItem>) =>
    setItems((prev) => prev.map((it) => (it.kind === "tutor" && it.id === id ? { ...it, ...patch } : it)));

  const run = useCallback(
    async (request: TutorRequest, opts: { learnerItemId?: string; isReveal?: boolean } = {}) => {
      abortRef.current?.abort();
      const abort = new AbortController();
      abortRef.current = abort;
      const tutorId = nextId("t");
      const tutorItem: TutorItem = { kind: "tutor", id: tutorId, status: "streaming", partial: {}, turn: null, isReveal: !!opts.isReveal };
      setItems((prev) => [...prev, tutorItem]);
      setBusy(true);

      try {
        for await (const ev of tutorEvents(request, abort.signal)) {
          switch (ev.type) {
            case "meta":
              convRef.current = ev.conversation;
              setConversation(ev.conversation);
              setEngine(ev.engine);
              setControl(ev.control);
              if (ev.engine === "claude") setServerNotice(null);
              break;
            case "notice":
              setEngine(ev.engine);
              setServerNotice({ message: ev.message, detail: ev.detail });
              break;
            case "partial":
              patchTutor(tutorId, { partial: ev.turn });
              break;
            case "reset":
              patchTutor(tutorId, { partial: {} });
              break;
            case "final": {
              const turn = ev.turn;
              const final: TutorItem = { ...tutorItem, status: "final", partial: turn as DeepPartial<TutorTurn>, turn };
              setItems((prev) => {
                // Las marcas de error van sobre el último mensaje del estudiante (el evaluado).
                let lastLearner = -1;
                prev.forEach((it, i) => it.kind === "learner" && (lastLearner = i));
                return prev.map((it, i) => {
                  if (it.kind === "tutor" && it.id === tutorId) return final;
                  if (i === lastLearner && it.kind === "learner" && turn.feedback && !opts.isReveal) {
                    return { ...it, errors: turn.feedback.errors };
                  }
                  return it;
                });
              });
              setStats((s) => ({
                turns: s.turns + 1,
                errorsAddressed: s.errorsAddressed + (opts.isReveal ? 0 : (turn.feedback?.errors.filter((e) => e.addressed).length ?? 0)),
                errorsResolved: s.errorsResolved + (turn.learner_input.is_retry_successful ? 1 : 0),
              }));
              onFinal?.(turn, final);
              break;
            }
            case "error":
              patchTutor(tutorId, { status: "error", error: ev.message, errorDetail: ev.detail });
              break;
          }
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        patchTutor(tutorId, { status: "error", error: err instanceof Error ? err.message : "Error de conexión" });
      } finally {
        if (abortRef.current === abort) setBusy(false);
      }
    },
    [onFinal],
  );

  const start = useCallback(
    (cfg: { language: ConversationInfo["language"]; level: ConversationInfo["level"]; variant: string; nativeLanguage: string; scenario?: string }) => {
      setItems([]);
      setControl(null);
      setStats({ turns: 0, errorsAddressed: 0, errorsResolved: 0 });
      return run({ kind: "start", ...cfg });
    },
    [run],
  );

  const send = useCallback(
    (text: string, modality: "text" | "voice" = "text", sttConfidence?: number) => {
      const conv = convRef.current;
      if (!conv || !text.trim()) return;
      const learner: LearnerItem = { kind: "learner", id: nextId("l"), text: text.trim(), modality, errors: [] };
      setItems((prev) => [...prev, learner]);
      return run({ kind: "message", conversationId: conv.conversationId, text: text.trim(), modality, sttConfidence }, { learnerItemId: learner.id });
    },
    [run],
  );

  const reveal = useCallback(() => {
    const conv = convRef.current;
    if (!conv) return;
    return run({ kind: "reveal", conversationId: conv.conversationId }, { isReveal: true });
  }, [run]);

  const lastTutor = [...items].reverse().find((i): i is TutorItem => i.kind === "tutor");
  const awaitingRetry = lastTutor?.turn?.pedagogy.next_action === "await_retry";
  const lastLearnerText = [...items].reverse().find((i): i is LearnerItem => i.kind === "learner")?.text ?? "";

  return { items, conversation, engine, control, serverNotice, dismissNotice: () => setServerNotice(null), busy, stats, awaitingRetry, lastLearnerText, start, send, reveal };
}
