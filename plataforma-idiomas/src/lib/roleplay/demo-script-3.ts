/**
 * Guion de demostración de las escenas de la tercera tanda
 * (médico, piso de alquiler, negociación salarial y debate). Mismo formato que demo-script.ts.
 */
import type { TargetLanguage } from "@/lib/tutor/schema";
import type { RoleplayDemo } from "./demo-script";
import { line } from "./line";

const fr = (text: string, ph: string, tr: string) => line("fr", text, ph, tr);
const en = (text: string, ph: string, tr: string) => line("en", text, ph, tr);
const es = (text: string, ph: string, tr: string) => line("es", text, ph, tr);
const zh = (text: string, ph: string, tr: string) => line("zh", text, ph, tr);

export const ROLEPLAY_DEMO_3: Record<string, Record<TargetLanguage, RoleplayDemo>> = {
  medico: {
    fr: {
      opening: [fr("Bonjour, asseyez-vous. Qu'est-ce qui vous amène ?", "bɔ̃.ʒuʁ a.se.je.vu kɛs.kə ki vu a.mɛn", "Buenos días, siéntese. ¿Qué le trae por aquí?")],
      nudges: {
        sintomas: fr("Dites-moi ce qui ne va pas.", "dit.mwa sə ki nə va pa", "Dígame qué le pasa."),
        duracion: fr("Depuis quand avez-vous ces symptômes ?", "də.pɥi kɑ̃ a.ve.vu se sɛ̃p.tom", "¿Desde cuándo tiene estos síntomas?"),
        justificante: fr("Vous avez besoin d'autre chose ?", "vu a.ve bə.zwɛ̃ dotʁ ʃoz", "¿Necesita algo más?"),
      },
      closing: [
        fr("Je vous fais un arrêt de travail de trois jours.", "ʒə vu fɛ œ̃ a.ʁɛ də tʁa.vaj də tʁwa ʒuʁ", "Le doy una baja de tres días."),
        fr("Reposez-vous bien !", "ʁə.po.ze.vu bjɛ̃", "¡Descanse!"),
      ],
      cues: {
        sintomas: /(mal (à|au|aux)|fi[èe]vre|tousse|toux|douleur|vertige)/i,
        duracion: /(depuis|hier|jours|semaine)/i,
        justificante: /(certificat|arr[êe]t de travail|justificatif)/i,
      },
    },
    en: {
      opening: [en("Good morning, have a seat. What brings you here?", "ɡʊd ˈmɔr.nɪŋ hæv ə sit wʌt brɪŋz ju hɪr", "Buenos días, siéntese. ¿Qué le trae por aquí?")],
      nudges: {
        sintomas: en("Tell me what's wrong.", "tɛl mi wʌts rɔŋ", "Dígame qué le pasa."),
        duracion: en("How long have you had these symptoms?", "haʊ lɔŋ hæv ju hæd ðiz ˈsɪmp.təmz", "¿Desde cuándo tiene estos síntomas?"),
        justificante: en("Is there anything else you need?", "ɪz ðɛr ˈɛn.i.θɪŋ ɛls ju nid", "¿Necesita algo más?"),
      },
      closing: [
        en("I'll give you a sick note for three days.", "aɪl ɡɪv ju ə sɪk noʊt fɔr θri deɪz", "Le doy un justificante de tres días."),
        en("Get some rest!", "ɡɛt sʌm rɛst", "¡Descanse!"),
      ],
      cues: {
        sintomas: /\b(sore|hurts?|pain|fever|cough|headache|dizzy)\b/i,
        duracion: /\b(since|days|week|yesterday)\b/i,
        justificante: /\b(sick note|doctor's note|certificate|note for work)\b/i,
      },
    },
    es: {
      opening: [es("Buenos días, siéntese. ¿Qué le trae por aquí?", "ˈbwe.nos ˈdi.as ˈsjen.te.se ke le ˈtɾa.e poɾ aˈki", "Good morning, have a seat. What brings you here?")],
      nudges: {
        sintomas: es("Cuénteme qué le pasa.", "ˈkwen.te.me ke le ˈpa.sa", "Tell me what's wrong."),
        duracion: es("¿Desde cuándo tiene estos síntomas?", "ˈdes.ðe ˈkwan.do ˈtje.ne ˈes.tos ˈsin.to.mas", "How long have you had these symptoms?"),
        justificante: es("¿Necesita algo más?", "ne.θeˈsi.ta ˈal.ɣo mas", "Do you need anything else?"),
      },
      closing: [
        es("Le doy la baja para tres días.", "le doi la ˈba.xa ˈpa.ɾa tɾes ˈdi.as", "I'm signing you off for three days."),
        es("¡Que se mejore!", "ke se meˈxo.ɾe", "Get well soon!"),
      ],
      cues: {
        sintomas: /(me duele|dolor|fiebre|\btos\b|mareo)/i,
        duracion: /(desde|hace (dos|tres|unos)|días|semana|ayer)/i,
        justificante: /(justificante|la baja|certificado)/i,
      },
    },
    zh: {
      opening: [zh("你好 ， 请 坐 。 哪里 不 舒服 ？", "nǐ hǎo|qǐng|zuò|nǎ li|bù|shū fu", "Hola, siéntese. ¿Qué le pasa?")],
      nudges: {
        sintomas: zh("请 说说 你 的 症状 。", "qǐng|shuō shuo|nǐ|de|zhèng zhuàng", "Cuénteme sus síntomas."),
        duracion: zh("这样 多久 了 ？", "zhè yàng|duō jiǔ|le", "¿Cuánto tiempo lleva así?"),
        justificante: zh("你 还 需要 什么 吗 ？", "nǐ|hái|xū yào|shén me|ma", "¿Necesita algo más?"),
      },
      closing: [
        zh("我 给 你 开 三 天 的 病假条 。", "wǒ|gěi|nǐ|kāi|sān|tiān|de|bìng jià tiáo", "Le hago un justificante de baja de tres días."),
        zh("好好 休息 ！", "hǎo hǎo|xiū xi", "¡Descanse bien!"),
      ],
      cues: {
        sintomas: /(疼|痛|发烧|咳嗽|头晕)/,
        duracion: /(天|星期|昨天|多久)/,
        justificante: /(病假|证明|假条)/,
      },
    },
  },
  piso: {
    fr: {
      opening: [fr("Bonjour ! Entrez, je vous fais visiter l'appartement.", "bɔ̃.ʒuʁ ɑ̃.tʁe ʒə vu fɛ vi.zi.te la.paʁ.tə.mɑ̃", "¡Hola! Pase, le enseño el piso.")],
      nudges: {
        precio: fr("Voici le salon. Vous avez des questions ?", "vwa.si lə sa.lɔ̃ vu a.ve de kɛs.tjɔ̃", "Este es el salón. ¿Tiene preguntas?"),
        fianza: fr("Il y a aussi un contrat à signer.", "il i a o.si œ̃ kɔ̃.tʁa a si.ɲe", "También hay un contrato que firmar."),
        mudanza: fr("L'appartement est libre dès maintenant.", "la.paʁ.tə.mɑ̃ ɛ libʁ dɛ mɛ̃t.nɑ̃", "El piso está libre desde ya."),
      },
      closing: [
        fr("Parfait, je vous envoie le contrat ce soir.", "paʁ.fɛ ʒə vu ɑ̃.vwa lə kɔ̃.tʁa sə swaʁ", "Perfecto, le envío el contrato esta noche."),
        fr("Au revoir et à bientôt !", "o ʁə.vwaʁ e a bjɛ̃.to", "¡Adiós y hasta pronto!"),
      ],
      cues: {
        precio: /(loyer|combien|charges|prix)/i,
        fianza: /(caution|d[ée]p[ôo]t de garantie|contrat|bail)/i,
        mudanza: /(emm[ée]nager|quand|disponible|libre)/i,
      },
    },
    en: {
      opening: [en("Hi! Come in, let me show you the flat.", "haɪ kʌm ɪn lɛt mi ʃoʊ ju ðə flæt", "¡Hola! Pase, le enseño el piso.")],
      nudges: {
        precio: en("This is the living room. Any questions?", "ðɪs ɪz ðə ˈlɪv.ɪŋ rum ˈɛn.i ˈkwɛs.tʃənz", "Este es el salón. ¿Alguna pregunta?"),
        fianza: en("There's also a contract to sign.", "ðɛrz ˈɔl.soʊ ə ˈkɑn.trækt tə saɪn", "También hay un contrato que firmar."),
        mudanza: en("The flat is available now.", "ðə flæt ɪz əˈveɪ.lə.bəl naʊ", "El piso está disponible ya."),
      },
      closing: [
        en("Perfect, I'll send you the contract tonight.", "ˈpɜr.fɪkt aɪl sɛnd ju ðə ˈkɑn.trækt təˈnaɪt", "Perfecto, le envío el contrato esta noche."),
        en("See you soon!", "si ju sun", "¡Hasta pronto!"),
      ],
      cues: {
        precio: /\b(rent|how much|bills|price)\b/i,
        fianza: /\b(deposit|contract|lease)\b/i,
        mudanza: /\b(move in|when|available)\b/i,
      },
    },
    es: {
      opening: [es("¡Hola! Pase, le enseño el piso.", "ˈo.la ˈpa.se le enˈse.ɲo el ˈpi.so", "Hi! Come in, I'll show you the flat.")],
      nudges: {
        precio: es("Este es el salón. ¿Tiene alguna pregunta?", "ˈes.te es el saˈlon ˈtje.ne alˈɣu.na pɾeˈɣun.ta", "This is the living room. Any questions?"),
        fianza: es("También hay que firmar un contrato.", "tamˈbjen ai ke fiɾˈmaɾ un konˈtɾa.to", "There's also a contract to sign."),
        mudanza: es("El piso está libre ya.", "el ˈpi.so esˈta ˈli.βɾe ʝa", "The flat is free now."),
      },
      closing: [
        es("Perfecto, le mando el contrato esta noche.", "peɾˈfek.to le ˈman.do el konˈtɾa.to ˈes.ta ˈno.tʃe", "Perfect, I'll send you the contract tonight."),
        es("¡Hasta pronto!", "ˈas.ta ˈpɾon.to", "See you soon!"),
      ],
      cues: {
        precio: /(alquiler|cuánto|gastos|precio)/i,
        fianza: /(fianza|contrato|depósito)/i,
        mudanza: /(mudarme|entrar a vivir|cuándo|disponible|libre)/i,
      },
    },
    zh: {
      opening: [zh("你好 ！ 请 进 ， 我 带 你 看看 房子 。", "nǐ hǎo|qǐng|jìn|wǒ|dài|nǐ|kàn kan|fáng zi", "¡Hola! Pase, le enseño el piso.")],
      nudges: {
        precio: zh("这 是 客厅 。 有 什么 问题 吗 ？", "zhè|shì|kè tīng|yǒu|shén me|wèn tí|ma", "Este es el salón. ¿Tiene alguna pregunta?"),
        fianza: zh("还 要 签 一 份 合同 。", "hái|yào|qiān|yí|fèn|hé tong", "También hay que firmar un contrato."),
        mudanza: zh("房子 现在 是 空 的 。", "fáng zi|xiàn zài|shì|kōng|de", "El piso está vacío ahora."),
      },
      closing: [
        zh("好 的 ， 我 今天 晚上 把 合同 发 给 你 。", "hǎo|de|wǒ|jīn tiān|wǎn shang|bǎ|hé tong|fā|gěi|nǐ", "De acuerdo, esta noche le envío el contrato."),
        zh("再见 ！", "zài jiàn", "¡Adiós!"),
      ],
      cues: {
        precio: /(房租|多少钱|水电)/,
        fianza: /(押金|合同)/,
        mudanza: /(搬|入住|什么时候)/,
      },
    },
  },
  negociacion: {
    fr: {
      opening: [fr("Bonjour, nous sommes ravis de vous proposer ce poste.", "bɔ̃.ʒuʁ nu sɔm ʁa.vi də vu pʁɔ.po.ze sə pɔst", "Hola, estamos encantados de ofrecerle este puesto.")],
      nudges: {
        valor: fr("Qu'est-ce qui justifierait une rémunération plus élevée ?", "kɛs.kə ki ʒys.ti.fjə.ʁɛ yn ʁe.my.ne.ʁa.sjɔ̃ ply el.ve", "¿Qué justificaría una remuneración más alta?"),
        cifra: fr("Quel salaire aviez-vous en tête ?", "kɛl sa.lɛʁ a.vje.vu ɑ̃ tɛt", "¿Qué salario tenía en mente?"),
        alternativa: fr("Je crains que ce montant dépasse notre budget.", "ʒə kʁɛ̃ kə sə mɔ̃.tɑ̃ de.pas nɔtʁ by.dʒɛ", "Me temo que esa cantidad supera nuestro presupuesto."),
      },
      closing: [
        fr("C'est entendu, nous allons formaliser cette proposition.", "sɛ ɑ̃.tɑ̃.dy nu za.lɔ̃ fɔʁ.ma.li.ze sɛt pʁɔ.po.zi.sjɔ̃", "De acuerdo, vamos a formalizar esta propuesta."),
        fr("Bienvenue dans l'équipe !", "bjɛ̃v.ny dɑ̃ le.kip", "¡Bienvenido al equipo!"),
      ],
      cues: {
        valor: /(exp[ée]rience|comp[ée]tences|apporter|r[ée]sultats)/i,
        cifra: /(\d{3,}|euros|brut|salaire de)/i,
        alternativa: /(t[ée]l[ée]travail|formation|jours de cong[ée]|prime|compromis|[àa] d[ée]faut)/i,
      },
    },
    en: {
      opening: [en("Hello, we're delighted to offer you the position.", "həˈloʊ wɪr dɪˈlaɪ.tɪd tu ˈɔ.fər ju ðə pəˈzɪʃ.ən", "Hola, estamos encantados de ofrecerle el puesto.")],
      nudges: {
        valor: en("What would justify a higher salary?", "wʌt wʊd ˈdʒʌs.tɪ.faɪ ə ˈhaɪ.ər ˈsæl.ə.ri", "¿Qué justificaría un salario más alto?"),
        cifra: en("What figure did you have in mind?", "wʌt ˈfɪɡ.jər dɪd ju hæv ɪn maɪnd", "¿Qué cifra tenía en mente?"),
        alternativa: en("I'm afraid that's above our budget.", "aɪm əˈfreɪd ðæts əˈbʌv aʊər ˈbʌdʒ.ɪt", "Me temo que eso supera nuestro presupuesto."),
      },
      closing: [
        en("Agreed, we'll put this offer in writing.", "əˈɡrid wil pʊt ðɪs ˈɔ.fər ɪn ˈraɪ.tɪŋ", "De acuerdo, pondremos esta oferta por escrito."),
        en("Welcome to the team!", "ˈwɛl.kəm tə ðə tim", "¡Bienvenido al equipo!"),
      ],
      cues: {
        valor: /\b(experience|skills|bring|results|track record)\b/i,
        cifra: /(\d{3,}|\b(thousand|pounds|dollars|euros|per year|a year)\b)/i,
        alternativa: /\b(remote|working from home|training|days off|bonus|compromise|otherwise|alternatively)\b/i,
      },
    },
    es: {
      opening: [es("Buenos días, nos alegra mucho ofrecerle el puesto.", "ˈbwe.nos ˈdi.as nos aˈle.ɣɾa ˈmu.tʃo o.fɾeˈθeɾ.le el ˈpwes.to", "Good morning, we're very pleased to offer you the position.")],
      nudges: {
        valor: es("¿Qué justificaría un salario más alto?", "ke xus.ti.fi.kaˈɾi.a un saˈla.ɾjo mas ˈal.to", "What would justify a higher salary?"),
        cifra: es("¿Qué cifra tenía en mente?", "ke ˈθi.fɾa teˈni.a em ˈmen.te", "What figure did you have in mind?"),
        alternativa: es("Me temo que eso supera nuestro presupuesto.", "me ˈte.mo ke ˈe.so suˈpe.ɾa ˈnwes.tɾo pɾe.suˈpwes.to", "I'm afraid that's above our budget."),
      },
      closing: [
        es("De acuerdo, pondremos la oferta por escrito.", "de aˈkweɾ.ðo ponˈdɾe.mos la oˈfeɾ.ta poɾ esˈkɾi.to", "Agreed, we'll put the offer in writing."),
        es("¡Le damos la bienvenida!", "le ˈda.mos la bjem.beˈni.ða", "Welcome aboard!"),
      ],
      cues: {
        valor: /(experiencia|aportar|resultados|trayectoria)/i,
        cifra: /(\d{3,}|euros|brutos|al año|\bmil\b)/i,
        alternativa: /(teletrabajo|formación|días libres|incentivo|en su defecto|alternativa)/i,
      },
    },
    zh: {
      opening: [zh("您好 ， 我们 很 高兴 为 您 提供 这个 职位 。", "nín hǎo|wǒ men|hěn|gāo xìng|wèi|nín|tí gōng|zhè ge|zhí wèi", "Hola, nos alegra ofrecerle este puesto.")],
      nudges: {
        valor: zh("您 觉得 凭 什么 可以 拿 更 高 的 工资 ？", "nín|jué de|píng|shén me|kě yǐ|ná|gèng|gāo|de|gōng zī", "¿Por qué cree que merece un salario más alto?"),
        cifra: zh("您 期望 的 薪资 是 多少 ？", "nín|qī wàng|de|xīn zī|shì|duō shao", "¿Qué salario espera?"),
        alternativa: zh("恐怕 这个 数字 超出 了 我们 的 预算 。", "kǒng pà|zhè ge|shù zì|chāo chū|le|wǒ men|de|yù suàn", "Me temo que esa cifra supera nuestro presupuesto."),
      },
      closing: [
        zh("好 ， 我们 会 把 这些 条件 写 进 合同 。", "hǎo|wǒ men|huì|bǎ|zhè xiē|tiáo jiàn|xiě|jìn|hé tong", "Bien, pondremos estas condiciones en el contrato."),
        zh("欢迎 加入 我们 ！", "huān yíng|jiā rù|wǒ men", "¡Bienvenido al equipo!"),
      ],
      cues: {
        valor: /(经验|能力|带来|成绩|业绩)/,
        cifra: /(\d{3,}|万|千|月薪|年薪)/,
        alternativa: /(远程|在家办公|培训|假期|奖金|折中|要不然|如果不行)/,
      },
    },
  },
  debate: {
    fr: {
      opening: [fr("Bienvenue à notre débat sur la semaine de quatre jours.", "bjɛ̃v.ny a nɔtʁ de.ba syʁ la sə.mɛn də katʁ ʒuʁ", "Bienvenidos a nuestro debate sobre la semana de cuatro días.")],
      nudges: {
        postura: fr("Quelle est votre position ?", "kɛl ɛ vɔtʁ po.zi.sjɔ̃", "¿Cuál es su postura?"),
        objecion: fr("Certains disent que cela nuirait à la productivité.", "sɛʁ.tɛ̃ diz kə sə.la nɥi.ʁɛ a la pʁɔ.dyk.ti.vi.te", "Algunos dicen que perjudicaría la productividad."),
        conclusion: fr("Il nous reste une minute. Votre conclusion ?", "il nu ʁɛst yn mi.nyt vɔtʁ kɔ̃.kly.zjɔ̃", "Nos queda un minuto. ¿Su conclusión?"),
      },
      closing: [
        fr("Merci pour cet échange passionnant.", "mɛʁ.si puʁ sɛt e.ʃɑ̃ʒ pa.sjɔ.nɑ̃", "Gracias por este debate tan apasionante."),
        fr("Place aux questions du public.", "plas o kɛs.tjɔ̃ dy py.blik", "Paso a las preguntas del público."),
      ],
      cues: {
        postura: /(je suis (pour|favorable|contre|convaincu)|[àa] mon avis|selon moi|je pense que)/i,
        objecion: /(certes|il est vrai que|j'admets|je comprends|n[ée]anmoins|toutefois)/i,
        conclusion: /(en conclusion|pour conclure|en d[ée]finitive|en somme)/i,
      },
    },
    en: {
      opening: [en("Welcome to our debate on the four-day week.", "ˈwɛl.kəm tu aʊər dɪˈbeɪt ɑn ðə ˈfɔr.deɪ wik", "Bienvenidos a nuestro debate sobre la semana de cuatro días.")],
      nudges: {
        postura: en("What is your position?", "wʌt ɪz jɔr pəˈzɪʃ.ən", "¿Cuál es su postura?"),
        objecion: en("Some say it would hurt productivity.", "sʌm seɪ ɪt wʊd hɜrt ˌproʊ.dʌkˈtɪv.ɪ.ti", "Algunos dicen que perjudicaría la productividad."),
        conclusion: en("We have one minute left. Your conclusion?", "wi hæv wʌn ˈmɪn.ɪt lɛft jɔr kənˈklu.ʒən", "Nos queda un minuto. ¿Su conclusión?"),
      },
      closing: [
        en("Thank you for a fascinating discussion.", "θæŋk ju fɔr ə ˈfæs.ɪ.neɪ.tɪŋ dɪˈskʌʃ.ən", "Gracias por un debate fascinante."),
        en("Let's take questions from the audience.", "lɛts teɪk ˈkwɛs.tʃənz frʌm ði ˈɔ.di.əns", "Pasemos a las preguntas del público."),
      ],
      cues: {
        postura: /\b(i'm in favou?r|i am in favou?r|i support|i'm against|in my view|i believe|in my opinion)\b/i,
        objecion: /\b(admittedly|it's true that|granted|i understand|nevertheless|however|that said)\b/i,
        conclusion: /\b(to conclude|in conclusion|all in all|to sum up|ultimately)\b/i,
      },
    },
    es: {
      opening: [es("Bienvenidos a nuestro debate sobre la semana de cuatro días.", "bjem.beˈni.ðos a ˈnwes.tɾo deˈβa.te ˈso.βɾe la seˈma.na de ˈkwa.tɾo ˈdi.as", "Welcome to our debate on the four-day week.")],
      nudges: {
        postura: es("¿Cuál es su postura?", "kwal es su posˈtu.ɾa", "What is your position?"),
        objecion: es("Hay quien dice que perjudicaría la productividad.", "ai kjen ˈdi.θe ke peɾ.xu.ði.kaˈɾi.a la pɾo.ðuk.ti.βiˈðað", "Some say it would hurt productivity."),
        conclusion: es("Nos queda un minuto. ¿Su conclusión?", "nos ˈke.ða um miˈnu.to su koŋ.kluˈsjon", "We have one minute left. Your conclusion?"),
      },
      closing: [
        es("Gracias por este debate tan interesante.", "ˈɡɾa.θjas poɾ ˈes.te deˈβa.te tan in.te.ɾeˈsan.te", "Thank you for such an interesting debate."),
        es("Pasamos a las preguntas del público.", "paˈsa.mos a las pɾeˈɣun.tas del ˈpu.βli.ko", "Let's move on to questions from the audience."),
      ],
      cues: {
        postura: /(estoy a favor|estoy en contra|en mi opinión|a mi juicio|creo que|considero que)/i,
        objecion: /(es cierto que|si bien|reconozco|entiendo|no obstante|sin embargo)/i,
        conclusion: /(en conclusión|para concluir|en definitiva|en resumen)/i,
      },
    },
    zh: {
      opening: [zh("欢迎 来到 关于 四 天 工作制 的 辩论 。", "huān yíng|lái dào|guān yú|sì|tiān|gōng zuò zhì|de|biàn lùn", "Bienvenidos al debate sobre la semana laboral de cuatro días.")],
      nudges: {
        postura: zh("您 的 观点 是 什么 ？", "nín|de|guān diǎn|shì|shén me", "¿Cuál es su postura?"),
        objecion: zh("有 人 认为 这 会 影响 效率 。", "yǒu|rén|rèn wéi|zhè|huì|yǐng xiǎng|xiào lǜ", "Hay quien cree que afectaría a la eficiencia."),
        conclusion: zh("还 剩 一 分钟 。 请 您 总结 一下 。", "hái|shèng|yì|fēn zhōng|qǐng|nín|zǒng jié|yí xià", "Queda un minuto. Resuma, por favor."),
      },
      closing: [
        zh("谢谢 您 精彩 的 发言 。", "xiè xie|nín|jīng cǎi|de|fā yán", "Gracias por su brillante intervención."),
        zh("下面 请 观众 提问 。", "xià miàn|qǐng|guān zhòng|tí wèn", "Ahora, preguntas del público."),
      ],
      cues: {
        postura: /(我认为|我觉得|我支持|我赞成|我反对|在我看来)/,
        objecion: /(固然|诚然|的确|虽然|不可否认)/,
        conclusion: /(总之|总而言之|综上所述|总的来说)/,
      },
    },
  },
};
