/**
 * Práctica de gramática: coherencia del contenido (los 4 idiomas) y del corrector.
 *   npm run verificar:gramatica
 */
import assert from "node:assert/strict";
import { GRAMMAR, grammarPoint } from "../src/lib/grammar/content";
import { acceptedAnswers, diffTokens, feedbackFor, fullSentence, gradeAnswer, MAX_ATTEMPTS, normalizeAnswer, tokenize } from "../src/lib/grammar/grading";
import { GrammarProgress } from "../src/lib/grammar/progress";
import { STATIC_GRAMMAR } from "../src/lib/server/catalog";
import type { TargetLanguage } from "../src/lib/tutor/schema";

let passed = 0;
function test(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`✔ ${name}`); } catch (e) { console.error(`✘ ${name}`); throw e; }
}

const LANGS: TargetLanguage[] = ["fr", "en", "es", "zh"];
const sorted = (a: string[]) => [...a].sort();

test("Contenido: estructura de cada punto y ejercicio", () => {
  const ids = new Set<string>();
  for (const lang of LANGS) {
    const points = GRAMMAR[lang];
    assert.ok(points.length >= 5, `${lang}: al menos 5 puntos`);
    for (const p of points) {
      assert.equal(p.language, lang);
      assert.ok(p.code.startsWith(`${lang}.`), p.code);
      assert.ok(p.summary.es && p.summary.en && p.title.es && p.title.en, `${p.code}: textos`);
      assert.ok(p.examples.length >= 2, `${p.code}: ejemplos`);
      if (lang === "zh") assert.ok(p.examples.every((e) => e.phonetic), `${p.code}: pinyin en ejemplos`);
      assert.ok(p.exercises.length >= 5, `${p.code}: ejercicios`);
      assert.ok(new Set(p.exercises.map((e) => e.kind)).size >= 3, `${p.code}: variedad de ejercicios`);
      for (const ex of p.exercises) {
        const where = `${ex.id}`;
        assert.ok(!ids.has(ex.id), `${where}: id repetido`);
        ids.add(ex.id);
        assert.ok(ex.translation.es && ex.translation.en, `${where}: traducción`);
        if (ex.kind === "choice") {
          assert.ok(ex.options.includes(ex.answer), `${where}: la respuesta no está en las opciones`);
          assert.equal(new Set(ex.options).size, ex.options.length, `${where}: opciones repetidas`);
          if (ex.prompt === "___") assert.ok(ex.instruction, `${where}: sin hueco necesita enunciado`);
          else assert.equal(ex.prompt.split("___").length, 2, `${where}: un único hueco`);
        }
        if (ex.kind === "gap") assert.equal(ex.prompt.split("___").length, 2, `${where}: un único hueco`);
        if (ex.kind === "order") {
          const fromWords = lang === "zh" ? sorted(Array.from(ex.words.join(""))) : sorted(ex.words.map((w) => normalizeAnswer(w, lang)));
          for (const a of ex.answers) {
            assert.deepEqual(sorted(tokenize(a, lang)), fromWords, `${where}: «${a}» no usa exactamente las palabras dadas`);
          }
          assert.ok(!ex.answers.some((a) => normalizeAnswer(a, lang) === normalizeAnswer(ex.words.join(lang === "zh" ? "" : " "), lang)), `${where}: las palabras ya vienen ordenadas`);
        }
        if (ex.kind === "fix") {
          assert.ok(!gradeAnswer(ex, ex.sentence, lang).correct, `${where}: la frase a corregir ya es correcta`);
        }
        for (const mk of ex.mistakes ?? []) {
          assert.ok(!acceptedAnswers(ex).some((a) => normalizeAnswer(a, lang) === normalizeAnswer(mk.match, lang)), `${where}: el error «${mk.match}» es una respuesta aceptada`);
          assert.ok(mk.note.es && mk.note.en, `${where}: nota del error`);
          if (ex.kind === "choice" || ex.kind === "gap") {
            const g = gradeAnswer(ex, mk.match, lang);
            assert.equal(g.correct, false);
            assert.deepEqual(g.mistake, mk.note, `${where}: el error «${mk.match}» no se reconoce`);
          }
        }
        for (const a of acceptedAnswers(ex)) assert.ok(gradeAnswer(ex, a, lang).correct, `${where}: «${a}» debería ser correcta`);
      }
    }
  }
  console.log(`   ${ids.size} ejercicios en ${LANGS.reduce((n, l) => n + GRAMMAR[l].length, 0)} puntos`);
});

test("Contenido: cada regla que cita Lía tiene su práctica", () => {
  for (const lang of LANGS) {
    for (const g of STATIC_GRAMMAR[lang]) assert.ok(grammarPoint(g.code), `${g.code} sin práctica`);
  }
  assert.equal(grammarPoint("xx.nada"), null);
});

test("Corrector: normalización tolerante (mayúsculas, puntuación, espacios, apóstrofos)", () => {
  const fix = grammarPoint("fr.avoir.age")!.exercises.find((e) => e.id === "fr.age.4")!;
  assert.ok(gradeAnswer(fix, "j’ai trente ans", "fr").correct);
  assert.ok(gradeAnswer(fix, "  J' ai  trente ans !", "fr").correct);
  const zh = grammarPoint("zh.measure_words.bei")!.exercises.find((e) => e.id === "zh.mw.3")!;
  assert.ok(gradeAnswer(zh, "我要两杯咖啡", "zh").correct);
  assert.ok(gradeAnswer(zh, "我要 两杯 咖啡！", "zh").correct);
});

test("Corrector: señala el fragmento exacto (paso b)", () => {
  const fix = grammarPoint("fr.articles.contraction_a")!.exercises.find((e) => e.id === "fr.contraction.4")!;
  const g = gradeAnswer(fix, "On se retrouve à le café ?", "fr");
  assert.equal(g.correct, false);
  assert.deepEqual(g.wrong, ["à le"]);
  assert.deepEqual(g.missing, ["au"]);
  assert.ok(g.mistake?.es.includes("au"));
  const zh = grammarPoint("zh.measure_words.bei")!.exercises.find((e) => e.id === "zh.mw.3")!;
  const gz = gradeAnswer(zh, "我要两咖啡。", "zh");
  assert.deepEqual(gz.wrong, []);
  assert.deepEqual(gz.missing, ["杯"]);
  assert.deepEqual(diffTokens(["a", "b", "c"], ["a", "x", "c"], "en"), { wrong: ["b"], missing: ["x"], distance: 2 });
});

test("Corrector: tildes, orden y respuesta parcial", () => {
  const gap = grammarPoint("es.preterito.regular")!.exercises.find((e) => e.id === "es.pret.2")!;
  const g = gradeAnswer(gap, "escribio", "es");
  assert.equal(g.correct, false);
  assert.equal(g.accentOnly, true);
  const order = grammarPoint("en.past_simple.irregular")!.exercises.find((e) => e.id === "en.past.5")!;
  assert.ok(gradeAnswer(order, "Last night, I saw a film.", "en").correct);
  assert.equal(gradeAnswer(order, "I saw last night a film.", "en").correct, false);
});

test("Retroalimentación: cuatro pasos y revelación al tercer intento", () => {
  const point = grammarPoint("fr.articles.contraction_a")!;
  const ex = point.exercises[0];
  const g = gradeAnswer(ex, "à le", "fr");
  const f1 = feedbackFor(ex, g, 1, point, "es", "à le");
  assert.ok(f1.encouragement.length > 0);
  assert.match(f1.pinpoint, /«à le»/);
  assert.match(f1.rule, /au/);
  assert.match(f1.retry ?? "", /otra vez/);
  assert.equal(f1.reveal, null);
  const f3 = feedbackFor(ex, g, MAX_ATTEMPTS, point, "en", "à le");
  assert.equal(f3.retry, null);
  assert.equal(f3.reveal, "Je vais au cinéma.");
  assert.match(f3.rule, /always contracts/);
  // Sin error previsto: se explica la regla general del punto.
  const gap = point.exercises.find((e) => e.id === "fr.contraction.2")!;
  const f2 = feedbackFor(gap, gradeAnswer(gap, "des", "fr"), 2, point, "es", "des");
  assert.equal(f2.rule, point.summary.es);
  assert.match(f2.retry ?? "", /Pista: empieza por «a…»/);
  assert.equal(fullSentence(gap), "Nous parlons aux professeurs.");
});

test("Progreso: mejor puntuación y sesiones", () => {
  const data = new Map<string, string>();
  const store = new GrammarProgress({ getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) });
  store.record("fr", "fr.avoir.age", 3, 6);
  const p = store.record("fr", "fr.avoir.age", 5, 6);
  assert.equal(p.sessions, 2);
  assert.equal(p.best, 5 / 6);
  assert.equal(store.record("fr", "fr.avoir.age", 1, 6).best, 5 / 6);
  assert.deepEqual(store.read("en"), {});
});

console.log(`\nPráctica de gramática verificada (${passed} pruebas).`);
