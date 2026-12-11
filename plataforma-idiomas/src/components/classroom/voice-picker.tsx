"use client";
/**
 * «Voz de Lía»: elige entre las voces que tiene este dispositivo para el idioma.
 * Las femeninas van primero y la automática siempre escoge una femenina si existe.
 */
import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { loadVoices } from "@/lib/speech/use-speech";
import { pitchFor, preferredVoiceName, rankVoices, setPreferredVoiceName, voiceGender } from "@/lib/speech/voices";
import { LANGUAGES } from "@/lib/languages";
import type { TargetLanguage } from "@/lib/tutor/schema";

const SAMPLE: Record<TargetLanguage, string> = {
  fr: "Bonjour, je suis Lía. On pratique ensemble ?",
  en: "Hi, I'm Lía. Shall we practise together?",
  es: "Hola, soy Lía. ¿Practicamos juntos?",
  zh: "你好，我是莉娅。我们一起练习吧！",
};

const GENDER_LABEL = { female: "femenina", male: "masculina", unknown: "" } as const;

export function VoicePicker({ language }: { language: TargetLanguage }) {
  const variant = LANGUAGES[language].variant;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [chosen, setChosen] = useState<string>("");

  useEffect(() => {
    let alive = true;
    const refresh = () => void loadVoices().then((all) => alive && setVoices(rankVoices(all, variant)));
    refresh();
    setChosen(preferredVoiceName(variant) ?? "");
    if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.addEventListener("voiceschanged", refresh);
    return () => {
      alive = false;
      if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.removeEventListener("voiceschanged", refresh);
    };
  }, [variant]);

  if (!voices.length) return null;

  const test = () => {
    const v = voices.find((x) => x.name === chosen) ?? voices[0];
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(SAMPLE[language]);
    u.lang = variant;
    u.voice = v;
    u.rate = 0.95;
    u.pitch = pitchFor(v);
    speechSynthesis.speak(u);
  };

  return (
    <div className="mt-3 space-y-1.5">
      <label className="block text-sm" htmlFor="voice-picker">Voz de Lía</label>
      <div className="flex gap-2">
        <select
          id="voice-picker"
          data-testid="voice-picker"
          value={chosen}
          onChange={(e) => {
            setChosen(e.target.value);
            setPreferredVoiceName(variant, e.target.value || null);
          }}
          className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-background px-2 text-sm"
        >
          <option value="">Automática (femenina suave)</option>
          {voices.map((v) => {
            const g = GENDER_LABEL[voiceGender(v)];
            return (
              <option key={v.voiceURI || v.name} value={v.name}>
                {v.name.replace(/^(Microsoft|Google)\s+/, "")}{g ? ` · ${g}` : ""}
              </option>
            );
          })}
        </select>
        <button
          type="button"
          onClick={test}
          className="flex h-9 shrink-0 items-center gap-1 rounded-lg border border-input px-2.5 text-sm hover:bg-muted"
          data-testid="voice-test"
        >
          <Volume2 className="size-4" /> Probar
        </button>
      </div>
      {voiceGender(voices[0]) !== "female" && (
        <p className="text-xs text-muted-foreground">
          Este dispositivo no tiene voz femenina para {LANGUAGES[language].name.toLowerCase()}: Lía usa la más suave disponible con un tono más agudo.
          Puedes instalar una en los ajustes de voz del sistema.
        </p>
      )}
    </div>
  );
}
