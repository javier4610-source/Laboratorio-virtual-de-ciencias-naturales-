import type { GrammarPoint } from "../types";
import { t } from "./t";

export const ES: GrammarPoint[] = [
  {
    code: "es.ser_estar.states",
    language: "es",
    level: "A1",
    title: t("«Estar» para estados y lugar", "«Estar» for states and location"),
    summary: t(
      "«Ser» describe identidad, origen, profesión y características (es médico, es alto). «Estar» describe estados y sentimientos pasajeros y la ubicación (está cansada, están en Madrid).",
      "«Ser» describes identity, origin, profession and characteristics (es médico, es alto). «Estar» describes temporary states, feelings and location (está cansada, están en Madrid).",
    ),
    structure: "ser: identidad · estar: estado / lugar",
    examples: [
      { text: "Mi hermano es profesor.", translation: t("Mi hermano es profesor.", "My brother is a teacher.") },
      { text: "Hoy estoy muy cansada.", translation: t("Hoy estoy muy cansada.", "Today I'm very tired.") },
    ],
    exercises: [
      {
        id: "es.se.1", kind: "choice", prompt: "Hoy ___ muy cansada.", options: ["soy", "estoy", "es", "está"], answer: "estoy",
        translation: t("Hoy estoy muy cansada.", "Today I'm very tired."),
        mistakes: [{ match: "soy", note: t("«Cansada» es un estado: estar.", "«Cansada» is a state: estar.") }],
      },
      {
        id: "es.se.2", kind: "gap", prompt: "Mis padres ___ en Madrid.", hint: "(estar)", answers: ["están"],
        translation: t("Mis padres están en Madrid.", "My parents are in Madrid."),
        mistakes: [{ match: "son", note: t("La ubicación se expresa con «estar».", "Location is expressed with «estar».") }],
      },
      {
        id: "es.se.3", kind: "gap", prompt: "Mi hermano ___ médico.", hint: "(ser)", answers: ["es"],
        translation: t("Mi hermano es médico.", "My brother is a doctor."),
        mistakes: [{ match: "está", note: t("La profesión es identidad: «ser».", "A profession is identity: «ser».") }],
      },
      {
        id: "es.se.4", kind: "fix", sentence: "Juan es enfermo hoy.", answers: ["Juan está enfermo hoy.", "Hoy Juan está enfermo."],
        translation: t("Juan está enfermo hoy.", "Juan is ill today."),
        mistakes: [{ match: "es enfermo", note: t("Estar enfermo es un estado: «está».", "Being ill is a state: «está».") }],
      },
      {
        id: "es.se.5", kind: "order", words: ["contentos", "Estamos", "muy"], answers: ["Estamos muy contentos."],
        translation: t("Estamos muy contentos.", "We are very happy."),
      },
      {
        id: "es.se.6", kind: "choice", prompt: "¿Dónde ___ el baño?", options: ["es", "está"], answer: "está",
        translation: t("¿Dónde está el baño?", "Where is the bathroom?"),
        mistakes: [{ match: "es", note: t("Para preguntar por la ubicación: «está».", "To ask about location: «está».") }],
      },
    ],
  },
  {
    code: "es.gender.ma_masculine",
    language: "es",
    level: "A1",
    title: t("Nombres masculinos en -ma", "Masculine nouns ending in -ma"),
    summary: t(
      "Muchos nombres de origen griego terminados en -ma son masculinos: el problema, el tema, el idioma, el sistema, el programa, el clima. También el mapa y el día. Excepción frecuente al revés: la mano es femenino.",
      "Many nouns of Greek origin ending in -ma are masculine: el problema, el tema, el idioma, el sistema, el programa, el clima. So are el mapa and el día. A common exception the other way: la mano is feminine.",
    ),
    structure: "el problema · el idioma · el mapa · la mano",
    examples: [
      { text: "Tengo un problema.", translation: t("Tengo un problema.", "I have a problem.") },
      { text: "El idioma chino es fascinante.", translation: t("El idioma chino es fascinante.", "The Chinese language is fascinating.") },
    ],
    exercises: [
      {
        id: "es.ma.1", kind: "choice", prompt: "Tengo ___ problema.", options: ["un", "una"], answer: "un",
        translation: t("Tengo un problema.", "I have a problem."),
        mistakes: [{ match: "una", note: t("«problema» es masculino aunque termine en -a.", "«problema» is masculine even though it ends in -a.") }],
      },
      {
        id: "es.ma.2", kind: "gap", prompt: "El español es ___ idioma bonito.", hint: "(un / una)", answers: ["un"],
        translation: t("El español es un idioma bonito.", "Spanish is a beautiful language."),
        mistakes: [{ match: "una", note: t("«idioma» es masculino.", "«idioma» is masculine.") }],
      },
      {
        id: "es.ma.3", kind: "choice", prompt: "___ clima de aquí es seco.", options: ["El", "La"], answer: "El",
        translation: t("El clima de aquí es seco.", "The climate here is dry."),
        mistakes: [{ match: "la", note: t("«clima» es masculino.", "«clima» is masculine.") }],
      },
      {
        id: "es.ma.4", kind: "fix", sentence: "La tema de hoy es difícil.", answers: ["El tema de hoy es difícil."],
        translation: t("El tema de hoy es difícil.", "Today's topic is difficult."),
        mistakes: [{ match: "la tema", note: t("«tema» es masculino: el tema.", "«tema» is masculine: el tema.") }],
      },
      {
        id: "es.ma.5", kind: "gap", prompt: "¿Dónde está ___ mapa?", hint: "(el / la)", answers: ["el"],
        translation: t("¿Dónde está el mapa?", "Where is the map?"),
        mistakes: [{ match: "la", note: t("«mapa» es masculino.", "«mapa» is masculine.") }],
      },
      {
        id: "es.ma.6", kind: "choice", prompt: "Me duele ___ mano.", options: ["el", "la"], answer: "la",
        translation: t("Me duele la mano.", "My hand hurts."),
        mistakes: [{ match: "el", note: t("«mano» es la excepción: termina en -o y es femenino.", "«mano» is the exception: it ends in -o and is feminine.") }],
      },
    ],
  },
  {
    code: "es.gustar.structure",
    language: "es",
    level: "A1",
    title: t("La estructura de «gustar»", "The «gustar» structure"),
    summary: t(
      "Con «gustar» lo que gusta es el sujeto: me/te/le/nos/os/les + gusta + singular o infinitivo, y gustan + plural. La persona va con el pronombre, nunca como sujeto («yo gusto» no significa «me gusta»).",
      "With «gustar» the thing liked is the subject: me/te/le/nos/os/les + gusta + singular or infinitive, and gustan + plural. The person goes in the pronoun, never as the subject («yo gusto» does not mean «I like»).",
    ),
    structure: "(a mí) me + gusta + singular / infinitivo · gustan + plural",
    examples: [
      { text: "Me gusta el chocolate.", translation: t("Me gusta el chocolate.", "I like chocolate.") },
      { text: "A Ana le gustan los gatos.", translation: t("A Ana le gustan los gatos.", "Ana likes cats.") },
    ],
    exercises: [
      {
        id: "es.gu.1", kind: "choice", prompt: "Me ___ los gatos.", options: ["gusta", "gustan", "gusto", "gustas"], answer: "gustan",
        translation: t("Me gustan los gatos.", "I like cats."),
        mistakes: [{ match: "gusta", note: t("«los gatos» es plural: gustan.", "«los gatos» is plural: gustan.") }],
      },
      {
        id: "es.gu.2", kind: "gap", prompt: "A mi hermana le ___ bailar.", hint: "(gustar)", answers: ["gusta"],
        translation: t("A mi hermana le gusta bailar.", "My sister likes dancing."),
        mistakes: [{ match: "gustan", note: t("Con un infinitivo se usa el singular: gusta.", "With an infinitive use the singular: gusta.") }],
      },
      {
        id: "es.gu.3", kind: "gap", prompt: "A nosotros ___ gusta el chocolate.", hint: "(pronombre)", answers: ["nos"],
        translation: t("A nosotros nos gusta el chocolate.", "We like chocolate."),
        mistakes: [{ match: "les", note: t("Para «nosotros» el pronombre es «nos».", "For «nosotros» the pronoun is «nos».") }],
      },
      {
        id: "es.gu.4", kind: "fix", sentence: "Yo gusto la música.", answers: ["Me gusta la música.", "A mí me gusta la música."],
        translation: t("Me gusta la música.", "I like music."),
        mistakes: [{ match: "yo gusto", note: t("La persona va en el pronombre: «me gusta».", "The person goes in the pronoun: «me gusta».") }],
      },
      {
        id: "es.gu.5", kind: "order", words: ["les", "A", "gusta", "ellos", "viajar"], answers: ["A ellos les gusta viajar."],
        translation: t("A ellos les gusta viajar.", "They like travelling."),
      },
      {
        id: "es.gu.6", kind: "choice", prompt: "¿Te ___ las películas de terror?", options: ["gusta", "gustan"], answer: "gustan",
        translation: t("¿Te gustan las películas de terror?", "Do you like horror films?"),
        mistakes: [{ match: "gusta", note: t("«las películas» es plural: gustan.", "«las películas» is plural: gustan.") }],
      },
    ],
  },
  {
    code: "es.preterito.regular",
    language: "es",
    level: "A2",
    title: t("Pretérito indefinido regular", "Regular preterite"),
    summary: t(
      "Verbos en -ar: -é, -aste, -ó, -amos, -asteis, -aron. En -er/-ir: -í, -iste, -ió, -imos, -isteis, -ieron. La tilde cambia el significado: hablo (presente) / habló (pasado).",
      "-ar verbs: -é, -aste, -ó, -amos, -asteis, -aron. -er/-ir verbs: -í, -iste, -ió, -imos, -isteis, -ieron. The accent changes the meaning: hablo (present) / habló (past).",
    ),
    structure: "hablé · comí · viví",
    examples: [
      { text: "Ayer hablé con mi madre.", translation: t("Ayer hablé con mi madre.", "Yesterday I spoke to my mother.") },
      { text: "Ellos vivieron en Lima.", translation: t("Ellos vivieron en Lima.", "They lived in Lima.") },
    ],
    exercises: [
      {
        id: "es.pret.1", kind: "choice", prompt: "Ayer ___ con mi madre.", options: ["hablo", "hablé", "hablaba", "hablaré"], answer: "hablé",
        translation: t("Ayer hablé con mi madre.", "Yesterday I spoke to my mother."),
        mistakes: [{ match: "hablo", note: t("«hablo» es presente; el pasado de «yo» es «hablé».", "«hablo» is present; the past for «yo» is «hablé».") }],
      },
      {
        id: "es.pret.2", kind: "gap", prompt: "Ella ___ una carta.", hint: "(escribir)", answers: ["escribió"],
        translation: t("Ella escribió una carta.", "She wrote a letter."),
        mistakes: [{ match: "escribe", note: t("Es pasado: -ir en «ella» → -ió (escribió).", "It's past: -ir with «ella» → -ió (escribió).") }],
      },
      {
        id: "es.pret.3", kind: "gap", prompt: "Nosotros ___ en un restaurante.", hint: "(comer)", answers: ["comimos"],
        translation: t("Comimos en un restaurante.", "We ate in a restaurant."),
        mistakes: [{ match: "comemos", note: t("«comemos» es presente; en pasado: comimos.", "«comemos» is present; past: comimos.") }],
      },
      {
        id: "es.pret.4", kind: "fix", sentence: "Ellos trabajó mucho la semana pasada.", answers: ["Ellos trabajaron mucho la semana pasada."],
        translation: t("Trabajaron mucho la semana pasada.", "They worked a lot last week."),
        mistakes: [{ match: "ellos trabajó", note: t("Con «ellos» la terminación es -aron.", "With «ellos» the ending is -aron.") }],
      },
      {
        id: "es.pret.5", kind: "order", words: ["anoche", "película", "una", "Vimos"], answers: ["Vimos una película anoche.", "Anoche vimos una película."],
        translation: t("Anoche vimos una película.", "We watched a film last night."),
      },
      {
        id: "es.pret.6", kind: "choice", prompt: "¿Tú ___ el libro?", options: ["terminaste", "terminó", "terminé", "terminas"], answer: "terminaste",
        translation: t("¿Terminaste el libro?", "Did you finish the book?"),
        mistakes: [{ match: "terminó", note: t("Con «tú» la terminación es -aste.", "With «tú» the ending is -aste.") }],
      },
    ],
  },
  {
    code: "es.subjuntivo.querer_que",
    language: "es",
    level: "B1",
    title: t("«Querer que» + subjuntivo", "«Querer que» + subjunctive"),
    summary: t(
      "Con verbos de deseo o necesidad (querer, esperar, necesitar, ojalá) y dos sujetos distintos, el segundo verbo va en subjuntivo: quiero que vengas. Si el sujeto es el mismo, se usa el infinitivo: quiero venir.",
      "With verbs of wishing or need (querer, esperar, necesitar, ojalá) and two different subjects, the second verb is subjunctive: quiero que vengas. With the same subject, use the infinitive: quiero venir.",
    ),
    structure: "quiero que + subjuntivo · quiero + infinitivo",
    examples: [
      { text: "Quiero que vengas a mi fiesta.", translation: t("Quiero que vengas a mi fiesta.", "I want you to come to my party.") },
      { text: "Quiero ir a la playa.", translation: t("Quiero ir a la playa.", "I want to go to the beach.") },
    ],
    exercises: [
      {
        id: "es.subj.1", kind: "choice", prompt: "Quiero que tú ___ conmigo.", options: ["vienes", "vengas", "venir", "vendrás"], answer: "vengas",
        translation: t("Quiero que vengas conmigo.", "I want you to come with me."),
        mistakes: [{ match: "vienes", note: t("Dos sujetos tras «quiero que»: subjuntivo (vengas).", "Two subjects after «quiero que»: subjunctive (vengas).") }],
      },
      {
        id: "es.subj.2", kind: "gap", prompt: "Mis padres quieren que yo ___ medicina.", hint: "(estudiar)", answers: ["estudie"],
        translation: t("Mis padres quieren que estudie medicina.", "My parents want me to study medicine."),
        mistakes: [{ match: "estudio", note: t("Tras «quieren que» con otro sujeto: subjuntivo (estudie).", "After «quieren que» with another subject: subjunctive (estudie).") }],
      },
      {
        id: "es.subj.3", kind: "gap", prompt: "Yo quiero ___ a la playa.", hint: "(ir)", answers: ["ir"],
        translation: t("Quiero ir a la playa.", "I want to go to the beach."),
        mistakes: [{ match: "vaya", note: t("El sujeto es el mismo (yo): infinitivo.", "Same subject (yo): infinitive.") }],
      },
      {
        id: "es.subj.4", kind: "fix", sentence: "Espero que tienes un buen día.", answers: ["Espero que tengas un buen día."],
        translation: t("Espero que tengas un buen día.", "I hope you have a good day."),
        mistakes: [{ match: "tienes", note: t("«Espero que» pide subjuntivo: tengas.", "«Espero que» takes the subjunctive: tengas.") }],
      },
      {
        id: "es.subj.5", kind: "order", words: ["que", "Necesito", "me", "ayudes"], answers: ["Necesito que me ayudes."],
        translation: t("Necesito que me ayudes.", "I need you to help me."),
      },
      {
        id: "es.subj.6", kind: "choice", prompt: "Ojalá ___ sol mañana.", options: ["hace", "haga", "hará", "hacer"], answer: "haga",
        translation: t("Ojalá haga sol mañana.", "I hope it's sunny tomorrow."),
        mistakes: [{ match: "hace", note: t("«Ojalá» siempre va con subjuntivo.", "«Ojalá» always takes the subjunctive.") }],
      },
    ],
  },
];
