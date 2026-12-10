/**
 * Etapa 6 · SQL idempotente para cargar fichas en el esquema de la fase 1.
 *
 * - Identificadores deterministas (UUID v5 sobre idioma + fuente + referencia): volver a
 *   ejecutar la carga actualiza las mismas filas en lugar de duplicarlas.
 * - Las acepciones NUNCA se borran: las tarjetas SRS de los estudiantes apuntan a ellas.
 *   Se actualizan por id; las que sobren de una ejecución anterior quedan para revisión.
 * - Estado: 'in_review' por defecto; 'draft' si la validación dejó avisos; 'published'
 *   solo con la opción --publicar (tras la revisión humana).
 */
import { createHash } from "node:crypto";
import type { EnrichedItem } from "./enriquecimiento";
import { numericToMarked, tonesOf } from "./pinyin";
import type { LeveledEntry, Lang } from "./tipos";

const NAMESPACE = "6f1c2e4a-9b7d-4c3e-8a51-2d0f6b9e7c13";

/** UUID v5 (RFC 4122) */
export function uuidV5(name: string, namespace = NAMESPACE): string {
  const ns = Buffer.from(namespace.replace(/-/g, ""), "hex");
  const h = createHash("sha1").update(Buffer.concat([ns, Buffer.from(name, "utf8")])).digest();
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString("hex");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

export const lexemeId = (e: Pick<LeveledEntry, "language" | "source" | "sourceRef">) => uuidV5(`lexeme|${e.language}|${e.source}|${e.sourceRef}`);
export const senseId = (lexId: string, index: number) => uuidV5(`sense|${lexId}|${index}`);
export const exampleId = (sId: string) => uuidV5(`example|${sId}|1`);

// --- Literales -------------------------------------------------------------
export const lit = (v: string | null | undefined) => (v == null ? "null" : `'${v.replace(/'/g, "''")}'`);
const num = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "null" : String(v));
const arr = (v: (string | number)[] | null | undefined, type: string) =>
  v == null ? "null" : `array[${v.map((x) => (typeof x === "number" ? x : lit(x))).join(",")}]::${type}`;
const json = (v: unknown) => `${lit(JSON.stringify(v))}::jsonb`;

export const DEFAULT_VARIANT: Record<Lang, string> = { en: "en-US", fr: "fr-FR", es: "es-ES", zh: "zh-CN" };

export interface LoadRecord {
  entry: LeveledEntry;
  item: EnrichedItem;
  homographIndex: number;
  status: "draft" | "in_review" | "published";
  model: string;
}

/** Sentencias para una ficha (dentro de la transacción del fichero). */
export function lexemeSql(r: LoadRecord, translationLangs: string[]): string {
  const { entry: e, item: it } = r;
  const zh = e.language === "zh";
  const id = lexemeId(e);
  const gender = zh || e.language === "en" ? null : it.gender;
  const notes = Object.fromEntries(Object.entries(it.usage_notes).filter(([, v]) => v && v.trim()));
  const measure = zh ? (e.measureWords?.length ? e.measureWords : it.measure_words.length ? it.measure_words : null) : null;
  const zipf = e.zipf != null ? Math.min(8, Math.max(0, e.zipf)) : null;
  const out: string[] = [];

  out.push(`insert into public.lexemes (id, language_code, lemma, lemma_traditional, homograph_index, pos, cefr_level, frequency_rank, zipf_frequency, registers, domains, gender, hsk_level, measure_words, usage_notes, status, source, source_ref)
values (${lit(id)}, ${lit(e.language)}, ${lit(e.lemma)}, ${lit(zh ? e.traditional ?? null : null)}, ${r.homographIndex}, ${lit(it.pos)}, ${lit(e.level)}, ${num(e.rank)}, ${num(zipf)}, ${arr(it.registers.length ? it.registers : ["neutral"], "public.register[]")}, ${arr(it.domains, "text[]")}, ${gender ? `${lit(gender)}::public.grammatical_gender` : "null"}, ${num(zh ? e.hskLevel ?? null : null)}, ${arr(measure, "text[]")}, ${json(notes)}, ${lit(r.status)}, ${lit(e.source)}, ${lit(e.sourceRef)})
on conflict (id) do update set lemma = excluded.lemma, lemma_traditional = excluded.lemma_traditional, homograph_index = excluded.homograph_index, pos = excluded.pos, cefr_level = excluded.cefr_level, frequency_rank = excluded.frequency_rank, zipf_frequency = excluded.zipf_frequency, registers = excluded.registers, domains = excluded.domains, gender = excluded.gender, hsk_level = excluded.hsk_level, measure_words = excluded.measure_words, usage_notes = excluded.usage_notes, status = case when public.lexemes.status = 'published' and excluded.status <> 'published' then public.lexemes.status else excluded.status end;`);

  // Pronunciación principal
  const ipa = zh ? null : (it.pronunciation.ipa ?? "").replace(/^[/[]|[/\]]$/g, "").trim() || null;
  const pinyinNum = zh ? e.pinyinNumeric ?? null : null;
  out.push(`insert into public.lexeme_pronunciations (lexeme_id, variant, is_primary, ipa, syllables, stressed_syllable, pinyin_marked, pinyin_numeric, tones)
values (${lit(id)}, ${lit(DEFAULT_VARIANT[e.language])}, true, ${lit(ipa)}, ${arr(zh && pinyinNum ? numericToMarked(pinyinNum).split(" ") : it.pronunciation.syllables.length ? it.pronunciation.syllables : null, "text[]")}, ${num(zh ? null : it.pronunciation.stressed_syllable)}, ${lit(pinyinNum ? numericToMarked(pinyinNum) : null)}, ${lit(pinyinNum)}, ${arr(pinyinNum ? tonesOf(pinyinNum) : null, "smallint[]")})
on conflict (lexeme_id, variant) do update set is_primary = true, ipa = excluded.ipa, syllables = excluded.syllables, stressed_syllable = excluded.stressed_syllable, pinyin_marked = excluded.pinyin_marked, pinyin_numeric = excluded.pinyin_numeric, tones = excluded.tones;`);

  // Acepciones, traducciones y ejemplos
  it.senses.slice(0, 3).forEach((s, i) => {
    const sid = senseId(id, i + 1);
    out.push(`insert into public.lexeme_senses (id, lexeme_id, sense_index, definition, cefr_level)
values (${lit(sid)}, ${lit(id)}, ${i + 1}, ${lit(s.definition.trim())}, ${s.cefr ? `${lit(s.cefr)}::public.cefr_level` : "null"})
on conflict (id) do update set definition = excluded.definition, cefr_level = excluded.cefr_level,
  embedding = case when public.lexeme_senses.definition = excluded.definition then public.lexeme_senses.embedding end,
  embedding_model = case when public.lexeme_senses.definition = excluded.definition then public.lexeme_senses.embedding_model end;`);
    const rows: string[] = [];
    for (const l of translationLangs) {
      const list = [...new Set(((s.translations as Record<string, string[]>)[l] ?? []).map((t) => t.trim()).filter(Boolean))].slice(0, 3);
      list.forEach((t, k) => rows.push(`(${lit(sid)}, ${lit(l)}, ${lit(t)}, ${k + 1})`));
    }
    if (rows.length) {
      out.push(`delete from public.sense_translations where sense_id = ${lit(sid)};
insert into public.sense_translations (sense_id, language_code, translation, rank) values ${rows.join(", ")};`);
    }
    const ex = s.example;
    out.push(`insert into public.lexeme_examples (id, sense_id, text, phonetic, translations, cefr_level, source, status)
values (${lit(exampleId(sid))}, ${lit(sid)}, ${lit(ex.text.trim())}, ${lit(ex.phonetic.trim())}, ${json(ex.translations)}, ${lit(s.cefr ?? e.level)}, ${lit(`ia:${r.model}`)}, ${lit(r.status)})
on conflict (id) do update set text = excluded.text, phonetic = excluded.phonetic, translations = excluded.translations, cefr_level = excluded.cefr_level, source = excluded.source, status = case when public.lexeme_examples.status = 'published' then public.lexeme_examples.status else excluded.status end;`);
  });
  return out.join("\n");
}

/** Homógrafos: misma (lema, categoría) en un idioma → índices 1, 2… estables por referencia. */
export function homographIndexes(records: { entry: LeveledEntry; item: EnrichedItem }[]): Map<string, number> {
  const groups = new Map<string, string[]>();
  for (const r of records) {
    const k = `${r.entry.lemma}|${r.item.pos}`;
    groups.set(k, [...(groups.get(k) ?? []), r.entry.sourceRef]);
  }
  const out = new Map<string, number>();
  for (const refs of groups.values()) [...refs].sort().forEach((ref, i) => out.set(ref, i + 1));
  return out;
}

export function embeddingSql(senseUuid: string, vector: number[], model: string): string {
  return `update public.lexeme_senses set embedding = ${lit(`[${vector.map((v) => v.toFixed(6)).join(",")}]`)}::extensions.vector, embedding_model = ${lit(model)} where id = ${lit(senseUuid)};`;
}
