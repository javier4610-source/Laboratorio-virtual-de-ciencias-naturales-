/**
 * Guion del modo DEMOSTRACIÓN para los escenarios de roleplay: lo que dice Lía en su
 * papel (apertura, una frase para provocar cada objetivo y el cierre) y las pistas con
 * las que se reconoce, sin IA, que el estudiante cumplió un objetivo.
 *
 * Con la tutora IA no se usa: Claude interpreta el papel y decide los objetivos.
 * Traducciones en el idioma de explicación del guion de demostración (inglés para
 * quien estudia español; español en los demás).
 */
import type { TargetLanguage, Utterance } from "@/lib/tutor/schema";
import { toneOfSyllable } from "@/lib/tutor/validate";

export interface RoleplayDemo {
  opening: Utterance[];
  nudges: Record<string, Utterance>;
  closing: Utterance[];
  cues: Record<string, RegExp>;
}

const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*|[^\s\p{L}\p{N}]/gu;
const IS_WORD = /[\p{L}\p{N}]/u;

/**
 * Frase con sus tokens.
 * - Alfabéticos: `phonetic` es una transcripción AFI por palabra, separadas por espacios.
 * - Chino: `text` lleva las palabras separadas por espacios y `phonetic` el pinyin de cada
 *   palabra separado por «|» (sílabas con espacios).
 */
export function line(lang: TargetLanguage, text: string, phonetic: string, translation: string): Utterance {
  if (lang === "zh") {
    const words = text.split(/\s+/).filter(Boolean);
    const phon = phonetic.split("|").map((p) => p.trim());
    let k = 0;
    const tokens = words.map((surface) => {
      if (!IS_WORD.test(surface)) return { surface, phonetic: "", tones: null, lemma: null, gloss: "", is_punctuation: true };
      const p = phon[k++];
      if (p === undefined) throw new Error(`Falta el pinyin de «${surface}» en «${text}»`);
      return { surface, phonetic: p, tones: p.split(/\s+/).map(toneOfSyllable), lemma: surface, gloss: "", is_punctuation: false };
    });
    if (k !== phon.length) throw new Error(`Sobra pinyin en «${text}»`);
    return { text: words.join(""), text_alt_script: null, translation, phonetic: phon.join(" "), tokens };
  }
  const words = text.match(WORD) ?? [];
  const phon = phonetic.split(/\s+/).filter(Boolean);
  let k = 0;
  const tokens = words.map((surface) => {
    if (!IS_WORD.test(surface)) return { surface, phonetic: "", tones: null, lemma: null, gloss: "", is_punctuation: true };
    const p = phon[k++];
    if (p === undefined) throw new Error(`Falta la transcripción de «${surface}» en «${text}»`);
    return { surface, phonetic: p, tones: null, lemma: surface.toLowerCase(), gloss: "", is_punctuation: false };
  });
  if (k !== phon.length) throw new Error(`Sobra transcripción en «${text}»`);
  return { text, text_alt_script: null, translation, phonetic: phon.join(" "), tokens };
}

const fr = (text: string, ph: string, tr: string) => line("fr", text, ph, tr);
const en = (text: string, ph: string, tr: string) => line("en", text, ph, tr);
const es = (text: string, ph: string, tr: string) => line("es", text, ph, tr);
const zh = (text: string, ph: string, tr: string) => line("zh", text, ph, tr);

/** Breve acuse de recibo cuando el estudiante cumple un objetivo. */
export const ACK: Record<TargetLanguage, Utterance> = {
  fr: fr("D'accord !", "da.kɔʁ", "¡De acuerdo!"),
  en: en("Sure!", "ʃʊr", "¡Claro!"),
  es: es("¡Muy bien!", "mwi bjen", "Very good!"),
  zh: zh("好 的 ！", "hǎo|de", "¡De acuerdo!"),
};

export const ROLEPLAY_DEMO: Record<string, Record<TargetLanguage, RoleplayDemo>> = {
  cafeteria: {
    fr: {
      opening: [fr("Bonjour et bienvenue !", "bɔ̃.ʒuʁ e bjɛ̃v.ny", "¡Hola y bienvenido!")],
      nudges: {
        saludar: fr("Bonjour ! Je peux vous aider ?", "bɔ̃.ʒuʁ ʒə pø vu e.de", "¡Hola! ¿Puedo ayudarle?"),
        pedir: fr("Qu'est-ce que vous désirez ?", "kɛs kə vu de.zi.ʁe", "¿Qué desea?"),
        pagar: fr("Voilà votre café. Autre chose ?", "vwa.la vɔtʁ ka.fe otʁ ʃoz", "Aquí tiene su café. ¿Algo más?"),
      },
      closing: [
        fr("Ça fait deux euros cinquante.", "sa fɛ dø zø.ʁo sɛ̃.kɑ̃t", "Son dos euros con cincuenta."),
        fr("Merci et bonne journée !", "mɛʁ.si e bɔn ʒuʁ.ne", "¡Gracias y buen día!"),
      ],
      cues: {
        saludar: /(bonjour|salut|bonsoir)/i,
        pedir: /(voudrais|je prends|un café|un thé|un croissant|un jus|s'il vous pla[iî]t)/i,
        pagar: /(combien|addition|payer|carte|ça fait)/i,
      },
    },
    en: {
      opening: [en("Hi, welcome to the café!", "haɪ ˈwɛl.kəm tə ðə kæˈfeɪ", "¡Hola, bienvenido a la cafetería!")],
      nudges: {
        saludar: en("Hello! Can I help you?", "həˈloʊ kən aɪ hɛlp ju", "¡Hola! ¿Puedo ayudarle?"),
        pedir: en("What can I get you?", "wʌt kən aɪ ɡɛt ju", "¿Qué le pongo?"),
        pagar: en("Here's your coffee. Anything else?", "hɪrz jɔr ˈkɔ.fi ˈɛn.i.θɪŋ ɛls", "Aquí tiene su café. ¿Algo más?"),
      },
      closing: [
        en("That's three fifty.", "ðæts θri ˈfɪf.ti", "Son tres cincuenta."),
        en("Thank you, have a nice day!", "θæŋk ju hæv ə naɪs deɪ", "¡Gracias, que tenga un buen día!"),
      ],
      cues: {
        saludar: /\b(hello|hi|hey|good (morning|afternoon|evening))\b/i,
        pedir: /\b(i'?d like|i'll have|can i (have|get)|coffee|tea|juice|croissant|please)\b/i,
        pagar: /\b(how much|bill|check|pay|card|cash)\b/i,
      },
    },
    es: {
      opening: [es("¡Hola, bienvenido a la cafetería!", "ˈo.la bjem.beˈni.ðo a la ka.fe.teˈɾi.a", "Hi, welcome to the café!")],
      nudges: {
        saludar: es("¡Buenos días! ¿Qué tal?", "ˈbwe.nos ˈdi.as ke tal", "Good morning! How are you?"),
        pedir: es("¿Qué le pongo?", "ke le ˈpoŋ.ɡo", "What can I get you?"),
        pagar: es("Aquí tiene su café. ¿Algo más?", "aˈki ˈtje.ne su kaˈfe ˈal.ɣo mas", "Here's your coffee. Anything else?"),
      },
      closing: [
        es("Son dos euros con cincuenta.", "son dos ˈew.ɾos kon θinˈkwen.ta", "That's two euros fifty."),
        es("¡Gracias y que tenga un buen día!", "ˈɡɾa.θjas i ke ˈten.ɡa um bwen ˈdi.a", "Thank you and have a nice day!"),
      ],
      cues: {
        saludar: /(hola|buen[oa]s (d[ií]as|tardes|noches))/i,
        pedir: /(quer[ií]a|quiero|me pone|p[oó]ngame|un caf[eé]|un t[eé]|zumo|cruas[aá]n|por favor)/i,
        pagar: /(cu[aá]nto|la cuenta|pagar|tarjeta)/i,
      },
    },
    zh: {
      opening: [zh("你好 ， 欢迎 光临 ！", "nǐ hǎo|huān yíng|guāng lín", "¡Hola, bienvenido!")],
      nudges: {
        saludar: zh("你好 ！ 请 进 。", "nǐ hǎo|qǐng|jìn", "¡Hola! Pase."),
        pedir: zh("你 想 喝 什么 ？", "nǐ|xiǎng|hē|shén me", "¿Qué quiere beber?"),
        pagar: zh("这 是 你 的 咖啡 。 还 要 别的 吗 ？", "zhè|shì|nǐ|de|kā fēi|hái|yào|bié de|ma", "Aquí tiene su café. ¿Algo más?"),
      },
      closing: [
        zh("一共 二十五 块 。", "yí gòng|èr shí wǔ|kuài", "Son veinticinco yuanes en total."),
        zh("谢谢 ， 再见 ！", "xiè xie|zài jiàn", "¡Gracias, adiós!"),
      ],
      cues: {
        saludar: /(你好|您好|早上好)/,
        pedir: /(我要|我想|咖啡|茶|果汁|喝)/,
        pagar: /(多少钱|买单|结账|付)/,
      },
    },
  },

  hotel: {
    fr: {
      opening: [fr("Bonsoir, bienvenue à l'hôtel !", "bɔ̃.swaʁ bjɛ̃v.ny a lo.tɛl", "¡Buenas noches, bienvenido al hotel!")],
      nudges: {
        reserva: fr("Vous avez une réservation ?", "vu za.ve yn ʁe.zɛʁ.va.sjɔ̃", "¿Tiene una reserva?"),
        noches: fr("Très bien. Pour combien de nuits ?", "tʁɛ bjɛ̃ puʁ kɔ̃.bjɛ̃ də nɥi", "Muy bien. ¿Para cuántas noches?"),
        desayuno: fr("Parfait. Vous avez des questions ?", "paʁ.fɛ vu za.ve de kɛs.tjɔ̃", "Perfecto. ¿Tiene alguna pregunta?"),
      },
      closing: [
        fr("Le petit-déjeuner est servi de sept heures à dix heures.", "lə pə.ti.de.ʒœ.ne ɛ sɛʁ.vi də sɛt œʁ a di zœʁ", "El desayuno se sirve de siete a diez."),
        fr("Voici votre clé, bon séjour !", "vwa.si vɔtʁ kle bɔ̃ se.ʒuʁ", "Aquí tiene su llave, ¡buena estancia!"),
      ],
      cues: {
        reserva: /(r[ée]servation|r[ée]serv[ée]|au nom de|je m'appelle)/i,
        noches: /(nuit|semaine)/i,
        desayuno: /(petit[- ]d[ée]jeuner|d[ée]jeuner)/i,
      },
    },
    en: {
      opening: [en("Good evening, welcome to the hotel!", "ɡʊd ˈiv.nɪŋ ˈwɛl.kəm tə ðə hoʊˈtɛl", "¡Buenas noches, bienvenido al hotel!")],
      nudges: {
        reserva: en("Do you have a reservation?", "du ju hæv ə ˌrɛz.ərˈveɪ.ʃən", "¿Tiene una reserva?"),
        noches: en("Great. How many nights are you staying?", "ɡreɪt haʊ ˈmɛn.i naɪts ɑr ju ˈsteɪ.ɪŋ", "Estupendo. ¿Cuántas noches se queda?"),
        desayuno: en("Perfect. Do you have any questions?", "ˈpɜr.fɪkt du ju hæv ˈɛn.i ˈkwɛs.tʃənz", "Perfecto. ¿Tiene alguna pregunta?"),
      },
      closing: [
        en("Breakfast is from seven to ten.", "ˈbrɛk.fəst ɪz frʌm ˈsɛv.ən tə tɛn", "El desayuno es de siete a diez."),
        en("Here's your key, enjoy your stay!", "hɪrz jɔr ki ɪnˈdʒɔɪ jɔr steɪ", "Aquí tiene su llave, ¡disfrute de su estancia!"),
      ],
      cues: {
        reserva: /\b(reservation|booking|booked|reserved|under the name|my name is)\b/i,
        noches: /\b(nights?|week)\b/i,
        desayuno: /\bbreakfast\b/i,
      },
    },
    es: {
      opening: [es("Buenas tardes, ¡bienvenido al hotel!", "ˈbwe.nas ˈtaɾ.ðes bjem.beˈni.ðo al oˈtel", "Good afternoon, welcome to the hotel!")],
      nudges: {
        reserva: es("¿Tiene usted una reserva?", "ˈtje.ne usˈteð ˈu.na reˈseɾ.βa", "Do you have a reservation?"),
        noches: es("Muy bien. ¿Cuántas noches se queda?", "mwi bjen ˈkwan.tas ˈno.tʃes se ˈke.ða", "Very good. How many nights are you staying?"),
        desayuno: es("Perfecto. ¿Tiene alguna pregunta?", "peɾˈfek.to ˈtje.ne alˈɣu.na pɾeˈɣun.ta", "Perfect. Do you have any questions?"),
      },
      closing: [
        es("El desayuno es de siete a diez.", "el de.saˈʝu.no es de ˈsje.te a djeθ", "Breakfast is from seven to ten."),
        es("Aquí tiene su llave, ¡buena estancia!", "aˈki ˈtje.ne su ˈʝa.βe ˈbwe.na esˈtan.θja", "Here's your key, enjoy your stay!"),
      ],
      cues: {
        reserva: /(reserva|a nombre de|me llamo)/i,
        noches: /(noches?|semana)/i,
        desayuno: /desayuno/i,
      },
    },
    zh: {
      opening: [zh("晚上 好 ， 欢迎 来到 我们 酒店 ！", "wǎn shang|hǎo|huān yíng|lái dào|wǒ men|jiǔ diàn", "¡Buenas noches, bienvenido a nuestro hotel!")],
      nudges: {
        reserva: zh("你 有 预订 吗 ？", "nǐ|yǒu|yù dìng|ma", "¿Tiene reserva?"),
        noches: zh("好 的 。 你 住 几 个 晚上 ？", "hǎo|de|nǐ|zhù|jǐ|ge|wǎn shang", "De acuerdo. ¿Cuántas noches se queda?"),
        desayuno: zh("没 问题 。 你 还 有 什么 问题 吗 ？", "méi|wèn tí|nǐ|hái|yǒu|shén me|wèn tí|ma", "Sin problema. ¿Tiene alguna otra pregunta?"),
      },
      closing: [
        zh("早饭 是 七 点 到 十 点 。", "zǎo fàn|shì|qī|diǎn|dào|shí|diǎn", "El desayuno es de siete a diez."),
        zh("这 是 你 的 房卡 ， 祝 你 愉快 ！", "zhè|shì|nǐ|de|fáng kǎ|zhù|nǐ|yú kuài", "Aquí tiene su tarjeta, ¡que lo disfrute!"),
      ],
      cues: {
        reserva: /(预订|预定|订了|我叫)/,
        noches: /(晚上|天|晚)/,
        desayuno: /(早饭|早餐)/,
      },
    },
  },

  entrevista: {
    fr: {
      opening: [
        fr("Bonjour, asseyez-vous.", "bɔ̃.ʒuʁ a.se.je.vu", "Buenos días, siéntese."),
        fr("Présentez-vous, s'il vous plaît.", "pʁe.zɑ̃.te.vu sil vu plɛ", "Preséntese, por favor."),
      ],
      nudges: {
        presentarse: fr("Parlez-moi un peu de vous.", "paʁ.le.mwa œ̃ pø də vu", "Hábleme un poco de usted."),
        experiencia: fr("Quelle est votre expérience professionnelle ?", "kɛl ɛ vɔtʁ ɛk.spe.ʁjɑ̃s pʁɔ.fɛ.sjɔ.nɛl", "¿Cuál es su experiencia profesional?"),
        preguntar: fr("Très intéressant. Vous avez des questions sur le poste ?", "tʁɛ ɛ̃.te.ʁɛ.sɑ̃ vu za.ve de kɛs.tjɔ̃ syʁ lə pɔst", "Muy interesante. ¿Tiene preguntas sobre el puesto?"),
      },
      closing: [fr("Merci beaucoup. Nous vous appellerons la semaine prochaine.", "mɛʁ.si bo.ku nu vu za.pɛl.ʁɔ̃ la sə.mɛn pʁɔ.ʃɛn", "Muchas gracias. Le llamaremos la semana que viene.")],
      cues: {
        presentarse: /(je m'appelle|je suis|je travaille)/i,
        experiencia: /(j'ai travaill|exp[ée]rience|depuis|ans dans|j'ai été)/i,
        preguntar: /(\?|quel|quand|combien|est-ce que)/i,
      },
    },
    en: {
      opening: [
        en("Good morning, please have a seat.", "ɡʊd ˈmɔr.nɪŋ pliz hæv ə sit", "Buenos días, siéntese, por favor."),
        en("Tell me about yourself.", "tɛl mi əˈbaʊt jɔrˈsɛlf", "Hábleme de usted."),
      ],
      nudges: {
        presentarse: en("Could you introduce yourself?", "kʊd ju ˌɪn.trəˈdus jɔrˈsɛlf", "¿Podría presentarse?"),
        experiencia: en("What is your work experience?", "wʌt ɪz jɔr wɜrk ɪkˈspɪr.i.əns", "¿Cuál es su experiencia laboral?"),
        preguntar: en("Very interesting. Do you have any questions about the job?", "ˈvɛr.i ˈɪn.trə.stɪŋ du ju hæv ˈɛn.i ˈkwɛs.tʃənz əˈbaʊt ðə dʒɑb", "Muy interesante. ¿Tiene preguntas sobre el puesto?"),
      },
      closing: [en("Thank you very much. We will call you next week.", "θæŋk ju ˈvɛr.i mʌtʃ wi wɪl kɔl ju nɛkst wik", "Muchas gracias. Le llamaremos la semana que viene.")],
      cues: {
        presentarse: /\b(my name is|i'm|i am|i work)\b/i,
        experiencia: /\b(worked|experience|years|i have been|i've been)\b/i,
        preguntar: /\?|\b(what|when|how|which)\b/i,
      },
    },
    es: {
      opening: [
        es("Buenos días, siéntese, por favor.", "ˈbwe.nos ˈdi.as ˈsjen.te.se poɾ faˈβoɾ", "Good morning, please sit down."),
        es("Hábleme de usted.", "ˈa.βle.me de usˈteð", "Tell me about yourself."),
      ],
      nudges: {
        presentarse: es("¿Puede presentarse?", "ˈpwe.ðe pɾe.senˈtaɾ.se", "Could you introduce yourself?"),
        experiencia: es("¿Qué experiencia profesional tiene?", "ke eks.peˈɾjen.θja pɾo.fe.sjoˈnal ˈtje.ne", "What professional experience do you have?"),
        preguntar: es("Muy interesante. ¿Tiene alguna pregunta sobre el puesto?", "mwi in.te.ɾeˈsan.te ˈtje.ne alˈɣu.na pɾeˈɣun.ta ˈso.βɾe el ˈpwes.to", "Very interesting. Do you have any questions about the job?"),
      },
      closing: [es("Muchas gracias. Le llamaremos la semana que viene.", "ˈmu.tʃas ˈɡɾa.θjas le ʝa.maˈɾe.mos la seˈma.na ke ˈbje.ne", "Thank you very much. We will call you next week.")],
      cues: {
        presentarse: /(me llamo|soy|trabajo)/i,
        experiencia: /(he trabajado|trabaj[eé]|experiencia|a[nñ]os)/i,
        preguntar: /(\?|qu[eé] |cu[aá]ndo|cu[aá]l|c[oó]mo)/i,
      },
    },
    zh: {
      opening: [zh("你好 ， 请 坐 。 请 介绍 一下 你 自己 。", "nǐ hǎo|qǐng|zuò|qǐng|jiè shào|yí xià|nǐ|zì jǐ", "Hola, siéntese. Preséntese, por favor.")],
      nudges: {
        presentarse: zh("你 能 介绍 一下 自己 吗 ？", "nǐ|néng|jiè shào|yí xià|zì jǐ|ma", "¿Puede presentarse?"),
        experiencia: zh("你 有 什么 工作 经验 ？", "nǐ|yǒu|shén me|gōng zuò|jīng yàn", "¿Qué experiencia laboral tiene?"),
        preguntar: zh("很 好 。 你 对 这个 工作 有 什么 问题 吗 ？", "hěn|hǎo|nǐ|duì|zhè ge|gōng zuò|yǒu|shén me|wèn tí|ma", "Muy bien. ¿Tiene alguna pregunta sobre el trabajo?"),
      },
      closing: [zh("谢谢 你 。 我们 下 个 星期 给 你 打 电话 。", "xiè xie|nǐ|wǒ men|xià|ge|xīng qī|gěi|nǐ|dǎ|diàn huà", "Gracias. Le llamaremos la semana que viene.")],
      cues: {
        presentarse: /(我叫|我是|我在)/,
        experiencia: /(工作了|经验|年)/,
        preguntar: /(？|\?|吗|什么|几|怎么)/,
      },
    },
  },
};

/** Objetivos que la frase del estudiante cumple (solo entre los que faltan). */
export function objectivesIn(demo: RoleplayDemo, text: string, pending: string[]): string[] {
  return pending.filter((id) => demo.cues[id]?.test(text));
}
