/** Prompt de sistema de Lía (solo servidor: se lee de prompts/ en disco). */
import { readFileSync } from "node:fs";
import { join } from "node:path";

let cachedSystemPrompt: string | null = null;

/** Lee el prompt de sistema una sola vez y elimina el comentario de cabecera. */
export function getSystemPrompt(promptsDir = join(process.cwd(), "prompts")): string {
  if (cachedSystemPrompt === null) {
    const raw = readFileSync(join(promptsDir, "tutor-lia.system.md"), "utf8");
    cachedSystemPrompt = raw.replace(/^<!--[\s\S]*?-->\s*/, "").trim();
  }
  return cachedSystemPrompt;
}
