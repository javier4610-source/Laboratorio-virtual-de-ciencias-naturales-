/** Español: segunda tanda de puntos (A1 → B2). */
import type { GrammarPoint } from "../types";
import { t } from "./t";

export const ES_2: GrammarPoint[] = [
  {
    code: "es.hay_esta",
    language: "es",
    level: "A1",
    title: t("«Hay» o «está/están»", "«Hay» or «está/están»"),
    summary: t(
      "«Hay» presenta algo nuevo o indeterminado (hay un banco, hay dos hoteles) y no cambia en plural. «Está/están» localiza algo ya conocido, con artículo definido o nombre propio (el banco está aquí).",
      "«Hay» introduces something new or unspecified (hay un banco, hay dos hoteles) and never changes for plural. «Está/están» locates something already known, with a definite article or a name (el banco está aquí).",
    ),
    structure: "hay + un/una/números/Ø + nombre · el/la/los/las + nombre + está/están",
    examples: [
      { text: "Hay una farmacia en la esquina.", translation: t("Hay una farmacia en la esquina.", "There's a pharmacy on the corner.") },
      { text: "La farmacia está al lado del banco.", translation: t("La farmacia está al lado del banco.", "The pharmacy is next to the bank.") },
    ],
    exercises: [
      {
        id: "es.hay.1", kind: "choice", prompt: "En mi calle ___ dos supermercados.", options: ["hay", "están", "son", "han"], answer: "hay",
        translation: t("En mi calle hay dos supermercados.", "There are two supermarkets on my street."),
        mistakes: [{ match: "están", note: t("Algo nuevo con número → «hay» (invariable).", "Something new with a number → «hay» (invariable).") }],
      },
      {
        id: "es.hay.2", kind: "choice", prompt: "¿Dónde ___ el museo?", options: ["está", "hay", "es", "están"], answer: "está",
        translation: t("¿Dónde está el museo?", "Where is the museum?"),
        mistakes: [{ match: "hay", note: t("«El museo» es algo concreto: se localiza con «está».", "«El museo» is specific: locate it with «está».") }],
      },
      {
        id: "es.hay.3", kind: "gap", prompt: "Las llaves ___ en la mesa.", hint: "(estar)", answers: ["están"],
        translation: t("Las llaves están en la mesa.", "The keys are on the table."),
        mistakes: [{ match: "hay", note: t("Con artículo definido (las llaves) se usa «están».", "With a definite article (las llaves) use «están».") }, { match: "estan", note: t("Lleva tilde: «están».", "It needs an accent: «están».") }],
      },
      {
        id: "es.hay.4", kind: "fix", sentence: "Hay el hospital cerca de aquí.", answers: ["El hospital está cerca de aquí.", "Hay un hospital cerca de aquí."],
        translation: t("El hospital está cerca de aquí.", "The hospital is near here."),
      },
      {
        id: "es.hay.5", kind: "order", words: ["un", "Hay", "en", "parque", "el", "barrio"],
        answers: ["Hay un parque en el barrio.", "En el barrio hay un parque."],
        translation: t("Hay un parque en el barrio.", "There's a park in the neighbourhood."),
      },
      {
        id: "es.hay.6", kind: "gap", prompt: "¿___ un cajero automático por aquí?", hint: "(haber)", answers: ["Hay"],
        translation: t("¿Hay un cajero automático por aquí?", "Is there a cash machine around here?"),
      },
    ],
  },
  {
    code: "es.pronombres.objeto",
    language: "es",
    level: "A2",
    title: t("Pronombres de objeto: lo, la, le, se lo", "Object pronouns: lo, la, le, se lo"),
    summary: t(
      "«Lo, la, los, las» sustituyen al objeto directo; «le, les» al indirecto (a quién). Van antes del verbo conjugado o pegados al infinitivo. Si se juntan «le» y «lo», «le» se convierte en «se»: se lo doy.",
      "«Lo, la, los, las» replace the direct object; «le, les» the indirect one (to whom). They go before a conjugated verb or attached to an infinitive. When «le» meets «lo», «le» becomes «se»: se lo doy.",
    ),
    structure: "lo/la/los/las · le/les · le + lo → se lo",
    examples: [
      { text: "¿Tienes el billete? — Sí, lo tengo.", translation: t("¿Tienes el billete? — Sí, lo tengo.", "Do you have the ticket? — Yes, I have it.") },
      { text: "Le compré flores a mi madre y se las di ayer.", translation: t("Le compré flores a mi madre y se las di ayer.", "I bought my mother flowers and gave them to her yesterday.") },
    ],
    exercises: [
      {
        id: "es.pro.1", kind: "choice", prompt: "¿Ves a María? — Sí, ___ veo.", options: ["la", "le", "lo", "se"], answer: "la",
        translation: t("¿Ves a María? — Sí, la veo.", "Do you see María? — Yes, I see her."),
        mistakes: [{ match: "lo", note: t("María es femenino: «la».", "María is feminine: «la».") }],
      },
      {
        id: "es.pro.2", kind: "choice", prompt: "¿Le diste el libro a Juan? — Sí, ___ lo di.", options: ["se", "le", "lo", "la"], answer: "se",
        translation: t("¿Le diste el libro a Juan? — Sí, se lo di.", "Did you give the book to Juan? — Yes, I gave it to him."),
        mistakes: [{ match: "le", note: t("«Le» + «lo» no puede ir junto: se convierte en «se lo».", "«Le» + «lo» can't go together: it becomes «se lo».") }],
      },
      {
        id: "es.pro.3", kind: "gap", prompt: "Escribo a mis abuelos: ___ escribo cada semana.", hint: "(a mis abuelos)", answers: ["les"],
        translation: t("Les escribo cada semana a mis abuelos.", "I write to my grandparents every week."),
        mistakes: [{ match: "los", note: t("Es objeto indirecto (a quién): «les».", "It's an indirect object (to whom): «les».") }],
      },
      {
        id: "es.pro.4", kind: "fix", sentence: "Voy a comprarlo le mañana.", answers: ["Voy a comprárselo mañana.", "Se lo voy a comprar mañana."],
        translation: t("Se lo voy a comprar mañana.", "I'm going to buy it for him tomorrow."),
      },
      {
        id: "es.pro.5", kind: "order", words: ["las", "Ya", "compré"],
        answers: ["Ya las compré."],
        translation: t("Ya las compré.", "I already bought them."),
      },
      {
        id: "es.pro.6", kind: "gap", prompt: "¿Las entradas? No ___ tengo todavía.", hint: "(las entradas)", answers: ["las"],
        translation: t("¿Las entradas? No las tengo todavía.", "The tickets? I don't have them yet."),
        mistakes: [{ match: "les", note: t("Objeto directo femenino plural: «las».", "Feminine plural direct object: «las».") }],
      },
    ],
  },
  {
    code: "es.por_para",
    language: "es",
    level: "B1",
    title: t("«Por» o «para»", "«Por» or «para»"),
    summary: t(
      "«Para» mira al destino: finalidad (para aprender), destinatario (para ti), plazo (para el lunes) y dirección (salgo para Madrid). «Por» mira a la causa y al recorrido: motivo (por la lluvia), lugar de paso (por el parque), medio (por teléfono), intercambio (por 10 euros) y duración aproximada.",
      "«Para» points to the goal: purpose (para aprender), recipient (para ti), deadline (para el lunes) and destination. «Por» points to cause and route: reason (por la lluvia), passing through (por el parque), means (por teléfono), exchange (por 10 euros) and rough duration.",
    ),
    structure: "para → finalidad, destino, plazo · por → causa, medio, recorrido, intercambio",
    examples: [
      { text: "Estudio español para viajar por Latinoamérica.", translation: t("Estudio español para viajar por Latinoamérica.", "I study Spanish to travel around Latin America.") },
      { text: "Gracias por tu ayuda; este regalo es para ti.", translation: t("Gracias por tu ayuda; este regalo es para ti.", "Thanks for your help; this present is for you.") },
    ],
    exercises: [
      {
        id: "es.pp.1", kind: "choice", prompt: "Este pastel es ___ tu cumpleaños.", options: ["para", "por"], answer: "para",
        translation: t("Este pastel es para tu cumpleaños.", "This cake is for your birthday."),
        mistakes: [{ match: "por", note: t("Destino o finalidad → «para».", "Goal or purpose → «para».") }],
      },
      {
        id: "es.pp.2", kind: "choice", prompt: "No salimos ___ la lluvia.", options: ["por", "para"], answer: "por",
        translation: t("No salimos por la lluvia.", "We didn't go out because of the rain."),
        mistakes: [{ match: "para", note: t("Causa o motivo → «por».", "Cause or reason → «por».") }],
      },
      {
        id: "es.pp.3", kind: "gap", prompt: "Te llamo ___ teléfono esta tarde.", hint: "(medio)", answers: ["por"],
        translation: t("Te llamo por teléfono esta tarde.", "I'll phone you this afternoon."),
        mistakes: [{ match: "para", note: t("Medio de comunicación → «por».", "Means of communication → «por».") }],
      },
      {
        id: "es.pp.4", kind: "gap", prompt: "Necesito el informe ___ el viernes.", hint: "(plazo)", answers: ["para"],
        translation: t("Necesito el informe para el viernes.", "I need the report by Friday."),
        mistakes: [{ match: "por", note: t("Plazo límite → «para».", "Deadline → «para».") }],
      },
      {
        id: "es.pp.5", kind: "fix", sentence: "Compré esta chaqueta para veinte euros.", answers: ["Compré esta chaqueta por veinte euros."],
        translation: t("Compré esta chaqueta por veinte euros.", "I bought this jacket for twenty euros."),
      },
      {
        id: "es.pp.6", kind: "order", words: ["por", "Paseamos", "parque", "el"],
        answers: ["Paseamos por el parque."],
        translation: t("Paseamos por el parque.", "We walked through the park."),
      },
    ],
  },
  {
    code: "es.preterito.vs_imperfecto",
    language: "es",
    level: "B1",
    title: t("Pretérito indefinido o imperfecto", "Preterite or imperfect"),
    summary: t(
      "El imperfecto pinta el fondo: descripciones, costumbres y acciones en curso (llovía, siempre íbamos). El indefinido cuenta los hechos puntuales y terminados que hacen avanzar la historia (llegó, se cayó). «Estaba leyendo cuando sonó el teléfono».",
      "The imperfect paints the background: descriptions, habits and ongoing actions (llovía, siempre íbamos). The preterite tells one-off, completed events that move the story on (llegó, se cayó). «Estaba leyendo cuando sonó el teléfono».",
    ),
    structure: "fondo / costumbre → imperfecto · hecho puntual → indefinido",
    examples: [
      { text: "De niño vivía en un pueblo y jugaba en la calle.", translation: t("De niño vivía en un pueblo y jugaba en la calle.", "As a child I lived in a village and played in the street.") },
      { text: "Hacía frío cuando llegamos al hotel.", translation: t("Hacía frío cuando llegamos al hotel.", "It was cold when we arrived at the hotel.") },
    ],
    exercises: [
      {
        id: "es.pi.1", kind: "choice", prompt: "Cuando era pequeña, ___ al colegio en bici.", options: ["iba", "fui", "voy", "iré"], answer: "iba",
        translation: t("Cuando era pequeña, iba al colegio en bici.", "When I was little, I rode my bike to school."),
        mistakes: [{ match: "fui", note: t("Costumbre en el pasado → imperfecto: «iba».", "A past habit → imperfect: «iba».") }],
      },
      {
        id: "es.pi.2", kind: "choice", prompt: "Ayer ___ a mi jefe en el metro.", options: ["vi", "veía", "veo", "había visto"], answer: "vi",
        translation: t("Ayer vi a mi jefe en el metro.", "Yesterday I saw my boss on the underground."),
        mistakes: [{ match: "veía", note: t("Hecho puntual de ayer → indefinido: «vi».", "A one-off event yesterday → preterite: «vi».") }],
      },
      {
        id: "es.pi.3", kind: "gap", prompt: "Mientras yo cocinaba, mi hermano ___ la mesa.", hint: "(poner, en curso)", answers: ["ponía"],
        translation: t("Mientras yo cocinaba, mi hermano ponía la mesa.", "While I was cooking, my brother was setting the table."),
        mistakes: [{ match: "puso", note: t("Dos acciones simultáneas en curso → imperfecto.", "Two simultaneous ongoing actions → imperfect.") }, { match: "ponia", note: t("Lleva tilde: «ponía».", "It needs an accent: «ponía».") }],
      },
      {
        id: "es.pi.4", kind: "gap", prompt: "Estábamos en la playa cuando ___ a llover.", hint: "(empezar)", answers: ["empezó"],
        translation: t("Estábamos en la playa cuando empezó a llover.", "We were at the beach when it started to rain."),
        mistakes: [{ match: "empezaba", note: t("El hecho que interrumpe va en indefinido: «empezó».", "The interrupting event takes the preterite: «empezó».") }],
      },
      {
        id: "es.pi.5", kind: "fix", sentence: "El sábado pasado íbamos al cine y vimos una comedia.", answers: ["El sábado pasado fuimos al cine y vimos una comedia."],
        translation: t("El sábado pasado fuimos al cine y vimos una comedia.", "Last Saturday we went to the cinema and saw a comedy."),
      },
      {
        id: "es.pi.6", kind: "order", words: ["cuando", "Dormía", "sonó", "teléfono", "el"],
        answers: ["Dormía cuando sonó el teléfono."],
        translation: t("Dormía cuando sonó el teléfono.", "I was sleeping when the phone rang."),
      },
    ],
  },
  {
    code: "es.condicional.si_imperfecto",
    language: "es",
    level: "B2",
    title: t("Si + imperfecto de subjuntivo → condicional", "Si + imperfect subjunctive → conditional"),
    summary: t(
      "Para hipótesis poco probables o irreales: «si» + imperfecto de subjuntivo (tuviera, fuera, pudiera), y la consecuencia en condicional (viajaría). Después de «si» nunca va condicional: «si tendría» es un error frecuente.",
      "For unlikely or unreal hypotheses: «si» + imperfect subjunctive (tuviera, fuera, pudiera), and the result in the conditional (viajaría). Never a conditional after «si»: «si tendría» is a common mistake.",
    ),
    structure: "si + imperfecto de subjuntivo, condicional",
    examples: [
      { text: "Si tuviera más tiempo, aprendería a tocar la guitarra.", translation: t("Si tuviera más tiempo, aprendería a tocar la guitarra.", "If I had more time, I'd learn to play the guitar.") },
      { text: "¿Qué harías si fueras presidente?", translation: t("¿Qué harías si fueras presidente?", "What would you do if you were president?") },
    ],
    exercises: [
      {
        id: "es.si.1", kind: "choice", prompt: "Si ___ dinero, compraría una casa en la playa.", options: ["tuviera", "tendría", "tengo", "tenía"], answer: "tuviera",
        translation: t("Si tuviera dinero, compraría una casa en la playa.", "If I had money, I'd buy a house by the sea."),
        mistakes: [{ match: "tendría", note: t("Después de «si» nunca va condicional: «si tuviera».", "Never a conditional after «si»: «si tuviera».") }],
      },
      {
        id: "es.si.2", kind: "gap", prompt: "Si pudiera, ___ todo el año.", hint: "(viajar, condicional)", answers: ["viajaría"],
        translation: t("Si pudiera, viajaría todo el año.", "If I could, I'd travel all year."),
        mistakes: [{ match: "viajaria", note: t("Lleva tilde: «viajaría».", "It needs an accent: «viajaría».") }, { match: "viajara", note: t("La consecuencia va en condicional: «viajaría».", "The result takes the conditional: «viajaría».") }],
      },
      {
        id: "es.si.3", kind: "gap", prompt: "Si ___ más alto, jugaría al baloncesto.", hint: "(ser)", answers: ["fuera", "fuese"],
        translation: t("Si fuera más alto, jugaría al baloncesto.", "If I were taller, I'd play basketball."),
        mistakes: [{ match: "sería", note: t("Tras «si»: imperfecto de subjuntivo, «fuera».", "After «si»: imperfect subjunctive, «fuera».") }],
      },
      {
        id: "es.si.4", kind: "fix", sentence: "Si sabría la respuesta, te la diría.", answers: ["Si supiera la respuesta, te la diría.", "Si supiese la respuesta, te la diría."],
        translation: t("Si supiera la respuesta, te la diría.", "If I knew the answer, I'd tell you."),
      },
      {
        id: "es.si.5", kind: "order", words: ["fuera", "Si", "yo", "tú", "lo", "aceptaría"],
        answers: ["Si yo fuera tú lo aceptaría.", "Si yo fuera tú, lo aceptaría.", "Yo lo aceptaría si fuera tú."],
        translation: t("Si yo fuera tú, lo aceptaría.", "If I were you, I'd accept it."),
      },
      {
        id: "es.si.6", kind: "choice", prompt: "Si no lloviera, ___ a la montaña.", options: ["iríamos", "vayamos", "fuéramos", "vamos"], answer: "iríamos",
        translation: t("Si no lloviera, iríamos a la montaña.", "If it weren't raining, we'd go to the mountains."),
        mistakes: [{ match: "fuéramos", note: t("La consecuencia va en condicional: «iríamos».", "The result takes the conditional: «iríamos».") }],
      },
    ],
  },
];
