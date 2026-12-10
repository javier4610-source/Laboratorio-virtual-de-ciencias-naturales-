/**
 * Genera la migración que siembra `roleplay_scenarios` a partir de
 * src/lib/roleplay/scenarios.ts (la fuente de verdad).
 *
 *   npm run roleplay:sql           → reescribe la migración
 *   (verificar-roleplay comprueba que esté al día)
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SCENARIOS } from "../src/lib/roleplay/scenarios";

export const MIGRATION_PATH = fileURLToPath(new URL("../supabase/migrations/20261210000012_escenarios_roleplay.sql", import.meta.url));

const lit = (v: unknown) => `'${(typeof v === "string" ? v : JSON.stringify(v)).replace(/'/g, "''")}'`;

export function scenariosSql(): string {
  const rows = SCENARIOS.map((s) =>
    `  (${[
      lit(s.slug), "null", `${lit(s.minLevel)}::public.cefr_level`, `${lit(s.maxLevel)}::public.cefr_level`, lit(s.domain),
      `${lit(s.title)}::jsonb`, `${lit(s.setting)}::jsonb`,
      `${lit({ role: s.tutorRole })}::jsonb`, `${lit({ role: s.learnerRole })}::jsonb`,
      `${lit(s.objectives)}::jsonb`, `${lit(s.phrases)}::jsonb`, String(s.maxTurns), "'published'",
    ].join(", ")})`,
  );
  return `-- =============================================================================
-- 0012 · Simulador de roleplay: escenarios publicados
-- GENERADO por scripts/escenarios-sql.ts desde src/lib/roleplay/scenarios.ts.
-- No editar a mano: cambia el escenario en TypeScript y ejecuta «npm run roleplay:sql».
-- language_code = null: cada escenario vale para todos los idiomas.
-- success_criteria guarda las frases útiles por idioma.
-- =============================================================================

insert into public.roleplay_scenarios
  (slug, language_code, min_level, max_level, domain, title, setting, tutor_role, learner_role, objectives, success_criteria, max_turns, status)
values
${rows.join(",\n")}
on conflict (slug) do update set
  min_level = excluded.min_level,
  max_level = excluded.max_level,
  domain = excluded.domain,
  title = excluded.title,
  setting = excluded.setting,
  tutor_role = excluded.tutor_role,
  learner_role = excluded.learner_role,
  objectives = excluded.objectives,
  success_criteria = excluded.success_criteria,
  max_turns = excluded.max_turns,
  status = excluded.status;
`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(MIGRATION_PATH, scenariosSql());
  console.log(`Escrita ${MIGRATION_PATH}`);
}
