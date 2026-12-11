/**
 * Ilustraciones vectoriales propias (sin imágenes externas): se adaptan al tema claro/oscuro
 * porque usan las variables de color de globals.css.
 */
import { cn } from "@/lib/utils";

const BUBBLES = [
  { x: 18, y: 40, w: 150, text: "Hello!", sub: "/həˈloʊ/", c: "var(--lang-en)", cls: "float-slow" },
  { x: 262, y: 22, w: 160, text: "Bonjour !", sub: "/bɔ̃.ʒuʁ/", c: "var(--lang-fr)", cls: "float-slower" },
  { x: 6, y: 248, w: 148, text: "¡Hola!", sub: "/ˈo.la/", c: "var(--lang-es)", cls: "float-slower" },
  { x: 268, y: 262, w: 150, text: "你好！", sub: "nǐ hǎo", c: "var(--lang-zh)", cls: "float-slow" },
] as const;

/** Portada: un globo con meridianos y cuatro saludos que orbitan alrededor. */
export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 430 380" className={cn("h-auto w-full", className)} role="img" aria-label="Saludos en inglés, francés, español y chino alrededor de un globo terráqueo">
      <defs>
        <linearGradient id="hero-globe" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--brand-1)" />
          <stop offset="0.6" stopColor="var(--brand-2)" />
          <stop offset="1" stopColor="var(--brand-3)" />
        </linearGradient>
        <radialGradient id="hero-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="var(--brand-2)" stopOpacity="0.28" />
          <stop offset="1" stopColor="var(--brand-2)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="215" cy="190" r="175" fill="url(#hero-glow)" />
      <ellipse cx="215" cy="190" rx="168" ry="58" fill="none" stroke="var(--brand-1)" strokeOpacity="0.25" strokeDasharray="4 7" transform="rotate(-14 215 190)" />
      <g>
        <circle cx="215" cy="190" r="92" fill="url(#hero-globe)" />
        <g fill="none" stroke="white" strokeOpacity="0.35" strokeWidth="1.5">
          <ellipse cx="215" cy="190" rx="92" ry="34" />
          <ellipse cx="215" cy="190" rx="92" ry="66" />
          <ellipse cx="215" cy="190" rx="34" ry="92" />
          <ellipse cx="215" cy="190" rx="66" ry="92" />
          <line x1="123" y1="190" x2="307" y2="190" />
          <line x1="215" y1="98" x2="215" y2="282" />
        </g>
        <path d="M170 150c14-10 30-8 40 2s4 22-8 26-20 14-12 26-10 18-24 8-18-30-10-44 0-14 14-18z" fill="white" fillOpacity="0.28" />
        <path d="M246 214c10-4 22 0 26 10s-4 20-16 22-20-4-20-14 2-14 10-18z" fill="white" fillOpacity="0.22" />
      </g>
      {/* Ondas de voz */}
      <g stroke="var(--brand-3)" strokeWidth="5" strokeLinecap="round">
        {[0, 1, 2, 3, 4].map((i) => (
          <line key={i} x1={188 + i * 13} x2={188 + i * 13} y1={322 - [8, 16, 24, 14, 6][i]} y2={322 + [8, 16, 24, 14, 6][i]} strokeOpacity={0.55 + i * 0.08} />
        ))}
      </g>
      {BUBBLES.map((b) => (
        <g key={b.text} className={b.cls} style={{ transformBox: "fill-box" }}>
          <rect x={b.x} y={b.y} width={b.w} height="66" rx="16" fill="var(--card)" stroke={b.c} strokeOpacity="0.45" strokeWidth="1.5" />
          <rect x={b.x} y={b.y} width="6" height="66" rx="3" fill={b.c} />
          <text x={b.x + 20} y={b.y + 30} fontSize="21" fontWeight="700" fill="var(--foreground)" style={{ fontFamily: "var(--font-sans), var(--font-cjk)" }}>{b.text}</text>
          <text x={b.x + 20} y={b.y + 52} fontSize="13" fill={b.c} style={{ fontFamily: "var(--font-ipa)" }}>{b.sub}</text>
        </g>
      ))}
      {/* Destellos */}
      <g fill="var(--brand-3)">
        <path d="M398 168l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" opacity="0.8" />
        <path d="M44 172l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="var(--brand-1)" opacity="0.7" />
      </g>
    </svg>
  );
}

/** Mini-ilustración de una corrección: el error subrayado y la forma correcta. */
export function CorrectionIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 170" className={cn("h-auto w-full", className)} role="img" aria-label="Ejemplo de corrección: «à le boulangerie» se corrige como «à la boulangerie»">
      <rect x="10" y="10" width="300" height="150" rx="18" fill="var(--card)" stroke="var(--border)" />
      <rect x="84" y="26" width="210" height="40" rx="14" fill="var(--learner)" />
      <text x="98" y="51" fontSize="14" fill="var(--learner-foreground)">Je vais à le boulangerie</text>
      <path d="M171 57 q3 -3 6 0 t6 0 t6 0 t6 0" fill="none" stroke="oklch(0.85 0.15 75)" strokeWidth="2" />
      <rect x="26" y="82" width="236" height="62" rx="14" fill="var(--muted)" />
      <circle cx="46" cy="102" r="9" fill="var(--success)" />
      <path d="M41.5 102l3 3 6-6" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round" />
      <text x="62" y="107" fontSize="13" fill="var(--foreground)" fontWeight="600">¡Casi! «boulangerie» es femenino</text>
      <text x="62" y="129" fontSize="13" fill="var(--muted-foreground)">→ à <tspan fill="var(--success)" fontWeight="700">la</tspan> boulangerie</text>
    </svg>
  );
}

/** Vocabulario: un abanico de tarjetas con emoji (la del frente, con su traducción). */
export function FlashcardsIllustration({ className }: { className?: string }) {
  const cards = [
    { r: -14, x: 40, c: "var(--lang-fr)", e: "🥐" },
    { r: -4, x: 80, c: "var(--lang-zh)", e: "🐼" },
    { r: 8, x: 122, c: "var(--lang-es)", e: "☀️" },
  ];
  return (
    <svg viewBox="0 0 280 190" className={cn("h-auto w-full", className)} role="img" aria-label="Tarjetas de vocabulario con emoji">
      {cards.map((k) => (
        <g key={k.e} transform={`rotate(${k.r} ${k.x + 55} 170)`}>
          <rect x={k.x} y="30" width="110" height="140" rx="16" fill="var(--card)" stroke={k.c} strokeOpacity="0.5" strokeWidth="1.5" />
          <rect x={k.x} y="30" width="110" height="8" rx="4" fill={k.c} />
          <text x={k.x + 55} y="110" textAnchor="middle" fontSize="44">{k.e}</text>
        </g>
      ))}
      <g transform="rotate(8 177 170)">
        <text x="177" y="150" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--foreground)">el sol</text>
      </g>
      <circle cx="246" cy="44" r="22" fill="var(--lvl-A1)" opacity="0.9" />
      <path d="M236 44l7 7 13-14" stroke="white" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Pronunciación: onda de voz con la curva de un tono y un micrófono. */
export function SoundIllustration({ className }: { className?: string }) {
  const bars = [10, 22, 36, 52, 40, 64, 48, 30, 56, 38, 24, 44, 28, 14];
  return (
    <svg viewBox="0 0 280 170" className={cn("h-auto w-full", className)} role="img" aria-label="Onda de voz y micrófono">
      <rect x="10" y="20" width="200" height="130" rx="18" fill="var(--card)" stroke="var(--border)" />
      {bars.map((h, i) => (
        <rect key={i} x={26 + i * 13} y={85 - h / 2} width="7" height={h} rx="3.5" fill={i < 9 ? "var(--lvl-C1)" : "var(--border)"} opacity={i < 9 ? 0.55 + i * 0.05 : 1} />
      ))}
      <path d="M26 128 C 70 128, 90 104, 120 110 S 170 134, 196 116" fill="none" stroke="var(--brand-3)" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 0" />
      <g transform="translate(222 52)">
        <circle cx="24" cy="34" r="34" fill="var(--lvl-C1)" opacity="0.15" />
        <rect x="14" y="8" width="20" height="36" rx="10" fill="var(--lvl-C1)" />
        <path d="M8 32a16 16 0 0 0 32 0M24 48v10M16 58h16" stroke="var(--lvl-C1)" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Gramática: bloques de palabras que encajan en una frase correcta. */
export function BlocksIllustration({ className }: { className?: string }) {
  const row1 = [{ t: "Je", w: 46, c: "var(--lvl-A1)" }, { t: "vais", w: 62, c: "var(--lvl-B1)" }, { t: "à la", w: 60, c: "var(--brand-3)" }];
  let x = 18;
  return (
    <svg viewBox="0 0 280 170" className={cn("h-auto w-full", className)} role="img" aria-label="Bloques de palabras que forman una frase">
      {row1.map((b) => {
        const g = (
          <g key={b.t}>
            <rect x={x} y="40" width={b.w} height="42" rx="12" fill={b.c} opacity="0.9" />
            <text x={x + b.w / 2} y="67" textAnchor="middle" fontSize="16" fontWeight="700" fill="white">{b.t}</text>
          </g>
        );
        x += b.w + 8;
        return g;
      })}
      <g className="float-slow" style={{ transformBox: "fill-box" }}>
        <rect x="70" y="100" width="128" height="42" rx="12" fill="var(--card)" stroke="var(--lvl-B2)" strokeWidth="2" strokeDasharray="5 4" />
        <text x="134" y="127" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--lvl-B2)">boulangerie</text>
      </g>
      <circle cx="238" cy="61" r="21" fill="var(--success)" />
      <path d="M228 61l7 7 13-14" stroke="white" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Cabecera de página de un módulo: texto a la izquierda e ilustración a la derecha. */
export function PageHero({ eyebrow, title, children, art, testId }: {
  eyebrow: string; title: React.ReactNode; children?: React.ReactNode; art?: React.ReactNode; testId?: string;
}) {
  return (
    <div className="bg-hero grid items-center gap-6 overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-sm md:grid-cols-[1fr_auto] md:p-8" data-testid={testId}>
      <div>
        <p className="text-sm font-semibold tracking-[0.16em] text-primary uppercase">{eyebrow}</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1>
        {children && <div className="mt-3 max-w-2xl text-muted-foreground">{children}</div>}
      </div>
      {art && <div className="hidden w-60 md:block">{art}</div>}
    </div>
  );
}
