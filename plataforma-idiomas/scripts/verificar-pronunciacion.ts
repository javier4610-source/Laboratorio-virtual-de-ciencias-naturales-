/**
 * Laboratorio de pronunciación: pruebas con señales sintéticas y contenido.
 *  - F0 (YIN): tonos puros y voces con armónicos (fundamental débil), silencio y ruido.
 *  - Curva en semitonos: tramo sonoro, huecos y saltos de octava.
 *  - Clasificación de los 4 tonos del mandarín en voces graves y agudas, con vibrato y ruido.
 *  - Lectura en voz alta: alineación palabra a palabra y retroalimentación en 4 pasos.
 *  - Contenido: cada frase y palabra produce tokens válidos (AFI/pinyin alineados).
 */
import { contourSemitones, detectPitch, pitchTrack, type PitchFrame } from "../src/lib/pronunciation/pitch";
import { classifyTone, type Tone } from "../src/lib/pronunciation/tones";
import { labUtterance, readingFeedback, scoreReading, toneFeedback } from "../src/lib/pronunciation/scoring";
import { LABS } from "../src/lib/pronunciation/drills";
import type { TargetLanguage } from "../src/lib/tutor/schema";

let failures = 0;
let tests = 0;
function test(name: string, fn: () => void) {
  tests++;
  try {
    fn();
    console.log(`✔ ${name}`);
  } catch (e) {
    failures++;
    console.log(`✘ ${name}\n   ${(e as Error).message}`);
  }
}
function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

const SR = 48000;
/** Pseudoaleatorio reproducible. */
let seed = 42;
const rand = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);

/** Voz sintética: fundamental f(t) con armónicos, vibrato y ruido opcionales. */
function voice(f: (t: number) => number, { dur = 0.5, harmonics = [1, 0.6, 0.4, 0.25, 0.15], noise = 0, vibrato = 0 } = {}) {
  const n = Math.round(SR * dur);
  const x = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const freq = f(t) * (1 + vibrato * Math.sin(2 * Math.PI * 5.5 * t));
    ph += (2 * Math.PI * freq) / SR;
    let s = 0;
    harmonics.forEach((a, k) => (s += a * Math.sin((k + 1) * ph)));
    // Envolvente: ataque y caída de 30 ms.
    const env = Math.min(1, t / 0.03, (dur - t) / 0.03);
    x[i] = 0.25 * env * s + noise * (rand() * 2 - 1);
  }
  return x;
}

const silence = (dur: number) => new Float32Array(Math.round(SR * dur));
const concat = (...parts: Float32Array[]) => {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};
const voicedF0 = (frames: PitchFrame[]) => frames.filter((f) => f.f0 !== null && f.clarity > 0.6).map((f) => f.f0!);
const med = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];

// ---------------------------------------------------------------------------
test("F0 de tonos puros y voces con armónicos (error < 1 %)", () => {
  for (const hz of [95, 140, 220, 330]) {
    for (const harmonics of [[1], [1, 0.6, 0.4, 0.25, 0.15], [0.15, 1, 0.8, 0.5]]) {
      const f0 = med(voicedF0(pitchTrack(voice(() => hz, { harmonics }), SR)));
      assert(Math.abs(f0 - hz) / hz < 0.01, `${hz} Hz (armónicos ${harmonics.join("/")}) → ${f0?.toFixed(1)} Hz`);
    }
  }
});

test("silencio y ruido blanco no tienen F0", () => {
  const quiet = pitchTrack(silence(0.3), SR);
  assert(quiet.every((f) => f.f0 === null), "silencio con F0");
  const noise = pitchTrack(Float32Array.from({ length: SR * 0.3 }, () => 0.2 * (rand() * 2 - 1)), SR);
  const voiced = noise.filter((f) => f.f0 !== null && f.clarity > 0.6).length;
  assert(voiced / noise.length < 0.1, `ruido: ${voiced}/${noise.length} ventanas sonoras`);
});

test("detectPitch funciona a 16 kHz (micrófono decimado) y 44,1 kHz", () => {
  for (const sr of [16000, 44100]) {
    const n = Math.round(sr * 0.04);
    const x = Float32Array.from({ length: n }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 180 * i) / sr));
    const r = detectPitch(x, sr);
    assert(r.f0 !== null && Math.abs(r.f0 - 180) < 2, `${sr} Hz → ${r.f0}`);
  }
});

test("curva en semitonos: tramo sonoro más largo, huecos y saltos de octava", () => {
  const sig = concat(silence(0.2), voice(() => 200, { dur: 0.4 }), silence(0.2));
  const c = contourSemitones(pitchTrack(sig, SR));
  assert(c.length >= 30 && c.length <= 45, `longitud ${c.length}`);
  assert(c.every((v) => Math.abs(v) < 0.3), "curva llana esperada");
  // Saltos de octava y un hueco breve inyectados.
  const frames: PitchFrame[] = Array.from({ length: 30 }, (_, i) => ({ f0: i === 10 ? 400 : i === 20 ? 100 : 200, clarity: 0.9, rms: 0.1 }));
  frames[15] = { f0: null, clarity: 0, rms: 0 };
  const c2 = contourSemitones(frames);
  assert(c2.length === 30 && c2.every((v) => Math.abs(v) < 0.5), `octavas sin corregir: ${c2.map((v) => v.toFixed(1)).join(" ")}`);
  assert(contourSemitones(frames.slice(0, 4)).length === 0, "demasiado corta debería ser []");
});

// Tonos: formas típicas en semitonos relativos a la base del hablante.
const TONES: Record<Tone, (t: number, d: number) => number> = {
  1: () => 4, // alto y llano
  2: (t, d) => -1 + 6 * (t / d), // asciende ~6 st
  3: (t, d) => { const p = t / d; return p < 0.6 ? -1 - 5 * (p / 0.6) : -6 + 6 * ((p - 0.6) / 0.4); }, // baja y sube
  4: (t, d) => 5 - 10 * (t / d), // cae ~10 st
};

test("clasificación de los 4 tonos: voces grave y aguda, con vibrato y ruido", () => {
  const errors: string[] = [];
  for (const base of [110, 210]) {
    for (const dur of [0.35, 0.55]) {
      for (const [vibrato, noise] of [[0, 0], [0.01, 0.02]]) {
        for (const tone of [1, 2, 3, 4] as Tone[]) {
          const sig = concat(silence(0.1), voice((t) => base * 2 ** (TONES[tone](t, dur) / 12), { dur, vibrato, noise }), silence(0.1));
          const r = classifyTone(contourSemitones(pitchTrack(sig, SR)));
          if (r.tone !== tone) errors.push(`base ${base} Hz, ${dur}s, vib ${vibrato}: tono ${tone} → ${r.tone}`);
        }
      }
    }
  }
  assert(errors.length === 0, errors.join("; "));
});

test("sin voz no se clasifica", () => {
  assert(classifyTone([]).tone === null && classifyTone(contourSemitones(pitchTrack(silence(0.5), SR))).tone === null, "debería ser null");
});

test("lectura: alineación palabra a palabra (tildes y puntuación no cuentan)", () => {
  const perfect = scoreReading("Je voudrais un croissant, s'il vous plaît.", "je voudrais un croissant s'il vous plait", "fr");
  assert(perfect.score === 100 && perfect.words.length === 7, `perfecta: ${JSON.stringify(perfect)}`);
  const wrong = scoreReading("Tu as vu la rue ?", "tu as vu la roue", "fr");
  assert(wrong.score === 80 && wrong.words[4].status === "wrong" && wrong.words[4].heard === "roue", `sustitución: ${JSON.stringify(wrong.words)}`);
  const missed = scoreReading("The ship is leaving at three.", "the ship leaving at three", "en");
  assert(missed.words[2].status === "missed" && missed.score === 83, `omisión: ${JSON.stringify(missed)}`);
  const extra = scoreReading("El perro corre.", "el perro perro corre", "es");
  assert(extra.score === 100 && extra.extra.length === 1, `palabra de más: ${JSON.stringify(extra)}`);
  const zh = scoreReading("我想买一杯咖啡。", "我想卖一杯咖啡", "zh");
  assert(zh.score === 86 && zh.words[2].status === "wrong" && zh.words[2].heard === "卖", `chino: ${JSON.stringify(zh.words)}`);
  assert(scoreReading("Hola", "", "es").score === 0, "vacío");
});

test("retroalimentación en cuatro pasos (lectura y tonos)", () => {
  const sound = LABS.fr.sounds[0];
  const fb = readingFeedback(scoreReading("Tu as vu la rue ?", "tu as vu la roue", "fr"), sound, "es", 1);
  assert(fb.encouragement && fb.pinpoint?.includes("«rue» sonó como «roue»") && fb.rule?.includes("labios") && fb.retry, JSON.stringify(fb));
  const ok = readingFeedback(scoreReading("Tu as vu la rue ?", "tu as vu la rue", "fr"), sound, "es", 2);
  assert(ok.pinpoint === null && ok.encouragement.includes("corregido"), JSON.stringify(ok));
  const en = readingFeedback(scoreReading("I think so.", "I sink so", "en"), LABS.en.sounds[1], "en", 1);
  assert(en.pinpoint?.includes("«think» sounded like «sink»") === true, JSON.stringify(en));

  const contour = contourSemitones(pitchTrack(voice((t) => 200 * 2 ** (TONES[2](t, 0.5) / 12)), SR));
  const asked4 = toneFeedback(classifyTone(contour), 4, "es", 1);
  assert(asked4.pinpoint?.includes("ascendente") && asked4.pinpoint.includes("4.º tono") && asked4.rule?.includes("¡No!") && asked4.retry, JSON.stringify(asked4));
  const asked2 = toneFeedback(classifyTone(contour), 2, "es", 1);
  assert(asked2.pinpoint === null, JSON.stringify(asked2));
  assert(toneFeedback(classifyTone([]), 1, "en", 1).pinpoint === "No clear voice was detected.", "sin voz");
});

test("contenido: frases y palabras con AFI/pinyin alineados en los 4 idiomas", () => {
  const problems: string[] = [];
  for (const [lang, lab] of Object.entries(LABS) as [TargetLanguage, (typeof LABS)[TargetLanguage]][]) {
    const items = [
      ...lab.sentences.map((s) => ({ text: s.text, phonetic: s.phonetic })),
      ...lab.sounds.flatMap((s) => s.pairs.flat()),
      ...(lab.tones ?? []).map((t) => ({ text: t.hanzi, phonetic: t.pinyin })),
    ];
    for (const it of items) {
      try {
        const u = labUtterance(it.text, it.phonetic, lang);
        if (u.tokens.some((tk) => !tk.is_punctuation && !tk.phonetic)) problems.push(`${lang} «${it.text}»: palabra sin transcripción`);
        if (lang === "zh" && u.tokens.some((tk) => !tk.is_punctuation && tk.tones?.length !== Array.from(tk.surface).length)) {
          problems.push(`zh «${it.text}»: tonos desalineados`);
        }
      } catch (e) {
        problems.push(`${lang}: ${(e as Error).message}`);
      }
    }
    for (const s of lab.sentences) {
      if (!lab.sounds.some((x) => x.id === s.focus)) problems.push(`${lang} ${s.id}: foco desconocido ${s.focus}`);
    }
    if (lab.sounds.length < 2 || lab.sentences.length < 3) problems.push(`${lang}: contenido insuficiente`);
  }
  assert(LABS.zh.tones && new Set(LABS.zh.tones.map((t) => t.tone)).size === 4, "faltan tonos");
  assert(problems.length === 0, problems.join("\n   "));
});

console.log(failures === 0 ? `\nLaboratorio de pronunciación verificado (${tests} pruebas).` : `\n${failures} de ${tests} prueba(s) fallida(s).`);
process.exit(failures === 0 ? 0 : 1);
