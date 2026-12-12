"use client";
/** Progreso del curso en este navegador: módulos completados y último módulo abierto, por idioma. */
import { useCallback, useEffect, useState } from "react";
import type { TargetLanguage } from "@/lib/tutor/schema";

export interface CourseProgress {
  done: string[];
  last: string | null;
  /** Mejor resultado de escucha por módulo (0–100). */
  listening: Record<string, number>;
}

const EMPTY: CourseProgress = { done: [], last: null, listening: {} };
const key = (l: TargetLanguage) => `curso:v1:${l}`;

function read(l: TargetLanguage): CourseProgress {
  try {
    const raw = localStorage.getItem(key(l));
    if (!raw) return EMPTY;
    const v = JSON.parse(raw) as Partial<CourseProgress>;
    return {
      done: Array.isArray(v.done) ? v.done.filter((x) => typeof x === "string") : [],
      last: typeof v.last === "string" ? v.last : null,
      listening: v.listening && typeof v.listening === "object" ? v.listening : {},
    };
  } catch {
    return EMPTY;
  }
}

export function useCourseProgress(language: TargetLanguage) {
  const [progress, setProgress] = useState<CourseProgress>(EMPTY);
  useEffect(() => setProgress(read(language)), [language]);

  const update = useCallback(
    (fn: (p: CourseProgress) => CourseProgress) =>
      setProgress((prev) => {
        const next = fn(prev);
        try {
          localStorage.setItem(key(language), JSON.stringify(next));
        } catch {
          /* sin almacenamiento */
        }
        return next;
      }),
    [language],
  );

  const markDone = useCallback((id: string) => update((p) => (p.done.includes(id) ? p : { ...p, done: [...p.done, id] })), [update]);
  const setLast = useCallback((id: string) => update((p) => (p.last === id ? p : { ...p, last: id })), [update]);
  const setListening = useCallback(
    (id: string, score: number) => update((p) => ({ ...p, listening: { ...p.listening, [id]: Math.max(score, p.listening[id] ?? 0) } })),
    [update],
  );
  return { progress, markDone, setLast, setListening };
}
