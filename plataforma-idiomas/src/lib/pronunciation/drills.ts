/**
 * Laboratorio de pronunciación: contenido por idioma.
 *
 *  - Sonidos difíciles con pares mínimos (dos palabras que solo cambian en ese sonido):
 *    primero se entrena el oído y después se dicen.
 *  - Frases para leer en voz alta con modelo, AFI/pinyin y karaoke.
 *  - Chino: sílabas para el analizador de tonos.
 * Explicaciones en español e inglés (otros idiomas de explicación usan el español).
 */
import type { Explained } from "@/lib/grammar/types";
import type { TargetLanguage } from "@/lib/tutor/schema";
import type { Tone } from "./tones";

const t = (es: string, en: string): Explained => ({ es, en });

export interface LabWord {
  text: string;
  phonetic: string;
  meaning: Explained;
}

export interface SoundFocus {
  id: string;
  title: Explained;
  /** Qué diferencia los dos sonidos. */
  explanation: Explained;
  /** Cómo colocar la boca. */
  tip: Explained;
  pairs: Array<[LabWord, LabWord]>;
}

export interface LabSentence {
  id: string;
  text: string;
  phonetic: string;
  translation: Explained;
  /** Sonido que más se practica en la frase (id de SoundFocus). */
  focus: string;
}

export interface ToneSyllable {
  id: string;
  hanzi: string;
  pinyin: string;
  tone: Tone;
  meaning: Explained;
}

export interface PronunciationLab {
  sounds: SoundFocus[];
  sentences: LabSentence[];
  tones?: ToneSyllable[];
}

const w = (text: string, phonetic: string, es: string, en: string): LabWord => ({ text, phonetic, meaning: t(es, en) });

export const LABS: Record<TargetLanguage, PronunciationLab> = {
  fr: {
    sounds: [
      {
        id: "fr.u_y",
        title: t("«ou» [u] frente a «u» [y]", "«ou» [u] vs «u» [y]"),
        explanation: t(
          "[u] es la «u» española; [y] no existe en español: es una «i» con los labios redondeados.",
          "[u] is like «oo» in «food»; [y] is an «ee» said with rounded lips.",
        ),
        tip: t("Di «i», mantén la lengua quieta y adelanta los labios como para silbar.", "Say «ee», keep your tongue still and round your lips as if to whistle."),
        pairs: [
          [w("roue", "ʁu", "rueda", "wheel"), w("rue", "ʁy", "calle", "street")],
          [w("tout", "tu", "todo", "all"), w("tu", "ty", "tú", "you")],
          [w("dessous", "də.su", "debajo", "underneath"), w("dessus", "də.sy", "encima", "on top")],
        ],
      },
      {
        id: "fr.nasales",
        title: t("Nasales [ɑ̃] frente a [ɔ̃]", "Nasal vowels [ɑ̃] vs [ɔ̃]"),
        explanation: t(
          "Las dos son vocales nasales (el aire sale también por la nariz) y la «n» no se pronuncia. [ɑ̃] es abierta, con la boca abierta; [ɔ̃], cerrada y con los labios redondeados.",
          "Both are nasal vowels (air also flows through the nose) and the «n» is silent. [ɑ̃] is open, with the mouth wide; [ɔ̃] is closed, with rounded lips.",
        ),
        tip: t("Para [ɑ̃] abre como en «a»; para [ɔ̃] redondea como en «o». No cierres con «n».", "For [ɑ̃] open as for «ah»; for [ɔ̃] round as for «oh». Do not finish with an «n»."),
        pairs: [
          [w("vent", "vɑ̃", "viento", "wind"), w("vont", "vɔ̃", "van (ir)", "(they) go")],
          [w("blanc", "blɑ̃", "blanco", "white"), w("blond", "blɔ̃", "rubio", "blond")],
          [w("temps", "tɑ̃", "tiempo", "time"), w("ton", "tɔ̃", "tu / tono", "your / tone")],
        ],
      },
      {
        id: "fr.e_schwa",
        title: t("«le» [ə] frente a «les» [e]", "«le» [ə] vs «les» [e]"),
        explanation: t(
          "Cambiar [ə] por [e] cambia el número: «le» es singular y «les» plural. [ə] es relajada y algo redondeada; [e] es cerrada, con sonrisa.",
          "Swapping [ə] and [e] changes the number: «le» is singular and «les» plural. [ə] is relaxed and slightly rounded; [e] is closed, with a smile.",
        ),
        tip: t("[ə]: labios un poco redondeados y relajados. [e]: labios estirados, como al sonreír.", "[ə]: lips slightly rounded and relaxed. [e]: lips spread, as in a smile."),
        pairs: [
          [w("le", "lə", "el", "the (sing.)"), w("les", "le", "los", "the (pl.)")],
          [w("ce", "sə", "este", "this"), w("ces", "se", "estos", "these")],
        ],
      },
    ],
    sentences: [
      { id: "fr.s1", text: "Tu as vu la rue ?", phonetic: "ty a vy la ʁy", translation: t("¿Has visto la calle?", "Did you see the street?"), focus: "fr.u_y" },
      { id: "fr.s2", text: "Il fait du vent dans le jardin.", phonetic: "il fɛ dy vɑ̃ dɑ̃ lə ʒaʁ.dɛ̃", translation: t("Hace viento en el jardín.", "It's windy in the garden."), focus: "fr.nasales" },
      { id: "fr.s3", text: "Je voudrais un croissant, s'il vous plaît.", phonetic: "ʒə vu.dʁɛ œ̃ kʁwa.sɑ̃ sil vu plɛ", translation: t("Quería un cruasán, por favor.", "I'd like a croissant, please."), focus: "fr.nasales" },
      { id: "fr.s4", text: "Nous allons au musée ensemble.", phonetic: "nu za.lɔ̃ o my.ze ɑ̃.sɑ̃bl", translation: t("Vamos juntos al museo.", "We are going to the museum together."), focus: "fr.u_y" },
    ],
  },

  en: {
    sounds: [
      {
        id: "en.i_short_long",
        title: t("[iː] larga frente a [ɪ] corta", "Long [iː] vs short [ɪ]"),
        explanation: t(
          "[iː] es una «i» larga y tensa; [ɪ] es más corta, relajada y abierta, a medio camino hacia la «e».",
          "[iː] is long and tense; [ɪ] is shorter, relaxed and more open, halfway towards «e».",
        ),
        tip: t("[iː]: sonríe y alarga. [ɪ]: relaja la cara y dila breve, casi como una «e» cerrada.", "[iː]: smile and stretch it. [ɪ]: relax your face and keep it short."),
        pairs: [
          [w("sheep", "ʃiːp", "oveja", "sheep"), w("ship", "ʃɪp", "barco", "ship")],
          [w("leave", "liːv", "irse", "leave"), w("live", "lɪv", "vivir", "live")],
          [w("seat", "siːt", "asiento", "seat"), w("sit", "sɪt", "sentarse", "sit")],
        ],
      },
      {
        id: "en.th_s",
        title: t("«th» [θ] frente a [s]", "«th» [θ] vs [s]"),
        explanation: t(
          "[θ] se hace con la punta de la lengua entre los dientes, como la «z» del español peninsular; [s] con la lengua detrás de los dientes.",
          "[θ] is made with the tip of the tongue between the teeth; [s] with the tongue behind the teeth.",
        ),
        tip: t("Saca un poco la lengua entre los dientes y sopla suave: así suena «think».", "Put your tongue lightly between your teeth and blow gently: that is «think»."),
        pairs: [
          [w("think", "θɪŋk", "pensar", "think"), w("sink", "sɪŋk", "fregadero", "sink")],
          [w("thick", "θɪk", "grueso", "thick"), w("sick", "sɪk", "enfermo", "sick")],
          [w("mouth", "maʊθ", "boca", "mouth"), w("mouse", "maʊs", "ratón", "mouse")],
        ],
      },
      {
        id: "en.ae_uh",
        title: t("[æ] frente a [ʌ]", "[æ] vs [ʌ]"),
        explanation: t(
          "[æ] (cat) es una «a» muy abierta, casi «e»; [ʌ] (cut) es una «a» corta y relajada, en el centro de la boca.",
          "[æ] (cat) is a very open «a», close to «e»; [ʌ] (cut) is a short, relaxed central vowel.",
        ),
        tip: t("[æ]: abre la boca y estira los labios hacia los lados. [ʌ]: boca medio abierta, sin tensión.", "[æ]: open your mouth and spread your lips. [ʌ]: half-open mouth, no tension."),
        pairs: [
          [w("cat", "kæt", "gato", "cat"), w("cut", "kʌt", "cortar", "cut")],
          [w("hat", "hæt", "sombrero", "hat"), w("hut", "hʌt", "cabaña", "hut")],
        ],
      },
    ],
    sentences: [
      { id: "en.s1", text: "The ship is leaving at three.", phonetic: "ðə ʃɪp ɪz ˈliː.vɪŋ ət θriː", translation: t("El barco sale a las tres.", "The ship is leaving at three."), focus: "en.i_short_long" },
      { id: "en.s2", text: "I think this is the right path.", phonetic: "aɪ θɪŋk ðɪs ɪz ðə raɪt pæθ", translation: t("Creo que este es el camino correcto.", "I think this is the right path."), focus: "en.th_s" },
      { id: "en.s3", text: "My cat likes to sit in the sun.", phonetic: "maɪ kæt laɪks tə sɪt ɪn ðə sʌn", translation: t("A mi gato le gusta sentarse al sol.", "My cat likes to sit in the sun."), focus: "en.ae_uh" },
      { id: "en.s4", text: "Please leave the keys on the seat.", phonetic: "pliːz liːv ðə kiːz ɒn ðə siːt", translation: t("Por favor, deja las llaves en el asiento.", "Please leave the keys on the seat."), focus: "en.i_short_long" },
    ],
  },

  es: {
    sounds: [
      {
        id: "es.r_rr",
        title: t("«r» simple [ɾ] frente a «rr» múltiple [r]", "Tap [ɾ] vs trill [r]"),
        explanation: t(
          "[ɾ] es un solo toque rápido de la lengua (pero); [r] es una vibración de varios toques (perro). Cambian el significado.",
          "[ɾ] is a single quick tap of the tongue (pero); [r] is a trill of several taps (perro). They change the meaning.",
        ),
        tip: t("Para «rr», apoya la lengua detrás de los dientes de arriba y deja que el aire la haga vibrar.", "For «rr», rest your tongue behind the upper teeth and let the air make it vibrate."),
        pairs: [
          [w("pero", "ˈpe.ɾo", "pero", "but"), w("perro", "ˈpe.ro", "perro", "dog")],
          [w("caro", "ˈka.ɾo", "caro", "expensive"), w("carro", "ˈka.ro", "carro", "cart")],
          [w("coro", "ˈko.ɾo", "coro", "choir"), w("corro", "ˈko.ro", "corro", "I run")],
        ],
      },
      {
        id: "es.vocales",
        title: t("Vocales puras: «e» frente a «i»", "Pure vowels: «e» vs «i»"),
        explanation: t(
          "Las cinco vocales del español son breves y estables: no se alargan ni se convierten en diptongo.",
          "Spanish vowels are short and steady: they never glide into a diphthong (no «ey» for «e»).",
        ),
        tip: t("Mantén la boca quieta durante toda la vocal; «e» un poco más abierta que «i».", "Keep your mouth still for the whole vowel; «e» slightly more open than «i»."),
        pairs: [
          [w("mesa", "ˈme.sa", "mesa", "table"), w("misa", "ˈmi.sa", "misa", "mass")],
          [w("peso", "ˈpe.so", "peso", "weight"), w("piso", "ˈpi.so", "piso", "floor")],
        ],
      },
      {
        id: "es.b_v",
        title: t("«b» y «v» suenan igual", "«b» and «v» sound the same"),
        explanation: t(
          "En español «b» y «v» se pronuncian igual: [b] tras pausa o «m/n» y [β] (sin cerrar del todo los labios) entre vocales.",
          "In Spanish «b» and «v» are pronounced the same: [b] after a pause or «m/n», and a soft [β] (lips not fully closed) between vowels.",
        ),
        tip: t("Nunca muerdas el labio inferior como en la «v» inglesa.", "Never bite your lower lip as in English «v»."),
        pairs: [
          [w("baca", "ˈba.ka", "baca (del coche)", "roof rack"), w("vaca", "ˈba.ka", "vaca", "cow")],
        ],
      },
    ],
    sentences: [
      { id: "es.s1", text: "El perro corre por la sierra.", phonetic: "el ˈpe.ro ˈko.re poɾ la ˈsje.ra", translation: t("The dog runs through the mountains.", "The dog runs through the mountains."), focus: "es.r_rr" },
      { id: "es.s2", text: "Pero el carro es muy caro.", phonetic: "ˈpe.ɾo el ˈka.ro es mwi ˈka.ɾo", translation: t("But the cart is very expensive.", "But the cart is very expensive."), focus: "es.r_rr" },
      { id: "es.s3", text: "Vivo en un piso con vistas al mar.", phonetic: "ˈbi.βo en um ˈpi.so kom ˈbis.tas al maɾ", translation: t("I live in a flat with sea views.", "I live in a flat with sea views."), focus: "es.b_v" },
      { id: "es.s4", text: "Me gusta leer en la mesa de la cocina.", phonetic: "me ˈɣus.ta leˈeɾ en la ˈme.sa ðe la koˈθi.na", translation: t("I like reading at the kitchen table.", "I like reading at the kitchen table."), focus: "es.vocales" },
    ],
  },

  zh: {
    sounds: [
      {
        id: "zh.tonos",
        title: t("El tono cambia la palabra", "The tone changes the word"),
        explanation: t(
          "Misma sílaba, distinto tono, distinta palabra: mǎi (3.º, bajo y sube) es «comprar» y mài (4.º, cae con fuerza) es «vender».",
          "Same syllable, different tone, different word: mǎi (3rd, low then rising) means «buy» and mài (4th, sharp fall) means «sell».",
        ),
        tip: t("Exagera al principio: el 4.º como una orden seca («¡No!»), el 3.º bajando la voz hasta el fondo.", "Exaggerate at first: the 4th like a sharp command («No!»), the 3rd dropping your voice to the bottom."),
        pairs: [
          [w("买", "mǎi", "comprar", "to buy"), w("卖", "mài", "vender", "to sell")],
          [w("汤", "tāng", "sopa", "soup"), w("糖", "táng", "azúcar", "sugar")],
          [w("问", "wèn", "preguntar", "to ask"), w("文", "wén", "escritura", "writing")],
        ],
      },
      {
        id: "zh.zh_z",
        title: t("«zh» retrofleja frente a «z»", "Retroflex «zh» vs «z»"),
        explanation: t(
          "«zh» se pronuncia con la punta de la lengua doblada hacia atrás, contra el paladar; «z» es como «ts» con la lengua detrás de los dientes.",
          "«zh» is said with the tongue tip curled back against the palate; «z» is like «ts» with the tongue behind the teeth.",
        ),
        tip: t("Para «zh», dobla la lengua hacia atrás como para decir una «r» inglesa y suelta «ch» suave.", "For «zh», curl your tongue back as for English «r» and release a soft «j»."),
        pairs: [
          [w("中", "zhōng", "centro", "middle"), w("宗", "zōng", "linaje", "ancestor")],
          [w("诗", "shī", "poema", "poem"), w("西", "xī", "oeste", "west")],
        ],
      },
    ],
    sentences: [
      { id: "zh.s1", text: "我想买一杯咖啡。", phonetic: "wǒ xiǎng mǎi yì bēi kā fēi", translation: t("Quiero comprar un café.", "I want to buy a coffee."), focus: "zh.tonos" },
      { id: "zh.s2", text: "他在中国学习中文。", phonetic: "tā zài zhōng guó xué xí zhōng wén", translation: t("Estudia chino en China.", "He studies Chinese in China."), focus: "zh.zh_z" },
      { id: "zh.s3", text: "今天的汤很好喝。", phonetic: "jīn tiān de tāng hěn hǎo hē", translation: t("La sopa de hoy está muy buena.", "Today's soup is very tasty."), focus: "zh.tonos" },
    ],
    tones: [
      { id: "ma1", hanzi: "妈", pinyin: "mā", tone: 1, meaning: t("mamá", "mum") },
      { id: "ma2", hanzi: "麻", pinyin: "má", tone: 2, meaning: t("cáñamo", "hemp") },
      { id: "ma3", hanzi: "马", pinyin: "mǎ", tone: 3, meaning: t("caballo", "horse") },
      { id: "ma4", hanzi: "骂", pinyin: "mà", tone: 4, meaning: t("regañar", "to scold") },
      { id: "tang1", hanzi: "汤", pinyin: "tāng", tone: 1, meaning: t("sopa", "soup") },
      { id: "tang2", hanzi: "糖", pinyin: "táng", tone: 2, meaning: t("azúcar", "sugar") },
      { id: "tang3", hanzi: "躺", pinyin: "tǎng", tone: 3, meaning: t("tumbarse", "to lie down") },
      { id: "tang4", hanzi: "烫", pinyin: "tàng", tone: 4, meaning: t("quemar (caliente)", "scalding hot") },
    ],
  },
};

/** Explicación de cada tono para la retroalimentación del analizador. */
export const TONE_GUIDE: Record<Tone, { name: Explained; shape: Explained; tip: Explained }> = {
  1: { name: t("1.er tono", "1st tone"), shape: t("alto y llano", "high and level"), tip: t("Mantén la voz alta y sin moverla, como al cantar una nota larga.", "Hold your voice high and steady, like singing a long note.") },
  2: { name: t("2.º tono", "2nd tone"), shape: t("ascendente", "rising"), tip: t("Sube la voz como al preguntar «¿qué?» con sorpresa.", "Raise your voice as when asking «what?» in surprise.") },
  3: { name: t("3.er tono", "3rd tone"), shape: t("bajo, desciende y vuelve a subir", "low, dipping then rising"), tip: t("Baja la voz hasta el fondo y déjala subir un poco al final.", "Drop your voice to the bottom and let it rise a little at the end.") },
  4: { name: t("4.º tono", "4th tone"), shape: t("descendente y enérgico", "sharply falling"), tip: t("Empieza alto y cae con fuerza, como una orden seca: «¡No!».", "Start high and fall sharply, like a firm «No!».") },
};
