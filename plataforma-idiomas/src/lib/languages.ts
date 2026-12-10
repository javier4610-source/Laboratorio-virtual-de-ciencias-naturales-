import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";

export interface LanguageInfo {
  code: TargetLanguage;
  name: string; // en español (idioma de la interfaz)
  native: string;
  variant: string;
  phoneticLabel: "AFI" | "Pinyin";
  /** Idioma de explicación por defecto (y el del guion de demostración). */
  defaultNative: string;
}

export const LANGUAGES: Record<TargetLanguage, LanguageInfo> = {
  en: { code: "en", name: "Inglés", native: "English", variant: "en-US", phoneticLabel: "AFI", defaultNative: "es" },
  fr: { code: "fr", name: "Francés", native: "Français", variant: "fr-FR", phoneticLabel: "AFI", defaultNative: "es" },
  es: { code: "es", name: "Español", native: "Español", variant: "es-ES", phoneticLabel: "AFI", defaultNative: "en" },
  zh: { code: "zh", name: "Chino mandarín", native: "中文", variant: "zh-CN", phoneticLabel: "Pinyin", defaultNative: "es" },
};

export const LEVELS: { value: CefrLevel; label: string }[] = [
  { value: "A0", label: "A0 · Pre-básico" },
  { value: "A1", label: "A1 · Principiante" },
  { value: "A2", label: "A2 · Elemental" },
  { value: "B1", label: "B1 · Intermedio" },
  { value: "B2", label: "B2 · Intermedio alto" },
  { value: "C1", label: "C1 · Avanzado" },
  { value: "C2", label: "C2 · Maestría" },
];

export const EXPLANATION_LANGUAGES = [
  { code: "es", name: "Español" },
  { code: "en", name: "English" },
  { code: "pt", name: "Português" },
  { code: "fr", name: "Français" },
];
