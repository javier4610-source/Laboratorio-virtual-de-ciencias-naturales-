/**
 * Población del banco léxico (fase 4). Una etapa por invocación, todas reanudables:
 *
 *   npm run lexico -- candidatos   --idioma fr        fuentes → candidatos.jsonl
 *   npm run lexico -- triaje       --idioma fr        Claude (lote): ¿entra?, categoría, nivel estimado
 *   npm run lexico -- nivelar      --idioma fr        nivel MCER con cupos exactos → nivelado.jsonl
 *   npm run lexico -- enriquecer   --idioma fr        Claude (lote): fichas completas → enriquecido.jsonl
 *   npm run lexico -- sql          --idioma fr        SQL idempotente → carga-NNN.sql
 *   npm run lexico -- embeddings   --idioma fr        OpenAI → embeddings-NNN.sql
 *   npm run lexico -- informe      --idioma fr        cobertura y muestra de revisión → informe.md
 *   npm run lexico -- todo         --idioma fr        todas las anteriores
 *
 * Opciones comunes: --dir (por defecto datos/lexico/<idioma>), --objetivo 5000,
 * --simulado (sin IA: salidas deterministas para probar el pipeline; NUNCA para producción).
 * Ver docs/04-poblacion-lexico.md.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, readdirSync, unlinkSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { readCefrLex, readFrequencies, readHsk, readWiktextractIpa } from "./fuentes";
import { runBatch, runSingle, LEXICO_MODEL, type BatchOutcome, type BatchRequest } from "./lotes";
import { assignLevels } from "../../src/lib/lexico/nivelacion";
import { enrichmentSchema, explanationLanguagesFor, translationLanguagesFor, type EnrichedItem } from "../../src/lib/lexico/enriquecimiento";
import { MAX_SENTENCE, validateEnriched } from "../../src/lib/lexico/validacion";
import { embeddingSql, homographIndexes, lexemeId, lexemeSql, senseId, type LoadRecord } from "../../src/lib/lexico/sql";
import { numericToMarked } from "../../src/lib/lexico/pinyin";
import {
  LEVELS, TARGET_LANGUAGES, TriageOutputSchema,
  type Candidate, type Lang, type LeveledEntry, type TriageItem,
} from "../../src/lib/lexico/tipos";
import { quotasFor } from "../../src/lib/lexico/nivelacion";

// ---------------------------------------------------------------------------
// Argumentos
// ---------------------------------------------------------------------------
const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    idioma: { type: "string" },
    dir: { type: "string" },
    objetivo: { type: "string", default: "5000" },
    candidatos: { type: "string" },
    frecuencias: { type: "string" },
    hsk: { type: "string" },
    cefrlex: { type: "string" },
    "cefrlex-palabra": { type: "string", default: "word" },
    "cefrlex-niveles": { type: "string" },
    wiktextract: { type: "string" },
    "traducciones-extra": { type: "string", default: "" },
    simulado: { type: "boolean", default: false },
    publicar: { type: "boolean", default: false },
    "espera-ms": { type: "string", default: "60000" },
    "fichas-por-peticion": { type: "string", default: "10" },
  },
});

const stage = positionals[0];
const lang = opt.idioma as Lang;
if (!stage || !TARGET_LANGUAGES.includes(lang)) {
  console.error("Uso: npm run lexico -- <candidatos|triaje|nivelar|enriquecer|sql|embeddings|informe|todo> --idioma <en|fr|es|zh> [opciones]");
  process.exit(2);
}
const dir = opt.dir ?? path.join("datos", "lexico", lang);
mkdirSync(dir, { recursive: true });
const target = Number(opt.objetivo);
const simulated = opt.simulado!;
const file = (n: string) => path.join(dir, n);
const log = (m: string) => console.error(`[${lang}] ${m}`);
const extraLangs = opt["traducciones-extra"]!.split(",").map((s) => s.trim()).filter(Boolean);
const translationLangs = translationLanguagesFor(lang, extraLangs);
const explanationLangs = explanationLanguagesFor(lang);
const VARIANT: Record<Lang, string> = { en: "en-US", fr: "fr-FR", es: "es-ES", zh: "zh-CN" };
const SYSTEM = readFileSync(new URL("../../prompts/lexicografo.system.md", import.meta.url), "utf8");

const readJsonl = <T>(f: string): T[] => (existsSync(f) ? readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as T) : []);
const writeJsonl = (f: string, rows: unknown[]) => writeFileSync(f, rows.map((r) => JSON.stringify(r)).join("\n") + (rows.length ? "\n" : ""));
const chunk = <T>(xs: T[], n: number) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
const apiSchema = (s: Parameters<typeof zodOutputFormat>[0]) => zodOutputFormat(s).schema as Record<string, unknown>;

/** Lote real o simulado: misma interfaz. */
async function execute(name: string, requests: BatchRequest[], simulate: (r: BatchRequest) => unknown): Promise<Map<string, BatchOutcome>> {
  if (!requests.length) return new Map();
  if (simulated) return new Map(requests.map((r) => [r.customId, { ok: true, json: simulate(r) } as BatchOutcome]));
  return runBatch(dir, name, requests, { pollMs: Number(opt["espera-ms"]), log });
}

// ---------------------------------------------------------------------------
// Etapa 1 · Candidatos
// ---------------------------------------------------------------------------
async function candidates() {
  let rows: Candidate[];
  if (lang === "zh") {
    const hsk = opt.hsk ?? file("complete.json");
    if (!existsSync(hsk)) throw new Error(`Falta la lista HSK (${hsk}). Ver docs/04 · Descarga de fuentes.`);
    rows = readHsk(hsk).filter((r) => r.posHint !== "proper_noun");
    // Orden pedagógico: nivel HSK y, dentro, frecuencia.
    rows.sort((a, b) => a.hskLevel! - b.hskLevel! || a.rank - b.rank);
  } else {
    const freq = opt.frecuencias ?? file("frecuencias.jsonl");
    if (!existsSync(freq)) throw new Error(`Falta ${freq}: ejecuta scripts/lexico/exportar_frecuencias.py (ver docs/04).`);
    const pool = Math.round(target * 1.5); // margen para lo que el triaje descarte
    rows = (await readFrequencies(freq, lang)).slice(0, pool);
    if (opt.cefrlex) {
      const levels = Object.fromEntries((opt["cefrlex-niveles"] ?? "").split(",").filter(Boolean).map((p) => p.split("=")));
      const graded = await readCefrLex(opt.cefrlex, { wordColumn: opt["cefrlex-palabra"]!, levelColumns: levels });
      for (const r of rows) r.gradedLevel = graded.get(r.lemma) ?? null;
      log(`CEFRLex: ${rows.filter((r) => r.gradedLevel).length} candidatos con nivel graduado`);
    }
  }
  if (opt.wiktextract) {
    const ipa = await readWiktextractIpa(opt.wiktextract, lang);
    for (const r of rows) r.ipa = ipa.get(r.lemma.toLowerCase()) ?? null;
    log(`Wiktextract: AFI de diccionario para ${rows.filter((r) => r.ipa).length} candidatos`);
  }
  writeJsonl(file("candidatos.jsonl"), rows);
  log(`${rows.length} candidatos → ${file("candidatos.jsonl")}`);
}

// ---------------------------------------------------------------------------
// Etapa 2 · Triaje
// ---------------------------------------------------------------------------
type Triaged = Candidate & { triage: TriageItem | null };

async function triage() {
  const rows = readJsonl<Candidate>(file("candidatos.jsonl"));
  if (lang === "zh") {
    // La lista HSK ya es un programa curado: no hace falta triaje.
    writeJsonl(file("triaje.jsonl"), rows.map((r) => ({ ...r, triage: null })));
    log("chino: lista HSK curada, sin triaje");
    return;
  }
  const schema = apiSchema(TriageOutputSchema);
  const groups = chunk(rows, 100);
  const requests: BatchRequest[] = groups.map((g, i) => ({
    customId: `triaje-${lang}-${String(i).padStart(4, "0")}`,
    system: SYSTEM,
    user: `<tarea>triaje</tarea>\n<idioma>${lang}</idioma>\n<entradas>\n${g.map((c) => JSON.stringify({ lemma: c.lemma, formas: c.forms?.slice(0, 5) })).join("\n")}\n</entradas>`,
    schema,
    effort: "low",
    maxTokens: 16000,
  }));
  const simulate = (r: BatchRequest) => {
    const g = groups[requests.indexOf(r)];
    return {
      items: g.map((c) => ({
        lemma: c.lemma, keep: /^\p{L}{2,}$/u.test(c.lemma) && !/^(x+|[ivxlc]+)$/.test(c.lemma),
        reason: "ok", corrected_lemma: null, pos: "noun", cefr: LEVELS[Math.min(6, Math.floor(c.rank / 1000))],
      })),
    };
  };
  const results = await execute(`triaje`, requests, simulate);

  const decisions = new Map<string, TriageItem>();
  for (const [i, r] of requests.entries()) {
    let outcome = results.get(r.customId);
    if (!outcome?.ok && !simulated) {
      log(`repesca ${r.customId} (${outcome?.error})`);
      outcome = await runSingle(r);
    }
    const parsed = outcome?.ok ? TriageOutputSchema.safeParse(outcome.json) : null;
    if (!parsed?.success) {
      log(`✘ ${r.customId}: sin triaje válido; sus ${groups[i].length} candidatos pasan sin decisión`);
      continue;
    }
    for (const it of parsed.data.items) decisions.set(it.lemma, it);
  }

  // Lemas corregidos: si el correcto ya está en la lista, se funden (se queda el mejor rango).
  const byLemma = new Map(rows.map((r) => [r.lemma, r]));
  const out: Triaged[] = [];
  let merged = 0;
  for (const r of rows) {
    const t = decisions.get(r.lemma) ?? null;
    const fixed = t?.corrected_lemma?.trim().toLowerCase();
    if (t && fixed && fixed !== r.lemma) {
      const existing = byLemma.get(fixed);
      if (existing && existing !== r) {
        existing.forms = [...new Set([...(existing.forms ?? []), ...(r.forms ?? [])])];
        existing.rank = Math.min(existing.rank, r.rank);
        merged++;
        continue;
      }
      byLemma.delete(r.lemma);
      r.lemma = fixed;
      r.sourceRef = fixed;
      byLemma.set(fixed, r);
    }
    out.push({ ...r, triage: t });
  }
  writeJsonl(file("triaje.jsonl"), out);
  const kept = out.filter((r) => r.triage?.keep !== false).length;
  log(`triaje: ${kept} se quedan, ${out.length - kept} descartados, ${merged} fundidos con su lema`);
}

// ---------------------------------------------------------------------------
// Etapa 3 · Nivelación
// ---------------------------------------------------------------------------
function level() {
  const rows = readJsonl<Triaged>(file("triaje.jsonl")).filter((r) => r.triage?.keep !== false);
  const hskOrder = new Map(
    lang === "zh" ? [...rows].sort((a, b) => a.hskLevel! - b.hskLevel! || a.rank - b.rank).map((r, i) => [r.sourceRef, i + 1]) : [],
  );
  const results = assignLevels(
    rows.map((r) => ({ key: r.sourceRef, rank: r.rank, gradedLevel: r.gradedLevel ?? null, hskOrder: hskOrder.get(r.sourceRef) ?? null, llmLevel: r.triage?.cefr ?? null })),
    target,
  );
  const byRef = new Map(rows.map((r) => [r.sourceRef, r]));
  const out: LeveledEntry[] = results.map((res) => {
    const { triage: t, ...r } = byRef.get(res.key)!;
    return { ...r, pos: t?.pos ?? r.posHint ?? "noun", level: res.level, llmLevel: t?.cefr ?? null, flags: res.flags };
  });
  writeJsonl(file("nivelado.jsonl"), out);
  const counts = Object.fromEntries(LEVELS.map((l) => [l, out.filter((e) => e.level === l).length]));
  log(`nivelado: ${out.length} unidades ${JSON.stringify(counts)}`);
  if (out.length < target) log(`⚠ solo hay ${out.length} candidatos válidos para un objetivo de ${target}: amplía --formas en la exportación`);
}

// ---------------------------------------------------------------------------
// Etapa 4 · Enriquecimiento
// ---------------------------------------------------------------------------
interface EnrichedRow { entry: LeveledEntry; item: EnrichedItem; warnings: string[]; notes?: string[]; model: string }

function entryPayload(e: LeveledEntry) {
  return {
    lemma: e.lemma,
    categoria: e.pos,
    nivel: e.level,
    variante: VARIANT[lang],
    limite_palabras: MAX_SENTENCE[e.level],
    formas: e.forms?.slice(0, 6),
    tradicional: e.traditional ?? undefined,
    pinyin: e.pinyinNumeric ? numericToMarked(e.pinyinNumeric) : undefined,
    clasificadores: e.measureWords,
    pistas_significado: e.glossHints,
    ipa_diccionario: e.ipa ?? undefined,
  };
}

function simulateItem(e: LeveledEntry): EnrichedItem {
  const zh = lang === "zh";
  const tr = Object.fromEntries(translationLangs.map((l) => [l, [`[${l}] ${e.lemma}`]]));
  const exTr = Object.fromEntries(translationLangs.map((l) => [l, `[${l}] ejemplo con ${e.lemma}`]));
  return {
    lemma: e.lemma, pos: e.pos, gender: !zh && lang !== "en" && e.pos === "noun" ? "masculine" : null,
    registers: ["neutral"], domains: [],
    pronunciation: { ipa: zh ? null : e.ipa ?? `${e.lemma}`, syllables: zh ? [] : [e.lemma], stressed_syllable: zh || lang === "fr" ? null : 1 },
    measure_words: [], usage_notes: Object.fromEntries(explanationLangs.map((l) => [l, null])),
    senses: [{ definition: `[simulado] ${e.lemma}`, cefr: null, translations: tr, example: { text: zh ? `我们说${e.lemma}。` : `${e.lemma} ok.`, phonetic: zh ? "[simulado]" : `${e.lemma}`, translations: exTr } }],
  } as EnrichedItem;
}

async function enrich() {
  const entries = readJsonl<LeveledEntry>(file("nivelado.jsonl"));
  const doneFile = file("enriquecido.jsonl");
  const done = new Set(readJsonl<EnrichedRow>(doneFile).map((r) => r.entry.sourceRef));
  const pending = entries.filter((e) => !done.has(e.sourceRef));
  if (!pending.length) return log("enriquecimiento ya completo");
  log(`enriqueciendo ${pending.length} unidades (${done.size} ya hechas)`);

  const { item: itemSchema, output } = enrichmentSchema(translationLangs, explanationLangs);
  const schema = apiSchema(output);
  const per = Number(opt["fichas-por-peticion"]);
  const groups = chunk(pending, per);
  const request = (g: LeveledEntry[], i: number, note = ""): BatchRequest => ({
    customId: `fichas-${lang}-${String(i).padStart(5, "0")}`,
    system: SYSTEM,
    user: `<tarea>enriquecimiento</tarea>\n<idioma>${lang}</idioma>\n<idiomas_traduccion>${translationLangs.join(",")}</idiomas_traduccion>\n<idiomas_explicacion>${explanationLangs.join(",")}</idiomas_explicacion>\n<entradas>\n${g.map((e) => JSON.stringify(entryPayload(e))).join("\n")}\n</entradas>${note}`,
    schema,
    effort: "medium",
    maxTokens: 32000,
  });
  const requests = groups.map((g, i) => request(g, i));
  // Si el proceso se corta mientras el lote está en curso, volver a ejecutar lo retoma
  // (fichas.lote.json). Una vez procesados sus resultados se borra: la siguiente
  // ejecución solo envía lo que quede pendiente, en un lote nuevo.
  const results = await execute(`fichas`, requests, (r) => ({ items: groups[requests.indexOf(r)].map(simulateItem) }));

  const rejected: { entry: LeveledEntry; errors: string[] }[] = [];
  const accept = (e: LeveledEntry, raw: unknown): string[] | null => {
    const p = itemSchema.safeParse(raw);
    if (!p.success) return p.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`);
    const v = validateEnriched(p.data, e, translationLangs);
    if (v.errors.length) return v.errors;
    appendFileSync(doneFile, JSON.stringify({ entry: e, item: p.data, warnings: [...e.flags, ...v.warnings], notes: v.notes, model: simulated ? "simulado" : LEXICO_MODEL } satisfies EnrichedRow) + "\n");
    return null;
  };

  for (const [i, g] of groups.entries()) {
    const outcome = results.get(requests[i].customId);
    const items = outcome?.ok ? ((outcome.json as { items?: unknown[] }).items ?? []) : [];
    const byLemma = new Map(items.map((it) => [String((it as { lemma?: string }).lemma ?? "").normalize("NFC").toLowerCase(), it]));
    const retry: { e: LeveledEntry; errors: string[] }[] = [];
    for (const e of g) {
      const raw = byLemma.get(e.lemma.normalize("NFC").toLowerCase());
      const errors = raw ? accept(e, raw) : [outcome?.ok ? "falta en la respuesta" : `lote: ${outcome?.error ?? "sin resultado"}`];
      if (errors) retry.push({ e, errors });
    }
    // Repesca: una llamada normal (con respaldo de modelo) para las fichas fallidas, con los errores.
    if (retry.length && !simulated) {
      const note = `\n<correcciones>\n${retry.map((r) => `${r.e.lemma}: ${r.errors.join("; ")}`).join("\n")}\n</correcciones>`;
      const again = await runSingle(request(retry.map((r) => r.e), i, note));
      const againItems = again.ok ? ((again.json as { items?: unknown[] }).items ?? []) : [];
      const againBy = new Map(againItems.map((it) => [String((it as { lemma?: string }).lemma ?? "").normalize("NFC").toLowerCase(), it]));
      for (const r of retry) {
        const raw = againBy.get(r.e.lemma.normalize("NFC").toLowerCase());
        const errors = raw ? accept(r.e, raw) : [again.ok ? "falta en la repesca" : `repesca: ${again.error}`];
        if (errors) rejected.push({ entry: r.e, errors });
      }
    } else {
      rejected.push(...retry.map((r) => ({ entry: r.e, errors: r.errors })));
    }
  }
  writeJsonl(file("rechazados.jsonl"), rejected);
  if (existsSync(file("fichas.lote.json"))) unlinkSync(file("fichas.lote.json"));
  log(`enriquecido: ${readJsonl(doneFile).length} fichas; ${rejected.length} rechazadas → rechazados.jsonl (vuelve a ejecutar la etapa para reintentarlas)`);
}

// ---------------------------------------------------------------------------
// Etapa 5 · SQL
// ---------------------------------------------------------------------------
function sql() {
  const rows = readJsonl<EnrichedRow>(file("enriquecido.jsonl"));
  const homographs = homographIndexes(rows);
  for (const f of readdirSync(dir)) if (/^carga-\d+\.sql$/.test(f)) unlinkSync(path.join(dir, f));
  chunk(rows, 500).forEach((part, i) => {
    const body = part
      .map((r) => {
        const record: LoadRecord = {
          entry: r.entry, item: r.item, homographIndex: homographs.get(r.entry.sourceRef) ?? 1, model: r.model,
          // Lo simulado jamás sale de borrador; lo que tiene avisos, tampoco.
          status: r.model === "simulado" || r.warnings.length ? "draft" : opt.publicar ? "published" : "in_review",
        };
        return lexemeSql(record, translationLangs);
      })
      .join("\n\n");
    writeFileSync(file(`carga-${String(i + 1).padStart(3, "0")}.sql`), `-- Banco léxico (${lang}) · generado por scripts/lexico/lexico.ts · idempotente\nbegin;\n\n${body}\n\ncommit;\n`);
  });
  log(`SQL: ${rows.length} fichas en ${Math.ceil(rows.length / 500)} fichero(s) carga-NNN.sql (aplicar con psql en orden)`);
}

// ---------------------------------------------------------------------------
// Etapa 6 · Embeddings (pgvector, 1536 dimensiones, text-embedding-3-small)
// ---------------------------------------------------------------------------
async function embeddings() {
  const rows = readJsonl<EnrichedRow>(file("enriquecido.jsonl"));
  const model = "text-embedding-3-small";
  const senses = rows.flatMap((r) =>
    r.item.senses.slice(0, 3).map((s, i) => ({
      id: senseId(lexemeId(r.entry), i + 1),
      text: `${r.entry.lemma} (${r.item.pos}): ${s.definition} | ${((s.translations as Record<string, string[]>).en ?? (s.translations as Record<string, string[]>).es ?? []).join(", ")}`,
    })),
  );
  const fake = (t: string) => {
    let h = 2166136261;
    for (const c of t) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
    // Generador pseudoaleatorio (mulberry32) sembrado con el texto: vectores distintos por acepción.
    let seed = h >>> 0;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296 - 0.5;
    };
    const v = Array.from({ length: 1536 }, rnd);
    const n = Math.hypot(...v);
    return v.map((x) => x / n);
  };
  let vectors: number[][];
  if (simulated) {
    vectors = senses.map((s) => fake(s.text));
  } else {
    if (!process.env.OPENAI_API_KEY) throw new Error("Falta OPENAI_API_KEY para calcular los embeddings.");
    const { default: OpenAI } = await import("openai");
    const openai = new OpenAI();
    vectors = [];
    for (const part of chunk(senses, 512)) {
      const res = await openai.embeddings.create({ model, input: part.map((s) => s.text) });
      vectors.push(...res.data.map((d) => d.embedding));
      log(`embeddings: ${vectors.length}/${senses.length}`);
    }
  }
  for (const f of readdirSync(dir)) if (/^embeddings-\d+\.sql$/.test(f)) unlinkSync(path.join(dir, f));
  chunk(senses.map((s, i) => embeddingSql(s.id, vectors[i], simulated ? "simulado" : model)), 1000).forEach((part, i) =>
    writeFileSync(file(`embeddings-${String(i + 1).padStart(3, "0")}.sql`), `begin;\n${part.join("\n")}\ncommit;\n`),
  );
  log(`embeddings: ${senses.length} acepciones → embeddings-NNN.sql (aplicar después de carga-NNN.sql)`);
}

// ---------------------------------------------------------------------------
// Etapa 7 · Informe
// ---------------------------------------------------------------------------
function report() {
  const rows = readJsonl<EnrichedRow>(file("enriquecido.jsonl"));
  const leveled = readJsonl<LeveledEntry>(file("nivelado.jsonl"));
  const rejected = readJsonl<{ entry: LeveledEntry; errors: string[] }>(file("rechazados.jsonl"));
  const quotas = quotasFor(target);
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : "—");
  const lines: string[] = [`# Banco léxico · ${lang} · informe`, "", `Generado: ${new Date().toISOString()} · objetivo ${target} · modelo ${rows[0]?.model ?? "—"}`, ""];
  lines.push("## Cobertura por nivel", "", "| Nivel | Objetivo | Nivelado | Fichas | Con avisos |" + (lang === "zh" ? " HSK 3.0 observado |" : ""), "|---|---|---|---|---|" + (lang === "zh" ? "---|" : ""));
  for (const l of LEVELS) {
    const lv = leveled.filter((e) => e.level === l);
    const done = rows.filter((r) => r.entry.level === l);
    let hsk = "";
    if (lang === "zh") {
      const hs = lv.map((e) => e.hskLevel!).sort((a, b) => a - b);
      hsk = hs.length ? ` HSK ${hs[0]}–${hs[hs.length - 1] === 7 ? "7-9" : hs[hs.length - 1]} |` : " — |";
    }
    lines.push(`| ${l} | ${quotas[l]} | ${lv.length} | ${done.length} | ${done.filter((r) => r.warnings.length).length} |${hsk}`);
  }
  const total = rows.length;
  const warnCount = new Map<string, number>();
  for (const r of rows) for (const w of r.warnings) {
    const k = w.replace(/«.*?»|\(.*?\)|\d+/g, "…").replace(/^acepción …: /, "");
    warnCount.set(k, (warnCount.get(k) ?? 0) + 1);
  }
  lines.push("", "## Calidad", "",
    `- Fichas: ${total} de ${leveled.length} niveladas · rechazadas: ${rejected.length}`,
    `- Sin avisos (pasan a «in_review»): ${pct(rows.filter((r) => !r.warnings.length).length, total)}`,
    lang === "zh" ? `- Pinyin de la fuente (HSK): ${pct(rows.filter((r) => r.entry.pinyinNumeric).length, total)}` : `- AFI de diccionario: ${pct(rows.filter((r) => r.entry.ipa).length, total)} (el resto, generado: revisar)`,
    `- Acepciones: ${rows.reduce((a, r) => a + Math.min(3, r.item.senses.length), 0)} · ejemplos: ${rows.reduce((a, r) => a + Math.min(3, r.item.senses.length), 0)}`,
    "", "### Avisos más frecuentes", "", ...[...warnCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `- ${n} × ${k}`));
  // Muestra de revisión: todo A0-A1 se revisa; del resto, una muestra aleatoria reproducible.
  const sample = rows.filter((r) => !["A0", "A1"].includes(r.entry.level)).filter((_, i) => (i * 2654435761) % 100 < 10).slice(0, 40);
  lines.push("", "## Muestra para revisión humana (10 % de A2–C2; A0–A1 se revisan al completo)", "", "| Lema | Nivel | Categoría | Pronunciación | Acepción 1 | Ejemplo |", "|---|---|---|---|---|---|");
  for (const r of sample) {
    const s = r.item.senses[0];
    const pron = lang === "zh" ? numericToMarked(r.entry.pinyinNumeric ?? "") : r.item.pronunciation.ipa ?? "";
    lines.push(`| ${r.entry.lemma} | ${r.entry.level} | ${r.item.pos} | ${pron} | ${s.definition.replace(/\|/g, "/")} | ${s.example.text.replace(/\|/g, "/")} |`);
  }
  writeFileSync(file("informe.md"), lines.join("\n") + "\n");
  log(`informe → ${file("informe.md")}`);
}

// ---------------------------------------------------------------------------
const STAGES: Record<string, () => unknown> = { candidatos: candidates, triaje: triage, nivelar: level, enriquecer: enrich, sql, embeddings, informe: report };
(async () => {
  const run = stage === "todo" ? Object.keys(STAGES) : [stage];
  for (const s of run) {
    if (!STAGES[s]) throw new Error(`Etapa desconocida: ${s}`);
    await STAGES[s]();
  }
})().catch((e) => {
  console.error(`[${lang}] ✘ ${(e as Error).message}`);
  process.exit(1);
});
