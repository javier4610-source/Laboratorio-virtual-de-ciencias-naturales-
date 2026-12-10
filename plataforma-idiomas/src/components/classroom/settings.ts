"use client";
import { useEffect, useState } from "react";
import type { SpeechRate } from "@/lib/speech/use-speech";

export interface ClassroomSettings {
  showTranslation: boolean;
  showPhonetics: boolean;
  toneColors: boolean;
  autoplay: boolean;
  rate: SpeechRate | "auto";
}

export const DEFAULT_SETTINGS: ClassroomSettings = {
  showTranslation: false,
  showPhonetics: true,
  toneColors: true,
  autoplay: true,
  rate: "auto",
};

const KEY = "aula:ajustes:v1";

export function useClassroomSettings() {
  const [settings, setSettings] = useState<ClassroomSettings>(DEFAULT_SETTINGS);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setSettings({ ...DEFAULT_SETTINGS, ...(JSON.parse(saved) as Partial<ClassroomSettings>) });
    } catch {}
  }, []);
  const update = (patch: Partial<ClassroomSettings>) =>
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  return [settings, update] as const;
}
