/**
 * Verifica las clases tipo Assimil: 4 diálogos por módulo en los 4 idiomas (A1→C2), es decir, 216 clases
 * por idioma con los repasos; reparto con voz, longitud mínima según el nivel, notas que remiten a líneas
 * existentes, expresiones nuevas (al menos 3 por diálogo, presentes en el texto y nunca vistas antes en
 * el curso), ejercicios, pinyin completo, temas con ilustración, uso del vocabulario y huecos generables.
 * PARCIAL=1 permite módulos con menos diálogos (mientras se escriben).
 */
import assert from "node:assert/strict";
import { courseModules, highlightWords, moduleWords } from "../src/lib/course";
import { DIALOGUES_PER_MODULE, LESSONS_PER_MODULE, gapItems, loadLessons } from "../src/lib/course/lessons";
import { LESSON_THEMES } from "../src/components/course/lesson-art";
import { loadBigDeck } from "../src/lib/srs/decks/mil";
import { demoWords, registerBigDeck } from "../src/lib/srs/demo-deck";
import type { TargetLanguage } from "../src/lib/tutor/schema";

const LANGS: TargetLanguage[] = ["fr", "en", "es", "zh"];
const MIN_LINES: Record<string, number> = { A1: 6, A2: 7, B1: 8, B2: 8, C1: 8, C2: 8 };
const PARCIAL = process.env.PARCIAL === "1";
const HAN = /\p{Script=Han}/gu;

async function main() {
  const themes = new Set(LESSON_THEMES);
  for (const lang of LANGS) {
    registerBigDeck(lang, await loadBigDeck(lang));
    const words = demoWords(lang, lang === "es" ? "en" : "es");
    const bank = await loadLessons(lang);
    const mods = courseModules(lang);
    const ids = new Set(mods.map((m) => m.id));
    for (const k of Object.keys(bank)) assert.ok(ids.has(k), `${lang}: módulo inexistente ${k}`);
    let lessons = 0;
    let lines = 0;
    let hits = 0;
    let exprs = 0;
    const titles = new Set<string>();
    // Expresiones ya presentadas en el curso (se recorren los módulos en orden).
    const seenExpr = new Map<string, string>();
    const norm = (t: string) => t.toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}']+/gu, " ").trim();
    for (const m of mods) {
      const list = bank[m.id] ?? [];
      if (PARCIAL) assert.ok(list.length >= 2, `${lang} ${m.id}: ${list.length} diálogos`);
      else assert.equal(list.length, DIALOGUES_PER_MODULE, `${lang} ${m.id}: ${list.length} diálogos (se esperan ${DIALOGUES_PER_MODULE})`);
      // Vocabulario del curso hasta este módulo (el del nivel y los anteriores).
      const modWords = mods.filter((x) => x.order <= m.order).flatMap((x) => moduleWords(words, x));
      for (const l of list) {
        const where = `${lang} ${l.id}`;
        if (lang !== "zh") {
          // Pronunciación (AFI) generada para cada línea y ejercicio: si falta, hay que regenerarla.
          for (const x of [...l.lines, ...l.exercises]) {
            assert.ok(x.ipa && x.ipa.length >= 2, `${where}: sin pronunciación para «${x.text}» (npm run generar:pron-clases)`);
            assert.ok(!/[A-Z0-9]/.test(x.ipa!), `${where}: pronunciación con letras o cifras sin convertir «${x.ipa}»`);
          }
        }
        assert.ok(!titles.has(l.title), `${where}: título repetido «${l.title}»`);
        titles.add(l.title);
        assert.ok(themes.has(l.theme), `${where}: tema sin ilustración «${l.theme}»`);
        const cast = Object.keys(l.cast);
        assert.ok(cast.length >= 2, `${where}: el diálogo necesita al menos 2 personajes`);
        for (const c of cast) assert.ok(l.lines.some((x) => x.speaker === c), `${where}: «${c}» no habla`);
        assert.ok(l.lines.length >= MIN_LINES[m.level], `${where}: ${l.lines.length} líneas (mín. ${MIN_LINES[m.level]})`);
        assert.ok(l.lines.length <= 14, `${where}: diálogo demasiado largo`);
        for (let i = 1; i < l.lines.length; i++) assert.ok(l.lines[i].speaker !== l.lines[i - 1].speaker || l.lines.length > 10, `${where}: línea ${i + 1} repite personaje`);
        assert.ok(l.notes.length >= 2, `${where}: mínimo 2 notas`);
        for (const n of l.notes) for (const r of n.refs) assert.ok(r >= 1 && r <= l.lines.length, `${where}: nota remite a la línea ${r}`);
        assert.ok(l.exercises.length >= 3, `${where}: mínimo 3 ejercicios`);
        // Expresiones nuevas: al menos 3, que salgan en el diálogo y que no se hayan presentado antes.
        if (!PARCIAL || l.expressions.length) {
          assert.ok(l.expressions.length >= 3, `${where}: ${l.expressions.length} expresiones nuevas (mín. 3)`);
          const dialogue = norm(l.lines.map((x) => x.text).join(" | "));
          for (const e of l.expressions) {
            const k = norm(e.text);
            assert.ok(k.length >= 2, `${where}: expresión vacía`);
            assert.ok(lang === "zh" ? dialogue.replace(/ /g, "").includes(k.replace(/ /g, "")) : ` ${dialogue} `.includes(` ${k} `), `${where}: «${e.text}» no aparece en el diálogo`);
            assert.ok(!seenExpr.has(k), `${where}: «${e.text}» ya se presentó en ${seenExpr.get(k)}`);
            seenExpr.set(k, l.id);
            if (lang !== "zh") assert.ok(e.ipa && !/[A-Z0-9]/.test(e.ipa), `${where}: «${e.text}» sin pronunciación (npm run generar:pron-clases)`);
            else {
              const han = e.text.match(HAN)?.length ?? 0;
              const syls = (e.pinyin ?? "").replace(/[^\p{L}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
              const erhua = syls.filter((y) => /r$/.test(y) && !/^[eēéěè]r$/.test(y)).length;
              assert.equal(syls.length + erhua, han, `${where}: pinyin de la expresión «${e.text}»`);
            }
            exprs++;
          }
        }
        if (lang === "zh") {
          for (const x of [...l.lines, ...l.exercises]) {
            const han = x.text.match(HAN)?.length ?? 0;
            const syls = (x.pinyin ?? "").replace(/[^\p{L}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
            // Erhua: «哪儿» = «nǎr» (una sílaba para dos caracteres).
            const erhua = syls.filter((y) => /r$/.test(y) && !/^[eēéěè]r$/.test(y)).length;
            const syl = syls.length + erhua;
            assert.ok(han > 0, `${where}: «${x.text}» sin caracteres`);
            assert.ok(erhua <= (x.text.match(/儿/g)?.length ?? 0), `${where}: erhua sin 儿 «${x.text}»`);
            assert.equal(syl, han, `${where}: pinyin con ${syl} sílabas para ${han} caracteres «${x.text}»`);
          }
        }
        let lessonHits = 0;
        for (const x of l.lines) {
          const parts = highlightWords(x.text, modWords, lang);
          assert.equal(parts.map((p) => p.text).join(""), x.text);
          lessonHits += parts.filter((p) => p.hit).length;
        }
        hits += lessonHits;
        assert.ok(lessonHits >= 3, `${where}: el diálogo apenas usa el vocabulario del curso (${lessonHits})`);
        const known = (t: string) => highlightWords(t, modWords, lang).filter((p) => p.hit).map((p) => p.text);
        const gaps = gapItems(l, lang, known);
        assert.ok(gaps.length >= 2, `${where}: solo ${gaps.length} huecos`);
        for (const g of gaps) assert.equal(g.before + g.answer + g.after, g.line.text);
        lessons++;
        lines += l.lines.length;
      }
    }
    if (!PARCIAL) assert.equal(lessons, 36 * DIALOGUES_PER_MODULE, `${lang}: ${36 * DIALOGUES_PER_MODULE} diálogos`);
    const total = lessons + Math.ceil(lessons / 2);
    if (!PARCIAL) assert.ok(total >= 200 && total === 36 * LESSONS_PER_MODULE, `${lang}: ${total} clases en total`);
    console.log(`${lang}: ${lessons} diálogos (${total} clases con los repasos), ${lines} líneas, ${exprs} expresiones nuevas, ${hits} palabras del vocabulario enlazadas`);
  }
  console.log("Clases verificadas.");
}
main().catch((e) => { console.error(e); process.exit(1); });
