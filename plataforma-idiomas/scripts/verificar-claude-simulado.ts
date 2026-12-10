/**
 * Prueba el camino REAL de Claude (SDK, streaming, validación, regeneración y
 * respaldo) contra un servidor local que imita la API de Anthropic. No necesita
 * credenciales ni red. Requiere `npm run build` antes.
 *
 * Escenarios:
 *  1. saludo + mensaje con error → streaming parcial, turno final validado;
 *     la petición lleva el formato estructurado sin `parse`, fallbacks y la beta.
 *  2. primera salida inválida (JSON cortado) → se regenera y se entrega.
 *  3. la API responde 401 → aviso con la causa y el turno lo sirve la demo.
 */
import { spawn } from "node:child_process";
import http from "node:http";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runDemoTurn } from "../src/lib/tutor/engine-demo";
import { buildSessionContext, type SessionContextInput } from "../src/lib/tutor/prompt";
import type { TutorStreamEvent } from "../src/lib/tutor/protocol";

let failures = 0;
const check = (cond: boolean, msg: string) => {
  console.log(`${cond ? "✔" : "✘"} ${msg}`);
  if (!cond) failures++;
};

// --- Salidas que «escribirá» el modelo simulado ---
const prompt = readFileSync(new URL("../prompts/tutor-lia.system.md", import.meta.url), "utf8");
const example1 = JSON.parse([...prompt.matchAll(/```json\n([\s\S]*?)```/g)][0][1]);
const greetingInput: SessionContextInput = {
  learner: { nativeLanguage: "es", nativeLanguageName: "español", targetLanguage: "fr", targetVariant: "fr-FR", level: "A1",
    zhScript: "simplified", correctionIntensity: "balanced", feedbackLanguageMode: "native", speechRateOverride: null },
  session: { mode: "free_talk" },
  retry: { pendingErrorIds: [], attemptNumber: 1, learnerRequestedAnswer: false },
  message: { text: "", modality: "text", sessionStart: true },
  grammarCatalog: [], canDoTargets: [], knownErrorPatterns: [], learnerMemory: {}, lexiconHints: [],
};
const greeting = runDemoTurn({ input: greetingInput, control: buildSessionContext(greetingInput).control, speechRate: 0.75, tutorTurnsSoFar: 0 });

// --- API simulada ---
type Mode = "ok" | "truncated-then-ok" | "unauthorized";
let mode: Mode = "ok";
let truncatedSent = false;
const requests: { headers: http.IncomingHttpHeaders; body: Record<string, any> }[] = [];

const sse = (res: http.ServerResponse, json: string, stop: "end_turn" | "max_tokens" = "end_turn") => {
  res.writeHead(200, { "content-type": "text/event-stream" });
  const ev = (type: string, data: object) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  ev("message_start", { message: { id: "msg_sim", type: "message", role: "assistant", model: "claude-opus-5-5", content: [],
    stop_reason: null, stop_sequence: null, usage: { input_tokens: 1200, output_tokens: 0, cache_read_input_tokens: 1000 } } });
  ev("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
  for (let i = 0; i < json.length; i += 40) ev("content_block_delta", { index: 0, delta: { type: "text_delta", text: json.slice(i, i + 40) } });
  ev("content_block_stop", { index: 0 });
  ev("message_delta", { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 300 } });
  ev("message_stop", {});
  res.end();
};

const api = http.createServer((req, res) => {
  let data = "";
  req.on("data", (c) => (data += c));
  req.on("end", () => {
    const body = JSON.parse(data || "{}");
    requests.push({ headers: req.headers, body });
    if (mode === "unauthorized") {
      res.writeHead(401, { "content-type": "application/json" });
      res.end(JSON.stringify({ type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } }));
      return;
    }
    const lastUser = JSON.stringify(body.messages?.at(-1) ?? {});
    const out = lastUser.includes('session_start=\\"true\\"') ? greeting : example1;
    if (mode === "truncated-then-ok" && !truncatedSent) {
      truncatedSent = true;
      sse(res, JSON.stringify(out).slice(0, 300), "max_tokens");
      return;
    }
    sse(res, JSON.stringify(out));
  });
});

// --- Utilidades del cliente ---
const PORT = 3125;
async function turn(body: object): Promise<TutorStreamEvent[]> {
  const res = await fetch(`http://127.0.0.1:${PORT}/api/tutor`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const text = await res.text();
  return text.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
}
const start = () => turn({ kind: "start", language: "fr", level: "A1", variant: "fr-FR", nativeLanguage: "es" });
const convId = (evs: TutorStreamEvent[]) => (evs.find((e) => e.type === "meta") as Extract<TutorStreamEvent, { type: "meta" }>).conversation.conversationId;

async function main() {
  await new Promise<void>((r) => api.listen(0, "127.0.0.1", r));
  const apiPort = (api.address() as { port: number }).port;
  // Se lanza Next directamente (sin npx) para poder detenerlo al terminar.
  const nextBin = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    env: { ...process.env, ANTHROPIC_BASE_URL: `http://127.0.0.1:${apiPort}`, ANTHROPIC_API_KEY: "sk-ant-simulada", ANTHROPIC_AUTH_TOKEN: "",
      TUTOR_ENGINE: "", OPENAI_API_KEY: "", NEXT_PUBLIC_SUPABASE_URL: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  server.stdout.on("data", (d) => (log += d));
  server.stderr.on("data", (d) => (log += d));
  try {
    // El puerto debe estar libre: si no, se probaría otro servidor.
    const busy = await fetch(`http://127.0.0.1:${PORT}/`).then(() => true, () => false);
    if (busy) throw new Error(`El puerto ${PORT} ya está en uso; detén ese servidor y repite.`);
    for (let i = 0; i < 60; i++) {
      try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch {}
      await new Promise((r) => setTimeout(r, 500));
    }

    // 1. Camino feliz
    const g = await start();
    const meta = g.find((e) => e.type === "meta") as Extract<TutorStreamEvent, { type: "meta" }>;
    check(meta?.engine === "claude", "motor activo: claude");
    check(g.some((e) => e.type === "partial") && g.at(-1)?.type === "final", "saludo: parciales en streaming y turno final");
    const req0 = requests[0]?.body ?? {};
    check(req0.model === "claude-opus-5-5" && req0.fallbacks === "default", "petición: modelo y fallbacks «default»");
    check(String(requests[0]?.headers["anthropic-beta"]).includes("server-side-fallback-2026-07-01"), "petición: cabecera beta del respaldo");
    check(req0.output_config?.format?.type === "json_schema" && !("parse" in (req0.output_config?.format ?? {})) && req0.output_config?.effort === "low",
      "petición: esquema JSON (sin parse) y effort low");
    check(req0.system?.[0]?.cache_control?.type === "ephemeral", "petición: prompt de sistema cacheado");

    const m = await turn({ kind: "message", conversationId: convId(g), text: "Je vais à le boulangerie pour acheter du pain.", modality: "text" });
    const fin = m.at(-1) as Extract<TutorStreamEvent, { type: "final" }>;
    check(fin?.type === "final" && fin.turn.feedback?.errors[0]?.fragment === "à le boulangerie", "mensaje con error: corrección validada");
    const partials = m.filter((e) => e.type === "partial") as Extract<TutorStreamEvent, { type: "partial" }>[];
    check(partials.every((p) => !p.turn.feedback?.errors?.some((e) => e?.correction)), "los parciales nunca revelan la corrección");
    check(requests[1]?.body.messages.length >= 3, "el historial de la conversación viaja en la petición");

    // 2. Salida cortada → regeneración
    mode = "truncated-then-ok";
    const g2 = await start();
    check(g2.some((e) => e.type === "reset") && g2.at(-1)?.type === "final", "salida cortada (max_tokens) → se regenera y se entrega");

    // 3. Credencial inválida → aviso y demo
    mode = "unauthorized";
    const g3 = await start();
    const notice = g3.find((e) => e.type === "notice") as Extract<TutorStreamEvent, { type: "notice" }> | undefined;
    check(!!notice && /ant auth login|ANTHROPIC_API_KEY/.test(notice.detail ?? ""), `401 → aviso con la causa («${notice?.detail}»)`);
    check(g3.at(-1)?.type === "final", "401 → el turno lo responde la demo, la clase sigue");
    const before = requests.length;
    const g4 = await start();
    check(requests.length === before && g4.some((e) => e.type === "notice") && g4.at(-1)?.type === "final",
      "tras el fallo no se reintenta Claude durante 60 s (sin esperas inútiles)");
  } finally {
    server.kill("SIGTERM");
    api.close();
  }
  if (failures) console.log("\nRegistro del servidor:\n" + log.slice(-3000));
  console.log(failures === 0 ? "\nCamino de Claude verificado con la API simulada." : `\n${failures} comprobación(es) fallida(s).`);
  process.exit(failures ? 1 : 0);
}
main();
