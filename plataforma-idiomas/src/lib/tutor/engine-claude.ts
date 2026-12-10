/**
 * Motor real: Claude con salida estructurada (JSON que cumple TutorTurnSchema)
 * en streaming. Solo se usa en el servidor.
 *
 * - Prompt de sistema estático con cache_control → se cachea entre todos los usuarios.
 * - output_config.format = zodOutputFormat(TutorTurnSchema): la respuesta es JSON válido
 *   según el esquema (el SDK quita del esquema las restricciones que la API no admite,
 *   como min/max; las vuelve a comprobar nuestro validador).
 * - effort "low" por defecto: es una conversación, la latencia importa más que la
 *   profundidad de razonamiento. Configurable con TUTOR_EFFORT.
 * - fallbacks "default": si un clasificador de seguridad rechaza la petición, la API la
 *   reintenta en el modelo de respaldo recomendado dentro de la misma llamada.
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { parse as parsePartialJson, Allow } from "partial-json";
import { TutorTurnSchema, type TutorTurn } from "./schema";
import { getSystemPrompt } from "./prompt";
import type { DeepPartial } from "./protocol";

export const TUTOR_MODEL = process.env.TUTOR_MODEL || "claude-opus-5-5";
const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;
type Effort = (typeof EFFORTS)[number];
const TUTOR_EFFORT: Effort = (EFFORTS as readonly string[]).includes(process.env.TUTOR_EFFORT ?? "")
  ? (process.env.TUTOR_EFFORT as Effort)
  : "low";

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

const outputFormat = zodOutputFormat(TutorTurnSchema);

export class TutorRefusalError extends Error {}

export interface ClaudeTurnArgs {
  history: Anthropic.Beta.BetaMessageParam[];
  contextBlock: string;
  onPartial: (turn: DeepPartial<TutorTurn>) => void;
  signal?: AbortSignal;
  /** Mensaje correctivo cuando se regenera tras un fallo de validación. */
  repairNote?: string;
}

export interface ClaudeTurnResult {
  raw: unknown;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  firstTokenMs: number | null;
}

export async function runClaudeTurn(args: ClaudeTurnArgs): Promise<ClaudeTurnResult> {
  const started = Date.now();
  let firstTokenMs: number | null = null;

  const userContent: Anthropic.Beta.BetaContentBlockParam[] = [{ type: "text", text: args.contextBlock }];
  if (args.repairNote) userContent.push({ type: "text", text: args.repairNote });

  const stream = getClient().beta.messages.stream(
    {
      model: TUTOR_MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [{ type: "text", text: getSystemPrompt(), cache_control: { type: "ephemeral" } }],
      messages: [...args.history, { role: "user", content: userContent }],
      output_config: { effort: TUTOR_EFFORT, format: outputFormat },
    },
    { signal: args.signal },
  );

  let json = "";
  let lastEmit = 0;
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      if (firstTokenMs === null) firstTokenMs = Date.now() - started;
      json += event.delta.text;
      const now = Date.now();
      if (now - lastEmit > 80) {
        lastEmit = now;
        try {
          args.onPartial(parsePartialJson(json, Allow.ALL) as DeepPartial<TutorTurn>);
        } catch {
          // JSON demasiado incompleto todavía: se espera al siguiente fragmento.
        }
      }
    }
  }

  const message = await stream.finalMessage();
  if (message.stop_reason === "refusal") {
    throw new TutorRefusalError(message.stop_details?.explanation ?? "La petición fue rechazada.");
  }
  if (message.stop_reason === "max_tokens") {
    throw new Error("La respuesta del tutor se cortó (max_tokens).");
  }
  const text = message.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  return {
    raw: JSON.parse(text),
    model: message.model,
    inputTokens: message.usage.input_tokens,
    outputTokens: message.usage.output_tokens,
    cacheReadTokens: message.usage.cache_read_input_tokens ?? 0,
    firstTokenMs,
  };
}

/** ¿Hay credenciales de Anthropic? (clave, token o perfil de `ant auth login`). */
export function claudeConfigured(): boolean {
  if (process.env.TUTOR_ENGINE === "demo") return false;
  if (process.env.TUTOR_ENGINE === "claude") return true;
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE);
}
