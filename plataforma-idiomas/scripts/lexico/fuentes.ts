/**
 * Etapa 1 · Adaptadores de fuentes → Candidate.
 *
 *  frecuencias.jsonl  (exportar_frecuencias.py; wordfreq + simplemma)     en, fr, es
 *  complete.json      (drkameleon/complete-hsk-vocabulary, MIT)            zh
 *  CEFRLex TSV        (FLELex / ELELex / EFLLex; opcional, revisar licencia) en, fr, es
 *  Wiktextract JSONL  (kaikki.org; opcional, CC BY-SA)                     AFI de diccionario
 */
import { createReadStream, readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { createGunzip } from "node:zlib";
import { LEVELS, type Candidate, type Lang, type Level, type Pos } from "../../src/lib/lexico/tipos";

async function* lines(file: string): AsyncGenerator<string> {
  const input = file.endsWith(".gz") ? createReadStream(file).pipe(createGunzip()) : createReadStream(file);
  for await (const line of createInterface({ input, crlfDelay: Infinity })) if (line.trim()) yield line;
}

// ---------------------------------------------------------------------------
// Frecuencias (en, fr, es)
// ---------------------------------------------------------------------------
export async function readFrequencies(file: string, lang: Lang): Promise<Candidate[]> {
  const out: Candidate[] = [];
  for await (const l of lines(file)) {
    const r = JSON.parse(l) as { lemma: string; zipf: number; rank: number; forms: string[] };
    out.push({ language: lang, lemma: r.lemma, source: "wordfreq", sourceRef: r.lemma, rank: r.rank, zipf: r.zipf, forms: r.forms });
  }
  return out;
}

// ---------------------------------------------------------------------------
// HSK 3.0 (zh) · formato de complete-hsk-vocabulary (claves cortas):
//   s simplificado · l niveles ["n1","o2",…] (n = HSK 3.0, n7 = banda 7-9) · q rango de
//   frecuencia · p categorías (etiquetas ICTCLAS) · f formas [{t tradicional,
//   i {y pinyin marcado, n numérico}, m significados (CC-CEDICT), c clasificadores}]
// ---------------------------------------------------------------------------
interface HskEntry {
  s: string; l?: string[]; q?: number; p?: string[];
  f: { t?: string; i: { y?: string; n?: string }; m?: string[]; c?: string[] }[];
}

const ICTCLAS: Record<string, Pos> = {
  n: "noun", vn: "verb", v: "verb", vd: "verb", a: "adjective", ad: "adjective", an: "adjective", b: "adjective", z: "adjective",
  d: "adverb", m: "numeral", q: "classifier", qv: "classifier", qt: "classifier", mq: "classifier", r: "pronoun", p: "preposition",
  c: "conjunction", cc: "conjunction", u: "particle", y: "particle", e: "interjection", o: "interjection", t: "noun", f: "noun",
  s: "noun", l: "phrase", i: "idiom", nr: "proper_noun", ns: "proper_noun", nt: "proper_noun", nz: "proper_noun",
};

export function hskPos(tags: string[] | undefined, word: string): Pos | null {
  for (const t of tags ?? []) {
    const pos = ICTCLAS[t];
    if (!pos) continue;
    if ((pos === "idiom" || pos === "phrase") && Array.from(word).length === 4) return "chengyu";
    return pos;
  }
  return null;
}

export function readHsk(file: string): Candidate[] {
  const data = JSON.parse(readFileSync(file, "utf8")) as HskEntry[];
  const rows: Candidate[] = [];
  for (const e of data) {
    const newLevel = (e.l ?? []).map((x) => /^n(\d)$/.exec(x)?.[1]).find(Boolean);
    if (!newLevel) continue; // solo HSK 3.0
    const form = e.f[0];
    if (!form?.i?.n) continue;
    rows.push({
      language: "zh",
      lemma: e.s,
      source: "hsk3",
      sourceRef: `${e.s}|${form.i.n}`,
      rank: e.q ?? 999_999,
      hskLevel: Number(newLevel),
      traditional: form.t && form.t !== e.s ? form.t : null,
      pinyinNumeric: form.i.n.trim().toLowerCase().replace(/\s+/g, " "),
      measureWords: form.c?.length ? form.c : undefined,
      posHint: hskPos(e.p, e.s),
      glossHints: form.m?.slice(0, 3),
    });
  }
  // Rango denso por frecuencia dentro de la lista.
  rows.sort((a, b) => a.rank - b.rank).forEach((r, i) => (r.rank = i + 1));
  return rows;
}

// ---------------------------------------------------------------------------
// CEFRLex (FLELex, ELELex, EFLLex) · TSV con una columna de frecuencia por nivel.
// El nivel de una palabra es el PRIMER nivel en que aparece (criterio de CEFRLex).
// Las columnas se indican por nombre porque varían entre recursos y versiones.
// ---------------------------------------------------------------------------
export interface CefrLexOptions {
  wordColumn: string; // p. ej. "word"
  levelColumns: Partial<Record<Level, string>>; // p. ej. { A1: "freq_A1", … }
  minFrequency?: number;
}

export async function readCefrLex(file: string, opts: CefrLexOptions): Promise<Map<string, Level>> {
  const out = new Map<string, Level>();
  let header: string[] | null = null;
  for await (const l of lines(file)) {
    const cols = l.split("\t");
    if (!header) { header = cols.map((c) => c.trim()); continue; }
    const get = (name: string) => cols[header!.indexOf(name)];
    const word = get(opts.wordColumn)?.trim().toLowerCase();
    if (!word) continue;
    const first = LEVELS.find((lvl) => {
      const col = opts.levelColumns[lvl];
      return col && Number(get(col)?.replace(",", ".")) > (opts.minFrequency ?? 0);
    });
    if (first && (!out.has(word) || LEVELS.indexOf(first) < LEVELS.indexOf(out.get(word)!))) out.set(word, first);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Wiktextract (kaikki.org) · un objeto JSON por entrada: {word, pos, sounds:[{ipa, tags}]}
// Se usa solo para el AFI (de diccionario, no generado).
// ---------------------------------------------------------------------------
const VARIANT_TAGS: Record<Lang, string[]> = {
  en: ["General-American", "US"], fr: ["France", "Paris"], es: ["Spain", "Castilian"], zh: [],
};

export async function readWiktextractIpa(file: string, lang: Lang): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const prefer = VARIANT_TAGS[lang];
  for await (const l of lines(file)) {
    let e: { word?: string; lang_code?: string; sounds?: { ipa?: string; tags?: string[] }[] };
    try { e = JSON.parse(l); } catch { continue; }
    if (!e.word || (e.lang_code && e.lang_code !== lang) || !e.sounds) continue;
    const ipas = e.sounds.filter((s) => s.ipa);
    if (!ipas.length) continue;
    const best = ipas.find((s) => s.tags?.some((t) => prefer.includes(t))) ?? ipas[0];
    const ipa = best.ipa!.replace(/^[/[]|[/\]]$/g, "").trim();
    const key = e.word.toLowerCase();
    if (!out.has(key)) out.set(key, ipa);
  }
  return out;
}
