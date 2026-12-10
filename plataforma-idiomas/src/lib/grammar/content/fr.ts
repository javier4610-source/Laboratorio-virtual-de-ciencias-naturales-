import type { GrammarPoint } from "../types";
import { t } from "./t";

export const FR: GrammarPoint[] = [
  {
    code: "fr.articles.contraction_a",
    language: "fr",
    level: "A1",
    title: t("à + le = au, à + les = aux", "à + le = au, à + les = aux"),
    summary: t(
      "La preposición «à» se fusiona con el artículo: à + le → au, à + les → aux. «À la» y «à l'» no cambian.",
      "The preposition «à» merges with the article: à + le → au, à + les → aux. «À la» and «à l'» do not change.",
    ),
    structure: "à + le = au · à + les = aux · à la · à l'",
    examples: [
      { text: "Je vais au cinéma.", translation: t("Voy al cine.", "I'm going to the cinema.") },
      { text: "Elle parle aux enfants.", translation: t("Habla a los niños.", "She talks to the children.") },
      { text: "Nous sommes à la plage.", translation: t("Estamos en la playa.", "We are at the beach.") },
    ],
    exercises: [
      {
        id: "fr.contraction.1", kind: "choice", prompt: "Je vais ___ cinéma.", options: ["à le", "au", "à la", "aux"], answer: "au",
        translation: t("Voy al cine.", "I'm going to the cinema."),
        mistakes: [{ match: "à le", note: t("«à + le» siempre se contrae en «au».", "«à + le» always contracts to «au».") }],
      },
      {
        id: "fr.contraction.2", kind: "gap", prompt: "Nous parlons ___ professeurs.", hint: "(à + les)", answers: ["aux"],
        translation: t("Hablamos con los profesores.", "We talk to the teachers."),
        mistakes: [{ match: "à les", note: t("«à + les» se contrae en «aux».", "«à + les» contracts to «aux».") }],
      },
      {
        id: "fr.contraction.3", kind: "gap", prompt: "Elle est ___ boulangerie.", hint: "(à + la)", answers: ["à la"],
        translation: t("Está en la panadería.", "She is at the bakery."),
        mistakes: [{ match: "au", note: t("«boulangerie» es femenino: «à la» no se contrae.", "«boulangerie» is feminine: «à la» does not contract.") }],
      },
      {
        id: "fr.contraction.4", kind: "fix", sentence: "On se retrouve à le café ?", answers: ["On se retrouve au café ?"],
        translation: t("¿Quedamos en el café?", "Shall we meet at the café?"),
        mistakes: [{ match: "à le", note: t("«à le» no existe: se dice «au».", "«à le» does not exist: say «au».") }],
      },
      {
        id: "fr.contraction.5", kind: "order", words: ["demain", "marché", "Il", "au", "va"],
        answers: ["Il va au marché demain.", "Demain, il va au marché.", "Demain il va au marché."],
        translation: t("Mañana va al mercado.", "He is going to the market tomorrow."),
      },
      {
        id: "fr.contraction.6", kind: "choice", prompt: "J'habite ___ États-Unis.", options: ["à les", "aux", "au", "en"], answer: "aux",
        translation: t("Vivo en Estados Unidos.", "I live in the United States."),
        mistakes: [
          { match: "au", note: t("«États-Unis» es plural: à + les = «aux».", "«États-Unis» is plural: à + les = «aux».") },
          { match: "à les", note: t("«à + les» se contrae en «aux».", "«à + les» contracts to «aux».") },
        ],
      },
    ],
  },
  {
    code: "fr.avoir.age",
    language: "fr",
    level: "A1",
    title: t("La edad con «avoir»", "Age with «avoir»"),
    summary: t(
      "En francés la edad se «tiene»: avoir + número + ans. Nunca «je suis… ans», y la palabra «ans» no se omite.",
      "In French you «have» an age: avoir + number + ans. Never «je suis… ans», and the word «ans» cannot be dropped.",
    ),
    structure: "sujet + avoir + nombre + ans",
    examples: [
      { text: "J'ai vingt ans.", translation: t("Tengo veinte años.", "I am twenty.") },
      { text: "Quel âge as-tu ?", translation: t("¿Cuántos años tienes?", "How old are you?") },
    ],
    exercises: [
      {
        id: "fr.age.1", kind: "choice", prompt: "J'___ 25 ans.", options: ["ai", "suis", "as", "es"], answer: "ai",
        translation: t("Tengo 25 años.", "I am 25."),
        mistakes: [{ match: "suis", note: t("La edad va con «avoir», no con «être».", "Age takes «avoir», not «être».") }],
      },
      {
        id: "fr.age.2", kind: "gap", prompt: "Ma sœur ___ dix-huit ans.", hint: "(avoir)", answers: ["a"],
        translation: t("Mi hermana tiene dieciocho años.", "My sister is eighteen."),
        mistakes: [{ match: "est", note: t("Con la edad se usa «avoir»: elle a.", "Age uses «avoir»: elle a.") }],
      },
      {
        id: "fr.age.3", kind: "gap", prompt: "Quel âge ___-vous ?", hint: "(avoir)", answers: ["avez"],
        translation: t("¿Qué edad tiene usted?", "How old are you?"),
        mistakes: [{ match: "êtes", note: t("La edad se pregunta con «avoir»: avez-vous.", "Ask about age with «avoir»: avez-vous.") }],
      },
      {
        id: "fr.age.4", kind: "fix", sentence: "Je suis trente ans.", answers: ["J'ai trente ans."],
        translation: t("Tengo treinta años.", "I am thirty."),
        mistakes: [{ match: "je suis", note: t("«Je suis» es «soy/estoy»; la edad se tiene: «j'ai».", "«Je suis» means «I am»; age is «had»: «j'ai».") }],
      },
      {
        id: "fr.age.5", kind: "order", words: ["ans", "Mon", "a", "père", "cinquante"], answers: ["Mon père a cinquante ans."],
        translation: t("Mi padre tiene cincuenta años.", "My father is fifty."),
      },
      {
        id: "fr.age.6", kind: "choice", prompt: "Ils ont vingt ___.", options: ["ans", "années", "âge", "an"], answer: "ans",
        translation: t("Tienen veinte años.", "They are twenty."),
        mistakes: [
          { match: "an", note: t("Con más de un año, plural: «ans».", "More than one year is plural: «ans».") },
          { match: "années", note: t("Para la edad se usa «ans», no «années».", "Age uses «ans», not «années».") },
        ],
      },
    ],
  },
  {
    code: "fr.adj.agreement.gender",
    language: "fr",
    level: "A1",
    title: t("Concordancia del adjetivo", "Adjective agreement"),
    summary: t(
      "El adjetivo concuerda con el nombre: femenino con -e (grand → grande) y plural con -s. Si ya termina en -e no cambia (rouge); algunos son irregulares: beau → belle, blanc → blanche, heureux → heureuse, bon → bonne.",
      "Adjectives agree with the noun: feminine adds -e (grand → grande), plural adds -s. If it already ends in -e it stays (rouge); some are irregular: beau → belle, blanc → blanche, heureux → heureuse, bon → bonne.",
    ),
    structure: "grand · grande · grands · grandes",
    examples: [
      { text: "Une petite maison.", translation: t("Una casa pequeña.", "A small house.") },
      { text: "Des robes blanches.", translation: t("Vestidos blancos.", "White dresses.") },
    ],
    exercises: [
      {
        id: "fr.adj.1", kind: "choice", prompt: "Une maison ___.", options: ["grand", "grande", "grands", "grandes"], answer: "grande",
        translation: t("Una casa grande.", "A big house."),
        mistakes: [{ match: "grand", note: t("«maison» es femenino: añade -e.", "«maison» is feminine: add -e.") }],
      },
      {
        id: "fr.adj.2", kind: "gap", prompt: "Ma voiture est ___.", hint: "(noir)", answers: ["noire"],
        translation: t("Mi coche es negro.", "My car is black."),
        mistakes: [{ match: "noir", note: t("«voiture» es femenino: «noire».", "«voiture» is feminine: «noire».") }],
      },
      {
        id: "fr.adj.3", kind: "gap", prompt: "Elle est très ___.", hint: "(heureux)", answers: ["heureuse"],
        translation: t("Ella es muy feliz.", "She is very happy."),
        mistakes: [
          { match: "heureux", note: t("Femenino de -eux: -euse.", "Feminine of -eux is -euse.") },
          { match: "heureuxe", note: t("-eux no añade -e: cambia a -euse.", "-eux does not take -e: it becomes -euse.") },
        ],
      },
      {
        id: "fr.adj.4", kind: "choice", prompt: "Des fleurs ___.", options: ["blanc", "blanche", "blancs", "blanches"], answer: "blanches",
        translation: t("Flores blancas.", "White flowers."),
        mistakes: [{ match: "blanche", note: t("«fleurs» es plural: añade -s.", "«fleurs» is plural: add -s.") }],
      },
      {
        id: "fr.adj.5", kind: "fix", sentence: "La ville est petit.", answers: ["La ville est petite."],
        translation: t("La ciudad es pequeña.", "The town is small."),
        mistakes: [{ match: "petit", note: t("«ville» es femenino: «petite».", "«ville» is feminine: «petite».") }],
      },
      {
        id: "fr.adj.6", kind: "order", words: ["amie", "C'est", "bonne", "une"], answers: ["C'est une bonne amie."],
        translation: t("Es una buena amiga.", "She is a good friend."),
      },
    ],
  },
  {
    code: "fr.passe_compose.etre",
    language: "fr",
    level: "A2",
    title: t("Passé composé con «être»", "Passé composé with «être»"),
    summary: t(
      "Los verbos de movimiento y cambio de estado (aller, venir, partir, arriver, naître, mourir, rester, tomber, entrer, sortir…) y los pronominales forman el passé composé con «être». El participio concuerda con el sujeto: elle est partie, ils sont venus.",
      "Verbs of movement and change of state (aller, venir, partir, arriver, naître, mourir, rester, tomber, entrer, sortir…) and reflexive verbs form the passé composé with «être». The participle agrees with the subject: elle est partie, ils sont venus.",
    ),
    structure: "sujet + être + participe (+ e / s)",
    examples: [
      { text: "Je suis allé au musée.", translation: t("Fui al museo.", "I went to the museum.") },
      { text: "Elles sont arrivées hier.", translation: t("Llegaron ayer.", "They arrived yesterday.") },
    ],
    exercises: [
      {
        id: "fr.pc.1", kind: "choice", prompt: "Hier, je ___ allé au musée.", options: ["suis", "ai", "es", "été"], answer: "suis",
        translation: t("Ayer fui al museo.", "Yesterday I went to the museum."),
        mistakes: [{ match: "ai", note: t("«aller» forma el passé composé con «être».", "«aller» takes «être» in the passé composé.") }],
      },
      {
        id: "fr.pc.2", kind: "gap", prompt: "Elle est ___ à huit heures.", hint: "(partir)", answers: ["partie"],
        translation: t("Se fue a las ocho.", "She left at eight."),
        mistakes: [{ match: "parti", note: t("Con «être» el participio concuerda: elle → partie.", "With «être» the participle agrees: elle → partie.") }],
      },
      {
        id: "fr.pc.3", kind: "gap", prompt: "Nous ___ arrivés en retard.", hint: "(être)", answers: ["sommes"],
        translation: t("Llegamos tarde.", "We arrived late."),
        mistakes: [{ match: "avons", note: t("«arriver» va con «être»: nous sommes arrivés.", "«arriver» takes «être»: nous sommes arrivés.") }],
      },
      {
        id: "fr.pc.4", kind: "fix", sentence: "Ils ont venus avec leurs enfants.", answers: ["Ils sont venus avec leurs enfants."],
        translation: t("Vinieron con sus hijos.", "They came with their children."),
        mistakes: [{ match: "ont venus", note: t("«venir» va con «être»: ils sont venus.", "«venir» takes «être»: ils sont venus.") }],
      },
      {
        id: "fr.pc.5", kind: "order", words: ["née", "Paris", "Elle", "est", "à"], answers: ["Elle est née à Paris."],
        translation: t("Nació en París.", "She was born in Paris."),
      },
      {
        id: "fr.pc.6", kind: "choice", prompt: "Marie et Sophie sont ___ hier soir.", options: ["sorti", "sortie", "sortis", "sorties"], answer: "sorties",
        translation: t("Marie y Sophie salieron anoche.", "Marie and Sophie went out last night."),
        mistakes: [
          { match: "sortis", note: t("Son dos mujeres: femenino plural, «sorties».", "Two women: feminine plural, «sorties».") },
          { match: "sortie", note: t("Son dos: falta la -s del plural.", "There are two of them: add the plural -s.") },
        ],
      },
    ],
  },
  {
    code: "fr.subjonctif.il_faut_que",
    language: "fr",
    level: "B1",
    title: t("«Il faut que» + subjuntivo", "«Il faut que» + subjunctive"),
    summary: t(
      "Tras «il faut que» el verbo va en subjuntivo. Se forma con la raíz de «ils» del presente + -e, -es, -e, -ions, -iez, -ent (qu'ils finissent → que je finisse). Irregulares frecuentes: être → que je sois, avoir → que j'aie, aller → que j'aille, faire → que je fasse.",
      "After «il faut que» the verb is in the subjunctive. Take the present «ils» stem + -e, -es, -e, -ions, -iez, -ent (qu'ils finissent → que je finisse). Common irregulars: être → que je sois, avoir → que j'aie, aller → que j'aille, faire → que je fasse.",
    ),
    structure: "il faut que + sujet + subjonctif",
    examples: [
      { text: "Il faut que tu fasses tes devoirs.", translation: t("Tienes que hacer los deberes.", "You have to do your homework.") },
      { text: "Il faut que nous soyons prudents.", translation: t("Tenemos que ser prudentes.", "We must be careful.") },
    ],
    exercises: [
      {
        id: "fr.subj.1", kind: "choice", prompt: "Il faut que tu ___ tes devoirs.", options: ["fais", "fasses", "feras", "faire"], answer: "fasses",
        translation: t("Tienes que hacer los deberes.", "You have to do your homework."),
        mistakes: [{ match: "fais", note: t("«fais» es indicativo; tras «il faut que», subjuntivo: «fasses».", "«fais» is indicative; after «il faut que» use the subjunctive: «fasses».") }],
      },
      {
        id: "fr.subj.2", kind: "gap", prompt: "Il faut que nous ___ à l'heure.", hint: "(être)", answers: ["soyons"],
        translation: t("Tenemos que ser puntuales.", "We have to be on time."),
        mistakes: [{ match: "sommes", note: t("Subjuntivo de «être»: que nous soyons.", "Subjunctive of «être»: que nous soyons.") }],
      },
      {
        id: "fr.subj.3", kind: "gap", prompt: "Il faut qu'elle ___ le médecin.", hint: "(voir)", answers: ["voie"],
        translation: t("Tiene que ir al médico.", "She has to see the doctor."),
        mistakes: [{ match: "voit", note: t("«voit» es indicativo; en subjuntivo se escribe «voie» (suena igual).", "«voit» is indicative; the subjunctive is spelled «voie» (same sound).") }],
      },
      {
        id: "fr.subj.4", kind: "fix", sentence: "Il faut que je vais à la banque.", answers: ["Il faut que j'aille à la banque."],
        translation: t("Tengo que ir al banco.", "I have to go to the bank."),
        mistakes: [{ match: "je vais", note: t("Subjuntivo de «aller»: que j'aille.", "Subjunctive of «aller»: que j'aille.") }],
      },
      {
        id: "fr.subj.5", kind: "order", words: ["que", "Il", "partiez", "faut", "vous"], answers: ["Il faut que vous partiez."],
        translation: t("Tienen que irse.", "You have to leave."),
      },
      {
        id: "fr.subj.6", kind: "choice", prompt: "Il faut qu'ils ___ patience.", options: ["ont", "aient", "avoir", "auront"], answer: "aient",
        translation: t("Tienen que tener paciencia.", "They need to be patient."),
        mistakes: [{ match: "ont", note: t("Subjuntivo de «avoir»: qu'ils aient.", "Subjunctive of «avoir»: qu'ils aient.") }],
      },
    ],
  },
];
