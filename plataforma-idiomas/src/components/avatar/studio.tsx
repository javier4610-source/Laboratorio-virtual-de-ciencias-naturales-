"use client";
/**
 * Estudio de avatar: el estudiante diseña el personaje con el que conversa con Lía.
 * Vista previa en vivo (con expresión y boca animada), opciones por categoría con
 * miniaturas, «Aleatorio», «Restablecer» y guardado en este navegador.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, MessagesSquare, Mic, Save, Shuffle, Undo2 } from "lucide-react";
import { AppBar } from "@/components/brand/app-bar";
import { Button } from "@/components/ui/button";
import { AvatarPortrait } from "./portrait";
import { useStudentAvatar } from "@/lib/avatar/store";
import {
  BACKGROUNDS, CLOTHING_COLORS, DEFAULT_STUDENT, EYE_COLORS, HAIR_COLORS, LIA, OPTIONS, SKIN_TONES,
  randomAvatar, type AvatarConfig, type Mood,
} from "@/lib/avatar/types";
import type { TargetLanguage } from "@/lib/tutor/schema";
import { cn } from "@/lib/utils";

type ShapeKey = keyof typeof OPTIONS;
type ColorKey = "skin" | "hairColor" | "eyes" | "clothingColor" | "background";

const SECTIONS: ({ kind: "shape"; key: ShapeKey; title: string } | { kind: "color"; key: ColorKey; title: string })[] = [
  { kind: "color", key: "skin", title: "Tono de piel" },
  { kind: "shape", key: "face", title: "Forma de la cara" },
  { kind: "shape", key: "hair", title: "Peinado" },
  { kind: "color", key: "hairColor", title: "Color de pelo" },
  { kind: "color", key: "eyes", title: "Color de ojos" },
  { kind: "shape", key: "brows", title: "Cejas" },
  { kind: "shape", key: "beard", title: "Barba" },
  { kind: "shape", key: "glasses", title: "Gafas" },
  { kind: "shape", key: "earrings", title: "Pendientes" },
  { kind: "shape", key: "clothing", title: "Ropa" },
  { kind: "color", key: "clothingColor", title: "Color de la ropa" },
  { kind: "color", key: "background", title: "Fondo" },
];

const SWATCHES: Record<ColorKey, { id: string; label: string; value: string }[]> = {
  skin: SKIN_TONES, hairColor: HAIR_COLORS, eyes: EYE_COLORS, clothingColor: CLOTHING_COLORS, background: BACKGROUNDS,
};

const MOODS: { id: Mood; label: string }[] = [
  { id: "neutral", label: "Neutral" }, { id: "happy", label: "Sonrisa" },
  { id: "thinking", label: "Pensando" }, { id: "surprised", label: "Sorpresa" },
];

export function AvatarStudio({ language }: { language?: TargetLanguage }) {
  const [saved, save] = useStudentAvatar();
  const [draft, setDraft] = useState<AvatarConfig>(DEFAULT_STUDENT);
  const [mood, setMood] = useState<Mood>("happy");
  const [talking, setTalking] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const adopted = useRef(false);

  // Al abrir, parte del avatar guardado (llega tras la hidratación).
  useEffect(() => {
    if (saved && !adopted.current) {
      adopted.current = true;
      setDraft(saved);
    }
  }, [saved]);

  useEffect(() => {
    if (!talking) return;
    const t = setTimeout(() => setTalking(false), 2600);
    return () => clearTimeout(t);
  }, [talking]);

  const set = <K extends keyof AvatarConfig>(k: K, v: AvatarConfig[K]) => {
    setDraft((d) => ({ ...d, [k]: v }));
    setStatus(null);
  };
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved ?? null);

  return (
    <div className="min-h-dvh bg-background">
      <AppBar language={language} />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <header className="mb-6">
          <p className="text-sm font-semibold tracking-[0.16em] text-primary uppercase">Tu personaje</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight md:text-4xl">Crea tu avatar</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Diseña cómo te verá Lía en el aula y en las escenas. Se guarda en este navegador, sin cuenta.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
          {/* Vista previa */}
          <section aria-label="Vista previa" className="h-fit space-y-4 rounded-3xl border border-border bg-card p-5 shadow-sm lg:sticky lg:top-20">
            <div className="flex justify-center">
              <AvatarPortrait config={draft} size={240} mood={mood} speaking={talking} title={`Vista previa de ${draft.name || "tu avatar"}`} className="shadow-xl ring-4 ring-background" />
            </div>
            <label className="block text-sm font-medium">
              Nombre
              <input
                value={draft.name}
                maxLength={24}
                onChange={(e) => set("name", e.target.value)}
                placeholder="¿Cómo te llamas?"
                className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-testid="avatar-name"
              />
            </label>
            <div>
              <p className="mb-1.5 text-sm font-medium">Expresión</p>
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Expresión de la vista previa">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={mood === m.id}
                    onClick={() => setMood(m.id)}
                    className={cn("rounded-full px-3 py-1 text-sm", mood === m.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground")}
                  >
                    {m.label}
                  </button>
                ))}
                <button type="button" onClick={() => setTalking(true)} className="flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm text-muted-foreground hover:text-foreground" data-testid="avatar-talk">
                  <Mic className="size-3.5" /> Hablar
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => { setDraft(randomAvatar(draft.name)); setStatus(null); }} data-testid="avatar-random">
                <Shuffle /> Aleatorio
              </Button>
              <Button variant="outline" onClick={() => { setDraft(saved ?? DEFAULT_STUDENT); setStatus(null); }} disabled={!dirty}>
                <Undo2 /> Deshacer
              </Button>
            </div>
            <Button
              className="w-full"
              size="lg"
              onClick={() => { save(draft); setStatus("¡Avatar guardado! Lía ya te ve así."); }}
              data-testid="avatar-save"
            >
              {dirty ? <Save /> : <Check />} {dirty ? "Guardar avatar" : "Guardado"}
            </Button>
            <p role="status" className="min-h-5 text-center text-sm text-success" data-testid="avatar-status">{status}</p>

            <div className="rounded-2xl border border-border bg-muted/40 p-3">
              <p className="mb-2 text-center text-xs font-medium tracking-wide text-muted-foreground uppercase">Así conversaréis</p>
              <div className="flex items-end justify-center gap-4">
                <figure className="text-center">
                  <AvatarPortrait config={LIA} size={84} mood="happy" />
                  <figcaption className="mt-1 text-xs font-medium">Lía · tutora</figcaption>
                </figure>
                <MessagesSquare className="mb-10 size-5 text-muted-foreground" aria-hidden />
                <figure className="text-center">
                  <AvatarPortrait config={draft} size={84} mood="neutral" flip />
                  <figcaption className="mt-1 text-xs font-medium">{draft.name || "Tú"}</figcaption>
                </figure>
              </div>
              <Link href={language ? `/roleplay?lang=${language}` : "/roleplay"} className="mt-3 block text-center text-sm font-medium text-primary underline-offset-4 hover:underline">
                Practicar en una escena →
              </Link>
            </div>
          </section>

          {/* Opciones */}
          <div className="space-y-5">
            {SECTIONS.map((s) => (
              <section key={s.key} className="rounded-2xl border border-border bg-card p-4 shadow-sm" data-testid={`avatar-section-${s.key}`}>
                <h2 className="mb-3 font-semibold" id={`sec-${s.key}`}>{s.title}</h2>
                {s.kind === "color" ? (
                  <div role="radiogroup" aria-labelledby={`sec-${s.key}`} className="flex flex-wrap gap-2">
                    {SWATCHES[s.key].map((sw) => {
                      const active = draft[s.key] === sw.value;
                      const [a, b] = sw.value.split(",");
                      return (
                        <button
                          key={sw.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          aria-label={sw.label}
                          title={sw.label}
                          onClick={() => set(s.key, sw.value)}
                          className={cn(
                            "grid size-10 place-items-center rounded-full ring-offset-2 ring-offset-card transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            active && "ring-2 ring-foreground",
                          )}
                          style={{ background: b ? `linear-gradient(135deg, ${a}, ${b})` : a, boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.12)" }}
                        >
                          {active && <Check className="size-4 drop-shadow" style={{ color: "white" }} />}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div role="radiogroup" aria-labelledby={`sec-${s.key}`} className="grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-6">
                    {OPTIONS[s.key].map((o) => {
                      const active = draft[s.key] === o.id;
                      const preview = { ...draft, [s.key]: o.id } as AvatarConfig;
                      return (
                        <button
                          key={o.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => set(s.key, o.id as never)}
                          data-testid={`avatar-opt-${s.key}-${o.id}`}
                          className={cn(
                            "flex flex-col items-center gap-1 rounded-xl border p-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            active ? "border-primary bg-primary/10 font-semibold" : "border-border hover:bg-muted",
                          )}
                        >
                          <AvatarPortrait config={preview} size={60} />
                          {o.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
