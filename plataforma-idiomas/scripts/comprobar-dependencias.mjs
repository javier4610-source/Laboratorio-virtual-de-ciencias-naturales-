#!/usr/bin/env node
/**
 * Se ejecuta antes de `npm run dev`, `build` y `start`: si falta alguna dependencia
 * (p. ej. tras `git pull` sin `npm install`), lo dice claramente en vez de fallar
 * con un «Module not found» difícil de interpretar.
 */
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const require = createRequire(join(root, "package.json"));

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 20 || (major === 20 && minor < 9)) {
  console.error(`\n✘ Node ${process.versions.node} es demasiado antiguo: se necesita Node 20.9 o superior (recomendado 22 LTS).\n`);
  process.exit(1);
}

const missing = Object.keys(pkg.dependencies ?? {}).filter((name) => {
  if (existsSync(join(root, "node_modules", name, "package.json"))) return false;
  try { require.resolve(`${name}/package.json`); return false; } catch { return true; }
});

if (missing.length) {
  console.error(`\n✘ Faltan dependencias: ${missing.join(", ")}`);
  console.error("  Ejecuta primero, dentro de la carpeta plataforma-idiomas:\n\n    npm install\n");
  process.exit(1);
}
