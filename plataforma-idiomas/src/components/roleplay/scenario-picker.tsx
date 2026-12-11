"use client";
/** Selector de escenas del simulador de roleplay. */
import { useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { ArrowLeft, Briefcase, Coffee, GraduationCap, Headset, Hotel, Moon, Pill, Sun, Target, TrainFront, UtensilsCrossed } from "lucide-react";
import type { TargetLanguage } from "@/lib/tutor/schema";
import { LANGUAGES } from "@/lib/languages";
import { explain } from "@/lib/grammar/types";
import { SCENARIOS, type Scenario } from "@/lib/roleplay/scenarios";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const ICON: Record<Scenario["domain"], typeof Coffee> = {
  food: Coffee, travel: Hotel, transport: TrainFront, health: Pill, services: Headset, work: Briefcase,
};
/** Iconos propios de algunas escenas (si no, el del dominio). */
const SCENE_ICON: Record<string, typeof Coffee> = { restaurante: UtensilsCrossed };

export function ScenarioPicker({ initialLanguage }: { initialLanguage: TargetLanguage }) {
  const [language, setLanguage] = useState<TargetLanguage>(initialLanguage);
  const explainIn = LANGUAGES[language].defaultNative;
  const { resolvedTheme, setTheme } = useTheme();
  const select = "h-9 rounded-lg border border-border bg-card px-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-card/70 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
          <Link href="/" className="mr-2 flex items-center gap-2 font-serif text-lg font-semibold tracking-tight">
            <GraduationCap className="size-5 text-primary" /> Academia Lía
          </Link>
          <span className="text-sm font-medium text-muted-foreground">Roleplay</span>
          <label className="sr-only" htmlFor="r-lang">Idioma que estudias</label>
          <select id="r-lang" className={select} value={language} onChange={(e) => setLanguage(e.target.value as TargetLanguage)} data-testid="roleplay-language">
            {Object.values(LANGUAGES).map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="outline" size="sm"><Link href={`/aula?lang=${language}`}><ArrowLeft /> Aula</Link></Button>
            <Button variant="ghost" size="icon-sm" aria-label="Cambiar tema" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
              <Sun className="hidden dark:block" />
              <Moon className="dark:hidden" />
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Simulador de situaciones</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Lía interpreta un papel y tú cumples los objetivos de la escena hablando o escribiendo en {LANGUAGES[language].name.toLowerCase()}.
          Si te equivocas, sale del personaje lo justo para corregirte en cuatro pasos y la escena continúa.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {SCENARIOS.map((s) => {
            const Icon = SCENE_ICON[s.slug] ?? ICON[s.domain];
            return (
              <li key={s.slug} className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm" data-testid="scenario-card" data-slug={s.slug}>
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
                  <Badge tone="accent">{s.minLevel}–{s.maxLevel}</Badge>
                </div>
                <h2 className="mt-3 font-serif text-xl font-semibold">{explain(s.title, explainIn)}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{explain(s.setting, explainIn)}</p>
                <p className="mt-3 text-sm">Lía es <strong className="font-medium">{explain(s.tutorRole, explainIn).toLowerCase()}</strong>.</p>
                <ul className="mt-3 flex-1 space-y-1 text-sm">
                  {s.objectives.map((o) => (
                    <li key={o.id} className="flex gap-2"><Target className="mt-0.5 size-4 shrink-0 text-primary" /> {explain(o.description, explainIn)}</li>
                  ))}
                </ul>
                <Button asChild className="mt-5">
                  <Link href={`/roleplay?lang=${language}&escena=${s.slug}`} data-testid="scenario-start">Empezar la escena</Link>
                </Button>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
