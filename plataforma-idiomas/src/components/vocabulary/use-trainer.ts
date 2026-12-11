"use client";
/**
 * Estado del entrenador: carga la cola (Supabase o local), lleva la sesión
 * (orden, pasos de aprendizaje, resumen) y envía cada calificación.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";
import { LocalSrsStore } from "@/lib/srs/local-store";
import { afterReview, nextCard, remaining, startSession, type SessionState } from "@/lib/srs/session";
import { demoWords, ensureBigDeck } from "@/lib/srs/demo-deck";
import type { DeckStats, Grade, QueueResponse, ReviewResult, SchedulerParams, TrainerCard, WordContent } from "@/lib/srs/types";

export type TrainerMode = "local" | "cuenta";

interface Backend {
  load(language: TargetLanguage, level: CefrLevel, explainIn: string): Promise<QueueResponse & { added?: number }>;
  review(language: TargetLanguage, card: TrainerCard, grade: Grade, durationMs: number): Promise<ReviewResult>;
}

function localBackend(): Backend {
  const store = new LocalSrsStore(window.localStorage);
  return {
    load: async (language, level, explainIn) => {
      await ensureBigDeck(language);
      return store.load(language, explainIn, new Date(), level);
    },
    review: async (language, card, grade) => {
      await ensureBigDeck(language);
      return store.review(language, card, grade);
    },
  };
}

async function json<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error ?? `Error ${res.status}`);
  return body as T;
}

const remoteBackend: Backend = {
  load: async (language, level, explainIn) =>
    json(await fetch(`/api/vocabulario?lang=${language}&nivel=${level}&explicar=${explainIn}`, { cache: "no-store" })),
  review: async (_language, card, grade, durationMs) => {
    const r = await json<{ memory: TrainerCard["memory"]; unlocked: number }>(
      await fetch("/api/vocabulario/repaso", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cardId: card.id, grade, expectedLastReview: card.memory.lastReview, durationMs }),
      }),
    );
    return { card: { ...card, memory: r.memory }, unlocked: r.unlocked };
  },
};

export type Phase = "loading" | "overview" | "studying" | "done" | "error";

export interface Summary {
  reviewed: number;
  again: number;
  unlocked: number;
  ms: number;
}

export function useTrainer({ mode, language, level, explainIn }: { mode: TrainerMode; language: TargetLanguage; level: CefrLevel; explainIn: string }) {
  const backend = useMemo<Backend | null>(() => (typeof window === "undefined" ? null : mode === "cuenta" ? remoteBackend : localBackend()), [mode]);
  const [phase, setPhase] = useState<Phase>("loading");
  const [error, setError] = useState<string | null>(null);
  const [queue, setQueue] = useState<TrainerCard[]>([]);
  const [stats, setStats] = useState<DeckStats | null>(null);
  const [params, setParams] = useState<SchedulerParams | null>(null);
  const [session, setSession] = useState<SessionState | null>(null);
  const [current, setCurrent] = useState<TrainerCard | null>(null);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<Summary>({ reviewed: 0, again: 0, unlocked: 0, ms: 0 });
  const [notice, setNotice] = useState<string | null>(null);
  const shownAt = useRef(0);
  const startedAt = useRef(0);
  const loadSeq = useRef(0);

  const load = useCallback(async () => {
    if (!backend) return;
    const seq = ++loadSeq.current;
    setPhase("loading");
    setError(null);
    try {
      const r = await backend.load(language, level, explainIn);
      if (seq !== loadSeq.current) return;
      setQueue(r.cards);
      setStats(r.stats);
      setParams(r.params);
      setNotice(r.added ? `Se añadieron ${r.added} palabras nuevas de tu nivel desde el banco léxico.` : null);
      setPhase("overview");
    } catch (e) {
      if (seq !== loadSeq.current) return;
      setError(e instanceof Error ? e.message : String(e));
      setPhase("error");
    }
  }, [backend, language, level, explainIn]);

  useEffect(() => {
    void load();
  }, [load]);

  const advance = useCallback((s: SessionState) => {
    const next = nextCard(s, new Date());
    if (!next) {
      setSession(s);
      setCurrent(null);
      setSummary((prev) => ({ ...prev, ms: Date.now() - startedAt.current }));
      setPhase("done");
      return;
    }
    setSession(next.state);
    setCurrent(next.card);
    shownAt.current = Date.now();
  }, []);

  const start = useCallback(() => {
    startedAt.current = Date.now();
    setSummary({ reviewed: 0, again: 0, unlocked: 0, ms: 0 });
    setPhase("studying");
    advance(startSession(queue));
  }, [queue, advance]);

  const grade = useCallback(
    async (g: Grade) => {
      if (!backend || !current || !session || busy) return;
      setBusy(true);
      setError(null);
      try {
        const r = await backend.review(language, current, g, Date.now() - shownAt.current);
        setSummary((prev) => ({ ...prev, reviewed: prev.reviewed + 1, again: prev.again + (g === 1 ? 1 : 0), unlocked: prev.unlocked + r.unlocked }));
        advance(afterReview(session, r.card, g, new Date()));
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setBusy(false);
      }
    },
    [backend, current, session, busy, language, advance],
  );

  /** Palabras para los distractores de la tarjeta de escucha. */
  const pool = useMemo<WordContent[]>(() => {
    const seen = new Map<string, WordContent>();
    for (const c of queue) seen.set(c.word.senseId, c.word);
    for (const w of demoWords(language, explainIn)) if (seen.size < 40) seen.set(w.senseId, w);
    return [...seen.values()];
  }, [queue, language, explainIn]);

  return {
    phase, error, stats, params, queue, current, busy, summary, notice, pool,
    remaining: session ? remaining(session) : queue.length,
    load, start, grade,
    finish: () => { setSummary((prev) => ({ ...prev, ms: Date.now() - startedAt.current })); setPhase("done"); },
  };
}
