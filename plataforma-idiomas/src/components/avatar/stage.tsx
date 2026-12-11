"use client";
/**
 * Escenario: Lía y el estudiante frente a frente sobre un decorado según la situación
 * (aula, cafetería, hotel, estación, farmacia, oficina…). Lía mueve la boca mientras habla,
 * piensa mientras escribe y celebra cuando se cumple un objetivo.
 */
import Link from "next/link";
import { Pencil } from "lucide-react";
import { AvatarPortrait } from "./portrait";
import { useStudentAvatar } from "@/lib/avatar/store";
import { DEFAULT_STUDENT, LIA, type Mood } from "@/lib/avatar/types";
import type { Scenario } from "@/lib/roleplay/scenarios";
import { cn } from "@/lib/utils";

export type Backdrop = Scenario["domain"] | "aula";

const SKY: Record<Backdrop, [string, string]> = {
  aula: ["#e0e7ff", "#f5f3ff"],
  food: ["#fde7d4", "#fff4e8"],
  travel: ["#dbeafe", "#eef6ff"],
  transport: ["#e2e8f0", "#f1f5f9"],
  health: ["#dcfce7", "#f0fdf4"],
  services: ["#ede9fe", "#f5f3ff"],
  work: ["#e0f2fe", "#f0f9ff"],
};

/** Decorado ilustrado (sin texto: es decorativo). */
export function StageBackdrop({ kind, className }: { kind: Backdrop; className?: string }) {
  const [a, b] = SKY[kind];
  return (
    <svg viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" aria-hidden className={cn("absolute inset-0 size-full", className)}>
      <defs>
        <linearGradient id={`sky-${kind}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="320" height="160" fill={`url(#sky-${kind})`} />
      {kind === "aula" && (
        <g>
          <rect x="92" y="20" width="136" height="70" rx="4" fill="#2f4f45" stroke="#8b6b4a" strokeWidth="5" />
          <path d="M108 40h40M108 52h64M108 64h28" stroke="#e8f3ee" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
          <text x="186" y="70" fontSize="18" fill="#e8f3ee" opacity="0.8">Aa</text>
          <circle cx="40" cy="36" r="14" fill="#fff" stroke="#94a3b8" strokeWidth="2" />
          <path d="M40 36V28M40 36l6 4" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
          <rect x="262" y="30" width="38" height="56" rx="3" fill="#c7d2fe" />
          <rect x="266" y="34" width="10" height="48" fill="#fca5a5" /><rect x="278" y="40" width="8" height="42" fill="#fde68a" /><rect x="288" y="36" width="8" height="46" fill="#86efac" />
        </g>
      )}
      {kind === "food" && (
        <g>
          <rect x="0" y="14" width="320" height="18" fill="#9a3412" opacity="0.85" />
          {[20, 60, 100, 140, 180, 220, 260, 300].map((x) => <path key={x} d={`M${x - 20} 32h40l-20 12z`} fill="#fff" opacity="0.8" />)}
          <rect x="110" y="48" width="100" height="40" rx="6" fill="#57534e" />
          <path d="M124 60h72M124 70h50M124 80h60" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
          <path d="M30 78h24v10a12 12 0 0 1-24 0z" fill="#fff" stroke="#78350f" strokeWidth="2" /><path d="M54 82a6 6 0 0 1 0 10" stroke="#78350f" strokeWidth="2" fill="none" />
          <path d="M36 70q4-6 0-12M44 70q4-6 0-12" stroke="#a8a29e" strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle cx="276" cy="78" r="16" fill="#fbbf24" /><circle cx="276" cy="78" r="9" fill="#f59e0b" />
        </g>
      )}
      {kind === "travel" && (
        <g>
          <rect x="24" y="22" width="120" height="70" rx="10" fill="#bae6fd" stroke="#fff" strokeWidth="6" />
          <path d="M40 70l24-22 20 16 18-12 26 18z" fill="#7dd3fc" />
          <path d="M70 40l30 6-30 6 6-6z" fill="#fff" />
          <rect x="196" y="40" width="96" height="52" rx="6" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
          <rect x="210" y="54" width="28" height="20" rx="3" fill="#fde68a" /><path d="M250 58h30M250 66h24" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
          <circle cx="292" cy="24" r="10" fill="#fcd34d" />
        </g>
      )}
      {kind === "transport" && (
        <g>
          <rect x="0" y="88" width="320" height="6" fill="#94a3b8" />
          <rect x="30" y="40" width="200" height="44" rx="12" fill="#2563eb" />
          {[48, 88, 128, 168].map((x) => <rect key={x} x={x} y="50" width="28" height="18" rx="3" fill="#dbeafe" />)}
          <rect x="30" y="72" width="200" height="4" fill="#facc15" />
          <rect x="248" y="18" width="56" height="30" rx="4" fill="#0f172a" />
          <path d="M256 28h20M256 38h36" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {kind === "health" && (
        <g>
          <rect x="132" y="18" width="56" height="56" rx="10" fill="#16a34a" />
          <path d="M160 30v32M144 46h32" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
          {[0, 1, 2].map((r) => (
            <g key={r}>
              <rect x="14" y={22 + r * 24} width="90" height="4" fill="#d6d3d1" />
              {[0, 1, 2, 3].map((k) => <rect key={k} x={20 + k * 20} y={8 + r * 24} width="12" height="14" rx="2" fill={["#fca5a5", "#93c5fd", "#fde68a", "#c4b5fd"][(k + r) % 4]} />)}
            </g>
          ))}
          <rect x="226" y="24" width="80" height="60" rx="6" fill="#fff" stroke="#bbf7d0" strokeWidth="3" />
          <path d="M240 44h52M240 56h40M240 68h46" stroke="#86efac" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {kind === "services" && (
        <g>
          <rect x="20" y="24" width="90" height="64" rx="6" fill="#fff" stroke="#c4b5fd" strokeWidth="3" />
          <path d="M34 42h60M34 54h44M34 66h52" stroke="#a78bfa" strokeWidth="3" strokeLinecap="round" />
          <circle cx="160" cy="44" r="22" fill="#fff" stroke="#8b5cf6" strokeWidth="3" />
          <path d="M160 44V30M160 44l10 6" stroke="#4c1d95" strokeWidth="3" strokeLinecap="round" />
          <rect x="214" y="30" width="86" height="58" rx="6" fill="#ddd6fe" />
          <rect x="226" y="42" width="24" height="34" rx="3" fill="#fff" /><rect x="262" y="42" width="24" height="34" rx="3" fill="#fff" />
        </g>
      )}
      {kind === "work" && (
        <g>
          <rect x="20" y="16" width="160" height="80" rx="6" fill="#bae6fd" stroke="#fff" strokeWidth="5" />
          {[30, 52, 74, 100, 122, 146].map((x, i) => <rect key={x} x={x} y={96 - (30 + ((i * 17) % 34))} width="18" height={30 + ((i * 17) % 34)} fill="#64748b" opacity={0.55 + (i % 3) * 0.12} />)}
          <rect x="214" y="30" width="80" height="50" rx="5" fill="#1e293b" />
          <path d="M226 64l14-12 12 8 18-18 14 10" stroke="#38bdf8" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="300" cy="96" r="12" fill="#22c55e" /><rect x="298" y="96" width="4" height="20" fill="#78350f" />
        </g>
      )}
      {/* Mostrador o suelo */}
      <rect x="0" y="118" width="320" height="42" fill={kind === "aula" ? "#c4a07a" : kind === "food" ? "#7c4a2d" : "#cbd5e1"} />
      <rect x="0" y="118" width="320" height="5" fill="#000" opacity="0.08" />
    </svg>
  );
}

/** Lía y el estudiante en escena. */
export function TutorStage({
  backdrop, speaking, mood, studentMood = "neutral", caption, compact = false, className,
}: {
  backdrop: Backdrop;
  speaking: boolean;
  mood: Mood;
  studentMood?: Mood;
  caption?: string;
  compact?: boolean;
  className?: string;
}) {
  const [student] = useStudentAvatar();
  const size = compact ? 60 : 100;
  return (
    <figure className={cn("relative overflow-hidden rounded-2xl border border-border shadow-sm", className)} data-testid="tutor-stage" data-speaking={speaking || undefined}>
      <StageBackdrop kind={backdrop} />
      {!compact && caption && (
        <p className="absolute inset-x-0 top-2 z-10 mx-auto w-fit max-w-[80%] rounded-xl bg-background/90 px-2.5 py-1 text-center text-xs font-medium shadow-sm" aria-live="polite">
          {caption}
        </p>
      )}
      <div className={cn("relative flex items-end justify-between", compact ? "h-[68px] px-3 pt-1" : "h-44 px-3 pt-8")}>
        <div className="flex flex-col items-center">
          <AvatarPortrait config={LIA} size={size} speaking={speaking} mood={mood} bare title={speaking ? "Lía está hablando" : "Lía, tu tutora"} />
        </div>
        <div className="flex flex-col items-center">
          <AvatarPortrait config={student ?? DEFAULT_STUDENT} size={size} mood={studentMood} bare flip title={student?.name ? `Tu avatar: ${student.name}` : "Tu avatar"} />
        </div>
      </div>
      <figcaption className={cn("relative flex items-center justify-between bg-background/85 px-3 py-1.5 text-xs backdrop-blur", compact && "hidden")}>
        <span className="font-semibold">Lía</span>
        <Link href="/avatar" className="flex items-center gap-1 font-medium text-primary hover:underline" data-testid="stage-edit-avatar">
          <Pencil className="size-3" /> {student ? student.name || "Tu avatar" : "Crea tu avatar"}
        </Link>
      </figcaption>
    </figure>
  );
}
