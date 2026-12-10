/**
 * Simulador de roleplay: escenarios de inmersión.
 *
 * Lía interpreta un papel (camarera, recepcionista, entrevistadora) y guía al estudiante
 * hacia los objetivos comunicativos de la escena, sin dejar de corregir en cuatro pasos.
 * Los escenarios valen para los cuatro idiomas; sus textos descriptivos están en español
 * e inglés (idiomas de explicación) y las frases útiles, en cada idioma meta.
 *
 * La tabla `roleplay_scenarios` se siembra desde aquí (npm run roleplay:sql).
 */
import type { Explained } from "@/lib/grammar/types";
import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";

export interface ScenarioObjective {
  id: string;
  description: Explained;
}

export interface Scenario {
  slug: string;
  domain: "food" | "travel" | "work";
  minLevel: CefrLevel;
  maxLevel: CefrLevel;
  maxTurns: number;
  title: Explained;
  setting: Explained;
  tutorRole: Explained;
  learnerRole: Explained;
  objectives: ScenarioObjective[];
  /** Frases útiles para la escena, en el idioma meta. */
  phrases: Record<TargetLanguage, string[]>;
}

const t = (es: string, en: string): Explained => ({ es, en });

export const SCENARIOS: Scenario[] = [
  {
    slug: "cafeteria",
    domain: "food",
    minLevel: "A1",
    maxLevel: "A2",
    maxTurns: 8,
    title: t("En la cafetería", "At the café"),
    setting: t(
      "Una cafetería pequeña del centro, a media mañana. Hay café, té, zumos y cruasanes.",
      "A small café in the town centre, mid-morning. There is coffee, tea, juice and croissants.",
    ),
    tutorRole: t("Camarera amable y paciente", "Friendly, patient waitress"),
    learnerRole: t("Cliente que quiere tomar algo", "A customer who wants a drink"),
    objectives: [
      { id: "saludar", description: t("Saluda a la camarera", "Greet the waitress") },
      { id: "pedir", description: t("Pide una bebida o algo de comer", "Order a drink or something to eat") },
      { id: "pagar", description: t("Pregunta cuánto es o pide la cuenta", "Ask how much it is or ask for the bill") },
    ],
    phrases: {
      fr: ["Bonjour !", "Je voudrais un café, s'il vous plaît.", "C'est combien ?", "L'addition, s'il vous plaît."],
      en: ["Hello!", "I'd like a coffee, please.", "How much is it?", "Can I have the bill, please?"],
      es: ["¡Buenos días!", "Quería un café, por favor.", "¿Cuánto es?", "La cuenta, por favor."],
      zh: ["你好！", "我要一杯咖啡。", "多少钱？", "买单。"],
    },
  },
  {
    slug: "hotel",
    domain: "travel",
    minLevel: "A2",
    maxLevel: "B1",
    maxTurns: 10,
    title: t("Llegada al hotel", "Checking in at the hotel"),
    setting: t(
      "La recepción de un hotel por la tarde. Tienes una reserva y acabas de llegar con tu maleta.",
      "A hotel reception in the evening. You have a booking and have just arrived with your suitcase.",
    ),
    tutorRole: t("Recepcionista del hotel", "Hotel receptionist"),
    learnerRole: t("Huésped con una reserva", "A guest with a booking"),
    objectives: [
      { id: "reserva", description: t("Di que tienes una reserva y a qué nombre", "Say you have a booking and under what name") },
      { id: "noches", description: t("Di cuántas noches te quedas", "Say how many nights you are staying") },
      { id: "desayuno", description: t("Pregunta por el desayuno", "Ask about breakfast") },
    ],
    phrases: {
      fr: ["J'ai une réservation au nom de…", "Pour trois nuits.", "Le petit-déjeuner est à quelle heure ?"],
      en: ["I have a reservation under the name…", "For three nights.", "What time is breakfast?"],
      es: ["Tengo una reserva a nombre de…", "Para tres noches.", "¿A qué hora es el desayuno?"],
      zh: ["我预订了房间，我叫……", "住三个晚上。", "早饭几点？"],
    },
  },
  {
    slug: "entrevista",
    domain: "work",
    minLevel: "B1",
    maxLevel: "B2",
    maxTurns: 12,
    title: t("Entrevista de trabajo", "Job interview"),
    setting: t(
      "Una entrevista para un puesto de atención al cliente en una empresa internacional.",
      "An interview for a customer-service job at an international company.",
    ),
    tutorRole: t("Entrevistadora de recursos humanos, seria pero cordial", "HR interviewer, serious but friendly"),
    learnerRole: t("Candidato al puesto", "Job candidate"),
    objectives: [
      { id: "presentarse", description: t("Preséntate y di qué haces ahora", "Introduce yourself and say what you do now") },
      { id: "experiencia", description: t("Habla de tu experiencia", "Talk about your experience") },
      { id: "preguntar", description: t("Haz una pregunta sobre el puesto", "Ask a question about the job") },
    ],
    phrases: {
      fr: ["Je m'appelle… et je travaille comme…", "J'ai travaillé trois ans dans…", "Quels sont les horaires du poste ?"],
      en: ["My name is… and I work as…", "I have worked for three years in…", "What are the working hours?"],
      es: ["Me llamo… y trabajo como…", "He trabajado tres años en…", "¿Cuál es el horario del puesto?"],
      zh: ["我叫……，现在在……工作。", "我在……工作了三年。", "这个工作的时间是怎么样的？"],
    },
  },
];

export const scenarioBySlug = (slug: string | null | undefined) => SCENARIOS.find((s) => s.slug === slug) ?? null;
