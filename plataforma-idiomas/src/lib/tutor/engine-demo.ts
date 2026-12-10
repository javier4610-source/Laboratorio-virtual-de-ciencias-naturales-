/**
 * Motor de DEMOSTRACIÓN: tutora guionizada y determinista.
 *
 * Permite usar y probar el aula completa sin claves de API. Produce TutorTurn
 * reales (que pasan por el mismo validador que la salida de Claude) a partir de:
 *   · un pequeño guion de conversación por idioma (nivel A1),
 *   · reglas de detección para errores típicos de hispanohablantes / anglohablantes.
 * Limitaciones: no adapta el discurso al nivel elegido y no genera la oración
 * modelo completa (en revelación total muestra la corrección del fragmento).
 */
import type { DetectedError, TargetLanguage, TutorTurn, Utterance } from "./schema";
import type { SessionContextInput, TurnControl } from "./prompt";
import type { DeepPartial } from "./protocol";
import { ACK, objectivesIn, ROLEPLAY_DEMO } from "@/lib/roleplay/demo-script";

// ---------------------------------------------------------------------------
// Utilidades para escribir el guion
// ---------------------------------------------------------------------------

type Tok = [surface: string, phonetic: string, gloss: string, lemma: string | null, tones?: number[]];

function utt(text: string, translation: string, phonetic: string, tokens: (Tok | string)[]): Utterance {
  return {
    text,
    text_alt_script: null,
    translation,
    phonetic,
    tokens: tokens.map((t) =>
      typeof t === "string"
        ? { surface: t, phonetic: "", tones: null, lemma: null, gloss: "", is_punctuation: true }
        : { surface: t[0], phonetic: t[1], gloss: t[2], lemma: t[3], tones: t[4] ?? null, is_punctuation: false },
    ),
  };
}

interface ErrorRule {
  pattern: RegExp;
  category: DetectedError["category"];
  rule_code: string;
  explanation: string;
  hint: string;
  correct: (m: RegExpExecArray) => string;
}

interface Script {
  greeting: Utterance[];
  replies: Utterance[][];
  retry: Utterance;
  success: Utterance;
  rules: ErrorRule[];
  text: {
    encouragement: string;
    retryInstruction: string;
    success: (fragment: string) => string;
    fixedOnly: string;
  };
}

const ES_TEXT = {
  encouragement: "Buen intento: se entiende lo que quieres decir y el resto de la frase está bien construido.",
  retryInstruction: "¿Puedes escribir la frase otra vez aplicando ese cambio?",
  success: (f: string) => `¡Ahora sí! Corregiste «${f}» y la frase queda perfecta.`,
  fixedOnly: "¡Muy bien!",
};

// ---------------------------------------------------------------------------
// Francés (fr-FR) · explicaciones en español
// ---------------------------------------------------------------------------

const FR_FEMININE = new Set(["boulangerie", "plage", "piscine", "gare", "maison", "banque", "pharmacie", "bibliothèque"]);
const FR_MASCULINE = new Set(["marché", "cinéma", "restaurant", "supermarché", "musée", "parc", "travail", "bureau"]);

const fr: Script = {
  greeting: [
    utt("Bonjour ! Je m'appelle Lía.", "¡Hola! Me llamo Lía.", "bɔ̃.ʒuʁ ʒə ma.pɛl li.a", [
      ["Bonjour", "bɔ̃.ʒuʁ", "hola", "bonjour"], "!",
      ["Je", "ʒə", "yo", "je"], ["m'appelle", "ma.pɛl", "me llamo", "s'appeler"], ["Lía", "li.a", "Lía", null], ".",
    ]),
    utt("Qu'est-ce que tu aimes faire ?", "¿Qué te gusta hacer?", "kɛs.kə ty ɛm fɛʁ", [
      ["Qu'est-ce", "kɛs", "qué (es lo)", "qu'est-ce que"], ["que", "kə", "que", "que"],
      ["tu", "ty", "tú", "tu"], ["aimes", "ɛm", "te gusta, amas", "aimer"], ["faire", "fɛʁ", "hacer", "faire"], "?",
    ]),
  ],
  replies: [
    [
      utt("C'est super !", "¡Qué genial!", "sɛ sy.pɛʁ", [["C'est", "sɛ", "es", "être"], ["super", "sy.pɛʁ", "genial", "super"], "!"]),
      utt("Et le week-end, tu vas où ?", "Y el fin de semana, ¿adónde vas?", "e lə wi.kɛnd ty va u", [
        ["Et", "e", "y", "et"], ["le", "lə", "el", "le"], ["week-end", "wi.kɛnd", "fin de semana", "week-end"], ",",
        ["tu", "ty", "tú", "tu"], ["vas", "va", "vas", "aller"], ["où", "u", "adónde", "où"], "?",
      ]),
    ],
    [
      utt("Moi aussi, j'adore le pain.", "Yo también, me encanta el pan.", "mwa o.si ʒa.dɔʁ lə pɛ̃", [
        ["Moi", "mwa", "yo", "moi"], ["aussi", "o.si", "también", "aussi"], ",",
        ["j'adore", "ʒa.dɔʁ", "me encanta", "adorer"], ["le", "lə", "el", "le"], ["pain", "pɛ̃", "pan", "pain"], ".",
      ]),
      utt("Tu préfères le café ou le thé ?", "¿Prefieres el café o el té?", "ty pʁe.fɛʁ lə ka.fe u lə te", [
        ["Tu", "ty", "tú", "tu"], ["préfères", "pʁe.fɛʁ", "prefieres", "préférer"], ["le", "lə", "el", "le"],
        ["café", "ka.fe", "café", "café"], ["ou", "u", "o", "ou"], ["le", "lə", "el", "le"], ["thé", "te", "té", "thé"], "?",
      ]),
    ],
    [
      utt("Très bien !", "¡Muy bien!", "tʁɛ bjɛ̃", [["Très", "tʁɛ", "muy", "très"], ["bien", "bjɛ̃", "bien", "bien"], "!"]),
      utt("Raconte-moi ta journée.", "Cuéntame tu día.", "ʁa.kɔ̃t.mwa ta ʒuʁ.ne", [
        ["Raconte-moi", "ʁa.kɔ̃t.mwa", "cuéntame", "raconter"], ["ta", "ta", "tu", "ton"],
        ["journée", "ʒuʁ.ne", "día, jornada", "journée"], ".",
      ]),
    ],
  ],
  retry: utt("Essaie encore !", "¡Inténtalo otra vez!", "e.sɛ ɑ̃.kɔʁ", [
    ["Essaie", "e.sɛ", "intenta", "essayer"], ["encore", "ɑ̃.kɔʁ", "otra vez", "encore"], "!",
  ]),
  success: utt("Parfait !", "¡Perfecto!", "paʁ.fɛ", [["Parfait", "paʁ.fɛ", "perfecto", "parfait"], "!"]),
  rules: [
    {
      pattern: /(?<!\p{L})à le (\p{L}+)/iu, // \b no sirve: «à» no es \w en JavaScript
      category: "agreement",
      rule_code: "fr.articles.contraction_a",
      explanation:
        "Delante de un sustantivo masculino, «à + le» se contrae siempre en «au»; delante de uno femenino se queda «à la».",
      hint: "¿El sustantivo que sigue es masculino o femenino? Según la respuesta, «à le» cambia.",
      correct: (m) => {
        const noun = m[1].toLowerCase();
        if (FR_FEMININE.has(noun)) return `à la ${m[1]}`;
        if (FR_MASCULINE.has(noun)) return `au ${m[1]}`;
        return `au ${m[1]} (si es masculino) / à la ${m[1]} (si es femenino)`;
      },
    },
    {
      pattern: /\bje suis (\d+) ans\b/i,
      category: "verb_form",
      rule_code: "fr.avoir.age",
      explanation: "En francés la edad se dice con el verbo «avoir» (tener), igual que en español: «j'ai… ans».",
      hint: "¿Qué verbo usas en español para decir tu edad? En francés es el mismo.",
      correct: (m) => `j'ai ${m[1]} ans`,
    },
  ],
  text: ES_TEXT,
};

// ---------------------------------------------------------------------------
// Chino mandarín (zh-CN) · explicaciones en español
// ---------------------------------------------------------------------------

const zh: Script = {
  greeting: [
    utt("你好！我叫莉娅。", "¡Hola! Me llamo Lía.", "Nǐ hǎo! Wǒ jiào Lìyà.", [
      ["你好", "nǐ hǎo", "hola", "你好", [3, 3]], "！",
      ["我", "wǒ", "yo", "我", [3]], ["叫", "jiào", "llamarse", "叫", [4]], ["莉娅", "lì yà", "Lía", null, [4, 4]], "。",
    ]),
    utt("你喜欢喝什么？", "¿Qué te gusta beber?", "Nǐ xǐhuan hē shénme?", [
      ["你", "nǐ", "tú", "你", [3]], ["喜欢", "xǐ huan", "gustar", "喜欢", [3, 5]],
      ["喝", "hē", "beber", "喝", [1]], ["什么", "shén me", "qué", "什么", [2, 5]], "？",
    ]),
  ],
  replies: [
    [
      utt("很好！", "¡Muy bien!", "Hěn hǎo!", [["很", "hěn", "muy", "很", [3]], ["好", "hǎo", "bien", "好", [3]], "！"]),
      utt("你今天忙吗？", "¿Estás ocupado hoy?", "Nǐ jīntiān máng ma?", [
        ["你", "nǐ", "tú", "你", [3]], ["今天", "jīn tiān", "hoy", "今天", [1, 1]],
        ["忙", "máng", "ocupado", "忙", [2]], ["吗", "ma", "(partícula de pregunta)", "吗", [5]], "？",
      ]),
    ],
    [
      utt("我也喜欢咖啡。", "A mí también me gusta el café.", "Wǒ yě xǐhuan kāfēi.", [
        ["我", "wǒ", "yo", "我", [3]], ["也", "yě", "también", "也", [3]],
        ["喜欢", "xǐ huan", "gustar", "喜欢", [3, 5]], ["咖啡", "kā fēi", "café", "咖啡", [1, 1]], "。",
      ]),
      utt("你想喝一杯吗？", "¿Quieres tomar una taza?", "Nǐ xiǎng hē yì bēi ma?", [
        ["你", "nǐ", "tú", "你", [3]], ["想", "xiǎng", "querer", "想", [3]], ["喝", "hē", "beber", "喝", [1]],
        ["一杯", "yì bēi", "una taza", "一杯", [1, 1]], ["吗", "ma", "(partícula de pregunta)", "吗", [5]], "？",
      ]),
    ],
    [
      utt("太好了！", "¡Genial!", "Tài hǎo le!", [
        ["太", "tài", "muy, demasiado", "太", [4]], ["好", "hǎo", "bien", "好", [3]], ["了", "le", "(partícula)", "了", [5]], "！",
      ]),
      utt("我们说中文吧。", "Hablemos en chino.", "Wǒmen shuō Zhōngwén ba.", [
        ["我们", "wǒ men", "nosotros", "我们", [3, 5]], ["说", "shuō", "hablar", "说", [1]],
        ["中文", "zhōng wén", "chino", "中文", [1, 2]], ["吧", "ba", "(sugerencia)", "吧", [5]], "。",
      ]),
    ],
  ],
  retry: utt("再试一次。", "Inténtalo otra vez.", "Zài shì yí cì.", [
    ["再", "zài", "otra vez", "再", [4]], ["试", "shì", "intentar", "试", [4]], ["一次", "yí cì", "una vez", "一次", [1, 4]], "。",
  ]),
  success: utt("对了！", "¡Correcto!", "Duì le!", [["对", "duì", "correcto", "对", [4]], ["了", "le", "(partícula)", "了", [5]], "！"]),
  rules: [
    {
      pattern: /([两一二三四五六七八九十几])(咖啡|茶|水|啤酒|可乐)/u,
      category: "measure_word",
      rule_code: "zh.measure_words.bei",
      explanation:
        "En chino, entre un número y un sustantivo siempre va un clasificador. Para bebidas servidas en taza o vaso se usa 杯 (bēi).",
      hint: "Falta una palabra entre el número y la bebida: la que se usa para tazas y vasos.",
      correct: (m) => `${m[1]}杯${m[2]}`,
    },
    {
      pattern: /是(饿|累|忙|高兴|好|冷|热)/u,
      category: "grammar",
      rule_code: "zh.adj_predicate.hen",
      explanation:
        "Los adjetivos chinos funcionan como verbos y no llevan 是 delante. Lo habitual es acompañarlos de 很 (hěn): 我很累.",
      hint: "Quita 是 y usa la palabra que significa «muy», que suele ir con los adjetivos.",
      correct: (m) => `很${m[1]}`,
    },
  ],
  text: ES_TEXT,
};

// ---------------------------------------------------------------------------
// Inglés (en-US) · explicaciones en español
// ---------------------------------------------------------------------------

const EN_THIRD: Record<string, string> = { go: "goes", have: "has", do: "does", watch: "watches" };

const en: Script = {
  greeting: [
    utt("Hi! I'm Lía.", "¡Hola! Soy Lía.", "haɪ aɪm ˈli.ə", [
      ["Hi", "haɪ", "hola", "hi"], "!", ["I'm", "aɪm", "soy", "be"], ["Lía", "ˈli.ə", "Lía", null], ".",
    ]),
    utt("What do you like to do on weekends?", "¿Qué te gusta hacer los fines de semana?", "wʌt də ju laɪk tə du ɑn ˈwiːk.ɛndz", [
      ["What", "wʌt", "qué", "what"], ["do", "də", "(auxiliar)", "do"], ["you", "ju", "tú", "you"],
      ["like", "laɪk", "gustar", "like"], ["to", "tə", "(partícula del infinitivo)", "to"], ["do", "du", "hacer", "do"],
      ["on", "ɑn", "en", "on"], ["weekends", "ˈwiːk.ɛndz", "fines de semana", "weekend"], "?",
    ]),
  ],
  replies: [
    [
      utt("That sounds great!", "¡Suena genial!", "ðæt saʊndz ɡreɪt", [
        ["That", "ðæt", "eso", "that"], ["sounds", "saʊndz", "suena", "sound"], ["great", "ɡreɪt", "genial", "great"], "!",
      ]),
      utt("Where do you live?", "¿Dónde vives?", "wɛr də ju lɪv", [
        ["Where", "wɛr", "dónde", "where"], ["do", "də", "(auxiliar)", "do"], ["you", "ju", "tú", "you"], ["live", "lɪv", "vivir", "live"], "?",
      ]),
    ],
    [
      utt("Nice!", "¡Qué bien!", "naɪs", [["Nice", "naɪs", "qué bien", "nice"], "!"]),
      utt("What's your favorite food?", "¿Cuál es tu comida favorita?", "wʌts jʊr ˈfeɪ.vər.ɪt fud", [
        ["What's", "wʌts", "cuál es", "what"], ["your", "jʊr", "tu", "your"],
        ["favorite", "ˈfeɪ.vər.ɪt", "favorita", "favorite"], ["food", "fud", "comida", "food"], "?",
      ]),
    ],
    [
      utt("I love that.", "Me encanta eso.", "aɪ lʌv ðæt", [["I", "aɪ", "yo", "I"], ["love", "lʌv", "encantar", "love"], ["that", "ðæt", "eso", "that"], "."]),
      utt("Tell me about your family.", "Háblame de tu familia.", "tɛl mi əˈbaʊt jʊr ˈfæm.ə.li", [
        ["Tell", "tɛl", "cuenta, di", "tell"], ["me", "mi", "me", "me"], ["about", "əˈbaʊt", "sobre", "about"],
        ["your", "jʊr", "tu", "your"], ["family", "ˈfæm.ə.li", "familia", "family"], ".",
      ]),
    ],
  ],
  retry: utt("Try again!", "¡Inténtalo otra vez!", "traɪ əˈɡɛn", [["Try", "traɪ", "intenta", "try"], ["again", "əˈɡɛn", "otra vez", "again"], "!"]),
  success: utt("Perfect!", "¡Perfecto!", "ˈpɝ.fɪkt", [["Perfect", "ˈpɝ.fɪkt", "perfecto", "perfect"], "!"]),
  rules: [
    {
      pattern: /\bI have (\d+) years(?: old)?/i,
      category: "verb_form",
      rule_code: "en.be.age",
      explanation:
        "En inglés la edad se dice con el verbo «to be» (ser/estar), no con «have»: «I am 20» o «I am 20 years old».",
      hint: "¿Qué verbo usas para decir «soy» en inglés? Ese es el que va con la edad.",
      correct: (m) => `I am ${m[1]} years old`,
    },
    {
      pattern: /\b(he|she|it) (go|like|want|live|work|play|eat|have|do|watch)\b/i,
      category: "agreement",
      rule_code: "en.present_simple.third_person_s",
      explanation: "En presente simple, con he, she e it el verbo lleva -s (o -es) al final; «have» pasa a «has».",
      hint: "Mira el verbo: con «he/she/it» le falta algo al final.",
      correct: (m) => `${m[1]} ${EN_THIRD[m[2].toLowerCase()] ?? m[2] + "s"}`,
    },
  ],
  text: ES_TEXT,
};

// ---------------------------------------------------------------------------
// Español (es-ES) · explicaciones en inglés
// ---------------------------------------------------------------------------

const ES_ESTAR: Record<string, string> = { soy: "estoy", eres: "estás", es: "está", somos: "estamos", son: "están" };

const es: Script = {
  greeting: [
    utt("¡Hola! Soy Lía.", "Hi! I'm Lía.", "ˈo.la soj ˈli.a", [
      "¡", ["Hola", "ˈo.la", "hi", "hola"], "!", ["Soy", "soj", "I am", "ser"], ["Lía", "ˈli.a", "Lía", null], ".",
    ]),
    utt("¿Cómo estás hoy?", "How are you today?", "ˈko.mo esˈtas oj", [
      "¿", ["Cómo", "ˈko.mo", "how", "cómo"], ["estás", "esˈtas", "are you", "estar"], ["hoy", "oj", "today", "hoy"], "?",
    ]),
  ],
  replies: [
    [
      utt("¡Qué bien!", "That's great!", "ke ˈβjen", ["¡", ["Qué", "ke", "how", "qué"], ["bien", "ˈbjen", "good, well", "bien"], "!"]),
      utt("¿Qué te gusta hacer?", "What do you like doing?", "ke te ˈɣus.ta aˈθeɾ", [
        "¿", ["Qué", "ke", "what", "qué"], ["te", "te", "(to) you", "te"],
        ["gusta", "ˈɡus.ta", "is pleasing", "gustar"], ["hacer", "aˈθeɾ", "to do", "hacer"], "?",
      ]),
    ],
    [
      utt("Me encanta.", "I love it.", "me enˈkan.ta", [["Me", "me", "(to) me", "me"], ["encanta", "enˈkan.ta", "delights", "encantar"], "."]),
      utt("¿Dónde vives?", "Where do you live?", "ˈdon.de ˈβi.βes", [
        "¿", ["Dónde", "ˈdon.de", "where", "dónde"], ["vives", "ˈbi.βes", "you live", "vivir"], "?",
      ]),
    ],
    [
      utt("¡Genial!", "Great!", "xeˈnjal", ["¡", ["Genial", "xeˈnjal", "great", "genial"], "!"]),
      utt("Háblame de tu familia.", "Tell me about your family.", "ˈa.βla.me ðe tu faˈmi.lja", [
        ["Háblame", "ˈa.βla.me", "talk to me", "hablar"], ["de", "de", "about", "de"], ["tu", "tu", "your", "tu"],
        ["familia", "faˈmi.lja", "family", "familia"], ".",
      ]),
    ],
  ],
  retry: utt("¡Inténtalo otra vez!", "Try again!", "inˈten.ta.lo ˈo.tɾa βeθ", [
    "¡", ["Inténtalo", "inˈten.ta.lo", "try it", "intentar"], ["otra", "ˈo.tɾa", "another", "otro"], ["vez", "beθ", "time", "vez"], "!",
  ]),
  success: utt("¡Perfecto!", "Perfect!", "peɾˈfek.to", ["¡", ["Perfecto", "peɾˈfek.to", "perfect", "perfecto"], "!"]),
  rules: [
    {
      pattern: /\b(soy|eres|es|somos|son) (cansad[oa]s?|enferm[oa]s?|content[oa]s?|aburrid[oa]s?|nervios[oa]s?)\b/i,
      category: "grammar",
      rule_code: "es.ser_estar.states",
      explanation: "Temporary states and feelings use «estar», not «ser»: «estoy cansado» means you are tired right now.",
      hint: "Both verbs mean «to be». Which one describes how you feel at the moment?",
      correct: (m) => `${ES_ESTAR[m[1].toLowerCase()] ?? m[1]} ${m[2]}`,
    },
    {
      pattern: /\bla (problema|mapa|día|sistema|idioma|tema|programa)\b/i,
      category: "agreement",
      rule_code: "es.gender.ma_masculine",
      explanation: "Some nouns ending in -a are masculine, such as «día» and many words ending in -ma: «el problema», «el día».",
      hint: "This noun ends in -a, but it is an exception. Check its gender.",
      correct: (m) => `el ${m[1]}`,
    },
  ],
  text: {
    encouragement: "Nice try: your meaning comes through and the rest of the sentence is well built.",
    retryInstruction: "Can you write the sentence again with that change?",
    success: (f) => `That's it! You fixed «${f}» and the sentence is now perfect.`,
    fixedOnly: "Well done!",
  },
};

const SCRIPTS: Record<TargetLanguage, Script> = { fr, zh, en, es };

/** Idioma de explicación que usa el guion de cada idioma meta. */
export const DEMO_NATIVE_LANGUAGE: Record<TargetLanguage, string> = { fr: "es", zh: "es", en: "es", es: "en" };

// ---------------------------------------------------------------------------
// Motor
// ---------------------------------------------------------------------------

export interface DemoArgs {
  input: SessionContextInput;
  control: TurnControl;
  speechRate: 0.75 | 1 | 1.25;
  tutorTurnsSoFar: number;
}

function detectErrors(script: Script, text: string): DetectedError[] {
  const errors: DetectedError[] = [];
  for (const rule of script.rules) {
    const m = rule.pattern.exec(text);
    if (!m) continue;
    errors.push({
      id: `e${errors.length + 1}`,
      category: rule.category,
      severity: "major",
      fragment: m[0],
      start: m.index,
      addressed: true,
      explanation: rule.explanation,
      rule_code: rule.rule_code,
      hint: rule.hint,
      correction: rule.correct(m), // el validador la oculta si la política no permite revelarla
    });
  }
  return errors;
}

function spotlightOf(u: Utterance): TutorTurn["vocabulary_spotlight"] {
  const word = [...u.tokens].filter((t) => !t.is_punctuation && t.lemma).sort((a, b) => b.surface.length - a.surface.length)[0];
  return word
    ? [{ lemma: word.lemma!, phonetic: word.phonetic, gloss: word.gloss, part_of_speech: "—", reason: "new_in_reply" }]
    : [];
}

export function runDemoTurn(args: DemoArgs): TutorTurn {
  const lang = args.input.learner.targetLanguage;
  const script = SCRIPTS[lang];
  const { control } = args;
  const msg = args.input.message;

  const base = (
    partial: Pick<TutorTurn, "learner_input" | "feedback" | "reply"> & { next: TutorTurn["pedagogy"]["next_action"]; objectives?: string[] },
  ): TutorTurn => ({
    schema_version: "1.0",
    learner_input: partial.learner_input,
    feedback: partial.feedback,
    reply: partial.reply,
    vocabulary_spotlight: partial.reply.length ? spotlightOf(partial.reply[partial.reply.length - 1]) : [],
    pedagogy: {
      next_action: partial.next,
      level_fit: { within_level: true, above_level_items: [] },
      can_do_evidence: [],
      objectives_met: partial.objectives ?? [],
    },
    speech: { rate: args.speechRate, style: partial.feedback?.errors.length ? "encouraging" : "warm" },
    memory_updates: [],
  });

  // Roleplay: Lía habla en su papel y avanza por los objetivos de la escena.
  const scenario = args.input.session.mode === "roleplay" ? args.input.session.scenario : null;
  const roleplay = scenario?.slug ? ROLEPLAY_DEMO[scenario.slug]?.[lang] : undefined;

  if (msg.sessionStart) {
    return base({
      learner_input: { understood: true, used_native_language: false, is_correct: true, is_retry_successful: null },
      feedback: null,
      reply: roleplay ? roleplay.opening : script.greeting,
      next: "continue",
    });
  }

  const errors = detectErrors(script, msg.text);
  let nextReply = script.replies[args.tutorTurnsSoFar % script.replies.length];
  let next: TutorTurn["pedagogy"]["next_action"] = "continue";
  let objectives: string[] = [];
  if (roleplay && scenario) {
    const pending = scenario.objectives.filter((o) => !o.met).map((o) => o.id);
    objectives = objectivesIn(roleplay, msg.text, pending);
    const remaining = pending.filter((id) => !objectives.includes(id));
    const ack = objectives.length ? [ACK[lang]] : [];
    if (!remaining.length || scenario.turnsUsed + 1 >= scenario.maxTurns) {
      nextReply = [...ack, ...roleplay.closing];
      next = "end_scenario";
    } else {
      // Primer elemento: lo que sustituye el «¡Ahora sí!» tras un reintento.
      nextReply = [ack[0] ?? ACK[lang], roleplay.nudges[remaining[0]]];
    }
  }

  if (errors.length) {
    // Si es el mismo error pendiente, conserva su id para que el servidor escale la revelación.
    for (const e of errors) {
      const same = control.pending_errors.find((p) => p.rule_code === e.rule_code);
      if (same) e.id = same.id;
    }
    return base({
      learner_input: {
        understood: true,
        used_native_language: false,
        is_correct: false,
        is_retry_successful: control.awaiting_retry ? false : null,
      },
      feedback: {
        encouragement: script.text.encouragement,
        errors,
        retry_instruction: script.text.retryInstruction,
        reveal_level: control.reveal_policy,
        model_answer: null,
      },
      reply: [script.retry],
      next: "await_retry",
    });
  }

  if (control.awaiting_retry) {
    const fixed = control.pending_errors[0]?.fragment;
    return base({
      learner_input: { understood: true, used_native_language: false, is_correct: true, is_retry_successful: true },
      feedback: {
        encouragement: fixed ? script.text.success(fixed) : script.text.fixedOnly,
        errors: [],
        retry_instruction: null,
        reveal_level: "none",
        model_answer: null,
      },
      reply: roleplay ? nextReply : [script.success, ...nextReply.slice(1)],
      next,
      objectives,
    });
  }

  return base({
    learner_input: { understood: true, used_native_language: false, is_correct: true, is_retry_successful: null },
    feedback: null,
    reply: roleplay && next !== "end_scenario" && !objectives.length ? nextReply.slice(1) : nextReply,
    next,
    objectives,
  });
}

/** Simula el streaming: entrega el turno por partes, como lo haría el modelo. */
export async function* streamDemoTurn(turn: TutorTurn, delayMs = 120): AsyncGenerator<DeepPartial<TutorTurn>> {
  const wait = () => new Promise((r) => setTimeout(r, delayMs));
  if (turn.feedback) {
    yield { learner_input: turn.learner_input, feedback: { encouragement: turn.feedback.encouragement } };
    await wait();
    yield { learner_input: turn.learner_input, feedback: turn.feedback };
    await wait();
  }
  for (let i = 1; i <= turn.reply.length; i++) {
    yield { learner_input: turn.learner_input, feedback: turn.feedback, reply: turn.reply.slice(0, i) };
    await wait();
  }
}
