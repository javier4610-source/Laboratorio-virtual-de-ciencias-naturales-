/**
 * Un solo comando para poblar el banco léxico en tu ordenador (Windows, macOS, Linux):
 *
 *   npm run lexico:ejecutar -- --piloto            200 palabras de francés (prueba barata)
 *   npm run lexico:ejecutar -- --idiomas fr,zh     esos idiomas completos
 *   npm run lexico:ejecutar                        los cuatro idiomas completos
 *
 * Hace, por este orden: comprueba credenciales → prepara Python (entorno virtual
 * datos/.venv con wordfreq y simplemma) → exporta frecuencias (en, fr, es) o descarga
 * la lista HSK (zh) → candidatos → triaje → nivelación → fichas → SQL → embeddings
 * (si hay OPENAI_API_KEY) → informe. Se puede interrumpir y volver a lanzar: retoma.
 * Opciones: --objetivo N, --cargar (aplica el SQL con psql y DATABASE_URL),
 *           --simulado (sin IA; solo para probar el proceso).
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const { values: opt } = parseArgs({
  options: {
    idiomas: { type: "string" },
    piloto: { type: "boolean", default: false },
    objetivo: { type: "string" },
    cargar: { type: "boolean", default: false },
    simulado: { type: "boolean", default: false },
  },
});

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
process.chdir(root);
const langs = (opt.idiomas ?? (opt.piloto ? "fr" : "en,fr,es,zh")).split(",").map((s) => s.trim()).filter(Boolean);
const target = opt.objetivo ?? (opt.piloto ? "200" : "5000");
const win = process.platform === "win32";
const step = (m: string) => console.log(`\n▶ ${m}`);
const fail = (m: string): never => {
  console.error(`\n✘ ${m}`);
  process.exit(1);
};

function run(cmd: string, args: string[], what: string) {
  const r = spawnSync(cmd, args, { stdio: "inherit", env: process.env });
  if (r.error || r.status !== 0) fail(`${what} falló${r.error ? `: ${r.error.message}` : ""}`);
}

// --- 1. Credenciales ---------------------------------------------------------
function hasAnthropic(): boolean {
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE) return true;
  const dir = process.env.ANTHROPIC_CONFIG_DIR
    ?? (win && process.env.APPDATA ? path.join(process.env.APPDATA, "Anthropic") : path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"), "anthropic"));
  try {
    return readdirSync(path.join(dir, "credentials")).some((f) => f.endsWith(".json"));
  } catch {
    return false;
  }
}
for (const l of langs) if (!["en", "fr", "es", "zh"].includes(l)) fail(`idioma desconocido: ${l}`);
if (!opt.simulado && !hasAnthropic()) fail("No hay credencial de Anthropic. Ejecuta `ant auth login` (o define ANTHROPIC_API_KEY) y vuelve a lanzar.");
const embeddings = opt.simulado || !!process.env.OPENAI_API_KEY;
if (opt.cargar && !process.env.DATABASE_URL) fail("--cargar necesita DATABASE_URL (cadena de conexión de Supabase: Settings → Database).");
console.log(`Idiomas: ${langs.join(", ")} · objetivo ${target} por idioma${opt.simulado ? " · SIMULADO (sin IA)" : ""}${embeddings ? "" : " · sin OPENAI_API_KEY: se omiten los embeddings"}`);

// --- 2. Python (solo para en, fr, es) -----------------------------------------
const venv = path.join("datos", ".venv");
const py = path.join(venv, win ? "Scripts" : "bin", win ? "python.exe" : "python");
if (langs.some((l) => l !== "zh") && !existsSync(path.join("datos", "lexico", ".deps-ok"))) {
  step("Preparando Python (wordfreq, simplemma)");
  mkdirSync("datos/lexico", { recursive: true });
  if (!existsSync(py)) {
    const candidates: [string, string[]][] = win ? [["py", ["-3"]], ["python", []]] : [["python3", []], ["python", []]];
    const found = candidates.find(([c, a]) => spawnSync(c, [...a, "--version"]).status === 0);
    if (!found) fail("No se encontró Python 3. Instálalo desde https://www.python.org/downloads/ y vuelve a lanzar.");
    run(found![0], [...found![1], "-m", "venv", venv], "Crear el entorno de Python");
  }
  run(py, ["-m", "pip", "install", "-q", "-r", "scripts/lexico/requirements.txt"], "Instalar wordfreq y simplemma");
  writeFileSync(path.join("datos", "lexico", ".deps-ok"), "");
}

// --- 3. Pipeline por idioma ---------------------------------------------------
const tsx = path.join("node_modules", "tsx", "dist", "cli.mjs");
const lexico = (stage: string, lang: string, extra: string[] = []) =>
  run(process.execPath, [tsx, "scripts/lexico/lexico.ts", stage, "--idioma", lang, "--objetivo", target, ...(opt.simulado ? ["--simulado"] : []), ...extra], `Etapa «${stage}» (${lang})`);

(async () => {
  for (const lang of langs) {
    const dir = path.join("datos", "lexico", lang);
    mkdirSync(dir, { recursive: true });
    step(`${lang}: fuentes`);
    if (lang === "zh") {
      const file = path.join(dir, "complete.json");
      if (!existsSync(file)) {
        const res = await fetch("https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/complete.min.json");
        if (!res.ok) fail(`No se pudo descargar la lista HSK (HTTP ${res.status}).`);
        writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      }
    } else if (!existsSync(path.join(dir, "frecuencias.jsonl"))) {
      run(py, ["scripts/lexico/exportar_frecuencias.py", "--idioma", lang, "--salida", path.join(dir, "frecuencias.jsonl")], "Exportar frecuencias");
    }
    for (const s of ["candidatos", "triaje", "nivelar", "enriquecer", "sql", ...(embeddings ? ["embeddings"] : []), "informe"]) {
      step(`${lang}: ${s}${s === "triaje" || s === "enriquecer" ? " (Claude por lotes: puede tardar hasta una hora; puedes cortar y relanzar)" : ""}`);
      lexico(s, lang);
    }
    if (opt.cargar) {
      step(`${lang}: carga en la base de datos`);
      const files = readdirSync(dir).filter((f) => /^(carga|embeddings)-\d+\.sql$/.test(f)).sort((a, b) => (a.startsWith("carga") === b.startsWith("carga") ? a.localeCompare(b) : a.startsWith("carga") ? -1 : 1));
      for (const f of files) run("psql", [process.env.DATABASE_URL!, "-v", "ON_ERROR_STOP=1", "-q", "-f", path.join(dir, f)], `Cargar ${f}`);
    }
  }
  console.log(`\n✔ Terminado. Revisa los informes: ${langs.map((l) => path.join("datos", "lexico", l, "informe.md")).join(", ")}`);
  if (!opt.cargar) console.log("  Para cargarlo en Supabase: vuelve a lanzar con --cargar y DATABASE_URL definida (necesita psql).");
})();
