/** Chino: tercera tanda de puntos (B2 → C2). */
import type { GrammarPoint } from "../types";
import { t } from "./t";

export const ZH_3: GrammarPoint[] = [
  {
    code: "zh.passive.bei",
    language: "zh",
    level: "B2",
    title: t("La voz pasiva con 被", "The passive with 被"),
    summary: t(
      "Estructura: receptor + 被 (+ agente) + verbo + complemento. El verbo no puede ir solo: necesita 了, un resultado o una duración. Se usa sobre todo para hechos desagradables o inesperados.",
      "Structure: receiver + 被 (+ agent) + verb + complement. The verb cannot stand alone: it needs 了, a result or a duration. It is mostly used for unpleasant or unexpected events.",
    ),
    structure: "receptor + 被 (+ agente) + verbo + 了 / resultado",
    examples: [
      { text: "我的自行车被偷了。", phonetic: "Wǒ de zìxíngchē bèi tōu le.", translation: t("Me robaron la bicicleta.", "My bike was stolen.") },
      { text: "蛋糕被弟弟吃完了。", phonetic: "Dàngāo bèi dìdi chīwán le.", translation: t("Mi hermano pequeño se terminó el pastel.", "The cake was finished off by my little brother.") },
    ],
    exercises: [
      {
        id: "zh.bei.1", kind: "choice", prompt: "我的钱包___人偷走了。", options: ["被", "把", "给", "叫"], answer: "被",
        translation: t("Alguien me robó la cartera.", "My wallet was stolen by someone."),
        mistakes: [{ match: "把", note: t("把 pone delante el objeto de quien actúa; para la pasiva se usa 被.", "把 fronts the object of the doer; the passive uses 被.") }],
      },
      {
        id: "zh.bei.2", kind: "gap", prompt: "窗户被风吹___了。", hint: "(resultado: abierto)", answers: ["开"],
        translation: t("El viento abrió la ventana.", "The window was blown open by the wind."),
      },
      {
        id: "zh.bei.3", kind: "fix", sentence: "我的手机被摔。", answers: ["我的手机被摔坏了。", "我的手机被摔了。"],
        translation: t("Se me rompió el móvil al caerse.", "My phone got broken when it fell."),
        mistakes: [{ match: "我的手机被摔。", note: t("Tras 被 el verbo necesita 了 o un resultado: 摔坏了.", "After 被 the verb needs 了 or a result: 摔坏了.") }],
      },
      {
        id: "zh.bei.4", kind: "order", words: ["被", "老师", "他", "批评", "了"], answers: ["他被老师批评了。"],
        translation: t("El profesor le regañó.", "He was criticised by the teacher."),
      },
      {
        id: "zh.bei.5", kind: "choice", prompt: "___", options: ["衣服被雨淋湿了。", "衣服被雨淋。", "被衣服雨淋湿了。"], answer: "衣服被雨淋湿了。",
        instruction: t("Elige la frase correcta.", "Choose the correct sentence."),
        translation: t("La ropa se mojó con la lluvia.", "The clothes got soaked by the rain."),
      },
    ],
  },
  {
    code: "zh.concession.jishi_wulun",
    language: "zh",
    level: "C1",
    title: t("Concesión con 即使…也… y 无论…都…", "Concession with 即使…也… and 无论…都…"),
    summary: t(
      "即使 «aunque, incluso si» introduce una hipótesis y 也 va delante del verbo de la segunda parte. 无论 (o 不管) «no importa» va con una pregunta o alternativa (谁, 什么, 怎么, A还是B) y la segunda parte lleva 都.",
      "即使 «even if» introduces a hypothesis and 也 goes before the verb in the second clause. 无论 (or 不管) «no matter» goes with a question word or alternative (谁, 什么, 怎么, A还是B) and the second clause takes 都.",
    ),
    structure: "即使 + hipótesis，(sujeto) 也 + verbo · 无论 + 谁/什么/A还是B，都 + verbo",
    examples: [
      { text: "即使下雨，我们也要去。", phonetic: "Jíshǐ xià yǔ, wǒmen yě yào qù.", translation: t("Aunque llueva, iremos.", "Even if it rains, we'll go.") },
      { text: "无论多忙，他都每天跑步。", phonetic: "Wúlùn duō máng, tā dōu měitiān pǎobù.", translation: t("Por muy ocupado que esté, corre todos los días.", "No matter how busy he is, he runs every day.") },
    ],
    exercises: [
      {
        id: "zh.conc.1", kind: "choice", prompt: "即使很累，他___要把工作做完。", options: ["也", "都", "就", "才"], answer: "也",
        translation: t("Aunque esté cansado, quiere terminar el trabajo.", "Even if he's tired, he wants to finish the work."),
        mistakes: [{ match: "就", note: t("即使 se combina con 也, no con 就.", "即使 pairs with 也, not 就.") }],
      },
      {
        id: "zh.conc.2", kind: "choice", prompt: "无论你去哪儿，我___跟着你。", options: ["都", "也是", "就", "才"], answer: "都",
        translation: t("Vayas donde vayas, te seguiré.", "Wherever you go, I'll follow you."),
        mistakes: [{ match: "就", note: t("无论 se combina con 都.", "无论 pairs with 都.") }],
      },
      {
        id: "zh.conc.3", kind: "gap", prompt: "___天气好不好，比赛都会进行。", hint: "(no importa)", answers: ["无论", "不管"],
        translation: t("Haga buen tiempo o no, el partido se jugará.", "Whether the weather is good or not, the match will go ahead."),
      },
      {
        id: "zh.conc.4", kind: "fix", sentence: "无论他说，我都不信。", answers: ["无论他说什么，我都不信。", "不管他说什么，我都不信。"],
        translation: t("Diga lo que diga, no le creo.", "Whatever he says, I don't believe him."),
        mistakes: [{ match: "无论他说，我都不信。", note: t("无论 necesita una palabra interrogativa o una alternativa: 说什么.", "无论 needs a question word or alternative: 说什么.") }],
      },
      {
        id: "zh.conc.5", kind: "order", words: ["也", "即使", "失败", "不", "放弃"], answers: ["即使失败也不放弃。"],
        translation: t("Aunque fracase, no se rendirá.", "Even if it fails, it won't give up."),
      },
    ],
  },
  {
    code: "zh.rhetorical.nandao",
    language: "zh",
    level: "C1",
    title: t("Preguntas retóricas con 难道 y 何必", "Rhetorical questions with 难道 and 何必"),
    summary: t(
      "难道…吗？ expresa sorpresa o reproche y afirma lo contrario de lo que pregunta: 难道你不知道吗？ = «¡claro que lo sabes!». 何必…呢？ significa «¿para qué…?» = no hace falta.",
      "难道…吗？ expresses surprise or reproach and asserts the opposite of what it asks: 难道你不知道吗？ = «surely you know!». 何必…呢？ means «why bother…?» = there's no need.",
    ),
    structure: "难道 + frase + 吗？ · 何必 + verbo + 呢？",
    examples: [
      { text: "难道你忘了吗？", phonetic: "Nándào nǐ wàng le ma?", translation: t("¿No me digas que lo has olvidado?", "Don't tell me you've forgotten?") },
      { text: "这么近，何必打车呢？", phonetic: "Zhème jìn, hébì dǎchē ne?", translation: t("Está tan cerca, ¿para qué coger un taxi?", "It's so close, why take a taxi?") },
    ],
    exercises: [
      {
        id: "zh.nd.1", kind: "choice", prompt: "___你不想回家吗？", options: ["难道", "何必", "因为", "虽然"], answer: "难道",
        translation: t("¿Acaso no quieres volver a casa?", "Surely you want to go home?"),
        mistakes: [{ match: "何必", note: t("何必 va con 呢 y significa «¿para qué?»; con 吗 y sorpresa se usa 难道.", "何必 goes with 呢 and means «why bother?»; with 吗 and surprise use 难道.") }],
      },
      {
        id: "zh.nd.2", kind: "choice", prompt: "小事一件，你何必生气___？", options: ["呢", "吗", "了吗", "吧吗"], answer: "呢",
        translation: t("Es una tontería, ¿para qué enfadarte?", "It's a trivial thing, why get angry?"),
        mistakes: [{ match: "吗", note: t("何必 se cierra con 呢, no con 吗.", "何必 closes with 呢, not 吗.") }],
      },
      {
        id: "zh.nd.3", kind: "gap", prompt: "难道这不是你的错___？", hint: "(partícula)", answers: ["吗"],
        translation: t("¿Acaso no es culpa tuya?", "Isn't it your fault?"),
      },
      {
        id: "zh.nd.4", kind: "fix", sentence: "难道你不知道呢？", answers: ["难道你不知道吗？"],
        translation: t("¿Acaso no lo sabes?", "Don't you know?"),
      },
      {
        id: "zh.nd.5", kind: "order", words: ["何必", "那么", "呢", "着急"], answers: ["何必那么着急呢？"],
        translation: t("¿Para qué tanta prisa?", "Why be in such a hurry?"),
      },
    ],
  },
  {
    code: "zh.classical.wenyan",
    language: "zh",
    level: "C2",
    title: t("Estructuras del chino clásico (文言) en la lengua actual", "Classical Chinese (文言) structures in today's language"),
    summary: t(
      "El registro escrito conserva palabras del chino clásico: 之 (= 的), 于 (= 在 / 比), 以 (= 用 / 为了), 其 (= 他的), 乃 (= 是). Aparecen en titulares, textos oficiales y expresiones fijas.",
      "Written Chinese keeps words from Classical Chinese: 之 (= 的), 于 (= 在 / 比), 以 (= 用 / 为了), 其 (= his/its), 乃 (= 是). They appear in headlines, official texts and set phrases.",
    ),
    structure: "A 之 B (= A 的 B) · 于 + lugar/tiempo · 以 + medio · 其 + nombre",
    examples: [
      { text: "大会于明天上午举行。", phonetic: "Dàhuì yú míngtiān shàngwǔ jǔxíng.", translation: t("La asamblea se celebrará mañana por la mañana.", "The conference will be held tomorrow morning.") },
      { text: "这是成功之路。", phonetic: "Zhè shì chénggōng zhī lù.", translation: t("Este es el camino del éxito.", "This is the road to success.") },
    ],
    exercises: [
      {
        id: "zh.wy.1", kind: "choice", prompt: "公司成立___二〇一〇年。", options: ["于", "之", "以", "其"], answer: "于",
        translation: t("La empresa se fundó en 2010.", "The company was founded in 2010."),
        mistakes: [{ match: "之", note: t("Para el tiempo o el lugar se usa 于 (= 在).", "For time or place use 于 (= 在).") }],
      },
      {
        id: "zh.wy.2", kind: "choice", prompt: "他___身作则，大家都很尊敬他。", options: ["以", "于", "之", "乃"], answer: "以",
        translation: t("Predica con el ejemplo y todos le respetan.", "He leads by example and everyone respects him."),
        mistakes: [{ match: "于", note: t("以身作则: 以 significa «con, mediante».", "以身作则: 以 means «by means of».") }],
      },
      {
        id: "zh.wy.3", kind: "gap", prompt: "中国是世界上人口最多的国家___一。", hint: "(= 的)", answers: ["之"],
        translation: t("China es uno de los países más poblados del mundo.", "China is one of the most populous countries in the world."),
      },
      {
        id: "zh.wy.4", kind: "fix", sentence: "各国代表于北京。", answers: ["各国代表聚集于北京。", "各国代表聚于北京。", "各国代表齐聚于北京。"],
        instruction: t("Falta el verbo: corrige la frase (pista: «reunirse» 聚集).", "The verb is missing: correct the sentence (hint: «gather» 聚集)."),
        translation: t("Los representantes de todos los países se reúnen en Pekín.", "Representatives of every country gather in Beijing."),
      },
      {
        id: "zh.wy.5", kind: "order", words: ["之", "友谊", "桥", "两国"], answers: ["两国友谊之桥。"],
        translation: t("El puente de la amistad entre los dos países.", "The bridge of friendship between the two countries."),
      },
    ],
  },
  {
    code: "zh.refutation.yuqi_buru",
    language: "zh",
    level: "C2",
    title: t("Concesión y refutación: 固然…但… y 与其…不如…", "Concession and rebuttal: 固然…但… and 与其…不如…"),
    summary: t(
      "固然…但(是)… reconoce un argumento antes de rebatirlo: «es verdad que…, pero…». 与其 A，不如 B compara dos opciones y prefiere la segunda: «más vale B que A».",
      "固然…但(是)… concedes a point before rebutting it: «it's true that…, but…». 与其 A，不如 B weighs two options and prefers the second: «better B than A».",
    ),
    structure: "A 固然 + adj/verbo，但(是) + B · 与其 A，不如 B",
    examples: [
      { text: "这个办法固然好，但是成本太高。", phonetic: "Zhège bànfǎ gùrán hǎo, dànshì chéngběn tài gāo.", translation: t("Es verdad que este método es bueno, pero cuesta demasiado.", "This method is certainly good, but the cost is too high.") },
      { text: "与其抱怨，不如想办法。", phonetic: "Yǔqí bàoyuàn, bùrú xiǎng bànfǎ.", translation: t("Más vale buscar una solución que quejarse.", "Rather than complain, better to find a solution.") },
    ],
    exercises: [
      {
        id: "zh.yq.1", kind: "choice", prompt: "与其在家等，___自己去找。", options: ["不如", "但是", "所以", "而且"], answer: "不如",
        translation: t("En vez de esperar en casa, mejor ir a buscarlo uno mismo.", "Rather than wait at home, better go and look yourself."),
        mistakes: [{ match: "但是", note: t("与其 se combina con 不如.", "与其 pairs with 不如.") }],
      },
      {
        id: "zh.yq.2", kind: "choice", prompt: "钱___重要，但健康更重要。", options: ["固然", "与其", "不如", "难道"], answer: "固然",
        translation: t("El dinero es importante, sí, pero la salud lo es más.", "Money is certainly important, but health matters more."),
        mistakes: [{ match: "与其", note: t("Para conceder antes de rebatir con 但 se usa 固然.", "To concede before rebutting with 但 use 固然.") }],
      },
      {
        id: "zh.yq.3", kind: "gap", prompt: "___坐公交车，不如骑自行车，更快。", hint: "(en vez de)", answers: ["与其"],
        translation: t("Mejor ir en bici que en autobús: es más rápido.", "Rather than take the bus, better cycle: it's faster."),
      },
      {
        id: "zh.yq.4", kind: "fix", sentence: "与其浪费时间，还不是早点儿开始。", answers: ["与其浪费时间，不如早点儿开始。", "与其浪费时间，还不如早点儿开始。"],
        translation: t("En vez de perder el tiempo, mejor empezar pronto.", "Rather than waste time, better start early."),
      },
      {
        id: "zh.yq.5", kind: "order", words: ["固然", "但是", "方便", "贵", "很", "这个"], answers: ["这个固然方便，但是很贵。"],
        translation: t("Esto es práctico, sí, pero muy caro.", "This is certainly convenient, but very expensive."),
      },
    ],
  },
];
