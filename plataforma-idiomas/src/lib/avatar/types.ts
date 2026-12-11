/**
 * Avatares: la tutora Lía tiene uno fijo y cada estudiante diseña el suyo.
 * La configuración es un objeto plano (se guarda en localStorage) y el retrato
 * se dibuja en SVG por capas (components/avatar/portrait.tsx).
 */

export type FaceShape = "oval" | "round" | "square" | "heart";
export type HairStyle = "short" | "bob" | "long" | "curly" | "bun" | "ponytail" | "buzz" | "afro" | "bald";
export type Brows = "soft" | "straight" | "thick" | "arched";
export type Glasses = "none" | "round" | "square" | "cat";
export type Earrings = "none" | "studs" | "hoops";
export type Beard = "none" | "stubble" | "short" | "full" | "moustache";
export type Clothing = "blazer" | "sweater" | "hoodie" | "shirt" | "tee";
export type Mood = "neutral" | "happy" | "thinking" | "surprised";

export interface AvatarConfig {
  name: string;
  skin: string;
  face: FaceShape;
  hair: HairStyle;
  hairColor: string;
  eyes: string;
  brows: Brows;
  glasses: Glasses;
  earrings: Earrings;
  beard: Beard;
  clothing: Clothing;
  clothingColor: string;
  background: string;
}

interface Swatch { id: string; label: string; value: string }

export const SKIN_TONES: Swatch[] = [
  { id: "s1", label: "Porcelana", value: "#f6dccb" },
  { id: "s2", label: "Clara", value: "#efc8a8" },
  { id: "s3", label: "Melocotón", value: "#e3b08b" },
  { id: "s4", label: "Miel", value: "#cf9a6c" },
  { id: "s5", label: "Canela", value: "#b67c52" },
  { id: "s6", label: "Caramelo", value: "#9a6440" },
  { id: "s7", label: "Cacao", value: "#7a4b2e" },
  { id: "s8", label: "Ébano", value: "#563322" },
];

export const HAIR_COLORS: Swatch[] = [
  { id: "h1", label: "Negro", value: "#1d1714" },
  { id: "h2", label: "Castaño oscuro", value: "#3b2419" },
  { id: "h3", label: "Castaño", value: "#6b4228" },
  { id: "h4", label: "Caoba", value: "#7c2f1f" },
  { id: "h5", label: "Pelirrojo", value: "#b4532a" },
  { id: "h6", label: "Rubio oscuro", value: "#a57a45" },
  { id: "h7", label: "Rubio", value: "#d8b46a" },
  { id: "h8", label: "Canoso", value: "#b9b5b0" },
  { id: "h9", label: "Azul", value: "#2f4a9a" },
  { id: "h10", label: "Rosa", value: "#c45a8c" },
];

export const EYE_COLORS: Swatch[] = [
  { id: "e1", label: "Marrón oscuro", value: "#3a2418" },
  { id: "e2", label: "Marrón", value: "#6a4226" },
  { id: "e3", label: "Avellana", value: "#8a6a32" },
  { id: "e4", label: "Verde", value: "#4f7a4a" },
  { id: "e5", label: "Azul", value: "#3f6fa8" },
  { id: "e6", label: "Gris", value: "#6d7a86" },
];

export const CLOTHING_COLORS: Swatch[] = [
  { id: "c1", label: "Índigo", value: "#3f4bb0" },
  { id: "c2", label: "Verde azulado", value: "#1f7a78" },
  { id: "c3", label: "Burdeos", value: "#8a2440" },
  { id: "c4", label: "Mostaza", value: "#c9931f" },
  { id: "c5", label: "Bosque", value: "#2f6b3a" },
  { id: "c6", label: "Coral", value: "#e06a55" },
  { id: "c7", label: "Grafito", value: "#33363d" },
  { id: "c8", label: "Crema", value: "#e9dfcc" },
  { id: "c9", label: "Celeste", value: "#6fa8dc" },
  { id: "c10", label: "Lavanda", value: "#8e7cc3" },
];

/** Fondos: dos colores para un degradado suave detrás del retrato. */
export const BACKGROUNDS: Swatch[] = [
  { id: "b1", label: "Aurora", value: "#c7d2fe,#f5d0fe" },
  { id: "b2", label: "Menta", value: "#bbf7d0,#a5f3fc" },
  { id: "b3", label: "Atardecer", value: "#fed7aa,#fecdd3" },
  { id: "b4", label: "Cielo", value: "#bfdbfe,#e0f2fe" },
  { id: "b5", label: "Arena", value: "#fde68a,#fef3c7" },
  { id: "b6", label: "Noche", value: "#312e81,#1e1b4b" },
  { id: "b7", label: "Bosque", value: "#14532d,#365314" },
  { id: "b8", label: "Estudio", value: "#e7e5e4,#d6d3d1" },
];

export const OPTIONS = {
  face: [
    { id: "oval", label: "Ovalada" }, { id: "round", label: "Redonda" },
    { id: "square", label: "Cuadrada" }, { id: "heart", label: "Corazón" },
  ],
  hair: [
    { id: "short", label: "Corto" }, { id: "bob", label: "Melena corta" }, { id: "long", label: "Largo" },
    { id: "curly", label: "Rizado" }, { id: "afro", label: "Afro" }, { id: "bun", label: "Moño" },
    { id: "ponytail", label: "Coleta" }, { id: "buzz", label: "Rapado" }, { id: "bald", label: "Sin pelo" },
  ],
  brows: [
    { id: "soft", label: "Suaves" }, { id: "straight", label: "Rectas" },
    { id: "thick", label: "Pobladas" }, { id: "arched", label: "Arqueadas" },
  ],
  glasses: [
    { id: "none", label: "Sin gafas" }, { id: "round", label: "Redondas" },
    { id: "square", label: "Cuadradas" }, { id: "cat", label: "Ojo de gato" },
  ],
  earrings: [{ id: "none", label: "Ninguno" }, { id: "studs", label: "Botón" }, { id: "hoops", label: "Aros" }],
  beard: [
    { id: "none", label: "Sin barba" }, { id: "stubble", label: "Sombra" }, { id: "moustache", label: "Bigote" },
    { id: "short", label: "Barba corta" }, { id: "full", label: "Barba poblada" },
  ],
  clothing: [
    { id: "blazer", label: "Americana" }, { id: "sweater", label: "Jersey" }, { id: "hoodie", label: "Sudadera" },
    { id: "shirt", label: "Camisa" }, { id: "tee", label: "Camiseta" },
  ],
} as const;

/** Lía, la tutora: retrato fijo y reconocible en toda la plataforma. */
export const LIA: AvatarConfig = {
  name: "Lía",
  skin: "#c58d63",
  face: "oval",
  hair: "bob",
  hairColor: "#2a1a14",
  eyes: "#4a2c1a",
  brows: "arched",
  glasses: "none",
  earrings: "hoops",
  beard: "none",
  clothing: "blazer",
  clothingColor: "#3f4bb0",
  background: "#c7d2fe,#f5d0fe",
};

export const DEFAULT_STUDENT: AvatarConfig = {
  name: "",
  skin: SKIN_TONES[2].value,
  face: "round",
  hair: "short",
  hairColor: HAIR_COLORS[2].value,
  eyes: EYE_COLORS[1].value,
  brows: "soft",
  glasses: "none",
  earrings: "none",
  beard: "none",
  clothing: "sweater",
  clothingColor: CLOTHING_COLORS[1].value,
  background: BACKGROUNDS[1].value,
};

const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];

export function randomAvatar(name = ""): AvatarConfig {
  const hair = pick(OPTIONS.hair).id as HairStyle;
  return {
    name,
    skin: pick(SKIN_TONES).value,
    face: pick(OPTIONS.face).id as FaceShape,
    hair,
    hairColor: pick(HAIR_COLORS.slice(0, 8)).value,
    eyes: pick(EYE_COLORS).value,
    brows: pick(OPTIONS.brows).id as Brows,
    glasses: Math.random() < 0.3 ? (pick(OPTIONS.glasses.slice(1)).id as Glasses) : "none",
    earrings: Math.random() < 0.35 ? (pick(OPTIONS.earrings.slice(1)).id as Earrings) : "none",
    beard: Math.random() < 0.25 ? (pick(OPTIONS.beard.slice(1)).id as Beard) : "none",
    clothing: pick(OPTIONS.clothing).id as Clothing,
    clothingColor: pick(CLOTHING_COLORS).value,
    background: pick(BACKGROUNDS).value,
  };
}

const KEYS = Object.keys(DEFAULT_STUDENT) as (keyof AvatarConfig)[];

/** Acepta solo configuraciones válidas (localStorage puede traer cualquier cosa). */
export function sanitizeAvatar(raw: unknown): AvatarConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const out = { ...DEFAULT_STUDENT };
  for (const k of KEYS) {
    const v = r[k];
    if (typeof v !== "string") continue;
    if (k === "name") out.name = v.slice(0, 24);
    else if (["skin", "hairColor", "eyes", "clothingColor"].includes(k)) {
      if (/^#[0-9a-f]{6}$/i.test(v)) (out as Record<string, string>)[k] = v;
    } else if (k === "background") {
      if (/^#[0-9a-f]{6},#[0-9a-f]{6}$/i.test(v)) out.background = v;
    } else {
      const allowed = (OPTIONS as Record<string, readonly { id: string }[]>)[k];
      if (allowed?.some((o) => o.id === v)) (out as Record<string, string>)[k] = v;
    }
  }
  return out;
}

/** Mezcla un color hex con blanco (t>0) o negro (t<0). */
export function shade(hex: string, t: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) =>
    Math.round(t >= 0 ? x + (255 - x) * t : x * (1 + t)),
  );
  return `#${c.map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

/** Luminancia aproximada (0–1) para elegir contrastes. */
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}
