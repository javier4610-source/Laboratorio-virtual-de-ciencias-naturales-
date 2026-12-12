import type { TargetLanguage } from "@/lib/tutor/schema";
import type { GrammarPoint } from "../types";
import { EN } from "./en";
import { EN_2 } from "./en-2";
import { EN_3 } from "./en-3";
import { ES } from "./es";
import { ES_2 } from "./es-2";
import { ES_3 } from "./es-3";
import { FR } from "./fr";
import { FR_2 } from "./fr-2";
import { FR_3 } from "./fr-3";
import { ZH } from "./zh";
import { ZH_2 } from "./zh-2";
import { ZH_3 } from "./zh-3";

const LEVELS = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];
/** Puntos de cada idioma ordenados por nivel (orden estable dentro de cada nivel). */
const byLevel = (points: GrammarPoint[]) => [...points].sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));

export const GRAMMAR: Record<TargetLanguage, GrammarPoint[]> = {
  en: byLevel([...EN, ...EN_2, ...EN_3]),
  es: byLevel([...ES, ...ES_2, ...ES_3]),
  fr: byLevel([...FR, ...FR_2, ...FR_3]),
  zh: byLevel([...ZH, ...ZH_2, ...ZH_3]),
};

const BY_CODE = new Map<string, GrammarPoint>(Object.values(GRAMMAR).flat().map((p) => [p.code, p]));

export const grammarPoint = (code: string | null | undefined) => (code ? BY_CODE.get(code) ?? null : null);
