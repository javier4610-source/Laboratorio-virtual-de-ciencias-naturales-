"use client";
/**
 * Audio de los diálogos de las clases: lee las líneas una tras otra con la voz de cada personaje y
 * resalta la que suena. Si la línea tiene audio pregenerado con voz neuronal (natural), suena ese
 * archivo; si no, o si falla, la voz del sistema (Web Speech API). Sin voces disponibles, el resaltado
 * avanza igualmente con una duración estimada (lectura guiada).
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

const BASE = process.env.NEXT_PUBLIC_STATIC === "1" ? (process.env.NEXT_PUBLIC_BASE_PATH ?? "") : "";
export const audioUrl = (file: string) => `${BASE}/audio/${file}`;

export function useDialogue(variant: string) {
  const [state, setState] = useState<DialogueState>(IDLE);
  const gen = useRef(0);
  const player = useRef<HTMLAudioElement | null>(null);

  const stop = useCallback(() => {
    gen.current++;
    if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
    player.current?.pause();
    setState(IDLE);
  }, []);

  /** Reproduce un archivo; true si sonó entero (false si no se pudo: se recurre a la voz del sistema). */
  const playFile = useCallback(async (g: number, file: string, rate: number): Promise<boolean> => {
    if (typeof Audio === "undefined") return false;
    const a = (player.current ??= new Audio());
    a.src = audioUrl(file);
    a.playbackRate = rate;
    a.preservesPitch = true;
    return new Promise<boolean>((resolve) => {
      const done = (ok: boolean) => { a.onended = a.onerror = a.onpause = null; resolve(ok); };
      a.onended = () => done(true);
      a.onerror = () => done(false);
      // Al terminar también se dispara «pause» (antes que «ended»): solo cuenta la parada pedida con stop().
      a.onpause = () => { if (g !== gen.current) done(true); };
      if (g !== gen.current) return done(true);
      a.play().catch(() => done(false));
    });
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
        const ok = l.audio ? await playFile(g, l.audio, rate === 1 ? 1 : 0.8) : false;
        if (!ok && g === gen.current) await speakOne(g, l.text, r.voice, r.pitch, rate);
        if (g !== gen.current) return;
        await new Promise((res) => setTimeout(res, 250));
      }
      if (g === gen.current) setState(IDLE);
    },
    [stop, speakOne, playFile, variant],
  );

  /** Lee un texto suelto (ejercicios, expresiones) con una voz femenina; con `audio`, el archivo natural. */
  const say = useCallback(
    (key: string, text: string, rate: DialogueRate = 1, audio: string | null = null) =>
      play(key, [{ n: 0, speaker: "_", text, pinyin: null, ipa: null, translation: "", audio }], { _: "f" }, rate),
    [play],
  );

  return { state, play, say, stop };
}
