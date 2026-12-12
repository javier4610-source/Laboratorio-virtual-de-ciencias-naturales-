"use client";
/**
 * Audio de los diálogos de las clases: lee las líneas una tras otra con la voz de cada personaje
 * (Web Speech API) y resalta la que suena. Sin voces disponibles, el resaltado avanza igualmente
 * con una duración estimada (lectura guiada).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { LessonLine, Voice } from "@/lib/course/lessons";
import { castVoices } from "./dialogue";
import { loadVoices } from "./use-speech";

export type DialogueRate = 0.75 | 1;

export interface DialogueState {
  /** Clave de lo que suena (diálogo entero, una línea, un ejercicio…). */
  key: string | null;
  /** Número de la línea que suena (1…) o null. */
  line: number | null;
}

const IDLE: DialogueState = { key: null, line: null };

export function useDialogue(variant: string) {
  const [state, setState] = useState<DialogueState>(IDLE);
  const gen = useRef(0);

  const stop = useCallback(() => {
    gen.current++;
    if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
    setState(IDLE);
  }, []);
  useEffect(() => stop, [stop]);

  const speakOne = useCallback(
    async (g: number, text: string, voice: SpeechSynthesisVoice | null, pitch: number, rate: number) => {
      const hasTts = typeof window !== "undefined" && "speechSynthesis" in window && !!voice;
      if (!hasTts) {
        const ms = Math.max(900, text.length * 65) / rate;
        await new Promise((r) => setTimeout(r, ms));
        return;
      }
      await new Promise<void>((resolve) => {
        const u = new SpeechSynthesisUtterance(text);
        u.voice = voice;
        u.lang = voice?.lang ?? variant;
        u.pitch = pitch;
        u.rate = rate * 0.95;
        u.onend = () => resolve();
        u.onerror = () => resolve();
        if (g !== gen.current) return resolve();
        speechSynthesis.speak(u);
      });
    },
    [variant],
  );

  /** Lee las líneas en orden con la voz de cada personaje. */
  const play = useCallback(
    async (key: string, lines: LessonLine[], cast: Record<string, Voice>, rate: DialogueRate = 1) => {
      stop();
      const g = gen.current;
      const voices = await loadVoices();
      const roles = castVoices(voices, variant, cast);
      for (const l of lines) {
        if (g !== gen.current) return;
        setState({ key, line: l.n });
        const r = roles[l.speaker] ?? { voice: null, pitch: 1 };
        await speakOne(g, l.text, r.voice, r.pitch, rate);
        if (g !== gen.current) return;
        await new Promise((res) => setTimeout(res, 250));
      }
      if (g === gen.current) setState(IDLE);
    },
    [stop, speakOne, variant],
  );

  /** Lee un texto suelto (ejercicios) con una voz femenina. */
  const say = useCallback(
    (key: string, text: string, rate: DialogueRate = 1) =>
      play(key, [{ n: 0, speaker: "_", text, pinyin: null, ipa: null, translation: "" }], { _: "f" }, rate),
    [play],
  );

  return { state, play, say, stop };
}
