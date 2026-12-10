/**
 * Ejecución de peticiones a Claude por la Message Batches API (50 % más barata,
 * asíncrona) con reanudación y repesca.
 *
 * - El id del lote se guarda en <dir>/<nombre>.lote.json: si el proceso se corta,
 *   volver a ejecutar la etapa retoma el mismo lote en lugar de pagar otro.
 * - Los resultados crudos se guardan en <nombre>.resultados.jsonl (auditoría).
 * - «Repesca»: lo que falle en el lote (error, expirado, rechazo, salida inválida) se
 *   repite con llamadas normales, que sí admiten el respaldo del servidor
 *   (`fallbacks: "default"`), no disponible en la Batches API.
 */
import { existsSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";

export const LEXICO_MODEL = process.env.LEXICO_MODEL || "claude-opus-5-5";

export interface BatchRequest {
  customId: string;
  system: string;
  user: string;
  schema: Record<string, unknown>;
  effort: "low" | "medium" | "high";
  maxTokens: number;
}

export type BatchOutcome = { ok: true; json: unknown } | { ok: false; error: string };

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

function params(r: BatchRequest) {
  return {
    model: LEXICO_MODEL,
    max_tokens: r.maxTokens,
    // El prompt de sistema es idéntico en todas las peticiones: se cachea.
    system: [{ type: "text" as const, text: r.system, cache_control: { type: "ephemeral" as const } }],
    messages: [{ role: "user" as const, content: r.user }],
    output_config: { effort: r.effort, format: { type: "json_schema" as const, schema: r.schema } },
  };
}

function readMessage(message: { stop_reason: string | null; content: { type: string; text?: string }[] }): BatchOutcome {
  if (message.stop_reason === "refusal") return { ok: false, error: "refusal" };
  if (message.stop_reason === "max_tokens") return { ok: false, error: "max_tokens" };
  const text = message.content.filter((b) => b.type === "text").map((b) => b.text ?? "").join("");
  try {
    return { ok: true, json: JSON.parse(text) };
  } catch {
    return { ok: false, error: "json_invalido" };
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Envía (o reanuda) un lote y devuelve el resultado de cada custom_id. */
export async function runBatch(dir: string, name: string, requests: BatchRequest[], opts: { pollMs?: number; log?: (m: string) => void } = {}): Promise<Map<string, BatchOutcome>> {
  const log = opts.log ?? ((m: string) => console.error(m));
  const stateFile = path.join(dir, `${name}.lote.json`);
  const rawFile = path.join(dir, `${name}.resultados.jsonl`);
  const anthropic = getClient();

  let batchId: string;
  if (existsSync(stateFile)) {
    batchId = (JSON.parse(readFileSync(stateFile, "utf8")) as { id: string }).id;
    log(`Reanudando el lote ${batchId}`);
  } else {
    const batch = await anthropic.messages.batches.create({
      requests: requests.map((r) => ({ custom_id: r.customId, params: params(r) })),
    });
    batchId = batch.id;
    writeFileSync(stateFile, JSON.stringify({ id: batchId, creado: new Date().toISOString(), peticiones: requests.length }, null, 2));
    log(`Lote ${batchId} creado con ${requests.length} peticiones`);
  }

  for (;;) {
    const b = await anthropic.messages.batches.retrieve(batchId);
    if (b.processing_status === "ended") {
      log(`Lote terminado: ${b.request_counts.succeeded} correctas, ${b.request_counts.errored} con error, ${b.request_counts.expired} expiradas`);
      break;
    }
    log(`Lote ${b.processing_status}: ${b.request_counts.processing} en curso…`);
    await sleep(opts.pollMs ?? 60_000);
  }

  const out = new Map<string, BatchOutcome>();
  writeFileSync(rawFile, "");
  for await (const res of await anthropic.messages.batches.results(batchId)) {
    appendFileSync(rawFile, JSON.stringify(res) + "\n");
    if (res.result.type === "succeeded") out.set(res.custom_id, readMessage(res.result.message));
    else if (res.result.type === "errored") out.set(res.custom_id, { ok: false, error: res.result.error.error.type });
    else out.set(res.custom_id, { ok: false, error: res.result.type });
  }
  return out;
}

/** Repite una petición fuera de lote, con respaldo de modelo ante rechazos. */
export async function runSingle(r: BatchRequest): Promise<BatchOutcome> {
  const stream = getClient().beta.messages.stream({
    ...params(r),
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });
  return readMessage(await stream.finalMessage());
}
