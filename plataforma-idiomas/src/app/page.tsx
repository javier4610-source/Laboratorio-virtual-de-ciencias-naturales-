import Link from "next/link";
import { ArrowRight, AudioLines, BookOpenCheck, GraduationCap, MessageCircleHeart } from "lucide-react";
import { LANGUAGES } from "@/lib/languages";

const SAMPLE: Record<string, { text: string; phonetic: string; meaning: string }> = {
  en: { text: "Nice to meet you.", phonetic: "/naɪs tə mit ju/", meaning: "Encantada de conocerte." },
  fr: { text: "Enchantée !", phonetic: "/ɑ̃.ʃɑ̃.te/", meaning: "¡Encantada!" },
  es: { text: "Mucho gusto.", phonetic: "/ˈmu.tʃo ˈɣus.to/", meaning: "Nice to meet you." },
  zh: { text: "很高兴认识你。", phonetic: "hěn gāoxìng rènshi nǐ", meaning: "Encantada de conocerte." },
};

export default function Home() {
  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <span className="flex items-center gap-2 font-serif text-xl font-semibold tracking-tight">
          <GraduationCap className="size-6 text-primary" /> Academia Lía
        </span>
        <nav className="flex items-center gap-5 text-sm font-medium">
          <Link href="/vocabulario" className="text-muted-foreground hover:text-foreground">Vocabulario</Link>
          <Link href="/gramatica" className="text-muted-foreground hover:text-foreground">Gramática</Link>
          <Link href="/roleplay" className="text-muted-foreground hover:text-foreground">Roleplay</Link>
          <Link href="/pronunciacion" className="text-muted-foreground hover:text-foreground">Pronunciación</Link>
          <Link href="/aula" className="text-primary hover:underline">Entrar al aula</Link>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-20">
        <section className="py-14 md:py-20">
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.18em] text-primary">Marco Común Europeo · A0 → C2</p>
          <h1 className="max-w-3xl font-serif text-4xl leading-tight font-semibold tracking-tight md:text-6xl">
            Aprende idiomas con una tutora que corrige como una gran profesora.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Lía conversa contigo a tu nivel, te muestra dónde está cada error, te explica la regla en tu idioma y te pide que lo
            intentes otra vez. Con pronunciación (AFI y pinyin), traducción a demanda y audio sincronizado palabra a palabra.
          </p>
          <Link href="/aula" className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 font-medium text-primary-foreground shadow-sm hover:bg-primary/90">
            Empezar a practicar <ArrowRight className="size-4" />
          </Link>
        </section>

        <section aria-label="Idiomas" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Object.values(LANGUAGES).map((l) => (
            <Link key={l.code} href={`/aula?lang=${l.code}`} className="group rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <p className="text-sm text-muted-foreground">{l.name}</p>
              <p lang={l.code} className={`mt-3 text-2xl font-semibold ${l.code === "zh" ? "font-cjk" : ""}`}>{SAMPLE[l.code].text}</p>
              <p className={`mt-1 text-sm text-muted-foreground ${l.code === "zh" ? "" : "font-ipa"}`}>{SAMPLE[l.code].phonetic}</p>
              <p className="mt-3 text-sm">{SAMPLE[l.code].meaning}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
                Practicar {l.name.toLowerCase()} <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </section>

        <section className="mt-16 grid gap-8 md:grid-cols-3">
          {[
            { icon: MessageCircleHeart, title: "Corrección que enseña", body: "Valida tu esfuerzo, señala el error exacto, explica la regla y te deja corregirlo tú. La respuesta llega solo si la necesitas." },
            { icon: AudioLines, title: "Escucha y pronunciación", body: "Voz cálida a 0,75×, 1× o 1,25×, con resaltado palabra a palabra, AFI, pinyin con tonos y colores por tono." },
            { icon: BookOpenCheck, title: "Rigor académico", body: "Progresión por descriptores del MCER, 5 000 unidades léxicas por idioma y repetición espaciada FSRS." },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title}>
              <Icon className="size-6 text-primary" />
              <h2 className="mt-3 font-serif text-xl font-semibold">{title}</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">{body}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
