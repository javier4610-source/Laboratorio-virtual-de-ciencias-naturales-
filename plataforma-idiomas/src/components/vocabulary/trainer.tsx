"use client";
/**
 * Entrenador de vocabulario con repetición espaciada (FSRS-6).
 *
 * Tarjetas: significado (reconocimiento), escritura (producción), escucha, en contexto
 * (huecos) y tonos (chino). Cada palabra empieza por el significado; al consolidarlo
 * se desbloquean las demás. Atajos: Espacio/Intro = mostrar o calificación sugerida,
 * 1–4 = Otra vez · Difícil · Bien · Fácil.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Headphones, Loader2, RotateCcw, Sparkles, Volume2, X } from "lucide-react";
import { AppBar } from "@/components/brand/app-bar";
import { LevelBadge } from "@/components/brand/badges";
import { FlashcardsIllustration } from "@/components/brand/illustrations";
import { accentStyle } from "@/lib/modules";
import type { CefrLevel, TargetLanguage, Utterance } from "@/lib/tutor/schema";
import { useSpeech, type SpeechRate } from "@/lib/speech/use-speech";
import { EXPLANATION_LANGUAGES, LANGUAGES, LEVELS } from "@/lib/languages";
import { checkAnswer, checkTones, normalize, stripDiacritics, type AnswerCheck } from "@/lib/srs/answer";
import { distractors, shuffled, splitCloze } from "@/lib/srs/content";
import { formatInterval, preview } from "@/lib/srs/scheduler";
import { CARD_TYPE_LABEL, GRADES, type Grade, type TrainerCard, type WordContent } from "@/lib/srs/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";
import { useTrainer, type TrainerMode } from "./use-trainer";

interface Props {
  mode: TrainerMode;
  serverTts: boolean;
  initialLanguage: TargetLanguage;
  initialLevel: CefrLevel;
}

const GRADE_LABEL: Record<Grade, string> = { 1: "Otra vez", 2: "Difícil", 3: "Bien", 4: "Fácil" };
const GRADE_STYLE: Record<Grade, string> = {
  1: "border-danger/40 text-danger hover:bg-danger/10",
  2: "border-warning/50 text-warning-foreground hover:bg-warning/15",
  3: "border-success/40 text-success hover:bg-success/10",
  4: "border-primary/40 text-primary hover:bg-primary/10",
};
const POS_LABEL: Record<string, string> = {
  noun: "sustantivo", proper_noun: "nombre propio", verb: "verbo", auxiliary: "auxiliar", adjective: "adjetivo",
  adverb: "adverbio", pronoun: "pronombre", determiner: "determinante", article: "artículo", preposition: "preposición",
  conjunction: "conjunción", interjection: "interjección", numeral: "numeral", classifier: "clasificador",
  particle: "partícula", prefix: "prefijo", suffix: "sufijo", phrase: "expresión", idiom: "modismo",
  phrasal_verb: "verbo frasal", collocation: "colocación", chengyu: "chengyu",
};
const GENDER_LABEL: Record<string, string> = { masculine: "masculino", feminine: "femenino", neuter: "neutro", common: "común", epicene: "epiceno" };
const TONE_MARK = ["ˉ", "ˊ", "ˇ", "ˋ", "·"];

const SETTINGS_KEY = "vocabulario:ajustes:v1";

export function Trainer({ mode, serverTts, initialLanguage, initialLevel }: Props) {
  const [language, setLanguage] = useState<TargetLanguage>(initialLanguage);
  const [level, setLevel] = useState<CefrLevel>(initialLevel);
  const [explainIn, setExplainIn] = useState(LANGUAGES[initialLanguage].defaultNative);
  const [rate, setRate] = useState<SpeechRate>(1);
  const [showPhonetics, setShowPhonetics] = useState(true);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") as { rate?: SpeechRate; showPhonetics?: boolean };
      if (saved.rate) setRate(saved.rate);
      if (typeof saved.showPhonetics === "boolean") setShowPhonetics(saved.showPhonetics);
    } catch {}
  }, []);
  useEffect(() => {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ rate, showPhonetics })); } catch {}
  }, [rate, showPhonetics]);

  const trainer = useTrainer({ mode, language, level, explainIn });
  const speech = useSpeech({ serverTts });
  const info = LANGUAGES[language];

  const speak = useCallback(
    (key: string, text: string, phonetic: string, tones: number[] | null = null) => {
      void speech.play({ key, utterances: [utterance(text, phonetic, tones)], variant: info.variant, rate });
    },
    [speech, info.variant, rate],
  );

  const changeLanguage = (l: TargetLanguage) => {
    speech.stop();
    setLanguage(l);
    if (l === explainIn) setExplainIn(LANGUAGES[l].defaultNative);
  };

  return (
    <div className="min-h-dvh bg-background">
      <TrainerHeader
        language={language} level={level} explainIn={explainIn} mode={mode}
        onLanguage={changeLanguage} onLevel={setLevel} onExplainIn={setExplainIn}
      />
      <main className="mx-auto max-w-3xl px-4 py-8">
        {trainer.phase === "loading" && (
          <div className="py-24 text-center text-muted-foreground" data-testid="trainer-loading">
            <p className="flex items-center justify-center gap-2"><Loader2 className="size-4 animate-spin" /> Preparando tu repaso…</p>
            {/* Se pinta en el servidor: aparece aunque el JavaScript de la página no llegue a cargar. */}
            <p className="mx-auto mt-6 max-w-md text-sm opacity-0 [animation:aparecer_0.3s_ease_10s_forwards]">
              ¿Sigue sin cargar? Abre la plataforma en <strong>http://localhost:3000</strong> (no por la IP) o reinicia{" "}
              <code>npm run dev</code>. Más ayuda en docs/03 · «Solución de problemas».
            </p>
          </div>
        )}

        {trainer.phase === "error" && (
          <div className="rounded-xl border border-danger/30 bg-danger/5 p-6 text-center" role="alert" data-testid="trainer-error">
            <p className="font-medium text-danger">No se pudo cargar el entrenador.</p>
            <p className="mt-1 text-sm text-muted-foreground">{trainer.error}</p>
            <Button className="mt-4" variant="outline" onClick={() => void trainer.load()}><RotateCcw /> Reintentar</Button>
          </div>
        )}

        {trainer.phase === "overview" && trainer.stats && (
          <Overview
            stats={trainer.stats}
            queueSize={trainer.queue.length}
            mode={mode}
            notice={trainer.notice}
            onStart={trainer.start}
          />
        )}

        {trainer.phase === "studying" && trainer.current && trainer.params && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <Progress done={trainer.summary.reviewed} remaining={trainer.remaining + 1} />
              <div className="flex items-center gap-2">
                <Segmented<SpeechRate>
                  label="Velocidad de la voz"
                  value={rate}
                  onChange={setRate}
                  options={[{ value: 0.75, label: "0.75×" }, { value: 1, label: "1×" }, { value: 1.25, label: "1.25×" }]}
                />
                <Button variant="ghost" size="sm" onClick={() => setShowPhonetics((v) => !v)} aria-pressed={showPhonetics} data-testid="toggle-phonetics">
                  {info.phoneticLabel}
                </Button>
                <Button variant="ghost" size="sm" onClick={trainer.finish}>Terminar</Button>
              </div>
            </div>
            <StudyCard
              key={`${trainer.current.id}:${trainer.summary.reviewed}`}
              card={trainer.current}
              pool={trainer.pool}
              params={trainer.params}
              showPhonetics={showPhonetics}
              busy={trainer.busy}
              speak={speak}
              speakingKey={speech.state.key}
              onGrade={trainer.grade}
            />
            {trainer.error && <p className="mt-3 text-center text-sm text-danger" role="alert">{trainer.error}</p>}
          </>
        )}

        {trainer.phase === "done" && (
          <Done summary={trainer.summary} onAgain={() => void trainer.load()} />
        )}
      </main>
    </div>
  );
}

// ---------------------------------------------------------------------------

function utterance(text: string, phonetic: string, tones: number[] | null): Utterance {
  return {
    text,
    text_alt_script: null,
    translation: "",
    phonetic,
    tokens: [{ surface: text, phonetic, tones, lemma: null, gloss: "", is_punctuation: false }],
  };
}

function TrainerHeader({
  language, level, explainIn, mode, onLanguage, onLevel, onExplainIn,
}: {
  language: TargetLanguage; level: CefrLevel; explainIn: string; mode: TrainerMode;
  onLanguage: (l: TargetLanguage) => void; onLevel: (l: CefrLevel) => void; onExplainIn: (l: string) => void;
}) {
  const select = "h-9 rounded-lg border border-border bg-card px-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <>
    <AppBar language={language} level={level} />
    <header className="border-b border-border bg-card/70 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
        <label className="sr-only" htmlFor="v-lang">Idioma que estudias</label>
        <select id="v-lang" className={select} value={language} onChange={(e) => onLanguage(e.target.value as TargetLanguage)} data-testid="trainer-language">
          {Object.values(LANGUAGES).map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
        </select>
        <label className="sr-only" htmlFor="v-level">Nivel de las palabras nuevas</label>
        <select id="v-level" className={select} value={level} onChange={(e) => onLevel(e.target.value as CefrLevel)} data-testid="trainer-level">
          {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
        </select>
        <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <span className="hidden sm:inline">Traducciones en</span>
          <select className={select} value={explainIn} onChange={(e) => onExplainIn(e.target.value)} data-testid="trainer-explain">
            {EXPLANATION_LANGUAGES.filter((l) => l.code !== language).map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select>
        </label>
        <div className="ml-auto flex items-center gap-2">
        </div>
      </div>
    </header>
    </>
  );
}

function Overview({
  stats, queueSize, mode, notice, onStart,
}: {
  stats: NonNullable<ReturnType<typeof useTrainer>["stats"]>; queueSize: number; mode: TrainerMode; notice: string | null; onStart: () => void;
}) {
  const tiles = [
    { label: "Para repasar", value: stats.due, hint: "vencidas hoy", icon: RotateCcw, accent: "var(--lang-es)" },
    { label: "Nuevas", value: stats.fresh, hint: "disponibles hoy", icon: Sparkles, accent: "var(--brand-2)" },
    { label: "Aprendiendo", value: stats.learning, hint: "en pasos cortos", icon: Loader2, accent: "var(--lvl-B1)" },
    { label: "Consolidadas", value: stats.mature, hint: "intervalo ≥ 21 días", icon: Check, accent: "var(--lvl-A1)" },
  ];
  return (
    <section className="space-y-6" data-testid="trainer-overview">
      <div className="bg-hero grid items-center gap-6 overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-sm md:grid-cols-[1fr_auto] md:p-8">
        <div>
          <p className="text-sm font-semibold tracking-[0.16em] text-primary uppercase">Vocabulario</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight md:text-4xl">Repaso espaciado</h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Cada palabra vuelve justo antes de que la olvides (FSRS-6, objetivo de retención del 90 %). Empiezas por el
            significado; cuando lo dominas se desbloquean la escritura, la escucha{mode === "local" ? "" : ", el contexto"} y, en chino, los tonos.
          </p>
        </div>
        <FlashcardsIllustration className="hidden w-60 md:block" />
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} style={accentStyle(t.accent)} className="relative overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-sm">
            <span className="accent-chip absolute top-4 right-4 grid size-8 place-items-center rounded-lg" aria-hidden><t.icon className="size-4" /></span>
            <dt className="text-sm text-muted-foreground">{t.label}</dt>
            <dd className="mt-1 font-serif text-3xl font-semibold tabular-nums" data-testid={`stat-${t.label}`}>{t.value}</dd>
            <dd className="text-xs text-muted-foreground">{t.hint}</dd>
          </div>
        ))}
      </dl>
      {notice && <p className="rounded-lg bg-primary/5 px-4 py-3 text-sm text-primary">{notice}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <Button size="lg" onClick={onStart} disabled={queueSize === 0} data-testid="start-session">
          <Sparkles /> {queueSize ? `Empezar (${queueSize} ${queueSize === 1 ? "tarjeta" : "tarjetas"})` : "Nada pendiente por hoy"}
        </Button>
        <p className="text-sm text-muted-foreground">
          {stats.reviewsToday > 0 && <>Hoy: {stats.reviewsToday} repasos · </>}
          {stats.total} tarjetas en tu mazo ·{" "}
          {mode === "local"
            ? "más de 1000 palabras por idioma (A1 → C2) que se abren según tu nivel; el progreso se guarda en este navegador."
            : "palabras del banco léxico publicado, a tu nivel."}
        </p>
      </div>
    </section>
  );
}

function Progress({ done, remaining }: { done: number; remaining: number }) {
  const pct = Math.round((done / Math.max(1, done + remaining)) * 100);
  return (
    <div className="flex min-w-48 flex-1 items-center gap-3">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso de la sesión">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-sm tabular-nums text-muted-foreground" data-testid="session-remaining">{remaining} por ver</span>
    </div>
  );
}

function Done({ summary, onAgain }: { summary: ReturnType<typeof useTrainer>["summary"]; onAgain: () => void }) {
  const right = summary.reviewed - summary.again;
  const pct = summary.reviewed ? Math.round((right / summary.reviewed) * 100) : 0;
  const minutes = Math.max(1, Math.round(summary.ms / 60_000));
  return (
    <section className="rounded-2xl border border-border bg-card p-8 text-center shadow-sm" data-testid="session-done">
      <Sparkles className="mx-auto size-8 text-primary" />
      <h2 className="mt-3 font-serif text-2xl font-semibold">¡Sesión completada!</h2>
      <p className="mt-2 text-muted-foreground">
        {summary.reviewed} {summary.reviewed === 1 ? "tarjeta" : "tarjetas"} en {minutes} min · {pct} % recordadas a la primera
        {summary.unlocked > 0 && <> · {summary.unlocked} tarjetas nuevas desbloqueadas</>}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">Las palabras volverán cuando estén a punto de olvidarse.</p>
      <Button className="mt-6" variant="outline" onClick={onAgain}><RotateCcw /> Volver al resumen</Button>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Tarjeta de estudio

interface StudyProps {
  card: TrainerCard;
  pool: WordContent[];
  params: NonNullable<ReturnType<typeof useTrainer>["params"]>;
  showPhonetics: boolean;
  busy: boolean;
  speak: (key: string, text: string, phonetic: string, tones?: number[] | null) => void;
  speakingKey: string | null;
  onGrade: (g: Grade) => void;
}

function StudyCard({ card, pool, params, showPhonetics, busy, speak, speakingKey, onGrade }: StudyProps) {
  const w = card.word;
  const zh = w.language === "zh";
  const [revealed, setRevealed] = useState(false);
  const [check, setCheck] = useState<AnswerCheck | null>(null);
  const [typed, setTyped] = useState("");
  const [choice, setChoice] = useState<string | null>(null);
  const [tones, setTones] = useState<number[]>(() => (w.tones ?? []).map(() => 0));
  const [toneResult, setToneResult] = useState<boolean[] | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const sayWord = useCallback(() => speak(`${card.id}:word`, w.lemma, w.phonetic, w.tones), [speak, card.id, w]);
  const sayExample = useCallback(() => w.example && speak(`${card.id}:example`, w.example.text, w.example.phonetic), [speak, card.id, w]);

  // La escucha empieza sonando; el significado suena al mostrar la palabra.
  useEffect(() => {
    if (card.type === "listening" || card.type === "recognition") sayWord();
    if (card.type === "recall" || card.type === "cloze") inputRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.id]);

  const options = useMemo(() => {
    if (card.type !== "listening") return [];
    return shuffled([w.translations[0] ?? w.lemma, ...distractors(card, pool, 3)], card.id);
  }, [card, pool, w]);

  const reveal = (result: AnswerCheck | null) => {
    setCheck(result);
    setRevealed(true);
    if (card.type !== "recognition" && card.type !== "listening") sayWord();
  };

  const submitTyped = () => {
    if (revealed) return;
    if (card.type === "cloze") {
      const cloze = splitCloze(w);
      const result = checkAnswer(typed, [cloze?.[1] ?? w.lemma], w.language, zh ? w.phonetic : null);
      if (result.verdict === "wrong" && normalize(typed) === normalize(w.lemma) && cloze && normalize(cloze[1]) !== normalize(w.lemma)) {
        reveal({ verdict: "typo", suggested: 2, message: `Es la palabra, pero aquí va en otra forma: «${cloze[1]}».` });
      } else reveal(result);
    } else {
      reveal(checkAnswer(typed, [w.lemma, ...(w.lemmaAlt ? [w.lemmaAlt] : [])], w.language, zh ? w.phonetic : null));
    }
  };

  const chooseOption = (opt: string) => {
    if (revealed) return;
    setChoice(opt);
    const right = w.translations.some((t) => t === opt) || opt === w.lemma;
    reveal(right ? { verdict: "exact", suggested: 3, message: "¡Correcto!" } : { verdict: "wrong", suggested: 1, message: "No es eso." });
  };

  const submitTones = () => {
    if (revealed || !w.tones) return;
    const r = checkTones(tones, w.tones);
    setToneResult(r.perSyllable);
    reveal(r);
  };

  const suggested: Grade = check?.suggested ?? 3;

  // Atajos de teclado.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (busy || e.metaKey || e.ctrlKey || e.altKey) return;
      const inField = (e.target as HTMLElement)?.tagName === "INPUT";
      if (!revealed) {
        if (card.type === "recognition" && (e.key === " " || e.key === "Enter")) { e.preventDefault(); reveal(null); }
        if (card.type === "listening" && /^[1-4]$/.test(e.key) && options[Number(e.key) - 1]) chooseOption(options[Number(e.key) - 1]);
        return;
      }
      if (inField) return;
      if (/^[1-4]$/.test(e.key)) { e.preventDefault(); onGrade(Number(e.key) as Grade); }
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); onGrade(suggested); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const lemmaClass = cn("font-semibold tracking-tight", zh ? "font-cjk text-6xl" : "font-serif text-5xl");
  const phonetic = showPhonetics && w.phonetic ? (
    <p className={cn("mt-2 text-lg text-muted-foreground", !zh && "font-ipa")} data-testid="card-phonetic">
      {zh ? <TonedPinyin pinyin={w.phonetic} tones={w.tones} /> : `/${w.phonetic}/`}
    </p>
  ) : null;
  const grammar = [POS_LABEL[w.pos] ?? (/^[a-z_]+$/.test(w.pos) ? w.pos : null), w.gender ? GENDER_LABEL[w.gender] : null].filter(Boolean).join(" · ");
  const AudioButton = ({ onClick, k, label }: { onClick: () => void; k: string; label: string }) => (
    <Button variant="outline" size="icon" onClick={onClick} aria-label={label} className={cn(speakingKey === k && "border-primary text-primary")}>
      <Volume2 />
    </Button>
  );

  return (
    <article className="rounded-2xl border border-border bg-card shadow-sm" data-testid="study-card" data-card-type={card.type}>
      <div className="flex items-center justify-between border-b border-border px-5 py-3">
        <Badge tone="accent" data-testid="card-type">{CARD_TYPE_LABEL[card.type]}</Badge>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><LevelBadge level={w.level} /> {grammar}{card.memory.state === "new" ? " · nueva" : ""}</span>
      </div>

      <div className="px-6 py-8 text-center">
        {/* Anverso */}
        {card.type === "recognition" && (
          <>
            <div className="flex items-center justify-center gap-3">
              <h2 className={lemmaClass} lang={w.language} data-testid="card-lemma">{w.lemma}</h2>
              <AudioButton onClick={sayWord} k={`${card.id}:word`} label="Escuchar la palabra" />
            </div>
            {w.lemmaAlt && <p className="mt-1 font-cjk text-muted-foreground">{w.lemmaAlt}</p>}
            {phonetic}
          </>
        )}

        {card.type === "listening" && (
          <>
            <Button size="lg" variant="outline" className="h-20 w-20 rounded-full" onClick={sayWord} aria-label="Volver a escuchar" data-testid="listen-again">
              <Headphones className="!size-8" />
            </Button>
            <p className="mt-3 text-sm text-muted-foreground">¿Qué significa lo que oyes?</p>
            <div className="mx-auto mt-5 grid max-w-md gap-2">
              {options.map((opt, i) => {
                const isRight = w.translations[0] === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => chooseOption(opt)}
                    disabled={revealed}
                    data-testid="listening-option"
                    className={cn(
                      "flex items-center gap-3 rounded-lg border border-border px-4 py-2.5 text-left transition-colors hover:bg-muted disabled:cursor-default",
                      revealed && isRight && "border-success bg-success/10",
                      revealed && choice === opt && !isRight && "border-danger bg-danger/10",
                    )}
                  >
                    <kbd className="rounded bg-muted px-1.5 text-xs text-muted-foreground">{i + 1}</kbd> {opt}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {card.type === "recall" && (
          <>
            {w.emoji && <div className="mb-2 text-6xl leading-none" aria-hidden data-testid="word-emoji">{w.emoji}</div>}
            <p className="text-sm text-muted-foreground">¿Cómo se dice en {LANGUAGES[w.language].name.toLowerCase()}?</p>
            <h2 className="mt-2 font-serif text-4xl font-semibold" data-testid="recall-prompt">{w.translations.join(" · ") || w.definition}</h2>
            {grammar && <p className="mt-1 text-sm text-muted-foreground">{grammar}</p>}
            <TypedAnswer
              inputRef={inputRef} value={typed} onChange={setTyped} onSubmit={submitTyped} disabled={revealed}
              placeholder={w.language === "zh" ? "汉字 o pinyin (ni3 hao3)" : "Escribe la palabra"} lang={w.language}
            />
          </>
        )}

        {card.type === "cloze" && w.example && (() => {
          const parts = splitCloze(w);
          return (
            <>
              <p className="text-sm text-muted-foreground">Completa la oración</p>
              <p className={cn("mt-3 text-2xl leading-relaxed", zh && "font-cjk")} lang={w.language} data-testid="cloze-sentence">
                {parts ? (
                  <>
                    {parts[0]}
                    <span className={cn("mx-1 inline-block min-w-16 border-b-2 px-1", revealed ? "border-success font-semibold text-success" : "border-primary")}>
                      {revealed ? parts[1] : " "}
                    </span>
                    {parts[2]}
                  </>
                ) : w.example.text}
              </p>
              <p className="mt-2 text-muted-foreground">{w.example.translation}</p>
              <p className="mt-1 text-sm text-muted-foreground">Pista: {w.translations[0]}</p>
              <TypedAnswer inputRef={inputRef} value={typed} onChange={setTyped} onSubmit={submitTyped} disabled={revealed} placeholder="Palabra que falta" lang={w.language} />
            </>
          );
        })()}

        {card.type === "tone" && w.tones && (
          <>
            <p className="text-sm text-muted-foreground">Marca el tono de cada sílaba</p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <AudioButton onClick={sayWord} k={`${card.id}:word`} label="Escuchar la palabra" />
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-6" data-testid="tone-picker">
              {w.tones.map((_, i) => {
                const chars = Array.from(w.lemma);
                const syl = syllables(w.phonetic, w.tones!.length)[i];
                return (
                  <div key={i} className="flex flex-col items-center gap-2">
                    <span className="font-cjk text-5xl font-semibold">{chars.length === w.tones!.length ? chars[i] : i === 0 ? w.lemma : ""}</span>
                    <span className="text-lg text-muted-foreground">{syl ? (revealed ? <span className={`tone-${w.tones![i]}`}>{syl}</span> : stripDiacritics(syl)) : ""}</span>
                    <div className="flex gap-1" role="radiogroup" aria-label={`Tono de la sílaba ${i + 1}`}>
                      {[1, 2, 3, 4, 5].map((t) => (
                        <button
                          key={t}
                          type="button"
                          role="radio"
                          aria-checked={tones[i] === t}
                          aria-label={t === 5 ? "neutro" : `tono ${t}`}
                          disabled={revealed}
                          onClick={() => setTones((prev) => prev.map((v, j) => (j === i ? t : v)))}
                          data-testid={`tone-${i}-${t}`}
                          className={cn(
                            "size-9 rounded-md border border-border text-lg font-semibold transition-colors",
                            tones[i] === t ? `bg-muted tone-${t} border-current` : "hover:bg-muted",
                            revealed && w.tones![i] === t && "ring-2 ring-success",
                            revealed && toneResult && !toneResult[i] && tones[i] === t && "ring-2 ring-danger",
                          )}
                        >
                          {TONE_MARK[t - 1]}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            {!revealed && (
              <Button className="mt-6" onClick={submitTones} disabled={tones.some((t) => t === 0)} data-testid="check-tones">
                <Check /> Comprobar
              </Button>
            )}
          </>
        )}

        {card.type === "recognition" && !revealed && (
          <Button className="mt-8" size="lg" onClick={() => reveal(null)} data-testid="reveal">
            Mostrar respuesta <kbd className="ml-1 rounded bg-primary-foreground/20 px-1.5 text-xs">Espacio</kbd>
          </Button>
        )}

        {/* Reverso */}
        {revealed && (
          <div className="mt-8 border-t border-border pt-6 text-left" data-testid="card-back">
            {check && (
              <p
                className={cn(
                  "mb-4 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium",
                  check.suggested >= 3 ? "bg-success/10 text-success" : check.suggested === 2 ? "bg-warning/15 text-warning-foreground" : "bg-danger/10 text-danger",
                )}
                data-testid="verdict"
                data-verdict={check.verdict}
              >
                {check.suggested >= 3 ? <Check className="size-4" /> : <X className="size-4" />} {check.message}
              </p>
            )}
            {card.type !== "recognition" && (
              <div className="mb-3 flex flex-wrap items-baseline gap-3">
                <span className={cn("font-semibold", zh ? "font-cjk text-4xl" : "font-serif text-3xl")} lang={w.language} data-testid="answer-lemma">{w.lemma}</span>
                {showPhonetics && <span className={cn("text-muted-foreground", !zh && "font-ipa")}>{zh ? <TonedPinyin pinyin={w.phonetic} tones={w.tones} /> : `/${w.phonetic}/`}</span>}
                <AudioButton onClick={sayWord} k={`${card.id}:word`} label="Escuchar la palabra" />
              </div>
            )}
            <p className="flex items-center gap-3 text-xl font-medium" data-testid="answer-translation">
              {w.emoji && <span className="text-4xl leading-none" aria-hidden>{w.emoji}</span>}
              <span>{w.translations.join(" · ")}</span>
              {w.wave === 3 && <Badge tone="accent" data-testid="colloquial-badge">Coloquial</Badge>}
            </p>
            {w.definition && <p className="mt-1 text-sm text-muted-foreground" lang={w.language}>{w.definition}</p>}
            {w.example && card.type !== "cloze" && (
              <div className="mt-4 rounded-lg bg-muted/60 px-4 py-3">
                <div className="flex items-start gap-2">
                  <p className={cn("flex-1", zh && "font-cjk text-lg")} lang={w.language}>{w.example.text}</p>
                  <Button variant="ghost" size="icon-sm" onClick={sayExample} aria-label="Escuchar el ejemplo"><Volume2 /></Button>
                </div>
                {showPhonetics && w.example.phonetic && <p className={cn("text-sm text-muted-foreground", !zh && "font-ipa")}>{zh ? w.example.phonetic : `/${w.example.phonetic}/`}</p>}
                <p className="text-sm text-muted-foreground">{w.example.translation}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {revealed && <GradeBar card={card} params={params} suggested={suggested} busy={busy} onGrade={onGrade} />}
    </article>
  );
}

function TypedAnswer({
  inputRef, value, onChange, onSubmit, disabled, placeholder, lang,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>; value: string; onChange: (v: string) => void; onSubmit: () => void;
  disabled: boolean; placeholder: string; lang: string;
}) {
  return (
    <form className="mx-auto mt-6 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={placeholder}
        lang={lang}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label="Tu respuesta"
        data-testid="answer-input"
        className="h-11 flex-1 rounded-lg border border-border bg-background px-3 text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-70"
      />
      {!disabled && <Button type="submit" size="lg" data-testid="check-answer"><Check /> Comprobar</Button>}
    </form>
  );
}

function GradeBar({ card, params, suggested, busy, onGrade }: { card: TrainerCard; params: StudyProps["params"]; suggested: Grade; busy: boolean; onGrade: (g: Grade) => void }) {
  const now = useMemo(() => new Date(), []);
  const next = useMemo(() => preview(card.memory, now, params), [card.memory, now, params]);
  return (
    <div className="grid grid-cols-4 gap-2 border-t border-border p-4" data-testid="grade-bar">
      {GRADES.map((g) => (
        <button
          key={g}
          type="button"
          disabled={busy}
          onClick={() => onGrade(g)}
          data-testid={`grade-${g}`}
          data-suggested={g === suggested || undefined}
          className={cn(
            "flex flex-col items-center rounded-lg border bg-card px-2 py-2 text-sm font-semibold transition-colors disabled:opacity-50",
            GRADE_STYLE[g],
            g === suggested && "ring-2 ring-current ring-offset-2 ring-offset-card",
          )}
        >
          <span>{GRADE_LABEL[g]}</span>
          <span className="text-xs font-normal opacity-80 tabular-nums">{formatInterval(now, next[g])}</span>
          <kbd className="mt-0.5 text-[10px] font-normal opacity-60">{g}</kbd>
        </button>
      ))}
    </div>
  );
}

/** Divide el pinyin en sílabas: por espacios si cuadran; si no, devuelve el bloque entero. */
function syllables(pinyin: string, count: number): string[] {
  const parts = pinyin.trim().split(/\s+/);
  return parts.length === count ? parts : [pinyin];
}

function TonedPinyin({ pinyin, tones }: { pinyin: string; tones: number[] | null }) {
  const parts = tones ? syllables(pinyin, tones.length) : [pinyin];
  if (!tones || parts.length !== tones.length) return <>{pinyin}</>;
  return (
    <>
      {parts.map((p, i) => (
        <span key={i} className={`tone-${tones[i]}`}>{p}{i < parts.length - 1 ? " " : ""}</span>
      ))}
    </>
  );
}
