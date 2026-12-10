/**
 * Verificación de la fase 4 (sin red ni credenciales):
 *  1. Unidades: pinyin, nivelación por cupos, validación de fichas y UUID v5.
 *  2. Integración: triaje y enriquecimiento por la Batches API contra una API simulada
 *     local (crear lote → consultar → resultados JSONL), incluida la repesca con una
 *     llamada normal cuando una ficha no supera la validación.
 */
import { execFile } from "node:child_process";
import http from "node:http";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { numericToMarked, tonesOf } from "../src/lib/lexico/pinyin";
import { assignLevels } from "../src/lib/lexico/nivelacion";
import { validateEnriched } from "../src/lib/lexico/validacion";
import { uuidV5 } from "../src/lib/lexico/sql";
import { LEVELS, type LeveledEntry } from "../src/lib/lexico/tipos";
import type { EnrichedItem } from "../src/lib/lexico/enriquecimiento";

let failures = 0;
const check = (cond: boolean, msg: string) => {
  console.log(`${cond ? "✔" : "✘"} ${msg}`);
  if (!cond) failures++;
};

// --- 1. Unidades -----------------------------------------------------------
const PINYIN: [string, string][] = [
  ["ni3 hao3", "nǐ hǎo"], ["nu:3 er2", "nǚ ér"], ["lu:e4", "lüè"], ["xiong2 mao1", "xióng māo"], ["liu2", "liú"],
  ["gui4", "guì"], ["gou3", "gǒu"], ["de5", "de"], ["Bei3 jing1", "Běi jīng"], ["nv3", "nǚ"], ["r5", "r"],
];
for (const [n, m] of PINYIN) check(numericToMarked(n) === m, `pinyin «${n}» → «${numericToMarked(n)}»`);
check(JSON.stringify(tonesOf("yi1 ge4 ren2")) === "[1,4,2]", "tonos de «yi1 ge4 ren2»");

const items = Array.from({ length: 6000 }, (_, i) => ({ key: `w${i}`, rank: i + 1, llmLevel: null }));
const lv = assignLevels(items, 5000);
const counts = Object.fromEntries(LEVELS.map((l) => [l, lv.filter((r) => r.level === l).length]));
check(lv.length === 5000 && counts.A0 === 150 && counts.A1 === 550 && counts.C2 === 600, `cupos exactos ${JSON.stringify(counts)}`);
// «bonjour»: rango 900 (banda A2 por frecuencia) pero el modelo dice A0; el resto, con
// una estimación coherente con su frecuencia.
const realistic = items.map((it, i) => ({ ...it, llmLevel: LEVELS[Math.min(6, [150, 700, 1500, 2500, 3600, 4400].filter((c) => i >= c).length)] }));
const withLlm = assignLevels([{ key: "bonjour", rank: 900, llmLevel: "A0" as const }, ...realistic], 5000);
check(withLlm.find((r) => r.key === "bonjour")?.level === "A0" || withLlm.find((r) => r.key === "bonjour")?.level === "A1",
  `la estimación del modelo adelanta «bonjour» (rango 900) a ${withLlm.find((r) => r.key === "bonjour")?.level}`);
const hsk = assignLevels(Array.from({ length: 800 }, (_, i) => ({ key: `h${i}`, rank: 800 - i, hskOrder: i + 1 })), 800);
check(hsk.every((r, i, a) => i === 0 || LEVELS.indexOf(r.level) >= LEVELS.indexOf(a[i - 1].level)) && hsk[0].key === "h0",
  "chino: manda el orden HSK aunque la frecuencia diga lo contrario");

check(uuidV5("www.example.com", "6ba7b810-9dad-11d1-80b4-00c04fd430c8") === "2ed6657d-e927-568b-95e1-2665a8aea6a2", "UUID v5 conforme a RFC 4122");

const entry: LeveledEntry = { language: "fr", lemma: "aller", source: "t", sourceRef: "aller", rank: 10, forms: ["va", "vais"], pos: "verb", level: "A1", llmLevel: "A1", flags: [], ipa: "a.le" };
const good = (over: Partial<EnrichedItem["senses"][0]> = {}): EnrichedItem => ({
  lemma: "aller", pos: "verb", gender: null, registers: ["neutral"], domains: [],
  pronunciation: { ipa: "a.le", syllables: ["a", "le"], stressed_syllable: null }, measure_words: [], usage_notes: { es: null, en: null },
  senses: [{ definition: "se déplacer", cefr: null, translations: { es: ["ir"], en: ["to go"], zh: ["去"] },
    example: { text: "Je vais au marché.", phonetic: "ʒə vɛ o maʁ.ʃe", translations: { es: "Voy al mercado.", en: "I go to the market.", zh: "我去市场。" } }, ...over }],
});
const langs = ["es", "en", "zh"];
check(validateEnriched(good(), entry, langs).errors.length === 0, "ficha correcta → sin errores");
check(validateEnriched(good({ translations: { es: ["ir"], en: [], zh: ["去"] } }), entry, langs).errors.some((e) => e.includes("en")), "traducción vacía → error");
check(validateEnriched(good({ example: { text: "Il fait beau.", phonetic: "x", translations: { es: "a", en: "b", zh: "c" } } }), entry, langs).warnings.some((w) => w.includes("no contiene")),
  "ejemplo sin la palabra → aviso para revisión");

// --- 2. Integración con la Batches API simulada ------------------------------
const enrichedItem = (lemma: string, broken: boolean) => ({
  lemma, pos: "noun", gender: "masculine", registers: ["neutral"], domains: [],
  pronunciation: { ipa: `${lemma}`, syllables: [lemma], stressed_syllable: 1 }, measure_words: [], usage_notes: { en: null },
  senses: [{ definition: `def ${lemma}`, cefr: null,
    translations: { en: broken ? [] : [`${lemma}-en`], fr: [`${lemma}-fr`], zh: ["词"] },
    example: { text: `El ${lemma} está aquí.`, phonetic: "x", translations: { en: "x", fr: "x", zh: "x" } } }],
});
const entriesOf = (user: string) => [...user.matchAll(/^\{.*\}$/gm)].map((m) => JSON.parse(m[0]) as { lemma: string });
const batches = new Map<string, { custom_id: string; params: { messages: { content: string }[] } }[]>();
let singleCalls = 0;

const answer = (user: string, firstTry: boolean) => {
  if (user.includes("<tarea>triaje</tarea>")) {
    return { items: entriesOf(user).map((e) => ({ lemma: e.lemma, keep: e.lemma !== "xx", reason: e.lemma === "xx" ? "not_a_word" : "ok", corrected_lemma: null, pos: "noun", cefr: "A1" })) };
  }
  // Enriquecimiento: en el lote, la primera ficha llega rota (traducción vacía) → repesca.
  return { items: entriesOf(user).map((e, i) => enrichedItem(e.lemma, firstTry && i === 0)) };
};

const api = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const url = req.url ?? "";
    const json = (code: number, o: unknown) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
    const batchObj = (id: string) => ({
      id, type: "message_batch", processing_status: "ended", created_at: new Date().toISOString(), ended_at: new Date().toISOString(),
      expires_at: new Date().toISOString(), archived_at: null, cancel_initiated_at: null,
      request_counts: { processing: 0, succeeded: batches.get(id)!.length, errored: 0, canceled: 0, expired: 0 },
      results_url: `http://${req.headers.host}/v1/messages/batches/${id}/results`,
    });
    if (req.method === "POST" && url.startsWith("/v1/messages/batches")) {
      const id = `msgbatch_sim${batches.size}`;
      batches.set(id, JSON.parse(body).requests);
      return json(200, batchObj(id));
    }
    const m = /^\/v1\/messages\/batches\/([^/?]+)(\/results)?/.exec(url);
    if (m && !m[2]) return json(200, batchObj(m[1]));
    if (m && m[2]) {
      res.writeHead(200, { "content-type": "application/binary" });
      for (const r of batches.get(m[1])!) {
        const text = JSON.stringify(answer(r.params.messages[0].content, true));
        res.write(JSON.stringify({ custom_id: r.custom_id, result: { type: "succeeded", message: {
          id: "msg", type: "message", role: "assistant", model: "claude-opus-5-5", content: [{ type: "text", text }],
          stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } } }) + "\n");
      }
      return res.end();
    }
    if (req.method === "POST" && url.startsWith("/v1/messages")) {
      singleCalls++;
      const p = JSON.parse(body);
      const text = JSON.stringify(answer(p.messages[0].content, false));
      res.writeHead(200, { "content-type": "text/event-stream" });
      const ev = (type: string, d: object) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...d })}\n\n`);
      ev("message_start", { message: { id: "m", type: "message", role: "assistant", model: "claude-opus-5-5", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 0 } } });
      ev("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
      ev("content_block_delta", { index: 0, delta: { type: "text_delta", text } });
      ev("content_block_stop", { index: 0 });
      ev("message_delta", { delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 1 } });
      ev("message_stop", {});
      return res.end();
    }
    json(404, { type: "error", error: { type: "not_found_error", message: url } });
  });
});

api.listen(0, "127.0.0.1", () => {
  const port = (api.address() as { port: number }).port;
  const dir = mkdtempSync(path.join(os.tmpdir(), "lexico-"));
  const words = ["casa", "perro", "xx", "libro", "mesa", "agua", "sol", "luna", "pan", "gato", "flor", "río", "mar", "tren", "café"];
  writeFileSync(path.join(dir, "frecuencias.jsonl"), words.map((w, i) => JSON.stringify({ lemma: w, zipf: 6 - i * 0.1, rank: i + 1, forms: [w] })).join("\n") + "\n");
  const env = { ...process.env, ANTHROPIC_BASE_URL: `http://127.0.0.1:${port}`, ANTHROPIC_API_KEY: "sk-ant-simulada", ANTHROPIC_AUTH_TOKEN: "" };
  // Asíncrono: la API simulada vive en este mismo proceso y debe poder responder.
  const run = (stage: string) =>
    new Promise<void>((ok, ko) =>
      execFile(process.execPath, [path.resolve("node_modules/tsx/dist/cli.mjs"), "scripts/lexico/lexico.ts", stage, "--idioma", "es", "--dir", dir, "--objetivo", "10", "--espera-ms", "10", "--fichas-por-peticion", "5"],
        { env, encoding: "utf8", timeout: 60_000 }, (err, _out, stderr) => (err ? ko(Object.assign(err, { stderr })) : ok())));
  (async () => {
    try {
      for (const s of ["candidatos", "triaje", "nivelar", "enriquecer", "sql", "informe"]) await run(s);
      const triaged = readFileSync(path.join(dir, "triaje.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
      check(triaged.some((t) => t.lemma === "xx" && t.triage?.keep === false), "triaje por lote: «xx» descartado");
      const leveled = readFileSync(path.join(dir, "nivelado.jsonl"), "utf8").trim().split("\n");
      check(leveled.length === 10 && !leveled.some((l) => JSON.parse(l).lemma === "xx"), "nivelación: 10 unidades sin «xx»");
      const enriched = readFileSync(path.join(dir, "enriquecido.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
      check(enriched.length === 10, `enriquecimiento por lote: ${enriched.length}/10 fichas`);
      check(singleCalls === 2, `repesca con llamada normal para las fichas rotas (${singleCalls} llamadas, 1 por petición del lote)`);
      const firstReq = [...batches.values()][1]?.[0]?.params as Record<string, any>;
      check(firstReq?.output_config?.format?.type === "json_schema" && !("fallbacks" in firstReq) && firstReq?.system?.[0]?.cache_control,
        "petición de lote: esquema JSON, prompt cacheado y sin `fallbacks` (la Batches API no lo admite)");
      check(!existsSync(path.join(dir, "fichas.lote.json")) && existsSync(path.join(dir, "fichas.resultados.jsonl")), "estado del lote consumido; resultados crudos guardados");
      const sqlText = readFileSync(path.join(dir, "carga-001.sql"), "utf8");
      check((sqlText.match(/insert into public\.lexemes/g) ?? []).length === 10 && sqlText.includes("'in_review'"), "SQL generado (fichas sin avisos → in_review)");
      check(existsSync(path.join(dir, "informe.md")), "informe generado");
    } catch (e) {
      const err = e as { stderr?: string; message: string };
      check(false, `pipeline: ${err.stderr ?? err.message}`);
    } finally {
      api.close();
      console.log(failures === 0 ? "\nFase 4 verificada." : `\n${failures} comprobación(es) fallida(s).`);
      process.exit(failures ? 1 : 0);
    }
  })();
});
