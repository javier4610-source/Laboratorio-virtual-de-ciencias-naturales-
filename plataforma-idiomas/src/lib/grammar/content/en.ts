import type { GrammarPoint } from "../types";
import { t } from "./t";

export const EN: GrammarPoint[] = [
  {
    code: "en.be.age",
    language: "en",
    level: "A1",
    title: t("La edad con «to be»", "Age with «to be»"),
    summary: t(
      "En inglés la edad se «es»: I am 20 (years old). Nunca «I have 20 years».",
      "In English you «are» an age: I am 20 (years old). Never «I have 20 years».",
    ),
    structure: "subject + be + number (+ years old)",
    examples: [
      { text: "I am twenty years old.", translation: t("Tengo veinte años.", "I am twenty years old.") },
      { text: "How old is your sister?", translation: t("¿Cuántos años tiene tu hermana?", "How old is your sister?") },
    ],
    exercises: [
      {
        id: "en.age.1", kind: "choice", prompt: "I ___ 30 years old.", options: ["am", "have", "has", "is"], answer: "am",
        translation: t("Tengo 30 años.", "I am 30 years old."),
        mistakes: [{ match: "have", note: t("La edad va con «be», no con «have».", "Age takes «be», not «have».") }],
      },
      {
        id: "en.age.2", kind: "gap", prompt: "My brother ___ twelve.", hint: "(be)", answers: ["is"],
        translation: t("Mi hermano tiene doce años.", "My brother is twelve."),
        mistakes: [{ match: "has", note: t("Con la edad se usa «be»: he is.", "Age uses «be»: he is.") }],
      },
      {
        id: "en.age.3", kind: "gap", prompt: "How old ___ you?", hint: "(be)", answers: ["are"],
        translation: t("¿Cuántos años tienes?", "How old are you?"),
        mistakes: [{ match: "have", note: t("La pregunta es «How old are you?».", "The question is «How old are you?».") }],
      },
      {
        id: "en.age.4", kind: "fix", sentence: "She has 25 years.", answers: ["She is 25.", "She is 25 years old.", "She's 25.", "She's 25 years old."],
        translation: t("Tiene 25 años.", "She is 25."),
        mistakes: [{ match: "has", note: t("La edad no se «tiene»: she is 25 (years old).", "You don't «have» an age: she is 25 (years old).") }],
      },
      {
        id: "en.age.5", kind: "order", words: ["years", "They", "old", "are", "ten"], answers: ["They are ten years old."],
        translation: t("Tienen diez años.", "They are ten years old."),
      },
      {
        id: "en.age.6", kind: "choice", prompt: "My parents ___ fifty.", options: ["is", "are", "have", "has"], answer: "are",
        translation: t("Mis padres tienen cincuenta años.", "My parents are fifty."),
        mistakes: [
          { match: "is", note: t("«My parents» es plural: are.", "«My parents» is plural: are.") },
          { match: "have", note: t("La edad va con «be»: they are.", "Age takes «be»: they are.") },
        ],
      },
    ],
  },
  {
    code: "en.present_simple.third_person_s",
    language: "en",
    level: "A1",
    title: t("Presente simple: la -s de la tercera persona", "Present simple: third-person -s"),
    summary: t(
      "Con he, she, it el verbo lleva -s (she lives). Tras -o, -s, -sh, -ch, -x se añade -es (watches); consonante + y → -ies (studies); have → has. En negativa e interrogativa la -s pasa a «does» y el verbo vuelve a la forma base: he doesn't work.",
      "With he, she, it the verb takes -s (she lives). After -o, -s, -sh, -ch, -x add -es (watches); consonant + y → -ies (studies); have → has. In negatives and questions the -s moves to «does» and the verb goes back to its base form: he doesn't work.",
    ),
    structure: "he/she/it + verb-s · he/she/it + doesn't + verb",
    examples: [
      { text: "She works in a hospital.", translation: t("Trabaja en un hospital.", "She works in a hospital.") },
      { text: "He doesn't like coffee.", translation: t("No le gusta el café.", "He doesn't like coffee.") },
    ],
    exercises: [
      {
        id: "en.ps.1", kind: "choice", prompt: "She ___ in London.", options: ["live", "lives", "living", "is live"], answer: "lives",
        translation: t("Vive en Londres.", "She lives in London."),
        mistakes: [{ match: "live", note: t("Con «she» el verbo lleva -s: lives.", "With «she» the verb takes -s: lives.") }],
      },
      {
        id: "en.ps.2", kind: "gap", prompt: "He ___ TV every evening.", hint: "(watch)", answers: ["watches"],
        translation: t("Ve la tele todas las tardes.", "He watches TV every evening."),
        mistakes: [
          { match: "watchs", note: t("Tras -ch se añade -es: watches.", "After -ch add -es: watches.") },
          { match: "watch", note: t("Con «he» falta la -es: watches.", "With «he» add -es: watches.") },
        ],
      },
      {
        id: "en.ps.3", kind: "gap", prompt: "My father ___ coffee.", hint: "(not / drink)", answers: ["doesn't drink", "does not drink"],
        translation: t("Mi padre no bebe café.", "My father doesn't drink coffee."),
        mistakes: [
          { match: "doesn't drinks", note: t("Tras «doesn't» el verbo va sin -s.", "After «doesn't» the verb has no -s.") },
          { match: "don't drink", note: t("Con «my father» (he) se usa «doesn't».", "With «my father» (he) use «doesn't».") },
        ],
      },
      {
        id: "en.ps.4", kind: "fix", sentence: "My sister study medicine.", answers: ["My sister studies medicine."],
        translation: t("Mi hermana estudia medicina.", "My sister studies medicine."),
        mistakes: [{ match: "study", note: t("Tercera persona: consonante + y → -ies (studies).", "Third person: consonant + y → -ies (studies).") }],
      },
      {
        id: "en.ps.5", kind: "order", words: ["work", "on", "doesn't", "Sundays", "He"], answers: ["He doesn't work on Sundays."],
        translation: t("No trabaja los domingos.", "He doesn't work on Sundays."),
      },
      {
        id: "en.ps.6", kind: "choice", prompt: "It ___ a lot in April.", options: ["rain", "rains", "raining", "rainy"], answer: "rains",
        translation: t("Llueve mucho en abril.", "It rains a lot in April."),
        mistakes: [{ match: "rain", note: t("Con «it» el verbo lleva -s.", "With «it» the verb takes -s.") }],
      },
    ],
  },
  {
    code: "en.articles.a_an",
    language: "en",
    level: "A1",
    title: t("a / an", "a / an"),
    summary: t(
      "«a» delante de sonido consonántico y «an» delante de sonido vocálico. Cuenta el sonido, no la letra: an hour (la h no suena), a university (suena /juː/).",
      "Use «a» before a consonant sound and «an» before a vowel sound. The sound matters, not the letter: an hour (silent h), a university (sounds /juː/).",
    ),
    structure: "a + /consonante/ · an + /vocal/",
    examples: [
      { text: "an apple, an hour", translation: t("una manzana, una hora", "an apple, an hour") },
      { text: "a car, a university", translation: t("un coche, una universidad", "a car, a university") },
    ],
    exercises: [
      {
        id: "en.art.1", kind: "choice", prompt: "I eat ___ apple every day.", options: ["a", "an"], answer: "an",
        translation: t("Como una manzana al día.", "I eat an apple every day."),
        mistakes: [{ match: "a", note: t("«apple» empieza por sonido vocálico: an.", "«apple» starts with a vowel sound: an.") }],
      },
      {
        id: "en.art.2", kind: "choice", prompt: "She is ___ university student.", options: ["a", "an"], answer: "a",
        translation: t("Es estudiante universitaria.", "She is a university student."),
        mistakes: [{ match: "an", note: t("«university» suena /juː/ (consonántico): a.", "«university» sounds /juː/ (a consonant sound): a.") }],
      },
      {
        id: "en.art.3", kind: "gap", prompt: "We waited for ___ hour.", hint: "(a / an)", answers: ["an"],
        translation: t("Esperamos una hora.", "We waited for an hour."),
        mistakes: [{ match: "a", note: t("En «hour» la h no suena: an hour.", "The h in «hour» is silent: an hour.") }],
      },
      {
        id: "en.art.4", kind: "gap", prompt: "He has ___ big dog.", hint: "(a / an)", answers: ["a"],
        translation: t("Tiene un perro grande.", "He has a big dog."),
        mistakes: [{ match: "an", note: t("Cuenta la palabra siguiente, «big»: a.", "The next word, «big», counts: a.") }],
      },
      {
        id: "en.art.5", kind: "fix", sentence: "It's a honest mistake.", answers: ["It's an honest mistake.", "It is an honest mistake."],
        translation: t("Es un error sin mala intención.", "It's an honest mistake."),
        mistakes: [{ match: "a honest", note: t("En «honest» la h no suena: an honest.", "The h in «honest» is silent: an honest.") }],
      },
      {
        id: "en.art.6", kind: "choice", prompt: "Is there ___ umbrella in the car?", options: ["a", "an"], answer: "an",
        translation: t("¿Hay un paraguas en el coche?", "Is there an umbrella in the car?"),
        mistakes: [{ match: "a", note: t("«umbrella» empieza por sonido vocálico: an.", "«umbrella» starts with a vowel sound: an.") }],
      },
    ],
  },
  {
    code: "en.past_simple.irregular",
    language: "en",
    level: "A2",
    title: t("Pasado simple irregular", "Irregular past simple"),
    summary: t(
      "Muchos verbos frecuentes tienen pasado irregular: go → went, buy → bought, take → took, see → saw, eat → ate. En negativa e interrogativa se usa «did» y el verbo vuelve a la forma base: I didn't go, did you eat?",
      "Many common verbs have irregular past forms: go → went, buy → bought, take → took, see → saw, eat → ate. Negatives and questions use «did» and the base form: I didn't go, did you eat?",
    ),
    structure: "subject + past form · didn't + base form",
    examples: [
      { text: "We went to the beach.", translation: t("Fuimos a la playa.", "We went to the beach.") },
      { text: "She didn't see the message.", translation: t("No vio el mensaje.", "She didn't see the message.") },
    ],
    exercises: [
      {
        id: "en.past.1", kind: "choice", prompt: "Yesterday we ___ to the beach.", options: ["go", "went", "goed", "gone"], answer: "went",
        translation: t("Ayer fuimos a la playa.", "Yesterday we went to the beach."),
        mistakes: [{ match: "goed", note: t("«go» es irregular: went.", "«go» is irregular: went.") }],
      },
      {
        id: "en.past.2", kind: "gap", prompt: "I ___ a new phone last week.", hint: "(buy)", answers: ["bought"],
        translation: t("Compré un móvil nuevo la semana pasada.", "I bought a new phone last week."),
        mistakes: [{ match: "buyed", note: t("«buy» es irregular: bought.", "«buy» is irregular: bought.") }],
      },
      {
        id: "en.past.3", kind: "gap", prompt: "They ___ the bus this morning.", hint: "(take)", answers: ["took"],
        translation: t("Tomaron el autobús esta mañana.", "They took the bus this morning."),
        mistakes: [{ match: "taked", note: t("«take» es irregular: took.", "«take» is irregular: took.") }],
      },
      {
        id: "en.past.4", kind: "fix", sentence: "She didn't went to work yesterday.", answers: ["She didn't go to work yesterday.", "She did not go to work yesterday."],
        translation: t("Ayer no fue a trabajar.", "She didn't go to work yesterday."),
        mistakes: [{ match: "didn't went", note: t("Tras «didn't» va la forma base: go.", "After «didn't» use the base form: go.") }],
      },
      {
        id: "en.past.5", kind: "order", words: ["saw", "last", "I", "night", "a", "film"],
        answers: ["I saw a film last night.", "Last night I saw a film.", "Last night, I saw a film."],
        translation: t("Anoche vi una película.", "I saw a film last night."),
      },
      {
        id: "en.past.6", kind: "choice", prompt: "Did you ___ breakfast?", options: ["ate", "eat", "eaten", "eats"], answer: "eat",
        translation: t("¿Desayunaste?", "Did you eat breakfast?"),
        mistakes: [{ match: "ate", note: t("Con «did» el verbo va en forma base: eat.", "With «did» use the base form: eat.") }],
      },
    ],
  },
  {
    code: "en.present_perfect.vs_past",
    language: "en",
    level: "B1",
    title: t("Present perfect o pasado simple", "Present perfect vs past simple"),
    summary: t(
      "El present perfect (have + participio) habla de experiencias o de un tiempo que no ha terminado: ever, never, already, yet, since, for. Con un momento terminado y concreto (yesterday, in 2010, two days ago) se usa el pasado simple.",
      "The present perfect (have + past participle) talks about experiences or unfinished time: ever, never, already, yet, since, for. With a finished, specific time (yesterday, in 2010, two days ago) use the past simple.",
    ),
    structure: "have/has + participle · past simple + finished time",
    examples: [
      { text: "I have been to Japan twice.", translation: t("He estado en Japón dos veces.", "I have been to Japan twice.") },
      { text: "I went to Japan in 2019.", translation: t("Fui a Japón en 2019.", "I went to Japan in 2019.") },
    ],
    exercises: [
      {
        id: "en.pp.1", kind: "choice", prompt: "I ___ to Japan twice.", options: ["have been", "went", "was", "have went"], answer: "have been",
        translation: t("He estado en Japón dos veces.", "I have been to Japan twice."),
        mistakes: [{ match: "have went", note: t("El participio de «go» es «gone»; para experiencias se dice «have been».", "The participle of «go» is «gone»; for experiences say «have been».") }],
      },
      {
        id: "en.pp.2", kind: "choice", prompt: "She ___ her keys yesterday.", options: ["has lost", "lost", "have lost", "loses"], answer: "lost",
        translation: t("Ayer perdió las llaves.", "She lost her keys yesterday."),
        mistakes: [{ match: "has lost", note: t("«yesterday» es tiempo terminado: pasado simple.", "«yesterday» is finished time: past simple.") }],
      },
      {
        id: "en.pp.3", kind: "gap", prompt: "We ___ here since 2019.", hint: "(live)", answers: ["have lived", "'ve lived", "have been living", "'ve been living"],
        translation: t("Vivimos aquí desde 2019.", "We have lived here since 2019."),
        mistakes: [
          { match: "live", note: t("Con «since» la acción sigue: present perfect (have lived).", "With «since» the action continues: present perfect (have lived).") },
          { match: "lived", note: t("Con «since» se usa present perfect: have lived.", "With «since» use the present perfect: have lived.") },
        ],
      },
      {
        id: "en.pp.4", kind: "fix", sentence: "I have seen him two days ago.", answers: ["I saw him two days ago."],
        translation: t("Lo vi hace dos días.", "I saw him two days ago."),
        mistakes: [{ match: "have seen", note: t("«ago» marca tiempo terminado: pasado simple (saw).", "«ago» marks finished time: past simple (saw).") }],
      },
      {
        id: "en.pp.5", kind: "order", words: ["finished", "yet", "Have", "you"], answers: ["Have you finished yet?"],
        translation: t("¿Ya has terminado?", "Have you finished yet?"),
      },
      {
        id: "en.pp.6", kind: "gap", prompt: "He ___ his homework yet.", hint: "(not / finish)", answers: ["hasn't finished", "has not finished"],
        translation: t("Todavía no ha terminado los deberes.", "He hasn't finished his homework yet."),
        mistakes: [
          { match: "didn't finish", note: t("Con «yet» se usa present perfect: hasn't finished.", "With «yet» use the present perfect: hasn't finished.") },
          { match: "haven't finished", note: t("Con «he» se usa «has»: hasn't finished.", "With «he» use «has»: hasn't finished.") },
        ],
      },
    ],
  },
];
