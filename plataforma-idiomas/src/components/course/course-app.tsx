"use client";
/**
 * Curso guiado: vista general (niveles A1→C2 con sus 6 módulos) y vista de módulo.
 * La URL refleja idioma, nivel y módulo (?lang=fr&nivel=A2&m=A2-3) para poder recargar o compartir.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpenCheck, CheckCircle2, GraduationCap, Headphones, Layers, MessagesSquare, PlayCircle } from "lucide-react";
import { AppBar } from "@/components/brand/app-bar";
import { LevelBadge, levelName } from "@/components/brand/badges";
import { PageHero } from "@/components/brand/illustrations";
import { Button } from "@/components/ui/button";
import { COURSE_LEVELS, courseModules, moduleById, moduleWords, type CourseModule } from "@/lib/course";
import { useCourseProgress } from "@/lib/course/progress";
import { LANGUAGES } from "@/lib/languages";
import { demoWords, ensureBigDeck } from "@/lib/srs/demo-deck";
import type { WordContent } from "@/lib/srs/types";
import type { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";
import { cn } from "@/lib/utils";
import { ModuleView } from "./module-view";
import { loadSentences, type SentenceBank } from "@/lib/course/sentences";
import { loadLessons, type LessonBank } from "@/lib/course/lessons";

const LANGS: TargetLanguage[] = ["en", "fr", "es", "zh"];

export function CourseApp({ initialLanguage, initialLevel, initialModule, initialLesson = null, serverTts = false }: {
  serverTts?: boolean;
  initialLanguage: TargetLanguage;
  initialLevel?: CefrLevel | null;
  initialModule?: string | null;
  /** Clase del módulo (1…6; la 3 y la 6 son repasos), como en ?clase=2. */
  initialLesson?: string | null;
}) {
  const [language, setLanguage] = useState<TargetLanguage>(initialLanguage);
  const startLevel = initialLevel && COURSE_LEVELS.includes(initialLevel) ? initialLevel : "A1";
  const [level, setLevel] = useState<CefrLevel>(moduleById(initialLanguage, initialModule)?.level ?? startLevel);
  const [moduleId, setModuleId] = useState<string | null>(moduleById(initialLanguage, initialModule)?.id ?? null);
  const [words, setWords] = useState<WordContent[] | null>(null);
  const [bank, setBank] = useState<SentenceBank | null>(null);
  const [lessons, setLessons] = useState<LessonBank | null>(null);
  const parsedLesson = Number(initialLesson);
  const [lesson, setLesson] = useState<number>(parsedLesson >= 1 && parsedLesson <= 6 ? parsedLesson - 1 : 0);
  const explainIn = LANGUAGES[language].defaultNative;
  const { progress, markDone, setLast, setListening } = useCourseProgress(language);

  useEffect(() => {
    let alive = true;
    setWords(null);
    setBank(null);
    setLessons(null);
    void loadLessons(language).then((b) => alive && setLessons(b));
    void ensureBigDeck(language).then(() => alive && setWords(demoWords(language, explainIn)));
    void loadSentences(language).then((b) => alive && setBank(b));
    return () => {
      alive = false;
    };
  }, [language, explainIn]);

  // URL en sintonía.
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("lang", language);
    url.searchParams.set("nivel", level);
    if (moduleId) {
      url.searchParams.set("m", moduleId);
      if (lesson >= 0) url.searchParams.set("clase", String(lesson + 1));
    } else {
      url.searchParams.delete("m");
      url.searchParams.delete("clase");
    }
    window.history.replaceState(null, "", url);
  }, [language, level, moduleId, lesson]);

  const modules = courseModules(language);
  const current = moduleId ? moduleById(language, moduleId) : null;

  const open = useCallback(
    (m: CourseModule, lessonIdx = 0) => {
      setLesson(lessonIdx);
      setModuleId(m.id);
      setLevel(m.level);
      setLast(m.id);
      window.scrollTo({ top: 0 });
    },
    [setLast],
  );

  const changeLanguage = (l: TargetLanguage) => {
    setLanguage(l);
    setModuleId(null);
  };

  return (
    <div className="min-h-dvh bg-background">
      <AppBar language={language} level={level} />
      <main className="mx-auto max-w-6xl px-4 py-6">
        {current ? (
          <ModuleView
            key={`${language}-${current.id}`}
            serverTts={serverTts}
            language={language}
            explainIn={explainIn}
            mod={current}
            words={words ? moduleWords(words, current) : null}
            lexicon={words}
            bank={bank}
            lessons={lessons}
            initialLesson={lesson}
            onOpenAt={open}
            onLessonChange={setLesson}
            done={progress.done.includes(current.id)}
            prev={modules[current.order - 1] ?? null}
            next={modules[current.order + 1] ?? null}
            onOpen={open}
            onOverview={() => setModuleId(null)}
            onComplete={() => markDone(current.id)}
            onListeningScore={(s) => setListening(current.id, s)}
          />
        ) : (
          <Overview
            language={language}
            level={level}
            modules={modules}
            words={words}
            done={progress.done}
            last={progress.last}
            listening={progress.listening}
            onLanguage={changeLanguage}
            onLevel={setLevel}
            onOpen={open}
          />
        )}
      </main>
    </div>
  );
}

function Overview({
  language, level, modules, words, done, last, listening, onLanguage, onLevel, onOpen,
}: {
  language: TargetLanguage; level: CefrLevel; modules: CourseModule[]; words: WordContent[] | null;
  done: string[]; last: string | null; listening: Record<string, number>;
  onLanguage: (l: TargetLanguage) => void; onLevel: (l: CefrLevel) => void; onOpen: (m: CourseModule) => void;
}) {
  const ofLevel = modules.filter((m) => m.level === level);
  const doneSet = useMemo(() => new Set(done), [done]);
  // Siguiente recomendado: el primero sin completar (o el último abierto).
  const resume = modules.find((m) => m.id === last && !doneSet.has(m.id)) ?? modules.find((m) => !doneSet.has(m.id)) ?? null;
  const levelDone = ofLevel.filter((m) => doneSet.has(m.id)).length;

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Curso guiado"
        title={<>Del nivel más básico al avanzado, <span className="text-brand-gradient">módulo a módulo</span></>}
        art={<GraduationCap className="mx-auto size-40 text-primary opacity-80" strokeWidth={1.2} />}
        testId="course-hero"
      >
        Seis niveles (A1→C2) con seis módulos cada uno. Cada módulo combina el vocabulario de su tramo, un punto de gramática,
        práctica de escucha y de conversación. Avanza con «Siguiente» o vuelve con «Anterior» cuando quieras.
      </PageHero>

      <div className="flex flex-wrap items-center gap-3">
        <div role="radiogroup" aria-label="Idioma del curso" className="flex flex-wrap gap-1.5">
          {LANGS.map((l) => (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={l === language}
              onClick={() => onLanguage(l)}
              data-testid={`course-lang-${l}`}
              className={cn(`lang-${l}`, "rounded-full px-3 py-1.5 text-sm font-medium", l === language ? "accent-chip" : "text-muted-foreground hover:bg-muted")}
            >
              {LANGUAGES[l].name}
            </button>
          ))}
        </div>
        {resume && (
          <Button className="ml-auto" onClick={() => onOpen(resume)} data-testid="course-resume">
            <PlayCircle /> {done.length ? "Continuar" : "Empezar"}: {resume.level} · {resume.title}
          </Button>
        )}
      </div>

      <nav aria-label="Niveles" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {COURSE_LEVELS.map((l) => {
          const n = modules.filter((m) => m.level === l && doneSet.has(m.id)).length;
          return (
            <button
              key={l}
              type="button"
              onClick={() => onLevel(l)}
              aria-current={l === level ? "true" : undefined}
              data-testid={`course-level-${l}`}
              className={cn(
                `lvl-${l}`,
                "rounded-2xl border p-3 text-left transition-colors",
                l === level ? "accent-ring accent-soft border-transparent" : "border-border bg-card hover:bg-muted",
              )}
            >
              <span className="accent-text font-serif text-xl font-semibold">{l}</span>
              <span className="block truncate text-xs text-muted-foreground">{levelName(l)}</span>
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted">
                <span className="accent-bar block h-full rounded-full" style={{ width: `${(100 * n) / 6}%` }} />
              </span>
            </button>
          );
        })}
      </nav>

      <section aria-labelledby="h-level">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="h-level" className="flex items-center gap-2 font-serif text-2xl font-semibold">
            <LevelBadge level={level} withName /> Módulos del nivel
          </h2>
          <p className="text-sm text-muted-foreground" data-testid="course-level-progress">{levelDone} de 6 completados</p>
        </div>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ofLevel.map((m) => {
            const isDone = doneSet.has(m.id);
            const count = words ? moduleWords(words, m).length : null;
            return (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => onOpen(m)}
                  data-testid="course-module-card"
                  data-module={m.id}
                  data-done={isDone || undefined}
                  className={cn(`lvl-${m.level}`, "card-lift flex h-full w-full flex-col rounded-2xl border border-border bg-card p-5 text-left shadow-sm")}
                >
                  <span className="flex items-center justify-between">
                    <span className="accent-chip rounded-full px-2.5 py-0.5 text-xs font-semibold">Módulo {m.index}</span>
                    {isDone && <CheckCircle2 className="size-5 text-success" aria-label="Completado" />}
                  </span>
                  <span className="mt-3 font-serif text-lg font-semibold leading-snug">{m.title}</span>
                  <span className="mt-1 text-sm text-muted-foreground">{m.grammar.title}</span>
                  <span className="mt-auto flex flex-wrap gap-3 pt-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Layers className="size-3.5" /> {count ?? "…"} palabras</span>
                    <span className="flex items-center gap-1"><BookOpenCheck className="size-3.5" /> Gramática</span>
                    <span className="flex items-center gap-1"><Headphones className="size-3.5" /> {listening[m.id] !== undefined ? `${listening[m.id]} %` : "Escucha"}</span>
                    <span className="flex items-center gap-1"><MessagesSquare className="size-3.5" /> Conversación</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-4 flex justify-end">
          {level !== "C2" && (
            <Button variant="ghost" onClick={() => onLevel(COURSE_LEVELS[COURSE_LEVELS.indexOf(level) + 1])}>
              Ver nivel {COURSE_LEVELS[COURSE_LEVELS.indexOf(level) + 1]} <ArrowRight />
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}
