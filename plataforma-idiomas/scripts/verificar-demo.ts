/**
 * Recorre el motor de demostración en los 4 idiomas por la MISMA canalización que
 * usa la salida de Claude (esquema → ids → validador → estado) y comprueba:
 *  - que todo el contenido guionizado (tokens, AFI/pinyin, tonos) es válido;
 *  - la escalada pedagógica: intento 1 → pista, 2 → forma correcta, éxito → retoma.
 */
import { runDemoTurn, DEMO_NATIVE_LANGUAGE } from "../src/lib/tutor/engine-demo";
import { buildSessionContext, type SessionContextInput } from "../src/lib/tutor/prompt";
import { finalizeTurn } from "../src/lib/tutor/pipeline";
import { initialTurnState, type TurnState } from "../src/lib/tutor/turn-state";
import { grammarForLevel, STATIC_CAN_DO } from "../src/lib/server/catalog";
import type { TargetLanguage, TutorTurn } from "../src/lib/tutor/schema";

let failures = 0;
const check = (cond: boolean, msg: string) => {
  if (!cond) failures++;
  console.log(`${cond ? "✔" : "✘"} ${msg}`);
};

const CASES: Record<TargetLanguage, { variant: string; error: string; fixed: string; correct: string[] }> = {
  fr: { variant: "fr-FR", error: "Je vais à le boulangerie pour acheter du pain.", fixed: "Je vais à la boulangerie pour acheter du pain.", correct: ["J'aime le cinéma.", "Je travaille.", "Ça va bien."] },
  zh: { variant: "zh-CN", error: "我想喝两咖啡。", fixed: "我想喝两杯咖啡。", correct: ["我喜欢茶。", "我很忙。", "好的。"] },
  en: { variant: "en-US", error: "She go to school every day.", fixed: "She goes to school every day.", correct: ["I like music.", "I live in Madrid.", "Pizza!"] },
  es: { variant: "es-ES", error: "Hoy soy cansado.", fixed: "Hoy estoy cansado.", correct: ["Me gusta leer.", "Vivo en Londres.", "La paella."] },
};

for (const [lang, c] of Object.entries(CASES) as [TargetLanguage, (typeof CASES)[TargetLanguage]][]) {
  let state: TurnState = initialTurnState();
  let tutorTurns = 0;
  const turn = (text: string, opts: { start?: boolean; reveal?: boolean } = {}) => {
    const input: SessionContextInput = {
      learner: {
        nativeLanguage: DEMO_NATIVE_LANGUAGE[lang], nativeLanguageName: "", targetLanguage: lang, targetVariant: c.variant,
        level: "A1", zhScript: "simplified", correctionIntensity: "balanced", feedbackLanguageMode: "native", speechRateOverride: null,
      },
      session: { mode: "free_talk" },
      retry: {
        pendingErrorIds: state.pending.map((p) => p.id), pendingErrors: state.pending,
        attemptNumber: state.pending.length ? state.nextAttempt : 1, learnerRequestedAnswer: !!opts.reveal,
      },
      message: { text, modality: "text", sessionStart: opts.start },
      grammarCatalog: grammarForLevel(lang, "A1"), canDoTargets: STATIC_CAN_DO, knownErrorPatterns: [], learnerMemory: {}, lexiconHints: [],
    };
    const { control } = buildSessionContext(input);
    const raw = runDemoTurn({ input, control, speechRate: 0.75, tutorTurnsSoFar: Math.max(0, tutorTurns - 1) });
    const res = finalizeTurn(raw, state, {
      learnerMessage: text, targetLanguage: lang, control, speechRate: 0.75,
      grammarCodes: new Set(input.grammarCatalog.map((g) => g.code)), canDoCodes: new Set(), scenarioObjectiveIds: new Set(),
    });
    if (!res.ok) throw new Error(`${lang} «${text}»: ${res.errors.join("; ")}`);
    if (res.warnings.length) console.log(`   avisos ${lang}:`, res.warnings);
    state = res.state;
    tutorTurns++;
    return res.turn as TutorTurn;
  };

  try {
    const g = turn("", { start: true });
    check(g.feedback === null && g.reply.length === 2, `${lang}: saludo válido`);
    for (const t of c.correct) {
      const r = turn(t);
      check(r.feedback === null && r.reply.length > 0, `${lang}: respuesta a «${t}»`);
    }
    const e1 = turn(c.error);
    const err = e1.feedback?.errors[0];
    check(!!err && err.correction === null && e1.feedback!.reveal_level === "hint" && e1.pedagogy.next_action === "await_retry",
      `${lang}: error detectado («${err?.fragment}», pista sin solución)`);
    check(!!err && c.error.slice(err.start, err.start + err.fragment.length) === err.fragment, `${lang}: posición exacta del error`);
    const e2 = turn(c.error);
    check(e2.feedback?.errors[0]?.id === err?.id && e2.feedback?.errors[0]?.correction !== null && e2.feedback?.reveal_level === "partial",
      `${lang}: 2.º intento fallido → mismo error, se muestra la forma correcta («${e2.feedback?.errors[0]?.correction}»)`);
    const ok = turn(c.fixed);
    check(ok.learner_input.is_retry_successful === true && ok.pedagogy.next_action === "continue" && state.pending.length === 0,
      `${lang}: reintento correcto → celebra y retoma`);
  } catch (e) {
    check(false, (e as Error).message);
  }
}

console.log(failures === 0 ? "\nDemo válida en los 4 idiomas." : `\n${failures} comprobación(es) fallida(s).`);
process.exit(failures ? 1 : 0);
