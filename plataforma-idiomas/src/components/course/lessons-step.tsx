"use client";
/**
 * Paso «Clases» de un módulo, con el método Assimil: seis clases (diálogo, diálogo, repaso, diálogo,
 * diálogo, repaso). Cada diálogo trae audio (una voz por personaje), traducción, pronunciación, notas,
 * expresiones coloquiales nuevas y ejercicios; los repasos, la «segunda ola».
 * Los botones «Clase anterior / siguiente» recorren todo el curso (cruzan de módulo y de nivel).
 */
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, AudioLines, Check, Eye, EyeOff, Gauge, Loader2, MessageSquareQuote, Play, RotateCcw, Square, Volume2, Waves } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LessonArt } from "./lesson-art";
import { highlightWords, normalizeAnswer, type CourseModule } from "@/lib/course";
import { gapItems, lessonNumber, modulePlan, type Lesson, type LessonExpression, type LessonLine } from "@/lib/course/lessons";
import { LANGUAGES } from "@/lib/languages";
import { useDialogue, type DialogueRate } from "@/lib/speech/use-dialogue";
import type { WordContent } from "@/lib/srs/types";
import type { TargetLanguage } from "@/lib/tutor/schema";
import { cn } from "@/lib/utils";

const SEEN_KEY = (l: TargetLanguage) => `clases:v1:${l}`;

function useSeenLessons(language: TargetLanguage) {
  const [seen, setSeen] = useState<Set<string>>(new Set());
  useEffect(() => {
    try {
      setSeen(new Set(JSON.parse(localStorage.getItem(SEEN_KEY(language)) ?? "[]") as string[]));
    } catch {
      setSeen(new Set());
    }
  }, [language]);
  const mark = (id: string) =>
    setSeen((s) => {
      if (s.has(id)) return s;
      const next = new Set(s).add(id);
      try {
        localStorage.setItem(SEEN_KEY(language), JSON.stringify([...next]));
      } catch {
        /* sin almacenamiento */
      }
      return next;
    });
  return { seen, mark };
}

export function LessonsStep({
  language, mod, lessons, lexicon, lessonIdx, onLesson, prev, next, onOpenAt,
}: {
  language: TargetLanguage;
  mod: CourseModule;
  /** Las clases con diálogo del módulo (null mientras se cargan). */
  lessons: Lesson[] | null;
  lexicon: WordContent[];
  lessonIdx: number;
  onLesson: (i: number) => void;
  prev: CourseModule | null;
  next: CourseModule | null;
  /** Abre otro módulo en una clase concreta. */
  onOpenAt: (m: CourseModule, lesson: number) => void;
}) {
  const info = LANGUAGES[language];
  const audio = useDialogue(info.variant);
  const { seen, mark } = useSeenLessons(language);
  const plan = useMemo(() => modulePlan(lessons?.length ?? 0), [lessons]);
  const ids = plan.map((p) => (p.kind === "dialogue" ? `${mod.id}.${p.dialogue + 1}` : `${mod.id}.R${p.part}`));
  const last = plan.length - 1;
  // −1 = la última clase del módulo (al llegar con «Clase anterior» desde el módulo siguiente).
  const idx = lessonIdx < 0 ? Math.max(0, last) : Math.min(lessonIdx, Math.max(0, last));

  useEffect(() => {
    if (lessons && lessonIdx !== idx) onLesson(idx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessons, lessonIdx, idx]);

  useEffect(() => {
    audio.stop();
    if (lessons && ids[idx]) mark(ids[idx]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, lessons]);

  if (!lessons) {
    return <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando las clases…</p>;
  }

  const slot = plan[idx];
  const tabs = plan.map((p) => (p.kind === "dialogue" ? lessons[p.dialogue].title : `Repaso${plan.filter((x) => x.kind === "review").length > 1 ? ` ${p.part}` : ""} y segunda ola`));
  // Al volver al módulo anterior se abre su última clase (el último repaso).
  const goPrev = () => (idx > 0 ? onLesson(idx - 1) : prev && onOpenAt(prev, -1));
  const goNext = () => (idx < last ? onLesson(idx + 1) : next && onOpenAt(next, 0));
  const number = lessonNumber(mod, idx);

  return (
    <div className="space-y-6" data-testid="module-lessons">
      <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-label="Clases del módulo">
        {tabs.map((t, i) => (
          <li key={ids[i]}>
            <button
              type="button"
              onClick={() => onLesson(i)}
              aria-current={i === idx ? "true" : undefined}
              data-testid="lesson-tab"
              data-kind={plan[i].kind}
              className={cn(
                "flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors",
                i === idx ? "accent-chip border-transparent font-semibold" : "border-border bg-background/70 text-muted-foreground hover:text-foreground",
              )}
            >
              <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-xs", seen.has(ids[i]) ? "accent-solid" : "bg-muted")}>
                {seen.has(ids[i]) && i !== idx ? <Check className="size-3.5" /> : plan[i].kind === "review" ? <RotateCcw className="size-3.5" /> : i + 1}
              </span>
              <span className="min-w-0 truncate">{t}</span>
            </button>
          </li>
        ))}
      </ol>

      {slot.kind === "dialogue" ? (
        <LessonView key={lessons[slot.dialogue].id} language={language} lesson={lessons[slot.dialogue]} number={number} lexicon={lexicon} audio={audio} />
      ) : (
        <ReviewView key={ids[idx]} language={language} mod={mod} lessons={slot.dialogues.map((d) => lessons[d])} number={number} audio={audio} />
      )}

      <nav aria-label="Navegación entre clases" className="flex items-center justify-between gap-2 border-t border-border pt-4">
        <Button variant="outline" onClick={goPrev} disabled={idx === 0 && !prev} data-testid="lesson-prev">
          <ArrowLeft /> Clase anterior
        </Button>
        <span className="text-sm text-muted-foreground" data-testid="lesson-number">Lección {number}</span>
        <Button onClick={goNext} disabled={idx === last && !next} data-testid="lesson-next">
          Clase siguiente <ArrowRight />
        </Button>
      </nav>
    </div>
  );
}

type Audio = ReturnType<typeof useDialogue>;

function Toggle({ on, onClick, children, testId }: { on: boolean; onClick: () => void; children: React.ReactNode; testId?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      data-testid={testId}
      className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium", on ? "accent-chip border-transparent" : "border-border text-muted-foreground hover:text-foreground")}
    >
      {children}
    </button>
  );
}

function SayButton({ playing, onClick, label }: { playing: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn("grid size-8 shrink-0 place-items-center rounded-full border border-border transition-colors hover:bg-muted", playing && "accent-solid border-transparent")}
    >
      <Volume2 className="size-4" />
    </button>
  );
}

/** «Madame_Roux» → «Madame Roux» (en el formato, los nombres no llevan espacios). */
const speakerName = (s: string) => s.replace(/_/g, " ");

const SPEAKER_TONES = ["text-sky-700 dark:text-sky-300", "text-rose-700 dark:text-rose-300", "text-emerald-700 dark:text-emerald-300", "text-amber-700 dark:text-amber-300"];

function LessonView({ language, lesson, number, lexicon, audio }: {
  language: TargetLanguage; lesson: Lesson; number: number; lexicon: WordContent[]; audio: Audio;
}) {
  const [showTr, setShowTr] = useState(true);
  const [showPinyin, setShowPinyin] = useState(true);
  const [rate, setRate] = useState<DialogueRate>(1);
  const speakers = Object.keys(lesson.cast);
  const playingAll = audio.state.key === `d:${lesson.id}`;
  const known = useMemo(() => (text: string) => highlightWords(text, lexicon, language).filter((s) => s.hit).map((s) => s.text), [lexicon, language]);
  const gaps = useMemo(() => gapItems(lesson, language, known), [lesson, language, known]);

  return (
    <article className="space-y-6" data-testid="lesson" data-lesson={lesson.id}>
      <header className="grid items-center gap-5 md:grid-cols-[1fr_minmax(0,320px)]">
        <div>
          <p className="accent-text text-sm font-semibold tracking-[0.14em] uppercase">Lección {number} · Diálogo {lesson.index}</p>
          <h2 className="font-serif text-2xl font-semibold" data-testid="lesson-title">{lesson.title}</h2>
          <details className="mt-3 rounded-xl border border-border bg-background/60 p-3 text-sm">
            <summary className="cursor-pointer font-medium">Cómo estudiar esta clase (método Assimil)</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
              <li>Escucha el diálogo entero sin leer, para captar la música del idioma.</li>
              <li>Escúchalo otra vez leyendo el texto con la traducción.</li>
              <li>Repite cada línea en voz alta justo después de oírla (botón del altavoz).</li>
              <li>Lee las notas: explican lo nuevo sin memorizar reglas.</li>
              <li>Haz los ejercicios y vuelve a escuchar el diálogo una última vez.</li>
            </ol>
            <p className="mt-2 text-muted-foreground">Poco cada día es mejor que mucho de golpe: una clase diaria, sin prisa.</p>
          </details>
        </div>
        <figure className="overflow-hidden rounded-2xl border border-border shadow-sm">
          <LessonArt theme={lesson.theme} />
        </figure>
      </header>

      <section aria-labelledby={`dlg-${lesson.id}`} className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 id={`dlg-${lesson.id}`} className="mr-auto font-semibold">Diálogo</h3>
          <Button
            onClick={() => (playingAll ? audio.stop() : void audio.play(`d:${lesson.id}`, lesson.lines, lesson.cast, rate))}
            data-testid="dialogue-play"
          >
            {playingAll ? <><Square /> Detener</> : <><Play /> Escuchar el diálogo</>}
          </Button>
          <Toggle on={rate === 0.75} onClick={() => setRate(rate === 1 ? 0.75 : 1)} testId="dialogue-slow"><Gauge className="size-4" /> Lento</Toggle>
          <Toggle on={showTr} onClick={() => setShowTr(!showTr)} testId="dialogue-translation">{showTr ? <Eye className="size-4" /> : <EyeOff className="size-4" />} Traducción</Toggle>
          {language === "zh"
            ? <Toggle on={showPinyin} onClick={() => setShowPinyin(!showPinyin)} testId="dialogue-pinyin">Pinyin</Toggle>
            : <Toggle on={showPinyin} onClick={() => setShowPinyin(!showPinyin)} testId="dialogue-pron"><AudioLines className="size-4" /> Pronunciación</Toggle>}
        </div>
        <p className="text-xs text-muted-foreground">
          Reparto: {speakers.map((s, i) => (
            <span key={s} className={cn("font-semibold", SPEAKER_TONES[i % SPEAKER_TONES.length])}>{speakerName(s)}{i < speakers.length - 1 ? " · " : ""}</span>
          ))}
          {" "}— cada personaje tiene su propia voz.
        </p>
        <ol className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-sm" data-testid="dialogue">
          {lesson.lines.map((l) => {
            const active = audio.state.key?.endsWith(lesson.id) && audio.state.line === l.n;
            const tone = SPEAKER_TONES[speakers.indexOf(l.speaker) % SPEAKER_TONES.length];
            return (
              <li
                key={l.n}
                data-testid="dialogue-line"
                data-active={active ? "true" : undefined}
                className={cn("grid grid-cols-[2.25rem_1fr_auto] items-start gap-3 px-4 py-3 transition-colors", active ? "accent-chip" : "hover:bg-muted/40")}
              >
                <span aria-hidden className={cn("mt-0.5 grid size-9 place-items-center rounded-full border-2 border-current bg-background text-sm font-bold", tone)}>
                  {speakerName(l.speaker).trim().charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="flex items-baseline gap-2 text-xs font-semibold tracking-wide uppercase">
                    <span className={tone}>{speakerName(l.speaker)}</span>
                    <span className="font-normal text-muted-foreground tabular-nums normal-case">· {l.n}</span>
                  </p>
                  <p className={cn("text-lg leading-snug", language === "zh" && "font-cjk text-xl")} lang={language}>
                    <Highlighted text={l.text} lexicon={lexicon} language={language} />
                  </p>
                  {l.pinyin && showPinyin && <p className="text-sm text-muted-foreground" data-testid="line-pinyin">{l.pinyin}</p>}
                  {l.ipa && showPinyin && (
                    <p className="font-ipa text-sm text-muted-foreground" data-testid="line-ipa">
                      <span className="sr-only">Pronunciación: </span>/{l.ipa}/
                    </p>
                  )}
                  {showTr && <p className="text-sm text-muted-foreground italic" data-testid="line-translation">{l.translation}</p>}
                </div>
                <SayButton playing={audio.state.key === `l:${lesson.id}:${l.n}`} label={`Escuchar la línea ${l.n}`} onClick={() => void audio.play(`l:${lesson.id}:${l.n}`, [l], lesson.cast, rate)} />
              </li>
            );
          })}
        </ol>
      </section>

      {lesson.notes.length > 0 && (
        <section className="rounded-2xl border border-border bg-background/60 p-4" data-testid="lesson-notes">
          <h3 className="font-semibold">Notas</h3>
          <ol className="mt-2 space-y-2 text-sm">
            {lesson.notes.map((n, i) => (
              <li key={i} className="flex gap-2">
                <span className="accent-chip h-fit shrink-0 rounded-md px-1.5 py-0.5 text-xs font-semibold">({i + 1}) línea{n.refs.length > 1 ? "s" : ""} {n.refs.join(", ")}</span>
                <span>{n.text}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {lesson.expressions.length > 0 && <ExpressionsView language={language} lessonId={lesson.id} items={lesson.expressions} audio={audio} />}

      <TranslateExercise language={language} lesson={lesson} audio={audio} />
      {gaps.length > 0 && <GapExercise language={language} lessonId={lesson.id} items={gaps} />}
    </article>
  );
}

/** Expresiones coloquiales nuevas de la clase: aparecen en el diálogo y no han salido antes en el curso. */
function ExpressionsView({ language, lessonId, items, audio, title = "Expresiones nuevas" }: {
  language: TargetLanguage; lessonId: string; items: LessonExpression[]; audio: Audio; title?: string;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-xs" aria-labelledby={`expr-${lessonId}`} data-testid="lesson-expressions">
      <div className="flex items-center gap-2">
        <MessageSquareQuote className="accent-text size-5" aria-hidden />
        <h3 id={`expr-${lessonId}`} className="font-semibold">{title}</h3>
        <span className="ml-auto text-xs text-muted-foreground">Coloquiales, como se dicen en la calle</span>
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((e, i) => (
          <li key={i} className="flex items-start gap-3 rounded-xl border border-border bg-background/60 p-3" data-testid="lesson-expression">
            <SayButton playing={audio.state.key === `x:${lessonId}:${i}`} label={`Escuchar «${e.text}»`} onClick={() => void audio.say(`x:${lessonId}:${i}`, e.text, 1, e.audio)} />
            <div className="min-w-0">
              <p className={cn("font-semibold", language === "zh" && "font-cjk text-lg")} lang={language}>{e.text}</p>
              {e.pinyin && <p className="text-sm text-muted-foreground">{e.pinyin}</p>}
              {e.ipa && <p className="font-ipa text-sm text-muted-foreground">/{e.ipa}/</p>}
              <p className="text-sm">{e.translation}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Highlighted({ text, lexicon, language }: { text: string; lexicon: WordContent[]; language: TargetLanguage }) {
  const parts = useMemo(() => highlightWords(text, lexicon, language), [text, lexicon, language]);
  return (
    <>
      {parts.map((p, i) =>
        p.hit ? (
          <span key={i} className="accent-text underline decoration-2 underline-offset-4" title={p.hit} data-testid="lesson-word">{p.text}</span>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

function TranslateExercise({ language, lesson, audio }: { language: TargetLanguage; lesson: Lesson; audio: Audio }) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  if (!lesson.exercises.length) return null;
  return (
    <section className="space-y-2" data-testid="lesson-exercise-translate">
      <h3 className="font-semibold">Ejercicio 1 · ¿Qué significa?</h3>
      <p className="text-sm text-muted-foreground">Escucha, lee en voz alta y traduce mentalmente; después comprueba.</p>
      <ol className="space-y-2">
        {lesson.exercises.map((e, i) => (
          <li key={i} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background/60 p-3">
            <SayButton playing={audio.state.key === `e:${lesson.id}:${i}`} label="Escuchar la frase" onClick={() => void audio.say(`e:${lesson.id}:${i}`, e.text)} />
            <div className="min-w-0 flex-1">
              <p className={cn("font-medium", language === "zh" && "font-cjk text-lg")} lang={language}>{e.text}</p>
              {e.pinyin && <p className="text-sm text-muted-foreground">{e.pinyin}</p>}
              {e.ipa && <p className="font-ipa text-sm text-muted-foreground" data-testid="exercise-ipa">/{e.ipa}/</p>}
              {open.has(i) && <p className="text-sm text-success" data-testid="exercise-answer">{e.translation}</p>}
            </div>
            {!open.has(i) && (
              <Button size="sm" variant="outline" onClick={() => setOpen(new Set(open).add(i))} data-testid="exercise-reveal">Ver traducción</Button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

type GapVerdict = "ok" | "accent" | "no";

function GapExercise({ language, lessonId, items }: { language: TargetLanguage; lessonId: string; items: ReturnType<typeof gapItems> }) {
  const [answers, setAnswers] = useState<string[]>(items.map(() => ""));
  const [checked, setChecked] = useState<GapVerdict[] | null>(null);
  const [reveal, setReveal] = useState(false);
  const judge = (a: string, model: string): GapVerdict => {
    const strip = (s: string) => s.trim().toLowerCase().replace(/[’]/g, "'");
    if (strip(a) === strip(model)) return "ok";
    if (normalizeAnswer(a, language) === normalizeAnswer(model, language)) return "accent";
    return "no";
  };
  return (
    <section className="space-y-2" data-testid="lesson-exercise-gaps">
      <h3 className="font-semibold">Ejercicio 2 · Completa con las palabras que faltan</h3>
      <ol className="space-y-2">
        {items.map((g, i) => (
          <li key={`${lessonId}-${g.line.n}`} className="rounded-xl border border-border bg-background/60 p-3">
            <p className="text-sm text-muted-foreground italic">{g.line.translation}</p>
            <p className={cn("mt-1 flex flex-wrap items-center gap-1", language === "zh" && "font-cjk text-lg")} lang={language}>
              <span>{g.before}</span>
              <input
                aria-label={`Palabra que falta en la línea ${g.line.n}`}
                value={reveal ? g.answer : answers[i]}
                readOnly={reveal}
                onChange={(e) => setAnswers(answers.map((a, k) => (k === i ? e.target.value : a)))}
                size={Math.max(4, g.answer.length + 1)}
                data-testid="gap-input"
                className={cn(
                  "rounded-md border bg-card px-2 py-0.5 text-center font-medium",
                  checked?.[i] === "ok" ? "border-success" : checked?.[i] === "accent" ? "border-amber-500" : checked?.[i] === "no" ? "border-destructive" : "border-border",
                )}
              />
              <span>{g.after}</span>
            </p>
            {checked && !reveal && (
              <p className="mt-1 text-xs font-medium" data-testid="gap-verdict" data-verdict={checked[i]}>
                {checked[i] === "ok" ? "¡Correcto!" : checked[i] === "accent" ? "Casi: revisa los acentos o las mayúsculas." : "Todavía no. Vuelve a escuchar la línea."}
              </p>
            )}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setChecked(items.map((g, i) => judge(answers[i], g.answer)))} data-testid="gap-check">Comprobar</Button>
        <Button size="sm" variant="outline" onClick={() => setReveal(!reveal)} data-testid="gap-reveal">{reveal ? <><RotateCcw /> Volver a intentarlo</> : "Ver respuestas"}</Button>
      </div>
    </section>
  );
}

/** Clase de repaso: notas y expresiones de los diálogos que repasa y «segunda ola» (del español al idioma meta). */
function ReviewView({ language, mod, lessons, number, audio }: {
  language: TargetLanguage; mod: CourseModule; lessons: Lesson[]; number: number; audio: Audio;
}) {
  const [shown, setShown] = useState<Set<string>>(new Set());
  return (
    <article className="space-y-6" data-testid="lesson-review">
      <header className="grid items-center gap-5 md:grid-cols-[1fr_minmax(0,320px)]">
        <div>
          <p className="accent-text text-sm font-semibold tracking-[0.14em] uppercase">Lección {number} · Repaso</p>
          <h2 className="font-serif text-2xl font-semibold">Repaso y segunda ola</h2>
          <p className="mt-2 text-muted-foreground">
            Como en las lecciones de repaso de Assimil, recoge lo esencial de {lessons.length === 1 ? "la clase anterior" : `las ${lessons.length} clases anteriores`} de «{mod.title}» y te
            propone la <strong className="text-foreground">segunda ola</strong>: ahora vas tú del español al {LANGUAGES[language].name.toLowerCase()}.
          </p>
        </div>
        <figure className="overflow-hidden rounded-2xl border border-border shadow-sm">
          <LessonArt theme={lessons[0]?.theme ?? "libros"} />
        </figure>
      </header>

      <section className="rounded-2xl border border-border bg-background/60 p-4">
        <h3 className="font-semibold">Lo que has aprendido</h3>
        <p className="mt-1 text-sm text-muted-foreground">Gramática del módulo: <strong className="text-foreground">{mod.grammar.title}</strong>. {mod.grammar.explanation}</p>
        <ul className="mt-3 space-y-2 text-sm" data-testid="review-notes">
          {lessons.flatMap((l) => l.notes.map((n, i) => (
            <li key={`${l.id}-${i}`} className="flex gap-2"><span className="accent-chip h-fit shrink-0 rounded-md px-1.5 py-0.5 text-xs font-semibold">Diálogo {l.index}</span><span>{n.text}</span></li>
          )))}
        </ul>
      </section>

      {lessons.some((l) => l.expressions.length > 0) && (
        <ExpressionsView language={language} lessonId={`R-${lessons[0].id}`} items={lessons.flatMap((l) => l.expressions)} audio={audio} title="Expresiones que ya conoces" />
      )}

      {lessons.map((l) => (
        <section key={l.id} className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="mr-auto font-semibold"><Waves className="mr-1 inline size-4" /> Segunda ola · {l.title}</h3>
            <Button size="sm" variant="outline" onClick={() => setShown(new Set([...shown, ...l.lines.map((x) => `${l.id}:${x.n}`)]))}>Mostrar todo</Button>
          </div>
          <p className="text-sm text-muted-foreground">Lee la frase en español, dila en voz alta en el idioma que estudias y después comprueba y escucha.</p>
          <ol className="space-y-2" data-testid="second-wave">
            {l.lines.map((x: LessonLine) => {
              const k = `${l.id}:${x.n}`;
              return (
                <li key={k} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background/60 p-3" data-testid="wave-item">
                  <span className="text-sm font-semibold text-muted-foreground tabular-nums">{x.n}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm italic">{x.translation}</p>
                    {shown.has(k) && (
                      <p className={cn("font-medium", language === "zh" && "font-cjk text-lg")} lang={language} data-testid="wave-answer">
                        {x.text}{x.pinyin ? <span className="ml-2 text-sm font-normal text-muted-foreground">{x.pinyin}</span> : null}
                      </p>
                    )}
                  </div>
                  {shown.has(k) ? (
                    <SayButton playing={audio.state.key === `w:${k}`} label="Escuchar" onClick={() => void audio.play(`w:${k}`, [x], l.cast)} />
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setShown(new Set(shown).add(k))} data-testid="wave-reveal">Comprobar</Button>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </article>
  );
}
