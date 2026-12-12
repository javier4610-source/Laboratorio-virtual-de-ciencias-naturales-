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
  domain: "food" | "travel" | "transport" | "health" | "services" | "work";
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
  {
    slug: "estacion",
    domain: "transport",
    minLevel: "A1",
    maxLevel: "A2",
    maxTurns: 8,
    title: t("En la estación de tren", "At the train station"),
    setting: t(
      "La taquilla de una estación grande, un sábado por la mañana. Quieres viajar a otra ciudad.",
      "The ticket office of a big station on a Saturday morning. You want to travel to another city.",
    ),
    tutorRole: t("Taquillera de la estación", "Station ticket clerk"),
    learnerRole: t("Viajero que necesita un billete", "A traveller who needs a ticket"),
    objectives: [
      { id: "billete", description: t("Pide un billete para tu destino", "Ask for a ticket to your destination") },
      { id: "hora", description: t("Pregunta a qué hora sale el tren", "Ask what time the train leaves") },
      { id: "anden", description: t("Pregunta de qué andén sale", "Ask which platform it leaves from") },
    ],
    phrases: {
      fr: ["Un billet pour Lyon, s'il vous plaît.", "À quelle heure part le train ?", "C'est quel quai ?"],
      en: ["A ticket to Boston, please.", "What time does the train leave?", "Which platform is it?"],
      es: ["Un billete para Sevilla, por favor.", "¿A qué hora sale el tren?", "¿De qué andén sale?"],
      zh: ["我买一张去上海的票。", "火车几点开？", "在几号站台？"],
    },
  },
  {
    slug: "restaurante",
    domain: "food",
    minLevel: "A2",
    maxLevel: "B1",
    maxTurns: 10,
    title: t("Cena en un restaurante", "Dinner at a restaurant"),
    setting: t(
      "Un restaurante familiar un viernes por la noche. Llegas sin reserva y tienes hambre.",
      "A family restaurant on a Friday night. You arrive without a booking and you're hungry.",
    ),
    tutorRole: t("Camarero atento que recomienda platos", "Attentive waiter who recommends dishes"),
    learnerRole: t("Cliente que quiere cenar", "A customer who wants dinner"),
    objectives: [
      { id: "mesa", description: t("Pide una mesa y di cuántos sois", "Ask for a table and say how many people") },
      { id: "recomendar", description: t("Pide una recomendación", "Ask for a recommendation") },
      { id: "pedir", description: t("Pide tu plato principal", "Order your main course") },
    ],
    phrases: {
      fr: ["Une table pour deux, s'il vous plaît.", "Qu'est-ce que vous me conseillez ?", "Je vais prendre le poisson."],
      en: ["A table for two, please.", "What do you recommend?", "I'll have the fish."],
      es: ["Una mesa para dos, por favor.", "¿Qué me recomienda?", "De segundo quiero el pescado."],
      zh: ["我们两个人，有位子吗？", "你推荐什么菜？", "我要一个宫保鸡丁。"],
    },
  },
  {
    slug: "farmacia",
    domain: "health",
    minLevel: "A2",
    maxLevel: "B1",
    maxTurns: 10,
    title: t("En la farmacia", "At the pharmacy"),
    setting: t(
      "Una farmacia de barrio. No te encuentras bien y necesitas algo para aliviarte.",
      "A neighbourhood pharmacy. You don't feel well and need something to help.",
    ),
    tutorRole: t("Farmacéutica que aconseja con cuidado", "Pharmacist who gives careful advice"),
    learnerRole: t("Cliente con un malestar", "A customer who feels unwell"),
    objectives: [
      { id: "sintoma", description: t("Explica qué te pasa", "Explain what's wrong") },
      { id: "medicamento", description: t("Pide algo para tu malestar", "Ask for something for it") },
      { id: "dosis", description: t("Pregunta cuántas veces al día tomarlo", "Ask how many times a day to take it") },
    ],
    phrases: {
      fr: ["J'ai mal à la tête depuis hier.", "Vous avez quelque chose contre la douleur ?", "Combien de fois par jour je dois le prendre ?"],
      en: ["I've had a headache since yesterday.", "Do you have anything for the pain?", "How many times a day should I take it?"],
      es: ["Me duele la cabeza desde ayer.", "¿Tiene algo para el dolor?", "¿Cuántas veces al día lo tomo?"],
      zh: ["我头疼，从昨天开始。", "有没有止疼药？", "一天吃几次？"],
    },
  },
  {
    slug: "reclamacion",
    domain: "services",
    minLevel: "B2",
    maxLevel: "C1",
    maxTurns: 12,
    title: t("Reclamación al servicio de atención al cliente", "Complaint to customer service"),
    setting: t(
      "Llamas al servicio de atención al cliente de una tienda en línea: el portátil que compraste ha dejado de funcionar.",
      "You call an online shop's customer service: the laptop you bought has stopped working.",
    ),
    tutorRole: t("Agente de atención al cliente, educada pero firme", "Customer-service agent, polite but firm"),
    learnerRole: t("Cliente que reclama", "A customer making a complaint"),
    objectives: [
      { id: "problema", description: t("Explica el problema con detalle", "Explain the problem in detail") },
      { id: "pruebas", description: t("Da el número de pedido o la factura", "Give your order number or invoice") },
      { id: "solucion", description: t("Pide un reembolso, un cambio o una reparación", "Ask for a refund, an exchange or a repair") },
    ],
    phrases: {
      fr: ["J'ai acheté un ordinateur la semaine dernière et il ne s'allume plus.", "Mon numéro de commande est le 4521.", "Je souhaiterais être remboursé ou obtenir un échange."],
      en: ["I bought a laptop last week and it doesn't turn on anymore.", "My order number is 4521.", "I would like a refund or a replacement."],
      es: ["Compré un portátil la semana pasada y ya no se enciende.", "Mi número de pedido es el 4521.", "Me gustaría un reembolso o un cambio."],
      zh: ["我上个星期买的电脑坏了，打不开。", "我的订单号是四五二一。", "我想退货或者换一台新的。"],
    },
  },
  {
    slug: "medico",
    domain: "health",
    minLevel: "B1",
    maxLevel: "B2",
    maxTurns: 10,
    title: t("En la consulta del médico", "At the doctor's"),
    setting: t(
      "La consulta de un centro de salud por la mañana. Llevas unos días encontrándote mal y necesitas faltar al trabajo.",
      "A consulting room at a health centre in the morning. You've been feeling unwell for a few days and need time off work.",
    ),
    tutorRole: t("Médica de familia, atenta y tranquila", "Family doctor, attentive and calm"),
    learnerRole: t("Paciente que se encuentra mal", "A patient who feels unwell"),
    objectives: [
      { id: "sintomas", description: t("Describe tus síntomas", "Describe your symptoms") },
      { id: "duracion", description: t("Di desde cuándo te encuentras así", "Say how long you've felt like this") },
      { id: "justificante", description: t("Pide un justificante o la baja para el trabajo", "Ask for a sick note for work") },
    ],
    phrases: {
      fr: ["J'ai mal à la gorge et j'ai de la fièvre.", "Depuis trois jours, à peu près.", "Pourriez-vous me faire un arrêt de travail ?"],
      en: ["I have a sore throat and a fever.", "Since Monday, about three days.", "Could I have a sick note for work?"],
      es: ["Me duele la garganta y tengo fiebre.", "Desde el lunes, hace unos tres días.", "¿Me podría dar un justificante para el trabajo?"],
      zh: ["我嗓子疼，还有点儿发烧。", "已经三天了。", "能给我开个病假条吗？"],
    },
  },
  {
    slug: "piso",
    domain: "services",
    minLevel: "B1",
    maxLevel: "B2",
    maxTurns: 10,
    title: t("Visita a un piso de alquiler", "Viewing a flat to rent"),
    setting: t(
      "Visitas un piso de dos habitaciones en el centro. La agente te lo enseña y puedes preguntarle todo lo que quieras.",
      "You're viewing a two-bedroom flat in the centre. The agent shows you round and you can ask anything you like.",
    ),
    tutorRole: t("Agente inmobiliaria simpática", "Friendly estate agent"),
    learnerRole: t("Persona que busca piso", "Someone looking for a flat"),
    objectives: [
      { id: "precio", description: t("Pregunta cuánto es el alquiler y si incluye gastos", "Ask how much the rent is and whether bills are included") },
      { id: "fianza", description: t("Pregunta por la fianza o el contrato", "Ask about the deposit or the contract") },
      { id: "mudanza", description: t("Pregunta cuándo podrías entrar a vivir", "Ask when you could move in") },
    ],
    phrases: {
      fr: ["Combien coûte le loyer ? Les charges sont comprises ?", "Faut-il verser une caution ?", "À partir de quand est-ce que je pourrais emménager ?"],
      en: ["How much is the rent? Are bills included?", "Is there a deposit to pay?", "When could I move in?"],
      es: ["¿Cuánto es el alquiler? ¿Incluye los gastos?", "¿Hay que pagar fianza?", "¿Cuándo podría entrar a vivir?"],
      zh: ["房租一个月多少钱？包括水电吗？", "要付押金吗？", "我什么时候可以搬进来？"],
    },
  },
  {
    slug: "negociacion",
    domain: "work",
    minLevel: "C1",
    maxLevel: "C2",
    maxTurns: 12,
    title: t("Negociar el salario", "Negotiating your salary"),
    setting: t(
      "Te han ofrecido el puesto que querías, pero el sueldo es más bajo de lo que esperabas. Te reúnes con la directora de recursos humanos.",
      "You've been offered the job you wanted, but the salary is lower than you expected. You meet the head of HR.",
    ),
    tutorRole: t("Directora de recursos humanos, cordial pero exigente", "Head of HR, cordial but demanding"),
    learnerRole: t("Candidata o candidato que negocia sus condiciones", "A candidate negotiating terms"),
    objectives: [
      { id: "valor", description: t("Argumenta lo que aportas al puesto", "Argue what you bring to the role") },
      { id: "cifra", description: t("Propón una cifra concreta", "Propose a specific figure") },
      { id: "alternativa", description: t("Propón una alternativa (teletrabajo, formación, días libres)", "Suggest an alternative (remote work, training, days off)") },
    ],
    phrases: {
      fr: ["Avec dix ans d'expérience, je peux apporter des résultats concrets dès le premier mois.", "Je souhaiterais un salaire de cinquante-cinq mille euros brut par an.", "À défaut, nous pourrions envisager deux jours de télétravail par semaine."],
      en: ["With ten years' experience, I can bring measurable results from the first month.", "I was thinking of fifty-five thousand a year.", "Alternatively, we could agree on two days of remote work a week."],
      es: ["Con diez años de experiencia, puedo aportar resultados desde el primer mes.", "Había pensado en cincuenta y cinco mil euros brutos al año.", "En su defecto, podríamos acordar dos días de teletrabajo a la semana."],
      zh: ["我有十年的工作经验，第一个月就能带来实际的业绩。", "我希望年薪二十五万。", "如果不行的话，能不能每周在家办公两天？"],
    },
  },
  {
    slug: "debate",
    domain: "work",
    minLevel: "C1",
    maxLevel: "C2",
    maxTurns: 12,
    title: t("Debate en una mesa redonda", "Panel debate"),
    setting: t(
      "Participas en una mesa redonda sobre la semana laboral de cuatro días. La moderadora te da la palabra y te plantea objeciones.",
      "You're on a panel about the four-day working week. The moderator gives you the floor and raises objections.",
    ),
    tutorRole: t("Moderadora incisiva", "Incisive moderator"),
    learnerRole: t("Ponente que defiende una postura", "A panellist defending a position"),
    objectives: [
      { id: "postura", description: t("Expón tu postura con un argumento", "State your position with an argument") },
      { id: "objecion", description: t("Responde a una objeción reconociéndola primero", "Answer an objection by acknowledging it first") },
      { id: "conclusion", description: t("Cierra con una conclusión", "Wrap up with a conclusion") },
    ],
    phrases: {
      fr: ["Je suis favorable à la semaine de quatre jours, car elle réduit le stress des salariés.", "Il est vrai que certains secteurs auraient des difficultés, mais plusieurs études montrent le contraire.", "En conclusion, c'est une réforme qui mérite d'être testée."],
      en: ["In my view, the four-day week is a good idea because it reduces stress.", "Admittedly, some sectors would struggle, but several studies show the opposite.", "To sum up, it is a reform worth testing."],
      es: ["Estoy a favor de la semana de cuatro días, porque reduce el estrés.", "Es cierto que algunos sectores tendrían dificultades, pero varios estudios demuestran lo contrario.", "En definitiva, es una reforma que merece la pena probar."],
      zh: ["我赞成四天工作制，因为它能减轻压力。", "不可否认，有些行业会有困难，不过很多研究证明了相反的结论。", "总之，这项改革值得一试。"],
    },
  },
];

export const scenarioBySlug = (slug: string | null | undefined) => SCENARIOS.find((s) => s.slug === slug) ?? null;
