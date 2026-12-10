"use client";
/**
 * Reproducción de la voz de Lía con resaltado palabra a palabra.
 *
 * Cadena de proveedores (se baja de nivel automáticamente):
 *   1. neural  → /api/speech/synthesize (OpenAI TTS «nova»), tiempos estimados por sílabas
 *              sobre la duración real del audio.
 *   2. browser → Web Speech API con voz femenina del idioma; eventos «boundary» para el
 *              resaltado y, si el motor no los emite (habitual en chino), tiempos estimados.
 *   3. silent  → sin voz disponible: el resaltado avanza igualmente (lectura guiada).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Utterance } from "@/lib/tutor/schema";
import { estimateDurationMs, estimateTimings, tokenAt, tokenIndexForChar, tokenOffsets } from "./timing";

export type SpeechMode = "neural" | "browser" | "silent";
export type SpeechRate = 0.75 | 1 | 1.25;

export interface PlayRequest {
  key: string;
  utterances: Utterance[];
  variant: string; // BCP 47
  rate: SpeechRate;
}

export interface SpeechState {
  key: string | null;
  utterance: number;
  token: number;
  mode: SpeechMode | null;
}

const IDLE: SpeechState = { key: null, utterance: -1, token: -1, mode: null };

// Nombres de voces femeninas habituales en los motores del sistema (macOS, Windows, Chrome, Android).
const FEMALE_HINTS = /female|mujer|femme|女|samantha|ava|allison|susan|zira|aria|jenny|emma|amélie|amelie|audrey|aurélie|denise|hortense|julie|marie|monica|mónica|paulina|helena|laura|lucia|elvira|dalia|tingting|ting-ting|mei-jia|meijia|sin-ji|xiaoxiao|huihui|yaoyao|hanhan|google français|google español|google us english|google 普通话/i;

let neuralAvailable: boolean | null = null; // se descubre en la primera petición

async function voicesFor(variant: string): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  let voices = speechSynthesis.getVoices();
  if (!voices.length) {
    await new Promise<void>((resolve) => {
      const done = () => resolve();
      speechSynthesis.addEventListener("voiceschanged", done, { once: true });
      setTimeout(done, 600);
    });
    voices = speechSynthesis.getVoices();
  }
  const lang = variant.slice(0, 2).toLowerCase();
  const exact = voices.filter((v) => v.lang.replace("_", "-").toLowerCase() === variant.toLowerCase());
  const same = voices.filter((v) => v.lang.toLowerCase().startsWith(lang));
  const pool = exact.length ? exact : same;
  return [...pool].sort((a, b) => Number(FEMALE_HINTS.test(b.name)) - Number(FEMALE_HINTS.test(a.name)));
}

export function useSpeech({ serverTts }: { serverTts: boolean }) {
  const [state, setState] = useState<SpeechState>(IDLE);
  const generation = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const urlCache = useRef(new Map<string, string>());

  const clearRaf = () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  };

  const stop = useCallback(() => {
    generation.current++;
    clearRaf();
    audioRef.current?.pause();
    if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
    setState(IDLE);
  }, []);

  useEffect(() => stop, [stop]);

  /** Avanza el resaltado con un reloj (modo silencioso y respaldo sin «boundary»). */
  const runTimeline = useCallback(
    (gen: number, key: string, ui: number, u: Utterance, durationMs: number, mode: SpeechMode, startedAt = performance.now()) =>
      new Promise<void>((resolve) => {
        const timings = estimateTimings(u.tokens, durationMs);
        const tick = () => {
          if (gen !== generation.current) return resolve();
          const t = performance.now() - startedAt;
          if (t >= durationMs) return resolve();
          setState({ key, utterance: ui, token: tokenAt(timings, u.tokens, t), mode });
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      }),
    [],
  );

  const playNeural = useCallback(
    async (gen: number, req: PlayRequest, ui: number, u: Utterance): Promise<boolean> => {
      const cacheKey = `${u.text}|${req.rate}|${req.variant}`;
      let url = urlCache.current.get(cacheKey);
      if (!url) {
        const res = await fetch("/api/speech/synthesize", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text: u.text, lang: req.variant, rate: req.rate }),
        });
        if (res.status === 204) {
          neuralAvailable = false;
          return false;
        }
        if (!res.ok) return false;
        neuralAvailable = true;
        url = URL.createObjectURL(await res.blob());
        urlCache.current.set(cacheKey, url);
      }
      if (gen !== generation.current) return true;

      const audio = (audioRef.current ??= new Audio());
      audio.src = url;
      await new Promise<void>((resolve, reject) => {
        audio.onloadedmetadata = () => resolve();
        audio.onerror = () => reject(new Error("audio"));
      });
      const timings = estimateTimings(u.tokens, audio.duration * 1000);
      await audio.play();
      await new Promise<void>((resolve) => {
        audio.onended = () => resolve();
        audio.onpause = () => resolve();
        const tick = () => {
          if (gen !== generation.current) return resolve();
          setState({ key: req.key, utterance: ui, token: tokenAt(timings, u.tokens, audio.currentTime * 1000), mode: "neural" });
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      });
      clearRaf();
      return true;
    },
    [],
  );

  const playBrowser = useCallback(
    async (gen: number, req: PlayRequest, ui: number, u: Utterance): Promise<boolean> => {
      const voices = await voicesFor(req.variant);
      if (!voices.length) return false;
      const offsets = tokenOffsets(u.text, u.tokens);
      const estimated = estimateDurationMs(u.tokens, req.rate, req.variant.slice(0, 2));

      await new Promise<void>((resolve) => {
        const utter = new SpeechSynthesisUtterance(u.text);
        utter.lang = req.variant;
        utter.voice = voices[0];
        utter.rate = req.rate;
        utter.pitch = 1.05;
        let sawBoundary = false;
        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true;
          resolve();
        };
        utter.onboundary = (e) => {
          if (gen !== generation.current) return;
          sawBoundary = true;
          setState({ key: req.key, utterance: ui, token: tokenIndexForChar(offsets, u.tokens, e.charIndex), mode: "browser" });
        };
        utter.onstart = () => {
          const startedAt = performance.now();
          // Sin eventos «boundary» a tiempo: resaltado por reloj.
          setTimeout(() => {
            if (!sawBoundary && !finished && gen === generation.current) {
              void runTimeline(gen, req.key, ui, u, estimated, "browser", startedAt);
            }
          }, 450);
        };
        utter.onend = finish;
        utter.onerror = finish;
        setTimeout(finish, estimated * 2 + 4000); // algunos motores nunca emiten «end»
        speechSynthesis.speak(utter);
      });
      clearRaf();
      return true;
    },
    [runTimeline],
  );

  const play = useCallback(
    async (req: PlayRequest) => {
      stop();
      const gen = generation.current;
      for (let ui = 0; ui < req.utterances.length; ui++) {
        if (gen !== generation.current) return;
        const u = req.utterances[ui];
        setState({ key: req.key, utterance: ui, token: -1, mode: null });
        let done = false;
        if (serverTts && neuralAvailable !== false) {
          done = await playNeural(gen, req, ui, u).catch(() => false);
        }
        if (!done) done = await playBrowser(gen, req, ui, u).catch(() => false);
        if (!done) await runTimeline(gen, req.key, ui, u, estimateDurationMs(u.tokens, req.rate, req.variant.slice(0, 2)), "silent");
        if (gen !== generation.current) return;
        await new Promise((r) => setTimeout(r, 250)); // respiración entre oraciones
      }
      if (gen === generation.current) setState(IDLE);
    },
    [serverTts, stop, playNeural, playBrowser, runTimeline],
  );

  return { state, play, stop };
}
