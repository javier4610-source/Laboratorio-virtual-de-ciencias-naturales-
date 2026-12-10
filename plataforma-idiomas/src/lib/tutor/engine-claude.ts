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
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { parse as parsePartialJson, Allow } from "partial-json";
import { TutorTurnSchema, type TutorTurn } from "./schema";
import { getSystemPrompt } from "./system-prompt";
import type { DeepPartial } from "./protocol";

export const TUTOR_MODEL = process.env.TUTOR_MODEL || "claude-opus-5-5";
const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;
type Effort = (typeof EFFORTS)[number];
const TUTOR_EFFORT: Effort = (EFFORTS as readonly string[]).includes(process.env.TUTOR_EFFORT ?? "")
  ? (process.env.TUTOR_EFFORT as Effort)
  : "low";

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

// Solo se envía el esquema (sin la función `parse` del helper): si el SDK validara la
// salida, cualquier desviación (p. ej. un .max() que la API no impone) lanzaría una
// excepción dentro del stream, antes de que nuestro validador pudiera repararla o pedir
// una regeneración.
const { type: formatType, schema: formatSchema } = zodOutputFormat(TutorTurnSchema);
const outputFormat = { type: formatType, schema: formatSchema };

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
  // max_tokens o JSON inválido no son fallos de infraestructura: se devuelve una salida
  // que el validador rechazará, y el llamador regenera el turno con una nota de reparación.
  const text = message.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  return {
    raw: message.stop_reason === "max_tokens" ? { invalid_output: "respuesta cortada por max_tokens" } : safeJson(text),
    model: message.model,
    inputTokens: message.usage.input_tokens,
    outputTokens: message.usage.output_tokens,
    cacheReadTokens: message.usage.cache_read_input_tokens ?? 0,
    firstTokenMs,
  };
}

/** Carpeta donde `ant auth login` guarda los perfiles (la misma que lee el SDK). */
function antConfigDir(): string {
  if (process.env.ANTHROPIC_CONFIG_DIR) return process.env.ANTHROPIC_CONFIG_DIR;
  if (process.platform === "win32" && process.env.APPDATA) return path.join(process.env.APPDATA, "Anthropic");
  return path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"), "anthropic");
}

/** ¿Hay algún perfil guardado por `ant auth login`? */
function hasAntProfile(): boolean {
  try {
    return fs.readdirSync(path.join(antConfigDir(), "credentials")).some((f) => f.endsWith(".json"));
  } catch {
    return false;
  }
}

export type ClaudeCredentialSource = "api_key" | "auth_token" | "profile" | "forced" | null;

/** De dónde saldría la credencial de Anthropic (mismo orden que el SDK). */
export function claudeCredentialSource(): ClaudeCredentialSource {
  if (process.env.TUTOR_ENGINE === "demo") return null;
  if (process.env.ANTHROPIC_API_KEY) return "api_key";
  if (process.env.ANTHROPIC_AUTH_TOKEN) return "auth_token";
  if (process.env.ANTHROPIC_PROFILE || hasAntProfile()) return "profile";
  if (process.env.TUTOR_ENGINE === "claude") return "forced";
  return null;
}

/** ¿Hay credenciales de Anthropic? (clave, token o perfil de `ant auth login`). */
export function claudeConfigured(): boolean {
  return claudeCredentialSource() !== null;
}

// ---------------------------------------------------------------------------
// Diagnóstico de fallos de la API
// ---------------------------------------------------------------------------

export interface ClaudeFailure {
  /** Código corto para registros y para el aviso del aula. */
  code: "auth" | "permission" | "model" | "bad_request" | "rate_limit" | "overloaded" | "connection" | "no_credentials" | "unknown";
  /** Explicación para quien administra la plataforma (se muestra en el aviso y en la consola). */
  detail: string;
  /** Si el fallo es de infraestructura, el turno puede servirse con el motor de demostración. */
  canFallback: boolean;
}

export function describeClaudeError(err: unknown): ClaudeFailure {
  const msg = err instanceof Error ? err.message : String(err);
  if (err instanceof Anthropic.AuthenticationError)
    return { code: "auth", canFallback: true, detail: "La credencial de Anthropic no es válida o ha caducado. Ejecuta `ant auth login` de nuevo o revisa ANTHROPIC_API_KEY." };
  if (err instanceof Anthropic.PermissionDeniedError)
    return { code: "permission", canFallback: true, detail: `La cuenta de Anthropic no tiene permiso para esta petición (${msg}).` };
  if (err instanceof Anthropic.NotFoundError)
    return { code: "model", canFallback: true, detail: `El modelo «${TUTOR_MODEL}» no está disponible para esta cuenta. Revisa TUTOR_MODEL.` };
  if (err instanceof Anthropic.BadRequestError)
    return { code: "bad_request", canFallback: true, detail: `La API rechazó la petición: ${msg}` };
  if (err instanceof Anthropic.RateLimitError)
    return { code: "rate_limit", canFallback: true, detail: "Límite de uso de la API alcanzado. Espera un momento o revisa los límites de la cuenta." };
  if (err instanceof Anthropic.InternalServerError)
    return { code: "overloaded", canFallback: true, detail: "La API de Anthropic está saturada o con incidencias. Se reintentará en el próximo turno." };
  if (err instanceof Anthropic.APIConnectionError)
    return { code: "connection", canFallback: true, detail: "No se pudo conectar con api.anthropic.com (red, proxy o cortafuegos)." };
  if (/authentication method|api ?key|auth/i.test(msg))
    return { code: "no_credentials", canFallback: true, detail: "No se encontró ninguna credencial de Anthropic. Ejecuta `ant auth login` o define ANTHROPIC_API_KEY en .env.local y reinicia el servidor." };
  return { code: "unknown", canFallback: false, detail: msg };
}

/** Tras un fallo de infraestructura no se vuelve a intentar Claude durante un rato. */
const COOLDOWN_MS = 60_000;
let lastFailure: { at: number; failure: ClaudeFailure } | null = null;

export function noteClaudeFailure(failure: ClaudeFailure) {
  lastFailure = { at: Date.now(), failure };
}
export function noteClaudeSuccess() {
  lastFailure = null;
}
/** Fallo reciente que aconseja no llamar a Claude todavía (o null si se puede intentar). */
export function recentClaudeFailure(): ClaudeFailure | null {
  if (!lastFailure || Date.now() - lastFailure.at > COOLDOWN_MS) return null;
  return lastFailure.failure;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return { invalid_output: `JSON no válido: ${text.slice(0, 120)}` };
  }
}
