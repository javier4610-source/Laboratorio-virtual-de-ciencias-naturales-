"use client";
/**
 * Laboratorio de pronunciación.
 *   · Sonidos: pares mínimos para entrenar el oído (escuchar y elegir) y para decirlos.
 *   · Frases: modelo con karaoke y AFI/pinyin; se graba la lectura y se puntúa palabra a palabra.
 *   · Tonos (chino): curva de entonación del micrófono comparada con la del tono esperado.
 * La retroalimentación sigue los cuatro pasos de Lía: ánimo · dónde · regla · otro intento.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  ArrowLeft, Check, Ear, GraduationCap, Lightbulb, Mic, Moon, RotateCcw, Sparkles, Square, Sun, Volume2, X,
} from "lucide-react";
import type { TargetLanguage, Utterance } from "@/lib/tutor/schema";
import { useSpeech, type SpeechRate } from "@/lib/speech/use-speech";
import { useDictation } from "@/lib/speech/use-dictation";
import { LANGUAGES } from "@/lib/languages";
import { explain } from "@/lib/grammar/types";
import { LABS, TONE_GUIDE, type LabSentence, type LabWord, type SoundFocus, type ToneSyllable } from "@/lib/pronunciation/drills";
import { labUtterance, readingFeedback, scoreReading, toneFeedback, type PronunciationFeedback, type ReadingScore } from "@/lib/pronunciation/scoring";
import { contourSemitones, resample } from "@/lib/pronunciation/pitch";
import { classifyTone, TONE_MARK, TONE_TEMPLATES, type Tone, type ToneResult } from "@/lib/pronunciation/tones";
import { useMicPitch } from "@/lib/pronunciation/use-mic-pitch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";

type Section = "sonidos" | "frases" | "tonos";
type ExplainIn = "es" | "en";

interface Props {
  serverTts: boolean;
  serverStt: boolean;
  initialLanguage: TargetLanguage;
}

export function PronunciationLab({ serverTts, serverStt, initialLanguage }: Props) {
  const [language, setLanguage] = useState<TargetLanguage>(initialLanguage);
  const [section, setSection] = useState<Section>("sonidos");
  const [rate, setRate] = useState<SpeechRate>(1);
  const explainIn: ExplainIn = LANGUAGES[language].defaultNative === "en" ? "en" : "es";
  const speech = useSpeech({ serverTts });
  const lab = LABS[language];
  const info = LANGUAGES[language];

  const play = useCallback(
    (key: string, u: Utterance, r: SpeechRate = rate) => void speech.play({ key, utterances: [u], variant: info.variant, rate: r }),
    [speech, info.variant, rate],
  );

  const changeLanguage = (l: TargetLanguage) => {
    speech.stop();
    setLanguage(l);
    if (l !== "zh" && section === "tonos") setSection("sonidos");
  };

  const sections: { value: Section; label: string }[] = [
    { value: "sonidos", label: "Sonidos" },
    { value: "frases", label: "Frases" },
    ...(lab.tones ? [{ value: "tonos" as const, label: "Tonos" }] : []),
  ];

  return (
    <div className="min-h-dvh bg-background">
      <LabHeader language={language} onLanguage={changeLanguage} />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Laboratorio de pronunciación</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Escucha el modelo de Lía, entrena el oído con pares mínimos y grábate: verás qué palabras se entienden
          {lab.tones ? " y, en chino, la curva de cada tono" : ""}. El audio se analiza en tu navegador.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <Segmented<Section> label="Sección" value={section} onChange={(s) => { speech.stop(); setSection(s); }} options={sections} />
          <Segmented<SpeechRate>
            label="Velocidad de la voz"
            value={rate}
            onChange={setRate}
            options={[{ value: 0.75, label: "0.75×" }, { value: 1, label: "1×" }, { value: 1.25, label: "1.25×" }]}
          />
        </div>
        <div className="mt-6">
          {section === "sonidos" && (
            <SoundsSection key={language} language={language} explainIn={explainIn} sounds={lab.sounds} serverStt={serverStt} play={play} speakingKey={speech.state.key} />
          )}
          {section === "frases" && (
            <SentencesSection
              key={language} language={language} explainIn={explainIn} sentences={lab.sentences} sounds={lab.sounds}
              serverStt={serverStt} play={play} speech={speech.state}
            />
          )}
          {section === "tonos" && lab.tones && (
            <TonesSection explainIn={explainIn} syllables={lab.tones} play={play} speakingKey={speech.state.key} />
          )}
        </div>
      </main>
    </div>
  );
}

// ---------------------------------------------------------------------------

function LabHeader({ language, onLanguage }: { language: TargetLanguage; onLanguage: (l: TargetLanguage) => void }) {
  const { resolvedTheme, setTheme } = useTheme();
  const select = "h-9 rounded-lg border border-border bg-card px-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <header className="border-b border-border bg-card/70 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
        <Link href="/" className="mr-2 flex items-center gap-2 font-serif text-lg font-semibold tracking-tight">
          <GraduationCap className="size-5 text-primary" /> Academia Lía
        </Link>
        <span className="text-sm font-medium text-muted-foreground">Pronunciación</span>
        <label className="sr-only" htmlFor="p-lang">Idioma que estudias</label>
        <select id="p-lang" className={select} value={language} onChange={(e) => onLanguage(e.target.value as TargetLanguage)} data-testid="lab-language">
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
  );
}

function FeedbackSteps({ feedback, testId = "lab-feedback" }: { feedback: PronunciationFeedback; testId?: string }) {
  const ok = !feedback.pinpoint;
  return (
    <section
      className={cn("mt-4 rounded-xl border p-4", ok ? "border-success/40 bg-success/5" : "border-warning/40 bg-warning/5")}
      aria-live="polite"
      data-testid={testId}
    >
      <p className="flex items-center gap-2 font-medium" data-testid="lab-encouragement">
        {ok ? <Check className="size-4 text-success" /> : <Sparkles className="size-4 text-primary" />} {feedback.encouragement}
      </p>
      {feedback.pinpoint && (
        <p className="mt-2 flex items-start gap-2" data-testid="lab-pinpoint"><X className="mt-1 size-4 shrink-0 text-danger" /> {feedback.pinpoint}</p>
      )}
      {feedback.rule && (
        <p className="mt-2 flex items-start gap-2 text-sm" data-testid="lab-rule"><Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" /> {feedback.rule}</p>
      )}
      {feedback.retry && <p className="mt-3 border-t border-border/70 pt-3 font-medium" data-testid="lab-retry">{feedback.retry}</p>}
    </section>
  );
}

/** Botón de grabación con reconocimiento de voz (servidor o navegador). */
function RecordButton({
  language, serverStt, onHeard, label = "Grabar", testId,
}: {
  language: TargetLanguage; serverStt: boolean; onHeard: (text: string) => void; label?: string; testId?: string;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const dictation = useDictation({
    serverStt,
    variant: LANGUAGES[language].variant,
    onResult: (text) => { setNotice(null); onHeard(text); },
    onError: setNotice,
  });
  // `supported` depende del navegador: se evalúa tras montar para no desajustar la hidratación.
  const [supported, setSupported] = useState(true);
  useEffect(() => setSupported(dictation.supported), [dictation.supported]);
  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        variant={dictation.recording ? "danger" : "default"}
        onClick={() => (dictation.recording ? dictation.stop() : void dictation.start())}
        disabled={!supported || dictation.transcribing}
        data-testid={testId}
      >
        {dictation.recording ? <><Square /> Parar</> : <><Mic /> {dictation.transcribing ? "Analizando…" : label}</>}
      </Button>
      {!supported && (
        <p className="text-xs text-muted-foreground">Tu navegador no reconoce voz: usa Chrome, Edge o Safari, o configura la transcripción del servidor.</p>
      )}
      {notice && <p className="text-xs text-danger" role="alert">{notice}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sonidos y pares mínimos

function SoundsSection({
  language, explainIn, sounds, serverStt, play, speakingKey,
}: {
  language: TargetLanguage; explainIn: ExplainIn; sounds: SoundFocus[]; serverStt: boolean;
  play: (key: string, u: Utterance, r?: SpeechRate) => void; speakingKey: string | null;
}) {
  const [soundId, setSoundId] = useState(sounds[0].id);
  const sound = sounds.find((s) => s.id === soundId) ?? sounds[0];
  const zh = language === "zh";
  const sayWord = (wd: LabWord) => play(`w:${wd.text}`, labUtterance(wd.text, wd.phonetic, language));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Sonidos">
        {sounds.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={s.id === sound.id}
            onClick={() => setSoundId(s.id)}
            className={cn("rounded-full border px-3 py-1.5 text-sm transition-colors",
              s.id === sound.id ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground")}
            data-testid="sound-tab"
          >
            {explain(s.title, explainIn)}
          </button>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm" data-testid="sound-card" data-sound={sound.id}>
        <h2 className="font-serif text-2xl font-semibold">{explain(sound.title, explainIn)}</h2>
        <p className="mt-2">{explain(sound.explanation, explainIn)}</p>
        <p className="mt-2 flex gap-2 text-sm text-muted-foreground"><Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" /> {explain(sound.tip, explainIn)}</p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {sound.pairs.map(([a, b]) => (
            <li key={a.text + b.text} className="grid grid-cols-2 gap-2 rounded-xl bg-muted/50 p-3" data-testid="minimal-pair">
              {[a, b].map((wd) => (
                <div key={wd.text} className="flex items-center gap-2">
                  <Button variant="ghost" size="icon-sm" aria-label={`Escuchar ${wd.text}`} onClick={() => sayWord(wd)}
                    className={cn(speakingKey === `w:${wd.text}` && "text-primary")}>
                    <Volume2 />
                  </Button>
                  <div>
                    <p className={cn("text-lg font-medium", zh && "font-cjk")} lang={language}>{wd.text}</p>
                    <p className="text-xs text-muted-foreground">{zh ? wd.phonetic : `/${wd.phonetic}/`} · {explain(wd.meaning, explainIn)}</p>
                  </div>
                </div>
              ))}
            </li>
          ))}
        </ul>
      </section>

      <EarQuiz key={`q:${sound.id}`} sound={sound} language={language} explainIn={explainIn} sayWord={sayWord} />
      <SayWord key={`s:${sound.id}`} sound={sound} language={language} explainIn={explainIn} serverStt={serverStt} sayWord={sayWord} />
    </div>
  );
}

const QUIZ_ROUNDS = 6;

/** Entrenar el oído: suena una palabra del par y hay que reconocerla. */
function EarQuiz({
  sound, language, explainIn, sayWord,
}: {
  sound: SoundFocus; language: TargetLanguage; explainIn: ExplainIn; sayWord: (w: LabWord) => void;
}) {
  const pairs = sound.pairs.filter(([a, b]) => a.phonetic !== b.phonetic);
  const [rounds, setRounds] = useState<{ pair: [LabWord, LabWord]; answer: 0 | 1 }[] | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<0 | 1 | null>(null);
  const [correct, setCorrect] = useState(0);
  const zh = language === "zh";

  if (!pairs.length) {
    return (
      <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground" data-testid="ear-quiz-homophones">
        Estas palabras suenan igual: aquí no hay nada que distinguir de oído, solo de ortografía.
      </p>
    );
  }

  const startQuiz = () => {
    const r = Array.from({ length: QUIZ_ROUNDS }, () => ({
      pair: pairs[Math.floor(Math.random() * pairs.length)],
      answer: (Math.random() < 0.5 ? 0 : 1) as 0 | 1,
    }));
    setRounds(r);
    setIndex(0);
    setPicked(null);
    setCorrect(0);
    sayWord(r[0].pair[r[0].answer]);
  };

  const round = rounds?.[index];
  const finished = rounds !== null && index >= rounds.length;

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm" data-testid="ear-quiz">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold"><Ear className="size-5 text-primary" /> Entrena el oído</h3>
        {rounds && !finished && <span className="text-sm tabular-nums text-muted-foreground" data-testid="quiz-progress">{index + 1} / {rounds.length}</span>}
      </div>
      {!rounds && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">Sonará una palabra de cada par: elige cuál has oído.</p>
          <Button onClick={startQuiz} data-testid="quiz-start"><Ear /> Empezar ({QUIZ_ROUNDS} rondas)</Button>
        </div>
      )}
      {round && (
        <div className="mt-4 space-y-3">
          <Button variant="outline" onClick={() => sayWord(round.pair[round.answer])} data-testid="quiz-replay"><Volume2 /> Escuchar otra vez</Button>
          <div className="grid grid-cols-2 gap-3">
            {round.pair.map((wd, k) => {
              const isAnswer = k === round.answer;
              return (
                <Button
                  key={wd.text}
                  variant="outline"
                  size="lg"
                  lang={language}
                  disabled={picked !== null}
                  onClick={() => {
                    setPicked(k as 0 | 1);
                    if (isAnswer) setCorrect((c) => c + 1);
                  }}
                  className={cn("h-14 text-xl", zh && "font-cjk",
                    picked !== null && isAnswer && "border-success bg-success/10 text-success disabled:opacity-100",
                    picked === k && !isAnswer && "border-danger/50 text-danger disabled:opacity-100")}
                  data-testid="quiz-option"
                >
                  {wd.text}
                </Button>
              );
            })}
          </div>
          {picked !== null && (
            <div className="flex flex-wrap items-center justify-between gap-3" data-testid="quiz-result" data-correct={picked === round.answer}>
              <p className={cn("text-sm", picked === round.answer ? "text-success" : "text-danger")}>
                {picked === round.answer
                  ? "¡Bien oído!"
                  : `Era «${round.pair[round.answer].text}» (${zh ? round.pair[round.answer].phonetic : `/${round.pair[round.answer].phonetic}/`}). ${explain(sound.explanation, explainIn)}`}
              </p>
              <Button
                size="sm"
                onClick={() => {
                  const next = index + 1;
                  setIndex(next);
                  setPicked(null);
                  if (rounds && next < rounds.length) sayWord(rounds[next].pair[rounds[next].answer]);
                }}
                data-testid="quiz-next"
              >
                Siguiente
              </Button>
            </div>
          )}
        </div>
      )}
      {finished && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="font-medium" data-testid="quiz-score">{correct} de {rounds.length} aciertos</p>
          <Button variant="outline" size="sm" onClick={startQuiz}><RotateCcw /> Otra vez</Button>
        </div>
      )}
    </section>
  );
}

/** Decir una palabra del par: ¿se reconoce la buena o la otra? */
function SayWord({
  sound, language, explainIn, serverStt, sayWord,
}: {
  sound: SoundFocus; language: TargetLanguage; explainIn: ExplainIn; serverStt: boolean; sayWord: (w: LabWord) => void;
}) {
  const words = useMemo(() => sound.pairs.flat(), [sound]);
  const [index, setIndex] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [feedback, setFeedback] = useState<PronunciationFeedback | null>(null);
  const target = words[index % words.length];
  const zh = language === "zh";

  const onHeard = (heard: string) => {
    const n = attempt + 1;
    setAttempt(n);
    const result = scoreReading(target.text, heard, language);
    const fb = readingFeedback(result, sound, explainIn, n);
    // Si se oyó la otra palabra del par, se dice explícitamente.
    const other = sound.pairs.find((p) => p.includes(target))?.find((x) => x !== target);
    if (result.score < 100 && other && scoreReading(other.text, heard, language).score === 100) {
      fb.pinpoint = explainIn === "en"
        ? `It sounded like «${other.text}», the other word of the pair.`
        : `Se entendió «${other.text}», la otra palabra del par.`;
    }
    setFeedback(fb);
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm" data-testid="say-word">
      <h3 className="flex items-center gap-2 font-semibold"><Mic className="size-5 text-primary" /> Ahora dilo tú</h3>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <div>
          <p className={cn("text-3xl font-semibold", zh && "font-cjk")} lang={language} data-testid="say-target">{target.text}</p>
          <p className="text-sm text-muted-foreground">{zh ? target.phonetic : `/${target.phonetic}/`} · {explain(target.meaning, explainIn)}</p>
        </div>
        <Button variant="ghost" size="icon" aria-label="Escuchar el modelo" onClick={() => sayWord(target)}><Volume2 /></Button>
        <RecordButton language={language} serverStt={serverStt} onHeard={onHeard} testId="say-record" />
        <Button variant="ghost" onClick={() => { setIndex((i) => i + 1); setAttempt(0); setFeedback(null); }} data-testid="say-next">Otra palabra</Button>
      </div>
      {feedback && <FeedbackSteps feedback={feedback} />}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Frases

function SentencesSection({
  language, explainIn, sentences, sounds, serverStt, play, speech,
}: {
  language: TargetLanguage; explainIn: ExplainIn; sentences: LabSentence[]; sounds: SoundFocus[]; serverStt: boolean;
  play: (key: string, u: Utterance, r?: SpeechRate) => void; speech: { key: string | null; token: number };
}) {
  const [index, setIndex] = useState(0);
  const [showPhonetic, setShowPhonetic] = useState(true);
  const [showTranslation, setShowTranslation] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<ReadingScore | null>(null);
  const [heard, setHeard] = useState("");
  const [best, setBest] = useState<Record<string, number>>({});
  const s = sentences[index];
  const u = useMemo(() => labUtterance(s.text, s.phonetic, language), [s, language]);
  const focus = sounds.find((x) => x.id === s.focus) ?? null;
  const key = `f:${s.id}`;
  const zh = language === "zh";

  const select = (i: number) => {
    setIndex(i);
    setAttempt(0);
    setResult(null);
    setHeard("");
  };

  const onHeard = (text: string) => {
    const r = scoreReading(s.text, text, language);
    setAttempt((a) => a + 1);
    setResult(r);
    setHeard(text);
    setBest((b) => ({ ...b, [s.id]: Math.max(b[s.id] ?? 0, r.score) }));
  };

  const statusOf = (ti: number): "ok" | "wrong" | "missed" | null => {
    if (!result) return null;
    // Palabras puntuadas en el mismo orden que los tokens con letras.
    const wordIndex = u.tokens.slice(0, ti + 1).filter((tk) => !tk.is_punctuation).length - 1;
    return result.words[wordIndex]?.status ?? null;
  };

  return (
    <div className="grid gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
      <ol className="space-y-1.5" aria-label="Frases">
        {sentences.map((x, i) => (
          <li key={x.id}>
            <button
              type="button"
              onClick={() => select(i)}
              className={cn("flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm",
                i === index ? "bg-primary/10 text-primary" : "hover:bg-muted")}
              lang={language}
              data-testid="sentence-item"
            >
              <span className={cn("truncate", zh && "font-cjk")}>{x.text}</span>
              {best[x.id] !== undefined && <Badge tone={best[x.id] === 100 ? "success" : "neutral"}>{best[x.id]}</Badge>}
            </button>
          </li>
        ))}
      </ol>

      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm" data-testid="sentence-card" data-id={s.id}>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => play(key, u)} data-testid="sentence-play"><Volume2 /> Escuchar</Button>
          <Button variant="ghost" size="sm" aria-pressed={showPhonetic} onClick={() => setShowPhonetic((v) => !v)}>{LANGUAGES[language].phoneticLabel}</Button>
          <Button variant="ghost" size="sm" aria-pressed={showTranslation} onClick={() => setShowTranslation((v) => !v)}>Traducción</Button>
        </div>

        <p className={cn("mt-5 flex flex-wrap gap-x-2 gap-y-3 text-2xl leading-tight", zh && "gap-x-1 font-cjk")} lang={language} data-testid="sentence-text">
          {u.tokens.map((tk, ti) => {
            const st = statusOf(ti);
            const active = speech.key === key && speech.token === ti;
            return (
              <span key={ti} className="inline-flex flex-col items-center" data-testid={tk.is_punctuation ? undefined : "sentence-word"} data-status={st ?? undefined}>
                <span
                  className={cn("rounded px-0.5 transition-colors",
                    active && "bg-primary/15 text-primary",
                    st === "ok" && "text-success", st === "wrong" && "error-mark", st === "missed" && "text-danger underline decoration-dotted")}
                >
                  {tk.surface}
                </span>
                {showPhonetic && !tk.is_punctuation && <span className="text-xs font-normal text-muted-foreground">{tk.phonetic}</span>}
              </span>
            );
          })}
        </p>
        {showTranslation && <p className="mt-3 text-muted-foreground">{explain(s.translation, explainIn)}</p>}
        {focus && <p className="mt-4 text-sm text-muted-foreground">Sonido que se practica: <strong className="font-medium text-foreground">{explain(focus.title, explainIn)}</strong></p>}

        <div className="mt-5 flex flex-wrap items-start gap-3">
          <RecordButton language={language} serverStt={serverStt} onHeard={onHeard} label={attempt ? "Grabar otra vez" : "Leer en voz alta"} testId="sentence-record" />
          {result && (
            <p className="mt-2 text-sm" data-testid="sentence-score">
              <strong className="text-lg tabular-nums">{result.score} %</strong> de palabras reconocidas · se entendió: <q lang={language}>{heard}</q>
            </p>
          )}
        </div>
        {result && <FeedbackSteps feedback={readingFeedback(result, focus, explainIn, attempt)} />}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tonos (chino)

function TonesSection({
  explainIn, syllables, play, speakingKey,
}: {
  explainIn: ExplainIn; syllables: ToneSyllable[]; play: (key: string, u: Utterance, r?: SpeechRate) => void; speakingKey: string | null;
}) {
  const [id, setId] = useState(syllables[0].id);
  const syl = syllables.find((s) => s.id === id) ?? syllables[0];
  const mic = useMicPitch({ maxMs: 1800 });
  const [attempt, setAttempt] = useState(0);
  const lastFrames = useRef<unknown>(null);

  const contour = useMemo(() => (mic.state === "done" ? contourSemitones(mic.frames) : []), [mic.state, mic.frames]);
  const result: ToneResult | null = useMemo(() => (mic.state === "done" ? classifyTone(contour) : null), [mic.state, contour]);

  useEffect(() => {
    if (mic.state === "done" && lastFrames.current !== mic.frames) {
      lastFrames.current = mic.frames;
      setAttempt((a) => a + 1);
    }
  }, [mic.state, mic.frames]);

  const choose = (s: ToneSyllable) => {
    mic.stop();
    setId(s.id);
    setAttempt(0);
    lastFrames.current = null;
  };

  const feedback = result ? toneFeedback(result, syl.tone, explainIn, attempt) : null;
  const key = `t:${syl.id}`;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8" role="tablist" aria-label="Sílabas">
        {syllables.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={s.id === syl.id}
            onClick={() => choose(s)}
            className={cn("rounded-xl border p-2 text-center transition-colors",
              s.id === syl.id ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/40")}
            data-testid="tone-syllable"
            data-id={s.id}
          >
            <span className="block font-cjk text-2xl" lang="zh">{s.hanzi}</span>
            <span className="block text-xs text-muted-foreground">{s.pinyin}</span>
          </button>
        ))}
      </div>

      <section className="grid gap-6 rounded-2xl border border-border bg-card p-6 shadow-sm md:grid-cols-[minmax(0,1fr)_320px]" data-testid="tone-card" data-tone={syl.tone}>
        <div>
          <p className="font-cjk text-6xl" lang="zh">{syl.hanzi}</p>
          <p className="mt-2 text-2xl">{syl.pinyin} <span className="text-base text-muted-foreground">· {explain(syl.meaning, explainIn)}</span></p>
          <p className="mt-3 text-sm">
            <strong>{explain(TONE_GUIDE[syl.tone].name, explainIn)}</strong> ({TONE_MARK[syl.tone]}): {explain(TONE_GUIDE[syl.tone].shape, explainIn)}.
          </p>
          <p className="mt-1 flex gap-2 text-sm text-muted-foreground"><Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" /> {explain(TONE_GUIDE[syl.tone].tip, explainIn)}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={() => play(key, labUtterance(syl.hanzi, syl.pinyin, "zh"))} className={cn(speakingKey === key && "text-primary")}>
              <Volume2 /> Escuchar
            </Button>
            <Button
              variant={mic.state === "recording" ? "danger" : "default"}
              onClick={() => (mic.state === "recording" ? mic.stop() : void mic.start())}
              data-testid="tone-record"
            >
              {mic.state === "recording" ? <><Square /> Parar</> : <><Mic /> Decir la sílaba</>}
            </Button>
            {mic.state === "recording" && (
              <span className="h-2 w-24 overflow-hidden rounded-full bg-muted" aria-label="Nivel del micrófono">
                <span className="block h-full bg-primary transition-[width]" style={{ width: `${Math.round(mic.level * 100)}%` }} />
              </span>
            )}
          </div>
          {mic.error && <p className="mt-2 text-sm text-danger" role="alert">{mic.error}</p>}
        </div>
        <ToneChart expected={syl.tone} contour={contour} detected={result?.tone ?? null} />
      </section>

      {feedback && <FeedbackSteps feedback={feedback} testId="tone-feedback" />}
      {result && (
        <p className="text-sm text-muted-foreground" data-testid="tone-detected" data-tone={result.tone ?? ""}>
          {result.tone
            ? `Curva detectada: ${explain(TONE_GUIDE[result.tone].shape, explainIn)} (${explain(TONE_GUIDE[result.tone].name, explainIn)}), confianza ${Math.round(result.confidence * 100)} %.`
            : "No se detectó voz suficiente."}
        </p>
      )}
    </div>
  );
}

/** Curva esperada (plantilla) y curva del estudiante, en semitonos. */
function ToneChart({ expected, contour, detected }: { expected: Tone; contour: number[]; detected: Tone | null }) {
  const W = 300, H = 160, PAD = 12;
  const y = (st: number) => H / 2 - (st / 12) * (H / 2 - PAD) * 1.6;
  const path = (v: number[]) => v.map((st, i) => `${i ? "L" : "M"}${(PAD + (i * (W - 2 * PAD)) / (v.length - 1)).toFixed(1)},${y(Math.max(-7, Math.min(7, st))).toFixed(1)}`).join(" ");
  const tpl = resample(TONE_TEMPLATES[expected], 24);
  const learner = contour.length ? resample(contour, 40) : [];
  return (
    <figure className="rounded-xl bg-muted/50 p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Curva de entonación: modelo y tu voz" data-testid="tone-chart">
        {[-6, 0, 6].map((st) => (
          <line key={st} x1={PAD} x2={W - PAD} y1={y(st)} y2={y(st)} className="stroke-border" strokeDasharray={st ? "3 4" : undefined} />
        ))}
        <path d={path(tpl)} fill="none" className="stroke-primary/40" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        {learner.length > 0 && (
          <path d={path(learner)} fill="none" className={detected === expected ? "stroke-success" : "stroke-warning"} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" data-testid="tone-learner-curve" />
        )}
      </svg>
      <figcaption className="mt-1 flex justify-between text-xs text-muted-foreground">
        <span><span className="mr-1 inline-block h-1.5 w-4 rounded bg-primary/40 align-middle" /> Modelo</span>
        <span><span className={cn("mr-1 inline-block h-1 w-4 rounded align-middle", detected === expected ? "bg-success" : "bg-warning")} /> Tu voz</span>
      </figcaption>
    </figure>
  );
}
