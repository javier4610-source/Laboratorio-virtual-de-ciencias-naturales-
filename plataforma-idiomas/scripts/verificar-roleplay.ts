/**
 * Simulador de roleplay: comprueba los escenarios y el guion de demostración por la
 * MISMA canalización que la salida de Claude (validador → estado del turno):
 *  - contenido completo: cada escenario tiene guion, pistas y frases útiles en los 4 idiomas;
 *  - todo el guion es válido (tokens, AFI, pinyin y tonos);
 *  - con las frases útiles se cumplen todos los objetivos y Lía cierra la escena;
 *  - una frase con error se corrige sin dar el objetivo por cumplido; tras corregirla, sí;
 *  - la escena se cierra al agotar los turnos;
 *  - la migración SQL está al día con el código.
 */
import { readFileSync } from "node:fs";
import { DEMO_NATIVE_LANGUAGE, runDemoTurn } from "../src/lib/tutor/engine-demo";
import { buildSessionContext, type SessionContextInput } from "../src/lib/tutor/prompt";
import { finalizeTurn } from "../src/lib/tutor/pipeline";
import { initialTurnState, type TurnState } from "../src/lib/tutor/turn-state";
import { grammarForLevel, STATIC_CAN_DO } from "../src/lib/server/catalog";
import type { TargetLanguage, TutorTurn } from "../src/lib/tutor/schema";
import { SCENARIOS, type Scenario } from "../src/lib/roleplay/scenarios";
import { ROLEPLAY_DEMO } from "../src/lib/roleplay/demo-script";
import { sessionFor } from "../src/lib/roleplay/session";
import { MIGRATION_PATH, scenariosSql } from "./escenarios-sql";

let failures = 0;
const check = (cond: boolean, msg: string) => {
  if (!cond) failures++;
  console.log(`${cond ? "✔" : "✘"} ${msg}`);
};

const LANGS: TargetLanguage[] = ["fr", "en", "es", "zh"];
const VARIANT: Record<TargetLanguage, string> = { fr: "fr-FR", en: "en-US", es: "es-ES", zh: "zh-CN" };
const ERROR: Record<TargetLanguage, { wrong: string; fixed: string }> = {
  fr: { wrong: "Je vais à le café.", fixed: "Je vais au café." },
  en: { wrong: "She go to the café.", fixed: "She goes to the café." },
  es: { wrong: "Hoy soy cansado.", fixed: "Hoy estoy cansado." },
  zh: { wrong: "我想喝两咖啡。", fixed: "我想喝两杯咖啡。" },
};

/** Una escena simulada: misma secuencia que /api/tutor (sessionFor → motor → validador → estado). */
function scene(sc: Scenario, lang: TargetLanguage) {
  let state: TurnState = initialTurnState();
  let tutorTurns = 0;
  const say = (text: string, start = false): TutorTurn => {
    const input: SessionContextInput = {
      learner: {
        nativeLanguage: DEMO_NATIVE_LANGUAGE[lang], nativeLanguageName: "", targetLanguage: lang, targetVariant: VARIANT[lang],
        level: sc.minLevel, zhScript: "simplified", correctionIntensity: "balanced", feedbackLanguageMode: "native", speechRateOverride: null,
      },
      session: sessionFor({ scenario: sc.slug, nativeLanguage: DEMO_NATIVE_LANGUAGE[lang], objectivesMet: state.objectivesMet, tutorTurns }),
      retry: {
        pendingErrorIds: state.pending.map((p) => p.id), pendingErrors: state.pending,
        attemptNumber: state.pending.length ? state.nextAttempt : 1, learnerRequestedAnswer: false,
      },
      message: { text, modality: "text", sessionStart: start },
      grammarCatalog: grammarForLevel(lang, "B1"), canDoTargets: STATIC_CAN_DO, knownErrorPatterns: [], learnerMemory: {}, lexiconHints: [],
    };
    const { control, block } = buildSessionContext(input);
    if (start && !block.includes(`"mode":"roleplay"`)) throw new Error("el contexto no lleva el modo roleplay");
    const raw = runDemoTurn({ input, control, speechRate: 1, tutorTurnsSoFar: Math.max(0, tutorTurns - 1) });
    const res = finalizeTurn(raw, state, {
      learnerMessage: text, targetLanguage: lang, control, speechRate: 1,
      grammarCodes: new Set(input.grammarCatalog.map((g) => g.code)), canDoCodes: new Set(),
      scenarioObjectiveIds: new Set(sc.objectives.map((o) => o.id)),
    });
    if (!res.ok) throw new Error(`${sc.slug}/${lang} «${text}»: ${res.errors.join("; ")}`);
    // El guion de Lía debe ser válido tal cual (sin reparaciones del validador).
    const scriptWarnings = res.warnings.filter((w) => w.startsWith("reply"));
    if (scriptWarnings.length) throw new Error(`${sc.slug}/${lang} «${text}»: ${scriptWarnings.join("; ")}`);
    state = res.state;
    tutorTurns++;
    return res.turn;
  };
  return { say, get state() { return state; } };
}

// 1 · Contenido completo
for (const sc of SCENARIOS) {
  const ids = sc.objectives.map((o) => o.id);
  check(new Set(ids).size === ids.length && ids.length >= 2 && sc.maxTurns > ids.length, `${sc.slug}: objetivos únicos y turnos suficientes`);
  for (const lang of LANGS) {
    const demo = ROLEPLAY_DEMO[sc.slug]?.[lang];
    check(!!demo && ids.every((id) => demo.nudges[id] && demo.cues[id]) && sc.phrases[lang].length >= ids.length,
      `${sc.slug}/${lang}: guion, pistas y frases útiles completos`);
  }
}

// 2–5 · Escenas simuladas
for (const sc of SCENARIOS) {
  for (const lang of LANGS) {
    const where = `${sc.slug}/${lang}`;
    try {
      // Las frases útiles (sin «…») bastan para completar la escena.
      const s = scene(sc, lang);
      const open = s.say("", true);
      check(open.feedback === null && open.reply.length > 0 && open.pedagogy.next_action === "continue", `${where}: apertura en su papel`);
      let last: TutorTurn | null = null;
      for (const p of sc.phrases[lang]) {
        if (last?.pedagogy.next_action === "end_scenario") break;
        last = s.say(p.replace(/…+/g, " Ana "));
        check(last.feedback === null, `${where}: «${p}» sin correcciones`);
      }
      check(last?.pedagogy.next_action === "end_scenario" && sc.objectives.every((o) => s.state.objectivesMet.includes(o.id)),
        `${where}: objetivos cumplidos (${s.state.objectivesMet.join(", ")}) y cierre de escena`);

      // Un error: se corrige y el objetivo no cuenta hasta el reintento correcto.
      const e = scene(sc, lang);
      e.say("", true);
      const first = sc.phrases[lang][0].replace(/…+/g, " Ana ");
      const wrong = e.say(`${first} ${ERROR[lang].wrong}`);
      check(wrong.pedagogy.next_action === "await_retry" && e.state.objectivesMet.length === 0, `${where}: error corregido, objetivo pendiente`);
      const fixed = e.say(`${first} ${ERROR[lang].fixed}`);
      check(fixed.learner_input.is_retry_successful === true && e.state.objectivesMet.includes(sc.objectives[0].id),
        `${where}: tras corregir, objetivo «${sc.objectives[0].id}» cumplido`);

      // Turnos agotados: la escena se cierra aunque falten objetivos.
      const t = scene(sc, lang);
      t.say("", true);
      let end: TutorTurn | null = null;
      for (let i = 0; i < sc.maxTurns; i++) {
        end = t.say("1 2 3");
        if (end.pedagogy.next_action === "end_scenario") break;
      }
      check(end?.pedagogy.next_action === "end_scenario" && t.state.objectivesMet.length === 0, `${where}: cierre al agotar ${sc.maxTurns} turnos`);
    } catch (err) {
      check(false, `${where}: ${(err as Error).message}`);
    }
  }
}

// 6 · Migración al día
check(readFileSync(MIGRATION_PATH, "utf8") === scenariosSql(), "migración 0012 al día con scenarios.ts (si no: npm run roleplay:sql)");

console.log(failures === 0 ? `\nSimulador de roleplay verificado (${SCENARIOS.length} escenarios × 4 idiomas).` : `\n${failures} comprobación(es) fallida(s).`);
process.exit(failures === 0 ? 0 : 1);
