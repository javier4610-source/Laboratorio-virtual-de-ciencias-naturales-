import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";
import { cn } from "@/lib/utils";

const LEVEL_NAME: Record<CefrLevel, string> = {
  A0: "Pre-básico", A1: "Principiante", A2: "Elemental", B1: "Intermedio", B2: "Intermedio alto", C1: "Avanzado", C2: "Maestría",
};

/** Insignia de nivel MCER con su color (de verde en A1 a dorado en C2). */
export function LevelBadge({ level, withName = false, className, ...props }: { level: CefrLevel; withName?: boolean } & React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(`lvl-${level}`, "accent-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums", className)}
      title={`${level} · ${LEVEL_NAME[level]}`}
      {...props}
    >
      {level}{withName && <span className="font-medium">· {LEVEL_NAME[level]}</span>}
    </span>
  );
}

export const levelName = (l: CefrLevel) => LEVEL_NAME[l];

const GLYPH: Record<TargetLanguage, string> = { en: "EN", fr: "FR", es: "ES", zh: "中" };

/** Monograma del idioma (sin banderas: un idioma no es un país). */
export function LanguageGlyph({ language, className }: { language: TargetLanguage; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(`lang-${language}`, "accent-solid grid size-10 shrink-0 place-items-center rounded-xl text-sm font-bold tracking-wide shadow-sm", language === "zh" && "font-cjk text-lg", className)}
    >
      {GLYPH[language]}
    </span>
  );
}
