"use client";
/**
 * Dictado del estudiante.
 *   server  → MediaRecorder + /api/speech/transcribe (transcripción literal, conserva errores)
 *   browser → SpeechRecognition del navegador (Chrome/Edge/Safari), respaldo sin claves
 */
import { useCallback, useRef, useState } from "react";

interface BrowserRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

const getRecognitionCtor = (): (new () => BrowserRecognition) | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => BrowserRecognition; webkitSpeechRecognition?: new () => BrowserRecognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

export function useDictation({
  serverStt,
  variant,
  onResult,
  onError,
}: {
  serverStt: boolean;
  variant: string;
  onResult: (text: string, confidence?: number) => void;
  onError: (message: string) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<BrowserRecognition | null>(null);

  const supported =
    typeof window !== "undefined" &&
    ((serverStt && typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices) || !!getRecognitionCtor());

  const start = useCallback(async () => {
    if (serverStt && typeof MediaRecorder !== "undefined") {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "";
        const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
        const chunks: Blob[] = [];
        rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        rec.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          setRecording(false);
          setTranscribing(true);
          try {
            const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
            const form = new FormData();
            form.append("audio", new File([blob], "voz.webm", { type: blob.type }));
            form.append("lang", variant);
            const res = await fetch("/api/speech/transcribe", { method: "POST", body: form });
            const data = (await res.json()) as { text?: string; error?: string };
            if (!res.ok || !data.text) throw new Error(data.error ?? "No se entendió el audio");
            onResult(data.text);
          } catch (err) {
            onError(err instanceof Error ? err.message : "No se pudo transcribir el audio");
          } finally {
            setTranscribing(false);
          }
        };
        recorderRef.current = rec;
        rec.start();
        setRecording(true);
        return;
      } catch {
        onError("No hay acceso al micrófono. Revisa los permisos del navegador.");
        return;
      }
    }

    const Ctor = getRecognitionCtor();
    if (!Ctor) return onError("Este navegador no ofrece reconocimiento de voz.");
    const rec = new Ctor();
    rec.lang = variant;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const alt = e.results[0]?.[0];
      if (alt?.transcript) onResult(alt.transcript.trim(), alt.confidence || undefined);
    };
    rec.onerror = (e) => onError(e.error === "not-allowed" ? "Permite el micrófono para hablar con Lía." : "No te he oído bien. ¿Lo intentas otra vez?");
    rec.onend = () => setRecording(false);
    recognitionRef.current = rec;
    rec.start();
    setRecording(true);
  }, [serverStt, variant, onResult, onError]);

  const stop = useCallback(() => {
    recorderRef.current?.state === "recording" && recorderRef.current.stop();
    recognitionRef.current?.stop();
  }, []);

  return { supported, recording, transcribing, start, stop };
}
