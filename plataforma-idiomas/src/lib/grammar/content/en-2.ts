/** Inglés: segunda tanda de puntos (A1 → B2). */
import type { GrammarPoint } from "../types";
import { t } from "./t";

export const EN_2: GrammarPoint[] = [
  {
    code: "en.present_continuous",
    language: "en",
    level: "A1",
    title: t("Presente continuo: am/is/are + -ing", "Present continuous: am/is/are + -ing"),
    summary: t(
      "Para lo que está pasando ahora: verbo «be» + verbo en -ing. No olvides el «be»: «I'm working», nunca «I working».",
      "For what is happening now: «be» + verb-ing. Don't drop «be»: «I'm working», never «I working».",
    ),
    structure: "I am · you/we/they are · he/she/it is + verb-ing",
    examples: [
      { text: "I'm reading a book right now.", translation: t("Ahora mismo estoy leyendo un libro.", "I'm reading a book right now.") },
      { text: "They are playing football in the park.", translation: t("Están jugando al fútbol en el parque.", "They are playing football in the park.") },
    ],
    exercises: [
      {
        id: "en.pc.1", kind: "choice", prompt: "She ___ dinner at the moment.", options: ["is cooking", "cooking", "cooks", "are cooking"], answer: "is cooking",
        translation: t("Ahora está cocinando la cena.", "She's cooking dinner at the moment."),
        mistakes: [{ match: "cooking", note: t("Falta el verbo «be»: «she is cooking».", "The verb «be» is missing: «she is cooking».") }],
      },
      {
        id: "en.pc.2", kind: "gap", prompt: "We ___ waiting for the bus.", hint: "(be)", answers: ["are", "'re"],
        translation: t("Estamos esperando el autobús.", "We're waiting for the bus."),
        mistakes: [{ match: "is", note: t("Con «we» se usa «are».", "With «we» use «are».") }],
      },
      {
        id: "en.pc.3", kind: "gap", prompt: "Look! It's ___ .", hint: "(rain)", answers: ["raining"],
        translation: t("¡Mira! Está lloviendo.", "Look! It's raining."),
        mistakes: [{ match: "rain", note: t("Tras «is», el verbo lleva -ing: «raining».", "After «is», the verb takes -ing: «raining».") }],
      },
      {
        id: "en.pc.4", kind: "fix", sentence: "I watching TV now.", answers: ["I'm watching TV now.", "I am watching TV now."],
        translation: t("Ahora estoy viendo la tele.", "I'm watching TV now."),
      },
      {
        id: "en.pc.5", kind: "order", words: ["is", "He", "a", "writing", "letter"],
        answers: ["He is writing a letter."],
        translation: t("Está escribiendo una carta.", "He's writing a letter."),
      },
      {
        id: "en.pc.6", kind: "gap", prompt: "The children are ___ in the pool.", hint: "(swim)", answers: ["swimming"],
        translation: t("Los niños están nadando en la piscina.", "The children are swimming in the pool."),
        mistakes: [{ match: "swiming", note: t("Verbo corto acabado en vocal + consonante: se dobla la consonante → «swimming».", "Short verb ending in vowel + consonant: double the consonant → «swimming».") }],
      },
    ],
  },
  {
    code: "en.comparatives",
    language: "en",
    level: "A2",
    title: t("Comparativos: -er / more … than", "Comparatives: -er / more … than"),
    summary: t(
      "Adjetivos cortos añaden -er (tall → taller); los largos usan «more» (more expensive). Se compara con «than». Irregulares: good → better, bad → worse. Nunca «more taller».",
      "Short adjectives add -er (tall → taller); long ones use «more» (more expensive). Compare with «than». Irregular: good → better, bad → worse. Never «more taller».",
    ),
    structure: "adj-er + than · more + long adj + than",
    examples: [
      { text: "My brother is taller than me.", translation: t("Mi hermano es más alto que yo.", "My brother is taller than me.") },
      { text: "This hotel is more expensive than that one.", translation: t("Este hotel es más caro que ese.", "This hotel is more expensive than that one.") },
    ],
    exercises: [
      {
        id: "en.cmp.1", kind: "choice", prompt: "A car is ___ than a bike.", options: ["faster", "more fast", "fast", "more faster"], answer: "faster",
        translation: t("Un coche es más rápido que una bici.", "A car is faster than a bike."),
        mistakes: [{ match: "more fast", note: t("Adjetivo corto: «faster», sin «more».", "Short adjective: «faster», without «more».") }, { match: "more faster", note: t("No se combinan «more» y -er.", "Don't combine «more» and -er.") }],
      },
      {
        id: "en.cmp.2", kind: "gap", prompt: "This exam was ___ than the last one.", hint: "(difficult)", answers: ["more difficult"],
        translation: t("Este examen fue más difícil que el anterior.", "This exam was more difficult than the last one."),
        mistakes: [{ match: "difficulter", note: t("Adjetivo largo: «more difficult».", "Long adjective: «more difficult».") }],
      },
      {
        id: "en.cmp.3", kind: "choice", prompt: "Today the weather is ___ than yesterday.", options: ["better", "gooder", "more good", "best"], answer: "better",
        translation: t("Hoy hace mejor tiempo que ayer.", "Today the weather is better than yesterday."),
        mistakes: [{ match: "gooder", note: t("«Good» es irregular: «better».", "«Good» is irregular: «better».") }],
      },
      {
        id: "en.cmp.4", kind: "fix", sentence: "Paris is more big than Lyon.", answers: ["Paris is bigger than Lyon."],
        translation: t("París es más grande que Lyon.", "Paris is bigger than Lyon."),
      },
      {
        id: "en.cmp.5", kind: "order", words: ["than", "is", "older", "Anna", "Tom"],
        answers: ["Anna is older than Tom.", "Tom is older than Anna."],
        translation: t("Anna es mayor que Tom.", "Anna is older than Tom."),
      },
      {
        id: "en.cmp.6", kind: "gap", prompt: "My phone is cheaper ___ yours.", hint: "(que)", answers: ["than"],
        translation: t("Mi móvil es más barato que el tuyo.", "My phone is cheaper than yours."),
        mistakes: [{ match: "that", note: t("Para comparar se usa «than», no «that».", "To compare, use «than», not «that».") }],
      },
    ],
  },
  {
    code: "en.future.going_to",
    language: "en",
    level: "A2",
    title: t("Planes con «going to»", "Plans with «going to»"),
    summary: t(
      "Para planes ya decididos y predicciones con pruebas: am/is/are + going to + verbo base. Tras «to», el verbo va sin -s ni -ing.",
      "For plans already decided and predictions with evidence: am/is/are + going to + base verb. After «to», the verb has no -s or -ing.",
    ),
    structure: "be + going to + base verb",
    examples: [
      { text: "We're going to visit my grandparents this weekend.", translation: t("Vamos a visitar a mis abuelos este fin de semana.", "We're going to visit my grandparents this weekend.") },
      { text: "Look at those clouds — it's going to rain.", translation: t("Mira esas nubes: va a llover.", "Look at those clouds — it's going to rain.") },
    ],
    exercises: [
      {
        id: "en.gt.1", kind: "choice", prompt: "I ___ going to study tonight.", options: ["am", "is", "are", "be"], answer: "am",
        translation: t("Voy a estudiar esta noche.", "I'm going to study tonight."),
        mistakes: [{ match: "is", note: t("Con «I» se usa «am».", "With «I» use «am».") }],
      },
      {
        id: "en.gt.2", kind: "gap", prompt: "She is going to ___ a new job.", hint: "(start)", answers: ["start"],
        translation: t("Va a empezar un trabajo nuevo.", "She's going to start a new job."),
        mistakes: [{ match: "starts", note: t("Tras «to» va el verbo base: «start».", "After «to» use the base verb: «start».") }],
      },
      {
        id: "en.gt.3", kind: "fix", sentence: "They going to buy a house.", answers: ["They're going to buy a house.", "They are going to buy a house."],
        translation: t("Van a comprar una casa.", "They're going to buy a house."),
      },
      {
        id: "en.gt.4", kind: "order", words: ["going", "are", "to", "We", "cook"],
        answers: ["We are going to cook."],
        translation: t("Vamos a cocinar.", "We're going to cook."),
      },
      {
        id: "en.gt.5", kind: "choice", prompt: "Is he ___ to call you?", options: ["going", "go", "goes", "gone"], answer: "going",
        translation: t("¿Te va a llamar?", "Is he going to call you?"),
      },
      {
        id: "en.gt.6", kind: "gap", prompt: "Be careful! You're going ___ fall!", hint: "(a)", answers: ["to"],
        translation: t("¡Cuidado! ¡Te vas a caer!", "Be careful! You're going to fall!"),
      },
    ],
  },
  {
    code: "en.conditional.first",
    language: "en",
    level: "B1",
    title: t("Primer condicional: if + presente, will", "First conditional: if + present, will"),
    summary: t(
      "Para situaciones reales o probables en el futuro: «if» + presente simple, y la consecuencia con «will». Nunca «will» detrás de «if»: «If it rains», no «If it will rain».",
      "For real or likely future situations: «if» + present simple, and the result with «will». Never «will» right after «if»: «If it rains», not «If it will rain».",
    ),
    structure: "If + present simple, will + base verb",
    examples: [
      { text: "If it rains, we'll stay at home.", translation: t("Si llueve, nos quedaremos en casa.", "If it rains, we'll stay at home.") },
      { text: "You'll miss the train if you don't hurry.", translation: t("Perderás el tren si no te das prisa.", "You'll miss the train if you don't hurry.") },
    ],
    exercises: [
      {
        id: "en.c1.1", kind: "choice", prompt: "If you ___ hard, you'll pass.", options: ["study", "will study", "studied", "studying"], answer: "study",
        translation: t("Si estudias mucho, aprobarás.", "If you study hard, you'll pass."),
        mistakes: [{ match: "will study", note: t("Detrás de «if» va presente, no «will».", "After «if» use the present, not «will».") }],
      },
      {
        id: "en.c1.2", kind: "gap", prompt: "If she calls, I ___ tell her.", hint: "(will)", answers: ["will", "'ll"],
        translation: t("Si llama, se lo diré.", "If she calls, I'll tell her."),
      },
      {
        id: "en.c1.3", kind: "gap", prompt: "If he ___ late again, the boss will be angry.", hint: "(be)", answers: ["is", "'s"],
        translation: t("Si vuelve a llegar tarde, el jefe se enfadará.", "If he's late again, the boss will be angry."),
        mistakes: [{ match: "will be", note: t("En la parte del «if», presente: «if he is late».", "In the «if» part, use the present: «if he is late».") }],
      },
      {
        id: "en.c1.4", kind: "fix", sentence: "If it will be sunny, we will go to the beach.", answers: ["If it is sunny, we will go to the beach.", "If it's sunny, we'll go to the beach.", "If it's sunny, we will go to the beach."],
        translation: t("Si hace sol, iremos a la playa.", "If it's sunny, we'll go to the beach."),
      },
      {
        id: "en.c1.5", kind: "order", words: ["you", "If", "ask", "help", "will", "I"],
        answers: ["If you ask I will help.", "If you ask, I will help."],
        translation: t("Si me lo pides, te ayudaré.", "If you ask, I'll help."),
      },
      {
        id: "en.c1.6", kind: "choice", prompt: "We won't go out unless it ___ raining.", options: ["stops", "will stop", "stop", "stopped"], answer: "stops",
        translation: t("No saldremos a menos que deje de llover.", "We won't go out unless it stops raining."),
        mistakes: [{ match: "will stop", note: t("«Unless» funciona como «if»: presente.", "«Unless» works like «if»: present tense.") }],
      },
    ],
  },
  {
    code: "en.passive.present_past",
    language: "en",
    level: "B2",
    title: t("La voz pasiva: be + participio", "The passive: be + past participle"),
    summary: t(
      "Cuando importa la acción más que quién la hace: «be» en el tiempo adecuado + participio pasado. El agente, si aparece, va con «by». Presente: is/are made; pasado: was/were made.",
      "When the action matters more than who does it: «be» in the right tense + past participle. The agent, if mentioned, goes with «by». Present: is/are made; past: was/were made.",
    ),
    structure: "is/are + past participle · was/were + past participle (+ by …)",
    examples: [
      { text: "English is spoken all over the world.", translation: t("El inglés se habla en todo el mundo.", "English is spoken all over the world.") },
      { text: "The bridge was built in 1890.", translation: t("El puente fue construido en 1890.", "The bridge was built in 1890.") },
    ],
    exercises: [
      {
        id: "en.pas.1", kind: "choice", prompt: "This cheese ___ in France.", options: ["is made", "makes", "is make", "made"], answer: "is made",
        translation: t("Este queso se hace en Francia.", "This cheese is made in France."),
        mistakes: [{ match: "is make", note: t("Tras «is» va el participio: «made».", "After «is» use the participle: «made».") }],
      },
      {
        id: "en.pas.2", kind: "gap", prompt: "The letters were ___ yesterday.", hint: "(send)", answers: ["sent"],
        translation: t("Las cartas se enviaron ayer.", "The letters were sent yesterday."),
        mistakes: [{ match: "sended", note: t("«Send» es irregular: «sent».", "«Send» is irregular: «sent».") }],
      },
      {
        id: "en.pas.3", kind: "choice", prompt: "The windows ___ cleaned every week.", options: ["are", "is", "was", "be"], answer: "are",
        translation: t("Las ventanas se limpian cada semana.", "The windows are cleaned every week."),
        mistakes: [{ match: "is", note: t("Sujeto plural (windows) → «are».", "Plural subject (windows) → «are».") }],
      },
      {
        id: "en.pas.4", kind: "fix", sentence: "The novel was wrote by Jane Austen.", answers: ["The novel was written by Jane Austen."],
        translation: t("La novela fue escrita por Jane Austen.", "The novel was written by Jane Austen."),
      },
      {
        id: "en.pas.5", kind: "order", words: ["was", "The", "stolen", "car", "last", "night"],
        answers: ["The car was stolen last night.", "Last night the car was stolen.", "Last night, the car was stolen."],
        translation: t("Robaron el coche anoche.", "The car was stolen last night."),
      },
      {
        id: "en.pas.6", kind: "gap", prompt: "The song was written ___ my favourite band.", hint: "(por)", answers: ["by"],
        translation: t("La canción la escribió mi grupo favorito.", "The song was written by my favourite band."),
        mistakes: [{ match: "for", note: t("El agente de la pasiva va con «by».", "The passive agent goes with «by».") }],
      },
    ],
  },
];
