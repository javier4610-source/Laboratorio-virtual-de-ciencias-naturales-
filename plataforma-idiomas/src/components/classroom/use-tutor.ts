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

/** Versión estática (GitHub Pages): no hay /api, Lía corre en el navegador. */
export const STATIC_SITE = process.env.NEXT_PUBLIC_STATIC === "1";

async function* tutorEvents(request: TutorRequest, signal: AbortSignal): AsyncGenerator<TutorStreamEvent> {
  if (STATIC_SITE) {
    const { runLocalTutor } = await import("@/lib/tutor/local-tutor");
    yield* runLocalTutor(request, signal);
    return;
  }
  const res = await fetch("/api/tutor", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
  if (res.status === 401) {
    window.location.href = "/login";
    return;
  }
  if (!res.ok || !res.body) {
    const msg = ((await res.json().catch(() => ({}))) as { error?: string }).error;
    throw new Error(msg ?? "Lía no está disponible ahora mismo.");
  }
  yield* readEvents(res.body);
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
