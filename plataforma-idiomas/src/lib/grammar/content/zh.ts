import type { GrammarPoint } from "../types";
import { t } from "./t";

export const ZH: GrammarPoint[] = [
  {
    code: "zh.questions.ma",
    language: "zh",
    level: "A0",
    title: t("Preguntas de sí/no con 吗", "Yes/no questions with 吗"),
    summary: t(
      "Para preguntar «sí o no», añade 吗 al final de una frase afirmativa, sin cambiar el orden. No se usa 吗 si la pregunta ya tiene una palabra interrogativa (什么, 谁, 哪儿…).",
      "To ask a yes/no question, add 吗 to the end of a statement without changing the word order. Don't use 吗 when the question already has a question word (什么, 谁, 哪儿…).",
    ),
    structure: "afirmación + 吗？",
    examples: [
      { text: "你是学生吗？", phonetic: "Nǐ shì xuésheng ma?", translation: t("¿Eres estudiante?", "Are you a student?") },
      { text: "你叫什么名字？", phonetic: "Nǐ jiào shénme míngzi?", translation: t("¿Cómo te llamas?", "What's your name?") },
    ],
    exercises: [
      {
        id: "zh.ma.1", kind: "choice", prompt: "你是学生___？", options: ["吗", "呢", "什么", "了"], answer: "吗",
        translation: t("¿Eres estudiante?", "Are you a student?"),
        mistakes: [{ match: "什么", note: t("什么 significa «qué»; para sí/no se usa 吗.", "什么 means «what»; yes/no questions use 吗.") }],
      },
      {
        id: "zh.ma.2", kind: "gap", prompt: "他是老师___？", hint: "(partícula interrogativa)", answers: ["吗"],
        translation: t("¿Él es profesor?", "Is he a teacher?"),
      },
      {
        id: "zh.ma.3", kind: "fix", sentence: "你叫什么名字吗？", answers: ["你叫什么名字？"],
        translation: t("¿Cómo te llamas?", "What's your name?"),
        mistakes: [{ match: "名字吗", note: t("Con 什么 la pregunta ya está hecha: sobra 吗.", "With 什么 it is already a question: drop 吗.") }],
      },
      {
        id: "zh.ma.4", kind: "order", words: ["吗", "喝", "你", "咖啡"], answers: ["你喝咖啡吗？"],
        translation: t("¿Bebes café?", "Do you drink coffee?"),
      },
      {
        id: "zh.ma.5", kind: "choice", prompt: "___", options: ["你忙吗？", "你忙什么吗？", "吗你忙？"], answer: "你忙吗？",
        instruction: t("Elige la pregunta correcta: «¿Estás ocupado?»", "Choose the correct question: «Are you busy?»"),
        translation: t("¿Estás ocupado?", "Are you busy?"),
        mistakes: [{ match: "吗你忙", note: t("吗 va siempre al final.", "吗 always goes at the end.") }],
      },
    ],
  },
  {
    code: "zh.adj_predicate.hen",
    language: "zh",
    level: "A1",
    title: t("Predicado adjetival con 很", "Adjectival predicate with 很"),
    summary: t(
      "Con adjetivos no se usa 是: sujeto + 很 + adjetivo (我很忙). Aquí 很 casi no significa «muy»; une el sujeto con el adjetivo. En negativa: 不 + adjetivo (我不忙).",
      "Adjectives don't take 是: subject + 很 + adjective (我很忙). Here 很 barely means «very»; it links the subject and the adjective. Negative: 不 + adjective (我不忙).",
    ),
    structure: "sujeto + 很 + adjetivo · sujeto + 不 + adjetivo",
    examples: [
      { text: "我很忙。", phonetic: "Wǒ hěn máng.", translation: t("Estoy ocupado.", "I'm busy.") },
      { text: "这个苹果很贵。", phonetic: "Zhège píngguǒ hěn guì.", translation: t("Esta manzana es cara.", "This apple is expensive.") },
    ],
    exercises: [
      {
        id: "zh.hen.1", kind: "choice", prompt: "我___忙。", options: ["是", "很", "有", "在"], answer: "很",
        translation: t("Estoy ocupado.", "I'm busy."),
        mistakes: [{ match: "是", note: t("Con adjetivos no se usa 是, sino 很.", "Adjectives don't take 是; use 很.") }],
      },
      {
        id: "zh.hen.2", kind: "fix", sentence: "今天是很热。", answers: ["今天很热。"],
        translation: t("Hoy hace mucho calor.", "It's hot today."),
        mistakes: [{ match: "是很", note: t("Sobra 是: con adjetivos basta 很.", "Drop 是: adjectives only need 很.") }],
      },
      {
        id: "zh.hen.3", kind: "order", words: ["很", "这个", "贵", "苹果"], answers: ["这个苹果很贵。"],
        translation: t("Esta manzana es cara.", "This apple is expensive."),
      },
      {
        id: "zh.hen.4", kind: "gap", prompt: "她的中文___好。", hint: "(很)", answers: ["很", "非常"],
        translation: t("Su chino es (muy) bueno.", "Her Chinese is (very) good."),
        mistakes: [{ match: "是", note: t("Con adjetivos no se usa 是.", "Adjectives don't take 是.") }],
      },
      {
        id: "zh.hen.5", kind: "choice", prompt: "___", options: ["我不累。", "我是不累。", "我没累。"], answer: "我不累。",
        instruction: t("Elige la forma correcta de «No estoy cansado».", "Choose the correct way to say «I'm not tired»."),
        translation: t("No estoy cansado.", "I'm not tired."),
        mistakes: [
          { match: "我是不累", note: t("Sin 是: la negación del adjetivo es 不 + adjetivo.", "No 是: negate an adjective with 不 + adjective.") },
          { match: "我没累", note: t("Para un estado presente se niega con 不.", "A present state is negated with 不.") },
        ],
      },
    ],
  },
  {
    code: "zh.measure_words.bei",
    language: "zh",
    level: "A1",
    title: t("Clasificadores: 杯, 本, 个", "Measure words: 杯, 本, 个"),
    summary: t(
      "Entre el número y el nombre siempre va un clasificador: 一杯咖啡 (bebidas en vaso o taza), 一本书 (libros), 一个人 (general). Antes de un clasificador «dos» se dice 两, no 二.",
      "A measure word always goes between a number and a noun: 一杯咖啡 (drinks in a cup or glass), 一本书 (books), 一个人 (general). Before a measure word, «two» is 两, not 二.",
    ),
    structure: "número + clasificador + nombre",
    examples: [
      { text: "我要两杯咖啡。", phonetic: "Wǒ yào liǎng bēi kāfēi.", translation: t("Quiero dos cafés.", "I'd like two coffees.") },
      { text: "她有三本书。", phonetic: "Tā yǒu sān běn shū.", translation: t("Tiene tres libros.", "She has three books.") },
    ],
    exercises: [
      {
        id: "zh.mw.1", kind: "choice", prompt: "我要一___咖啡。", options: ["个", "杯", "本", "只"], answer: "杯",
        translation: t("Quiero un café.", "I'd like a coffee."),
        mistakes: [{ match: "本", note: t("本 es para libros; para bebidas, 杯.", "本 is for books; drinks use 杯.") }],
      },
      {
        id: "zh.mw.2", kind: "gap", prompt: "我想喝___杯茶。", hint: "(dos)", answers: ["两"],
        translation: t("Quiero beber dos tazas de té.", "I'd like two cups of tea."),
        mistakes: [{ match: "二", note: t("Delante de un clasificador «dos» es 两.", "Before a measure word «two» is 两.") }],
      },
      {
        id: "zh.mw.3", kind: "fix", sentence: "我要两咖啡。", answers: ["我要两杯咖啡。"],
        translation: t("Quiero dos cafés.", "I'd like two coffees."),
        mistakes: [{ match: "两咖啡", note: t("Falta el clasificador: 两杯咖啡.", "The measure word is missing: 两杯咖啡.") }],
      },
      {
        id: "zh.mw.4", kind: "order", words: ["水", "请", "三", "给", "杯", "我"], answers: ["请给我三杯水。"],
        translation: t("Deme tres vasos de agua, por favor.", "Three glasses of water, please."),
      },
      {
        id: "zh.mw.5", kind: "choice", prompt: "她买了一___书。", options: ["杯", "本", "个", "张"], answer: "本",
        translation: t("Compró un libro.", "She bought a book."),
        mistakes: [{ match: "杯", note: t("杯 es para bebidas; libros: 本.", "杯 is for drinks; books use 本.") }],
      },
    ],
  },
  {
    code: "zh.aspect.le",
    language: "zh",
    level: "A2",
    title: t("Acción completada con 了", "Completed action with 了"),
    summary: t(
      "了 tras el verbo indica que la acción se completó: 我买了一本书. Para negarla se usa 没(有) + verbo, y entonces 了 desaparece: 我没买.",
      "了 after the verb shows the action was completed: 我买了一本书. To negate it use 没(有) + verb, and 了 disappears: 我没买.",
    ),
    structure: "verbo + 了 · 没(有) + verbo",
    examples: [
      { text: "我喝了两杯咖啡。", phonetic: "Wǒ hē le liǎng bēi kāfēi.", translation: t("Me tomé dos cafés.", "I drank two coffees.") },
      { text: "他没去。", phonetic: "Tā méi qù.", translation: t("No fue.", "He didn't go.") },
    ],
    exercises: [
      {
        id: "zh.le.1", kind: "choice", prompt: "我昨天买___一本书。", options: ["了", "着", "呢", "吗"], answer: "了",
        translation: t("Ayer compré un libro.", "I bought a book yesterday."),
      },
      {
        id: "zh.le.2", kind: "fix", sentence: "我没去了。", answers: ["我没去。", "我没有去。"],
        translation: t("No fui.", "I didn't go."),
        mistakes: [{ match: "去了", note: t("Con 没 no se usa 了.", "With 没 drop 了.") }],
      },
      {
        id: "zh.le.3", kind: "gap", prompt: "他___吃饭。", hint: "(negación: no comió)", answers: ["没", "没有"],
        translation: t("No comió.", "He didn't eat."),
        mistakes: [{ match: "不", note: t("Para una acción pasada no realizada se usa 没, no 不.", "For an action that didn't happen use 没, not 不.") }],
      },
      {
        id: "zh.le.4", kind: "order", words: ["了", "我", "两杯", "喝", "咖啡"], answers: ["我喝了两杯咖啡。"],
        translation: t("Me tomé dos cafés.", "I drank two coffees."),
      },
      {
        id: "zh.le.5", kind: "choice", prompt: "___", options: ["我没看那个电影。", "我没看了那个电影。", "我不看了那个电影。"], answer: "我没看那个电影。",
        instruction: t("Elige la negación de «我看了那个电影».", "Choose the negative of «我看了那个电影»."),
        translation: t("No vi esa película.", "I didn't see that film."),
        mistakes: [{ match: "我没看了那个电影", note: t("Con 没 desaparece 了.", "With 没, 了 disappears.") }],
      },
    ],
  },
  {
    code: "zh.ba.construction",
    language: "zh",
    level: "B1",
    title: t("La construcción con 把", "The 把 construction"),
    summary: t(
      "把 adelanta el objeto para decir qué se hace con él: sujeto + 把 + objeto + verbo + algo más (了, 完, 在 + lugar…). El verbo nunca va solo al final.",
      "把 moves the object forward to say what is done to it: subject + 把 + object + verb + something more (了, 完, 在 + place…). The verb never stands alone at the end.",
    ),
    structure: "sujeto + 把 + objeto + verbo + complemento",
    examples: [
      { text: "我把作业写完了。", phonetic: "Wǒ bǎ zuòyè xiěwán le.", translation: t("Terminé los deberes.", "I finished my homework.") },
      { text: "请把门关上。", phonetic: "Qǐng bǎ mén guānshang.", translation: t("Cierra la puerta, por favor.", "Please close the door.") },
    ],
    exercises: [
      {
        id: "zh.ba.1", kind: "choice", prompt: "请___门关上。", options: ["把", "被", "给", "对"], answer: "把",
        translation: t("Cierra la puerta, por favor.", "Please close the door."),
        mistakes: [{ match: "被", note: t("被 es pasiva («ser cerrado por»); aquí se actúa sobre la puerta: 把.", "被 is passive; here you act on the door: 把.") }],
      },
      {
        id: "zh.ba.2", kind: "order", words: ["作业", "我", "写完了", "把"], answers: ["我把作业写完了。"],
        translation: t("Terminé los deberes.", "I finished my homework."),
      },
      {
        id: "zh.ba.3", kind: "fix", sentence: "我把书看。", answers: ["我把书看完了。", "我把书看完。"],
        translation: t("Terminé de leer el libro.", "I finished reading the book."),
        mistakes: [{ match: "看", note: t("Con 把 el verbo necesita un complemento: 看完了.", "With 把 the verb needs a complement: 看完了.") }],
      },
      {
        id: "zh.ba.4", kind: "gap", prompt: "他___钱放在桌子上了。", hint: "(把)", answers: ["把"],
        translation: t("Dejó el dinero en la mesa.", "He put the money on the table."),
      },
      {
        id: "zh.ba.5", kind: "choice", prompt: "___", options: ["我把苹果吃了。", "我把吃苹果了。", "我吃把苹果了。"], answer: "我把苹果吃了。",
        instruction: t("¿Cuál es correcta? «Me comí la manzana»", "Which is correct? «I ate the apple»"),
        translation: t("Me comí la manzana.", "I ate the apple."),
        mistakes: [{ match: "我把吃苹果了", note: t("Tras 把 va el objeto y después el verbo.", "After 把 comes the object, then the verb.") }],
      },
    ],
  },
];
