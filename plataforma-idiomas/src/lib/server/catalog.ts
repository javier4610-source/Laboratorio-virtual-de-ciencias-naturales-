/**
 * Catálogo pedagógico mínimo para el modo sin base de datos (y para la demo).
 * Con Supabase, el catálogo sale de grammar_points y can_do_descriptors.
 */
import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";

export interface GrammarEntry { code: string; title: string; level: CefrLevel }
export interface CanDoEntry { code: string; description: string }

export const STATIC_GRAMMAR: Record<TargetLanguage, GrammarEntry[]> = {
  fr: [
    { code: "fr.articles.contraction_a", title: "à + le = au, à + les = aux", level: "A1" },
    { code: "fr.avoir.age", title: "La edad con «avoir»", level: "A1" },
    { code: "fr.adj.agreement.gender", title: "Concordancia de género del adjetivo", level: "A1" },
    { code: "fr.passe_compose.etre", title: "Passé composé con «être»", level: "A2" },
  ],
  zh: [
    { code: "zh.measure_words.bei", title: "Clasificador 杯 para bebidas", level: "A1" },
    { code: "zh.adj_predicate.hen", title: "Predicado adjetival con 很", level: "A1" },
    { code: "zh.questions.ma", title: "Preguntas de sí/no con 吗", level: "A0" },
    { code: "zh.aspect.le", title: "Aspecto perfectivo con 了", level: "A2" },
  ],
  en: [
    { code: "en.be.age", title: "Age with «to be»", level: "A1" },
    { code: "en.present_simple.third_person_s", title: "Present simple: -s in third person", level: "A1" },
    { code: "en.articles.a_an", title: "a / an", level: "A1" },
    { code: "en.past_simple.irregular", title: "Irregular past simple", level: "A2" },
  ],
  es: [
    { code: "es.ser_estar.states", title: "Estar for states and feelings", level: "A1" },
    { code: "es.gender.ma_masculine", title: "Masculine nouns ending in -ma", level: "A1" },
    { code: "es.gustar.structure", title: "The «gustar» structure", level: "A1" },
    { code: "es.preterito.regular", title: "Regular preterite", level: "A2" },
  ],
};

export const STATIC_CAN_DO: CanDoEntry[] = [
  { code: "SI.A1.01", description: "Puedo saludar y presentarme" },
  { code: "SI.A1.02", description: "Puedo hablar de mis gustos con frases sencillas" },
  { code: "SI.A1.04", description: "Puedo pedir comida o bebida en un café" },
  { code: "SP.A1.03", description: "Puedo describir mi día con frases simples" },
];

const ORDER: CefrLevel[] = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];

/** Puntos del nivel actual y del anterior: lo que el tutor puede citar. */
export function grammarForLevel(language: TargetLanguage, level: CefrLevel): GrammarEntry[] {
  const i = ORDER.indexOf(level);
  return STATIC_GRAMMAR[language].filter((g) => ORDER.indexOf(g.level) <= i && ORDER.indexOf(g.level) >= i - 1);
}
