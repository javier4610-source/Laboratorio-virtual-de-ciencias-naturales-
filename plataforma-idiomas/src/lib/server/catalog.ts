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
    { code: "fr.subjonctif.il_faut_que", title: "Subjonctif tras «il faut que»", level: "B1" },
    { code: "fr.negation.ne_pas", title: "La negación «ne… pas» (y «pas de»)", level: "A1" },
    { code: "fr.futur_proche", title: "Futuro próximo: aller + infinitivo", level: "A1" },
    { code: "fr.imparfait.vs_passe_compose", title: "Imparfait o passé composé", level: "B1" },
    { code: "fr.pronoms.cod_coi", title: "Pronombres le/la/les y lui/leur", level: "B1" },
    { code: "fr.conditionnel.si", title: "Si + imparfait → conditionnel", level: "B2" },
    { code: "fr.discours_indirect", title: "Estilo indirecto en pasado", level: "B2" },
    { code: "fr.mise_en_relief", title: "Puesta de relieve: c'est… qui / que", level: "C1" },
    { code: "fr.subjonctif.conjonctions", title: "Subjuntivo tras conjunciones", level: "C1" },
    { code: "fr.participe.accord_avoir", title: "Concordancia del participio con «avoir»", level: "C2" },
    { code: "fr.subjonctif.imparfait", title: "Imperfecto y pluscuamperfecto de subjuntivo", level: "C2" },
  ],
  zh: [
    { code: "zh.measure_words.bei", title: "Clasificador 杯 para bebidas", level: "A1" },
    { code: "zh.adj_predicate.hen", title: "Predicado adjetival con 很", level: "A1" },
    { code: "zh.questions.ma", title: "Preguntas de sí/no con 吗", level: "A0" },
    { code: "zh.aspect.le", title: "Aspecto perfectivo con 了", level: "A2" },
    { code: "zh.ba.construction", title: "Construcción con 把", level: "B1" },
    { code: "zh.possessive.de", title: "Posesión con 的", level: "A1" },
    { code: "zh.progressive.zai", title: "Acción en curso con 在", level: "A2" },
    { code: "zh.experience.guo", title: "Experiencias con 过", level: "A2" },
    { code: "zh.comparison.bi", title: "Comparaciones con 比", level: "B1" },
    { code: "zh.modal.hui_neng_keyi", title: "会, 能 y 可以", level: "B1" },
    { code: "zh.passive.bei", title: "Pasiva con 被", level: "B2" },
    { code: "zh.concession.jishi_wulun", title: "即使…也… y 无论…都…", level: "C1" },
    { code: "zh.rhetorical.nandao", title: "Preguntas retóricas con 难道 y 何必", level: "C1" },
    { code: "zh.classical.wenyan", title: "Estructuras del chino clásico (之, 于, 以)", level: "C2" },
    { code: "zh.refutation.yuqi_buru", title: "固然…但… y 与其…不如…", level: "C2" },
  ],
  en: [
    { code: "en.be.age", title: "Age with «to be»", level: "A1" },
    { code: "en.present_simple.third_person_s", title: "Present simple: -s in third person", level: "A1" },
    { code: "en.articles.a_an", title: "a / an", level: "A1" },
    { code: "en.past_simple.irregular", title: "Irregular past simple", level: "A2" },
    { code: "en.present_perfect.vs_past", title: "Present perfect vs past simple", level: "B1" },
    { code: "en.present_continuous", title: "Present continuous", level: "A1" },
    { code: "en.comparatives", title: "Comparatives: -er / more … than", level: "A2" },
    { code: "en.future.going_to", title: "Plans with «going to»", level: "A2" },
    { code: "en.conditional.first", title: "First conditional", level: "B1" },
    { code: "en.passive.present_past", title: "The passive", level: "B2" },
    { code: "en.conditional.third_wish", title: "Third conditional and «wish»", level: "B2" },
    { code: "en.inversion", title: "Inversion for emphasis", level: "C1" },
    { code: "en.conditional.mixed", title: "Mixed conditionals", level: "C1" },
    { code: "en.subjunctive.formal", title: "The formal subjunctive", level: "C2" },
    { code: "en.ellipsis.so_do_so", title: "Ellipsis and substitution (so, do so)", level: "C2" },
  ],
  es: [
    { code: "es.ser_estar.states", title: "Estar for states and feelings", level: "A1" },
    { code: "es.gender.ma_masculine", title: "Masculine nouns ending in -ma", level: "A1" },
    { code: "es.gustar.structure", title: "The «gustar» structure", level: "A1" },
    { code: "es.preterito.regular", title: "Regular preterite", level: "A2" },
    { code: "es.subjuntivo.querer_que", title: "Subjunctive after «querer que»", level: "B1" },
    { code: "es.hay_esta", title: "«Hay» or «está/están»", level: "A1" },
    { code: "es.pronombres.objeto", title: "Object pronouns lo/la/le/se lo", level: "A2" },
    { code: "es.por_para", title: "«Por» or «para»", level: "B1" },
    { code: "es.preterito.vs_imperfecto", title: "Preterite or imperfect", level: "B1" },
    { code: "es.condicional.si_imperfecto", title: "Si + imperfect subjunctive → conditional", level: "B2" },
    { code: "es.estilo_indirecto", title: "Reported speech in the past", level: "B2" },
    { code: "es.subjuntivo.temporal", title: "Subjunctive in time clauses", level: "C1" },
    { code: "es.se.valores", title: "The uses of «se»", level: "C1" },
    { code: "es.correlacion_tiempos", title: "Complex sequence of tenses", level: "C2" },
    { code: "es.atenuacion", title: "Hedging, litotes and politeness", level: "C2" },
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
