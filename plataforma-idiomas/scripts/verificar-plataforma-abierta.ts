/**
 * Plataforma abierta (sin cuentas) con IA real: CORS para la web de GitHub Pages, rechazo de
 * otros orígenes, tope diario de turnos con IA (después responde la demo) y límite por IP.
 * Usa una API de Anthropic simulada: sin credenciales ni red. Requiere `npm run build` antes.
 */
import { spawn } from "node:child_process";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { runDemoTurn } from "../src/lib/tutor/engine-demo";
import { buildSessionContext, type SessionContextInput } from "../src/lib/tutor/prompt";
import type { TutorStreamEvent } from "../src/lib/tutor/protocol";

let failures = 0;
const check = (cond: boolean, msg: string) => {
  console.log(`${cond ? "✔" : "✘"} ${msg}`);
  if (!cond) failures++;
};

const input: SessionContextInput = {
  learner: { nativeLanguage: "es", nativeLanguageName: "español", targetLanguage: "fr", targetVariant: "fr-FR", level: "A1",
    zhScript: "simplified", correctionIntensity: "balanced", feedbackLanguageMode: "native", speechRateOverride: null },
  session: { mode: "free_talk" },
  retry: { pendingErrorIds: [], attemptNumber: 1, learnerRequestedAnswer: false },
  message: { text: "", modality: "text", sessionStart: true },
  grammarCatalog: [], canDoTargets: [], knownErrorPatterns: [], learnerMemory: {}, lexiconHints: [],
};
const greeting = JSON.stringify(runDemoTurn({ input, control: buildSessionContext(input).control, speechRate: 0.75, tutorTurnsSoFar: 0 }));

let apiCalls = 0;
const api = http.createServer((req, res) => {
  req.resume();
  req.on("end", () => {
    apiCalls++;
    res.writeHead(200, { "content-type": "text/event-stream" });
    const ev = (type: string, data: object) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    ev("message_start", { message: { id: "msg_sim", type: "message", role: "assistant", model: "claude-opus-5-5", content: [],
      stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 0 } } });
    ev("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
    ev("content_block_delta", { index: 0, delta: { type: "text_delta", text: greeting } });
    ev("content_block_stop", { index: 0 });
    ev("message_delta", { delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 10 } });
    ev("message_stop", {});
    res.end();
  });
});

const PORT = 3126;
const PAGES = "https://javier4610-source.github.io";
const start = (origin = PAGES, ip = "203.0.113.1") =>
  fetch(`http://127.0.0.1:${PORT}/api/tutor`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, "x-forwarded-for": ip },
    body: JSON.stringify({ kind: "start", language: "fr", level: "A1", variant: "fr-FR", nativeLanguage: "es" }),
  });
const events = async (res: Response): Promise<TutorStreamEvent[]> =>
  (await res.text()).trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
const metaEngine = (evs: TutorStreamEvent[]) => (evs.find((e) => e.type === "meta") as Extract<TutorStreamEvent, { type: "meta" }> | undefined)?.engine;

async function main() {
  await new Promise<void>((r) => api.listen(0, "127.0.0.1", r));
  const apiPort = (api.address() as { port: number }).port;
  const nextBin = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    env: { ...process.env, ANTHROPIC_BASE_URL: `http://127.0.0.1:${apiPort}`, ANTHROPIC_API_KEY: "sk-ant-simulada", ANTHROPIC_AUTH_TOKEN: "",
      TUTOR_ENGINE: "", OPENAI_API_KEY: "", NEXT_PUBLIC_SUPABASE_URL: "", ALLOWED_ORIGINS: PAGES,
      TUTOR_DAILY_LIMIT: "2", TUTOR_LIMIT_PER_HOUR: "4", TUTOR_LIMIT_PER_DAY: "100" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  server.stdout.on("data", (d) => (log += d));
  server.stderr.on("data", (d) => (log += d));
  try {
    const busy = await fetch(`http://127.0.0.1:${PORT}/`).then(() => true, () => false);
    if (busy) throw new Error(`El puerto ${PORT} ya está en uso; detén ese servidor y repite.`);
    for (let i = 0; i < 60; i++) {
      try { if ((await fetch(`http://127.0.0.1:${PORT}/api/estado`)).ok) break; } catch {}
      await new Promise((r) => setTimeout(r, 500));
    }

    const pre = await fetch(`http://127.0.0.1:${PORT}/api/tutor`, {
      method: "OPTIONS", headers: { origin: PAGES, "access-control-request-method": "POST", "access-control-request-headers": "content-type" },
    });
    check(pre.status === 204 && pre.headers.get("access-control-allow-origin") === PAGES, "CORS: GitHub Pages puede llamar a la API");
    const estado = await fetch(`http://127.0.0.1:${PORT}/api/estado`, { headers: { origin: PAGES } });
    check(estado.headers.get("access-control-allow-origin") === PAGES, "CORS: /api/estado responde a GitHub Pages");
    check((await start("https://otra-web.example")).status === 403, "otro origen: rechazado sin gastar IA");
    check(apiCalls === 0, "el rechazo no llamó a Claude");

    const a = await start();
    check(a.headers.get("access-control-allow-origin") === PAGES && metaEngine(await events(a)) === "claude", "turno 1: IA real, sin cuenta");
    check(metaEngine(await events(await start())) === "claude", "turno 2: IA real");
    const third = await events(await start());
    check(metaEngine(third) === "demo" && third.some((e) => e.type === "notice"), "tope diario de IA agotado → demo con aviso");
    check(apiCalls === 2, "solo 2 llamadas a Claude (el tope)");
    await events(await start());
    const fifth = await start();
    check(fifth.status === 429, "límite por persona: el 5.º mensaje en una hora → 429");
    check(fifth.headers.get("access-control-allow-origin") === PAGES, "el 429 lleva CORS (la web puede mostrar el motivo)");
    check((await start(PAGES, "198.51.100.7")).ok, "otra persona (otra IP) sigue pudiendo practicar");
  } finally {
    server.kill("SIGTERM");
    api.close();
  }
  if (failures) console.error(log.slice(-2000));
  console.log(failures ? `\n${failures} comprobaciones fallidas.` : "\nPlataforma abierta verificada.");
  process.exit(failures ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
