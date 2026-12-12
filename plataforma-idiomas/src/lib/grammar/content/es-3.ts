/** Español: tercera tanda de puntos (B2 → C2). */
import type { GrammarPoint } from "../types";
import { t } from "./t";

export const ES_3: GrammarPoint[] = [
  {
    code: "es.estilo_indirecto",
    language: "es",
    level: "B2",
    title: t("El estilo indirecto en pasado", "Reported speech in the past"),
    summary: t(
      "Con un verbo introductor en pasado (dijo que…), los tiempos retroceden: presente → imperfecto, indefinido → pluscuamperfecto, futuro → condicional. Las órdenes pasan a imperfecto de subjuntivo: «Me pidió que esperara».",
      "With a reporting verb in the past (dijo que…), tenses shift back: present → imperfect, preterite → pluperfect, future → conditional. Commands become imperfect subjunctive: «Me pidió que esperara».",
    ),
    structure: "dijo que + imperfecto / pluscuamperfecto / condicional · pidió que + imperfecto de subjuntivo",
    examples: [
      { text: "Ana dijo que estaba cansada.", translation: t("Ana dijo que estaba cansada.", "Ana said she was tired.") },
      { text: "Me pidió que la llamara.", translation: t("Me pidió que la llamara.", "She asked me to call her.") },
    ],
    exercises: [
      {
        id: "es.ei.1", kind: "choice", prompt: "Luis me dijo que ___ al día siguiente.", options: ["vendría", "vendrá", "viene", "venga"], answer: "vendría",
        translation: t("Luis me dijo que vendría al día siguiente.", "Luis told me he would come the next day."),
        mistakes: [{ match: "vendrá", note: t("Tras «dijo que», el futuro pasa a condicional: «vendría».", "After «dijo que», the future becomes conditional: «vendría».") }],
      },
      {
        id: "es.ei.2", kind: "gap", prompt: "Me contó que ya ___ la película.", hint: "(ver, pluscuamperfecto)", answers: ["había visto"],
        translation: t("Me contó que ya había visto la película.", "He told me he had already seen the film."),
        mistakes: [{ match: "vio", note: t("El indefinido retrocede a pluscuamperfecto: «había visto».", "The preterite shifts back to the pluperfect: «había visto».") }],
      },
      {
        id: "es.ei.3", kind: "choice", prompt: "El profesor nos pidió que ___ en silencio.", options: ["trabajáramos", "trabajamos", "trabajemos", "trabajaríamos"], answer: "trabajáramos",
        translation: t("El profesor nos pidió que trabajáramos en silencio.", "The teacher asked us to work in silence."),
        mistakes: [{ match: "trabajemos", note: t("Con «pidió» en pasado, la orden va en imperfecto de subjuntivo: «trabajáramos».", "With «pidió» in the past, the command goes into the imperfect subjunctive: «trabajáramos».") }],
      },
      {
        id: "es.ei.4", kind: "fix", sentence: "Me preguntó que si quiero café.", answers: ["Me preguntó si quería café.", "Me preguntó que si quería café."],
        translation: t("Me preguntó si quería café.", "She asked me if I wanted coffee."),
      },
      {
        id: "es.ei.5", kind: "order", words: ["que", "Dijeron", "llovía", "fuera"], answers: ["Dijeron que fuera llovía.", "Dijeron que llovía fuera."],
        translation: t("Dijeron que llovía fuera.", "They said it was raining outside."),
      },
    ],
  },
  {
    code: "es.subjuntivo.temporal",
    language: "es",
    level: "C1",
    title: t("Subjuntivo en oraciones temporales", "Subjunctive in time clauses"),
    summary: t(
      "«Cuando, en cuanto, hasta que, mientras, después de que» llevan subjuntivo si se refieren al futuro («Cuando llegues, llámame») e indicativo si hablan de algo habitual o pasado. «Antes de que» lleva siempre subjuntivo.",
      "«Cuando, en cuanto, hasta que, mientras, después de que» take the subjunctive when they refer to the future («Cuando llegues, llámame») and the indicative for habits or the past. «Antes de que» always takes the subjunctive.",
    ),
    structure: "cuando / en cuanto + subjuntivo (futuro) · cuando + indicativo (hábito, pasado)",
    examples: [
      { text: "En cuanto termine, te escribo.", translation: t("En cuanto termine, te escribo.", "As soon as I finish, I'll write to you.") },
      { text: "Cuando era pequeño, vivía en Cádiz.", translation: t("Cuando era pequeño, vivía en Cádiz.", "When I was little, I lived in Cádiz.") },
    ],
    exercises: [
      {
        id: "es.st.1", kind: "choice", prompt: "Cuando ___ a Madrid, iremos al Prado.", options: ["vayamos", "vamos", "iremos", "fuimos"], answer: "vayamos",
        translation: t("Cuando vayamos a Madrid, iremos al Prado.", "When we go to Madrid, we'll go to the Prado."),
        mistakes: [{ match: "iremos", note: t("Tras «cuando» con valor futuro no va el futuro, sino el subjuntivo: «vayamos».", "After future «cuando» use the subjunctive, not the future: «vayamos».") }],
      },
      {
        id: "es.st.2", kind: "choice", prompt: "Siempre que ___ tiempo, voy al gimnasio.", options: ["tengo", "tenga", "tendré", "tuviera"], answer: "tengo",
        translation: t("Siempre que tengo tiempo, voy al gimnasio.", "Whenever I have time, I go to the gym."),
        mistakes: [{ match: "tenga", note: t("Es un hábito, no un futuro: indicativo «tengo».", "It's a habit, not the future: indicative «tengo».") }],
      },
      {
        id: "es.st.3", kind: "gap", prompt: "Salgamos antes de que ___ a llover.", hint: "(empezar)", answers: ["empiece"],
        translation: t("Salgamos antes de que empiece a llover.", "Let's go out before it starts to rain."),
        mistakes: [{ match: "empieza", note: t("«Antes de que» siempre va con subjuntivo: «empiece».", "«Antes de que» always takes the subjunctive: «empiece».") }],
      },
      {
        id: "es.st.4", kind: "fix", sentence: "Te llamaré en cuanto llegaré a casa.", answers: ["Te llamaré en cuanto llegue a casa."],
        translation: t("Te llamaré en cuanto llegue a casa.", "I'll call you as soon as I get home."),
      },
      {
        id: "es.st.5", kind: "order", words: ["hasta", "Espera", "vuelva", "que"], answers: ["Espera hasta que vuelva."],
        translation: t("Espera hasta que vuelva.", "Wait until I come back."),
      },
    ],
  },
  {
    code: "es.se.valores",
    language: "es",
    level: "C1",
    title: t("Los valores de «se»", "The uses of «se»"),
    summary: t(
      "«Se» puede ser reflexivo (se lava), recíproco (se quieren), pronombre de objeto indirecto ante lo/la (se lo doy), impersonal (se vive bien), pasiva refleja (se venden pisos) o accidental (se me olvidó). En la pasiva refleja el verbo concuerda con el sujeto.",
      "«Se» can be reflexive (se lava), reciprocal (se quieren), an indirect object before lo/la (se lo doy), impersonal (se vive bien), passive (se venden pisos) or accidental (se me olvidó). In the passive «se», the verb agrees with the subject.",
    ),
    structure: "se + verbo en 3.ª persona · se + me/te/le + verbo (involuntario)",
    examples: [
      { text: "Se alquilan habitaciones.", translation: t("Se alquilan habitaciones.", "Rooms for rent.") },
      { text: "Se me cayó el vaso.", translation: t("Se me cayó el vaso.", "I dropped the glass (by accident).") },
    ],
    exercises: [
      {
        id: "es.sev.1", kind: "choice", prompt: "En esta tienda se ___ libros antiguos.", options: ["venden", "vende", "vendemos", "venderse"], answer: "venden",
        translation: t("En esta tienda se venden libros antiguos.", "Old books are sold in this shop."),
        mistakes: [{ match: "vende", note: t("Pasiva refleja: el verbo concuerda con «libros» (plural): «venden».", "Passive «se»: the verb agrees with «libros» (plural): «venden».") }],
      },
      {
        id: "es.sev.2", kind: "choice", prompt: "¿El regalo? Ya ___ di a María.", options: ["se lo", "le lo", "lo le", "se la"], answer: "se lo",
        translation: t("¿El regalo? Ya se lo di a María.", "The present? I already gave it to María."),
        mistakes: [{ match: "le lo", note: t("«Le» ante «lo» se convierte en «se»: «se lo di».", "«Le» before «lo» becomes «se»: «se lo di».") }],
      },
      {
        id: "es.sev.3", kind: "gap", prompt: "A Pedro ___ olvidaron las llaves.", hint: "(se + pronombre)", answers: ["se le"],
        translation: t("A Pedro se le olvidaron las llaves.", "Pedro forgot his keys (by accident)."),
        mistakes: [{ match: "le se", note: t("El orden es siempre «se» + pronombre: «se le».", "The order is always «se» + pronoun: «se le».") }],
      },
      {
        id: "es.sev.4", kind: "fix", sentence: "Se busca camareros con experiencia.", answers: ["Se buscan camareros con experiencia."],
        translation: t("Se buscan camareros con experiencia.", "Experienced waiters wanted."),
      },
      {
        id: "es.sev.5", kind: "order", words: ["me", "rompió", "Se", "móvil", "el"], answers: ["Se me rompió el móvil."],
        translation: t("Se me rompió el móvil.", "My phone broke (by accident)."),
      },
    ],
  },
  {
    code: "es.correlacion_tiempos",
    language: "es",
    level: "C2",
    title: t("Correlación de tiempos compleja", "Complex sequence of tenses"),
    summary: t(
      "El tiempo del subjuntivo depende del verbo principal: presente o futuro → presente de subjuntivo; pasado o condicional → imperfecto de subjuntivo. Si la acción subordinada es anterior, se usa el perfecto o el pluscuamperfecto de subjuntivo.",
      "The subjunctive tense depends on the main verb: present or future → present subjunctive; past or conditional → imperfect subjunctive. If the subordinate action is earlier, use the perfect or pluperfect subjunctive.",
    ),
    structure: "quiero que venga · quería / querría que viniera · me alegro de que haya venido · me alegré de que hubiera venido",
    examples: [
      { text: "Me gustaría que vinieras a la cena.", translation: t("Me gustaría que vinieras a la cena.", "I'd like you to come to the dinner.") },
      { text: "Me extrañó que no hubiera llamado.", translation: t("Me extrañó que no hubiera llamado.", "I was surprised he hadn't called.") },
    ],
    exercises: [
      {
        id: "es.ct.1", kind: "choice", prompt: "Sería mejor que nos ___ ahora.", options: ["fuéramos", "vayamos", "iremos", "íbamos"], answer: "fuéramos",
        translation: t("Sería mejor que nos fuéramos ahora.", "It would be better if we left now."),
        mistakes: [{ match: "vayamos", note: t("Con el condicional «sería», el subjuntivo va en imperfecto: «fuéramos».", "With the conditional «sería», the subjunctive goes into the imperfect: «fuéramos».") }],
      },
      {
        id: "es.ct.2", kind: "choice", prompt: "Me alegro de que ya ___ el examen.", options: ["hayas aprobado", "hubieras aprobado", "aprobaras", "has aprobado"], answer: "hayas aprobado",
        translation: t("Me alegro de que ya hayas aprobado el examen.", "I'm glad you've already passed the exam."),
        mistakes: [{ match: "has aprobado", note: t("«Alegrarse de que» exige subjuntivo: «hayas aprobado».", "«Alegrarse de que» requires the subjunctive: «hayas aprobado».") }],
      },
      {
        id: "es.ct.3", kind: "gap", prompt: "No creí que lo ___ antes de la reunión.", hint: "(terminar, acción anterior)", answers: ["hubieran terminado", "hubiesen terminado"],
        translation: t("No creí que lo hubieran terminado antes de la reunión.", "I didn't think they had finished it before the meeting."),
      },
      {
        id: "es.ct.4", kind: "fix", sentence: "Le pediré que me ayudara con la mudanza.", answers: ["Le pediré que me ayude con la mudanza."],
        translation: t("Le pediré que me ayude con la mudanza.", "I'll ask him to help me with the move."),
      },
      {
        id: "es.ct.5", kind: "order", words: ["Ojalá", "dicho", "hubieras", "me", "lo"], answers: ["Ojalá me lo hubieras dicho."],
        translation: t("Ojalá me lo hubieras dicho.", "I wish you had told me."),
      },
    ],
  },
  {
    code: "es.atenuacion",
    language: "es",
    level: "C2",
    title: t("Atenuación, lítote y cortesía", "Hedging, litotes and politeness"),
    summary: t(
      "Para suavizar peticiones y críticas se usan el imperfecto o el condicional de cortesía («quería pedirte», «¿podrías…?»), la lítote («no está nada mal» = está muy bien) y fórmulas como «a lo mejor», «igual» o «no es por nada, pero…».",
      "To soften requests and criticism Spanish uses the polite imperfect or conditional («quería pedirte», «¿podrías…?»), litotes («no está nada mal» = it's very good) and phrases like «a lo mejor», «igual» or «no es por nada, pero…».",
    ),
    structure: "quería / querría + infinitivo · ¿te importaría + infinitivo? · no está nada mal",
    examples: [
      { text: "Quería preguntarle una cosa.", translation: t("Quería preguntarle una cosa.", "I wanted to ask you something.") },
      { text: "La idea no es del todo mala.", translation: t("La idea no es del todo mala.", "The idea isn't all bad.") },
    ],
    exercises: [
      {
        id: "es.at.1", kind: "choice", prompt: "¿Te ___ cerrar la ventana?", options: ["importaría", "importa que", "importará", "importe"], answer: "importaría",
        translation: t("¿Te importaría cerrar la ventana?", "Would you mind closing the window?"),
        mistakes: [{ match: "importará", note: t("Para una petición cortés se usa el condicional: «¿te importaría…?».", "A polite request uses the conditional: «¿te importaría…?».") }],
      },
      {
        id: "es.at.2", kind: "choice", prompt: "___", options: ["No está nada mal.", "No está nada bien.", "Está nada mal."], answer: "No está nada mal.",
        instruction: t("Elige la lítote que significa «está muy bien».", "Choose the litotes that means «it's very good»."),
        translation: t("No está nada mal.", "It's not bad at all."),
      },
      {
        id: "es.at.3", kind: "gap", prompt: "Buenos días, ___ hablar con la directora.", hint: "(querer, imperfecto de cortesía)", answers: ["quería"],
        translation: t("Buenos días, quería hablar con la directora.", "Good morning, I'd like to speak to the director."),
        mistakes: [{ match: "quiero", note: t("«Quiero» suena demasiado directo en una petición formal; el imperfecto de cortesía «quería» la suaviza.", "«Quiero» sounds too blunt in a formal request; the polite imperfect «quería» softens it.") }],
      },
      {
        id: "es.at.4", kind: "fix", sentence: "¿Podrás pasarme la sal, por favor?", answers: ["¿Podrías pasarme la sal, por favor?"],
        translation: t("¿Podrías pasarme la sal, por favor?", "Could you pass me the salt, please?"),
      },
      {
        id: "es.at.5", kind: "order", words: ["lo", "A", "tienes", "mejor", "razón"], answers: ["A lo mejor tienes razón.", "Tienes razón, a lo mejor."],
        translation: t("A lo mejor tienes razón.", "Maybe you're right."),
      },
    ],
  },
];
