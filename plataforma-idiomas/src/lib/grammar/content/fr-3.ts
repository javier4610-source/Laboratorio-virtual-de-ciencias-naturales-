/** Francés: tercera tanda de puntos (B2 → C2). */
import type { GrammarPoint } from "../types";
import { t } from "./t";

export const FR_3: GrammarPoint[] = [
  {
    code: "fr.discours_indirect",
    language: "fr",
    level: "B2",
    title: t("El estilo indirecto en pasado", "Reported speech in the past"),
    summary: t(
      "Tras un verbo introductor en pasado (il a dit que…), los tiempos retroceden: presente → imparfait, passé composé → plus-que-parfait, futuro → conditionnel. Las preguntas usan «si» o la palabra interrogativa, sin inversión.",
      "After a reporting verb in the past (il a dit que…), tenses shift back: present → imparfait, passé composé → plus-que-parfait, future → conditionnel. Questions use «si» or the question word, with no inversion.",
    ),
    structure: "il a dit que + imparfait / plus-que-parfait / conditionnel · il m'a demandé si…",
    examples: [
      { text: "Elle a dit qu'elle était fatiguée.", translation: t("Dijo que estaba cansada.", "She said she was tired.") },
      { text: "Il m'a demandé si j'avais fini.", translation: t("Me preguntó si había terminado.", "He asked me if I had finished.") },
    ],
    exercises: [
      {
        id: "fr.di.1", kind: "choice", prompt: "Paul a dit qu'il ___ demain.", options: ["viendrait", "viendra", "vient", "venait demain"], answer: "viendrait",
        translation: t("Paul dijo que vendría mañana.", "Paul said he would come tomorrow."),
        mistakes: [{ match: "viendra", note: t("Tras «a dit que», el futuro pasa a condicional: «viendrait».", "After «a dit que», the future becomes conditional: «viendrait».") }],
      },
      {
        id: "fr.di.2", kind: "gap", prompt: "Elle m'a expliqué qu'elle ___ son train.", hint: "(rater, plus-que-parfait)", answers: ["avait raté"],
        translation: t("Me explicó que había perdido el tren.", "She explained that she had missed her train."),
        mistakes: [{ match: "a raté", note: t("El passé composé pasa a plus-que-parfait: «avait raté».", "The passé composé becomes plus-que-parfait: «avait raté».") }],
      },
      {
        id: "fr.di.3", kind: "fix", sentence: "Il m'a demandé est-ce que je venais.", answers: ["Il m'a demandé si je venais."],
        translation: t("Me preguntó si venía.", "He asked me if I was coming."),
      },
      {
        id: "fr.di.4", kind: "choice", prompt: "Ils nous ont demandé ___ nous voulions.", options: ["ce que", "qu'est-ce que", "que", "quoi"], answer: "ce que",
        translation: t("Nos preguntaron qué queríamos.", "They asked us what we wanted."),
        mistakes: [{ match: "qu'est-ce que", note: t("En estilo indirecto, «qu'est-ce que» se convierte en «ce que».", "In reported speech, «qu'est-ce que» becomes «ce que».") }],
      },
      {
        id: "fr.di.5", kind: "order", words: ["qu'il", "Marie", "pleuvait", "a", "dit"], answers: ["Marie a dit qu'il pleuvait."],
        translation: t("Marie dijo que llovía.", "Marie said it was raining."),
      },
    ],
  },
  {
    code: "fr.mise_en_relief",
    language: "fr",
    level: "C1",
    title: t("La puesta de relieve: c'est… qui / que", "Emphasis: c'est… qui / que"),
    summary: t(
      "Para destacar un elemento se encierra entre «c'est… qui» (si es sujeto) o «c'est… que» (si es complemento). Con un pronombre se usa la forma tónica: c'est moi qui… El verbo concuerda con el elemento destacado.",
      "To highlight an element, frame it with «c'est… qui» (if it is the subject) or «c'est… que» (if it is a complement). With a pronoun use the stressed form: c'est moi qui… The verb agrees with the highlighted element.",
    ),
    structure: "c'est + sujet + qui… · c'est + complément + que…",
    examples: [
      { text: "C'est Julie qui a eu l'idée.", translation: t("Fue Julie quien tuvo la idea.", "It was Julie who had the idea.") },
      { text: "C'est à Lyon que nous nous sommes rencontrés.", translation: t("Fue en Lyon donde nos conocimos.", "It was in Lyon that we met.") },
    ],
    exercises: [
      {
        id: "fr.mer.1", kind: "choice", prompt: "C'est mon frère ___ m'a aidé.", options: ["qui", "que", "dont", "lequel"], answer: "qui",
        translation: t("Es mi hermano quien me ayudó.", "It's my brother who helped me."),
        mistakes: [{ match: "que", note: t("«Mon frère» es el sujeto de «a aidé»: c'est… qui.", "«Mon frère» is the subject of «a aidé»: c'est… qui.") }],
      },
      {
        id: "fr.mer.2", kind: "choice", prompt: "C'est ce livre ___ je cherchais.", options: ["que", "qui", "où", "dont"], answer: "que",
        translation: t("Es este libro el que buscaba.", "It's this book that I was looking for."),
        mistakes: [{ match: "qui", note: t("«Ce livre» es complemento de «cherchais»: c'est… que.", "«Ce livre» is the object of «cherchais»: c'est… que.") }],
      },
      {
        id: "fr.mer.3", kind: "gap", prompt: "C'est ___ qui ai téléphoné.", hint: "(je, forma tónica)", answers: ["moi"],
        translation: t("Fui yo quien llamó.", "It was me who phoned."),
        mistakes: [{ match: "je", note: t("Tras «c'est» va el pronombre tónico: «c'est moi qui».", "After «c'est» use the stressed pronoun: «c'est moi qui».") }],
      },
      {
        id: "fr.mer.4", kind: "fix", sentence: "C'est nous qui ont gagné.", answers: ["C'est nous qui avons gagné."],
        translation: t("Somos nosotros los que ganamos.", "It's us who won."),
        mistakes: [{ match: "ont", note: t("El verbo concuerda con «nous»: «avons gagné».", "The verb agrees with «nous»: «avons gagné».") }],
      },
      {
        id: "fr.mer.5", kind: "order", words: ["qu'il", "C'est", "part", "demain"], answers: ["C'est demain qu'il part."],
        translation: t("Es mañana cuando se va.", "It's tomorrow that he leaves."),
      },
    ],
  },
  {
    code: "fr.subjonctif.conjonctions",
    language: "fr",
    level: "C1",
    title: t("Subjuntivo tras conjunciones", "Subjunctive after conjunctions"),
    summary: t(
      "«Bien que, pour que, avant que, à condition que, sans que, jusqu'à ce que» exigen subjuntivo. «Après que» y «parce que» llevan indicativo. Si el sujeto es el mismo, se prefiere la preposición + infinitivo: avant de partir.",
      "«Bien que, pour que, avant que, à condition que, sans que, jusqu'à ce que» take the subjunctive. «Après que» and «parce que» take the indicative. With the same subject, prefer preposition + infinitive: avant de partir.",
    ),
    structure: "bien que / pour que / avant que + subjonctif · après que + indicatif",
    examples: [
      { text: "Bien qu'il soit tard, je continue.", translation: t("Aunque es tarde, sigo.", "Although it's late, I'm carrying on.") },
      { text: "Je t'explique pour que tu comprennes.", translation: t("Te lo explico para que lo entiendas.", "I'm explaining so that you understand.") },
    ],
    exercises: [
      {
        id: "fr.sconj.1", kind: "choice", prompt: "Bien qu'elle ___ malade, elle est venue.", options: ["soit", "est", "était", "sera"], answer: "soit",
        translation: t("Aunque está enferma, vino.", "Although she is ill, she came."),
        mistakes: [{ match: "est", note: t("«Bien que» exige subjuntivo: «soit».", "«Bien que» requires the subjunctive: «soit».") }],
      },
      {
        id: "fr.sconj.2", kind: "gap", prompt: "Rentre avant qu'il ne ___ nuit.", hint: "(faire)", answers: ["fasse"],
        translation: t("Vuelve antes de que se haga de noche.", "Come home before it gets dark."),
        mistakes: [{ match: "fait", note: t("«Avant que» va con subjuntivo: «fasse».", "«Avant que» takes the subjunctive: «fasse».") }],
      },
      {
        id: "fr.sconj.3", kind: "choice", prompt: "Il est parti après que nous ___ dîné.", options: ["avions", "ayons", "aurions", "eussions"], answer: "avions",
        translation: t("Se fue después de que cenáramos.", "He left after we had had dinner."),
        mistakes: [{ match: "ayons", note: t("En la norma, «après que» lleva indicativo: «avions dîné».", "By the rule, «après que» takes the indicative: «avions dîné».") }],
      },
      {
        id: "fr.sconj.4", kind: "fix", sentence: "Je viendrai à condition que tu viens aussi.", answers: ["Je viendrai à condition que tu viennes aussi."],
        translation: t("Vendré con la condición de que tú también vengas.", "I'll come on condition that you come too."),
      },
      {
        id: "fr.sconj.5", kind: "order", words: ["qu'il", "Attends", "revienne", "jusqu'à", "ce"], answers: ["Attends jusqu'à ce qu'il revienne."],
        translation: t("Espera hasta que vuelva.", "Wait until he comes back."),
      },
    ],
  },
  {
    code: "fr.participe.accord_avoir",
    language: "fr",
    level: "C2",
    title: t("Concordancia del participio con «avoir»", "Past participle agreement with «avoir»"),
    summary: t(
      "Con «avoir», el participio no concuerda con el sujeto, sino con el complemento directo cuando este va delante (pronombre la/les, relativo «que», «quel»). Si el complemento va detrás, no hay concordancia.",
      "With «avoir», the participle does not agree with the subject but with the direct object when it comes before the verb (pronoun la/les, relative «que», «quel»). If the object follows, there is no agreement.",
    ),
    structure: "les lettres que j'ai écrites · je les ai vues · j'ai écrit les lettres",
    examples: [
      { text: "La robe qu'elle a achetée est rouge.", translation: t("El vestido que compró es rojo.", "The dress she bought is red.") },
      { text: "Tes clés ? Je les ai trouvées.", translation: t("¿Tus llaves? Las he encontrado.", "Your keys? I found them.") },
    ],
    exercises: [
      {
        id: "fr.acc.1", kind: "choice", prompt: "Les photos que tu as ___ sont superbes.", options: ["prises", "pris", "prise", "prit"], answer: "prises",
        translation: t("Las fotos que has hecho son preciosas.", "The photos you took are superb."),
        mistakes: [{ match: "pris", note: t("El complemento «que» (= les photos, fem. pl.) va delante: «prises».", "The object «que» (= les photos, fem. pl.) comes first: «prises».") }],
      },
      {
        id: "fr.acc.2", kind: "choice", prompt: "Elles ont ___ trois romans cet été.", options: ["lu", "lues", "lus", "lue"], answer: "lu",
        translation: t("Han leído tres novelas este verano.", "They read three novels this summer."),
        mistakes: [{ match: "lues", note: t("Con «avoir» no se concuerda con el sujeto, y el complemento va detrás: «lu».", "With «avoir» there's no agreement with the subject, and the object follows: «lu».") }],
      },
      {
        id: "fr.acc.3", kind: "gap", prompt: "Ma valise ? Je l'ai ___ à l'hôtel.", hint: "(oublier)", answers: ["oubliée"],
        translation: t("¿Mi maleta? La olvidé en el hotel.", "My suitcase? I left it at the hotel."),
        mistakes: [{ match: "oublié", note: t("«L'» (= ma valise, fem.) va delante: «oubliée».", "«L'» (= ma valise, fem.) comes first: «oubliée».") }],
      },
      {
        id: "fr.acc.4", kind: "fix", sentence: "Quelles villes as-tu visité ?", answers: ["Quelles villes as-tu visitées ?"],
        translation: t("¿Qué ciudades has visitado?", "Which cities did you visit?"),
      },
      {
        id: "fr.acc.5", kind: "order", words: ["les", "ai", "Je", "invités"], answers: ["Je les ai invités."],
        translation: t("Los he invitado.", "I invited them."),
      },
    ],
  },
  {
    code: "fr.subjonctif.imparfait",
    language: "fr",
    level: "C2",
    title: t("Imperfecto y pluscuamperfecto de subjuntivo", "Imperfect and pluperfect subjunctive"),
    summary: t(
      "En la lengua literaria, tras un verbo principal en pasado, el subjuntivo se pone en imperfecto (qu'il fût, qu'il eût, qu'il vînt) o pluscuamperfecto (qu'il eût fini). En el habla actual se sustituyen por el presente y el pasado de subjuntivo.",
      "In literary French, after a main verb in the past, the subjunctive goes into the imperfect (qu'il fût, qu'il eût, qu'il vînt) or pluperfect (qu'il eût fini). In everyday speech they are replaced by the present and past subjunctive.",
    ),
    structure: "il fallait qu'il fût · je craignais qu'elle ne fût partie · (oral : qu'il soit)",
    examples: [
      { text: "Il fallait qu'il vînt seul.", translation: t("Era necesario que viniera solo.", "He had to come alone.") },
      { text: "Je doutais qu'elle eût compris.", translation: t("Dudaba que hubiera entendido.", "I doubted she had understood.") },
    ],
    exercises: [
      {
        id: "fr.simp.1", kind: "choice", prompt: "On exigeait qu'il ___ présent. (registre littéraire)", options: ["fût", "fut", "était", "serait"], answer: "fût",
        translation: t("Se exigía que estuviera presente.", "They demanded that he be present."),
        mistakes: [{ match: "fut", note: t("«fut» (sin acento) es passé simple; el subjuntivo lleva circunflejo: «fût».", "«fut» (no accent) is passé simple; the subjunctive has a circumflex: «fût».") }],
      },
      {
        id: "fr.simp.2", kind: "choice", prompt: "Bien qu'il ___ raison, personne ne l'écouta.", options: ["eût", "eut", "avait", "aurait"], answer: "eût",
        translation: t("Aunque tenía razón, nadie le escuchó.", "Although he was right, nobody listened to him."),
        mistakes: [{ match: "eut", note: t("«eut» es passé simple; tras «bien que» va el subjuntivo «eût».", "«eut» is passé simple; after «bien que» use the subjunctive «eût».") }],
      },
      {
        id: "fr.simp.3", kind: "gap", prompt: "Il attendit qu'elle ___ partie. (plus-que-parfait du subjonctif)", hint: "(être)", answers: ["fût"],
        translation: t("Esperó a que se hubiera marchado.", "He waited until she had left."),
      },
      {
        id: "fr.simp.4", kind: "choice", prompt: "___", options: ["Il fallait qu'il vienne.", "Il fallait qu'il vient.", "Il fallait qu'il viendrait."], answer: "Il fallait qu'il vienne.",
        instruction: t("«Il fallait qu'il vînt»: elige la versión equivalente en francés hablado.", "«Il fallait qu'il vînt»: choose the equivalent in spoken French."),
        translation: t("Era necesario que viniera.", "He had to come."),
      },
      {
        id: "fr.simp.5", kind: "fix", sentence: "Je craignais qu'il ne fut trop tard.", answers: ["Je craignais qu'il ne fût trop tard."],
        translation: t("Temía que fuera demasiado tarde.", "I feared it was too late."),
      },
    ],
  },
];
