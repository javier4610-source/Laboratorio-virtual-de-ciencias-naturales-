/**
 * Mazo local (modo sin cuentas): 100 palabras por idioma de A1 a B1, revisadas a mano
 * (15 iniciales + ampliación temática en ./decks).
 * Con Supabase configurado el entrenador usa el banco léxico de la fase 4 en su lugar.
 *
 * AFI amplio sin barras (variantes en-US, fr-FR, es-ES); chino en pinyin numérico
 * (fuente de verdad de los tonos, como en `lexeme_pronunciations.pinyin_numeric`).
 */
import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";
import { numericToMarked, tonesOf } from "@/lib/lexico/pinyin";
import type { WordContent } from "./types";
import { EN_MORE } from "./decks/en";
import { ES_MORE } from "./decks/es";
import { FR_MORE } from "./decks/fr";
import { ZH_MORE } from "./decks/zh";
import type { CompactEntry } from "./decks/mil/parse";

type Tr = Partial<Record<"es" | "en" | "fr", string[]>>;
type ExTr = Partial<Record<"es" | "en" | "fr", string>>;
export interface DemoEntry {
  lemma: string;
  alt?: string;
  pos: string;
  gender?: "masculine" | "feminine";
  phon: string;
  tr: Tr;
  def: string;
  ex: [text: string, phonetic: string, translations: ExTr, target: string];
  level?: CefrLevel;
}

const FR: DemoEntry[] = [
  { lemma: "bonjour", pos: "interjection", phon: "bɔ̃.ʒuʁ", tr: { es: ["hola", "buenos días"], en: ["hello", "good morning"] }, def: "Mot pour saluer quelqu'un pendant la journée.", ex: ["Bonjour, je m'appelle Léa.", "bɔ̃.ʒuʁ ʒə ma.pɛl le.a", { es: "Hola, me llamo Léa.", en: "Hello, my name is Léa." }, "Bonjour"] },
  { lemma: "merci", pos: "interjection", phon: "mɛʁ.si", tr: { es: ["gracias"], en: ["thank you", "thanks"] }, def: "Mot pour remercier.", ex: ["Merci beaucoup pour le café !", "mɛʁ.si bo.ku puʁ lə ka.fe", { es: "¡Muchas gracias por el café!", en: "Thank you very much for the coffee!" }, "Merci"] },
  { lemma: "maison", pos: "noun", gender: "feminine", phon: "mɛ.zɔ̃", tr: { es: ["casa"], en: ["house", "home"] }, def: "Bâtiment où on habite.", ex: ["Notre maison est petite.", "nɔtʁ mɛ.zɔ̃ ɛ pə.tit", { es: "Nuestra casa es pequeña.", en: "Our house is small." }, "maison"] },
  { lemma: "chat", pos: "noun", gender: "masculine", phon: "ʃa", tr: { es: ["gato"], en: ["cat"] }, def: "Petit animal domestique qui fait « miaou ».", ex: ["Le chat dort sur le canapé.", "lə ʃa dɔʁ syʁ lə ka.na.pe", { es: "El gato duerme en el sofá.", en: "The cat is sleeping on the sofa." }, "chat"] },
  { lemma: "eau", pos: "noun", gender: "feminine", phon: "o", tr: { es: ["agua"], en: ["water"] }, def: "Liquide transparent qu'on boit.", ex: ["Je bois de l'eau.", "ʒə bwa də lo", { es: "Bebo agua.", en: "I drink water." }, "eau"] },
  { lemma: "pain", pos: "noun", gender: "masculine", phon: "pɛ̃", tr: { es: ["pan"], en: ["bread"] }, def: "Aliment fait avec de la farine, cuit au four.", ex: ["J'achète du pain à la boulangerie.", "ʒa.ʃɛt dy pɛ̃ a la bu.lɑ̃ʒ.ʁi", { es: "Compro pan en la panadería.", en: "I buy bread at the bakery." }, "pain"] },
  { lemma: "manger", pos: "verb", phon: "mɑ̃.ʒe", tr: { es: ["comer"], en: ["to eat"] }, def: "Prendre de la nourriture.", ex: ["Nous mangeons à midi.", "nu mɑ̃.ʒɔ̃ a mi.di", { es: "Comemos a mediodía.", en: "We eat at noon." }, "mangeons"] },
  { lemma: "parler", pos: "verb", phon: "paʁ.le", tr: { es: ["hablar"], en: ["to speak", "to talk"] }, def: "Dire des mots, communiquer avec la voix.", ex: ["Tu parles français ?", "ty paʁl fʁɑ̃.sɛ", { es: "¿Hablas francés?", en: "Do you speak French?" }, "parles"] },
  { lemma: "aller", pos: "verb", phon: "a.le", tr: { es: ["ir"], en: ["to go"] }, def: "Se déplacer vers un lieu.", ex: ["Je vais à l'école en bus.", "ʒə vɛ a le.kɔl ɑ̃ bys", { es: "Voy a la escuela en autobús.", en: "I go to school by bus." }, "vais"] },
  { lemma: "livre", pos: "noun", gender: "masculine", phon: "livʁ", tr: { es: ["libro"], en: ["book"] }, def: "Ensemble de pages avec un texte, qu'on lit.", ex: ["Le livre est sur la table.", "lə livʁ ɛ syʁ la tabl", { es: "El libro está sobre la mesa.", en: "The book is on the table." }, "livre"] },
  { lemma: "ami", pos: "noun", gender: "masculine", phon: "a.mi", tr: { es: ["amigo"], en: ["friend"] }, def: "Personne qu'on aime bien et qu'on connaît.", ex: ["Paul est mon meilleur ami.", "pɔl ɛ mɔ̃ mɛ.jœʁ a.mi", { es: "Paul es mi mejor amigo.", en: "Paul is my best friend." }, "ami"] },
  { lemma: "grand", pos: "adjective", phon: "ɡʁɑ̃", tr: { es: ["grande", "alto"], en: ["big", "tall"] }, def: "Qui a une taille importante.", ex: ["Mon frère est très grand.", "mɔ̃ fʁɛʁ ɛ tʁɛ ɡʁɑ̃", { es: "Mi hermano es muy alto.", en: "My brother is very tall." }, "grand"] },
  { lemma: "petit", pos: "adjective", phon: "pə.ti", tr: { es: ["pequeño"], en: ["small", "little"] }, def: "Qui a une taille réduite.", ex: ["J'ai un petit jardin.", "ʒe œ̃ pə.ti ʒaʁ.dɛ̃", { es: "Tengo un jardín pequeño.", en: "I have a small garden." }, "petit"] },
  { lemma: "aujourd'hui", pos: "adverb", phon: "o.ʒuʁ.dɥi", tr: { es: ["hoy"], en: ["today"] }, def: "Le jour où nous sommes.", ex: ["Aujourd'hui, il fait beau.", "o.ʒuʁ.dɥi il fɛ bo", { es: "Hoy hace buen tiempo.", en: "The weather is nice today." }, "Aujourd'hui"] },
  { lemma: "voiture", pos: "noun", gender: "feminine", phon: "vwa.tyʁ", tr: { es: ["coche", "carro"], en: ["car"] }, def: "Véhicule à quatre roues avec un moteur.", ex: ["Ma voiture est rouge.", "ma vwa.tyʁ ɛ ʁuʒ", { es: "Mi coche es rojo.", en: "My car is red." }, "voiture"] },
];

const ES: DemoEntry[] = [
  { lemma: "hola", pos: "interjection", phon: "ˈo.la", tr: { en: ["hello", "hi"], fr: ["bonjour", "salut"] }, def: "Palabra para saludar.", ex: ["Hola, ¿cómo estás?", "ˈo.la ˈko.mo esˈtas", { en: "Hi, how are you?", fr: "Salut, comment ça va ?" }, "Hola"] },
  { lemma: "gracias", pos: "interjection", phon: "ˈɡɾa.θjas", tr: { en: ["thank you", "thanks"], fr: ["merci"] }, def: "Palabra para agradecer algo.", ex: ["Muchas gracias por tu ayuda.", "ˈmu.t͡ʃas ˈɡɾa.θjas poɾ tu aˈʝu.ða", { en: "Thank you very much for your help.", fr: "Merci beaucoup pour ton aide." }, "gracias"] },
  { lemma: "casa", pos: "noun", gender: "feminine", phon: "ˈka.sa", tr: { en: ["house", "home"], fr: ["maison"] }, def: "Edificio donde vive una persona o una familia.", ex: ["Mi casa tiene un jardín.", "mi ˈka.sa ˈtje.ne un xaɾˈðin", { en: "My house has a garden.", fr: "Ma maison a un jardin." }, "casa"] },
  { lemma: "perro", pos: "noun", gender: "masculine", phon: "ˈpe.ro", tr: { en: ["dog"], fr: ["chien"] }, def: "Animal doméstico que ladra.", ex: ["El perro juega en el parque.", "el ˈpe.ro ˈxwe.ɣa en el ˈpaɾ.ke", { en: "The dog is playing in the park.", fr: "Le chien joue dans le parc." }, "perro"] },
  { lemma: "agua", pos: "noun", gender: "feminine", phon: "ˈa.ɣwa", tr: { en: ["water"], fr: ["eau"] }, def: "Líquido transparente que bebemos.", ex: ["¿Me das un vaso de agua?", "me ðas un ˈba.so ðe ˈa.ɣwa", { en: "Can you give me a glass of water?", fr: "Tu me donnes un verre d'eau ?" }, "agua"] },
  { lemma: "comer", pos: "verb", phon: "koˈmeɾ", tr: { en: ["to eat"], fr: ["manger"] }, def: "Tomar alimentos.", ex: ["Comemos a las dos.", "koˈme.mos a las ðos", { en: "We eat at two o'clock.", fr: "Nous mangeons à deux heures." }, "Comemos"] },
  { lemma: "hablar", pos: "verb", phon: "aˈβlaɾ", tr: { en: ["to speak", "to talk"], fr: ["parler"] }, def: "Decir palabras para comunicarse.", ex: ["¿Hablas inglés?", "ˈa.βlas inˈɡles", { en: "Do you speak English?", fr: "Tu parles anglais ?" }, "Hablas"] },
  { lemma: "libro", pos: "noun", gender: "masculine", phon: "ˈli.βɾo", tr: { en: ["book"], fr: ["livre"] }, def: "Conjunto de páginas con un texto para leer.", ex: ["Estoy leyendo un libro muy bueno.", "esˈtoi̯ leˈʝen.do un ˈli.βɾo ˈmui̯ ˈβwe.no", { en: "I'm reading a very good book.", fr: "Je lis un très bon livre." }, "libro"] },
  { lemma: "amigo", pos: "noun", gender: "masculine", phon: "aˈmi.ɣo", tr: { en: ["friend"], fr: ["ami"] }, def: "Persona con la que tienes una relación de cariño y confianza.", ex: ["Ana es mi mejor amiga.", "ˈa.na es mi meˈxoɾ aˈmi.ɣa", { en: "Ana is my best friend.", fr: "Ana est ma meilleure amie." }, "amiga"] },
  { lemma: "grande", pos: "adjective", phon: "ˈɡɾan.de", tr: { en: ["big", "large"], fr: ["grand"] }, def: "De tamaño mayor de lo normal.", ex: ["Madrid es una ciudad grande.", "maˈðɾið es ˈu.na θjuˈðað ˈɣɾan.de", { en: "Madrid is a big city.", fr: "Madrid est une grande ville." }, "grande"] },
  { lemma: "pequeño", pos: "adjective", phon: "peˈke.ɲo", tr: { en: ["small", "little"], fr: ["petit"] }, def: "De tamaño menor de lo normal.", ex: ["Tengo un apartamento pequeño.", "ˈteŋ.ɡo un a.paɾ.taˈmen.to peˈke.ɲo", { en: "I have a small apartment.", fr: "J'ai un petit appartement." }, "pequeño"] },
  { lemma: "hoy", pos: "adverb", phon: "oi̯", tr: { en: ["today"], fr: ["aujourd'hui"] }, def: "En el día presente.", ex: ["Hoy hace mucho calor.", "oi̯ ˈa.θe ˈmu.t͡ʃo kaˈloɾ", { en: "It's very hot today.", fr: "Il fait très chaud aujourd'hui." }, "Hoy"] },
  { lemma: "trabajar", pos: "verb", phon: "tɾa.βaˈxaɾ", tr: { en: ["to work"], fr: ["travailler"] }, def: "Realizar una actividad, normalmente a cambio de dinero.", ex: ["Trabajo en un hospital.", "tɾaˈβa.xo en un os.piˈtal", { en: "I work in a hospital.", fr: "Je travaille dans un hôpital." }, "Trabajo"] },
  { lemma: "ciudad", pos: "noun", gender: "feminine", phon: "θjuˈðað", tr: { en: ["city", "town"], fr: ["ville"] }, def: "Población grande con muchos edificios y habitantes.", ex: ["Vivo en una ciudad tranquila.", "ˈbi.βo en ˈu.na θjuˈðað tɾaŋˈki.la", { en: "I live in a quiet city.", fr: "J'habite dans une ville calme." }, "ciudad"] },
  { lemma: "mañana", pos: "adverb", phon: "maˈɲa.na", tr: { en: ["tomorrow"], fr: ["demain"] }, def: "En el día que sigue a hoy.", ex: ["Mañana tengo un examen.", "maˈɲa.na ˈteŋ.ɡo un ekˈsa.men", { en: "I have an exam tomorrow.", fr: "Demain, j'ai un examen." }, "Mañana"] },
];

const EN: DemoEntry[] = [
  { lemma: "hello", pos: "interjection", phon: "həˈloʊ", tr: { es: ["hola"], fr: ["bonjour"] }, def: "A word you say when you meet someone.", ex: ["Hello, nice to meet you!", "həˈloʊ naɪs tə ˈmit ju", { es: "¡Hola, encantado de conocerte!", fr: "Bonjour, enchanté !" }, "Hello"] },
  { lemma: "thank you", pos: "phrase", phon: "ˈθæŋk ju", tr: { es: ["gracias"], fr: ["merci"] }, def: "Words you say when someone helps you or gives you something.", ex: ["Thank you for the flowers.", "ˈθæŋk ju fɚ ðə ˈflaʊ.ɚz", { es: "Gracias por las flores.", fr: "Merci pour les fleurs." }, "Thank you"] },
  { lemma: "house", pos: "noun", phon: "haʊs", tr: { es: ["casa"], fr: ["maison"] }, def: "A building where people live.", ex: ["They live in a big house.", "ðeɪ lɪv ɪn ə bɪɡ haʊs", { es: "Viven en una casa grande.", fr: "Ils habitent dans une grande maison." }, "house"] },
  { lemma: "dog", pos: "noun", phon: "dɔɡ", tr: { es: ["perro"], fr: ["chien"] }, def: "An animal that people keep as a pet; it barks.", ex: ["My dog loves the park.", "maɪ dɔɡ lʌvz ðə pɑɹk", { es: "A mi perro le encanta el parque.", fr: "Mon chien adore le parc." }, "dog"] },
  { lemma: "water", pos: "noun", phon: "ˈwɔ.tɚ", tr: { es: ["agua"], fr: ["eau"] }, def: "The clear liquid that you drink.", ex: ["Can I have some water, please?", "kən aɪ hæv səm ˈwɔ.tɚ pliz", { es: "¿Me das un poco de agua, por favor?", fr: "Je peux avoir de l'eau, s'il te plaît ?" }, "water"] },
  { lemma: "eat", pos: "verb", phon: "it", tr: { es: ["comer"], fr: ["manger"] }, def: "To put food in your mouth and swallow it.", ex: ["We usually eat at seven.", "wi ˈju.ʒu.ə.li it æt ˈsɛv.ən", { es: "Normalmente comemos a las siete.", fr: "Nous mangeons d'habitude à sept heures." }, "eat"] },
  { lemma: "speak", pos: "verb", phon: "spik", tr: { es: ["hablar"], fr: ["parler"] }, def: "To say words; to use a language.", ex: ["Do you speak Spanish?", "du ju spik ˈspæn.ɪʃ", { es: "¿Hablas español?", fr: "Tu parles espagnol ?" }, "speak"] },
  { lemma: "book", pos: "noun", phon: "bʊk", tr: { es: ["libro"], fr: ["livre"] }, def: "A set of printed pages that you read.", ex: ["This book is very interesting.", "ðɪs bʊk ɪz ˈvɛɹ.i ˈɪn.tɹə.stɪŋ", { es: "Este libro es muy interesante.", fr: "Ce livre est très intéressant." }, "book"] },
  { lemma: "friend", pos: "noun", phon: "fɹɛnd", tr: { es: ["amigo", "amiga"], fr: ["ami", "amie"] }, def: "A person you know well and like.", ex: ["She is my best friend.", "ʃi ɪz maɪ bɛst fɹɛnd", { es: "Es mi mejor amiga.", fr: "C'est ma meilleure amie." }, "friend"] },
  { lemma: "big", pos: "adjective", phon: "bɪɡ", tr: { es: ["grande"], fr: ["grand"] }, def: "Large in size.", ex: ["That is a big city.", "ðæt ɪz ə bɪɡ ˈsɪ.ti", { es: "Esa es una ciudad grande.", fr: "C'est une grande ville." }, "big"] },
  { lemma: "small", pos: "adjective", phon: "smɔl", tr: { es: ["pequeño"], fr: ["petit"] }, def: "Little in size.", ex: ["I have a small car.", "aɪ hæv ə smɔl kɑɹ", { es: "Tengo un coche pequeño.", fr: "J'ai une petite voiture." }, "small"] },
  { lemma: "today", pos: "adverb", phon: "təˈdeɪ", tr: { es: ["hoy"], fr: ["aujourd'hui"] }, def: "On this day.", ex: ["It is sunny today.", "ɪt ɪz ˈsʌn.i təˈdeɪ", { es: "Hoy hace sol.", fr: "Il fait beau aujourd'hui." }, "today"] },
  { lemma: "work", pos: "verb", phon: "wɝk", tr: { es: ["trabajar"], fr: ["travailler"] }, def: "To do a job, usually for money.", ex: ["I work in an office.", "aɪ wɝk ɪn ən ˈɔ.fɪs", { es: "Trabajo en una oficina.", fr: "Je travaille dans un bureau." }, "work"] },
  { lemma: "city", pos: "noun", phon: "ˈsɪ.ti", tr: { es: ["ciudad"], fr: ["ville"] }, def: "A large town where many people live.", ex: ["London is a very old city.", "ˈlʌn.dən ɪz ə ˈvɛɹ.i oʊld ˈsɪ.ti", { es: "Londres es una ciudad muy antigua.", fr: "Londres est une très vieille ville." }, "city"] },
  { lemma: "tomorrow", pos: "adverb", phon: "təˈmɑ.ɹoʊ", tr: { es: ["mañana"], fr: ["demain"] }, def: "On the day after today.", ex: ["See you tomorrow!", "si ju təˈmɑ.ɹoʊ", { es: "¡Hasta mañana!", fr: "À demain !" }, "tomorrow"] },
];

const ZH: DemoEntry[] = [
  { lemma: "你好", pos: "phrase", phon: "ni3 hao3", tr: { es: ["hola"], en: ["hello"] }, def: "见面时打招呼的话。", ex: ["你好，我叫李明。", "Nǐ hǎo, wǒ jiào Lǐ Míng.", { es: "Hola, me llamo Li Ming.", en: "Hello, my name is Li Ming." }, "你好"] },
  { lemma: "谢谢", alt: "謝謝", pos: "verb", phon: "xie4 xie5", tr: { es: ["gracias"], en: ["thank you", "thanks"] }, def: "表示感谢的话。", ex: ["谢谢你的帮助！", "Xièxie nǐ de bāngzhù!", { es: "¡Gracias por tu ayuda!", en: "Thank you for your help!" }, "谢谢"] },
  { lemma: "家", pos: "noun", phon: "jia1", tr: { es: ["casa", "hogar", "familia"], en: ["home", "family"] }, def: "一家人住的地方。", ex: ["我家有四口人。", "Wǒ jiā yǒu sì kǒu rén.", { es: "En mi familia somos cuatro.", en: "There are four people in my family." }, "家"] },
  { lemma: "狗", pos: "noun", phon: "gou3", tr: { es: ["perro"], en: ["dog"] }, def: "一种常见的动物，会汪汪叫。", ex: ["我有一只小狗。", "Wǒ yǒu yì zhī xiǎo gǒu.", { es: "Tengo un perrito.", en: "I have a little dog." }, "狗"] },
  { lemma: "水", pos: "noun", phon: "shui3", tr: { es: ["agua"], en: ["water"] }, def: "人每天要喝的透明液体。", ex: ["我想喝水。", "Wǒ xiǎng hē shuǐ.", { es: "Quiero beber agua.", en: "I want to drink water." }, "水"] },
  { lemma: "吃", pos: "verb", phon: "chi1", tr: { es: ["comer"], en: ["to eat"] }, def: "把食物放进嘴里。", ex: ["我们去吃饭吧。", "Wǒmen qù chī fàn ba.", { es: "Vamos a comer.", en: "Let's go and eat." }, "吃"] },
  { lemma: "说", alt: "說", pos: "verb", phon: "shuo1", tr: { es: ["hablar", "decir"], en: ["to speak", "to say"] }, def: "用语言表达意思。", ex: ["你会说中文吗？", "Nǐ huì shuō Zhōngwén ma?", { es: "¿Sabes hablar chino?", en: "Can you speak Chinese?" }, "说"] },
  { lemma: "书", alt: "書", pos: "noun", phon: "shu1", tr: { es: ["libro"], en: ["book"] }, def: "有很多页、可以读的东西。", ex: ["这本书很有意思。", "Zhè běn shū hěn yǒu yìsi.", { es: "Este libro es muy interesante.", en: "This book is very interesting." }, "书"] },
  { lemma: "朋友", pos: "noun", phon: "peng2 you5", tr: { es: ["amigo"], en: ["friend"] }, def: "关系很好、互相信任的人。", ex: ["他是我的好朋友。", "Tā shì wǒ de hǎo péngyou.", { es: "Él es mi buen amigo.", en: "He is my good friend." }, "朋友"] },
  { lemma: "大", pos: "adjective", phon: "da4", tr: { es: ["grande"], en: ["big"] }, def: "体积、面积等超过一般。", ex: ["北京很大。", "Běijīng hěn dà.", { es: "Pekín es muy grande.", en: "Beijing is very big." }, "大"] },
  { lemma: "小", pos: "adjective", phon: "xiao3", tr: { es: ["pequeño"], en: ["small", "little"] }, def: "体积、面积等不如一般。", ex: ["我的房间很小。", "Wǒ de fángjiān hěn xiǎo.", { es: "Mi habitación es muy pequeña.", en: "My room is very small." }, "小"] },
  { lemma: "今天", pos: "noun", phon: "jin1 tian1", tr: { es: ["hoy"], en: ["today"] }, def: "说话的这一天。", ex: ["今天天气很好。", "Jīntiān tiānqì hěn hǎo.", { es: "Hoy hace muy buen tiempo.", en: "The weather is very nice today." }, "今天"] },
  { lemma: "工作", pos: "verb", phon: "gong1 zuo4", tr: { es: ["trabajar", "trabajo"], en: ["to work", "job"] }, def: "做事情，一般可以拿到钱。", ex: ["我在医院工作。", "Wǒ zài yīyuàn gōngzuò.", { es: "Trabajo en un hospital.", en: "I work in a hospital." }, "工作"] },
  { lemma: "学习", alt: "學習", pos: "verb", phon: "xue2 xi2", tr: { es: ["estudiar", "aprender"], en: ["to study", "to learn"] }, def: "读书，学新的知识。", ex: ["我每天学习汉语。", "Wǒ měitiān xuéxí Hànyǔ.", { es: "Estudio chino todos los días.", en: "I study Chinese every day." }, "学习"] },
  { lemma: "茶", pos: "noun", phon: "cha2", tr: { es: ["té"], en: ["tea"] }, def: "用茶叶做的饮料。", ex: ["我喜欢喝绿茶。", "Wǒ xǐhuan hē lǜchá.", { es: "Me gusta beber té verde.", en: "I like drinking green tea." }, "茶"] },
];

// Las ampliaciones van DETRÁS de las 15 palabras iniciales: los identificadores (por posición)
// no cambian y el progreso guardado en el navegador se conserva.
const DECKS: Record<TargetLanguage, DemoEntry[]> = {
  fr: [...FR, ...FR_MORE],
  es: [...ES, ...ES_MORE],
  en: [...EN, ...EN_MORE],
  zh: [...ZH, ...ZH_MORE],
};

/** Traducciones en el idioma de explicación; si el mazo no lo tiene, español o inglés. */
function pick<T>(map: Partial<Record<string, T>>, explainIn: string): T | undefined {
  return map[explainIn] ?? map.es ?? map.en ?? map.fr;
}

/** Ampliación grande ya cargada (ver decks/mil), por idioma. */
const BIG: Partial<Record<TargetLanguage, CompactEntry[]>> = {};
let bigLoader: ((language: TargetLanguage) => Promise<CompactEntry[]>) | null = null;

/** Carga (una sola vez) la ampliación grande del idioma: las palabras van DETRÁS del mazo base. */
export async function ensureBigDeck(language: TargetLanguage): Promise<number> {
  if (!BIG[language]) {
    bigLoader ??= (await import("./decks/mil")).loadBigDeck;
    BIG[language] = await bigLoader(language);
  }
  return BIG[language]!.length;
}

/** Solo para pruebas y scripts: registra la ampliación sin importación dinámica. */
export function registerBigDeck(language: TargetLanguage, entries: CompactEntry[]) {
  BIG[language] = entries;
}

export function demoWords(language: TargetLanguage, explainIn: string): WordContent[] {
  const zh = language === "zh";
  const base: WordContent[] = DECKS[language].map((e, i) => ({
    senseId: `demo-${language}-${String(i + 1).padStart(2, "0")}`,
    language,
    lemma: e.lemma,
    lemmaAlt: e.alt ?? null,
    pos: e.pos,
    gender: e.gender ?? null,
    level: e.level ?? "A1",
    phonetic: zh ? numericToMarked(e.phon) : e.phon,
    tones: zh ? tonesOf(e.phon) : null,
    translations: pick(e.tr, explainIn) ?? [],
    definition: e.def,
    example: { text: e.ex[0], phonetic: e.ex[1], translation: pick(e.ex[2], explainIn) ?? "", target: e.ex[3] },
  }));
  const big: WordContent[] = (BIG[language] ?? []).map((e, i) => ({
    senseId: `demo-${language}-${String(DECKS[language].length + i + 1).padStart(2, "0")}`,
    language,
    lemma: e.lemma,
    lemmaAlt: null,
    pos: e.pos,
    gender: e.gender ?? null,
    level: e.level,
    phonetic: zh ? numericToMarked(e.phon) : e.phon,
    tones: zh ? tonesOf(e.phon) : null,
    translations: pick(e.tr, explainIn) ?? [],
    definition: null,
    example: null,
    emoji: e.emoji ?? null,
    wave: e.wave ?? null,
  }));
  return [...base, ...big];
}

export const DEMO_DECK_SIZE = 100;
