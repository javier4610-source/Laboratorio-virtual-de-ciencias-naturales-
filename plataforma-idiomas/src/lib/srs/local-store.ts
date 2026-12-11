/**
 * Almacén local del entrenador (sin cuentas): el mazo de demostración más las palabras
 * que el estudiante añade desde el aula, con el estado FSRS guardado en localStorage.
 * Aplica las mismas reglas que la base de datos: límite diario de nuevas, desbloqueo
 * de tarjetas hermanas al graduarse el reconocimiento y registro de repasos.
 */
import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";
import { levelIndex } from "@/lib/tutor/prompt";
import { demoWords } from "./demo-deck";
import { newMemory, review as schedule } from "./scheduler";
import { clozeTarget } from "./content";
import {
  DEFAULT_PARAMS, siblingTypes,
  type CardMemory, type DeckStats, type Grade, type QueueResponse, type ReviewResult,
  type SchedulerParams, type TrainerCard, type TrainerCardType, type WordContent,
} from "./types";

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

interface StoredCard {
  id: string;
  senseId: string;
  type: TrainerCardType;
  memory: CardMemory;
  createdAt: string;
}

interface StoredDeck {
  version: 1;
  cards: StoredCard[];
  /** Palabras añadidas desde el aula (no forman parte del mazo de demostración). */
  custom: WordContent[];
  /** Repasos por día local: { "2026-12-10": { reviews: 12, fresh: 5 } } */
  days: Record<string, { reviews: number; fresh: number }>;
}

export const LOCAL_PARAMS: SchedulerParams = { ...DEFAULT_PARAMS, newCardsPerDay: 10 };
const MATURE_DAYS = 21;
const isCustom = (c: { senseId: string }) => c.senseId.startsWith("tutor-");
const withinLevel = (w: WordContent | undefined, upTo?: CefrLevel) => !!w && (!upTo || levelIndex(w.level) <= levelIndex(upTo));

export const localDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export class LocalSrsStore {
  constructor(
    private readonly storage: KeyValueStorage,
    private readonly params: SchedulerParams = LOCAL_PARAMS,
  ) {}

  private key = (language: TargetLanguage) => `vocabulario:v1:${language}`;

  private read(language: TargetLanguage): StoredDeck {
    try {
      const raw = this.storage.getItem(this.key(language));
      if (raw) {
        const deck = JSON.parse(raw) as StoredDeck;
        if (deck.version === 1 && Array.isArray(deck.cards)) return deck;
      }
    } catch {}
    return { version: 1, cards: [], custom: [], days: {} };
  }

  private write(language: TargetLanguage, deck: StoredDeck) {
    // Solo se guardan los últimos 60 días de actividad.
    const days = Object.keys(deck.days).sort().slice(-60);
    deck.days = Object.fromEntries(days.map((d) => [d, deck.days[d]]));
    this.storage.setItem(this.key(language), JSON.stringify(deck));
  }

  private words(language: TargetLanguage, explainIn: string, deck: StoredDeck): Map<string, WordContent> {
    const map = new Map<string, WordContent>();
    for (const w of demoWords(language, explainIn)) map.set(w.senseId, w);
    for (const w of deck.custom) map.set(w.senseId, w);
    return map;
  }

  private ensureRecognitionCards(deck: StoredDeck, words: Map<string, WordContent>, now: Date, upTo?: CefrLevel) {
    const withCards = new Set(deck.cards.map((c) => c.senseId));
    for (const [senseId, word] of words) {
      if (!withCards.has(senseId) && (isCustom(word) || withinLevel(word, upTo))) deck.cards.push(this.newCard(senseId, "recognition", now));
    }
  }

  private newCard(senseId: string, type: TrainerCardType, now: Date): StoredCard {
    return { id: `${senseId}:${type}`, senseId, type, memory: newMemory(now), createdAt: now.toISOString() };
  }

  /**
   * Cola del día. Con `upTo` (nivel elegido) solo entran palabras NUEVAS de ese nivel o
   * inferiores, de A1 hacia arriba y en el orden del mazo dentro de cada nivel; los repasos pendientes salen siempre.
   */
  load(language: TargetLanguage, explainIn: string, now = new Date(), upTo?: CefrLevel): QueueResponse {
    const deck = this.read(language);
    const words = this.words(language, explainIn, deck);
    this.ensureRecognitionCards(deck, words, now, upTo);
    // Orden de las nuevas: por nivel (A1 → C2) y, dentro del nivel, el del mazo; así la base y la
    // ampliación grande se mezclan en lugar de esperar a terminar las 100 palabras de la base.
    const order = new Map([...words].map(([id, w], i) => [id, levelIndex(w.level) * 100_000 + i]));
    this.write(language, deck);

    const toCard = (c: StoredCard): TrainerCard | null => {
      const word = words.get(c.senseId);
      return word ? { id: c.id, type: c.type, word, memory: c.memory } : null;
    };
    const t = now.getTime();
    const due = deck.cards
      .filter((c) => c.memory.state !== "new" && new Date(c.memory.due).getTime() <= t)
      .map(toCard).filter((c): c is TrainerCard => c !== null);
    const freshAllowance = this.freshAllowance(deck, now);
    const fresh = deck.cards
      .filter((c) => c.memory.state === "new" && (isCustom(c) || withinLevel(words.get(c.senseId), upTo)))
      // Las palabras que el estudiante eligió en el aula van primero; después, el orden del mazo.
      .sort((a, b) => Number(isCustom(b)) - Number(isCustom(a)) || (order.get(a.senseId) ?? 0) - (order.get(b.senseId) ?? 0) || a.id.localeCompare(b.id))
      .slice(0, freshAllowance)
      .map(toCard).filter((c): c is TrainerCard => c !== null);

    return { cards: [...due, ...fresh], stats: this.stats(deck, now), params: this.params };
  }

  private freshAllowance(deck: StoredDeck, now: Date) {
    return Math.max(0, this.params.newCardsPerDay - (deck.days[localDay(now)]?.fresh ?? 0));
  }

  private stats(deck: StoredDeck, now: Date): DeckStats {
    const t = now.getTime();
    const newCount = deck.cards.filter((c) => c.memory.state === "new").length;
    return {
      due: deck.cards.filter((c) => c.memory.state !== "new" && new Date(c.memory.due).getTime() <= t).length,
      fresh: Math.min(newCount, this.freshAllowance(deck, now)),
      learning: deck.cards.filter((c) => c.memory.state === "learning" || c.memory.state === "relearning").length,
      mature: deck.cards.filter((c) => c.memory.state === "review" && c.memory.scheduledDays >= MATURE_DAYS).length,
      total: deck.cards.length,
      reviewsToday: deck.days[localDay(now)]?.reviews ?? 0,
    };
  }

  review(language: TargetLanguage, card: TrainerCard, grade: Grade, now = new Date()): ReviewResult {
    const deck = this.read(language);
    const stored = deck.cards.find((c) => c.id === card.id);
    if (!stored) throw new Error("La tarjeta ya no existe en este navegador.");
    if (stored.memory.lastReview !== card.memory.lastReview) {
      throw new Error("La tarjeta cambió desde que se mostró (¿otra pestaña?). Vuelve a cargar.");
    }
    const before = stored.memory;
    const { memory } = schedule(before, grade, now, this.params);
    stored.memory = memory;

    const day = localDay(now);
    const stats = deck.days[day] ?? { reviews: 0, fresh: 0 };
    stats.reviews += 1;
    if (before.state === "new") stats.fresh += 1;
    deck.days[day] = stats;

    let unlocked = 0;
    if (card.type === "recognition" && memory.state === "review" && before.state !== "review") {
      const existing = new Set(deck.cards.filter((c) => c.senseId === card.word.senseId).map((c) => c.type));
      const types = siblingTypes(language, clozeTarget(card.word) !== null).filter(
        (t) => !existing.has(t) && (t !== "tone" || (card.word.tones?.length ?? 0) > 0),
      );
      for (const t of types) deck.cards.push(this.newCard(card.word.senseId, t, now));
      unlocked = types.length;
    }
    this.write(language, deck);
    return { card: { ...card, memory }, unlocked };
  }

  /** Añade una palabra del aula (vocabulario destacado por Lía). */
  addWord(language: TargetLanguage, word: Omit<WordContent, "senseId" | "language">, now = new Date()): { added: boolean; message: string } {
    const deck = this.read(language);
    const words = this.words(language, "es", deck);
    const key = word.lemma.normalize("NFC").toLowerCase();
    for (const w of words.values()) {
      if (w.lemma.normalize("NFC").toLowerCase() === key || w.lemmaAlt === word.lemma) {
        return { added: false, message: `«${word.lemma}» ya está en tu mazo.` };
      }
    }
    const senseId = `tutor-${language}-${encodeURIComponent(key)}`;
    deck.custom.push({ ...word, senseId, language });
    deck.cards.push(this.newCard(senseId, "recognition", now));
    this.write(language, deck);
    return { added: true, message: `«${word.lemma}» se añadió a tu repaso.` };
  }

  reset(language: TargetLanguage) {
    this.storage.setItem(this.key(language), JSON.stringify({ version: 1, cards: [], custom: [], days: {} }));
  }
}
