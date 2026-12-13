/**
 * Pruebas del entrenador de vocabulario (sin red ni base de datos):
 * planificador FSRS, corrección de respuestas, orden de la sesión, almacén local,
 * mazo de demostración y conversión de filas de la base de datos.
 *
 *   npm run verificar:srs
 */
import assert from "node:assert/strict";
import { formatInterval, newMemory, pgIntervalsToSteps, preview, retrievability, review } from "../src/lib/srs/scheduler";
import { checkAnswer, checkTones } from "../src/lib/srs/answer";
import { afterReview, nextCard, startSession } from "../src/lib/srs/session";
import { LocalSrsStore, type KeyValueStorage } from "../src/lib/srs/local-store";
import { demoWords, DEMO_DECK_SIZE, registerBigDeck } from "../src/lib/srs/demo-deck";
import { LEVELS, parseCompact } from "../src/lib/srs/decks/mil/parse";
import frA from "../src/lib/srs/decks/mil/fr-a";
import frB from "../src/lib/srs/decks/mil/fr-b";
import frC from "../src/lib/srs/decks/mil/fr-c";
import enA from "../src/lib/srs/decks/mil/en-a";
import enB from "../src/lib/srs/decks/mil/en-b";
import enC from "../src/lib/srs/decks/mil/en-c";
import esA from "../src/lib/srs/decks/mil/es-a";
import esB from "../src/lib/srs/decks/mil/es-b";
import esC from "../src/lib/srs/decks/mil/es-c";
import zhA from "../src/lib/srs/decks/mil/zh-a";
import zhB from "../src/lib/srs/decks/mil/zh-b";
import zhC from "../src/lib/srs/decks/mil/zh-c";
import frD from "../src/lib/srs/decks/mil/fr-d";
import frE from "../src/lib/srs/decks/mil/fr-e";
import frF from "../src/lib/srs/decks/mil/fr-f";
import enD from "../src/lib/srs/decks/mil/en-d";
import enE from "../src/lib/srs/decks/mil/en-e";
import enF from "../src/lib/srs/decks/mil/en-f";
import esD from "../src/lib/srs/decks/mil/es-d";
import esE from "../src/lib/srs/decks/mil/es-e";
import esF from "../src/lib/srs/decks/mil/es-f";
import zhD from "../src/lib/srs/decks/mil/zh-d";
import zhE from "../src/lib/srs/decks/mil/zh-e";
import zhF from "../src/lib/srs/decks/mil/zh-f";
import frG from "../src/lib/srs/decks/mil/fr-g";
import frH from "../src/lib/srs/decks/mil/fr-h";
import frI from "../src/lib/srs/decks/mil/fr-i";
import frJ from "../src/lib/srs/decks/mil/fr-j";
import enG from "../src/lib/srs/decks/mil/en-g";
import enH from "../src/lib/srs/decks/mil/en-h";
import enI from "../src/lib/srs/decks/mil/en-i";
import enJ from "../src/lib/srs/decks/mil/en-j";
import esG from "../src/lib/srs/decks/mil/es-g";
import esH from "../src/lib/srs/decks/mil/es-h";
import esI from "../src/lib/srs/decks/mil/es-i";
import esJ from "../src/lib/srs/decks/mil/es-j";
import zhG from "../src/lib/srs/decks/mil/zh-g";
import zhH from "../src/lib/srs/decks/mil/zh-h";
import zhI from "../src/lib/srs/decks/mil/zh-i";
import zhJ from "../src/lib/srs/decks/mil/zh-j";
import { cardFromRow, clozeTarget, distractors, splitCloze, tonesFromMarked, type CardDetailRow } from "../src/lib/srs/content";
import { hanCount } from "../src/lib/lexico/pinyin";
import { DEFAULT_PARAMS, type TrainerCard } from "../src/lib/srs/types";
import type { TargetLanguage } from "../src/lib/tutor/schema";

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`✔ ${name}`);
  } catch (e) {
    console.error(`✘ ${name}`);
    throw e;
  }
}

const T0 = new Date("2026-12-10T09:00:00Z");
const minutes = (a: Date | string, b: Date | string) => (new Date(b).getTime() - new Date(a).getTime()) / 60_000;
const P = { ...DEFAULT_PARAMS, enableFuzz: false };

// ---------------------------------------------------------------------------
test("FSRS: nueva → Bien entra en aprendizaje (10 min) y luego pasa a repaso", () => {
  const m0 = newMemory(T0);
  assert.equal(m0.state, "new");
  const a = review(m0, 3, T0, P);
  assert.equal(a.memory.state, "learning");
  assert.equal(minutes(T0, a.memory.due), 10);
  assert.equal(a.memory.reps, 1);
  assert.equal(a.memory.lastReview, T0.toISOString());
  assert.equal(a.rpc.p_new_state, "learning");
  assert.equal(a.rpc.p_learning_step, a.memory.learningStep);
  const t1 = new Date(a.memory.due);
  const b = review(a.memory, 3, t1, P);
  assert.equal(b.memory.state, "review");
  assert.ok(b.memory.scheduledDays >= 1, `intervalo ${b.memory.scheduledDays}`);
  assert.equal(b.memory.reps, 2);
});

test("FSRS: «Fácil» en una nueva gradúa directamente; los botones están ordenados", () => {
  const m0 = newMemory(T0);
  const p = preview(m0, T0, P);
  assert.ok(p[1] < p[2] && p[2] < p[3] && p[3] < p[4], "Otra vez < Difícil < Bien < Fácil");
  assert.equal(review(m0, 4, T0, P).memory.state, "review");
  assert.equal(formatInterval(T0, p[1]), "1 min");
  assert.equal(formatInterval(T0, p[3]), "10 min");
});

test("FSRS: «Otra vez» sobre una tarjeta en repaso cuenta un lapso y reaprende", () => {
  let m = review(newMemory(T0), 4, T0, P).memory;
  const due = new Date(m.due);
  const r = review(m, 1, due, P);
  assert.equal(r.memory.state, "relearning");
  assert.equal(r.memory.lapses, 1);
  assert.equal(minutes(due, r.memory.due), 10);
  m = r.memory;
  assert.ok((retrievability(m, due, P) ?? 0) > 0);
  assert.equal(retrievability(newMemory(T0), T0, P), null);
});

test("FSRS: la estabilidad crece con repasos correctos sucesivos", () => {
  let m = review(newMemory(T0), 4, T0, P).memory;
  let last = m.scheduledDays;
  for (let i = 0; i < 4; i++) {
    m = review(m, 3, new Date(m.due), P).memory;
    assert.ok(m.scheduledDays > last, `${m.scheduledDays} > ${last}`);
    last = m.scheduledDays;
  }
});

test("Intervalos: formato en español y pasos desde Postgres", () => {
  assert.equal(formatInterval(T0, new Date(T0.getTime() + 20_000)), "<1 min");
  assert.equal(formatInterval(T0, new Date(T0.getTime() + 3 * 3600_000)), "3 h");
  assert.equal(formatInterval(T0, new Date(T0.getTime() + 2 * 86400_000)), "2 d");
  assert.equal(formatInterval(T0, new Date(T0.getTime() + 45 * 86400_000)), "1,5 mes");
  assert.equal(formatInterval(T0, new Date(T0.getTime() + 400 * 86400_000)), "1,1 año");
  assert.deepEqual(pgIntervalsToSteps(["00:01:00", "00:10:00", "01:00:00", "1 day", "2 days 12:00:00"]), ["1m", "10m", "1h", "1d", "60h"]);
  assert.deepEqual(pgIntervalsToSteps(["1 minute", "10 mins"]), ["1m", "10m"]);
  assert.equal(pgIntervalsToSteps("x"), null);
});

// ---------------------------------------------------------------------------
test("Respuestas: mayúsculas, artículos, tildes y erratas", () => {
  assert.equal(checkAnswer("Chat", ["chat"], "fr").verdict, "exact");
  assert.equal(checkAnswer("le chat", ["chat"], "fr").verdict, "exact");
  assert.equal(checkAnswer("chat", ["le chat"], "fr").verdict, "article");
  assert.equal(checkAnswer("l'eau", ["eau"], "fr").verdict, "exact");
  const accent = checkAnswer("pequeno", ["pequeño"], "es");
  assert.equal(accent.verdict, "accent");
  assert.equal(accent.suggested, 2);
  assert.equal(checkAnswer("travailer", ["travailler"], "fr").verdict, "typo");
  assert.equal(checkAnswer("chien", ["chat"], "fr").verdict, "wrong");
  assert.equal(checkAnswer("ca", ["ça"], "fr").verdict, "accent");
  assert.equal(checkAnswer("dgo", ["dog"], "en").verdict, "wrong", "sin erratas en palabras cortas");
  assert.equal(checkAnswer("  ", ["dog"], "en").verdict, "empty");
  assert.equal(checkAnswer("thank you!", ["thank you"], "en").verdict, "exact");
  assert.equal(checkAnswer("to eat", ["eat"], "en").verdict, "exact");
});

test("Respuestas en chino: caracteres, pinyin numérico o marcado, tonos", () => {
  assert.equal(checkAnswer("你好", ["你好"], "zh", "nǐ hǎo").verdict, "exact");
  assert.equal(checkAnswer("ni3 hao3", ["你好"], "zh", "nǐ hǎo").verdict, "exact");
  assert.equal(checkAnswer("ni3hao3", ["你好"], "zh", "nǐ hǎo").verdict, "exact");
  assert.equal(checkAnswer("nǐ hǎo", ["你好"], "zh", "nǐ hǎo").verdict, "exact");
  const t = checkAnswer("ni hao", ["你好"], "zh", "nǐ hǎo");
  assert.equal(t.verdict, "tones");
  assert.equal(t.suggested, 2);
  assert.equal(checkAnswer("ni2 hao3", ["你好"], "zh", "nǐ hǎo").verdict, "tones");
  assert.equal(checkAnswer("xie4 xie5", ["谢谢"], "zh", "xiè xie").verdict, "exact");
  assert.equal(checkAnswer("lü4", ["绿"], "zh", "lǜ").verdict, "exact");
  assert.equal(checkAnswer("lv4", ["绿"], "zh", "lǜ").verdict, "exact");
  assert.equal(checkAnswer("他好", ["你好"], "zh", "nǐ hǎo").verdict, "wrong");
  const tones = checkTones([3, 3], [3, 3]);
  assert.equal(tones.verdict, "exact");
  assert.deepEqual(checkTones([3, 2], [3, 3]).perSyllable, [true, false]);
  assert.equal(checkTones([3, 2], [3, 3]).suggested, 2);
  assert.equal(checkTones([2], [3]).suggested, 1);
});

// ---------------------------------------------------------------------------
const word = (senseId: string) => ({ ...demoWords("fr", "es")[0], senseId });
const card = (id: string, senseId: string, state: "new" | "review" | "learning", dueMin = -1): TrainerCard => ({
  id,
  type: "recognition",
  word: word(senseId),
  memory: { ...newMemory(T0), state, due: new Date(T0.getTime() + dueMin * 60_000).toISOString() },
});

test("Sesión: repasos primero, una nueva cada cuatro", () => {
  const cards = [
    card("n1", "s-n1", "new"), card("n2", "s-n2", "new"),
    ...[1, 2, 3, 4, 5].map((i) => card(`r${i}`, `s-r${i}`, "review", -i)),
  ];
  const s = startSession(cards);
  assert.deepEqual(s.queue.map((c) => c.id), ["r5", "r4", "r3", "r2", "n1", "r1", "n2"]);
});

test("Sesión: las tarjetas en aprendizaje vuelven al vencer y se adelantan al final", () => {
  let s = startSession([card("a", "sa", "new"), card("b", "sb", "new")]);
  const first = nextCard(s, T0)!;
  assert.equal(first.card.id, "a");
  const reviewedA = { ...first.card, memory: review(first.card.memory, 3, T0, P).memory }; // vuelve en 10 min
  s = afterReview(first.state, reviewedA, 3, T0);
  assert.equal(s.pending.length, 1);
  const second = nextCard(s, T0)!;
  assert.equal(second.card.id, "b");
  const graduatedB = { ...second.card, memory: review(second.card.memory, 4, T0, P).memory }; // días
  s = afterReview(second.state, graduatedB, 4, T0);
  assert.equal(s.pending.length, 1, "la graduada no vuelve hoy");
  const third = nextCard(s, T0)!; // nada más: se adelanta «a» (vence en 10 min ≤ 20)
  assert.equal(third.card.id, "a");
  s = afterReview(third.state, { ...third.card, memory: review(third.card.memory, 4, T0, P).memory }, 4, T0);
  assert.equal(nextCard(s, T0), null);
  assert.equal(s.done, 3);
});

test("Sesión: evita dos tarjetas seguidas de la misma palabra", () => {
  const same = [card("x1", "palabra", "review", -5), { ...card("x2", "palabra", "review", -4), type: "recall" as const }, card("y", "otra", "review", -3)];
  const s = startSession(same);
  const a = nextCard(s, T0)!;
  const b = nextCard(a.state, T0)!;
  assert.equal(a.card.word.senseId, "palabra");
  assert.equal(b.card.id, "y");
});

// ---------------------------------------------------------------------------
class MemoryStorage implements KeyValueStorage {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
}

test("Almacén local: cupo diario de nuevas, desbloqueo y estadísticas", () => {
  const storage = new MemoryStorage();
  const store = new LocalSrsStore(storage);
  const q = store.load("fr", "es", T0);
  assert.equal(q.stats.total, DEMO_DECK_SIZE);
  assert.equal(q.cards.length, 10, "10 nuevas al día en modo local");
  assert.ok(q.cards.every((c) => c.type === "recognition" && c.memory.state === "new"));

  const manger = q.cards.find((c) => c.word.lemma === "manger")!;
  const r = store.review("fr", manger, 4, T0);
  assert.equal(r.card.memory.state, "review");
  assert.equal(r.unlocked, 3, "escritura, escucha y en contexto");
  const after = store.load("fr", "es", T0);
  assert.equal(after.stats.total, DEMO_DECK_SIZE + 3);
  assert.equal(after.stats.reviewsToday, 1);
  // 15 − 1 + 3 nuevas, pero quedan 9 del cupo de hoy.
  assert.equal(after.cards.filter((c) => c.memory.state === "new").length, 9);

  // Repetir con el estado antiguo (otra pestaña) se rechaza.
  assert.throws(() => store.review("fr", manger, 3, T0), /cambió/);

  // Al día siguiente vuelve el cupo; la graduada aún no vence.
  const tomorrow = new Date(T0.getTime() + 86400_000);
  const next = store.load("fr", "es", tomorrow);
  assert.equal(next.cards.filter((c) => c.memory.state === "new").length, 10);
  assert.ok(!next.cards.some((c) => c.id === manger.id));
});

test("Almacén local: el chino desbloquea la tarjeta de tonos; sin ejemplo no hay huecos", () => {
  const store = new LocalSrsStore(new MemoryStorage());
  const q = store.load("zh", "es", T0);
  const r = store.review("zh", q.cards.find((c) => c.word.lemma === "你好")!, 4, T0);
  assert.equal(r.unlocked, 4);
  const types = store.load("zh", "es", T0).cards.filter((c) => c.word.lemma === "你好").map((c) => c.type).sort();
  assert.deepEqual(types, ["cloze", "listening", "recall", "tone"]);

  const added = store.addWord("zh", {
    lemma: "苹果", lemmaAlt: null, pos: "noun", gender: null, level: "A1", phonetic: "píng guǒ",
    tones: tonesFromMarked("píng guǒ", 2), translations: ["manzana"], definition: null, example: null,
  }, T0);
  assert.equal(added.added, true);
  assert.equal(store.addWord("zh", { lemma: "苹果", lemmaAlt: null, pos: "noun", gender: null, level: "A1", phonetic: "", tones: null, translations: [], definition: null, example: null }).added, false);
  assert.equal(store.addWord("zh", { lemma: "你好", lemmaAlt: null, pos: "phrase", gender: null, level: "A1", phonetic: "", tones: null, translations: [], definition: null, example: null }).added, false, "ya está en el mazo de demostración");
  const apple = store.load("zh", "es", new Date(T0.getTime() + 86400_000)).cards.find((c) => c.word.lemma === "苹果")!;
  const ra = store.review("zh", apple, 4, new Date(T0.getTime() + 86400_000));
  assert.equal(ra.unlocked, 3, "escritura, escucha y tonos (sin ejemplo)");
});

// ---------------------------------------------------------------------------
test("Almacén local: las palabras nuevas respetan el nivel elegido", () => {
  const store = new LocalSrsStore(new MemoryStorage());
  const a1 = store.load("fr", "es", T0, "A1");
  assert.equal(a1.stats.total, 55, "solo las A1 tienen tarjeta");
  assert.ok(a1.cards.every((c) => c.word.level === "A1"));
  assert.equal(a1.cards[0].word.lemma, "bonjour", "orden del mazo");
  const b1 = store.load("fr", "es", T0, "B1");
  assert.equal(b1.stats.total, DEMO_DECK_SIZE, "al subir a B1 entran A2 y B1");
  const back = store.load("fr", "es", T0, "A1");
  assert.ok(back.cards.every((c) => c.word.level === "A1"), "al bajar de nivel, las nuevas de B1 no salen");
});

test("Mazo de demostración: completo y coherente en los cuatro idiomas", () => {
  for (const lang of ["fr", "es", "en", "zh"] as TargetLanguage[]) {
    for (const explainIn of ["es", "en", "fr", "pt"]) {
      if (explainIn === lang) continue;
      const words = demoWords(lang, explainIn);
      assert.equal(words.length, DEMO_DECK_SIZE, lang);
      assert.equal(new Set(words.map((w) => w.lemma)).size, words.length, `${lang}: lemas repetidos`);
      for (const w of words) {
        const where = `${lang}/${w.lemma}`;
        assert.ok(w.translations.length > 0, `${where}: sin traducción (${explainIn})`);
        assert.ok(w.example && w.example.translation, `${where}: ejemplo sin traducción`);
        assert.ok(clozeTarget(w), `${where}: el ejemplo no contiene «${w.example?.target}»`);
        assert.ok(!/[/\[\]]/.test(w.phonetic), `${where}: fonética con barras`);
        if (lang === "zh") {
          assert.equal(w.tones?.length, hanCount(w.lemma), `${where}: tonos ≠ caracteres`);
          assert.equal(w.phonetic.split(" ").length, w.tones?.length, `${where}: sílabas ≠ tonos`);
        } else {
          assert.equal(w.tones, null);
        }
      }
    }
  }
  // Las traducciones se piden en el idioma de explicación cuando existe.
  assert.deepEqual(demoWords("fr", "en")[1].translations, ["thank you", "thanks"]);
  assert.deepEqual(demoWords("es", "fr")[0].translations, ["bonjour", "salut"]);
});

test("Contenido: huecos, distractores y filas de la base de datos", () => {
  const [fr0, fr1, , , , , manger] = demoWords("fr", "es");
  assert.deepEqual(splitCloze(manger), ["Nous ", "mangeons", " à midi."]);
  assert.deepEqual(splitCloze(fr0), ["", "Bonjour", ", je m'appelle Léa."]);
  const c: TrainerCard = { id: "c1", type: "listening", word: fr1, memory: newMemory(T0) };
  const ds = distractors(c, demoWords("fr", "es"), 3);
  assert.equal(ds.length, 3);
  assert.ok(!ds.includes("gracias"));
  assert.deepEqual(distractors(c, demoWords("fr", "es"), 3), ds, "determinista");

  const row: CardDetailRow = {
    id: "00000000-0000-0000-0000-000000000001", card_type: "cloze", state: "review", due: "2026-12-12T09:00:00+00:00",
    stability: 2.3, difficulty: 5.1, elapsed_days: 0, scheduled_days: 2, learning_step: 0, reps: 2, lapses: 0,
    last_review_at: "2026-12-10T09:00:00.123+00:00", sense_id: "s1", language_code: "fr", lemma: "manger",
    lemma_traditional: null, pos: "verb", gender: null, cefr_level: "A1", definition: "Prendre de la nourriture.",
    ipa: "mɑ̃.ʒe", pinyin_numeric: null, pinyin_marked: null, tones: null, translations: ["comer"],
    example: { text: "Nous mangeons à midi.", phonetic: null, translation: "Comemos a mediodía.", tokens: [{ surface: "Nous", lemma: "nous" }, { surface: "mangeons", lemma: "manger" }] },
  };
  const tc = cardFromRow(row);
  assert.equal(tc.word.example?.target, "mangeons");
  assert.equal(tc.memory.lastReview, "2026-12-10T09:00:00.123Z");
  assert.equal(tc.memory.state, "review");
  const zh = cardFromRow({ ...row, language_code: "zh", lemma: "水", ipa: null, pinyin_numeric: "shui3", pinyin_marked: null, tones: null, example: null });
  assert.equal(zh.word.phonetic, "shuǐ");
  assert.deepEqual(zh.word.tones, [3]);
  assert.deepEqual(tonesFromMarked("jīn tiān"), [1, 1]);
  assert.deepEqual(tonesFromMarked("péngyou"), [2]);
  assert.equal(tonesFromMarked("péngyou", 2), null);
  assert.deepEqual(tonesFromMarked("xiè xie"), [4, 5]);
});

// ---------------------------------------------------------------------------
// Va al final: registrar la ampliación cambia demoWords() para el resto del proceso.
test("Ampliación: 1.ª (+1000), 2.ª (+2000) y 3.ª tanda coloquial (+1000) por idioma, de A1 a C2, sin repetir", () => {
  const SRC: Record<TargetLanguage, string[]> = {
    fr: [frA, frB, frC], en: [enA, enB, enC], es: [esA, esB, esC], zh: [zhA, zhB, zhC],
  };
  const SRC2: Record<TargetLanguage, string[]> = {
    fr: [frD, frE, frF], en: [enD, enE, enF], es: [esD, esE, esF], zh: [zhD, zhE, zhF],
  };
  const SRC3: Record<TargetLanguage, string[]> = {
    fr: [frG, frH, frI, frJ], en: [enG, enH, enI, enJ], es: [esG, esH, esI, esJ], zh: [zhG, zhH, zhI, zhJ],
  };
  for (const lang of ["fr", "en", "es", "zh"] as TargetLanguage[]) {
    const base = demoWords(lang, lang === "es" ? "en" : "es");
    const w1 = parseCompact(lang, SRC[lang].join("\n"), 1);
    const w2 = parseCompact(lang, SRC2[lang].join("\n"), 2);
    assert.ok(w1.length >= 1000, `${lang}: solo ${w1.length} palabras en la 1.ª tanda`);
    assert.ok(w2.length >= 2000, `${lang}: solo ${w2.length} palabras en la 2.ª tanda`);
    const w3 = parseCompact(lang, SRC3[lang].join("\n"), 3);
    assert.ok(w3.length >= 1000, `${lang}: solo ${w3.length} expresiones en la 3.ª tanda (coloquial)`);
    assert.ok(w3.every((e) => e.wave === 3), `${lang}: 3.ª tanda mal marcada`);
    for (const lv of LEVELS) {
      assert.ok(w1.filter((e) => e.level === lv).length >= 50, `${lang}: pocas palabras en ${lv} (1.ª)`);
      assert.ok(w2.filter((e) => e.level === lv).length >= 150, `${lang}: pocas palabras en ${lv} (2.ª)`);
      assert.ok(w3.filter((e) => e.level === lv).length >= 90, `${lang}: pocas expresiones en ${lv} (3.ª)`);
    }
    assert.ok(w2.every((e) => e.wave === 2) && w1.every((e) => e.wave === 1), `${lang}: tanda mal marcada`);
    const big = [...w1, ...w2, ...w3];
    const key = (e: { lemma: string; pos: string }) => `${e.lemma.toLowerCase()}|${e.pos}`;
    const seen = new Set(base.map(key));
    for (const e of big) {
      assert.ok(!seen.has(key(e)), `${lang}: «${e.lemma}» (${e.pos}) repetida`);
      seen.add(key(e));
      assert.ok(!/[/\[\]]/.test(e.phon), `${lang}/${e.lemma}: fonética con barras`);
      assert.ok(e.phon && e.phon !== "*", `${lang}/${e.lemma}: fonética pendiente`);
      assert.ok(Object.values(e.tr).every((t) => t && t.length > 0), `${lang}/${e.lemma}: sin traducción`);
    }
    registerBigDeck(lang, big);
    for (const explainIn of ["es", "en", "fr"]) {
      if (explainIn === lang) continue;
      const words = demoWords(lang, explainIn);
      assert.equal(words.length, DEMO_DECK_SIZE + big.length, lang);
      assert.equal(words[DEMO_DECK_SIZE].senseId, `demo-${lang}-${DEMO_DECK_SIZE + 1}`, "los ids siguen tras la base");
      for (const w of words.slice(DEMO_DECK_SIZE)) {
        assert.ok(w.translations.length > 0, `${lang}/${w.lemma}: sin traducción (${explainIn})`);
        if (lang === "zh") {
          assert.equal(w.tones?.length, hanCount(w.lemma), `${lang}/${w.lemma}: tonos ≠ caracteres`);
          assert.ok(w.tones!.every((t) => t >= 1 && t <= 5), `${lang}/${w.lemma}: tono fuera de rango`);
        }
      }
    }
  }
  // Con la ampliación, el nivel C2 abre todo el mazo.
  const store = new LocalSrsStore(new MemoryStorage());
  const total = demoWords("fr", "es").length;
  assert.equal(store.load("fr", "es", T0, "C2").stats.total, total);
  assert.ok(new LocalSrsStore(new MemoryStorage()).load("fr", "es", T0, "A2").stats.total < total, "A2 no abre las palabras de C1/C2");
});

console.log(`\nEntrenador de vocabulario verificado (${passed} pruebas).`);
