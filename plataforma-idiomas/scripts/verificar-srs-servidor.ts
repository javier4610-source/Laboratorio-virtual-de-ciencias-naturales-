/**
 * Lógica de servidor del entrenador (src/lib/srs/server.ts) contra un cliente de
 * Supabase simulado: qué funciones SQL se llaman, con qué argumentos y cómo se
 * interpretan sus respuestas y errores.
 *
 *   tsx --conditions=react-server scripts/verificar-srs-servidor.ts
 */
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addLemma, loadQueue, SrsError, submitReview } from "../src/lib/srs/server";
import { review } from "../src/lib/srs/scheduler";
import { memoryFromRow } from "../src/lib/srs/content";

type Rpc = (args: Record<string, unknown>) => { data?: unknown; error?: { code?: string; message: string } | null };

function fakeDb(rpcs: Record<string, Rpc>, tables: Record<string, Record<string, unknown> | null>) {
  const calls: Array<{ fn: string; args: Record<string, unknown> }> = [];
  const db = {
    rpc: async (fn: string, args: Record<string, unknown>) => {
      calls.push({ fn, args });
      const handler = rpcs[fn];
      if (!handler) throw new Error(`RPC inesperada: ${fn}`);
      const r = handler(args);
      return { data: r.data ?? null, error: r.error ?? null };
    },
    from: (table: string) => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        maybeSingle: async () => ({ data: tables[table] ?? null, error: null }),
      };
      return chain;
    },
  };
  return { db: db as unknown as SupabaseClient, calls };
}

let passed = 0;
async function test(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`✔ ${name}`);
  } catch (e) {
    console.error(`✘ ${name}`);
    throw e;
  }
}

const detail = (id: string, type: string) => ({
  card: {
    id, card_type: type, state: "new", due: "2026-12-10T09:00:00+00:00", stability: 0, difficulty: 0,
    elapsed_days: 0, scheduled_days: 0, learning_step: 0, reps: 0, lapses: 0, last_review_at: null,
    sense_id: `s-${id}`, language_code: "fr", lemma: "chat", lemma_traditional: null, pos: "noun", gender: "masculine",
    cefr_level: "A1", definition: "Animal.", ipa: "ʃa", pinyin_numeric: null, pinyin_marked: null, tones: null,
    translations: ["gato"], example: null,
  },
});

const stats = (o: Partial<Record<string, number>> = {}) => ({
  due: 2, fresh: 5, learning: 0, mature: 0, total: 7, reviews_today: 0, new_available: 5, allowance: 20, ...o,
});

async function main() {
  await test("Cola: repone del banco hasta el cupo, filtra tipos y lee parámetros", async () => {
    let statsCalls = 0;
    const { db, calls } = fakeDb(
      {
        srs_deck_stats: () => ({ data: statsCalls++ === 0 ? stats() : stats({ new_available: 20, fresh: 20, total: 22 }) }),
        srs_add_from_bank: () => ({ data: 15 }),
        get_review_queue: () => ({
          data: [
            { card_id: "c1", card_type: "recognition" },
            { card_id: "c2", card_type: "pronunciation" }, // la gestiona el laboratorio de pronunciación
            { card_id: "c3", card_type: "listening" },
          ],
        }),
        srs_card_details: (args) => ({ data: (args.p_card_ids as string[]).map((id) => detail(id, id === "c1" ? "recognition" : "listening")) }),
      },
      {
        srs_parameters: {
          desired_retention: "0.85", maximum_interval_days: 3650, learning_steps: ["00:01:00", "00:15:00"],
          relearning_steps: ["00:05:00"], enable_fuzz: false, weights: null, new_cards_per_day: 20,
        },
      },
    );
    const q = await loadQueue(db, "fr", { level: "A2", explainIn: "en" });
    const add = calls.find((c) => c.fn === "srs_add_from_bank")!;
    assert.deepEqual(add.args, { p_language: "fr", p_max_level: "A2", p_count: 15 });
    assert.equal(q.added, 15);
    assert.equal(q.stats.total, 22, "estadísticas releídas tras reponer");
    const det = calls.find((c) => c.fn === "srs_card_details")!;
    assert.deepEqual(det.args, { p_card_ids: ["c1", "c3"], p_explain: "en" });
    assert.deepEqual(q.cards.map((c) => c.type), ["recognition", "listening"]);
    assert.equal(q.params.desiredRetention, 0.85);
    assert.deepEqual(q.params.learningSteps, ["1m", "15m"]);
    assert.deepEqual(q.params.relearningSteps, ["5m"]);
  });

  await test("Cola: sin nivel pedido usa el de la matrícula; con el cupo cubierto no repone", async () => {
    const { db, calls } = fakeDb(
      {
        srs_deck_stats: () => ({ data: stats({ new_available: 3, allowance: 10 }) }),
        srs_add_from_bank: () => ({ data: 7 }),
        get_review_queue: () => ({ data: [] }),
      },
      { enrollments: { current_level: "B1" } },
    );
    const q = await loadQueue(db, "fr", { level: null, explainIn: "es" });
    assert.equal(calls.find((c) => c.fn === "srs_add_from_bank")!.args.p_max_level, "B1");
    assert.deepEqual(q.cards, []);

    const full = fakeDb({ srs_deck_stats: () => ({ data: stats({ new_available: 30, allowance: 10 }) }), get_review_queue: () => ({ data: [] }) }, {});
    await loadQueue(full.db, "fr", { level: "A1", explainIn: "es" });
    assert.ok(!full.calls.some((c) => c.fn === "srs_add_from_bank"));
  });

  const row = {
    id: "11111111-1111-1111-1111-111111111111", sense_id: "s1", language_code: "fr", card_type: "recognition",
    state: "new", due: "2026-12-10T09:00:00+00:00", stability: 0, difficulty: 0, elapsed_days: 0, scheduled_days: 0,
    learning_step: 0, reps: 0, lapses: 0, last_review_at: null,
  };

  await test("Repaso: FSRS en el servidor, apply_srs_review con testigo de concurrencia", async () => {
    const { db, calls } = fakeDb(
      { apply_srs_review: (a) => ({ data: { ...row, state: a.p_new_state, due: a.p_new_due, stability: a.p_new_stability, difficulty: a.p_new_difficulty, learning_step: a.p_learning_step, reps: 1, last_review_at: "2026-12-10T09:00:01+00:00" } }) },
      { srs_cards: row, srs_parameters: null },
    );
    const r = await submitReview(db, { cardId: row.id, grade: 3, expectedLastReview: null, durationMs: 4200 });
    const args = calls.find((c) => c.fn === "apply_srs_review")!.args;
    assert.equal(args.p_card_id, row.id);
    assert.equal(args.p_rating, 3);
    assert.equal(args.p_expected_last_review, null);
    assert.equal(args.p_duration_ms, 4200);
    assert.equal(args.p_new_state, "learning");
    assert.equal(r.memory.state, "learning");
    assert.equal(r.memory.lastReview, "2026-12-10T09:00:01.000Z");
    assert.equal(r.unlocked, 0);
    assert.ok(!calls.some((c) => c.fn === "srs_unlock_siblings"));
  });

  await test("Repaso: al graduarse el reconocimiento se desbloquean las hermanas", async () => {
    const learning = { ...row, state: "learning", learning_step: 1, reps: 1, last_review_at: "2026-12-10T09:00:00+00:00", due: "2026-12-10T09:10:00+00:00" };
    const expected = review(memoryFromRow(learning as never), 3, new Date(), undefined).memory;
    assert.equal(expected.state, "review", "precondición: Bien en el último paso gradúa");
    const { db, calls } = fakeDb(
      {
        apply_srs_review: (a) => ({ data: { ...learning, state: a.p_new_state, due: a.p_new_due, last_review_at: "2026-12-10T09:11:00+00:00", reps: 2 } }),
        srs_unlock_siblings: () => ({ data: 3 }),
      },
      { srs_cards: learning, srs_parameters: null },
    );
    const r = await submitReview(db, { cardId: row.id, grade: 3, expectedLastReview: learning.last_review_at, durationMs: null });
    assert.equal(r.memory.state, "review");
    assert.equal(r.unlocked, 3);
    assert.deepEqual(calls.find((c) => c.fn === "srs_unlock_siblings")!.args, { p_sense_id: "s1" });
  });

  await test("Repaso: errores de la base de datos → códigos HTTP", async () => {
    const dup = fakeDb({ apply_srs_review: () => ({ error: { code: "40001", message: "duplicado" } }) }, { srs_cards: row });
    await assert.rejects(submitReview(dup.db, { cardId: row.id, grade: 3, expectedLastReview: null, durationMs: null }), (e: unknown) => e instanceof SrsError && e.status === 409);
    const none = fakeDb({}, { srs_cards: null });
    await assert.rejects(submitReview(none.db, { cardId: row.id, grade: 3, expectedLastReview: null, durationMs: null }), (e: unknown) => e instanceof SrsError && e.status === 404);
  });

  await test("Sin la migración 0011: mensaje claro (503) en vez del error técnico", async () => {
    const { db } = fakeDb({ srs_deck_stats: () => ({ error: { code: "PGRST202", message: "Could not find the function public.srs_deck_stats(p_language) in the schema cache" } }) }, {});
    await assert.rejects(loadQueue(db, "fr", { level: "A1", explainIn: "es" }), (e: unknown) =>
      e instanceof SrsError && e.status === 503 && /migraciones pendientes/.test(e.message));
  });

  await test("Alta desde el aula: palabra publicada o no", async () => {
    const yes = fakeDb({ srs_add_lemma: () => ({ data: "sense-1" }) }, {});
    assert.deepEqual(await addLemma(yes.db, "fr", "chat"), { added: true, message: "«chat» está en tu repaso." });
    assert.deepEqual(yes.calls[0].args, { p_language: "fr", p_lemma: "chat", p_origin: "tutor" });
    const no = fakeDb({ srs_add_lemma: () => ({ data: null }) }, {});
    assert.equal((await addLemma(no.db, "fr", "zzz")).added, false);
  });

  console.log(`\nServidor del entrenador verificado (${passed} pruebas).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
