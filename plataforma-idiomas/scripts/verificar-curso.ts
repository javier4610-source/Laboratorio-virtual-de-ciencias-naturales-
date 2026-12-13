/** Verifica el curso: 6 módulos por nivel en los 4 idiomas, vocabulario (tres tandas, la 3.ª coloquial), frases, ejemplos y ejercicios. */
import assert from "node:assert/strict";
import { COURSE_LEVELS, courseModules, highlightWords, isColloquial, listeningItems, moduleWords, normalizeAnswer, verdict } from "../src/lib/course";
import { loadSentences } from "../src/lib/course/sentences";
import { loadBigDeck } from "../src/lib/srs/decks/mil";
import { demoWords, registerBigDeck } from "../src/lib/srs/demo-deck";
import { GRAMMAR } from "../src/lib/grammar/content";
import type { TargetLanguage } from "../src/lib/tutor/schema";

const LANGS: TargetLanguage[] = ["fr", "en", "es", "zh"];

async function main() {
  for (const lang of LANGS) {
    const big = await loadBigDeck(lang);
    assert.ok(big.filter((e) => e.wave === 2).length >= 2000, `${lang}: falta la 2.ª tanda`);
    assert.ok(big.filter((e) => e.wave === 3).length >= 1000, `${lang}: faltan las expresiones coloquiales`);
    registerBigDeck(lang, big);
    const bank = await loadSentences(lang);
    let hits = 0;
    const words = demoWords(lang, lang === "es" ? "en" : "es");
    const mods = courseModules(lang);
    assert.equal(mods.length, 36, `${lang}: 36 módulos`);
    const codes = new Set(GRAMMAR[lang].map((g) => g.code));
    let minWords = Infinity;
    const seen = new Set<string>();
    for (const level of COURSE_LEVELS) {
      const ofLevel = mods.filter((m) => m.level === level);
      assert.equal(ofLevel.length, 6, `${lang} ${level}: 6 módulos`);
      for (const m of ofLevel) {
        assert.ok(!seen.has(m.grammar.title), `${lang}: punto gramatical repetido «${m.grammar.title}»`);
        seen.add(m.grammar.title);
        assert.equal(m.grammar.examples.length, 3);
        for (const e of m.grammar.examples) {
          assert.ok(e.text && e.translation, `${lang} ${m.id}: ejemplo incompleto`);
          if (lang === "zh") assert.ok(e.pinyin && /[一-鿿]/.test(e.text), `${m.id}: falta pinyin o caracteres`);
        }
        if (m.grammar.code) assert.ok(codes.has(m.grammar.code), `${lang} ${m.id}: código de práctica inexistente ${m.grammar.code}`);
        const w = moduleWords(words, m);
        minWords = Math.min(minWords, w.length);
        assert.ok(w.length >= 10, `${lang} ${m.id}: solo ${w.length} palabras`);
        // Las tres tandas y la base se reparten por todos los módulos.
        assert.ok(w.some((x) => x.wave === 2), `${lang} ${m.id}: sin palabras de la 2.ª tanda`);
        assert.ok(w.some(isColloquial), `${lang} ${m.id}: sin expresiones coloquiales`);
        const sentences = bank[m.id] ?? [];
        assert.equal(sentences.length, 8, `${lang} ${m.id}: 8 frases completas`);
        for (const f of sentences) {
          assert.ok(f.text.length > 3 && f.translation, `${lang} ${m.id}: frase incompleta`);
          if (lang === "zh") assert.ok(f.pinyin && /[一-鿿]/.test(f.text), `${m.id}: frase sin pinyin`);
          const parts = highlightWords(f.text, words, lang);
          assert.equal(parts.map((p) => p.text).join(""), f.text, `${lang} ${m.id}: el resaltado altera la frase`);
          hits += parts.filter((p) => p.hit).length;
        }
        const items = listeningItems(lang, m, w, bank);
        assert.equal(items.length, 12, `${lang} ${m.id}: 12 ejercicios de escucha`);
        assert.equal(items.filter((i) => i.id.startsWith("f-")).length, 3, `${lang} ${m.id}: 3 frases en la escucha`);
        for (const it of items) {
          assert.ok(it.options.includes(it.answer));
          assert.equal(new Set(it.options).size, it.options.length, `${lang} ${m.id}: opciones repetidas`);
          assert.ok(it.options.length >= 3);
        }
        // Mismo módulo → mismos ejercicios (deterministas).
        assert.deepEqual(listeningItems(lang, m, w, bank).map((i) => i.id), items.map((i) => i.id));
      }
    }
    // Todo el vocabulario del nivel cae en algún módulo, sin solaparse.
    const all = mods.flatMap((m) => moduleWords(words, m).map((w) => w.senseId));
    assert.equal(new Set(all).size, all.length, `${lang}: palabras repetidas entre módulos`);
    assert.equal(all.length, words.length, `${lang}: palabras fuera del curso`);
    assert.ok(hits > 36 * 8, `${lang}: las frases apenas usan el vocabulario (${hits})`);
    console.log(`${lang}: 36 módulos, ${all.length} palabras (mín. ${minWords} por módulo), 288 frases, ${hits} palabras enlazadas`);
  }
  assert.equal(verdict("Je suis Ana, je suis etudiante", "Je suis Ana, je suis étudiante.", "fr"), "correct");
  assert.equal(verdict("je suis ana etudiante", "Je suis Ana, je suis étudiante.", "fr"), "close");
  assert.equal(verdict("bonjour", "Je suis Ana, je suis étudiante.", "fr"), "retry");
  assert.equal(normalizeAnswer("我叫安娜，我是学生。", "zh"), "我叫安娜我是学生");
  console.log("Curso verificado.");
}
main().catch((e) => { console.error(e); process.exit(1); });
