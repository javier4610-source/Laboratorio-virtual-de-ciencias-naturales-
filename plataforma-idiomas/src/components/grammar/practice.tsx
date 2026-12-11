"use client";
/**
 * Práctica de gramática.
 *
 * Vista general (puntos por nivel con su dominio) → ficha del punto (regla, estructura,
 * ejemplos con audio) → ejercicios (elegir, completar, ordenar, corregir) con la
 * retroalimentación en cuatro pasos de Lía: (a) ánimo · (b) dónde · (c) regla · (d) reintento.
 * Al tercer intento se revela la respuesta. El progreso se guarda en este navegador.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, BookOpenCheck, Check, ChevronRight, Eye, Languages, Lightbulb, RotateCcw,
  Sparkles, Volume2, X,
} from "lucide-react";
import { AppBar } from "@/components/brand/app-bar";
import { LevelBadge } from "@/components/brand/badges";
import { BlocksIllustration, PageHero } from "@/components/brand/illustrations";
import type { TargetLanguage, Utterance } from "@/lib/tutor/schema";
import { useSpeech, type SpeechRate } from "@/lib/speech/use-speech";
import { LANGUAGES, LEVELS } from "@/lib/languages";
import { GRAMMAR, grammarPoint } from "@/lib/grammar/content";
import { explain, type Exercise, type GrammarPoint } from "@/lib/grammar/types";
import { feedbackFor, fullSentence, gradeAnswer, MAX_ATTEMPTS, praise, type Feedback, type Grade } from "@/lib/grammar/grading";
import { GrammarProgress, MASTERY, type ProgressMap } from "@/lib/grammar/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";

interface Props {
  serverTts: boolean;
  initialLanguage: TargetLanguage;
  initialPoint: string | null;
}

type ExplainIn = "es" | "en";

const KIND_LABEL: Record<Exercise["kind"], Record<ExplainIn, string>> = {
  choice: { es: "Elige la opción correcta.", en: "Choose the correct option." },
  gap: { es: "Completa el hueco.", en: "Fill in the gap." },
  order: { es: "Ordena las palabras.", en: "Put the words in order." },
  fix: { es: "Corrige la frase: tiene un error.", en: "Correct the sentence: it has one mistake." },
};

const defaultExplain = (l: TargetLanguage): ExplainIn => (l === "es" ? "en" : "es");

export function GrammarPractice({ serverTts, initialLanguage, initialPoint }: Props) {
  const startPoint = grammarPoint(initialPoint);
  const [language, setLanguage] = useState<TargetLanguage>(startPoint?.language ?? initialLanguage);
  const [explainIn, setExplainIn] = useState<ExplainIn>(defaultExplain(startPoint?.language ?? initialLanguage));
  const [code, setCode] = useState<string | null>(startPoint?.code ?? null);
  const [practicing, setPracticing] = useState(false);
  const [rate, setRate] = useState<SpeechRate>(1);
  const [progress, setProgress] = useState<ProgressMap>({});
  const store = useMemo(() => (typeof window === "undefined" ? null : new GrammarProgress(window.localStorage)), []);
  const speech = useSpeech({ serverTts });
  const info = LANGUAGES[language];

  useEffect(() => {
    if (store) setProgress(store.read(language));
  }, [store, language]);

  // Mantener la URL en sintonía para poder compartir o recargar un punto.
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("lang", language);
    if (code) url.searchParams.set("punto", code);
    else url.searchParams.delete("punto");
    window.history.replaceState(null, "", url);
  }, [language, code]);

  const point = code ? grammarPoint(code) : null;

  const speak = useCallback(
    (key: string, text: string, phonetic = "") => {
      void speech.play({ key, utterances: [toUtterance(text, phonetic, language)], variant: info.variant, rate });
    },
    [speech, info.variant, rate, language],
  );

  const changeLanguage = (l: TargetLanguage) => {
    speech.stop();
    setLanguage(l);
    setCode(null);
    setPracticing(false);
    if (l === explainIn) setExplainIn(defaultExplain(l));
  };

  const open = (c: string | null) => {
    speech.stop();
    setCode(c);
    setPracticing(false);
  };

  const finish = (firstTry: number, total: number) => {
    if (!store || !point) return;
    store.record(language, point.code, firstTry, total);
    setProgress(store.read(language));
  };

  return (
    <div className="min-h-dvh bg-background">
      <Header language={language} explainIn={explainIn} onLanguage={changeLanguage} onExplainIn={setExplainIn} />
      <main className="mx-auto max-w-3xl px-4 py-8">
        {!point && <Overview language={language} explainIn={explainIn} progress={progress} onOpen={open} />}
        {point && !practicing && (
          <PointSheet
            point={point}
            explainIn={explainIn}
            progress={progress[point.code]}
            rate={rate}
            onRate={setRate}
            speak={speak}
            speakingKey={speech.state.key}
            onBack={() => open(null)}
            onPractice={() => { speech.stop(); setPracticing(true); }}
          />
        )}
        {point && practicing && (
          <Session
            key={point.code}
            point={point}
            explainIn={explainIn}
            speak={speak}
            onFinish={finish}
            onExit={() => setPracticing(false)}
            onOverview={() => open(null)}
          />
        )}
      </main>
    </div>
  );
}

// ---------------------------------------------------------------------------

function toUtterance(text: string, phonetic: string, language: TargetLanguage): Utterance {
  const parts = language === "zh" ? [text] : text.split(/\s+/).filter(Boolean);
  return {
    text,
    text_alt_script: null,
    translation: "",
    phonetic,
    tokens: parts.map((surface) => ({
      surface, phonetic: language === "zh" ? phonetic : "", tones: null, lemma: null, gloss: "", is_punctuation: false,
    })),
  };
}

/** Barajado determinista (mismo orden en servidor y navegador); nunca deja el orden de la solución. */
export function scramble<T>(items: T[], seed: string, solved?: (order: T[]) => boolean): T[] {
  let h = Array.from(seed).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 17);
  const next = () => ((h = (h * 1103515245 + 12345) >>> 0) / 2 ** 32);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (solved?.(out) && out.length > 1) out.push(out.shift() as T);
  return out;
}

function Header({
  language, explainIn, onLanguage, onExplainIn,
}: {
  language: TargetLanguage; explainIn: ExplainIn; onLanguage: (l: TargetLanguage) => void; onExplainIn: (l: ExplainIn) => void;
}) {
  const select = "h-9 rounded-lg border border-border bg-card px-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const explainOptions = ([{ code: "es", name: "Español" }, { code: "en", name: "English" }] as const).filter((l) => l.code !== language);
  return (
    <>
    <AppBar language={language} />
    <header className="border-b border-border bg-card/70 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
        <label className="sr-only" htmlFor="g-lang">Idioma que estudias</label>
        <select id="g-lang" className={select} value={language} onChange={(e) => onLanguage(e.target.value as TargetLanguage)} data-testid="grammar-language">
          {Object.values(LANGUAGES).map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
        </select>
        <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <span className="hidden sm:inline">Explicaciones en</span>
          <select className={select} value={explainIn} onChange={(e) => onExplainIn(e.target.value as ExplainIn)} data-testid="grammar-explain">
            {explainOptions.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select>
        </label>
        <div className="ml-auto flex items-center gap-2">
          <Button asChild variant="outline" size="sm"><Link href={`/vocabulario?lang=${language}`}>Vocabulario</Link></Button>
        </div>
      </div>
    </header>
    </>
  );
}

function Mastery({ value }: { value: number | undefined }) {
  const pct = Math.round((value ?? 0) * 100);
  const mastered = (value ?? 0) >= MASTERY;
  return (
    <div className="flex items-center gap-2" title={value === undefined ? "Sin practicar" : `Mejor sesión: ${pct} % a la primera`}>
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Dominio">
        <div className={cn("h-full rounded-full", mastered ? "bg-success" : "bg-primary")} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">{value === undefined ? "—" : `${pct} %`}</span>
    </div>
  );
}

function Overview({
  language, explainIn, progress, onOpen,
}: {
  language: TargetLanguage; explainIn: ExplainIn; progress: ProgressMap; onOpen: (code: string) => void;
}) {
  const points = GRAMMAR[language];
  const mastered = points.filter((p) => (progress[p.code]?.best ?? 0) >= MASTERY).length;
  const levels = LEVELS.filter((l) => points.some((p) => p.level === l.value));
  return (
    <section className="space-y-8" data-testid="grammar-overview">
      <div>
        <PageHero eyebrow="Gramática" title={<>Práctica de gramática · {LANGUAGES[language].name}</>} art={<BlocksIllustration />}>
          <p>
            Las mismas reglas que Lía corrige en el aula, con ejercicios guiados. Si fallas, te dice dónde está el error,
            te explica la regla y te deja intentarlo otra vez. Un punto queda dominado con un {Math.round(MASTERY * 100)} % a la primera.
          </p>
        </PageHero>
        <div className="mt-5 flex max-w-xl flex-col gap-2">
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
            <span className="bg-brand-gradient block h-full rounded-full transition-[width]" style={{ width: `${points.length ? (mastered / points.length) * 100 : 0}%` }} />
          </div>
          <p className="text-sm text-muted-foreground" data-testid="grammar-mastered">
            {mastered} de {points.length} puntos dominados · progreso guardado en este navegador.
          </p>
        </div>
      </div>
      {levels.map((l) => (
        <div key={l.value} className={`lvl-${l.value}`}>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            <LevelBadge level={l.value} /> {l.label.split("·")[1]?.trim() ?? l.label}
          </h2>
          <ul className="space-y-2">
            {points.filter((p) => p.level === l.value).map((p) => (
              <li key={p.code}>
                <button
                  type="button"
                  onClick={() => onOpen(p.code)}
                  className="card-lift group relative flex w-full items-center gap-4 overflow-hidden rounded-xl border border-border bg-card p-4 pl-5 text-left shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  data-testid="grammar-point-item"
                  data-code={p.code}
                >
                  <span className="accent-bar absolute inset-y-0 left-0 w-1" aria-hidden />
                  <span className="accent-chip grid size-10 shrink-0 place-items-center rounded-xl" aria-hidden><BookOpenCheck className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{explain(p.title, explainIn)}</p>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">{explain(p.summary, explainIn)}</p>
                  </div>
                  <Mastery value={progress[p.code]?.best} />
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

function PointSheet({
  point, explainIn, progress, rate, onRate, speak, speakingKey, onBack, onPractice,
}: {
  point: GrammarPoint; explainIn: ExplainIn; progress: ProgressMap[string] | undefined; rate: SpeechRate;
  onRate: (r: SpeechRate) => void; speak: (key: string, text: string, phonetic?: string) => void;
  speakingKey: string | null; onBack: () => void; onPractice: () => void;
}) {
  const [showTranslation, setShowTranslation] = useState(true);
  const [showPhonetic, setShowPhonetic] = useState(true);
  const zh = point.language === "zh";
  return (
    <article className="space-y-6" data-testid="grammar-point" data-code={point.code}>
      <Button variant="ghost" size="sm" onClick={onBack} data-testid="grammar-back"><ArrowLeft /> Todos los puntos</Button>
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge level={point.level} withName />
          {progress && (progress.best >= MASTERY ? <Badge tone="success"><Check className="size-3" /> Dominado</Badge> : <Badge>Mejor: {Math.round(progress.best * 100)} %</Badge>)}
        </div>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight" data-testid="grammar-title">{explain(point.title, explainIn)}</h1>
        <p className="mt-3 text-lg leading-relaxed" data-testid="grammar-summary">{explain(point.summary, explainIn)}</p>
        {point.structure && (
          <p className="mt-4 inline-block rounded-lg bg-primary/5 px-3 py-2 font-mono text-sm text-primary" data-testid="grammar-structure">{point.structure}</p>
        )}
      </header>

      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{explainIn === "en" ? "Examples" : "Ejemplos"}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented<SpeechRate>
              label="Velocidad de la voz"
              value={rate}
              onChange={onRate}
              options={[{ value: 0.75, label: "0.75×" }, { value: 1, label: "1×" }, { value: 1.25, label: "1.25×" }]}
            />
            {zh && (
              <Button variant="ghost" size="sm" aria-pressed={showPhonetic} onClick={() => setShowPhonetic((v) => !v)}>Pinyin</Button>
            )}
            <Button variant="ghost" size="sm" aria-pressed={showTranslation} onClick={() => setShowTranslation((v) => !v)} data-testid="toggle-translation">
              <Languages /> {explainIn === "en" ? "Translation" : "Traducción"}
            </Button>
          </div>
        </div>
        <ul className="divide-y divide-border">
          {point.examples.map((ex, i) => {
            const key = `ej:${point.code}:${i}`;
            return (
              <li key={key} className="flex items-start gap-3 py-3" data-testid="grammar-example">
                <Button
                  variant="ghost" size="icon-sm" aria-label="Escuchar"
                  className={cn(speakingKey === key && "text-primary")}
                  onClick={() => speak(key, ex.text, ex.phonetic)}
                >
                  <Volume2 />
                </Button>
                <div>
                  <p className={cn("text-lg", zh && "font-cjk")} lang={point.language}>{ex.text}</p>
                  {zh && showPhonetic && ex.phonetic && <p className="text-sm text-muted-foreground">{ex.phonetic}</p>}
                  {showTranslation && <p className="text-sm text-muted-foreground" data-testid="example-translation">{explain(ex.translation, explainIn)}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <Button size="lg" onClick={onPractice} data-testid="grammar-start">
          <Sparkles /> {explainIn === "en" ? "Practise" : "Practicar"} ({point.exercises.length} {explainIn === "en" ? "exercises" : "ejercicios"})
        </Button>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// Sesión de ejercicios

function Session({
  point, explainIn, speak, onFinish, onExit, onOverview,
}: {
  point: GrammarPoint; explainIn: ExplainIn; speak: (key: string, text: string) => void;
  onFinish: (firstTry: number, total: number) => void; onExit: () => void; onOverview: () => void;
}) {
  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const recorded = useRef(false);
  const total = point.exercises.length;
  const done = results.length === total;

  useEffect(() => {
    if (done && !recorded.current) {
      recorded.current = true;
      onFinish(results.filter(Boolean).length, total);
    }
  }, [done, results, total, onFinish]);

  const restart = () => {
    recorded.current = false;
    setResults([]);
    setIndex(0);
    setRound((r) => r + 1);
  };

  if (done) {
    const firstTry = results.filter(Boolean).length;
    const ratio = firstTry / total;
    const toReview = point.exercises.filter((_, i) => !results[i]);
    return (
      <section className="space-y-6 text-center" data-testid="grammar-summary-card">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <BookOpenCheck className="size-7" />
        </div>
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight">
            {ratio >= MASTERY ? (explainIn === "en" ? "Rule mastered!" : "¡Regla dominada!") : explainIn === "en" ? "Session complete" : "Sesión completada"}
          </h1>
          <p className="mt-2 text-muted-foreground" data-testid="grammar-score">
            {firstTry} / {total} {explainIn === "en" ? "right on the first try" : "a la primera"} ({Math.round(ratio * 100)} %)
          </p>
        </div>
        {toReview.length > 0 && (
          <div className="mx-auto max-w-md rounded-xl border border-border bg-card p-4 text-left">
            <p className="mb-2 text-sm font-medium">{explainIn === "en" ? "Worth another look:" : "Para repasar:"}</p>
            <ul className="space-y-1 text-sm">
              {toReview.map((ex) => (
                <li key={ex.id} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" /><span lang={point.language}>{fullSentence(ex)}</span></li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={restart} data-testid="grammar-again"><RotateCcw /> {explainIn === "en" ? "Practise again" : "Practicar de nuevo"}</Button>
          <Button variant="outline" onClick={onExit}>{explainIn === "en" ? "Back to the rule" : "Volver a la regla"}</Button>
          <Button variant="ghost" onClick={onOverview}>{explainIn === "en" ? "All points" : "Todos los puntos"}</Button>
        </div>
      </section>
    );
  }

  const ex = point.exercises[index];
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onExit}><ArrowLeft /> {explain(point.title, explainIn)}</Button>
        <p className="text-sm tabular-nums text-muted-foreground" data-testid="grammar-progress">{index + 1} / {total}</p>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-primary transition-[width]" style={{ width: `${(results.length / total) * 100}%` }} />
      </div>
      <ExerciseCard
        key={`${round}:${ex.id}`}
        exercise={ex}
        point={point}
        explainIn={explainIn}
        speak={speak}
        onNext={(firstTry) => {
          setResults((r) => [...r, firstTry]);
          if (index + 1 < total) setIndex(index + 1);
        }}
        last={index + 1 === total}
      />
    </section>
  );
}

interface Attempt { given: string; grade: Grade; feedback: Feedback | null }

function ExerciseCard({
  exercise: ex, point, explainIn, speak, onNext, last,
}: {
  exercise: Exercise; point: GrammarPoint; explainIn: ExplainIn; speak: (key: string, text: string) => void;
  onNext: (firstTry: boolean) => void; last: boolean;
}) {
  const language = point.language;
  const [text, setText] = useState(ex.kind === "fix" ? ex.sentence : "");
  const [order, setOrder] = useState<number[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [showTranslation, setShowTranslation] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const chips = useMemo(
    () => (ex.kind === "order"
      ? scramble(ex.words.map((w, i) => ({ w, i })), ex.id, (o) => ex.answers.some((a) => gradeAnswer(ex, o.map((c) => c.w).join(" "), language).correct))
      : []),
    [ex, language],
  );

  const last_ = attempts.at(-1);
  const solved = !!last_?.grade.correct;
  const revealed = !!last_?.feedback?.reveal;
  const finished = solved || revealed;
  const zh = language === "zh";

  useEffect(() => {
    if (finished) nextRef.current?.focus();
  }, [finished]);

  const submit = (given: string) => {
    if (finished) return;
    const grade = gradeAnswer(ex, given, language);
    const n = attempts.length + 1;
    const feedback = grade.correct ? null : feedbackFor(ex, grade, n, point, explainIn, given);
    setAttempts((a) => [...a, { given, grade, feedback }]);
    if (grade.correct || n >= MAX_ATTEMPTS) speak(`ex:${ex.id}`, fullSentence(ex, grade.correct ? grade.closest : undefined));
    else if (ex.kind === "order") setOrder([]);
    else if (ex.kind !== "choice") requestAnimationFrame(() => inputRef.current?.select());
  };

  const typed = ex.kind === "order" ? chips.length > 0 && order.length === chips.length : text.trim().length > 0;
  const submitTyped = () => submit(ex.kind === "order" ? order.map((i) => chips[i].w).join(" ") : text);
  const prompt = ex.kind === "choice" || ex.kind === "gap" ? ex.prompt : null;

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm" data-testid="grammar-exercise" data-kind={ex.kind} data-id={ex.id}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground" data-testid="exercise-instruction">
          {ex.instruction ? explain(ex.instruction, explainIn) : KIND_LABEL[ex.kind][explainIn]}
        </p>
        <Button variant="ghost" size="sm" aria-pressed={showTranslation} onClick={() => setShowTranslation((v) => !v)} data-testid="exercise-translation-toggle">
          <Languages /> {explainIn === "en" ? "Meaning" : "Significado"}
        </Button>
      </div>

      {prompt && prompt !== "___" && (
        <p className={cn("text-2xl leading-relaxed", zh && "font-cjk")} lang={language} data-testid="exercise-prompt">
          {prompt.split("___").map((part, i, arr) => (
            <span key={i}>
              {part}
              {i < arr.length - 1 && (
                <span className={cn("mx-1 inline-block min-w-16 border-b-2 text-center", solved ? "border-success text-success" : "border-primary/50 text-transparent")}>
                  {solved ? last_?.given : "___"}
                </span>
              )}
            </span>
          ))}
          {ex.kind === "gap" && ex.hint && <span className="ml-2 text-base text-muted-foreground">{ex.hint}</span>}
        </p>
      )}
      {ex.kind === "fix" && (
        <p className={cn("text-2xl leading-relaxed text-muted-foreground line-through decoration-danger/40", zh && "font-cjk")} lang={language} data-testid="exercise-prompt">
          {ex.sentence}
        </p>
      )}
      {showTranslation && <p className="mt-2 text-sm text-muted-foreground" data-testid="exercise-translation">{explain(ex.translation, explainIn)}</p>}

      <div className="mt-5">
        {ex.kind === "choice" && (
          <div className="grid gap-2 sm:grid-cols-2">
            {ex.options.map((o) => {
              const tried = attempts.some((a) => a.given === o);
              const right = finished && o === ex.answer;
              return (
                <Button
                  key={o}
                  variant="outline"
                  size="lg"
                  lang={language}
                  disabled={finished || tried}
                  onClick={() => submit(o)}
                  className={cn("h-auto min-h-11 justify-start whitespace-normal py-2 text-left", zh && "font-cjk",
                    right && "border-success bg-success/10 text-success disabled:opacity-100",
                    tried && !right && "border-danger/40 text-danger line-through")}
                  data-testid="choice-option"
                >
                  {o}
                </Button>
              );
            })}
          </div>
        )}

        {ex.kind === "order" && (
          <div className="space-y-3">
            <div className="flex min-h-12 flex-wrap items-center gap-2 rounded-lg border border-dashed border-border p-2" data-testid="order-answer">
              {order.length === 0 && <span className="px-1 text-sm text-muted-foreground">{explainIn === "en" ? "Tap the words in order…" : "Toca las palabras en orden…"}</span>}
              {order.map((ci, pos) => (
                <button
                  key={ci}
                  type="button"
                  disabled={finished}
                  onClick={() => setOrder((o) => o.filter((_, p) => p !== pos))}
                  className={cn("rounded-md bg-primary/10 px-3 py-1.5 text-lg text-primary", zh && "font-cjk")}
                  lang={language}
                >
                  {chips[ci].w}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {chips.map((c, ci) => (
                <button
                  key={ci}
                  type="button"
                  disabled={finished || order.includes(ci)}
                  onClick={() => setOrder((o) => [...o, ci])}
                  className={cn("rounded-md border border-border bg-card px-3 py-1.5 text-lg shadow-sm transition-opacity hover:border-primary/40 disabled:opacity-30", zh && "font-cjk")}
                  lang={language}
                  data-testid="order-chip"
                >
                  {c.w}
                </button>
              ))}
            </div>
          </div>
        )}

        {(ex.kind === "gap" || ex.kind === "fix") && (
          <form onSubmit={(e) => { e.preventDefault(); if (typed) submitTyped(); }}>
            <label className="sr-only" htmlFor={`in-${ex.id}`}>{explainIn === "en" ? "Your answer" : "Tu respuesta"}</label>
            <input
              id={`in-${ex.id}`}
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={finished}
              autoFocus
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              lang={language}
              className={cn("h-12 w-full rounded-lg border border-border bg-background px-3 text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", zh && "font-cjk",
                solved && "border-success text-success")}
              data-testid="exercise-input"
            />
          </form>
        )}

        {ex.kind !== "choice" && !finished && (
          <div className="mt-3 flex justify-end">
            <Button onClick={submitTyped} disabled={!typed} data-testid="exercise-check">
              <Check /> {explainIn === "en" ? "Check" : "Comprobar"}
            </Button>
          </div>
        )}
      </div>

      {last_?.feedback && !solved && <FeedbackBlock feedback={last_.feedback} attempt={attempts.length} grade={last_.grade} language={language} explainIn={explainIn} />}

      {solved && (
        <p className="mt-5 flex items-center gap-2 rounded-lg bg-success/10 px-4 py-3 font-medium text-success" data-testid="exercise-correct">
          <Check className="size-5" /> {praise(ex.id, explainIn, attempts.length > 1)}{" "}
          {ex.kind !== "choice" && ex.kind !== "gap" && <span className={cn("font-normal", zh && "font-cjk")} lang={language}>{fullSentence(ex, last_.grade.closest)}</span>}
        </p>
      )}

      {finished && (
        <div className="mt-4 flex justify-end">
          <Button ref={nextRef} onClick={() => onNext(attempts.length === 1 && solved)} data-testid="exercise-next">
            {last ? (explainIn === "en" ? "See results" : "Ver resultado") : explainIn === "en" ? "Next" : "Siguiente"} <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  );
}

function FeedbackBlock({
  feedback, attempt, grade, language, explainIn,
}: {
  feedback: Feedback; attempt: number; grade: Grade; language: TargetLanguage; explainIn: ExplainIn;
}) {
  return (
    <section className="mt-5 rounded-xl border border-warning/40 bg-warning/5 p-4" aria-live="polite" data-testid="grammar-feedback" data-attempt={attempt}>
      {/* (a) Validación del esfuerzo */}
      <p className="flex items-center gap-2 font-medium" data-testid="feedback-encouragement">
        <Sparkles className="size-4 text-primary" /> {feedback.encouragement}
      </p>
      {/* (b) Dónde está el error */}
      <p className="mt-2 flex items-start gap-2" data-testid="feedback-pinpoint">
        <X className="mt-1 size-4 shrink-0 text-danger" />
        <span>
          {feedback.pinpoint}
          {grade.wrong.length > 0 && (
            <span className="ml-2">
              {grade.wrong.map((w) => <mark key={w} lang={language} className="error-mark mr-1 rounded px-1 font-medium">{w}</mark>)}
            </span>
          )}
        </span>
      </p>
      {/* (c) La regla, en el idioma del estudiante */}
      <p className="mt-2 flex items-start gap-2 text-sm" data-testid="feedback-rule">
        <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" /> <span>{feedback.rule}</span>
      </p>
      {/* (d) Reintento, o la respuesta al tercer intento */}
      {feedback.retry && <p className="mt-3 border-t border-border/70 pt-3 font-medium" data-testid="feedback-retry">{feedback.retry}</p>}
      {feedback.reveal && (
        <p className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3" data-testid="feedback-reveal">
          <Eye className="size-4 text-success" />
          <span className="text-muted-foreground">{explainIn === "en" ? "Correct answer:" : "Respuesta correcta:"}</span>
          <strong className="font-semibold text-success" lang={language}>{feedback.reveal}</strong>
        </p>
      )}
    </section>
  );
}
