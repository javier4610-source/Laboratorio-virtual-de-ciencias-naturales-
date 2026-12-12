"use client";
/**
 * Aula interactiva: conversación multimodal con Lía.
 *   · Chat con streaming, mensajes del estudiante con errores subrayados.
 *   · Retroalimentación en 4 pasos con reintento y «Ver respuesta».
 *   · Texto + fonética + traducción conmutable + audio con resaltado palabra a palabra.
 *   · Dictado por voz, velocidad 0.75× / 1× / 1.25×, modo claro/oscuro.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Circle, Drama, Flag, Lightbulb, PartyPopper, RotateCcw, Sparkles } from "lucide-react";
import { AvatarPortrait } from "@/components/avatar/portrait";
import { TutorStage } from "@/components/avatar/stage";
import { useStudentAvatar } from "@/lib/avatar/store";
import { DEFAULT_STUDENT, LIA, type Mood } from "@/lib/avatar/types";
import { phraseFor, suggestionsFor } from "@/lib/roleplay/hints";
import { AppBar } from "@/components/brand/app-bar";
import { explain } from "@/lib/grammar/types";
import type { Scenario } from "@/lib/roleplay/scenarios";
import { AlertCircle, BookOpen, BookmarkCheck, BookmarkPlus, Layers, Plus } from "lucide-react";
import type { CefrLevel, TargetLanguage, TutorTurn, Utterance } from "@/lib/tutor/schema";
import type { EngineName } from "@/lib/tutor/protocol";
import { useSpeech, type SpeechRate } from "@/lib/speech/use-speech";
import { EXPLANATION_LANGUAGES, LANGUAGES, LEVELS } from "@/lib/languages";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Segmented } from "@/components/ui/segmented";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { LocalSrsStore } from "@/lib/srs/local-store";
import { tonesFromMarked } from "@/lib/srs/content";
import { useTutor, type TutorItem } from "./use-tutor";
import { useClassroomSettings, type ClassroomSettings } from "./settings";
import { UtteranceView } from "./utterance-view";
import { FeedbackCard } from "./feedback-card";
import { LearnerBubble } from "./learner-bubble";
import { Composer, type ComposerHandle } from "./composer";
import { VoicePicker } from "./voice-picker";

export interface Capabilities {
  engine: EngineName;
  serverTts: boolean;
  serverStt: boolean;
  accounts: boolean;
}

interface Props {
  capabilities: Capabilities;
  initialLanguage: TargetLanguage;
  initialLevel: CefrLevel;
  /** Simulador de roleplay: la conversación es una escena con objetivos. */
  scenario?: Scenario | null;
}

const DEFAULT_RATE: Record<CefrLevel, SpeechRate> = { A0: 0.75, A1: 0.75, A2: 1, B1: 1, B2: 1, C1: 1.25, C2: 1.25 };

export function Classroom({ capabilities, initialLanguage, initialLevel, scenario = null }: Props) {
  const [language, setLanguage] = useState<TargetLanguage>(initialLanguage);
  const [level, setLevel] = useState<CefrLevel>(initialLevel);
  const [explainIn, setExplainIn] = useState(LANGUAGES[initialLanguage].defaultNative);
  const [settings, updateSettings] = useClassroomSettings();
  const [notice, setNotice] = useState<string | null>(null);
  const [vocabulary, setVocabulary] = useState<TutorTurn["vocabulary_spotlight"]>([]);
  const speech = useSpeech({ serverTts: capabilities.serverTts });
  const composerRef = useRef<ComposerHandle>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const firstTurn = useRef(true);

  const info = LANGUAGES[language];
  const rateFor = (turn?: TutorTurn | null): SpeechRate =>
    settings.rate !== "auto" ? settings.rate : (turn?.speech.rate ?? DEFAULT_RATE[level]);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const onFinal = useCallback(
    (turn: TutorTurn, item: TutorItem) => {
      setVocabulary((prev) => {
        const seen = new Set(prev.map((v) => v.lemma));
        return [...turn.vocabulary_spotlight.filter((v) => !seen.has(v.lemma)), ...prev].slice(0, 30);
      });
      // El saludo no se reproduce solo: los navegadores bloquean el audio sin un gesto del usuario.
      if (firstTurn.current) {
        firstTurn.current = false;
        return;
      }
      if (settingsRef.current.autoplay && turn.reply.length) {
        const s = settingsRef.current;
        void speech.play({ key: item.id, utterances: turn.reply, variant: info.variant, rate: s.rate !== "auto" ? s.rate : turn.speech.rate });
      }
    },
    [speech, info.variant],
  );

  const tutor = useTutor({ onFinal });
  const { start } = tutor;

  const startConversation = useCallback(() => {
    speech.stop();
    firstTurn.current = true;
    setVocabulary([]);
    void start({ language, level, variant: LANGUAGES[language].variant, nativeLanguage: explainIn, scenario: scenario?.slug });
  }, [language, level, explainIn, start, speech, scenario]);

  // Nueva conversación al cambiar de idioma, nivel o idioma de explicación.
  useEffect(() => {
    startConversation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, level, explainIn]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [tutor.items]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const lastTutorId = [...tutor.items].reverse().find((i) => i.kind === "tutor")?.id;
  const feedbackLang = tutor.conversation?.feedbackLanguage ?? explainIn;

  // Roleplay: objetivos cumplidos hasta ahora y fin de la escena.
  const finalTurns = tutor.items.flatMap((i) => (i.kind === "tutor" && i.turn ? [i.turn] : []));
  const objectivesMet = new Set(finalTurns.flatMap((t) => t.pedagogy.objectives_met));
  const sceneEnded = !!scenario && finalTurns.at(-1)?.pedagogy.next_action === "end_scenario";
  const sceneTurns = Math.max(0, finalTurns.length - 1);
  const pending = scenario ? scenario.objectives.filter((o) => !objectivesMet.has(o.id)).map((o) => o.id) : [];

  // Celebración cuando se cumple un objetivo nuevo.
  const [celebration, setCelebration] = useState<{ key: number; label: string } | null>(null);
  const metCount = useRef(0);
  useEffect(() => {
    if (!scenario) return;
    if (objectivesMet.size > metCount.current) {
      const newest = scenario.objectives.filter((o) => objectivesMet.has(o.id)).at(-1);
      if (newest) setCelebration({ key: Date.now(), label: explain(newest.description, explainIn) });
    }
    metCount.current = objectivesMet.size;
  }, [objectivesMet.size, scenario, explainIn, objectivesMet]);
  useEffect(() => {
    if (!celebration) return;
    const t = setTimeout(() => setCelebration(null), 2600);
    return () => clearTimeout(t);
  }, [celebration]);

  const liaSpeaking = speech.state.key !== null;
  const liaMood: Mood = celebration || sceneEnded ? "happy" : tutor.busy ? "thinking" : "neutral";
  const studentMood: Mood = celebration ? "happy" : tutor.awaitingRetry ? "thinking" : "neutral";
  const [student] = useStudentAvatar();

  return (
    <TooltipProvider>
      <div className="flex h-dvh flex-col bg-background">
        <Header
          language={language}
          level={level}
          explainIn={explainIn}
          engine={tutor.engine ?? capabilities.engine}
          onLanguage={(l) => {
            setLanguage(l);
            setExplainIn(LANGUAGES[l].defaultNative);
          }}
          onLevel={setLevel}
          onExplainIn={setExplainIn}
          onNew={startConversation}
          scenario={scenario}
        />

        <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 overflow-hidden px-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          {/* Conversación */}
          <main className="relative flex min-h-0 flex-col">
            {!scenario && <h1 className="sr-only">Aula de {info.name.toLowerCase()} con Lía · nivel {level}</h1>}
            {celebration && <Celebration key={celebration.key} label={celebration.label} />}
            <TutorStage
              compact
              className="mt-3 shrink-0 lg:hidden"
              backdrop={scenario?.domain ?? "aula"}
              speaking={liaSpeaking}
              mood={liaMood}
              studentMood={studentMood}
            />
            {tutor.serverNotice && (
              <div role="status" data-testid="server-notice" className="mt-4 flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-warning" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{tutor.serverNotice.message}</p>
                  {tutor.serverNotice.detail && <p className="mt-1 break-words text-muted-foreground">{tutor.serverNotice.detail}</p>}
                </div>
                <button type="button" onClick={tutor.dismissNotice} className="text-muted-foreground hover:text-foreground" aria-label="Cerrar aviso">×</button>
              </div>
            )}
            {scenario && (
              <ScenarioBrief scenario={scenario} explainIn={explainIn} met={objectivesMet} turns={sceneTurns} />
            )}
            <div ref={scrollRef} className="flex-1 space-y-6 overflow-y-auto py-6 pr-1" aria-live="polite" data-testid="chat">
              {tutor.items.map((item) =>
                item.kind === "learner" ? (
                  <LearnerBubble key={item.id} text={item.text} modality={item.modality} errors={item.errors} language={language} avatar={<AvatarPortrait config={student ?? DEFAULT_STUDENT} size={36} className="mt-1 ring-2 ring-background" />} />
                ) : (
                  <TutorMessage
                    key={item.id}
                    item={item}
                    language={language}
                    settings={settings}
                    speechState={speech.state}
                    feedbackLanguage={feedbackLang}
                    isLast={item.id === lastTutorId}
                    awaitingRetry={tutor.awaitingRetry}
                    busy={tutor.busy}
                    onPlay={(key, utterances, turn) => void speech.play({ key, utterances, variant: info.variant, rate: rateFor(turn) })}
                    onStop={speech.stop}
                    onRetry={() => composerRef.current?.fill(tutor.lastLearnerText)}
                    onReveal={() => void tutor.reveal()}
                  />
                ),
              )}
              {scenario && sceneEnded && (
                <SceneEnd
                  scenario={scenario}
                  explainIn={explainIn}
                  met={objectivesMet}
                  turns={sceneTurns}
                  stats={tutor.stats}
                  language={language}
                  onAgain={startConversation}
                />
              )}
            </div>

            <div className="pb-4">
              {notice && (
                <p role="status" className="mb-2 flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
                  <AlertCircle className="size-4 text-warning" /> {notice}
                </p>
              )}
              {sceneEnded ? (
                <p className="rounded-xl border border-border bg-muted/50 px-4 py-3 text-center text-sm text-muted-foreground" data-testid="scene-closed">
                  La escena ha terminado: repítela para practicar otra vez o elige otra situación.
                </p>
              ) : (
                <>
                {scenario && (
                  <SceneHelpers
                    scenario={scenario}
                    language={language}
                    pending={pending}
                    explainIn={explainIn}
                    disabled={tutor.busy}
                    onPick={(p) => composerRef.current?.fill(p.replace(/…+/g, ""))}
                  />
                )}
                <Composer
                  ref={composerRef}
                  disabled={tutor.busy || !tutor.conversation}
                  awaitingRetry={tutor.awaitingRetry}
                  language={language}
                  variant={info.variant}
                  serverStt={capabilities.serverStt}
                  onSend={(t, modality, confidence) => {
                    speech.stop();
                    void tutor.send(t, modality, confidence);
                  }}
                  onNotice={setNotice}
                />
                </>
              )}
              <p className="mt-2 hidden text-center text-xs text-muted-foreground sm:block">
                Enter para enviar · Mayús+Enter para nueva línea · Pasa el cursor sobre una palabra para ver su significado
              </p>
            </div>
          </main>

          {/* Panel lateral */}
          <aside className="hidden min-h-0 space-y-4 overflow-y-auto py-6 lg:block" aria-label="Ajustes y progreso">
            <TutorStage
              backdrop={scenario?.domain ?? "aula"}
              speaking={liaSpeaking}
              mood={liaMood}
              studentMood={studentMood}
              caption={scenario ? explain(scenario.tutorRole, explainIn) : tutor.busy ? "Pensando…" : liaSpeaking ? "Escuchando a Lía" : "¿Hablamos?"}
            />
            {scenario && <PhrasesPanel scenario={scenario} language={language} onPick={(p) => composerRef.current?.fill(p.replace(/…+/g, ""))} />}
            <SettingsPanel settings={settings} update={updateSettings} language={language} level={level} />
            <SessionPanel stats={tutor.stats} attempt={tutor.awaitingRetry ? tutor.control : null} />
            <VocabularyPanel items={vocabulary} language={language} level={level} accounts={capabilities.accounts} />
          </aside>
        </div>
      </div>
    </TooltipProvider>
  );
}

// ---------------------------------------------------------------------------

function Header({
  language, level, explainIn, engine, onLanguage, onLevel, onExplainIn, onNew, scenario,
}: {
  language: TargetLanguage; level: CefrLevel; explainIn: string; engine: EngineName;
  onLanguage: (l: TargetLanguage) => void; onLevel: (l: CefrLevel) => void; onExplainIn: (l: string) => void; onNew: () => void;
  scenario: Scenario | null;
}) {
  const select = "h-9 rounded-lg border border-border bg-card px-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <>
    <AppBar language={language} level={level} inScene={!!scenario} />
    <header className="border-b border-border bg-card/70 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
        <label className="sr-only" htmlFor="lang">Idioma que estudias</label>
        <select id="lang" className={select} value={language} onChange={(e) => onLanguage(e.target.value as TargetLanguage)} data-testid="language-select">
          {Object.values(LANGUAGES).map((l) => (
            <option key={l.code} value={l.code}>{l.name}</option>
          ))}
        </select>
        <label className="sr-only" htmlFor="level">Nivel MCER</label>
        <select id="level" className={select} value={level} onChange={(e) => onLevel(e.target.value as CefrLevel)} data-testid="level-select">
          {LEVELS.map((l) => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <span className="hidden sm:inline">Explicaciones en</span>
          <select
            className={select}
            value={explainIn}
            onChange={(e) => onExplainIn(e.target.value)}
            disabled={engine === "demo"}
            title={engine === "demo" ? "En modo demostración las explicaciones vienen de un guion fijo" : undefined}
          >
            {EXPLANATION_LANGUAGES.filter((l) => l.code !== language).map((l) => (
              <option key={l.code} value={l.code}>{l.name}</option>
            ))}
          </select>
        </label>
        <div className="ml-auto flex items-center gap-2">
          {engine === "demo" ? (
            <Badge tone="warning" title="Sin credenciales de IA: tutora guionizada local" data-testid="engine-badge">Modo demostración</Badge>
          ) : (
            <Badge tone="accent" data-testid="engine-badge">Tutora IA</Badge>
          )}
          {scenario ? (
            <Button variant="outline" size="sm" onClick={onNew} data-testid="restart-scene">
              <RotateCcw /> Repetir escena
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={onNew}>
              <Plus /> Nueva conversación
            </Button>
          )}
        </div>
      </div>
    </header>
    </>
  );
}

// ---------------------------------------------------------------------------

function TutorMessage({
  item, language, settings, speechState, feedbackLanguage, isLast, awaitingRetry, busy, onPlay, onStop, onRetry, onReveal,
}: {
  item: TutorItem;
  language: TargetLanguage;
  settings: ClassroomSettings;
  speechState: ReturnType<typeof useSpeech>["state"];
  feedbackLanguage: string;
  isLast: boolean;
  awaitingRetry: boolean;
  busy: boolean;
  onPlay: (key: string, utterances: Utterance[], turn: TutorTurn | null) => void;
  onStop: () => void;
  onRetry: () => void;
  onReveal: () => void;
}) {
  const t = item.partial;
  const final = item.status === "final" && item.turn;
  const reply = (t.reply ?? []).filter(Boolean);
  const nothingYet = !t.feedback && reply.length === 0;
  const playingThis = speechState.key === item.id;

  return (
    <article className="flex gap-3" data-testid="tutor-message" data-status={item.status}>
      <AvatarPortrait
        config={LIA}
        size={40}
        speaking={playingThis || speechState.key === `${item.id}:model`}
        mood={item.status === "streaming" ? "thinking" : "neutral"}
        className="mt-1 shadow-md ring-2 ring-background"
      />
      <div className="min-w-0 flex-1 space-y-3">
        <p className="text-sm font-semibold">
          Lía {item.isReveal && <span className="font-normal text-muted-foreground">· respuesta</span>}
        </p>

        {item.status === "error" && (
          <p className="flex items-center gap-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
            <AlertCircle className="size-4 shrink-0" />
            <span>
              {item.error}
              {item.errorDetail && <span className="mt-1 block break-words text-xs opacity-80" data-testid="error-detail">{item.errorDetail}</span>}
            </span>
          </p>
        )}

        {item.status === "streaming" && nothingYet && (
          <div className="flex items-center gap-1.5 py-2" aria-label="Lía está escribiendo" data-testid="typing">
            <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
          </div>
        )}

        {t.feedback && (
          <FeedbackCard
            feedback={t.feedback}
            final={!!final}
            feedbackLanguage={feedbackLanguage}
            awaitingRetry={isLast && awaitingRetry}
            canReveal={isLast && !!final && item.turn?.feedback?.reveal_level !== "full" && item.turn?.feedback?.errors.some((e) => e.addressed) === true}
            busy={busy}
            onRetry={onRetry}
            onReveal={onReveal}
            renderModelAnswer={(u) => (
              <UtteranceView
                utterance={u}
                language={language}
                settings={settings}
                activeToken={speechState.key === `${item.id}:model` ? speechState.token : null}
                speaking={speechState.key === `${item.id}:model`}
                onPlay={() => onPlay(`${item.id}:model`, [u], item.turn)}
                onStop={onStop}
              />
            )}
          />
        )}

        {reply.length > 0 && (
          <div className="space-y-3 rounded-2xl rounded-tl-md border border-border bg-card px-4 py-3 shadow-sm">
            {reply.map((u, i) => (
              <UtteranceView
                key={i}
                testId="tutor-utterance"
                utterance={u!}
                language={language}
                settings={settings}
                activeToken={playingThis && speechState.utterance === i ? speechState.token : null}
                speaking={playingThis}
                size="lg"
                onPlay={final ? () => onPlay(item.id, item.turn!.reply.slice(i), item.turn) : undefined}
                onStop={onStop}
              />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------

function Panel({ title, children, testId }: { title: string; children: React.ReactNode; testId?: string }) {
  return (
    <section className="rounded-xl border border-border bg-card p-4 shadow-sm" data-testid={testId}>
      <h2 className="mb-3 font-serif text-[15px] font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function SettingsPanel({ settings, update, language, level }: { settings: ClassroomSettings; update: (p: Partial<ClassroomSettings>) => void; language: TargetLanguage; level: CefrLevel }) {
  const row = "flex items-center justify-between gap-3 py-1.5 text-sm";
  return (
    <Panel title="Ajustes del aula" testId="settings-panel">
      <label className={row}>
        Traducción visible
        <Switch checked={settings.showTranslation} onCheckedChange={(v) => update({ showTranslation: v })} data-testid="switch-translation" />
      </label>
      <label className={row}>
        Guía de pronunciación ({LANGUAGES[language].phoneticLabel})
        <Switch checked={settings.showPhonetics} onCheckedChange={(v) => update({ showPhonetics: v })} data-testid="switch-phonetics" />
      </label>
      {language === "zh" && (
        <label className={row}>
          Colores de tono
          <Switch checked={settings.toneColors} onCheckedChange={(v) => update({ toneColors: v })} />
        </label>
      )}
      <label className={row}>
        Reproducir respuestas
        <Switch checked={settings.autoplay} onCheckedChange={(v) => update({ autoplay: v })} />
      </label>
      <div className="mt-2 space-y-1.5">
        <p className="text-sm">Velocidad de la voz</p>
        <Segmented
          label="Velocidad de la voz"
          value={settings.rate}
          onChange={(rate) => update({ rate })}
          options={[
            { value: "auto", label: "Auto", title: `Según tu nivel (${DEFAULT_RATE[level]}×)` },
            { value: 0.75, label: "0.75×" },
            { value: 1, label: "1×" },
            { value: 1.25, label: "1.25×" },
          ]}
        />
      </div>
      <VoicePicker language={language} />
      {language === "zh" && settings.toneColors && (
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs" aria-label="Leyenda de tonos">
          <span className="tone-1">1.º alto</span>
          <span className="tone-2">2.º ascendente</span>
          <span className="tone-3">3.º bajo</span>
          <span className="tone-4">4.º descendente</span>
          <span className="tone-5">neutro</span>
        </div>
      )}
    </Panel>
  );
}

function SessionPanel({ stats, attempt }: { stats: { turns: number; errorsAddressed: number; errorsResolved: number }; attempt: { attempt_number: number; reveal_policy: string } | null }) {
  return (
    <Panel title="Tu sesión" testId="session-panel">
      <dl className="grid grid-cols-3 gap-2 text-center">
        {[
          ["Turnos", stats.turns],
          ["Correcciones", stats.errorsAddressed],
          ["Superadas", stats.errorsResolved],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-muted px-2 py-2">
            <dd className="text-xl font-semibold tabular-nums">{v}</dd>
            <dt className="text-[11px] text-muted-foreground">{k}</dt>
          </div>
        ))}
      </dl>
      {attempt && (
        <p className="mt-3 text-xs text-muted-foreground">
          Esperando tu reintento. Si vuelves a fallar, Lía te dará {attempt.reveal_policy === "hint" ? "la forma correcta del fragmento" : "la respuesta completa"}.
        </p>
      )}
    </Panel>
  );
}

function VocabularyPanel({
  items, language, level, accounts,
}: { items: TutorTurn["vocabulary_spotlight"]; language: TargetLanguage; level: CefrLevel; accounts: boolean }) {
  const [saved, setSaved] = useState<Record<string, string>>({});

  const add = async (v: TutorTurn["vocabulary_spotlight"][number]) => {
    let message: string;
    try {
      if (accounts) {
        const res = await fetch("/api/vocabulario/palabras", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ language, lemma: v.lemma }),
        });
        const body = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
        message = body.message ?? body.error ?? `Error ${res.status}`;
      } else {
        const zh = language === "zh";
        message = new LocalSrsStore(window.localStorage).addWord(language, {
          lemma: v.lemma,
          lemmaAlt: null,
          pos: v.part_of_speech,
          gender: null,
          level,
          phonetic: v.phonetic,
          tones: zh ? tonesFromMarked(v.phonetic, Array.from(v.lemma).length) : null,
          translations: v.gloss ? [v.gloss] : [],
          definition: null,
          example: null,
        }).message;
      }
    } catch (e) {
      message = e instanceof Error ? e.message : String(e);
    }
    setSaved((prev) => ({ ...prev, [v.lemma]: message }));
  };

  return (
    <Panel title="Vocabulario de la sesión" testId="vocabulary-panel">
      {items.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <BookOpen className="size-4" /> Las palabras clave aparecerán aquí.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((v) => (
            <li key={v.lemma} className="flex items-start gap-2 text-sm">
              <div className="min-w-0 flex-1">
                <span className={cn("font-semibold", language === "zh" && "font-cjk text-base")}>{v.lemma}</span>{" "}
                <span className={cn("text-muted-foreground", language !== "zh" && "font-ipa")}>{language === "zh" ? v.phonetic : `/${v.phonetic}/`}</span>
                <span className="block text-muted-foreground">{v.gloss}</span>
                {saved[v.lemma] && <span className="block text-xs text-primary" role="status">{saved[v.lemma]}</span>}
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Añadir «${v.lemma}» al repaso`}
                title="Añadir al repaso espaciado"
                disabled={saved[v.lemma] !== undefined}
                onClick={() => void add(v)}
                data-testid="add-to-review"
              >
                {saved[v.lemma] !== undefined ? <BookmarkCheck /> : <BookmarkPlus />}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Link href={`/vocabulario?lang=${language}&nivel=${level}`} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
        <Layers className="size-4" /> Ir al repaso
      </Link>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Roleplay

function ScenarioBrief({ scenario, explainIn, met, turns }: { scenario: Scenario; explainIn: string; met: Set<string>; turns: number }) {
  // En el móvil se pliega para dejar sitio a la conversación.
  const [expanded, setExpanded] = useState(false);
  return (
    <section className="mt-3 shrink-0 rounded-xl border border-border bg-card p-3 shadow-sm sm:mt-4 sm:p-4" data-testid="scenario-brief">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-serif text-xl font-semibold tracking-tight">{explain(scenario.title, explainIn)}</h1>
        <span className="text-xs tabular-nums text-muted-foreground" data-testid="scenario-turns">
          Turno {Math.min(turns, scenario.maxTurns)} / {scenario.maxTurns}
        </span>
      </div>
      <p className={cn("mt-1 text-sm text-muted-foreground sm:block", !expanded && "hidden")}>
        {explain(scenario.setting, explainIn)} Lía: <strong className="font-medium text-foreground">{explain(scenario.tutorRole, explainIn)}</strong>
        {" · "}Tú: <strong className="font-medium text-foreground">{explain(scenario.learnerRole, explainIn)}</strong>
      </p>
      <div className="mt-3 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Objetivos cumplidos" aria-valuemin={0} aria-valuemax={scenario.objectives.length} aria-valuenow={met.size} data-testid="scenario-progress">
          <div className="bg-brand-gradient h-full rounded-full transition-[width] duration-700" style={{ width: `${(100 * scenario.objectives.filter((o) => met.has(o.id)).length) / scenario.objectives.length}%` }} />
        </div>
        <span className="text-xs font-medium tabular-nums text-muted-foreground">{scenario.objectives.filter((o) => met.has(o.id)).length}/{scenario.objectives.length}</span>
        <button type="button" className="text-xs font-medium text-primary sm:hidden" aria-expanded={expanded} onClick={() => setExpanded((e) => !e)}>
          {expanded ? "Ocultar" : "Objetivos"}
        </button>
      </div>
      <ol className={cn("mt-3 flex-wrap gap-2 sm:flex", expanded ? "flex" : "hidden")} aria-label="Objetivos de la escena">
        {scenario.objectives.map((o) => {
          const done = met.has(o.id);
          return (
            <li
              key={o.id}
              className={cn("flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs transition-colors sm:px-3 sm:py-1 sm:text-sm", done && "pop-in", done ? "bg-success/10 text-success" : "bg-muted text-muted-foreground")}
              data-testid="scenario-objective"
              data-met={done}
            >
              {done ? <Check className="size-3.5" /> : <Circle className="size-3.5" />} {explain(o.description, explainIn)}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function SceneEnd({
  scenario, explainIn, met, turns, stats, language, onAgain,
}: {
  scenario: Scenario; explainIn: string; met: Set<string>; turns: number;
  stats: ReturnType<typeof useTutor>["stats"]; language: TargetLanguage; onAgain: () => void;
}) {
  const done = scenario.objectives.filter((o) => met.has(o.id)).length;
  const all = done === scenario.objectives.length;
  return (
    <section className="rounded-2xl border border-primary/30 bg-primary/5 p-5 text-center" data-testid="scene-end">
      <Flag className="mx-auto size-6 text-primary" />
      <h2 className="mt-2 font-serif text-2xl font-semibold">{all ? "¡Escena superada!" : "Fin de la escena"}</h2>
      <p className="mt-1 text-muted-foreground" data-testid="scene-score">
        {done} de {scenario.objectives.length} objetivos · {turns} {turns === 1 ? "turno" : "turnos"} · {stats.errorsResolved} de {stats.errorsAddressed} correcciones resueltas
      </p>
      {!all && (
        <p className="mt-2 text-sm">
          Te faltó: {scenario.objectives.filter((o) => !met.has(o.id)).map((o) => explain(o.description, explainIn).toLowerCase()).join(" · ")}
        </p>
      )}
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <Button onClick={onAgain} data-testid="scene-again"><RotateCcw /> Repetir escena</Button>
        <Button asChild variant="outline"><Link href={`/roleplay?lang=${language}`}><Drama /> Otra escena</Link></Button>
      </div>
    </section>
  );
}

function PhrasesPanel({ scenario, language, onPick }: { scenario: Scenario; language: TargetLanguage; onPick: (p: string) => void }) {
  return (
    <Panel title="Frases útiles" testId="phrases-panel">
      <ul className="space-y-1.5">
        {scenario.phrases[language].map((p) => (
          <li key={p}>
            <button
              type="button"
              onClick={() => onPick(p)}
              lang={language}
              className={cn("w-full rounded-md px-2 py-1 text-left text-sm hover:bg-muted", language === "zh" && "font-cjk")}
              title="Escribir en el cuadro de mensaje"
            >
              {p}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">Toca una frase para empezar a escribirla. Completa los «…».</p>
    </Panel>
  );
}

// ---------------------------------------------------------------------------

const CONFETTI = ["#6366f1", "#ec4899", "#f59e0b", "#10b981", "#0ea5e9", "#f43f5e"];

function Celebration({ label }: { label: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center" data-testid="objective-celebration">
      <div className="confeti" aria-hidden>
        {Array.from({ length: 28 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, background: CONFETTI[i % CONFETTI.length], animationDelay: `${(i % 7) * 0.08}s` }} />
        ))}
      </div>
      <p role="status" className="pop-in mt-4 flex items-center gap-2 rounded-full bg-success px-4 py-2 text-sm font-semibold text-white shadow-lg">
        <PartyPopper className="size-4" /> ¡Objetivo cumplido! {label}
      </p>
    </div>
  );
}

/** Frases sugeridas (un clic las pone en el cuadro de texto) y una pista para el objetivo siguiente. */
function SceneHelpers({ scenario, language, pending, explainIn, disabled, onPick }: {
  scenario: Scenario; language: TargetLanguage; pending: string[]; explainIn: string; disabled: boolean; onPick: (p: string) => void;
}) {
  const [hint, setHint] = useState<string | null>(null);
  const next = scenario.objectives.find((o) => o.id === pending[0]);
  useEffect(() => setHint(null), [pending[0]]); // eslint-disable-line react-hooks/exhaustive-deps
  const suggestions = suggestionsFor(scenario, language, pending);
  if (!suggestions.length && !next) return null;
  return (
    <div className="mb-2 space-y-2" data-testid="scene-helpers">
      <div className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:thin] sm:flex-wrap sm:overflow-visible sm:pb-0">
        <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground"><Sparkles className="size-3.5" /> Prueba a decir:</span>
        {suggestions.map((p) => (
          <button
            key={p}
            type="button"
            disabled={disabled}
            onClick={() => onPick(p)}
            lang={language}
            data-testid="suggestion-chip"
            className={cn("shrink-0 whitespace-nowrap rounded-full border border-border bg-card px-3 py-1 text-sm shadow-sm transition-colors hover:border-primary hover:bg-primary/5 disabled:opacity-50", language === "zh" && "font-cjk")}
          >
            {p}
          </button>
        ))}
        {next && (
          <button
            type="button"
            onClick={() => setHint(phraseFor(scenario, language, next.id) ?? suggestions[0] ?? null)}
            className="ml-auto flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-sm font-medium text-amber-700 hover:bg-warning/10 dark:text-amber-300"
            data-testid="hint-button"
            aria-expanded={!!hint}
          >
            <Lightbulb className="size-4" /> Pista
          </button>
        )}
      </div>
      {hint && next && (
        <p className="pop-in rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm" role="status" data-testid="hint-text">
          Siguiente objetivo: <strong>{explain(next.description, explainIn)}</strong>. Por ejemplo:{" "}
          <button type="button" className="font-medium underline underline-offset-2" lang={language} onClick={() => onPick(hint)}>{hint}</button>
        </p>
      )}
    </div>
  );
}
