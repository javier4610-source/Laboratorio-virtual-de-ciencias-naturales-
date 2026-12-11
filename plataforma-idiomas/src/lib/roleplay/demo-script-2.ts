/**
 * Guion de demostración de las escenas añadidas en la segunda tanda
 * (estación, restaurante, farmacia y reclamación). Mismo formato que demo-script.ts.
 */
import type { TargetLanguage } from "@/lib/tutor/schema";
import type { RoleplayDemo } from "./demo-script";
import { line } from "./line";

const fr = (text: string, ph: string, tr: string) => line("fr", text, ph, tr);
const en = (text: string, ph: string, tr: string) => line("en", text, ph, tr);
const es = (text: string, ph: string, tr: string) => line("es", text, ph, tr);
const zh = (text: string, ph: string, tr: string) => line("zh", text, ph, tr);

export const ROLEPLAY_DEMO_2: Record<string, Record<TargetLanguage, RoleplayDemo>> = {
  estacion: {
    fr: {
      opening: [fr("Bonjour, guichet de la gare !", "bɔ̃.ʒuʁ ɡi.ʃɛ də la ɡaʁ", "¡Hola, taquilla de la estación!")],
      nudges: {
        billete: fr("Où voulez-vous aller ?", "u vu.le.vu a.le", "¿Adónde quiere ir?"),
        hora: fr("Voilà votre billet. Autre chose ?", "vwa.la vɔtʁ bi.jɛ otʁ ʃoz", "Aquí tiene su billete. ¿Algo más?"),
        anden: fr("Vous avez d'autres questions ?", "vu za.ve do.tʁə kɛs.tjɔ̃", "¿Tiene otras preguntas?"),
      },
      closing: [
        fr("Le train part à dix heures, quai numéro trois.", "lə tʁɛ̃ paʁ a di zœʁ kɛ ny.me.ʁo tʁwa", "El tren sale a las diez, andén número tres."),
        fr("Bon voyage !", "bɔ̃ vwa.jaʒ", "¡Buen viaje!"),
      ],
      cues: {
        billete: /(billet|aller[- ]retour|aller simple)/i,
        hora: /(heure|horaire|\bpart\b)/i,
        anden: /(quai|voie)/i,
      },
    },
    en: {
      opening: [en("Good morning, ticket office!", "ɡʊd ˈmɔr.nɪŋ ˈtɪk.ɪt ˈɔ.fɪs", "¡Buenos días, taquilla!")],
      nudges: {
        billete: en("Where would you like to go?", "wɛr wʊd ju laɪk tə ɡoʊ", "¿Adónde quiere ir?"),
        hora: en("Here's your ticket. Anything else?", "hɪrz jɔr ˈtɪk.ɪt ˈɛn.i.θɪŋ ɛls", "Aquí tiene su billete. ¿Algo más?"),
        anden: en("Do you need anything else?", "du ju nid ˈɛn.i.θɪŋ ɛls", "¿Necesita algo más?"),
      },
      closing: [
        en("The train leaves at ten, from platform three.", "ðə treɪn livz æt tɛn frʌm ˈplæt.fɔrm θri", "El tren sale a las diez, del andén tres."),
        en("Have a good trip!", "hæv ə ɡʊd trɪp", "¡Buen viaje!"),
      ],
      cues: {
        billete: /\b(ticket|single|return|round[- ]trip)\b/i,
        hora: /\b(what time|when|leaves?|departs?)\b/i,
        anden: /\b(platform|track)\b/i,
      },
    },
    es: {
      opening: [es("¡Buenos días, taquilla de la estación!", "ˈbwe.nos ˈdi.as taˈki.ʝa de la es.taˈθjon", "Good morning, station ticket office!")],
      nudges: {
        billete: es("¿Adónde quiere ir?", "aˈðon.de ˈkje.ɾe iɾ", "Where would you like to go?"),
        hora: es("Aquí tiene su billete. ¿Algo más?", "aˈki ˈtje.ne su biˈʝe.te ˈal.ɣo mas", "Here's your ticket. Anything else?"),
        anden: es("¿Necesita algo más?", "ne.θeˈsi.ta ˈal.ɣo mas", "Do you need anything else?"),
      },
      closing: [
        es("El tren sale a las diez del andén tres.", "el tɾen ˈsa.le a las djeθ del anˈden tɾes", "The train leaves at ten from platform three."),
        es("¡Buen viaje!", "bwem ˈbja.xe", "Have a good trip!"),
      ],
      cues: {
        billete: /(billete|ida y vuelta|pasaje)/i,
        hora: /(qu[eé] hora|cu[aá]ndo|sale|horario)/i,
        anden: /(and[eé]n|v[ií]a)/i,
      },
    },
    zh: {
      opening: [zh("你好 ， 这里 是 售票处 。", "nǐ hǎo|zhè lǐ|shì|shòu piào chù", "Hola, esto es la taquilla.")],
      nudges: {
        billete: zh("你 要 去 哪里 ？", "nǐ|yào|qù|nǎ lǐ", "¿Adónde quiere ir?"),
        hora: zh("这 是 你 的 票 。 还 有 别的 问题 吗 ？", "zhè|shì|nǐ|de|piào|hái|yǒu|bié de|wèn tí|ma", "Aquí tiene su billete. ¿Alguna otra pregunta?"),
        anden: zh("还 有 什么 问题 吗 ？", "hái|yǒu|shén me|wèn tí|ma", "¿Tiene alguna otra pregunta?"),
      },
      closing: [
        zh("火车 十 点 开 ， 在 三 号 站台 。", "huǒ chē|shí|diǎn|kāi|zài|sān|hào|zhàn tái", "El tren sale a las diez, en el andén tres."),
        zh("一路 平安 ！", "yí lù|píng ān", "¡Buen viaje!"),
      ],
      cues: {
        billete: /(票)/,
        hora: /(几点|什么时候|时间)/,
        anden: /(站台|月台)/,
      },
    },
  },

  restaurante: {
    fr: {
      opening: [fr("Bonsoir, bienvenue au restaurant !", "bɔ̃.swaʁ bjɛ̃v.ny o ʁɛs.to.ʁɑ̃", "¡Buenas noches, bienvenido al restaurante!")],
      nudges: {
        mesa: fr("Vous êtes combien ?", "vu zɛt kɔ̃.bjɛ̃", "¿Cuántos son?"),
        recomendar: fr("Voici la carte. Vous avez des questions ?", "vwa.si la kaʁt vu za.ve de kɛs.tjɔ̃", "Aquí tiene la carta. ¿Tiene preguntas?"),
        pedir: fr("Le poisson du jour est excellent. Vous avez choisi ?", "lə pwa.sɔ̃ dy ʒuʁ ɛ ɛk.se.lɑ̃ vu za.ve ʃwa.zi", "El pescado del día está excelente. ¿Ya ha elegido?"),
      },
      closing: [
        fr("Très bon choix. Je vous apporte ça tout de suite.", "tʁɛ bɔ̃ ʃwa ʒə vu za.pɔʁt sa tu də sɥit", "Muy buena elección. Se lo traigo enseguida."),
        fr("Bon appétit !", "bɔn a.pe.ti", "¡Buen provecho!"),
      ],
      cues: {
        mesa: /(table|personnes|r[ée]serv)/i,
        recomendar: /(conseill|recommand|sp[ée]cialit)/i,
        pedir: /(je vais prendre|je prends|je voudrais|poisson|viande|soupe|salade|steak)/i,
      },
    },
    en: {
      opening: [en("Good evening, welcome!", "ɡʊd ˈiv.nɪŋ ˈwɛl.kəm", "¡Buenas noches, bienvenido!")],
      nudges: {
        mesa: en("How many people?", "haʊ ˈmɛn.i ˈpi.pəl", "¿Cuántas personas?"),
        recomendar: en("Here's the menu. Any questions?", "hɪrz ðə ˈmɛn.ju ˈɛn.i ˈkwɛs.tʃənz", "Aquí tiene la carta. ¿Alguna pregunta?"),
        pedir: en("The fish is very good today. Are you ready to order?", "ðə fɪʃ ɪz ˈvɛr.i ɡʊd təˈdeɪ ɑr ju ˈrɛd.i tə ˈɔr.dər", "El pescado está muy bueno hoy. ¿Ya saben qué van a pedir?"),
      },
      closing: [
        en("Great choice. It'll be ready soon.", "ɡreɪt tʃɔɪs ˈɪt.əl bi ˈrɛd.i sun", "Muy buena elección. Estará listo pronto."),
        en("Enjoy your meal!", "ɪnˈdʒɔɪ jɔr mil", "¡Buen provecho!"),
      ],
      cues: {
        mesa: /\b(table|for (two|three|four)|people)\b/i,
        recomendar: /\b(recommend|suggest|specials?)\b/i,
        pedir: /\b(i'll have|i'd like|i will have|fish|steak|soup|salad|pasta)\b/i,
      },
    },
    es: {
      opening: [es("¡Buenas noches, bienvenidos!", "ˈbwe.nas ˈno.tʃes bjem.beˈni.ðos", "Good evening, welcome!")],
      nudges: {
        mesa: es("¿Cuántas personas son?", "ˈkwan.tas peɾˈso.nas son", "How many people?"),
        recomendar: es("Aquí tiene la carta. ¿Tiene alguna pregunta?", "aˈki ˈtje.ne la ˈkaɾ.ta ˈtje.ne alˈɣu.na pɾeˈɣun.ta", "Here's the menu. Any questions?"),
        pedir: es("El pescado del día está buenísimo. ¿Qué van a tomar?", "el pesˈka.ðo del ˈdi.a esˈta bweˈni.si.mo ke βan a toˈmaɾ", "The fish of the day is excellent. What will you have?"),
      },
      closing: [
        es("Muy buena elección. Enseguida se lo traigo.", "mwi ˈbwe.na e.lekˈθjon en.seˈɣi.ða se lo ˈtɾaj.ɣo", "Great choice. I'll bring it right away."),
        es("¡Que aproveche!", "ke a.pɾoˈβe.tʃe", "Enjoy your meal!"),
      ],
      cues: {
        mesa: /(mesa|para (dos|tres|cuatro)|personas)/i,
        recomendar: /(recomienda|recomendar|sugiere|especialidad)/i,
        pedir: /(quiero|quer[ií]a|tomar[eé]|pescado|carne|sopa|ensalada|de primero|de segundo)/i,
      },
    },
    zh: {
      opening: [zh("晚上 好 ， 欢迎 光临 ！", "wǎn shang|hǎo|huān yíng|guāng lín", "¡Buenas noches, bienvenido!")],
      nudges: {
        mesa: zh("请问 ， 几 位 ？", "qǐng wèn|jǐ|wèi", "Disculpe, ¿cuántos son?"),
        recomendar: zh("这 是 菜单 。 有 什么 问题 吗 ？", "zhè|shì|cài dān|yǒu|shén me|wèn tí|ma", "Aquí tiene la carta. ¿Alguna pregunta?"),
        pedir: zh("我们 的 饺子 很 好吃 。 你们 要 点 什么 ？", "wǒ men|de|jiǎo zi|hěn|hǎo chī|nǐ men|yào|diǎn|shén me", "Nuestros jiaozi están muy ricos. ¿Qué van a pedir?"),
      },
      closing: [
        zh("好 的 ， 马上 来 。", "hǎo|de|mǎ shàng|lái", "De acuerdo, enseguida."),
        zh("请 慢用 ！", "qǐng|màn yòng", "¡Buen provecho!"),
      ],
      cues: {
        mesa: /(位子|桌子|两个人|几位|两位)/,
        recomendar: /(推荐|什么好吃|特色)/,
        pedir: /(我要|我点|来一个|来一份)/,
      },
    },
  },

  farmacia: {
    fr: {
      opening: [fr("Bonjour, je peux vous aider ?", "bɔ̃.ʒuʁ ʒə pø vu e.de", "Hola, ¿puedo ayudarle?")],
      nudges: {
        sintoma: fr("Qu'est-ce qui ne va pas ?", "kɛs ki nə va pa", "¿Qué le pasa?"),
        medicamento: fr("Je comprends. Vous voulez un médicament ?", "ʒə kɔ̃.pʁɑ̃ vu vu.le œ̃ me.di.ka.mɑ̃", "Entiendo. ¿Quiere un medicamento?"),
        dosis: fr("Voici du paracétamol. Vous avez une question ?", "vwa.si dy pa.ʁa.se.ta.mɔl vu za.ve yn kɛs.tjɔ̃", "Aquí tiene paracetamol. ¿Tiene alguna pregunta?"),
      },
      closing: [
        fr("Prenez un comprimé trois fois par jour, après les repas.", "pʁə.ne œ̃ kɔ̃.pʁi.me tʁwa fwa paʁ ʒuʁ a.pʁɛ le ʁə.pa", "Tome un comprimido tres veces al día, después de las comidas."),
        fr("Bon rétablissement !", "bɔ̃ ʁe.ta.blis.mɑ̃", "¡Que se mejore!"),
      ],
      cues: {
        sintoma: /(j'ai mal|mal [àa] |mal au|fi[èe]vre|tousse|toux|rhume|enrhum)/i,
        medicamento: /(quelque chose|m[ée]dicament|comprim[ée]|sirop|contre)/i,
        dosis: /(combien de fois|par jour|dose)/i,
      },
    },
    en: {
      opening: [en("Hi, how can I help you?", "haɪ haʊ kən aɪ hɛlp ju", "Hola, ¿en qué puedo ayudarle?")],
      nudges: {
        sintoma: en("What seems to be the problem?", "wʌt simz tə bi ðə ˈprɑb.ləm", "¿Qué le pasa?"),
        medicamento: en("I see. Would you like something for that?", "aɪ si wʊd ju laɪk ˈsʌm.θɪŋ fɔr ðæt", "Entiendo. ¿Quiere algo para eso?"),
        dosis: en("Here's some ibuprofen. Any questions?", "hɪrz sʌm ˌaɪ.bjuˈproʊ.fən ˈɛn.i ˈkwɛs.tʃənz", "Aquí tiene ibuprofeno. ¿Alguna pregunta?"),
      },
      closing: [
        en("Take one tablet three times a day, after meals.", "teɪk wʌn ˈtæb.lət θri taɪmz ə deɪ ˈæf.tər milz", "Tome un comprimido tres veces al día, después de las comidas."),
        en("Get well soon!", "ɡɛt wɛl sun", "¡Que se mejore!"),
      ],
      cues: {
        sintoma: /\b(headache|sore|fever|cough|cold|hurts?|stomach ?ache|i feel sick)\b/i,
        medicamento: /\b(anything for|something for|medicine|tablets?|pills?|painkillers?)\b/i,
        dosis: /\b(how (many times|often)|a day|per day|dose)\b/i,
      },
    },
    es: {
      opening: [es("Buenos días, ¿en qué puedo ayudarle?", "ˈbwe.nos ˈdi.as en ke ˈpwe.ðo a.ʝuˈðaɾ.le", "Good morning, how can I help you?")],
      nudges: {
        sintoma: es("¿Qué le pasa?", "ke le ˈpa.sa", "What's the matter?"),
        medicamento: es("Entiendo. ¿Quiere algo para eso?", "enˈtjen.do ˈkje.ɾe ˈal.ɣo ˈpa.ɾa ˈe.so", "I see. Would you like something for it?"),
        dosis: es("Aquí tiene un analgésico. ¿Alguna pregunta?", "aˈki ˈtje.ne un a.nalˈxe.si.ko alˈɣu.na pɾeˈɣun.ta", "Here's a painkiller. Any questions?"),
      },
      closing: [
        es("Tome una pastilla tres veces al día, después de comer.", "ˈto.me ˈu.na pasˈti.ʝa tɾes ˈbe.θes al ˈdi.a desˈpwes de koˈmeɾ", "Take one tablet three times a day, after eating."),
        es("¡Que se mejore!", "ke se meˈxo.ɾe", "Get well soon!"),
      ],
      cues: {
        sintoma: /(me duele|dolor de|fiebre|\btos\b|resfriad|maread)/i,
        medicamento: /(algo para|medicamento|pastillas?|jarabe|comprimidos?)/i,
        dosis: /(cu[aá]ntas veces|al d[ií]a|cada cu[aá]nto|dosis)/i,
      },
    },
    zh: {
      opening: [zh("你好 ， 有 什么 可以 帮 你 的 ？", "nǐ hǎo|yǒu|shén me|kě yǐ|bāng|nǐ|de", "Hola, ¿en qué puedo ayudarle?")],
      nudges: {
        sintoma: zh("你 哪里 不 舒服 ？", "nǐ|nǎ lǐ|bù|shū fu", "¿Qué le pasa?"),
        medicamento: zh("明白 了 。 你 要 买 药 吗 ？", "míng bai|le|nǐ|yào|mǎi|yào|ma", "Entiendo. ¿Quiere comprar algún medicamento?"),
        dosis: zh("这 是 止疼药 。 还 有 问题 吗 ？", "zhè|shì|zhǐ téng yào|hái|yǒu|wèn tí|ma", "Aquí tiene un analgésico. ¿Alguna pregunta más?"),
      },
      closing: [
        zh("一 天 三 次 ， 一 次 一 片 ， 饭 后 吃 。", "yì|tiān|sān|cì|yí|cì|yí|piàn|fàn|hòu|chī", "Tres veces al día, una pastilla cada vez, después de comer."),
        zh("祝 你 早日 康复 ！", "zhù|nǐ|zǎo rì|kāng fù", "¡Que se mejore pronto!"),
      ],
      cues: {
        sintoma: /(疼|痛|发烧|咳嗽|感冒|不舒服)/,
        medicamento: /(药)/,
        dosis: /(一天|几次|怎么吃)/,
      },
    },
  },

  reclamacion: {
    fr: {
      opening: [fr("Service client, bonjour. Je vous écoute.", "sɛʁ.vis kli.jɑ̃ bɔ̃.ʒuʁ ʒə vu ze.kut", "Atención al cliente, buenos días. Le escucho.")],
      nudges: {
        problema: fr("Quel est le problème exactement ?", "kɛl ɛ lə pʁɔ.blɛm ɛɡ.zak.tə.mɑ̃", "¿Cuál es exactamente el problema?"),
        pruebas: fr("Je suis désolée. Vous avez votre numéro de commande ?", "ʒə sɥi de.zɔ.le vu za.ve vɔtʁ ny.me.ʁo də kɔ.mɑ̃d", "Lo siento. ¿Tiene su número de pedido?"),
        solucion: fr("Merci, je vois votre commande. Que souhaitez-vous faire ?", "mɛʁ.si ʒə vwa vɔtʁ kɔ.mɑ̃d kə swe.te.vu fɛʁ", "Gracias, veo su pedido. ¿Qué desea hacer?"),
      },
      closing: [
        fr("C'est noté : vous recevrez une réponse sous quarante-huit heures.", "sɛ nɔ.te vu ʁə.sə.vʁe yn ʁe.pɔ̃s su ka.ʁɑ̃t.ɥi tœʁ", "Queda anotado: recibirá una respuesta en cuarenta y ocho horas."),
        fr("Merci de votre patience.", "mɛʁ.si də vɔtʁ pa.sjɑ̃s", "Gracias por su paciencia."),
      ],
      cues: {
        problema: /(ne marche|ne fonctionne|ne s'allume|cass[ée]|d[ée]fectueu|panne|probl[èe]me)/i,
        pruebas: /(num[ée]ro|commande|facture|re[çc]u)/i,
        solucion: /(rembours|[ée]change|remplac|r[ée]par)/i,
      },
    },
    en: {
      opening: [en("Customer service, how can I help you?", "ˈkʌs.tə.mər ˈsɜr.vɪs haʊ kən aɪ hɛlp ju", "Atención al cliente, ¿en qué puedo ayudarle?")],
      nudges: {
        problema: en("What exactly is the problem?", "wʌt ɪɡˈzækt.li ɪz ðə ˈprɑb.ləm", "¿Cuál es exactamente el problema?"),
        pruebas: en("I'm sorry to hear that. Do you have your order number?", "aɪm ˈsɑr.i tə hɪr ðæt du ju hæv jɔr ˈɔr.dər ˈnʌm.bər", "Siento oír eso. ¿Tiene su número de pedido?"),
        solucion: en("Thank you, I can see your order. How would you like us to solve this?", "θæŋk ju aɪ kən si jɔr ˈɔr.dər haʊ wʊd ju laɪk ʌs tə sɑlv ðɪs", "Gracias, veo su pedido. ¿Cómo quiere que lo solucionemos?"),
      },
      closing: [
        en("Noted. You'll receive an answer within forty-eight hours.", "ˈnoʊ.tɪd jul rɪˈsiv ən ˈæn.sər wɪˈðɪn ˌfɔr.tiˈeɪt ˈaʊ.ərz", "Anotado. Recibirá una respuesta en cuarenta y ocho horas."),
        en("Thank you for your patience.", "θæŋk ju fɔr jɔr ˈpeɪ.ʃəns", "Gracias por su paciencia."),
      ],
      cues: {
        problema: /\b(doesn't work|does not work|broken|faulty|doesn't turn on|won't turn on|damaged|problem)\b/i,
        pruebas: /\b(order|receipt|invoice)\b/i,
        solucion: /\b(refund|replace|replacement|exchange|repair)\b/i,
      },
    },
    es: {
      opening: [es("Atención al cliente, buenos días. Dígame.", "a.tenˈθjon al ˈkljen.te ˈbwe.nos ˈdi.as ˈdi.ɣa.me", "Customer service, good morning. How can I help?")],
      nudges: {
        problema: es("¿Cuál es exactamente el problema?", "kwal es ek.sak.taˈmen.te el pɾoˈβle.ma", "What exactly is the problem?"),
        pruebas: es("Lo siento mucho. ¿Tiene el número de pedido?", "lo ˈsjen.to ˈmu.tʃo ˈtje.ne el ˈnu.me.ɾo de peˈði.ðo", "I'm very sorry. Do you have the order number?"),
        solucion: es("Gracias, ya veo su pedido. ¿Cómo quiere que lo solucionemos?", "ˈɡɾa.θjas ʝa ˈbe.o su peˈði.ðo ˈko.mo ˈkje.ɾe ke lo so.lu.θjoˈne.mos", "Thank you, I can see your order. How would you like us to solve it?"),
      },
      closing: [
        es("Queda registrado: recibirá una respuesta en cuarenta y ocho horas.", "ˈke.ða re.xisˈtɾa.ðo re.θi.βiˈɾa ˈu.na resˈpwes.ta en kwaˈɾen.ta i ˈo.tʃo ˈo.ɾas", "It's logged: you'll get an answer within forty-eight hours."),
        es("Gracias por su paciencia.", "ˈɡɾa.θjas poɾ su paˈθjen.θja", "Thank you for your patience."),
      ],
      cues: {
        problema: /(no funciona|no se enciende|roto|estropead|defectuos|aver[ií]a|problema)/i,
        pruebas: /(pedido|factura|n[uú]mero|recibo|ticket)/i,
        solucion: /(reembolso|devoluci[oó]n|devolver|cambio|cambiar|reparar|sustitu)/i,
      },
    },
    zh: {
      opening: [zh("您好 ， 这里 是 客服 中心 。", "nín hǎo|zhè lǐ|shì|kè fú|zhōng xīn", "Hola, atención al cliente.")],
      nudges: {
        problema: zh("请问 ， 有 什么 问题 ？", "qǐng wèn|yǒu|shén me|wèn tí", "Dígame, ¿cuál es el problema?"),
        pruebas: zh("非常 抱歉 。 您 有 订单 号 吗 ？", "fēi cháng|bào qiàn|nín|yǒu|dìng dān|hào|ma", "Lo siento mucho. ¿Tiene el número de pedido?"),
        solucion: zh("谢谢 ， 我 看到 您 的 订单 了 。 您 希望 怎么 处理 ？", "xiè xie|wǒ|kàn dào|nín|de|dìng dān|le|nín|xī wàng|zěn me|chǔ lǐ", "Gracias, veo su pedido. ¿Cómo quiere que lo resolvamos?"),
      },
      closing: [
        zh("好 的 ， 我们 会 在 四十八 小时 内 回复 您 。", "hǎo|de|wǒ men|huì|zài|sì shí bā|xiǎo shí|nèi|huí fù|nín", "De acuerdo, le responderemos en cuarenta y ocho horas."),
        zh("谢谢 您 的 耐心 。", "xiè xie|nín|de|nài xīn", "Gracias por su paciencia."),
      ],
      cues: {
        problema: /(坏了|打不开|有问题|不能用|质量)/,
        pruebas: /(订单|发票|收据)/,
        solucion: /(退货|退款|换|修)/,
      },
    },
  },
};
