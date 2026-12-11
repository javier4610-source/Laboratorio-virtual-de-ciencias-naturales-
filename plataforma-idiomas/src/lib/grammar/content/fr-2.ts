/** Francés: segunda tanda de puntos (A1 → B2). */
import type { GrammarPoint } from "../types";
import { t } from "./t";

export const FR_2: GrammarPoint[] = [
  {
    code: "fr.negation.ne_pas",
    language: "fr",
    level: "A1",
    title: t("La negación «ne… pas»", "Negation with «ne… pas»"),
    summary: t(
      "La negación rodea al verbo: ne + verbo + pas. Ante vocal, «ne» pasa a «n'». Tras la negación, «un, une, des, du, de la» se convierten en «de» (o «d'»).",
      "Negation wraps around the verb: ne + verb + pas. Before a vowel, «ne» becomes «n'». After a negative, «un, une, des, du, de la» become «de» (or «d'»).",
    ),
    structure: "sujet + ne (n') + verbe + pas (+ de)",
    examples: [
      { text: "Je ne parle pas allemand.", translation: t("No hablo alemán.", "I don't speak German.") },
      { text: "Il n'a pas de voiture.", translation: t("No tiene coche.", "He doesn't have a car.") },
    ],
    exercises: [
      {
        id: "fr.neg.1", kind: "choice", prompt: "Je ___ aime pas le café.", options: ["ne", "n'", "pas", "non"], answer: "n'",
        translation: t("No me gusta el café.", "I don't like coffee."),
        mistakes: [{ match: "ne", note: t("Ante vocal (aime), «ne» se apostrofa: «n'aime».", "Before a vowel (aime), «ne» becomes «n'»: «n'aime».") }],
      },
      {
        id: "fr.neg.2", kind: "gap", prompt: "Nous n'avons pas ___ enfants.", hint: "(des → ?)", answers: ["d'"],
        instruction: t("Completa con el artículo correcto tras la negación.", "Complete with the right article after the negative."),
        translation: t("No tenemos hijos.", "We don't have children."),
        mistakes: [{ match: "des", note: t("Tras «pas», «des» se convierte en «de» → «d'» ante vocal.", "After «pas», «des» becomes «de» → «d'» before a vowel.") }],
      },
      {
        id: "fr.neg.3", kind: "fix", sentence: "Je ne mange une pomme pas.", answers: ["Je ne mange pas de pomme."],
        translation: t("No me como una manzana.", "I'm not eating an apple."),
        mistakes: [{ match: "Je ne mange pas une pomme.", note: t("Tras la negación, «une» pasa a «de».", "After the negative, «une» becomes «de».") }],
      },
      {
        id: "fr.neg.4", kind: "order", words: ["pas", "ne", "Elle", "travaille", "lundi"],
        answers: ["Elle ne travaille pas lundi.", "Lundi elle ne travaille pas.", "Lundi, elle ne travaille pas."],
        translation: t("No trabaja el lunes.", "She doesn't work on Monday."),
      },
      {
        id: "fr.neg.5", kind: "choice", prompt: "Il n'y a pas ___ lait dans le frigo.", options: ["du", "de", "le", "des"], answer: "de",
        translation: t("No hay leche en la nevera.", "There's no milk in the fridge."),
        mistakes: [{ match: "du", note: t("Con «pas», el partitivo «du» se convierte en «de».", "With «pas», the partitive «du» becomes «de».") }],
      },
      {
        id: "fr.neg.6", kind: "gap", prompt: "Tu ___ es pas content ?", hint: "(ne)", answers: ["n'"],
        translation: t("¿No estás contento?", "Aren't you happy?"),
        mistakes: [{ match: "ne", note: t("«es» empieza por vocal: «tu n'es pas».", "«es» starts with a vowel: «tu n'es pas».") }],
      },
    ],
  },
  {
    code: "fr.futur_proche",
    language: "fr",
    level: "A1",
    title: t("Futuro próximo: aller + infinitivo", "Near future: aller + infinitive"),
    summary: t(
      "Para planes y cosas que van a pasar pronto: verbo «aller» conjugado + infinitivo. Como «ir a + infinitivo» en español, pero sin «à».",
      "For plans and things about to happen: conjugated «aller» + infinitive. Like «going to + verb», with no extra preposition.",
    ),
    structure: "je vais · tu vas · il va · nous allons · vous allez · ils vont + infinitif",
    examples: [
      { text: "Je vais partir demain.", translation: t("Me voy a ir mañana.", "I'm going to leave tomorrow.") },
      { text: "Ils vont regarder un film.", translation: t("Van a ver una película.", "They're going to watch a film.") },
    ],
    exercises: [
      {
        id: "fr.fp.1", kind: "choice", prompt: "Nous ___ manger au restaurant.", options: ["allons", "allez", "vont", "allons à"], answer: "allons",
        translation: t("Vamos a comer en el restaurante.", "We're going to eat at the restaurant."),
        mistakes: [{ match: "allons à", note: t("En francés no hay «à»: «nous allons manger».", "No «à» in French: «nous allons manger».") }],
      },
      {
        id: "fr.fp.2", kind: "gap", prompt: "Elle ___ téléphoner à sa mère.", hint: "(aller)", answers: ["va"],
        translation: t("Va a llamar a su madre.", "She's going to call her mother."),
        mistakes: [{ match: "vas", note: t("Con «elle» el verbo es «va».", "With «elle» the verb is «va».") }],
      },
      {
        id: "fr.fp.3", kind: "gap", prompt: "Tu vas ___ le bus ?", hint: "(prendre)", answers: ["prendre"],
        translation: t("¿Vas a coger el autobús?", "Are you going to take the bus?"),
        mistakes: [{ match: "prends", note: t("Tras «aller», el verbo va en infinitivo: «prendre».", "After «aller», use the infinitive: «prendre».") }],
      },
      {
        id: "fr.fp.4", kind: "fix", sentence: "Je vais à visiter Paris.", answers: ["Je vais visiter Paris."],
        translation: t("Voy a visitar París.", "I'm going to visit Paris."),
        mistakes: [{ match: "vais à visiter", note: t("Sobra «à»: aller + infinitivo directamente.", "Drop «à»: aller + infinitive directly.") }],
      },
      {
        id: "fr.fp.5", kind: "order", words: ["vont", "Ils", "ce", "soir", "sortir"],
        answers: ["Ils vont sortir ce soir.", "Ce soir ils vont sortir.", "Ce soir, ils vont sortir."],
        translation: t("Van a salir esta noche.", "They're going out tonight."),
      },
      {
        id: "fr.fp.6", kind: "choice", prompt: "Vous ___ voir le match ?", options: ["allez", "allons", "va", "allez à"], answer: "allez",
        translation: t("¿Vais a ver el partido?", "Are you going to watch the match?"),
      },
    ],
  },
  {
    code: "fr.imparfait.vs_passe_compose",
    language: "fr",
    level: "B1",
    title: t("Imparfait o passé composé", "Imparfait or passé composé"),
    summary: t(
      "El imparfait describe el escenario, las costumbres y lo que estaba pasando; el passé composé cuenta las acciones concretas y terminadas. Juntos: «Je dormais quand le téléphone a sonné».",
      "The imparfait describes the background, habits and what was going on; the passé composé tells completed, specific events. Together: «Je dormais quand le téléphone a sonné».",
    ),
    structure: "décor / habitude → imparfait · événement → passé composé",
    examples: [
      { text: "Quand j'étais petit, j'habitais à Lyon.", translation: t("Cuando era pequeño, vivía en Lyon.", "When I was little, I lived in Lyon.") },
      { text: "Il pleuvait quand nous sommes sortis.", translation: t("Llovía cuando salimos.", "It was raining when we went out.") },
    ],
    exercises: [
      {
        id: "fr.imp.1", kind: "choice", prompt: "Je lisais quand tu ___.", options: ["as appelé", "appelais", "appelles", "appeler"], answer: "as appelé",
        translation: t("Estaba leyendo cuando llamaste.", "I was reading when you called."),
        mistakes: [{ match: "appelais", note: t("La llamada es un hecho puntual que interrumpe: passé composé.", "The call is a one-off event that interrupts: passé composé.") }],
      },
      {
        id: "fr.imp.2", kind: "gap", prompt: "Chaque été, nous ___ à la plage.", hint: "(aller)", answers: ["allions"],
        translation: t("Cada verano íbamos a la playa.", "Every summer we went to the beach."),
        mistakes: [{ match: "sommes allés", note: t("«Chaque été» marca una costumbre: imparfait.", "«Chaque été» marks a habit: imparfait.") }],
      },
      {
        id: "fr.imp.3", kind: "gap", prompt: "Hier, j'___ un accident.", hint: "(voir, passé composé)", answers: ["ai vu"],
        translation: t("Ayer vi un accidente.", "Yesterday I saw an accident."),
        mistakes: [{ match: "voyais", note: t("Hecho concreto de ayer: passé composé.", "A specific event yesterday: passé composé.") }],
      },
      {
        id: "fr.imp.4", kind: "fix", sentence: "Il a fait beau et les enfants jouaient quand l'orage commençait.", answers: ["Il faisait beau et les enfants jouaient quand l'orage a commencé."],
        translation: t("Hacía buen tiempo y los niños jugaban cuando empezó la tormenta.", "The weather was nice and the children were playing when the storm started."),
      },
      {
        id: "fr.imp.5", kind: "choice", prompt: "Elle ___ fatiguée, alors elle est rentrée.", options: ["était", "a été", "est", "serait"], answer: "était",
        translation: t("Estaba cansada, así que volvió a casa.", "She was tired, so she went home."),
        mistakes: [{ match: "a été", note: t("Un estado de fondo (estar cansada) va en imparfait.", "A background state (being tired) takes the imparfait.") }],
      },
      {
        id: "fr.imp.6", kind: "order", words: ["dormais", "Je", "quand", "a", "il", "sonné"],
        answers: ["Je dormais quand il a sonné."],
        translation: t("Estaba durmiendo cuando llamó al timbre.", "I was sleeping when he rang."),
      },
    ],
  },
  {
    code: "fr.pronoms.cod_coi",
    language: "fr",
    level: "B1",
    title: t("Pronombres «le, la, les» y «lui, leur»", "Pronouns «le, la, les» and «lui, leur»"),
    summary: t(
      "«Le, la, les» sustituyen al complemento directo (sin preposición); «lui, leur» al indirecto (con «à»: parler à, téléphoner à, donner à). Van delante del verbo conjugado.",
      "«Le, la, les» replace the direct object (no preposition); «lui, leur» replace the indirect object (with «à»: parler à, téléphoner à, donner à). They go before the conjugated verb.",
    ),
    structure: "je le vois · je lui parle · je les invite · je leur écris",
    examples: [
      { text: "Tu connais Marie ? — Oui, je la connais.", translation: t("¿Conoces a Marie? — Sí, la conozco.", "Do you know Marie? — Yes, I know her.") },
      { text: "J'ai téléphoné à mes parents : je leur ai dit la nouvelle.", translation: t("Llamé a mis padres: les conté la noticia.", "I phoned my parents: I told them the news.") },
    ],
    exercises: [
      {
        id: "fr.pro.1", kind: "choice", prompt: "Tu parles à Paul ? — Oui, je ___ parle.", options: ["le", "lui", "la", "leur"], answer: "lui",
        translation: t("¿Hablas con Paul? — Sí, hablo con él.", "Are you talking to Paul? — Yes, I'm talking to him."),
        mistakes: [{ match: "le", note: t("«Parler à quelqu'un» lleva «à»: complemento indirecto → «lui».", "«Parler à quelqu'un» takes «à»: indirect object → «lui».") }],
      },
      {
        id: "fr.pro.2", kind: "choice", prompt: "Tu regardes ce film ? — Oui, je ___ regarde.", options: ["le", "lui", "leur", "en"], answer: "le",
        translation: t("¿Ves esta película? — Sí, la veo.", "Are you watching this film? — Yes, I'm watching it."),
        mistakes: [{ match: "lui", note: t("«Regarder» no lleva «à»: complemento directo → «le».", "«Regarder» has no «à»: direct object → «le».") }],
      },
      {
        id: "fr.pro.3", kind: "gap", prompt: "J'écris à mes amis : je ___ écris souvent.", hint: "(à mes amis)", answers: ["leur"],
        translation: t("Escribo a mis amigos: les escribo a menudo.", "I write to my friends: I often write to them."),
        mistakes: [{ match: "les", note: t("«Écrire à» → indirecto plural: «leur» (sin -s).", "«Écrire à» → indirect plural: «leur» (no -s).") }, { match: "leurs", note: t("El pronombre «leur» nunca lleva -s.", "The pronoun «leur» never takes -s.") }],
      },
      {
        id: "fr.pro.4", kind: "fix", sentence: "Je lui invite à la fête.", answers: ["Je l'invite à la fête."],
        translation: t("La invito a la fiesta.", "I'm inviting her to the party."),
        mistakes: [{ match: "lui invite", note: t("«Inviter quelqu'un» es directo: «je l'invite».", "«Inviter quelqu'un» is direct: «je l'invite».") }],
      },
      {
        id: "fr.pro.5", kind: "order", words: ["les", "Je", "demain", "vois"],
        answers: ["Je les vois demain.", "Demain je les vois.", "Demain, je les vois."],
        translation: t("Los veo mañana.", "I'm seeing them tomorrow."),
      },
      {
        id: "fr.pro.6", kind: "gap", prompt: "Tu as donné le cadeau à ta sœur ? — Oui, je ___ ai donné le cadeau.", hint: "(à ma sœur)", answers: ["lui"],
        translation: t("¿Le has dado el regalo a tu hermana? — Sí, le he dado el regalo.", "Did you give the present to your sister? — Yes, I gave her the present."),
        mistakes: [{ match: "la", note: t("«Donner à quelqu'un» → «lui».", "«Donner à quelqu'un» → «lui».") }],
      },
    ],
  },
  {
    code: "fr.conditionnel.si",
    language: "fr",
    level: "B2",
    title: t("Hipótesis: si + imparfait → conditionnel", "Hypotheses: si + imparfait → conditionnel"),
    summary: t(
      "Para lo imaginario: «si» + imparfait, y la consecuencia en conditionnel. Nunca conditionnel después de «si» (a diferencia de algunos usos coloquiales). Para el pasado: si + plus-que-parfait → conditionnel passé.",
      "For imaginary situations: «si» + imparfait, and the result in the conditional. Never a conditional right after «si». For the past: si + plus-que-parfait → past conditional.",
    ),
    structure: "si + imparfait, conditionnel présent · si + plus-que-parfait, conditionnel passé",
    examples: [
      { text: "Si j'avais le temps, je voyagerais plus.", translation: t("Si tuviera tiempo, viajaría más.", "If I had time, I would travel more.") },
      { text: "Si tu étais venu, tu aurais rencontré Léa.", translation: t("Si hubieras venido, habrías conocido a Léa.", "If you had come, you would have met Léa.") },
    ],
    exercises: [
      {
        id: "fr.si.1", kind: "choice", prompt: "Si j'___ riche, j'achèterais une maison.", options: ["étais", "serais", "suis", "étais été"], answer: "étais",
        translation: t("Si fuera rico, me compraría una casa.", "If I were rich, I'd buy a house."),
        mistakes: [{ match: "serais", note: t("Después de «si» nunca va conditionnel: «si j'étais».", "Never a conditional after «si»: «si j'étais».") }],
      },
      {
        id: "fr.si.2", kind: "gap", prompt: "Si tu m'appelais, je ___ .", hint: "(venir, conditionnel)", answers: ["viendrais"],
        translation: t("Si me llamaras, vendría.", "If you called me, I'd come."),
        mistakes: [{ match: "viens", note: t("La consecuencia imaginaria va en conditionnel: «je viendrais».", "The imaginary result takes the conditional: «je viendrais».") }],
      },
      {
        id: "fr.si.3", kind: "fix", sentence: "Si j'aurais su, je serais resté.", answers: ["Si j'avais su, je serais resté."],
        translation: t("Si lo hubiera sabido, me habría quedado.", "If I had known, I would have stayed."),
        mistakes: [{ match: "j'aurais su", note: t("Tras «si»: plus-que-parfait («j'avais su»).", "After «si»: plus-que-parfait («j'avais su»).") }],
      },
      {
        id: "fr.si.4", kind: "choice", prompt: "S'il avait plu, nous ___ à la maison.", options: ["serions restés", "restions", "resterions", "sommes restés"], answer: "serions restés",
        translation: t("Si hubiera llovido, nos habríamos quedado en casa.", "If it had rained, we would have stayed at home."),
        mistakes: [{ match: "resterions", note: t("Hipótesis sobre el pasado → conditionnel passé.", "A hypothesis about the past → past conditional.") }],
      },
      {
        id: "fr.si.5", kind: "order", words: ["pouvais", "Si", "je", "viendrais", "je"],
        answers: ["Si je pouvais je viendrais.", "Si je pouvais, je viendrais."],
        translation: t("Si pudiera, vendría.", "If I could, I would come."),
      },
      {
        id: "fr.si.6", kind: "gap", prompt: "Qu'est-ce que tu ferais si tu ___ le loto ?", hint: "(gagner)", answers: ["gagnais"],
        translation: t("¿Qué harías si te tocara la lotería?", "What would you do if you won the lottery?"),
        mistakes: [{ match: "gagnerais", note: t("Tras «si», imparfait: «si tu gagnais».", "After «si», imparfait: «si tu gagnais».") }],
      },
    ],
  },
];
