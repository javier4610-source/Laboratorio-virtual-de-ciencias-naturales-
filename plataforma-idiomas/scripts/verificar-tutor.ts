/**
 * Verifica que los ejemplos del prompt de sistema cumplen el contrato TutorTurn
 * y superan el validador del servidor sin necesitar reparaciones.
 * Además prueba que el validador SÍ repara salidas defectuosas típicas.
 */
import { readFileSync } from "node:fs";
import { buildSessionContext, computeTurnControl, type SessionContextInput } from "../src/lib/tutor/prompt";
import { validateTutorTurn, type ValidationContext } from "../src/lib/tutor/validate";

let failures = 0;
const check = (cond: boolean, msg: string) => {
  console.log(`${cond ? "✔" : "✘"} ${msg}`);
  if (!cond) failures++;
};

const prompt = readFileSync(new URL("../prompts/tutor-lia.system.md", import.meta.url), "utf8");
const examples = [...prompt.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => JSON.parse(m[1]));
check(examples.length === 2, `el prompt contiene 2 ejemplos JSON (${examples.length})`);

const base = (over: Partial<ValidationContext>): ValidationContext => ({
  learnerMessage: "",
  targetLanguage: "fr",
  control: { attempt_number: 1, awaiting_retry: false, pending_error_ids: [], pending_errors: [], reveal_policy: "hint", max_corrections: 2 },
  speechRate: 0.75,
  grammarCodes: new Set(["fr.articles.contraction_a"]),
  canDoCodes: new Set(["SI.A1.04"]),
  scenarioObjectiveIds: new Set(["o1", "o2"]),
  ...over,
});

// Ejemplo 1 — francés
const ctx1 = base({ learnerMessage: "Je vais à le boulangerie pour acheter du pain." });
const r1 = validateTutorTurn(examples[0], ctx1);
check(r1.ok && r1.warnings.length === 0, `ejemplo 1 válido sin avisos ${r1.ok ? JSON.stringify(r1.warnings) : JSON.stringify(r1.errors)}`);

// Ejemplo 2 — chino, reintento de voz
const ctx2 = base({
  learnerMessage: "我想买两杯咖啡。",
  targetLanguage: "zh",
  control: { attempt_number: 2, awaiting_retry: true, pending_error_ids: ["e1"], pending_errors: [], reveal_policy: "partial", max_corrections: 1 },
  grammarCodes: new Set(),
});
const r2 = validateTutorTurn(examples[1], ctx2);
check(r2.ok && r2.warnings.length === 0, `ejemplo 2 válido sin avisos ${r2.ok ? JSON.stringify(r2.warnings) : JSON.stringify(r2.errors)}`);

// --- Reparaciones ---
const bad = structuredClone(examples[0]);
bad.feedback.errors[0].start = 3; // desplazamiento erróneo
bad.feedback.errors[0].correction = "à la boulangerie"; // revela en el 1.er intento
bad.feedback.errors[0].rule_code = "fr.inventado"; // código inexistente
bad.speech.rate = 1.25;
const r3 = validateTutorTurn(bad, ctx1);
check(r3.ok, "salida defectuosa reparable → ok");
if (r3.ok) {
  const e = r3.turn.feedback!.errors[0];
  check(e.start === 8, "desplazamiento reubicado en 8");
  check(e.correction === null && r3.turn.feedback!.reveal_level === "hint", "corrección ocultada en intento 1");
  check(e.rule_code === null, "rule_code inventado anulado");
  check(r3.turn.speech.rate === 0.75, "velocidad impuesta por el perfil");
}

const badTone = structuredClone(examples[1]);
badTone.reply[0].tokens[1].tones = [3]; // 说 shuō es tono 1
const r4 = validateTutorTurn(badTone, ctx2);
check(!r4.ok, "tono incoherente con el pinyin → rechazado");

const badTokens = structuredClone(examples[0]);
badTokens.reply[0].tokens.pop();
check(!validateTutorTurn(badTokens, ctx1).ok, "tokens que no reproducen el texto → rechazado");

// --- Último intento (lenient): se repara en lugar de rechazar ---
const r5 = validateTutorTurn(badTone, { ...ctx2, lenient: true });
check(r5.ok && r5.turn.reply[0].tokens[1].tones?.[0] === 1, "último intento: tono reparado a partir del pinyin");
const r6 = validateTutorTurn(badTokens, { ...ctx1, lenient: true });
check(r6.ok && r6.turn.reply[0].text === r6.turn.reply[0].tokens.map((t) => t.surface).join(" ").replace(/ ([.,!?;:])/g, "$1"),
  `último intento: texto reconstruido desde los tokens («${r6.ok ? r6.turn.reply[0].text : ""}»)`);
const tooMany = structuredClone(examples[0]);
tooMany.reply = [...tooMany.reply, ...tooMany.reply, ...tooMany.reply, ...tooMany.reply, ...tooMany.reply];
const r7 = validateTutorTurn(tooMany, ctx1);
check(r7.ok && r7.turn.reply.length === 4, "más de 4 frases → se recortan (la API no impone .max)");

// --- Control del turno ---
const input: SessionContextInput = {
  learner: {
    nativeLanguage: "es", nativeLanguageName: "español", targetLanguage: "fr", targetVariant: "fr-FR", level: "A1",
    zhScript: "simplified", correctionIntensity: "balanced", feedbackLanguageMode: "native", speechRateOverride: null,
  },
  session: { mode: "free_talk" },
  retry: { pendingErrorIds: ["e1"], attemptNumber: 3, learnerRequestedAnswer: false },
  message: { text: "Je vais à <la> boulangerie", modality: "text" },
  grammarCatalog: [], canDoTargets: [], knownErrorPatterns: [], learnerMemory: {}, lexiconHints: [],
};
const tc = computeTurnControl(input);
check(tc.reveal_policy === "full" && tc.max_corrections === 1, "intento 3 → revelación completa; A1 → 1 corrección");
const { block } = buildSessionContext(input);
check(block.includes("&lt;la&gt;") && !block.includes("<la>"), "el mensaje del estudiante no puede inyectar etiquetas");

console.log(failures === 0 ? "\nTodo correcto." : `\n${failures} comprobación(es) fallida(s).`);
process.exit(failures === 0 ? 0 : 1);
