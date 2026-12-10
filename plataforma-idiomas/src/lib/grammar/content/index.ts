import type { TargetLanguage } from "@/lib/tutor/schema";
import type { GrammarPoint } from "../types";
import { EN } from "./en";
import { ES } from "./es";
import { FR } from "./fr";
import { ZH } from "./zh";

export const GRAMMAR: Record<TargetLanguage, GrammarPoint[]> = { en: EN, es: ES, fr: FR, zh: ZH };

const BY_CODE = new Map<string, GrammarPoint>(Object.values(GRAMMAR).flat().map((p) => [p.code, p]));

export const grammarPoint = (code: string | null | undefined) => (code ? BY_CODE.get(code) ?? null : null);
