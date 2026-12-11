/** Chino: segunda tanda de puntos (A1 → B1). */
import type { GrammarPoint } from "../types";
import { t } from "./t";

export const ZH_2: GrammarPoint[] = [
  {
    code: "zh.possessive.de",
    language: "zh",
    level: "A1",
    title: t("Posesión con 的", "Possession with 的"),
    summary: t(
      "El poseedor va delante y 的 lo une a lo poseído: 我的书 «mi libro». Con familiares y relaciones cercanas se suele omitir: 我妈妈, 我们学校.",
      "The owner comes first and 的 links it to what is owned: 我的书 «my book». With family and close relationships it is usually dropped: 我妈妈, 我们学校.",
    ),
    structure: "poseedor + 的 + cosa · 我妈妈 (familia, sin 的)",
    examples: [
      { text: "这是我的手机。", phonetic: "Zhè shì wǒ de shǒujī.", translation: t("Este es mi móvil.", "This is my phone.") },
      { text: "老师的办公室在二楼。", phonetic: "Lǎoshī de bàngōngshì zài èr lóu.", translation: t("El despacho del profesor está en la segunda planta.", "The teacher's office is on the second floor.") },
    ],
    exercises: [
      {
        id: "zh.de.1", kind: "choice", prompt: "这是他___书。", options: ["的", "了", "吗", "很"], answer: "的",
        translation: t("Este es su libro.", "This is his book."),
        mistakes: [{ match: "了", note: t("了 marca acción terminada; la posesión se marca con 的.", "了 marks a completed action; possession uses 的.") }],
      },
      {
        id: "zh.de.2", kind: "gap", prompt: "那是谁___车？", hint: "(posesión)", answers: ["的"],
        translation: t("¿De quién es ese coche?", "Whose car is that?"),
      },
      {
        id: "zh.de.3", kind: "fix", sentence: "书的我在桌子上。", answers: ["我的书在桌子上。"],
        translation: t("Mi libro está en la mesa.", "My book is on the table."),
        mistakes: [{ match: "书的我", note: t("El poseedor va primero: 我的书.", "The owner comes first: 我的书.") }],
      },
      {
        id: "zh.de.4", kind: "order", words: ["的", "朋友", "是", "她", "我"], answers: ["她是我的朋友。"],
        translation: t("Ella es mi amiga.", "She is my friend."),
      },
      {
        id: "zh.de.5", kind: "choice", prompt: "___", options: ["我妈妈是医生。", "妈妈我是医生。", "我的是妈妈医生。"], answer: "我妈妈是医生。",
        instruction: t("Elige la frase correcta: «Mi madre es médica».", "Choose the correct sentence: «My mother is a doctor»."),
        translation: t("Mi madre es médica.", "My mother is a doctor."),
      },
    ],
  },
  {
    code: "zh.progressive.zai",
    language: "zh",
    level: "A2",
    title: t("Acción en curso con 在", "Ongoing action with 在"),
    summary: t(
      "Para decir que algo está pasando ahora, pon 在 (o 正在) delante del verbo; puede añadirse 呢 al final. La negación es 没(在): 我没在看电视.",
      "To say something is happening now, put 在 (or 正在) before the verb; 呢 can be added at the end. The negative is 没(在): 我没在看电视.",
    ),
    structure: "sujeto + (正)在 + verbo + objeto (+ 呢)",
    examples: [
      { text: "我在吃饭呢。", phonetic: "Wǒ zài chīfàn ne.", translation: t("Estoy comiendo.", "I'm eating.") },
      { text: "他们正在开会。", phonetic: "Tāmen zhèngzài kāihuì.", translation: t("Están en una reunión.", "They're in a meeting.") },
    ],
    exercises: [
      {
        id: "zh.zai.1", kind: "choice", prompt: "妈妈___做饭。", options: ["在", "了", "过", "的"], answer: "在",
        translation: t("Mamá está cocinando.", "Mum is cooking."),
        mistakes: [{ match: "过", note: t("过 habla de experiencias pasadas; para «ahora mismo» se usa 在.", "过 is for past experiences; for «right now» use 在.") }],
      },
      {
        id: "zh.zai.2", kind: "gap", prompt: "你___做什么呢？", hint: "(en curso)", answers: ["在", "正在"],
        translation: t("¿Qué estás haciendo?", "What are you doing?"),
      },
      {
        id: "zh.zai.3", kind: "fix", sentence: "我看在电视。", answers: ["我在看电视。"],
        translation: t("Estoy viendo la tele.", "I'm watching TV."),
        mistakes: [{ match: "看在", note: t("在 va delante del verbo: 在看.", "在 goes before the verb: 在看.") }],
      },
      {
        id: "zh.zai.4", kind: "order", words: ["在", "学习", "他", "中文"], answers: ["他在学习中文。"],
        translation: t("Está estudiando chino.", "He's studying Chinese."),
      },
      {
        id: "zh.zai.5", kind: "choice", prompt: "我___在睡觉，我在工作。", options: ["没", "不", "别", "很"], answer: "没",
        translation: t("No estoy durmiendo, estoy trabajando.", "I'm not sleeping, I'm working."),
        mistakes: [{ match: "不", note: t("La acción en curso se niega con 没(在).", "An ongoing action is negated with 没(在).") }],
      },
    ],
  },
  {
    code: "zh.experience.guo",
    language: "zh",
    level: "A2",
    title: t("Experiencias con 过", "Experiences with 过"),
    summary: t(
      "verbo + 过 indica que algo se ha hecho alguna vez en la vida: 我去过北京 «he estado en Pekín». La negación es 没 + verbo + 过 (sin 了). Pregunta: …过吗？ o …过没有？",
      "verb + 过 says something has been done at some point in life: 我去过北京 «I've been to Beijing». The negative is 没 + verb + 过 (no 了). Questions: …过吗？ or …过没有？",
    ),
    structure: "verbo + 过 · 没 + verbo + 过",
    examples: [
      { text: "你吃过北京烤鸭吗？", phonetic: "Nǐ chī guo Běijīng kǎoyā ma?", translation: t("¿Has probado alguna vez el pato laqueado?", "Have you ever had Peking duck?") },
      { text: "我没去过中国。", phonetic: "Wǒ méi qù guo Zhōngguó.", translation: t("Nunca he estado en China.", "I've never been to China.") },
    ],
    exercises: [
      {
        id: "zh.guo.1", kind: "choice", prompt: "我看___这个电影。", options: ["过", "在", "的", "吗"], answer: "过",
        translation: t("Ya he visto esta película.", "I've seen this film."),
        mistakes: [{ match: "在", note: t("Para una experiencia pasada: verbo + 过.", "For a past experience: verb + 过.") }],
      },
      {
        id: "zh.guo.2", kind: "choice", prompt: "他___学过日语。", options: ["没", "不", "很", "是"], answer: "没",
        translation: t("Nunca ha estudiado japonés.", "He has never studied Japanese."),
        mistakes: [{ match: "不", note: t("Con 过 la negación es 没, no 不.", "With 过 the negative is 没, not 不.") }],
      },
      {
        id: "zh.guo.3", kind: "gap", prompt: "你去___上海吗？", hint: "(experiencia)", answers: ["过"],
        translation: t("¿Has estado alguna vez en Shanghái?", "Have you ever been to Shanghai?"),
      },
      {
        id: "zh.guo.4", kind: "fix", sentence: "我没去过了长城。", answers: ["我没去过长城。"],
        translation: t("No he estado en la Gran Muralla.", "I haven't been to the Great Wall."),
        mistakes: [{ match: "过了", note: t("En la negación con 没…过 no se añade 了.", "Don't add 了 to a 没…过 negative.") }],
      },
      {
        id: "zh.guo.5", kind: "order", words: ["过", "我", "饺子", "吃", "没"], answers: ["我没吃过饺子。"],
        translation: t("Nunca he comido jiaozi.", "I've never eaten dumplings."),
      },
    ],
  },
  {
    code: "zh.comparison.bi",
    language: "zh",
    level: "B1",
    title: t("Comparaciones con 比", "Comparisons with 比"),
    summary: t(
      "A + 比 + B + adjetivo: 他比我高 «él es más alto que yo». Con 比 no se usa 很 ni 非常; para «mucho más» se añade 多了 o 得多 detrás. La negación es A + 没有 + B + adjetivo.",
      "A + 比 + B + adjective: 他比我高 «he is taller than me». With 比, don't use 很 or 非常; for «much more» add 多了 or 得多 after. The negative is A + 没有 + B + adjective.",
    ),
    structure: "A + 比 + B + adj (+ 多了) · A + 没有 + B + adj",
    examples: [
      { text: "今天比昨天冷。", phonetic: "Jīntiān bǐ zuótiān lěng.", translation: t("Hoy hace más frío que ayer.", "Today is colder than yesterday.") },
      { text: "我的房间没有你的大。", phonetic: "Wǒ de fángjiān méiyǒu nǐ de dà.", translation: t("Mi habitación no es tan grande como la tuya.", "My room isn't as big as yours.") },
    ],
    exercises: [
      {
        id: "zh.bi.1", kind: "choice", prompt: "哥哥___我高。", options: ["比", "很", "跟", "和"], answer: "比",
        translation: t("Mi hermano mayor es más alto que yo.", "My older brother is taller than me."),
      },
      {
        id: "zh.bi.2", kind: "fix", sentence: "地铁比公交车很快。", answers: ["地铁比公交车快。", "地铁比公交车快多了。", "地铁比公交车快得多。"],
        translation: t("El metro es más rápido que el autobús.", "The underground is faster than the bus."),
        mistakes: [{ match: "很快", note: t("Con 比 no se usa 很.", "Don't use 很 with 比.") }],
      },
      {
        id: "zh.bi.3", kind: "gap", prompt: "这件衣服比那件贵___了。", hint: "(mucho más)", answers: ["多"],
        translation: t("Esta prenda es mucho más cara que esa.", "This piece of clothing is much more expensive than that one."),
        mistakes: [{ match: "很", note: t("«Mucho más» con 比 se dice …多了.", "«Much more» with 比 is …多了.") }],
      },
      {
        id: "zh.bi.4", kind: "choice", prompt: "北京___上海热。", options: ["没有", "不比", "不", "没"], answer: "没有",
        instruction: t("«Pekín no es tan caluroso como Shanghái».", "«Beijing isn't as hot as Shanghai»."),
        translation: t("Pekín no es tan caluroso como Shanghái.", "Beijing isn't as hot as Shanghai."),
        mistakes: [{ match: "不", note: t("La comparación negativa se hace con 没有.", "A negative comparison uses 没有.") }],
      },
      {
        id: "zh.bi.5", kind: "order", words: ["比", "我", "妹妹", "小", "两岁"], answers: ["妹妹比我小两岁。"],
        translation: t("Mi hermana pequeña es dos años menor que yo.", "My younger sister is two years younger than me."),
      },
    ],
  },
  {
    code: "zh.modal.hui_neng_keyi",
    language: "zh",
    level: "B1",
    title: t("会, 能 y 可以", "会, 能 and 可以"),
    summary: t(
      "会: habilidad aprendida (我会游泳, sé nadar) y predicción (明天会下雨). 能: capacidad o posibilidad según las circunstancias (我今天不能来). 可以: permiso (这里可以拍照吗？).",
      "会: a learned skill (我会游泳, I can swim) and prediction (明天会下雨). 能: ability or possibility given the circumstances (我今天不能来). 可以: permission (这里可以拍照吗？).",
    ),
    structure: "会 → saber hacer · 能 → poder (circunstancias) · 可以 → permiso",
    examples: [
      { text: "我会说一点儿中文。", phonetic: "Wǒ huì shuō yìdiǎnr Zhōngwén.", translation: t("Sé hablar un poco de chino.", "I can speak a little Chinese.") },
      { text: "我可以坐这儿吗？", phonetic: "Wǒ kěyǐ zuò zhèr ma?", translation: t("¿Puedo sentarme aquí?", "May I sit here?") },
    ],
    exercises: [
      {
        id: "zh.hui.1", kind: "choice", prompt: "我___开车，我学过。", options: ["会", "可以", "在", "过"], answer: "会",
        translation: t("Sé conducir, aprendí.", "I can drive, I learned."),
        mistakes: [{ match: "可以", note: t("Una habilidad aprendida se expresa con 会.", "A learned skill is expressed with 会.") }],
      },
      {
        id: "zh.hui.2", kind: "choice", prompt: "这里___抽烟吗？", options: ["可以", "会", "过", "在"], answer: "可以",
        translation: t("¿Se puede fumar aquí?", "Can you smoke here?"),
        mistakes: [{ match: "会", note: t("Para pedir permiso se usa 可以.", "To ask for permission use 可以.") }],
      },
      {
        id: "zh.hui.3", kind: "gap", prompt: "我感冒了，今天不___去上班。", hint: "(circunstancia)", answers: ["能"],
        translation: t("Estoy resfriado; hoy no puedo ir a trabajar.", "I've got a cold; I can't go to work today."),
        mistakes: [{ match: "会", note: t("No es falta de habilidad sino de posibilidad: 能.", "It's not a lack of skill but of possibility: 能.") }],
      },
      {
        id: "zh.hui.4", kind: "fix", sentence: "明天能下雨。", answers: ["明天会下雨。"],
        translation: t("Mañana lloverá.", "It will rain tomorrow."),
        mistakes: [{ match: "能下雨", note: t("Para predecir el futuro se usa 会.", "To predict the future use 会.") }],
      },
      {
        id: "zh.hui.5", kind: "order", words: ["会", "她", "弹", "钢琴"], answers: ["她会弹钢琴。"],
        translation: t("Sabe tocar el piano.", "She can play the piano."),
      },
    ],
  },
];
