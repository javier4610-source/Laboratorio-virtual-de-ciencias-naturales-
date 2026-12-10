"use client";
/**
 * Graba unos segundos del micrófono y calcula la F0 en directo (YIN sobre la ventana
 * más reciente cada ~20 ms). Todo ocurre en el navegador: el audio no sale del equipo.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { decimate, detectPitch, type PitchFrame } from "./pitch";

export type MicState = "idle" | "recording" | "done" | "error";

export function useMicPitch({ maxMs = 2000 }: { maxMs?: number } = {}) {
  const [state, setState] = useState<MicState>("idle");
  const [frames, setFrames] = useState<PitchFrame[]>([]);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const cleanup = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    cleanup.current?.();
    cleanup.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const start = useCallback(async () => {
    stop();
    setFrames([]);
    setError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setState("error");
      setError("Este navegador no permite usar el micrófono.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
    } catch {
      setState("error");
      setError("No hay acceso al micrófono. Revisa los permisos del navegador.");
      return;
    }
    const ctx = new AudioContext();
    await ctx.resume().catch(() => {});
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    const buf = new Float32Array(analyser.fftSize);
    const factor = Math.max(1, Math.floor(ctx.sampleRate / 16000));
    const sr = ctx.sampleRate / factor;
    const collected: PitchFrame[] = [];
    const startedAt = performance.now();
    setState("recording");

    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(buf);
      const frame = detectPitch(decimate(buf, factor), sr);
      collected.push(frame);
      setLevel(Math.min(1, frame.rms * 8));
      if (performance.now() - startedAt >= maxMs) stop();
    }, 20);

    cleanup.current = () => {
      clearInterval(timer);
      source.disconnect();
      stream.getTracks().forEach((tr) => tr.stop());
      void ctx.close().catch(() => {});
      setLevel(0);
      setFrames([...collected]);
      setState("done");
    };
  }, [maxMs, stop]);

  return { state, frames, level, error, start, stop };
}
