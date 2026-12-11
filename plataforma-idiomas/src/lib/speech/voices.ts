/**
 * Elección de la voz del navegador para Lía: siempre femenina y suave cuando el sistema la tiene.
 *
 * Los navegadores no dicen el género de una voz, así que se deduce del nombre (voces habituales de
 * Windows/Edge, macOS/iOS, Android y Chrome) y se puntúa:
 *   +100 nombre femenino conocido · −100 nombre masculino conocido
 *   +25 voz natural/neuronal («Natural», «Online», «Neural», «Premium», «Enhanced»)
 *   +5 coincide la variante exacta (es-ES, fr-FR…)
 * El estudiante puede fijar otra voz en los ajustes; se guarda por idioma en este navegador.
 */

const FEMALE = new RegExp(
  [
    "female", "femenin", "féminin", "mujer", "femme", "女",
    // Windows / Edge (incluidas las voces «Online (Natural)»)
    "zira", "aria", "jenny", "michelle", "sonia", "libby", "natasha", "clara", "nancy", "ana\\b", "emma", "ava", "hazel", "susan", "heera", "catherine", "linda",
    "elvira", "ximena", "dalia", "paloma", "salome", "elena", "helena", "laura", "sabina", "irene", "lucia", "lia\\b", "renata", "triana", "vera", "abril", "estrella", "camila", "valentina",
    "denise", "vivienne", "eloise", "josephine", "brigitte", "coralie", "ariane", "julie", "hortense", "sylvie", "charline", "celeste", "yvette", "jacqueline",
    "xiaoxiao", "xiaoyi", "xiaochen", "xiaohan", "xiaomo", "xiaoqiu", "xiaorui", "xiaoshuang", "xiaoxuan", "xiaoyan", "xiaomeng", "xiaozhen", "hsiaochen", "hsiaoyu", "hiumaan", "hiugaai", "huihui", "yaoyao", "hanhan",
    // macOS / iOS
    "samantha", "karen", "moira", "tessa", "fiona", "victoria", "allison", "zoe", "serena", "kate", "nicky",
    "amélie", "amelie", "audrey", "aurélie", "aurelie", "marie", "monica", "mónica", "paulina", "marisol", "soledad", "angelica", "angélica", "isabela", "luciana",
    "tingting", "ting-ting", "meijia", "mei-jia", "sinji", "sin-ji", "lili", "yu-shu", "lanlan",
    // Chrome (las voces «Google» sin apellido son femeninas)
    "google us english", "google uk english female", "google français", "google español", "google 普通话", "google 國語", "google 粤語",
  ].join("|"),
  "i",
);

const MALE = new RegExp(
  [
    "\\bmale\\b", "masculin", "hombre", "homme", "男",
    "david", "mark", "guy", "george", "ryan", "thomas", "daniel", "alex\\b", "fred", "aaron", "arthur", "oliver", "rishi", "eddy", "reed", "rocko", "grandpa", "ralph", "albert", "bruce", "junior", "christopher", "eric", "roger", "steffan", "brian", "andrew", "william", "liam", "connor", "sean",
    "jorge", "diego", "juan", "carlos", "pablo", "raul", "raúl", "alvaro", "álvaro", "enrique", "gonzalo", "tomas", "tomás", "gerardo", "jorge", "alonso", "dario", "darío", "emilio", "federico",
    "jacques", "henri", "paul\\b", "claude", "nicolas", "antoine", "yannick", "remy", "rémy", "jerome", "jérôme", "alain", "maurice", "gerard", "gérard", "fabrice", "thierry",
    "kangkang", "yunxi", "yunyang", "yunjian", "yunye", "yunhao", "yunfeng", "yunze", "yunxia", "wanlung", "zhiwei", "liang",
  ].join("|"),
  "i",
);

const NATURAL = /natural|online|neural|premium|enhanced|mejorad|améliorée|siri/i;

export type VoiceGender = "female" | "male" | "unknown";

export function voiceGender(v: Pick<SpeechSynthesisVoice, "name">): VoiceGender {
  // «Female» contiene «male»: se comprueba primero el femenino.
  if (FEMALE.test(v.name) && !/\bmale\b/i.test(v.name)) return "female";
  if (MALE.test(v.name)) return "male";
  return "unknown";
}

export function scoreVoice(v: Pick<SpeechSynthesisVoice, "name" | "lang">, variant: string): number {
  const g = voiceGender(v);
  let s = g === "female" ? 100 : g === "male" ? -100 : 0;
  if (NATURAL.test(v.name)) s += 25;
  if (v.lang.replace("_", "-").toLowerCase() === variant.toLowerCase()) s += 5;
  return s;
}

/** Voces del idioma, de la más adecuada para Lía a la menos. */
export function rankVoices<T extends Pick<SpeechSynthesisVoice, "name" | "lang">>(voices: T[], variant: string): T[] {
  const lang = variant.slice(0, 2).toLowerCase();
  const same = voices.filter((v) => v.lang.replace("_", "-").toLowerCase().startsWith(lang));
  return [...same].sort((a, b) => scoreVoice(b, variant) - scoreVoice(a, variant));
}

/**
 * Tono para que suene suave y femenina: casi natural en voces femeninas,
 * más agudo si el sistema solo ofrece voces masculinas o desconocidas.
 */
export function pitchFor(v: Pick<SpeechSynthesisVoice, "name">): number {
  const g = voiceGender(v);
  return g === "female" ? 1.06 : g === "male" ? 1.35 : 1.18;
}

// ── Preferencia del estudiante (por idioma) ─────────────────────────────
const KEY = "voz:v1";

function readPrefs(): Record<string, string> {
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : {};
    return v && typeof v === "object" ? (v as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function preferredVoiceName(lang: string): string | null {
  if (typeof window === "undefined") return null;
  const v = readPrefs()[lang.slice(0, 2)];
  return typeof v === "string" ? v : null;
}

export function setPreferredVoiceName(lang: string, name: string | null) {
  const prefs = readPrefs();
  if (name) prefs[lang.slice(0, 2)] = name;
  else delete prefs[lang.slice(0, 2)];
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* sin almacenamiento: vale para esta pestaña */
  }
}
