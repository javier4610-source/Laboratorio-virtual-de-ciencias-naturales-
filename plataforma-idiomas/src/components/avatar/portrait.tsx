"use client";
/**
 * Retrato ilustrado por capas (SVG): fondo, pelo trasero, cuerpo y ropa, cuello, orejas,
 * cabeza con luz y sombra, ojos con iris, brillo y párpados que parpadean, cejas, nariz,
 * mejillas, barba, boca, pelo delantero, gafas y pendientes.
 *
 *   · `speaking`: la boca recorre formas de visemas (sincronizada con la voz de Lía).
 *   · `mood`: neutral, contenta, pensativa o sorprendida (cejas, boca y mejillas).
 * El parpadeo y el leve balanceo se desactivan con «reducir movimiento».
 */
import { useEffect, useId, useState } from "react";
import { luminance, shade, type AvatarConfig, type Mood } from "@/lib/avatar/types";
import { cn } from "@/lib/utils";

const HEAD: Record<AvatarConfig["face"], { d: string; ear: number }> = {
  oval: { d: "M100 38C127 38 143 60 143 90C143 120 128 146 100 151C72 146 57 120 57 90C57 60 73 38 100 38Z", ear: 58 },
  round: { d: "M100 40C130 40 146 62 146 94C146 124 128 148 100 150C72 148 54 124 54 94C54 62 70 40 100 40Z", ear: 55 },
  square: { d: "M100 38C128 38 144 56 144 86L143 118C141 136 124 150 100 151C76 150 59 136 57 118L56 86C56 56 72 38 100 38Z", ear: 57 },
  heart: { d: "M100 38C130 38 146 58 145 88C144 116 124 142 100 152C76 142 56 116 55 88C54 58 70 38 100 38Z", ear: 56 },
};

/** Formas de boca al hablar: semiancho y apertura (0–1). */
const VISEMES = [
  { w: 9, o: 0.25 }, { w: 10, o: 0.75 }, { w: 7, o: 1 }, { w: 12, o: 0.45 },
  { w: 6, o: 0.6 }, { w: 10, o: 0.1 }, { w: 11, o: 0.55 }, { w: 8, o: 0.85 },
];

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (n: number, s: number) => (n >> s) & 255;
  const c = [16, 8, 0].map((s) => Math.round(ch(pa, s) * (1 - t) + ch(pb, s) * t));
  return `#${c.map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

function useViseme(speaking: boolean) {
  const [i, setI] = useState(-1);
  useEffect(() => {
    if (!speaking) {
      setI(-1);
      return;
    }
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let n = 0;
    const id = setInterval(() => {
      n += 1 + Math.floor(Math.random() * 3);
      setI(n % VISEMES.length);
    }, reduce ? 240 : 115);
    return () => clearInterval(id);
  }, [speaking]);
  return i;
}

export function AvatarPortrait({
  config, size = 96, speaking = false, mood = "neutral", bare = false, className, title, flip = false,
}: {
  config: AvatarConfig;
  size?: number;
  speaking?: boolean;
  mood?: Mood;
  /** Sin fondo ni recorte circular (para escenarios). */
  bare?: boolean;
  className?: string;
  /** Texto accesible; sin él, el retrato es decorativo. */
  title?: string;
  /** Mirar hacia la izquierda en lugar de a la derecha. */
  flip?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (s: string) => `${s}-${uid}`;
  const viseme = useViseme(speaking);
  const c = config;
  const head = HEAD[c.face];
  const skinHi = shade(c.skin, 0.12);
  const skinLo = shade(c.skin, -0.16);
  const skinDeep = shade(c.skin, -0.3);
  const lip = mix(shade(c.skin, -0.18), "#b8434f", 0.42);
  const hairHi = shade(c.hairColor, 0.22);
  const hairLo = shade(c.hairColor, -0.28);
  const [bg1, bg2] = c.background.split(",");
  const browColor = c.hair === "bald" || c.hair === "buzz" ? shade(c.hairColor, -0.1) : shade(c.hairColor, -0.05);
  const clothLo = shade(c.clothingColor, -0.22);
  const clothHi = shade(c.clothingColor, 0.12);
  const darkBg = luminance(bg1) < 0.4;

  const browLift = mood === "happy" ? -2 : mood === "surprised" ? -5 : 0;
  const rightBrowLift = mood === "thinking" ? -4 : browLift;
  const leftBrowLift = mood === "thinking" ? 1 : browLift;

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn("avatar shrink-0", !bare && "rounded-full", speaking && "avatar-speaking", className)}
      data-testid="avatar"
      data-speaking={speaking || undefined}
      data-mood={mood}
    >
      <defs>
        <linearGradient id={id("bg")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={bg1} />
          <stop offset="1" stopColor={bg2} />
        </linearGradient>
        <radialGradient id={id("skin")} cx="0.42" cy="0.36" r="0.75">
          <stop offset="0" stopColor={skinHi} />
          <stop offset="0.55" stopColor={c.skin} />
          <stop offset="1" stopColor={skinLo} />
        </radialGradient>
        <linearGradient id={id("neck")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={skinDeep} />
          <stop offset="0.5" stopColor={skinLo} />
        </linearGradient>
        <linearGradient id={id("hair")} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={hairHi} />
          <stop offset="0.45" stopColor={c.hairColor} />
          <stop offset="1" stopColor={hairLo} />
        </linearGradient>
        <linearGradient id={id("cloth")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={clothHi} />
          <stop offset="1" stopColor={clothLo} />
        </linearGradient>
        <radialGradient id={id("iris")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={shade(c.eyes, 0.35)} />
          <stop offset="0.7" stopColor={c.eyes} />
          <stop offset="1" stopColor={shade(c.eyes, -0.45)} />
        </radialGradient>
        <clipPath id={id("eyeL")}><path d="M70 98Q82 88.5 94 98Q82 105.5 70 98Z" /></clipPath>
        <clipPath id={id("eyeR")}><path d="M106 98Q118 88.5 130 98Q118 105.5 106 98Z" /></clipPath>
        <clipPath id={id("frame")}><circle cx="100" cy="100" r="100" /></clipPath>
      </defs>

      <g clipPath={bare ? undefined : `url(#${id("frame")})`} transform={flip ? "translate(200 0) scale(-1 1)" : undefined}>
        {!bare && (
          <>
            <rect width="200" height="200" fill={`url(#${id("bg")})`} />
            <circle cx="70" cy="50" r="70" fill="#fff" opacity={darkBg ? 0.06 : 0.25} />
          </>
        )}

        <g className="avatar-idle">
          <HairBack c={c} fill={`url(#${id("hair")})`} />

          {/* Cuerpo y ropa */}
          <g className="avatar-breathe">
            <path d="M84 132L84 166Q100 176 116 166L116 132Z" fill={`url(#${id("neck")})`} />
            <Clothes c={c} fill={`url(#${id("cloth")})`} lo={clothLo} hi={clothHi} />
          </g>
          <HairOverShoulders c={c} fill={`url(#${id("hair")})`} />

          {/* Orejas */}
          <ellipse cx={head.ear} cy="99" rx="7.5" ry="11.5" fill={c.skin} />
          <ellipse cx={200 - head.ear} cy="99" rx="7.5" ry="11.5" fill={c.skin} />
          <path d={`M${head.ear - 2} 93Q${head.ear - 5} 99 ${head.ear - 1} 106`} stroke={skinDeep} strokeWidth="1.3" fill="none" opacity="0.5" />
          <path d={`M${202 - head.ear} 93Q${205 - head.ear} 99 ${201 - head.ear} 106`} stroke={skinDeep} strokeWidth="1.3" fill="none" opacity="0.5" />

          {/* Cabeza */}
          <path d={head.d} fill={`url(#${id("skin")})`} />
          {/* Sombra de la mandíbula y luz en la frente */}
          <path d={head.d} fill="none" stroke={skinLo} strokeWidth="3" opacity="0.35" />
          <ellipse cx="94" cy="62" rx="22" ry="10" fill="#fff" opacity="0.1" />

          {/* Mejillas */}
          <ellipse cx="77" cy="118" rx="9.5" ry="5.5" fill="#e0606c" opacity={mood === "happy" ? 0.3 : 0.16} />
          <ellipse cx="123" cy="118" rx="9.5" ry="5.5" fill="#e0606c" opacity={mood === "happy" ? 0.3 : 0.16} />

          <Beard c={c} fill={`url(#${id("hair")})`} />

          {/* Ojos */}
          <Eye cx={82} clip={`url(#${id("eyeL")})`} iris={`url(#${id("iris")})`} skin={c.skin} lash={shade(c.hairColor, -0.4)} wide={mood === "surprised"} look={mood === "thinking" ? 2 : 0} />
          <Eye cx={118} clip={`url(#${id("eyeR")})`} iris={`url(#${id("iris")})`} skin={c.skin} lash={shade(c.hairColor, -0.4)} wide={mood === "surprised"} look={mood === "thinking" ? 2 : 0} />

          {/* Cejas */}
          <Brow kind={c.brows} color={browColor} lift={leftBrowLift} />
          <g transform="translate(200 0) scale(-1 1)">
            <Brow kind={c.brows} color={browColor} lift={rightBrowLift} />
          </g>

          {/* Nariz */}
          <path d="M101 99Q99.5 110 95 115.5Q100 119.5 105.5 116" stroke={skinDeep} strokeWidth="1.7" fill="none" strokeLinecap="round" opacity="0.7" />
          <ellipse cx="96.5" cy="116.5" rx="2" ry="1.2" fill={skinDeep} opacity="0.45" />
          <ellipse cx="104.5" cy="116.5" rx="2" ry="1.2" fill={skinDeep} opacity="0.45" />
          <path d="M100 100L100 110" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.14" />

          <Mouth viseme={viseme} mood={mood} lip={lip} skinDeep={skinDeep} />
          {c.beard === "moustache" || c.beard === "full" || c.beard === "short" ? (
            <path d="M87 126.5Q100 119 113 126.5Q106 129.5 100 127.5Q94 129.5 87 126.5Z" fill={`url(#${id("hair")})`} opacity={c.beard === "short" ? 0.85 : 1} />
          ) : null}

          <HairFront c={c} fill={`url(#${id("hair")})`} strand={hairHi} />
          <Glasses kind={c.glasses} earX={head.ear} />
          <Earrings kind={c.earrings} earX={head.ear} />
        </g>
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------------------

function Eye({ cx, clip, iris, skin, lash, wide, look }: { cx: number; clip: string; iris: string; skin: string; lash: string; wide: boolean; look: number }) {
  const sx = cx - 12, ex = cx + 12;
  return (
    <g transform={wide ? `translate(${cx} 98) scale(1.12) translate(${-cx} -98)` : undefined}>
      <path d={`M${sx} 98Q${cx} 88.5 ${ex} 98Q${cx} 105.5 ${sx} 98Z`} fill="#fbfaf7" />
      <g clipPath={clip}>
        <circle cx={cx + look} cy="97.5" r="5.6" fill={iris} />
        <circle cx={cx + look} cy="97.5" r="2.5" fill="#120c0a" />
        <circle cx={cx + look + 1.9} cy="95.6" r="1.4" fill="#fff" opacity="0.95" />
        <circle cx={cx + look - 1.8} cy="99.6" r="0.7" fill="#fff" opacity="0.6" />
        {/* sombra del párpado superior */}
        <path d={`M${sx} 98Q${cx} 88.5 ${ex} 98L${ex} 92L${sx} 92Z`} fill="#000" opacity="0.08" />
      </g>
      <path d={`M${sx - 1} 98.3Q${cx} 87.5 ${ex + 1} 97.4`} stroke={lash} strokeWidth="2.1" fill="none" strokeLinecap="round" />
      <path d={`M${ex + 0.5} 97.4L${ex + 3} 95.6`} stroke={lash} strokeWidth="1.4" strokeLinecap="round" />
      <path d={`M${sx + 2} 100.5Q${cx} 105.8 ${ex - 2} 100.5`} stroke="#000" strokeWidth="0.8" fill="none" opacity="0.15" />
      {/* Párpado para el parpadeo */}
      <g className="avatar-lid">
        <path d={`M${sx - 2} 97.5Q${cx} 86 ${ex + 2} 97.5Q${cx} 106.5 ${sx - 2} 97.5Z`} fill={skin} />
        <path d={`M${sx} 100Q${cx} 104 ${ex} 100`} stroke={lash} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
}

function Brow({ kind, color, lift }: { kind: AvatarConfig["brows"]; color: string; lift: number }) {
  const d = {
    soft: "M71 87Q81 81.5 93 85",
    straight: "M71 85.5L93 84",
    thick: "M70 87Q81 80.5 94 84.5",
    arched: "M70 88Q78 78 94 84",
  }[kind];
  const w = kind === "thick" ? 5 : kind === "straight" ? 3.4 : 3;
  return <path d={d} transform={`translate(0 ${lift})`} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" style={{ transition: "transform 0.3s" }} />;
}

function Mouth({ viseme, mood, lip, skinDeep }: { viseme: number; mood: Mood; lip: string; skinDeep: string }) {
  if (viseme >= 0) {
    const { w, o } = VISEMES[viseme];
    const top = 131 - 1.5 - o * 2;
    const bottom = 131 + 3 + o * 9;
    return (
      <g data-testid="avatar-mouth" data-open="true">
        <path d={`M${100 - w} 131Q100 ${top} ${100 + w} 131Q100 ${bottom} ${100 - w} 131Z`} fill="#4a1519" />
        {o > 0.3 && <path d={`M${100 - w * 0.7} 131.2Q100 ${top + 1} ${100 + w * 0.7} 131.2L${100 + w * 0.6} 133Q100 ${top + 3.5} ${100 - w * 0.6} 133Z`} fill="#f4f1ec" />}
        {o > 0.55 && <ellipse cx="100" cy={bottom - 3} rx={w * 0.45} ry={o * 2.2} fill="#c8545e" />}
        <path d={`M${100 - w - 1} 131Q100 ${top - 1.5} ${100 + w + 1} 131`} stroke={lip} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d={`M${100 - w - 1} 131Q100 ${bottom + 2} ${100 + w + 1} 131`} stroke={lip} strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (mood === "happy") {
    return (
      <g data-testid="avatar-mouth">
        <path d="M85 127.5Q100 143 115 127.5Q100 133 85 127.5Z" fill="#4a1519" />
        <path d="M87 128.3Q100 132.6 113 128.3L112 130.5Q100 134.5 88 130.5Z" fill="#f4f1ec" />
        <path d="M84.5 127.5Q100 145 115.5 127.5" stroke={lip} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M83 125.5Q84 128 86 129" stroke={skinDeep} strokeWidth="1" fill="none" opacity="0.4" />
        <path d="M117 125.5Q116 128 114 129" stroke={skinDeep} strokeWidth="1" fill="none" opacity="0.4" />
      </g>
    );
  }
  if (mood === "surprised") {
    return (
      <g data-testid="avatar-mouth">
        <ellipse cx="100" cy="133" rx="5.5" ry="7" fill="#4a1519" />
        <ellipse cx="100" cy="133" rx="6.5" ry="8" fill="none" stroke={lip} strokeWidth="2.4" />
      </g>
    );
  }
  if (mood === "thinking") {
    return <path data-testid="avatar-mouth" d="M91 133Q101 131 110 128" stroke={lip} strokeWidth="3" fill="none" strokeLinecap="round" />;
  }
  return (
    <g data-testid="avatar-mouth">
      <path d="M88 130.5Q100 136.5 112 130.5" stroke={lip} strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <path d="M91 130Q100 128.6 109 130" stroke={shade(lip, -0.3)} strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.6" />
    </g>
  );
}

function Clothes({ c, fill, lo, hi }: { c: AvatarConfig; fill: string; lo: string; hi: string }) {
  const body = "M24 200C26 176 50 163 82 159L118 159C150 163 174 176 176 200Z";
  switch (c.clothing) {
    case "blazer":
      return (
        <g>
          <path d={body} fill={fill} />
          <path d="M84 160L100 192L116 160Z" fill="#f6f3ee" />
          <path d="M92 160L100 176L108 160" fill="none" stroke="#d8d2c8" strokeWidth="1.2" />
          <path d="M82 159L100 198L90 200L68 167Z" fill={lo} />
          <path d="M118 159L100 198L110 200L132 167Z" fill={lo} />
          <path d="M82 159L72 168L88 174Z" fill={hi} opacity="0.6" />
          <path d="M118 159L128 168L112 174Z" fill={hi} opacity="0.6" />
        </g>
      );
    case "sweater":
      return (
        <g>
          <path d={body} fill={fill} />
          <path d="M82 160Q100 178 118 160" stroke={lo} strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M60 182L60 200M140 182L140 200" stroke={lo} strokeWidth="1.5" opacity="0.5" />
        </g>
      );
    case "hoodie":
      return (
        <g>
          <path d={body} fill={fill} />
          <path d="M66 166Q100 148 134 166Q120 182 100 184Q80 182 66 166Z" fill={lo} />
          <path d="M76 166Q100 158 124 166Q114 176 100 177Q86 176 76 166Z" fill={shade(lo, -0.25)} />
          <path d="M93 178L91 198M107 178L109 198" stroke="#f4f1ec" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case "shirt":
      return (
        <g>
          <path d={body} fill={fill} />
          <path d="M83 157L94 178L100 165Z" fill={hi} stroke={lo} strokeWidth="1" />
          <path d="M117 157L106 178L100 165Z" fill={hi} stroke={lo} strokeWidth="1" />
          <path d="M100 166L100 200" stroke={lo} strokeWidth="1.2" />
          <circle cx="102.5" cy="180" r="1.4" fill={lo} />
          <circle cx="102.5" cy="192" r="1.4" fill={lo} />
        </g>
      );
    default:
      return (
        <g>
          <path d={body} fill={fill} />
          <path d="M85 160Q100 173 115 160" stroke={lo} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </g>
      );
  }
}

function curls(cx: number, cy: number, r: number, from: number, to: number, n: number, size: number) {
  return Array.from({ length: n }, (_, i) => {
    const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), r: size * (0.85 + ((i * 37) % 10) / 40) };
  });
}

function HairBack({ c, fill }: { c: AvatarConfig; fill: string }) {
  switch (c.hair) {
    case "bob":
      return <path d="M50 92C46 52 74 28 100 28C128 28 156 50 152 94C152 116 157 134 151 147C141 154 130 150 127 141L73 141C70 150 59 154 49 147C43 134 48 116 50 92Z" fill={fill} />;
    case "long":
      return <path d="M50 90C46 50 74 28 100 28C126 28 154 50 150 90C152 130 156 166 160 200L40 200C44 166 48 130 50 90Z" fill={fill} />;
    case "curly":
      return (
        <g fill={fill}>
          <path d="M48 96C44 54 72 30 100 30C128 30 156 54 152 96C154 120 150 140 142 150L58 150C50 140 46 120 48 96Z" />
          {curls(100, 92, 54, 150, 390, 16, 13).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} />)}
        </g>
      );
    case "afro":
      return (
        <g fill={fill}>
          <circle cx="100" cy="80" r="64" />
          {curls(100, 80, 62, 0, 345, 24, 11).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} />)}
        </g>
      );
    case "bun":
      return <circle cx="100" cy="30" r="17" fill={fill} />;
    case "ponytail":
      return <path d="M136 62C168 70 174 120 160 162C156 168 150 166 150 158C152 130 148 104 132 84Z" fill={fill} />;
    default:
      return null;
  }
}

function HairOverShoulders({ c, fill }: { c: AvatarConfig; fill: string }) {
  if (c.hair !== "long") return null;
  return (
    <g fill={fill}>
      <path d="M57 100C53 140 50 172 44 200L70 200C66 170 64 138 64 106Z" />
      <path d="M143 100C147 140 150 172 156 200L130 200C134 170 136 138 136 106Z" />
    </g>
  );
}

function HairFront({ c, fill, strand }: { c: AvatarConfig; fill: string; strand: string }) {
  const strands = (d: string[]) =>
    d.map((p, i) => <path key={i} d={p} stroke={strand} strokeWidth="1.2" fill="none" opacity="0.4" strokeLinecap="round" />);
  switch (c.hair) {
    case "short":
      return (
        <g>
          <path d="M56 96C50 56 74 32 102 33C130 34 150 56 144 96C141 80 136 67 127 60C112 67 86 67 70 62C62 70 58 82 56 96Z" fill={fill} />
          {strands(["M74 44Q90 50 100 60", "M100 40Q116 46 124 58", "M64 60Q70 56 80 58"])}
        </g>
      );
    case "bob":
      return (
        <g>
          <path d="M56 100C50 58 76 30 104 31C132 32 152 56 146 100C142 82 136 68 128 62C116 56 96 56 84 66C74 74 64 82 56 100Z" fill={fill} />
          <path d="M57 92C53 112 57 130 66 142C61 127 61 110 63 95Z" fill={fill} />
          <path d="M143 92C147 112 143 130 134 142C139 127 139 110 137 95Z" fill={fill} />
          {strands(["M86 40Q112 42 130 64", "M70 52Q86 50 100 56", "M60 84Q66 70 78 62", "M140 70Q144 84 142 98"])}
        </g>
      );
    case "long":
      return (
        <g>
          <path d="M56 100C50 56 76 31 100 33C124 31 150 56 144 100C138 76 122 58 100 50C78 58 62 76 56 100Z" fill={fill} />
          {strands(["M98 38Q84 48 70 72", "M102 38Q116 48 130 72", "M64 80Q60 90 60 100"])}
        </g>
      );
    case "curly":
      return (
        <g fill={fill}>
          <path d="M58 94C56 60 76 44 100 44C124 44 144 60 142 94C136 76 120 62 100 62C80 62 64 76 58 94Z" />
          {curls(100, 98, 46, 200, 340, 9, 10).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} />)}
        </g>
      );
    case "afro":
      return <path d="M58 92C58 62 78 50 100 50C122 50 142 62 142 92C136 74 120 63 100 63C80 63 64 74 58 92Z" fill={fill} />;
    case "bun":
    case "ponytail":
      return (
        <g>
          <path d="M57 96C52 58 76 34 100 34C124 34 148 58 143 96C138 74 122 56 100 56C78 56 62 74 57 96Z" fill={fill} />
          {strands(["M100 38Q84 44 70 64", "M100 38Q116 44 130 64"])}
        </g>
      );
    case "buzz":
      return <path d="M58 90C56 58 76 38 100 38C124 38 144 58 142 90C138 70 124 55 100 55C76 55 62 70 58 90Z" fill={fill} opacity="0.85" />;
    default:
      return <ellipse cx="92" cy="52" rx="16" ry="7" fill="#fff" opacity="0.18" />;
  }
}

function Beard({ c, fill }: { c: AvatarConfig; fill: string }) {
  switch (c.beard) {
    case "stubble":
      return <path d="M62 112C66 140 84 152 100 152C116 152 134 140 138 112C132 128 120 138 100 139C80 138 68 128 62 112Z" fill={fill} opacity="0.3" />;
    case "short":
      return <path d="M61 108C64 142 84 155 100 155C116 155 136 142 139 108C134 126 122 136 112 136Q100 131 88 136C78 136 66 126 61 108Z" fill={fill} opacity="0.92" />;
    case "full":
      return <path d="M58 100C58 148 82 168 100 168C118 168 142 148 142 100C138 122 124 136 112 137Q100 131 88 137C76 136 62 122 58 100Z" fill={fill} />;
    default:
      return null;
  }
}

function Glasses({ kind, earX }: { kind: AvatarConfig["glasses"]; earX: number }) {
  if (kind === "none") return null;
  const frame = "#1f1d24";
  const lens = { fill: "#ffffff", fillOpacity: 0.1, stroke: frame, strokeWidth: 2.6 };
  return (
    <g data-testid="avatar-glasses">
      {kind === "round" && (<><circle cx="82" cy="98" r="12.5" {...lens} /><circle cx="118" cy="98" r="12.5" {...lens} /></>)}
      {kind === "square" && (<><rect x="68" y="88" width="28" height="20" rx="4" {...lens} /><rect x="104" y="88" width="28" height="20" rx="4" {...lens} /></>)}
      {kind === "cat" && (
        <>
          <path d="M67 90Q82 84 97 91L95 103Q82 110 70 103Z" {...lens} />
          <path d="M133 90Q118 84 103 91L105 103Q118 110 130 103Z" {...lens} />
        </>
      )}
      <path d="M95 96Q100 93 105 96" stroke={frame} strokeWidth="2.4" fill="none" />
      <path d={`M69 95L${earX} 93`} stroke={frame} strokeWidth="2.2" />
      <path d={`M131 95L${200 - earX} 93`} stroke={frame} strokeWidth="2.2" />
      <path d="M74 92L78 89" stroke="#fff" strokeWidth="1.6" opacity="0.6" strokeLinecap="round" />
      <path d="M110 92L114 89" stroke="#fff" strokeWidth="1.6" opacity="0.6" strokeLinecap="round" />
    </g>
  );
}

function Earrings({ kind, earX }: { kind: AvatarConfig["earrings"]; earX: number }) {
  if (kind === "none") return null;
  const gold = "#d9a93a";
  return kind === "studs" ? (
    <g fill={gold}>
      <circle cx={earX - 1} cy="109" r="2.4" />
      <circle cx={201 - earX} cy="109" r="2.4" />
    </g>
  ) : (
    <g fill="none" stroke={gold} strokeWidth="2">
      <circle cx={earX - 1} cy="115" r="5.5" />
      <circle cx={201 - earX} cy="115" r="5.5" />
    </g>
  );
}
