"use client";
/**
 * Un módulo del curso en seis pasos: Clases (método Assimil) → Vocabulario → Frases → Gramática → Escucha → Conversación.
 * Abajo, «Módulo anterior» y «Módulo siguiente» (cruzan de nivel al llegar al final o al principio).
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, BookOpen, BookOpenCheck, Check, CheckCircle2, ChevronLeft, ChevronRight, Headphones, Layers,
  LayoutGrid, Lightbulb, Loader2, MessagesSquare, Mic, Quote, RotateCcw, Square, Volume2, X,
} from "lucide-react";
import { AvatarPortrait } from "@/components/avatar/portrait";
import { LevelBadge } from "@/components/brand/badges";
import { Button } from "@/components/ui/button";
import { highlightWords, isColloquial, listeningItems, verdict, type CourseExample, type CourseModule, type ListeningItem, type SpokenVerdict } from "@/lib/course";
import type { SentenceBank } from "@/lib/course/sentences";
import type { LessonBank } from "@/lib/course/lessons";
import { LessonsStep } from "./lessons-step";
import { LIA } from "@/lib/avatar/types";
import { LANGUAGES } from "@/lib/languages";
import { useDictation } from "@/lib/speech/use-dictation";
import { useSpeech } from "@/lib/speech/use-speech";
import type { WordContent } from "@/lib/srs/types";
import type { TargetLanguage, Utterance } from "@/lib/tutor/schema";
import { cn } from "@/lib/utils";

export type StepKey = "clases" | "vocabulario" | "frases" | "gramatica" | "escucha" | "conversacion";
const STEPS: { key: StepKey; label: string; icon: typeof Layers }[] = [
  { key: "clases", label: "Clases", icon: BookOpen },
  { key: "vocabulario", label: "Vocabulario", icon: Layers },
  { key: "frases", label: "Frases", icon: Quote },
  { key: "gramatica", label: "Gramática", icon: BookOpenCheck },
  { key: "escucha", label: "Escucha", icon: Headphones },
  { key: "conversacion", label: "Conversación", icon: MessagesSquare },
];

const utter = (text: string, phonetic = "", tones: number[] | null = null): Utterance => ({
  text,
  text_alt_script: null,
  translation: "",
  phonetic,
  tokens: [{ surface: text, phonetic, tones, lemma: null, gloss: "", is_punctuation: false }],
});

export function ModuleView({
  serverTts = false, language, explainIn, mod, words, lexicon = null, bank = null, lessons = null, initialLesson = null, done, prev, next, onOpen, onOpenAt, onLessonChange, onOverview, onComplete, onListeningScore,
}: {
  serverTts?: boolean;
  language: TargetLanguage;
  explainIn: string;
  mod: CourseModule;
  words: WordContent[] | null;
  /** Vocabulario completo del idioma: enlaza en las frases cualquier palabra conocida. */
  lexicon?: WordContent[] | null;
  /** Frases de todos los módulos (null mientras se cargan). */
  bank?: SentenceBank | null;
  /** Clases de todos los módulos (null mientras se cargan). */
  lessons?: LessonBank | null;
  /** Abre el módulo directamente en esta clase (0…5; −1 = la última). */
  initialLesson?: number | null;
  done: boolean;
  prev: CourseModule | null;
  next: CourseModule | null;
  onOpen: (m: CourseModule) => void;
  onOpenAt?: (m: CourseModule, lesson: number) => void;
  onLessonChange?: (lesson: number) => void;
  onOverview: () => void;
  onComplete: () => void;
  onListeningScore: (score: number) => void;
}) {
  const [step, setStep] = useState<StepKey>("clases");
  const [visited, setVisited] = useState<Set<StepKey>>(new Set(["clases"]));
  const [lessonIdx, setLessonIdx] = useState(initialLesson ?? 0);
  const info = LANGUAGES[language];
  const speech = useSpeech({ serverTts });
  const say = useCallback(
    (key: string, text: string, phonetic?: string, tones?: number[] | null) =>
      void speech.play({ key, utterances: [utter(text, phonetic, tones ?? null)], variant: info.variant, rate: 1 }),
    [speech, info.variant],
  );

  const go = (s: StepKey) => {
    speech.stop();
    setStep(s);
    setVisited((v) => new Set(v).add(s));
  };
  const stepIdx = STEPS.findIndex((s) => s.key === step);

  const sentences = bank ? (bank[mod.id] ?? []) : null;

  // Al recorrer todos los pasos el módulo queda completado.
  useEffect(() => {
    if (visited.size === STEPS.length && !done) onComplete();
  }, [visited, done, onComplete]);

  return (
    <article className={cn(`lvl-${mod.level}`, "space-y-5")} data-testid="course-module" data-module={mod.id}>
      <nav aria-label="Ruta" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <button type="button" onClick={onOverview} className="flex items-center gap-1 hover:text-foreground" data-testid="course-overview">
          <LayoutGrid className="size-4" /> Curso de {info.name.toLowerCase()}
        </button>
        <ChevronRight className="size-3.5" />
        <LevelBadge level={mod.level} withName />
        <ChevronRight className="size-3.5" />
        <span>Módulo {mod.index} de 6</span>
      </nav>

      <header className="bg-hero overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-start gap-4">
          <AvatarPortrait config={LIA} size={72} speaking={speech.state.key !== null} mood="happy" className="shadow-md" />
          <div className="min-w-0 flex-1">
            <p className="accent-text text-sm font-semibold tracking-[0.14em] uppercase">{mod.level} · Módulo {mod.index}</p>
            <h1 className="font-serif text-3xl font-semibold tracking-tight" data-testid="module-title">{mod.title}</h1>
            <p className="mt-1 text-muted-foreground">Gramática: <strong className="text-foreground">{mod.grammar.title}</strong></p>
          </div>
          {done && (
            <span className="flex items-center gap-1 rounded-full bg-success/10 px-3 py-1 text-sm font-medium text-success" data-testid="module-done">
              <CheckCircle2 className="size-4" /> Completado
            </span>
          )}
        </div>
        <ol className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" aria-label="Pasos del módulo">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const active = s.key === step;
            return (
              <li key={s.key}>
                <button
                  type="button"
                  onClick={() => go(s.key)}
                  aria-current={active ? "step" : undefined}
                  data-testid={`course-step-${s.key}`}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors",
                    active ? "accent-chip border-transparent" : "border-border bg-background/70 text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className={cn("grid size-6 place-items-center rounded-full text-xs", visited.has(s.key) ? "accent-solid" : "bg-muted")}>
                    {visited.has(s.key) && !active ? <Check className="size-3.5" /> : i + 1}
                  </span>
                  <Icon className="size-4" /> {s.label}
                </button>
              </li>
            );
          })}
        </ol>
      </header>

      <section className="rounded-3xl border border-border bg-card p-5 shadow-sm md:p-6" aria-live="polite">
        {step === "clases" && (
          <LessonsStep
            language={language}
            mod={mod}
            lessons={lessons ? (lessons[mod.id] ?? []) : null}
            lexicon={lexicon ?? words ?? []}
            lessonIdx={lessonIdx}
            onLesson={(i) => {
              setLessonIdx(i);
              onLessonChange?.(i);
            }}
            prev={prev}
            next={next}
            onOpenAt={(m, i) => (onOpenAt ? onOpenAt(m, i) : onOpen(m))}
          />
        )}
        {step === "vocabulario" && <VocabularyStep language={language} words={words} speakingKey={speech.state.key} onSay={say} />}
        {step === "frases" && <SentencesStep language={language} sentences={sentences} words={lexicon ?? words ?? []} speakingKey={speech.state.key} onSay={say} />}
        {step === "gramatica" && <GrammarStep language={language} mod={mod} speakingKey={speech.state.key} onSay={say} />}
        {step === "escucha" && (words ? <ListeningStep language={language} mod={mod} words={words} bank={bank ?? {}} onSay={say} onScore={onListeningScore} /> : <Loading />)}
        {step === "conversacion" && <ConversationStep language={language} mod={mod} sentences={sentences ?? []} explainIn={explainIn} onSay={say} />}

        <div className="mt-6 flex items-center justify-between gap-2 border-t border-border pt-4">
          <Button variant="ghost" disabled={stepIdx === 0} onClick={() => go(STEPS[stepIdx - 1].key)} data-testid="step-prev">
            <ChevronLeft /> Paso anterior
          </Button>
          {stepIdx < STEPS.length - 1 ? (
            <Button onClick={() => go(STEPS[stepIdx + 1].key)} data-testid="step-next">
              {STEPS[stepIdx + 1].label} <ChevronRight />
            </Button>
          ) : next ? (
            <Button onClick={() => onOpen(next)}>Ir al módulo siguiente <ArrowRight /></Button>
          ) : null}
        </div>
      </section>

      <nav aria-label="Navegación entre módulos" className="grid gap-3 sm:grid-cols-2">
        {prev ? (
          <button type="button" onClick={() => onOpen(prev)} className="card-lift flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left" data-testid="module-prev">
            <ArrowLeft className="size-5 shrink-0" />
            <span className="min-w-0">
              <span className="block text-xs text-muted-foreground">Módulo anterior · {prev.level} · {prev.index}</span>
              <span className="block truncate font-medium">{prev.title}</span>
            </span>
          </button>
        ) : <span />}
        {next ? (
          <button type="button" onClick={() => onOpen(next)} className="card-lift flex items-center justify-end gap-3 rounded-2xl border border-border bg-card p-4 text-right" data-testid="module-next">
            <span className="min-w-0">
              <span className="block text-xs text-muted-foreground">Módulo siguiente · {next.level} · {next.index}{next.level !== mod.level ? " · ¡nuevo nivel!" : ""}</span>
              <span className="block truncate font-medium">{next.title}</span>
            </span>
            <ArrowRight className="size-5 shrink-0" />
          </button>
        ) : (
          <p className="rounded-2xl border border-success/40 bg-success/10 p-4 text-center font-medium text-success">¡Has llegado al final del curso (C2)!</p>
        )}
      </nav>
    </article>
  );
}

const Loading = () => (
  <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando el vocabulario…</p>
);

function PlayButton({ playing, onClick, label }: { playing: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn("grid size-9 shrink-0 place-items-center rounded-full border border-border transition-colors hover:bg-muted", playing && "accent-solid border-transparent")}
    >
      <Volume2 className="size-4" />
    </button>
  );
}

// ── 1. Vocabulario ────────────────────────────────────────────────────────
function VocabularyStep({ language, words, speakingKey, onSay }: {
  language: TargetLanguage; words: WordContent[] | null; speakingKey: string | null;
  onSay: (key: string, text: string, phonetic?: string, tones?: number[] | null) => void;
}) {
  if (!words) return <Loading />;
  const plain = words.filter((w) => !isColloquial(w));
  const colloquial = words.filter(isColloquial);
  const item = (w: WordContent, coll = false) => (
    <li key={w.senseId} className="flex items-center gap-3 rounded-xl border border-border bg-background/60 p-3" data-testid="module-word" data-colloquial={coll ? "true" : undefined}>
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-xl" aria-hidden>{w.emoji ?? (coll ? "💬" : "•")}</span>
      <span className="min-w-0 flex-1">
        <span lang={language} className={cn("block font-semibold", !coll && "truncate", language === "zh" && "font-cjk text-lg")}>{w.lemma}</span>
        <span className={cn("block text-xs text-muted-foreground", !coll && "truncate")}>{language === "zh" ? w.phonetic : `/${w.phonetic}/`} · {w.translations.slice(0, 2).join(", ")}</span>
      </span>
      <PlayButton playing={speakingKey === `w:${w.senseId}`} label={`Escuchar «${w.lemma}»`} onClick={() => onSay(`w:${w.senseId}`, w.lemma, w.phonetic, w.tones)} />
    </li>
  );
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl font-semibold">Vocabulario del módulo</h2>
          <p className="text-sm text-muted-foreground">{plain.length} palabras{colloquial.length ? ` y ${colloquial.length} expresiones coloquiales` : ""}. Pulsa el altavoz para oírlas.</p>
        </div>
        <Link href={`/vocabulario?lang=${language}&nivel=${words[0]?.level === "A0" ? "A1" : (words[0]?.level ?? "A1")}`} className="text-sm font-medium text-primary hover:underline">
          Repasar con tarjetas →
        </Link>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" data-testid="module-words">
        {plain.map((w) => item(w))}
      </ul>
      {colloquial.length > 0 && (
        <section className="mt-6" aria-labelledby="coloquial-title" data-testid="module-colloquial">
          <h3 id="coloquial-title" className="font-serif text-xl font-semibold">Expresiones coloquiales y jerga</h3>
          <p className="mb-3 text-sm text-muted-foreground">
            Lo que se oye en la calle, entre amigos y en redes. Úsalas en contextos informales; las marcadas como
            «malsonante» o «vulgar» conviene entenderlas, pero no decirlas en cualquier sitio.
          </p>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {colloquial.map((w) => item(w, true))}
          </ul>
        </section>
      )}
    </div>
  );
}

// ── 2. Frases ─────────────────────────────────────────────────────────────
function SentencesStep({ language, sentences, words, speakingKey, onSay }: {
  language: TargetLanguage; sentences: CourseExample[] | null; words: WordContent[]; speakingKey: string | null;
  onSay: (key: string, text: string, phonetic?: string) => void;
}) {
  const [showTr, setShowTr] = useState(true);
  if (!sentences) return <Loading />;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl font-semibold">Frases del módulo</h2>
          <p className="text-sm text-muted-foreground">
            {sentences.length} oraciones completas con el vocabulario y la gramática de este nivel. Las palabras del módulo aparecen subrayadas.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowTr((v) => !v)} aria-pressed={!showTr} data-testid="sentences-toggle">
          {showTr ? "Ocultar traducciones" : "Mostrar traducciones"}
        </Button>
      </div>
      <ol className="space-y-2" data-testid="module-sentences">
        {sentences.map((e, i) => (
          <li key={i} className="flex items-start gap-3 rounded-xl border border-border bg-background/60 p-3" data-testid="module-sentence">
            <PlayButton playing={speakingKey === `f:${i}`} label="Escuchar la frase" onClick={() => onSay(`f:${i}`, e.text, e.pinyin ?? "")} />
            <span className="min-w-0">
              <span lang={language} className={cn("block text-lg font-medium leading-snug", language === "zh" && "font-cjk")}>
                {highlightWords(e.text, words, language).map((p, j) =>
                  p.hit !== null ? (
                    <span key={j} title={p.hit} className="accent-text underline decoration-2 underline-offset-4" data-testid="sentence-word">{p.text}</span>
                  ) : (
                    <span key={j}>{p.text}</span>
                  ),
                )}
              </span>
              {e.pinyin && <span className="block text-sm text-muted-foreground">{e.pinyin}</span>}
              {showTr && <span className="block text-sm text-muted-foreground italic" data-testid="sentence-translation">{e.translation}</span>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ── 3. Gramática ──────────────────────────────────────────────────────────
function GrammarStep({ language, mod, speakingKey, onSay }: {
  language: TargetLanguage; mod: CourseModule; speakingKey: string | null;
  onSay: (key: string, text: string, phonetic?: string) => void;
}) {
  return (
    <div className="space-y-4">
      <h2 className="font-serif text-2xl font-semibold">{mod.grammar.title}</h2>
      <p className="accent-soft accent-ring flex gap-3 rounded-2xl p-4 leading-relaxed" data-testid="grammar-explanation">
        <Lightbulb className="accent-text mt-0.5 size-5 shrink-0" /> <span>{mod.grammar.explanation}</span>
      </p>
      <h3 className="font-semibold">Ejemplos</h3>
      <ul className="space-y-2">
        {mod.grammar.examples.map((e, i) => (
          <li key={i} className="flex items-start gap-3 rounded-xl border border-border bg-background/60 p-3" data-testid="grammar-example">
            <PlayButton playing={speakingKey === `g:${i}`} label="Escuchar el ejemplo" onClick={() => onSay(`g:${i}`, e.text, e.pinyin ?? "")} />
            <span className="min-w-0">
              <span lang={language} className={cn("block text-lg font-medium", language === "zh" && "font-cjk")}>{e.text}</span>
              {e.pinyin && <span className="block text-sm text-muted-foreground">{e.pinyin}</span>}
              <span className="block text-sm text-muted-foreground italic">{e.translation}</span>
            </span>
          </li>
        ))}
      </ul>
      {mod.grammar.code && (
        <Link href={`/gramatica?lang=${language}&punto=${encodeURIComponent(mod.grammar.code)}`} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline" data-testid="grammar-practice-link">
          Practicar este punto con ejercicios →
        </Link>
      )}
    </div>
  );
}

// ── 4. Escucha ────────────────────────────────────────────────────────────
function ListeningStep({ language, mod, words, bank, onSay, onScore }: {
  language: TargetLanguage; mod: CourseModule; words: WordContent[]; bank: SentenceBank;
  onSay: (key: string, text: string, phonetic?: string, tones?: number[] | null) => void;
  onScore: (score: number) => void;
}) {
  const items = useMemo(() => listeningItems(language, mod, words, bank), [language, mod, words, bank]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [showText, setShowText] = useState(false);
  const finished = i >= items.length;
  const item: ListeningItem | undefined = items[i];

  useEffect(() => {
    if (finished) onScore(Math.round((100 * correct) / items.length));
  }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps

  const play = () => item && onSay(`l:${item.id}`, item.audio, item.phonetic, item.tones);

  if (finished) {
    const score = Math.round((100 * correct) / items.length);
    return (
      <div className="py-6 text-center" data-testid="listening-result">
        <Headphones className="accent-text mx-auto size-10" />
        <h2 className="mt-2 font-serif text-2xl font-semibold">{score >= 80 ? "¡Muy buen oído!" : score >= 50 ? "¡Bien! Sigue practicando" : "Repite la escucha"}</h2>
        <p className="mt-1 text-muted-foreground" data-testid="listening-score">{correct} de {items.length} aciertos ({score} %)</p>
        <Button variant="outline" className="mt-4" onClick={() => { setI(0); setPicked(null); setCorrect(0); }}>
          <RotateCcw /> Repetir
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="listening">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-2xl font-semibold">Escucha y elige</h2>
        <span className="text-sm tabular-nums text-muted-foreground">{i + 1} / {items.length}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="accent-bar h-full" style={{ width: `${(100 * i) / items.length}%` }} /></div>
      <div className="flex flex-col items-center gap-3 py-4">
        <button type="button" onClick={play} className="accent-solid grid size-20 place-items-center rounded-full shadow-lg transition-transform hover:scale-105" aria-label="Escuchar" data-testid="listening-play">
          <Volume2 className="size-9" />
        </button>
        <p className="text-sm text-muted-foreground">{item!.kind === "word" ? "¿Qué palabra has oído?" : "¿Qué significa la frase?"}</p>
        {(showText || picked) && (
          <p lang={language} className={cn("text-lg font-medium", language === "zh" && "font-cjk")} data-testid="listening-text">{item!.audio}</p>
        )}
        {!picked && !showText && (
          <button type="button" className="text-xs text-muted-foreground underline" onClick={() => setShowText(true)}>Ver el texto</button>
        )}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {item!.options.map((o) => {
          const isAnswer = o === item!.answer;
          const state = picked ? (isAnswer ? "ok" : o === picked ? "ko" : "idle") : "idle";
          return (
            <button
              key={o}
              type="button"
              disabled={!!picked}
              onClick={() => {
                setPicked(o);
                if (isAnswer) setCorrect((c) => c + 1);
              }}
              data-testid="listening-option"
              data-correct={picked ? isAnswer : undefined}
              className={cn(
                "flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left transition-colors",
                state === "ok" && "border-success bg-success/10",
                state === "ko" && "border-danger bg-danger/10",
                state === "idle" && "border-border hover:bg-muted",
              )}
            >
              {o}
              {state === "ok" && <Check className="size-4 text-success" />}
              {state === "ko" && <X className="size-4 text-danger" />}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="flex justify-end">
          <Button onClick={() => { setI((n) => n + 1); setPicked(null); setShowText(false); }} data-testid="listening-next">
            {i + 1 < items.length ? "Siguiente" : "Ver resultado"} <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  );
}

// ── 5. Conversación ───────────────────────────────────────────────────────
const VERDICT: Record<SpokenVerdict, { text: string; cls: string }> = {
  correct: { text: "¡Perfecto!", cls: "border-success/40 bg-success/10 text-success" },
  close: { text: "¡Casi! Compara con el modelo.", cls: "border-warning/40 bg-warning/10" },
  retry: { text: "Inténtalo otra vez o escucha el modelo.", cls: "border-danger/40 bg-danger/10" },
};

function ConversationStep({ language, mod, sentences, explainIn, onSay }: {
  language: TargetLanguage; mod: CourseModule; sentences: CourseExample[]; explainIn: string;
  onSay: (key: string, text: string, phonetic?: string) => void;
}) {
  const info = LANGUAGES[language];
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-serif text-2xl font-semibold">Ahora habla tú</h2>
        <p className="text-sm text-muted-foreground">
          Di o escribe en {info.name.toLowerCase()} cada frase. Lía la compara con el modelo. Después, conversa libremente con ella.
        </p>
      </div>
      <ol className="space-y-3">
        {[...mod.grammar.examples, ...sentences.slice(0, 2)].map((e, i) => (
          <SpeakItem key={`${mod.id}-${i}`} language={language} prompt={e.translation} model={e.text} pinyin={e.pinyin} onSay={() => onSay(`c:${i}`, e.text, e.pinyin ?? "")} />
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-muted/40 p-4">
        <AvatarPortrait config={LIA} size={48} mood="happy" />
        <p className="min-w-0 flex-1 text-sm">
          ¿Terminada la práctica guiada? Conversa con Lía a nivel <strong>{mod.level}</strong> y pon en práctica: {mod.grammar.title}.
        </p>
        <Link href={`/aula?lang=${language}&nivel=${mod.level}`} data-testid="module-aula-link" className="inline-flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <MessagesSquare className="size-4" /> Conversar con Lía
        </Link>
      </div>
      <p className="sr-only">Idioma de explicación: {explainIn}</p>
    </div>
  );
}

function SpeakItem({ language, prompt, model, pinyin, onSay }: {
  language: TargetLanguage; prompt: string; model: string; pinyin: string | null; onSay: () => void;
}) {
  const [text, setText] = useState("");
  const [result, setResult] = useState<SpokenVerdict | null>(null);
  const [showModel, setShowModel] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const check = (t: string) => {
    if (!t.trim()) return;
    setResult(verdict(t, model, language));
    setShowModel(true);
  };
  const dictation = useDictation({
    serverStt: false,
    variant: LANGUAGES[language].variant,
    onResult: (t) => {
      setText(t);
      check(t);
    },
    onError: setNotice,
  });

  return (
    <li className="rounded-2xl border border-border bg-background/60 p-4" data-testid="speak-item">
      <p className="text-sm text-muted-foreground">¿Cómo dirías…?</p>
      <p className="text-lg font-medium">«{prompt}»</p>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); check(text); }}>
        <input
          value={text}
          onChange={(e) => { setText(e.target.value); setResult(null); }}
          lang={language}
          placeholder={`Escribe en ${LANGUAGES[language].name.toLowerCase()}…`}
          aria-label={`Tu frase para «${prompt}»`}
          className={cn("h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", language === "zh" && "font-cjk")}
          data-testid="speak-input"
        />
        {dictation.supported && (
          <Button type="button" variant="outline" size="icon" aria-label={dictation.recording ? "Detener" : "Decirlo en voz alta"} onClick={() => (dictation.recording ? dictation.stop() : dictation.start())}>
            {dictation.recording ? <Square /> : <Mic />}
          </Button>
        )}
        <Button type="submit" disabled={!text.trim()} data-testid="speak-check">Comprobar</Button>
      </form>
      {notice && <p className="mt-2 text-xs text-muted-foreground">{notice}</p>}
      {result && <p className={cn("mt-3 rounded-lg border px-3 py-2 text-sm font-medium", VERDICT[result].cls)} data-testid="speak-verdict" data-verdict={result}>{VERDICT[result].text}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {showModel ? (
          <span className="flex items-center gap-2" data-testid="speak-model">
            <button type="button" onClick={onSay} aria-label="Escuchar el modelo" className="grid size-8 place-items-center rounded-full border border-border hover:bg-muted"><Volume2 className="size-4" /></button>
            <span lang={language} className={cn("font-medium", language === "zh" && "font-cjk")}>{model}</span>
            {pinyin && <span className="text-sm text-muted-foreground">{pinyin}</span>}
          </span>
        ) : (
          <button type="button" className="text-sm text-muted-foreground underline" onClick={() => setShowModel(true)}>Ver la respuesta</button>
        )}
      </div>
    </li>
  );
}
