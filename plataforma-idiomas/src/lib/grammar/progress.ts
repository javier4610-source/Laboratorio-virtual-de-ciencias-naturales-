/**
 * Progreso de gramática en el navegador: por punto gramatical, cuántos ejercicios se
 * resolvieron a la primera en el mejor intento y cuándo se practicó por última vez.
 * Dominio: ≥ 80 % a la primera.
 */
import type { KeyValueStorage } from "@/lib/srs/local-store";
import type { TargetLanguage } from "@/lib/tutor/schema";

export interface PointProgress {
  best: number; // 0–1, aciertos a la primera en la mejor sesión
  sessions: number;
  lastPracticed: string; // ISO
}

export type ProgressMap = Record<string, PointProgress>;

export const MASTERY = 0.8;

export class GrammarProgress {
  constructor(private readonly storage: KeyValueStorage) {}

  private key = (language: TargetLanguage) => `gramatica:v1:${language}`;

  read(language: TargetLanguage): ProgressMap {
    try {
      const raw = this.storage.getItem(this.key(language));
      return raw ? (JSON.parse(raw) as ProgressMap) : {};
    } catch {
      return {};
    }
  }

  record(language: TargetLanguage, code: string, firstTry: number, total: number, now = new Date()): PointProgress {
    const all = this.read(language);
    const score = total ? firstTry / total : 0;
    const prev = all[code];
    const next: PointProgress = {
      best: Math.max(prev?.best ?? 0, score),
      sessions: (prev?.sessions ?? 0) + 1,
      lastPracticed: now.toISOString(),
    };
    all[code] = next;
    this.storage.setItem(this.key(language), JSON.stringify(all));
    return next;
  }
}
