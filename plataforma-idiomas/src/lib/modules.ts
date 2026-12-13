/**
 * Módulos de la plataforma: los usan la barra superior y la portada.
 * `accent` es una variable CSS de globals.css (cambia con el tema claro/oscuro).
 */
import type { LucideIcon } from "lucide-react";
import { AudioLines, BookOpenCheck, Drama, GraduationCap, Layers, MessagesSquare } from "lucide-react";
import type { CSSProperties } from "react";
import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";

export type ModuleKey = "curso" | "aula" | "vocabulario" | "gramatica" | "pronunciacion" | "roleplay";

export interface ModuleInfo {
  key: ModuleKey;
  label: string;
  short: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  testId: string;
  href: (language?: TargetLanguage, level?: CefrLevel) => string;
}

const q = (language?: TargetLanguage, level?: CefrLevel) => {
  const p = new URLSearchParams();
  if (language) p.set("lang", language);
  if (level) p.set("nivel", level);
  const s = p.toString();
  return s ? `?${s}` : "";
};

export const MODULES: ModuleInfo[] = [
  {
    key: "curso", label: "Curso guiado", short: "Curso", icon: GraduationCap, accent: "var(--brand-2)", testId: "course-link",
    description: "216 clases por idioma, de A1 a C2: diálogos con voces naturales, expresiones y jerga nuevas en cada clase, gramática, escucha y conversación.",
    href: (l, n) => `/curso${q(l, n)}`,
  },
  {
    key: "aula", label: "Aula con Lía", short: "Aula", icon: MessagesSquare, accent: "var(--brand-1)", testId: "aula-link",
    description: "Conversa a tu nivel con la tutora: corrige en cuatro pasos, explica la regla y te deja intentarlo otra vez.",
    href: (l, n) => `/aula${q(l, n)}`,
  },
  {
    key: "vocabulario", label: "Vocabulario", short: "Vocabulario", icon: Layers, accent: "var(--lvl-A1)", testId: "trainer-link",
    description: "Más de 1100 palabras por idioma con emoji, audio y repetición espaciada FSRS, de A1 a C2.",
    href: (l, n) => `/vocabulario${q(l, n)}`,
  },
  {
    key: "gramatica", label: "Gramática", short: "Gramática", icon: BookOpenCheck, accent: "var(--lvl-B1)", testId: "grammar-link",
    description: "Reglas explicadas en tu idioma y ejercicios de elegir, completar, ordenar y corregir.",
    href: (l) => `/gramatica${q(l)}`,
  },
  {
    key: "pronunciacion", label: "Pronunciación", short: "Pronunciación", icon: AudioLines, accent: "var(--lvl-C1)", testId: "pronunciation-link",
    description: "Pares mínimos, lectura con AFI o pinyin y análisis de tonos con tu micrófono.",
    href: (l) => `/pronunciacion${q(l)}`,
  },
  {
    key: "roleplay", label: "Escenas de roleplay", short: "Roleplay", icon: Drama, accent: "var(--lang-es)", testId: "roleplay-link",
    description: "Situaciones reales con objetivos: cafetería, hotel, farmacia, entrevista de trabajo…",
    href: (l) => `/roleplay${q(l)}`,
  },
];

export const accentStyle = (accent: string) => ({ "--accent-c": accent }) as CSSProperties;
