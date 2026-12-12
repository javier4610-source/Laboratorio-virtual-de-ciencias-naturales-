"use client";
/** Selector de escenas del simulador de roleplay. */
import { useState } from "react";
import Link from "next/link";
import { Briefcase, Coffee, Handshake, Headset, Hotel, House, Pill, Presentation, Stethoscope, Target, TrainFront, UtensilsCrossed } from "lucide-react";
import { AppBar } from "@/components/brand/app-bar";
import type { TargetLanguage } from "@/lib/tutor/schema";
import { LANGUAGES } from "@/lib/languages";
import { explain } from "@/lib/grammar/types";
import { SCENARIOS, type Scenario } from "@/lib/roleplay/scenarios";
import { Button } from "@/components/ui/button";
import { LevelBadge } from "@/components/brand/badges";
import { accentStyle } from "@/lib/modules";
import { cn } from "@/lib/utils";

const ICON: Record<Scenario["domain"], typeof Coffee> = {
  food: Coffee, travel: Hotel, transport: TrainFront, health: Pill, services: Headset, work: Briefcase,
};
/** Nombre y color de cada ámbito (variables de globals.css, adaptadas al tema). */
const DOMAIN: Record<Scenario["domain"], { label: string; accent: string }> = {
  food: { label: "Comida", accent: "var(--lang-es)" },
  travel: { label: "Viajes", accent: "var(--lvl-B1)" },
  transport: { label: "Transporte", accent: "var(--lvl-A2)" },
  health: { label: "Salud", accent: "var(--lvl-A1)" },
  services: { label: "Servicios", accent: "var(--lvl-C1)" },
  work: { label: "Trabajo", accent: "var(--lvl-B2)" },
};
/** Iconos propios de algunas escenas (si no, el del dominio). */
const SCENE_ICON: Record<string, typeof Coffee> = {
  restaurante: UtensilsCrossed, medico: Stethoscope, piso: House, negociacion: Handshake, debate: Presentation,
};

type FilterKey = "all" | "A" | "B" | "C";
const FILTERS: { key: FilterKey; label: string; test: (s: Scenario) => boolean }[] = [
  { key: "all", label: "Todas", test: () => true },
  { key: "A", label: "A1–A2", test: (s) => s.minLevel.startsWith("A") },
  { key: "B", label: "B1–B2", test: (s) => s.minLevel.startsWith("B") || s.maxLevel.startsWith("B") },
  { key: "C", label: "C1–C2", test: (s) => s.maxLevel.startsWith("C") },
];

export function ScenarioPicker({ initialLanguage }: { initialLanguage: TargetLanguage }) {
  const [language, setLanguage] = useState<TargetLanguage>(initialLanguage);
  const [filter, setFilter] = useState<FilterKey>("all");
  const explainIn = LANGUAGES[language].defaultNative;
  const select = "h-9 rounded-lg border border-border bg-card px-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <div className="min-h-dvh bg-background">
      <>
      <AppBar language={language} />
      <header className="border-b border-border bg-card/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <label className="sr-only" htmlFor="r-lang">Idioma que estudias</label>
          <select id="r-lang" className={select} value={language} onChange={(e) => setLanguage(e.target.value as TargetLanguage)} data-testid="roleplay-language">
            {Object.values(LANGUAGES).map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select>
        </div>
      </header>
      </>
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold tracking-[0.16em] text-primary uppercase">Roleplay</p>
            <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Simulador de situaciones</h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Lía interpreta un papel y tú cumples los objetivos de la escena hablando o escribiendo en {LANGUAGES[language].name.toLowerCase()}.
              Si te equivocas, sale del personaje lo justo para corregirte en cuatro pasos y la escena continúa.
            </p>
          </div>
          <div role="group" aria-label="Filtrar por nivel" className="flex shrink-0 gap-1 rounded-full border border-border bg-card p-1 shadow-sm">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                aria-pressed={filter === f.key}
                className={cn("h-8 rounded-full px-3 text-sm font-medium transition-colors", filter === f.key ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
                data-testid={`scenario-filter-${f.key}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SCENARIOS.filter((s) => FILTERS.find((f) => f.key === filter)!.test(s)).map((s) => {
            const Icon = SCENE_ICON[s.slug] ?? ICON[s.domain];
            const d = DOMAIN[s.domain];
            const phrase = s.phrases[language]?.[0];
            return (
              <li key={s.slug} style={accentStyle(d.accent)} className="card-lift flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm" data-testid="scenario-card" data-slug={s.slug}>
                <div className="accent-soft relative h-32 overflow-hidden">
                  <span className="accent-soft absolute -top-8 -left-6 size-28 rounded-full" aria-hidden />
                  <span className="accent-soft absolute -right-10 -bottom-16 size-40 rounded-full" aria-hidden />
                  <span className="accent-solid absolute top-5 left-5 grid size-14 place-items-center rounded-2xl shadow-lg"><Icon className="size-7" /></span>
                  {phrase && (
                    <p lang={language} className={cn("absolute right-4 bottom-4 left-24 truncate rounded-xl rounded-br-sm bg-card/90 px-3 py-2 text-sm font-medium shadow-sm backdrop-blur", language === "zh" && "font-cjk")} title={phrase}>
                      «{phrase}»
                    </p>
                  )}
                  <span className="accent-chip absolute top-4 right-4 rounded-full px-2 py-0.5 text-xs font-semibold">{d.label}</span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-1.5">
                    <LevelBadge level={s.minLevel} /><span className="text-xs text-muted-foreground">→</span><LevelBadge level={s.maxLevel} />
                  </div>
                  <h2 className="mt-3 font-serif text-xl font-semibold">{explain(s.title, explainIn)}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{explain(s.setting, explainIn)}</p>
                  <p className="mt-3 text-sm">Lía es <strong className="font-medium">{explain(s.tutorRole, explainIn).toLowerCase()}</strong>.</p>
                  <ul className="mt-3 flex-1 space-y-1.5 text-sm">
                    {s.objectives.map((o) => (
                      <li key={o.id} className="flex gap-2"><Target className="accent-text mt-0.5 size-4 shrink-0" /> {explain(o.description, explainIn)}</li>
                    ))}
                  </ul>
                  <Button asChild className="mt-5">
                    <Link href={`/roleplay?lang=${language}&escena=${s.slug}`} data-testid="scenario-start">Empezar la escena</Link>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
