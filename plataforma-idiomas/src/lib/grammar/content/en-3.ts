/** Inglés: tercera tanda de puntos (B2 → C2). */
import type { GrammarPoint } from "../types";
import { t } from "./t";

export const EN_3: GrammarPoint[] = [
  {
    code: "en.conditional.third_wish",
    language: "en",
    level: "B2",
    title: t("Tercer condicional y «wish»", "Third conditional and «wish»"),
    summary: t(
      "Para imaginar un pasado distinto: if + past perfect, would have + participio. Para lamentar el pasado se usa «I wish / If only» + past perfect; para el presente, «I wish» + past simple.",
      "To imagine a different past: if + past perfect, would have + past participle. To regret the past use «I wish / If only» + past perfect; for the present, «I wish» + past simple.",
    ),
    structure: "If + had + participle, would have + participle · I wish + had + participle",
    examples: [
      { text: "If I had left earlier, I would have caught the train.", translation: t("Si hubiera salido antes, habría cogido el tren.", "If I had left earlier, I would have caught the train.") },
      { text: "I wish I had studied harder.", translation: t("Ojalá hubiera estudiado más.", "I wish I had studied harder.") },
    ],
    exercises: [
      {
        id: "en.c3.1", kind: "choice", prompt: "If she had asked me, I ___ her.", options: ["would have helped", "would help", "had helped", "will help"], answer: "would have helped",
        translation: t("Si me lo hubiera pedido, la habría ayudado.", "If she had asked me, I would have helped her."),
        mistakes: [{ match: "would help", note: t("Es un pasado imaginado: «would have helped».", "It's an imagined past: «would have helped».") }],
      },
      {
        id: "en.c3.2", kind: "gap", prompt: "If we ___ the map, we wouldn't have got lost.", hint: "(take)", answers: ["had taken", "'d taken"],
        translation: t("Si hubiéramos llevado el mapa, no nos habríamos perdido.", "If we had taken the map, we wouldn't have got lost."),
        mistakes: [{ match: "would have taken", note: t("Tras «if» va el past perfect, no «would have».", "After «if» use the past perfect, not «would have».") }],
      },
      {
        id: "en.c3.3", kind: "choice", prompt: "I wish I ___ that email yesterday.", options: ["hadn't sent", "didn't send", "wouldn't send", "haven't sent"], answer: "hadn't sent",
        translation: t("Ojalá no hubiera enviado ese correo ayer.", "I wish I hadn't sent that email yesterday."),
        mistakes: [{ match: "didn't send", note: t("Para lamentar el pasado: wish + past perfect («hadn't sent»).", "To regret the past: wish + past perfect («hadn't sent»).") }],
      },
      {
        id: "en.c3.4", kind: "fix", sentence: "If I would have known, I would have called you.", answers: ["If I had known, I would have called you.", "If I'd known, I would have called you.", "If I had known, I'd have called you."],
        translation: t("Si lo hubiera sabido, te habría llamado.", "If I had known, I would have called you."),
      },
      {
        id: "en.c3.5", kind: "order", words: ["more", "I", "had", "wish", "slept", "I"], answers: ["I wish I had slept more."],
        translation: t("Ojalá hubiera dormido más.", "I wish I had slept more."),
      },
    ],
  },
  {
    code: "en.inversion",
    language: "en",
    level: "C1",
    title: t("La inversión para dar énfasis", "Inversion for emphasis"),
    summary: t(
      "Tras expresiones negativas o restrictivas al principio de la frase (Never, Rarely, Not only, No sooner, Under no circumstances, Only then) el auxiliar va delante del sujeto, como en una pregunta. Es propio del registro formal.",
      "After negative or restrictive expressions at the start of a sentence (Never, Rarely, Not only, No sooner, Under no circumstances, Only then) the auxiliary comes before the subject, as in a question. It belongs to formal style.",
    ),
    structure: "Never + auxiliary + subject + verb · Not only + aux + subject…, but…",
    examples: [
      { text: "Never have I seen such a beautiful view.", translation: t("Nunca he visto una vista tan bonita.", "Never have I seen such a beautiful view.") },
      { text: "Not only did he apologise, but he also paid for the damage.", translation: t("No solo se disculpó, sino que también pagó los daños.", "Not only did he apologise, but he also paid for the damage.") },
    ],
    exercises: [
      {
        id: "en.inv.1", kind: "choice", prompt: "Rarely ___ such dedication.", options: ["have I seen", "I have seen", "I saw", "seen I have"], answer: "have I seen",
        translation: t("Rara vez he visto tanta dedicación.", "Rarely have I seen such dedication."),
        mistakes: [{ match: "I have seen", note: t("Tras «Rarely» al inicio, el auxiliar va antes del sujeto: «have I seen».", "After initial «Rarely», the auxiliary goes before the subject: «have I seen».") }],
      },
      {
        id: "en.inv.2", kind: "gap", prompt: "No sooner ___ we arrived than it started to rain.", hint: "(have, pasado)", answers: ["had"],
        translation: t("Nada más llegar, empezó a llover.", "No sooner had we arrived than it started to rain."),
        mistakes: [{ match: "did", note: t("«No sooner» va con past perfect: «had we arrived».", "«No sooner» goes with the past perfect: «had we arrived».") }],
      },
      {
        id: "en.inv.3", kind: "fix", sentence: "Under no circumstances you should open this door.", answers: ["Under no circumstances should you open this door."],
        translation: t("Bajo ninguna circunstancia debes abrir esta puerta.", "Under no circumstances should you open this door."),
      },
      {
        id: "en.inv.4", kind: "choice", prompt: "Not only ___ late, but she also forgot the tickets.", options: ["was she", "she was", "she did", "did she was"], answer: "was she",
        translation: t("No solo llegó tarde, sino que además olvidó las entradas.", "Not only was she late, but she also forgot the tickets."),
        mistakes: [{ match: "she was", note: t("Tras «Not only» al inicio hay inversión: «was she».", "After initial «Not only» there is inversion: «was she».") }],
      },
      {
        id: "en.inv.5", kind: "order", words: ["did", "Only", "understand", "then", "I"], answers: ["Only then did I understand."],
        translation: t("Solo entonces lo entendí.", "Only then did I understand."),
      },
    ],
  },
  {
    code: "en.conditional.mixed",
    language: "en",
    level: "C1",
    title: t("Condicionales mixtos", "Mixed conditionals"),
    summary: t(
      "Mezclan tiempos: una condición pasada con un resultado presente (If I had taken the job, I would be rich now) o una condición presente con un resultado pasado (If I were braver, I would have said something).",
      "They mix times: a past condition with a present result (If I had taken the job, I would be rich now) or a present condition with a past result (If I were braver, I would have said something).",
    ),
    structure: "If + past perfect, would + verb (now) · If + past simple, would have + participle",
    examples: [
      { text: "If I had saved more, I wouldn't be worried now.", translation: t("Si hubiera ahorrado más, ahora no estaría preocupado.", "If I had saved more, I wouldn't be worried now.") },
      { text: "If she spoke French, she would have got the job.", translation: t("Si hablara francés, habría conseguido el trabajo.", "If she spoke French, she would have got the job.") },
    ],
    exercises: [
      {
        id: "en.mix.1", kind: "choice", prompt: "If I had gone to bed earlier, I ___ so tired now.", options: ["wouldn't be", "wouldn't have been", "won't be", "hadn't been"], answer: "wouldn't be",
        translation: t("Si me hubiera acostado antes, ahora no estaría tan cansado.", "If I had gone to bed earlier, I wouldn't be so tired now."),
        mistakes: [{ match: "wouldn't have been", note: t("El resultado es presente («now»): «wouldn't be».", "The result is in the present («now»): «wouldn't be».") }],
      },
      {
        id: "en.mix.2", kind: "choice", prompt: "If he ___ so shy, he would have asked her out.", options: ["weren't", "hadn't", "wouldn't be", "isn't"], answer: "weren't",
        translation: t("Si no fuera tan tímido, le habría pedido salir.", "If he weren't so shy, he would have asked her out."),
        mistakes: [{ match: "isn't", note: t("La condición es irreal en el presente: «weren't».", "The condition is unreal in the present: «weren't».") }],
      },
      {
        id: "en.mix.3", kind: "gap", prompt: "If you had listened to me, we ___ lost now.", hint: "(not be)", answers: ["wouldn't be", "would not be"],
        translation: t("Si me hubieras hecho caso, ahora no estaríamos perdidos.", "If you had listened to me, we wouldn't be lost now."),
      },
      {
        id: "en.mix.4", kind: "fix", sentence: "If I had won the lottery, I would have lived in a castle now.", answers: ["If I had won the lottery, I would live in a castle now.", "If I'd won the lottery, I would live in a castle now.", "If I had won the lottery, I'd live in a castle now."],
        translation: t("Si me hubiera tocado la lotería, ahora viviría en un castillo.", "If I had won the lottery, I would live in a castle now."),
      },
      {
        id: "en.mix.5", kind: "order", words: ["rich", "be", "would", "I", "now"], answers: ["I would be rich now.", "Now I would be rich."],
        instruction: t("Ordena el resultado: «If I had invested in 2010, …»", "Order the result: «If I had invested in 2010, …»"),
        translation: t("Ahora sería rico.", "I would be rich now."),
      },
    ],
  },
  {
    code: "en.subjunctive.formal",
    language: "en",
    level: "C2",
    title: t("El subjuntivo en inglés", "The subjunctive in English"),
    summary: t(
      "Tras verbos y adjetivos de exigencia o recomendación (insist, demand, suggest, essential, vital) se usa la forma base del verbo para todas las personas: «that he be», «that she go». También en fórmulas fijas como «If I were you» o «Be that as it may».",
      "After verbs and adjectives of demand or recommendation (insist, demand, suggest, essential, vital) use the base form for every person: «that he be», «that she go». Also in fixed phrases such as «If I were you» or «Be that as it may».",
    ),
    structure: "insist / demand / suggest + that + subject + base form",
    examples: [
      { text: "The committee insisted that he resign.", translation: t("El comité insistió en que dimitiera.", "The committee insisted that he resign.") },
      { text: "It is vital that every student be informed.", translation: t("Es vital que todos los alumnos estén informados.", "It is vital that every student be informed.") },
    ],
    exercises: [
      {
        id: "en.subj.1", kind: "choice", prompt: "The doctor recommended that she ___ more rest.", options: ["get", "gets", "got", "will get"], answer: "get",
        translation: t("El médico recomendó que descansara más.", "The doctor recommended that she get more rest."),
        mistakes: [{ match: "gets", note: t("En subjuntivo se usa la forma base, sin -s: «that she get».", "The subjunctive uses the base form, no -s: «that she get».") }],
      },
      {
        id: "en.subj.2", kind: "gap", prompt: "It is essential that the contract ___ signed today.", hint: "(be)", answers: ["be"],
        translation: t("Es imprescindible que el contrato se firme hoy.", "It is essential that the contract be signed today."),
        mistakes: [{ match: "is", note: t("Tras «essential that» va la forma base: «be signed».", "After «essential that» use the base form: «be signed».") }],
      },
      {
        id: "en.subj.3", kind: "fix", sentence: "They demanded that he pays the fine immediately.", answers: ["They demanded that he pay the fine immediately."],
        translation: t("Exigieron que pagara la multa de inmediato.", "They demanded that he pay the fine immediately."),
      },
      {
        id: "en.subj.4", kind: "choice", prompt: "If I ___ you, I would accept the offer.", options: ["were", "am", "be", "would be"], answer: "were",
        translation: t("Yo que tú, aceptaría la oferta.", "If I were you, I would accept the offer."),
        mistakes: [{ match: "am", note: t("En la condición irreal se usa «were» con todas las personas.", "In an unreal condition use «were» with every person.") }],
      },
      {
        id: "en.subj.5", kind: "order", words: ["that", "suggest", "leave", "We", "she", "early"], answers: ["We suggest that she leave early."],
        translation: t("Sugerimos que se vaya temprano.", "We suggest that she leave early."),
      },
    ],
  },
  {
    code: "en.ellipsis.so_do_so",
    language: "en",
    level: "C2",
    title: t("Elipsis y sustitución: «so», «do so», «neither»", "Ellipsis and substitution: «so», «do so», «neither»"),
    summary: t(
      "Para no repetir se sustituye: «I think so / I hope not» en lugar de una oración, «so do I / neither did she» para coincidir, y «do so» para retomar una acción en registro formal. El auxiliar repite el tiempo de la frase anterior.",
      "To avoid repetition we substitute: «I think so / I hope not» instead of a clause, «so do I / neither did she» to agree, and «do so» to refer back to an action in formal style. The auxiliary repeats the tense of the previous sentence.",
    ),
    structure: "so / neither + auxiliary + subject · I think so / I hope not · do so",
    examples: [
      { text: "— Will it rain? — I hope not.", translation: t("—¿Lloverá? —Espero que no.", "— Will it rain? — I hope not.") },
      { text: "She didn't enjoy the film, and neither did I.", translation: t("A ella no le gustó la película, y a mí tampoco.", "She didn't enjoy the film, and neither did I.") },
    ],
    exercises: [
      {
        id: "en.ell.1", kind: "choice", prompt: "I've never been to Japan, and ___ my sister.", options: ["neither has", "so has", "neither does", "either has"], answer: "neither has",
        translation: t("Nunca he estado en Japón, y mi hermana tampoco.", "I've never been to Japan, and neither has my sister."),
        mistakes: [{ match: "neither does", note: t("La frase anterior está en present perfect: el auxiliar es «has».", "The previous sentence is present perfect: the auxiliary is «has».") }],
      },
      {
        id: "en.ell.2", kind: "choice", prompt: "— Is the shop open on Sunday? — I don't think ___.", options: ["so", "it", "that", "yes"], answer: "so",
        translation: t("—¿La tienda abre el domingo? —Creo que no.", "— Is the shop open on Sunday? — I don't think so."),
        mistakes: [{ match: "it", note: t("Para sustituir una oración tras «think» se usa «so».", "To replace a clause after «think» use «so».") }],
      },
      {
        id: "en.ell.3", kind: "gap", prompt: "He promised to call, but he never did ___.", hint: "(sustituye «call»)", answers: ["so"],
        translation: t("Prometió llamar, pero nunca lo hizo.", "He promised to call, but he never did so."),
      },
      {
        id: "en.ell.4", kind: "fix", sentence: "She loves jazz, and so I do.", answers: ["She loves jazz, and so do I."],
        translation: t("A ella le encanta el jazz, y a mí también.", "She loves jazz, and so do I."),
      },
      {
        id: "en.ell.5", kind: "order", words: ["did", "they", "So"], answers: ["So did they."],
        instruction: t("Responde a «We left early.» para decir que ellos también.", "Reply to «We left early.» to say they did too."),
        translation: t("Ellos también.", "So did they."),
      },
    ],
  },
];
