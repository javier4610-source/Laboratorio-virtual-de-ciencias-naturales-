/**
 * Ilustraciones propias (SVG) para las clases: una escena por tema. Cada clase elige su tema en la
 * cabecera («## A1-1 · ¡Hola! · saludo»). Son decorativas pero llevan una descripción accesible.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const SKIN = ["#f2c9a0", "#d9a173", "#a86f45", "#ffd9b8"];
const INK = "#1f2937";

function Person({ x, y, s = 1, shirt, skin = 0, hair = INK, wave = false, long = false }: {
  x: number; y: number; s?: number; shirt: string; skin?: number; hair?: string; wave?: boolean; long?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-18 60 q0 -34 18 -34 q18 0 18 34 z" fill={shirt} />
      {wave ? <path d="M14 34 q14 -10 18 -30" stroke={shirt} strokeWidth="7" strokeLinecap="round" fill="none" /> : null}
      <circle cx="0" cy="10" r="13" fill={SKIN[skin % SKIN.length]} />
      <path d={long ? "M-14 12 q-2 -20 14 -20 q16 0 14 20 l3 16 q-6 -6 -8 -16 q-9 -6 -18 0 q-2 10 -8 16 z" : "M-13 8 q0 -16 13 -16 q13 0 13 16 q-6 -8 -13 -8 q-7 0 -13 8 z"} fill={hair} />
      <circle cx="-4.5" cy="11" r="1.6" fill={INK} />
      <circle cx="4.5" cy="11" r="1.6" fill={INK} />
      <path d="M-4 16 q4 3 8 0" stroke={INK} strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Bubble({ x, y, w = 56, text, flip = false }: { x: number; y: number; w?: number; text: string; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height="26" rx="12" fill="#fff" stroke="#cbd5e1" />
      <path d={flip ? `M${w - 16} 25 l6 8 l2 -8` : "M14 25 l-4 8 l10 -8"} fill="#fff" stroke="#cbd5e1" />
      <text x={w / 2} y="17.5" fontSize="12" fontWeight="700" textAnchor="middle" fill={INK} style={{ fontFamily: "var(--font-sans), var(--font-cjk)" }}>{text}</text>
    </g>
  );
}

const Sun = ({ x = 268, y = 36, r = 16 }: { x?: number; y?: number; r?: number }) => (
  <g>
    <circle cx={x} cy={y} r={r + 8} fill="#fde68a" opacity="0.45" />
    <circle cx={x} cy={y} r={r} fill="#fbbf24" />
  </g>
);
const Cloud = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 20 q0 -14 14 -14 q4 -10 16 -8 q10 -8 20 4 q14 0 14 14 q0 8 -8 8 h-50 q-6 0 -6 -4z" fill="#fff" opacity="0.92" />
);
const Tree = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-3" y="10" width="6" height="22" fill="#92400e" />
    <circle cx="0" cy="4" r="16" fill="#22c55e" />
    <circle cx="-8" cy="10" r="10" fill="#16a34a" />
  </g>
);
const Book = ({ x, y, c, w = 34, h = 8 }: { x: number; y: number; c: string; w?: number; h?: number }) => (
  <g><rect x={x} y={y} width={w} height={h} rx="1.5" fill={c} /><rect x={x + 3} y={y + 2} width={w - 6} height="1.5" fill="#fff" opacity="0.6" /></g>
);

function Scene({ sky, ground, children }: { sky: [string, string]; ground?: string; children: ReactNode }) {
  const id = `sky-${sky[0].slice(1)}${sky[1].slice(1)}`;
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${id})`} />
      {ground ? <rect y="142" width="320" height="38" fill={ground} /> : null}
      {children}
    </>
  );
}

const ART: Record<string, { label: string; draw: () => ReactNode }> = {
  saludo: {
    label: "Dos personas se saludan con la mano",
    draw: () => (
      <Scene sky={["#bfdbfe", "#eff6ff"]} ground="#bbf7d0">
        <Sun /><Cloud x={30} y={24} />
        <Person x={110} y={84} shirt="#6366f1" wave long hair="#78350f" />
        <Person x={210} y={84} shirt="#f97316" skin={1} wave />
        <Bubble x={56} y={40} text="¡Hola!" />
        <Bubble x={206} y={40} text="Hi!" flip />
      </Scene>
    ),
  },
  familia: {
    label: "Una familia delante de su casa",
    draw: () => (
      <Scene sky={["#fde68a", "#fef9c3"]} ground="#86efac">
        <path d="M200 70 l50 -36 l50 36 v72 h-100 z" fill="#fca5a5" />
        <path d="M192 74 l58 -44 l58 44" stroke="#b91c1c" strokeWidth="8" fill="none" strokeLinejoin="round" />
        <rect x="238" y="104" width="24" height="38" fill="#7c2d12" />
        <rect x="212" y="84" width="18" height="16" fill="#e0f2fe" />
        <Person x={60} y={84} shirt="#0ea5e9" skin={1} />
        <Person x={102} y={86} shirt="#ec4899" long hair="#92400e" />
        <Person x={140} y={104} s={0.7} shirt="#22c55e" skin={3} />
        <Person x={168} y={108} s={0.6} shirt="#eab308" long skin={3} hair="#b45309" />
      </Scene>
    ),
  },
  casa: {
    label: "Un salón con sofá, lámpara y ventana",
    draw: () => (
      <Scene sky={["#fef3c7", "#fffbeb"]} ground="#d6b98c">
        <rect x="190" y="26" width="90" height="62" rx="4" fill="#bae6fd" stroke="#fff" strokeWidth="5" />
        <line x1="235" y1="26" x2="235" y2="88" stroke="#fff" strokeWidth="4" />
        <rect x="40" y="96" width="130" height="34" rx="12" fill="#6366f1" />
        <rect x="32" y="84" width="24" height="52" rx="10" fill="#4f46e5" />
        <rect x="154" y="84" width="24" height="52" rx="10" fill="#4f46e5" />
        <rect x="60" y="80" width="40" height="22" rx="8" fill="#a5b4fc" />
        <line x1="214" y1="98" x2="214" y2="142" stroke="#57534e" strokeWidth="3" />
        <path d="M198 98 h32 l-8 -18 h-16 z" fill="#fbbf24" />
        <rect x="246" y="118" width="36" height="24" rx="3" fill="#a16207" />
        <circle cx="264" cy="108" r="9" fill="#22c55e" />
      </Scene>
    ),
  },
  rutina: {
    label: "Un despertador, una taza de café y el sol que sale",
    draw: () => (
      <Scene sky={["#fed7aa", "#fff7ed"]} ground="#e7e5e4">
        <Sun x={250} y={70} r={22} />
        <circle cx="90" cy="96" r="34" fill="#ef4444" />
        <circle cx="90" cy="96" r="27" fill="#fff" />
        <line x1="90" y1="96" x2="90" y2="78" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <line x1="90" y1="96" x2="104" y2="104" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <circle cx="66" cy="62" r="9" fill="#ef4444" /><circle cx="114" cy="62" r="9" fill="#ef4444" />
        <rect x="160" y="104" width="40" height="38" rx="6" fill="#fff" stroke="#a8a29e" />
        <path d="M200 112 q14 0 14 12 q0 10 -14 10" stroke="#a8a29e" strokeWidth="4" fill="none" />
        <path d="M172 94 q-6 -10 2 -18 M186 94 q-6 -10 2 -18" stroke="#a8a29e" strokeWidth="2.5" fill="none" />
      </Scene>
    ),
  },
  comida: {
    label: "Una mesa con pan, fruta y un plato",
    draw: () => (
      <Scene sky={["#fecaca", "#fff1f2"]} ground="#b45309">
        <rect y="118" width="320" height="24" fill="#d97706" />
        <ellipse cx="160" cy="112" rx="52" ry="14" fill="#fff" stroke="#e5e7eb" />
        <ellipse cx="160" cy="108" rx="30" ry="8" fill="#f97316" />
        <path d="M60 108 q30 -30 60 0 z" fill="#f59e0b" />
        <path d="M70 100 l6 -6 M86 96 l6 -6 M102 98 l6 -6" stroke="#b45309" strokeWidth="2" />
        <circle cx="236" cy="100" r="12" fill="#ef4444" /><circle cx="256" cy="104" r="10" fill="#84cc16" />
        <path d="M236 88 q2 -6 6 -6" stroke="#166534" strokeWidth="2" fill="none" />
        <rect x="270" y="72" width="16" height="40" rx="3" fill="#bae6fd" opacity="0.9" />
      </Scene>
    ),
  },
  cafe: {
    label: "Una cafetería con mesa, tazas y un toldo",
    draw: () => (
      <Scene sky={["#ddd6fe", "#f5f3ff"]} ground="#e7e5e4">
        <path d="M20 30 h280 v18 q-17 12 -35 0 q-17 12 -35 0 q-17 12 -35 0 q-17 12 -35 0 q-17 12 -35 0 q-17 12 -35 0 q-17 12 -35 0 q-17 12 -35 0 z" fill="#ef4444" />
        <path d="M55 30 v18 M125 30 v18 M195 30 v18 M265 30 v18" stroke="#fff" strokeWidth="14" opacity="0.5" />
        <rect x="110" y="104" width="100" height="8" rx="3" fill="#78350f" />
        <rect x="156" y="112" width="8" height="30" fill="#78350f" />
        <rect x="126" y="88" width="20" height="16" rx="3" fill="#fff" stroke="#a8a29e" />
        <rect x="174" y="88" width="20" height="16" rx="3" fill="#fff" stroke="#a8a29e" />
        <Person x={70} y={80} shirt="#14b8a6" long hair="#1f2937" />
        <Person x={252} y={80} shirt="#8b5cf6" skin={2} />
      </Scene>
    ),
  },
  compras: {
    label: "Una tienda con escaparate y bolsas de la compra",
    draw: () => (
      <Scene sky={["#bbf7d0", "#f0fdf4"]} ground="#d6d3d1">
        <rect x="40" y="40" width="160" height="102" fill="#fef3c7" />
        <path d="M34 40 h172 l-8 -16 h-156 z" fill="#16a34a" />
        <rect x="56" y="62" width="70" height="50" fill="#bae6fd" />
        <rect x="140" y="70" width="44" height="72" fill="#92400e" />
        <path d="M232 100 h40 l-4 42 h-32 z" fill="#f472b6" />
        <path d="M242 100 q10 -16 20 0" stroke="#be185d" strokeWidth="3" fill="none" />
        <path d="M272 112 h30 l-3 30 h-24 z" fill="#60a5fa" />
        <text x="91" y="92" fontSize="12" fontWeight="700" textAnchor="middle" fill="#0f766e">-20%</text>
      </Scene>
    ),
  },
  ciudad: {
    label: "Edificios de una ciudad con una calle y árboles",
    draw: () => (
      <Scene sky={["#93c5fd", "#e0f2fe"]} ground="#9ca3af">
        <Cloud x={200} y={20} s={0.9} />
        {[[20, 50, 46, "#64748b"], [70, 30, 50, "#475569"], [126, 64, 40, "#94a3b8"], [172, 40, 54, "#334155"], [232, 58, 44, "#64748b"], [278, 36, 36, "#475569"]].map(([x, top, w, c]) => (
          <g key={x as number}>
            <rect x={x as number} y={top as number} width={w as number} height={142 - (top as number)} fill={c as string} />
            {Array.from({ length: 4 }).map((_, r) => (
              <rect key={r} x={(x as number) + 8} y={(top as number) + 10 + r * 18} width={(w as number) - 16} height="8" fill="#fde68a" opacity="0.7" />
            ))}
          </g>
        ))}
        <rect y="156" width="320" height="4" fill="#fff" opacity="0.7" />
        <Tree x={110} y={120} s={0.8} /><Tree x={226} y={120} s={0.8} />
      </Scene>
    ),
  },
  viaje: {
    label: "Una maleta, un avión y un mapa con un destino marcado",
    draw: () => (
      <Scene sky={["#a5f3fc", "#ecfeff"]} ground="#fde68a">
        <Cloud x={20} y={30} /><Cloud x={150} y={16} s={0.7} />
        <path d="M200 50 l70 -12 q12 -2 10 6 l-30 12 l-14 24 l-8 2 l4 -20 l-26 8 l-8 10 l-6 0 l4 -14 z" fill="#fff" stroke="#0ea5e9" strokeWidth="2" />
        <rect x="50" y="86" width="70" height="56" rx="8" fill="#f97316" />
        <rect x="74" y="76" width="22" height="12" rx="4" fill="none" stroke="#9a3412" strokeWidth="4" />
        <line x1="66" y1="96" x2="66" y2="134" stroke="#fff" strokeWidth="3" opacity="0.6" />
        <rect x="160" y="100" width="110" height="42" rx="4" fill="#fff" stroke="#d6d3d1" />
        <path d="M168 128 q20 -24 40 -6 t52 -12" stroke="#22c55e" strokeWidth="3" fill="none" strokeDasharray="5 4" />
        <path d="M258 98 q-10 0 -10 10 q0 8 10 18 q10 -10 10 -18 q0 -10 -10 -10z" fill="#ef4444" />
      </Scene>
    ),
  },
  transporte: {
    label: "Un tren y un autobús",
    draw: () => (
      <Scene sky={["#c7d2fe", "#eef2ff"]} ground="#a3a3a3">
        <rect y="138" width="320" height="4" fill="#57534e" />
        <rect x="24" y="70" width="150" height="62" rx="16" fill="#2563eb" />
        <rect x="36" y="82" width="30" height="22" rx="4" fill="#dbeafe" />
        <rect x="74" y="82" width="30" height="22" rx="4" fill="#dbeafe" />
        <rect x="112" y="82" width="30" height="22" rx="4" fill="#dbeafe" />
        <circle cx="54" cy="136" r="8" fill={INK} /><circle cx="144" cy="136" r="8" fill={INK} />
        <rect x="196" y="84" width="104" height="50" rx="8" fill="#facc15" />
        <rect x="206" y="94" width="24" height="18" rx="3" fill="#fff" />
        <rect x="236" y="94" width="24" height="18" rx="3" fill="#fff" />
        <rect x="266" y="94" width="24" height="18" rx="3" fill="#fff" />
        <circle cx="220" cy="136" r="8" fill={INK} /><circle cx="280" cy="136" r="8" fill={INK} />
      </Scene>
    ),
  },
  clima: {
    label: "Sol, nubes y lluvia",
    draw: () => (
      <Scene sky={["#7dd3fc", "#e0f2fe"]} ground="#86efac">
        <Sun x={80} y={60} r={24} />
        <Cloud x={150} y={36} s={1.4} />
        <g stroke="#2563eb" strokeWidth="3" strokeLinecap="round">
          {[170, 190, 210, 230].map((x, i) => <line key={x} x1={x} y1={86 + (i % 2) * 6} x2={x - 6} y2={102 + (i % 2) * 6} />)}
        </g>
        <path d="M250 120 a26 26 0 0 1 52 0 z" fill="#ec4899" />
        <line x1="276" y1="120" x2="276" y2="142" stroke={INK} strokeWidth="3" />
      </Scene>
    ),
  },
  escuela: {
    label: "Una pizarra, libros y un lápiz en un aula",
    draw: () => (
      <Scene sky={["#fef9c3", "#fefce8"]} ground="#d6b98c">
        <rect x="40" y="26" width="170" height="92" rx="4" fill="#166534" stroke="#92400e" strokeWidth="6" />
        <text x="60" y="62" fontSize="16" fill="#fff" style={{ fontFamily: "var(--font-sans)" }}>A b c · 1 2 3</text>
        <path d="M60 86 q30 -14 60 0 t60 0" stroke="#fff" strokeWidth="2" fill="none" opacity="0.8" />
        <Book x={230} y={118} c="#ef4444" w={56} h={10} />
        <Book x={236} y={108} c="#3b82f6" w={48} h={10} />
        <Book x={232} y={98} c="#f59e0b" w={52} h={10} />
        <path d="M240 70 l40 -30 l6 6 l-40 30 l-8 2 z" fill="#facc15" stroke="#a16207" />
      </Scene>
    ),
  },
  trabajo: {
    label: "Una oficina con escritorio y ordenador",
    draw: () => (
      <Scene sky={["#e0e7ff", "#f8fafc"]} ground="#cbd5e1">
        <rect x="40" y="110" width="200" height="10" rx="3" fill="#78716c" />
        <rect x="56" y="120" width="8" height="22" fill="#78716c" /><rect x="216" y="120" width="8" height="22" fill="#78716c" />
        <rect x="100" y="62" width="80" height="48" rx="4" fill={INK} />
        <rect x="106" y="68" width="68" height="36" fill="#38bdf8" />
        <path d="M112 96 l14 -12 l12 8 l16 -16 l14 10" stroke="#fff" strokeWidth="2.5" fill="none" />
        <rect x="196" y="96" width="16" height="14" rx="3" fill="#fff" stroke="#a8a29e" />
        <Person x={270} y={84} shirt="#0f766e" skin={2} />
        <rect x="248" y="50" width="22" height="30" fill="#bbf7d0" stroke="#16a34a" />
      </Scene>
    ),
  },
  salud: {
    label: "Una consulta médica con una cruz y un corazón",
    draw: () => (
      <Scene sky={["#ccfbf1", "#f0fdfa"]} ground="#e2e8f0">
        <rect x="40" y="40" width="64" height="64" rx="14" fill="#fff" stroke="#14b8a6" strokeWidth="3" />
        <path d="M64 52 h16 v14 h14 v16 h-14 v14 h-16 v-14 h-14 v-16 h14 z" fill="#ef4444" />
        <path d="M160 70 q-20 -24 -36 -6 q-14 18 36 50 q50 -32 36 -50 q-16 -18 -36 6z" fill="#f43f5e" />
        <path d="M128 80 h14 l6 -10 l8 22 l6 -12 h20" stroke="#fff" strokeWidth="3" fill="none" />
        <Person x={250} y={82} shirt="#f8fafc" skin={1} long hair="#1f2937" />
        <path d="M240 108 q-6 14 8 18" stroke="#334155" strokeWidth="3" fill="none" />
        <circle cx="250" cy="128" r="4" fill="#334155" />
      </Scene>
    ),
  },
  deporte: {
    label: "Un balón, una pista y una meta",
    draw: () => (
      <Scene sky={["#bae6fd", "#f0f9ff"]} ground="#4ade80">
        <path d="M0 158 q160 -30 320 0" stroke="#fff" strokeWidth="3" fill="none" opacity="0.8" />
        <rect x="230" y="70" width="70" height="72" fill="none" stroke="#fff" strokeWidth="5" />
        <path d="M230 70 l14 14 h42 l14 -14 M244 84 v58 M286 84 v58" stroke="#fff" strokeWidth="1.5" opacity="0.7" />
        <circle cx="120" cy="124" r="18" fill="#fff" stroke={INK} strokeWidth="2" />
        <path d="M120 112 l8 6 l-3 9 h-10 l-3 -9 z" fill={INK} />
        <Person x={60} y={82} shirt="#ef4444" skin={2} />
        <Sun x={60} y={30} r={12} />
      </Scene>
    ),
  },
  ocio: {
    label: "Una guitarra, notas musicales y una entrada de cine",
    draw: () => (
      <Scene sky={["#f5d0fe", "#fdf4ff"]} ground="#c4b5fd">
        <ellipse cx="96" cy="118" rx="30" ry="22" fill="#d97706" />
        <ellipse cx="96" cy="96" rx="20" ry="16" fill="#d97706" />
        <circle cx="96" cy="110" r="7" fill="#78350f" />
        <rect x="92" y="30" width="8" height="70" fill="#78350f" />
        <g fill="#7c3aed">
          <path d="M160 40 v30 a8 6 0 1 1 -4 -6 v-30 l24 -6 v30 a8 6 0 1 1 -4 -6 v-20 z" />
          <path d="M150 100 v22 a7 5 0 1 1 -4 -5 v-17 z" />
        </g>
        <rect x="216" y="70" width="80" height="44" rx="6" fill="#facc15" />
        <circle cx="216" cy="92" r="7" fill="#c4b5fd" /><circle cx="296" cy="92" r="7" fill="#c4b5fd" />
        <text x="256" y="97" fontSize="13" fontWeight="800" textAnchor="middle" fill="#7c2d12">CINE</text>
      </Scene>
    ),
  },
  naturaleza: {
    label: "Montañas, un lago y árboles",
    draw: () => (
      <Scene sky={["#a7f3d0", "#ecfdf5"]} ground="#4ade80">
        <path d="M0 142 l70 -90 l50 60 l40 -40 l70 70 l40 -50 l50 50 z" fill="#64748b" />
        <path d="M70 52 l-16 20 h32 z M160 72 l-12 12 h24 z" fill="#fff" />
        <ellipse cx="170" cy="156" rx="90" ry="12" fill="#38bdf8" />
        <Tree x={40} y={112} /><Tree x={280} y={112} s={1.1} /><Tree x={250} y={118} s={0.8} />
        <Sun x={270} y={34} r={14} />
      </Scene>
    ),
  },
  tecnologia: {
    label: "Un móvil, un portátil y una señal wifi",
    draw: () => (
      <Scene sky={["#cffafe", "#f8fafc"]} ground="#e2e8f0">
        <rect x="40" y="62" width="120" height="70" rx="6" fill="#334155" />
        <rect x="48" y="70" width="104" height="54" fill="#22d3ee" />
        <rect x="28" y="132" width="144" height="8" rx="3" fill="#64748b" />
        <rect x="196" y="56" width="48" height="84" rx="10" fill={INK} />
        <rect x="201" y="64" width="38" height="64" rx="3" fill="#a78bfa" />
        <g stroke="#0ea5e9" strokeWidth="5" fill="none" strokeLinecap="round">
          <path d="M262 52 q24 -24 48 0" /><path d="M270 62 q16 -14 32 0" />
        </g>
        <circle cx="286" cy="72" r="4" fill="#0ea5e9" />
      </Scene>
    ),
  },
  telefono: {
    label: "Una persona habla por teléfono",
    draw: () => (
      <Scene sky={["#fbcfe8", "#fdf2f8"]} ground="#fecdd3">
        <Person x={110} y={78} shirt="#0ea5e9" long hair="#7c2d12" />
        <rect x="126" y="80" width="10" height="22" rx="4" fill={INK} transform="rotate(20 131 91)" />
        <Bubble x={150} y={36} w={84} text="¿Diga?" />
        <rect x="220" y="100" width="70" height="42" rx="10" fill="#be185d" />
        <path d="M228 100 q27 -24 54 0" stroke="#be185d" strokeWidth="10" fill="none" strokeLinecap="round" />
        <circle cx="255" cy="121" r="10" fill="#fff" opacity="0.8" />
      </Scene>
    ),
  },
  recuerdos: {
    label: "Fotografías antiguas en un álbum",
    draw: () => (
      <Scene sky={["#fde68a", "#fffbeb"]} ground="#d6b98c">
        <rect x="50" y="40" width="220" height="100" rx="6" fill="#92400e" />
        <rect x="60" y="48" width="98" height="84" fill="#fef3c7" />
        <rect x="162" y="48" width="98" height="84" fill="#fef3c7" />
        <g transform="rotate(-6 100 86)"><rect x="72" y="58" width="60" height="50" fill="#fff" stroke="#d6d3d1" /><rect x="78" y="64" width="48" height="34" fill="#93c5fd" /><Tree x={100} y={74} s={0.5} /></g>
        <g transform="rotate(5 210 86)"><rect x="180" y="60" width="60" height="50" fill="#fff" stroke="#d6d3d1" /><rect x="186" y="66" width="48" height="34" fill="#fcd34d" /><Person x={210} y={70} s={0.45} shirt="#ef4444" skin={3} /></g>
      </Scene>
    ),
  },
  fiesta: {
    label: "Globos y una tarta de celebración",
    draw: () => (
      <Scene sky={["#fecdd3", "#fff1f2"]} ground="#fde68a">
        {[[60, "#ef4444"], [92, "#3b82f6"], [240, "#22c55e"], [272, "#a855f7"]].map(([x, c], i) => (
          <g key={x as number}>
            <ellipse cx={x as number} cy={44 + (i % 2) * 10} rx="16" ry="20" fill={c as string} />
            <path d={`M${x} ${64 + (i % 2) * 10} q6 24 -2 50`} stroke="#9ca3af" fill="none" />
          </g>
        ))}
        <rect x="120" y="96" width="80" height="46" rx="6" fill="#f9a8d4" />
        <rect x="120" y="96" width="80" height="12" rx="6" fill="#fff" />
        <rect x="140" y="80" width="4" height="16" fill="#60a5fa" /><rect x="158" y="80" width="4" height="16" fill="#facc15" /><rect x="176" y="80" width="4" height="16" fill="#34d399" />
        <path d="M142 74 q-3 -4 0 -8 q3 4 0 8 M160 74 q-3 -4 0 -8 q3 4 0 8 M178 74 q-3 -4 0 -8 q3 4 0 8" fill="#f97316" />
      </Scene>
    ),
  },
  noticias: {
    label: "Un periódico y un micrófono de reportero",
    draw: () => (
      <Scene sky={["#e5e7eb", "#f9fafb"]} ground="#d1d5db">
        <rect x="40" y="36" width="140" height="104" rx="4" fill="#fff" stroke="#9ca3af" />
        <rect x="52" y="48" width="116" height="14" fill={INK} />
        <rect x="52" y="70" width="54" height="40" fill="#93c5fd" />
        {[70, 80, 90, 100, 110, 120, 128].map((y) => <rect key={y} x={y > 110 ? 52 : 114} y={y} width={y > 110 ? 116 : 54} height="4" fill="#d1d5db" />)}
        <rect x="236" y="90" width="12" height="52" rx="4" fill={INK} />
        <ellipse cx="242" cy="78" rx="18" ry="22" fill="#6b7280" />
        <path d="M228 70 h28 M226 80 h32 M228 90 h28" stroke="#9ca3af" strokeWidth="2" />
        <rect x="230" y="100" width="24" height="10" fill="#ef4444" />
      </Scene>
    ),
  },
  medioambiente: {
    label: "La Tierra con una hoja y un aerogenerador",
    draw: () => (
      <Scene sky={["#bbf7d0", "#f0fdf4"]} ground="#86efac">
        <circle cx="110" cy="86" r="46" fill="#38bdf8" />
        <path d="M84 60 q20 -6 30 8 q-6 14 -24 12 q-14 12 -6 26 q-16 -10 -14 -28 q2 -12 14 -18z M124 104 q14 -4 20 8 q-8 12 -22 6z" fill="#22c55e" />
        <path d="M150 50 q30 -20 40 10 q-24 14 -40 -10z" fill="#16a34a" />
        <line x1="250" y1="66" x2="250" y2="142" stroke="#e5e7eb" strokeWidth="6" />
        <g fill="#fff" stroke="#cbd5e1">
          <path d="M250 66 l-4 -44 l8 0 z" /><path d="M250 66 l38 22 l-4 7 z" /><path d="M250 66 l-38 22 l4 7 z" />
        </g>
        <circle cx="250" cy="66" r="5" fill="#94a3b8" />
      </Scene>
    ),
  },
  cultura: {
    label: "Un museo con columnas y un cuadro",
    draw: () => (
      <Scene sky={["#e9d5ff", "#faf5ff"]} ground="#e7e5e4">
        <path d="M30 56 l90 -32 l90 32 z" fill="#d6d3d1" />
        <rect x="30" y="56" width="180" height="10" fill="#a8a29e" />
        {[44, 82, 120, 158, 196].map((x) => <rect key={x} x={x - 6} y="66" width="12" height="70" fill="#f5f5f4" stroke="#d6d3d1" />)}
        <rect x="24" y="136" width="192" height="6" fill="#a8a29e" />
        <rect x="236" y="50" width="64" height="76" fill="#b45309" />
        <rect x="244" y="58" width="48" height="60" fill="#fde68a" />
        <circle cx="260" cy="78" r="8" fill="#f97316" />
        <path d="M244 118 l16 -22 l12 12 l8 -8 l12 18 z" fill="#16a34a" />
      </Scene>
    ),
  },
  debate: {
    label: "Un atril y personas que debaten",
    draw: () => (
      <Scene sky={["#dbeafe", "#f8fafc"]} ground="#cbd5e1">
        <path d="M130 90 h60 l-8 52 h-44 z" fill="#1e3a8a" />
        <rect x="124" y="84" width="72" height="10" rx="3" fill="#1e40af" />
        <line x1="160" y1="84" x2="170" y2="66" stroke={INK} strokeWidth="3" /><circle cx="171" cy="63" r="4" fill={INK} />
        <Person x={160} y={36} s={0.8} shirt="#ef4444" skin={1} />
        <Person x={56} y={84} shirt="#0ea5e9" long hair="#78350f" />
        <Person x={266} y={84} shirt="#22c55e" skin={2} />
        <Bubble x={20} y={40} w={46} text="?" />
        <Bubble x={250} y={40} w={46} text="!" flip />
      </Scene>
    ),
  },
  negocios: {
    label: "Un gráfico que sube, monedas y un apretón de manos",
    draw: () => (
      <Scene sky={["#d1fae5", "#f8fafc"]} ground="#e2e8f0">
        <rect x="36" y="34" width="140" height="100" rx="6" fill="#fff" stroke="#cbd5e1" />
        {[[52, 40], [80, 58], [108, 50], [136, 78]].map(([x, h]) => <rect key={x} x={x} y={124 - h} width="20" height={h} fill="#10b981" />)}
        <path d="M54 92 l28 -18 l28 8 l30 -30" stroke="#f59e0b" strokeWidth="3" fill="none" />
        <g fill="#facc15" stroke="#a16207">
          <ellipse cx="226" cy="130" rx="22" ry="7" /><ellipse cx="226" cy="122" rx="22" ry="7" /><ellipse cx="226" cy="114" rx="22" ry="7" />
        </g>
        <path d="M250 70 l22 -10 l20 10 l-20 14 z" fill={SKIN[1]} />
        <path d="M250 70 l-14 -8 M292 70 l14 -8" stroke="#334155" strokeWidth="10" strokeLinecap="round" />
      </Scene>
    ),
  },
  libros: {
    label: "Una pila de libros y una pluma",
    draw: () => (
      <Scene sky={["#fef3c7", "#fffbeb"]} ground="#a16207">
        <Book x={70} y={124} c="#7c3aed" w={120} h={16} />
        <Book x={80} y={108} c="#0ea5e9" w={104} h={16} />
        <Book x={66} y={92} c="#ef4444" w={116} h={16} />
        <Book x={84} y={76} c="#16a34a" w={96} h={16} />
        <path d="M230 40 q40 10 30 60 l-26 32 l-6 -4 l18 -32 q-30 -10 -16 -56z" fill="#fff" stroke="#9ca3af" />
        <line x1="234" y1="130" x2="252" y2="96" stroke="#334155" strokeWidth="2" />
        <rect x="216" y="128" width="30" height="14" rx="3" fill="#1f2937" />
      </Scene>
    ),
  },
  amistad: {
    label: "Dos amigos con un corazón",
    draw: () => (
      <Scene sky={["#fbcfe8", "#fff1f2"]} ground="#fda4af">
        <Person x={120} y={84} shirt="#f43f5e" long hair="#1f2937" skin={2} />
        <Person x={200} y={84} shirt="#3b82f6" skin={0} hair="#92400e" />
        <path d="M160 42 q-10 -14 -20 -4 q-8 10 20 28 q28 -18 20 -28 q-10 -10 -20 4z" fill="#e11d48" />
        <path d="M134 120 q26 14 52 0" stroke="#fff" strokeWidth="4" fill="none" opacity="0.8" />
      </Scene>
    ),
  },
  restaurante: {
    label: "Un plato con cubiertos y la carta de un restaurante",
    draw: () => (
      <Scene sky={["#fed7aa", "#fff7ed"]} ground="#7c2d12">
        <rect y="118" width="320" height="24" fill="#fff" />
        <circle cx="160" cy="96" r="34" fill="#fff" stroke="#e5e7eb" strokeWidth="3" />
        <circle cx="160" cy="96" r="22" fill="#fde68a" />
        <path d="M150 92 q10 -10 20 0 q-10 10 -20 0z" fill="#16a34a" />
        <path d="M110 66 v60 M104 66 v18 q6 6 12 0 v-18" stroke="#9ca3af" strokeWidth="3" fill="none" />
        <path d="M210 66 q10 10 0 28 v32" stroke="#9ca3af" strokeWidth="4" fill="none" />
        <rect x="236" y="40" width="58" height="76" rx="4" fill="#fef3c7" stroke="#a16207" />
        <text x="265" y="58" fontSize="10" fontWeight="800" textAnchor="middle" fill="#7c2d12">MENÚ</text>
        {[68, 78, 88, 98].map((y) => <rect key={y} x="244" y={y} width="42" height="3" fill="#d6b98c" />)}
      </Scene>
    ),
  },
  historia: {
    label: "Un castillo antiguo con una bandera",
    draw: () => (
      <Scene sky={["#fde68a", "#fef9c3"]} ground="#a3e635">
        <rect x="90" y="60" width="140" height="82" fill="#a8a29e" />
        {[90, 110, 130, 150, 170, 190, 210].map((x) => <rect key={x} x={x} y="50" width="12" height="12" fill="#a8a29e" />)}
        <rect x="70" y="40" width="34" height="102" fill="#78716c" />
        <rect x="216" y="40" width="34" height="102" fill="#78716c" />
        <path d="M144 142 v-30 q16 -20 32 0 v30 z" fill="#57534e" />
        <line x1="87" y1="40" x2="87" y2="14" stroke={INK} strokeWidth="2" />
        <path d="M87 14 h22 l-6 6 l6 6 h-22z" fill="#ef4444" />
      </Scene>
    ),
  },
  ciencia: {
    label: "Un matraz de laboratorio y un átomo",
    draw: () => (
      <Scene sky={["#cffafe", "#ecfeff"]} ground="#e2e8f0">
        <path d="M80 40 h24 v30 l26 56 q4 12 -10 12 h-56 q-14 0 -10 -12 l26 -56z" fill="#fff" stroke="#94a3b8" strokeWidth="2" />
        <path d="M62 112 h60 l8 14 q4 12 -10 12 h-56 q-14 0 -10 -12z" fill="#a855f7" opacity="0.8" />
        <circle cx="82" cy="100" r="4" fill="#fff" /><circle cx="96" cy="90" r="3" fill="#fff" />
        <g fill="none" stroke="#0ea5e9" strokeWidth="2.5">
          <ellipse cx="236" cy="86" rx="50" ry="18" /><ellipse cx="236" cy="86" rx="50" ry="18" transform="rotate(60 236 86)" /><ellipse cx="236" cy="86" rx="50" ry="18" transform="rotate(-60 236 86)" />
        </g>
        <circle cx="236" cy="86" r="8" fill="#f43f5e" />
      </Scene>
    ),
  },
};

export const LESSON_THEMES = Object.keys(ART);

export function LessonArt({ theme, className }: { theme: string; className?: string }) {
  const art = ART[theme] ?? ART.saludo;
  return (
    <svg viewBox="0 0 320 180" className={cn("h-auto w-full", className)} role="img" aria-label={art.label} data-testid="lesson-art" data-theme={theme}>
      {art.draw()}
    </svg>
  );
}
