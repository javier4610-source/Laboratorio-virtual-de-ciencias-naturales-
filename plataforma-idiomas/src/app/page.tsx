import Link from "next/link";
import { ArrowRight, Check, Ear, Lightbulb, MessageCircleHeart, PenLine, RefreshCcw, ShieldCheck, Sparkles, UserX } from "lucide-react";
import { AppBar } from "@/components/brand/app-bar";
import { LanguageGlyph, LevelBadge, levelName } from "@/components/brand/badges";
import { CorrectionIllustration, HeroIllustration } from "@/components/brand/illustrations";
import { Wordmark } from "@/components/brand/logo";
import { GRAMMAR } from "@/lib/grammar/content";
import { LANGUAGES } from "@/lib/languages";
import { accentStyle, MODULES } from "@/lib/modules";
import { SCENARIOS } from "@/lib/roleplay/scenarios";
import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";

const SAMPLE: Record<TargetLanguage, { text: string; phonetic: string; meaning: string }> = {
  en: { text: "Nice to meet you.", phonetic: "/naɪs tə mit ju/", meaning: "Encantada de conocerte." },
  fr: { text: "Enchantée !", phonetic: "/ɑ̃.ʃɑ̃.te/", meaning: "¡Encantada!" },
  es: { text: "Mucho gusto.", phonetic: "/ˈmu.tʃo ˈɣus.to/", meaning: "Nice to meet you." },
  zh: { text: "很高兴认识你。", phonetic: "hěn gāoxìng rènshi nǐ", meaning: "Encantada de conocerte." },
};

/** Lo que sabes hacer en cada nivel (descriptores del MCER, resumidos). */
const CAN_DO: Record<CefrLevel, string> = {
  A0: "Primeros sonidos, saludos y números.",
  A1: "Presentarte y pedir lo básico.",
  A2: "Resolver compras, viajes y rutinas.",
  B1: "Contar experiencias y dar tu opinión.",
  B2: "Debatir con argumentos y matices.",
  C1: "Expresarte con fluidez en el trabajo.",
  C2: "Dominar registros, ironía y estilo.",
};

const STEPS = [
  { icon: MessageCircleHeart, title: "Valida", body: "Primero reconoce lo que hiciste bien: aprender da menos miedo." },
  { icon: PenLine, title: "Señala", body: "Marca el fragmento exacto del error, no toda la frase." },
  { icon: Lightbulb, title: "Explica", body: "La regla en tu idioma, breve y con un ejemplo." },
  { icon: RefreshCcw, title: "Reintenta", body: "Te deja corregirlo a ti; la respuesta llega solo si la pides." },
];

export default function Home() {
  const grammarPoints = Object.values(GRAMMAR).reduce((n, g) => n + g.length, 0);
  const exercises = Object.values(GRAMMAR).flat().reduce((n, p) => n + p.exercises.length, 0);
  const stats = [
    { value: "4", label: "idiomas" },
    { value: "+4400", label: "palabras con audio" },
    { value: String(grammarPoints), label: "temas de gramática" },
    { value: String(exercises), label: "ejercicios" },
    { value: String(SCENARIOS.length), label: "escenas de roleplay" },
  ];

  return (
    <div className="min-h-dvh bg-background">
      <AppBar />

      <main>
        {/* ── Portada ── */}
        <section className="bg-hero relative overflow-hidden">
          <div className="bg-dots pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" aria-hidden />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 py-14 md:grid-cols-[1.1fr_0.9fr] md:py-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs font-semibold tracking-wide text-primary shadow-sm backdrop-blur">
                <Sparkles className="size-3.5" /> Marco Común Europeo · A0 → C2
              </p>
              <h1 className="mt-5 font-serif text-4xl leading-[1.1] font-semibold tracking-tight md:text-6xl">
                Aprende idiomas con una tutora que <span className="text-brand-gradient">corrige como una gran profesora</span>.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
                Inglés, francés, español y chino mandarín. Lía conversa contigo a tu nivel, te muestra dónde está cada error,
                te explica la regla en tu idioma y te pide que lo intentes otra vez.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/aula" className="bg-brand-gradient inline-flex h-12 items-center gap-2 rounded-xl px-6 font-semibold text-white shadow-lg shadow-primary/20 transition hover:brightness-110" data-testid="hero-cta">
                  Empezar a practicar <ArrowRight className="size-4" />
                </Link>
                <Link href="/vocabulario" className="inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-card px-6 font-semibold shadow-sm transition hover:bg-muted">
                  Repasar vocabulario
                </Link>
              </div>
              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-1.5"><UserX className="size-4 text-success" /> Sin crear cuenta</li>
                <li className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-success" /> Gratis y abierta</li>
                <li className="flex items-center gap-1.5"><Ear className="size-4 text-success" /> Audio y fonética en todo</li>
              </ul>
            </div>
            <HeroIllustration className="mx-auto max-w-md md:max-w-none" />
          </div>
        </section>

        {/* ── Cifras ── */}
        <section aria-label="La plataforma en cifras" className="border-y border-border bg-card/60">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-6 py-8 sm:grid-cols-3 lg:grid-cols-5">
            {stats.map((s) => (
              <div key={s.label} className="text-center">
                <dt className="sr-only">{s.label}</dt>
                <dd className="text-brand-gradient font-serif text-4xl font-semibold tabular-nums">{s.value}</dd>
                <dd className="mt-1 text-sm text-muted-foreground">{s.label}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="mx-auto max-w-6xl px-6">
          {/* ── Idiomas ── */}
          <section aria-labelledby="h-idiomas" className="pt-20">
            <SectionTitle id="h-idiomas" eyebrow="Elige tu idioma" title="Cuatro idiomas, con su pronunciación real" />
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Object.values(LANGUAGES).map((l) => (
                <article key={l.code} className={`lang-${l.code} card-lift group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm`}>
                  <span className="accent-bar absolute inset-x-0 top-0 h-1" aria-hidden />
                  <span aria-hidden data-mark={l.code === "zh" ? "中文" : l.native.slice(0, 2)} className={`watermark pointer-events-none absolute -right-2 -bottom-6 text-8xl font-black ${l.code === "zh" ? "font-cjk" : ""}`} />
                  <div className="flex items-center gap-3">
                    <LanguageGlyph language={l.code} />
                    <div>
                      <h3 className="font-semibold">{l.name}</h3>
                      <p className="text-xs text-muted-foreground">{l.native} · {l.phoneticLabel}</p>
                    </div>
                  </div>
                  <p lang={l.code} className={`mt-5 text-2xl font-semibold ${l.code === "zh" ? "font-cjk" : ""}`}>{SAMPLE[l.code].text}</p>
                  <p className={`accent-text mt-1 text-sm ${l.code === "zh" ? "" : "font-ipa"}`}>{SAMPLE[l.code].phonetic}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{SAMPLE[l.code].meaning}</p>
                  <div className="mt-auto flex flex-wrap gap-2 pt-5">
                    <Link href={`/aula?lang=${l.code}`} className="accent-solid inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold shadow-sm transition hover:brightness-110">
                      Practicar <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                    </Link>
                    <Link href={`/vocabulario?lang=${l.code}`} className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">Palabras</Link>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* ── Módulos ── */}
          <section aria-labelledby="h-modulos" className="pt-20">
            <SectionTitle id="h-modulos" eyebrow="Todo en un lugar" title="Un ecosistema completo para aprender" />
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {MODULES.map((m, i) => {
                const Icon = m.icon;
                return (
                  <Link
                    key={m.key}
                    href={m.href()}
                    style={accentStyle(m.accent)}
                    className={`card-lift group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm ${i === 0 ? "lg:row-span-2" : ""}`}
                    data-testid={`module-card-${m.key}`}
                  >
                    <span className="accent-soft pointer-events-none absolute -top-10 -right-10 size-36 rounded-full" aria-hidden />
                    <span className="accent-solid relative grid size-12 place-items-center rounded-2xl shadow-md"><Icon className="size-6" /></span>
                    <h3 className="relative mt-5 font-serif text-xl font-semibold">{m.label}</h3>
                    <p className="relative mt-2 leading-relaxed text-muted-foreground">{m.description}</p>
                    {i === 0 && <CorrectionIllustration className="relative mt-6 hidden lg:block" />}
                    <span className="accent-text relative mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold">
                      Abrir <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* ── Ruta de niveles ── */}
          <section aria-labelledby="h-niveles" className="pt-20">
            <SectionTitle id="h-niveles" eyebrow="Tu progreso" title="De tus primeras palabras a la maestría" />
            <ol className="mt-10 grid items-end gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {(Object.keys(CAN_DO) as CefrLevel[]).map((lv, i) => (
                <li key={lv} className={`lvl-${lv} flex flex-col`}>
                  <div className="accent-soft accent-ring flex flex-col justify-end rounded-2xl p-4" style={{ minHeight: `${7 + i * 1.6}rem` }}>
                    <LevelBadge level={lv} className="self-start text-sm" />
                    <p className="mt-3 text-sm font-semibold">{levelName(lv)}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{CAN_DO[lv]}</p>
                  </div>
                  <span className="accent-bar mt-2 h-1.5 rounded-full" aria-hidden />
                </li>
              ))}
            </ol>
          </section>

          {/* ── Cómo corrige Lía ── */}
          <section aria-labelledby="h-metodo" className="pt-20 pb-24">
            <SectionTitle id="h-metodo" eyebrow="El método" title="Cada error se convierte en una lección" />
            <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(({ icon: Icon, title, body }, i) => (
                <li key={title} className="relative rounded-2xl border border-border bg-card p-6 shadow-sm">
                  <span className="text-brand-gradient absolute top-4 right-5 font-serif text-4xl font-semibold opacity-30">{i + 1}</span>
                  <span className="bg-brand-gradient grid size-11 place-items-center rounded-xl text-white shadow-md"><Icon className="size-5" /></span>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
                </li>
              ))}
            </ol>
            <div className="bg-brand-gradient relative mt-14 overflow-hidden rounded-3xl p-8 text-white shadow-xl md:p-12">
              <div className="bg-dots pointer-events-none absolute inset-0 opacity-30" aria-hidden />
              <div className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="font-serif text-3xl font-semibold">¿Empezamos?</h2>
                  <p className="mt-2 max-w-xl text-white/85">Sin registro, sin tarjeta. Elige un idioma y habla con Lía en menos de un minuto.</p>
                  <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/90">
                    {["Corrección paso a paso", "Voz y pronunciación", "Progreso guardado en tu equipo"].map((t) => (
                      <li key={t} className="flex items-center gap-1.5"><Check className="size-4" /> {t}</li>
                    ))}
                  </ul>
                </div>
                <Link href="/aula" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-white px-6 font-semibold text-[oklch(0.35_0.14_280)] shadow-md transition hover:bg-white/90">
                  Entrar al aula <ArrowRight className="size-4" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-border bg-card/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <Wordmark />
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">Plataforma abierta para aprender idiomas de A0 a C2, con tutora de IA, pronunciación y repetición espaciada.</p>
          </div>
          <nav aria-label="Pie de página" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {MODULES.map((m) => (
              <Link key={m.key} href={m.href()} className="text-muted-foreground hover:text-foreground">{m.short}</Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}

function SectionTitle({ id, eyebrow, title }: { id: string; eyebrow: string; title: string }) {
  return (
    <div>
      <p className="text-sm font-semibold tracking-[0.16em] text-primary uppercase">{eyebrow}</p>
      <h2 id={id} className="mt-2 font-serif text-3xl font-semibold tracking-tight md:text-4xl">{title}</h2>
    </div>
  );
}
