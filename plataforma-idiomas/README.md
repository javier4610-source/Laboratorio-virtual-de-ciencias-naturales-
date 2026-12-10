# Plataforma de idiomas · Academia digital (EN · FR · ES · ZH, A0 → C2)

Proyecto independiente dentro de este repositorio (no comparte código ni build con el Laboratorio Virtual).

| Fase | Estado | Entregables |
|---|---|---|
| 1 · Arquitectura y base de datos | ✅ | [`docs/01-arquitectura-y-base-de-datos.md`](docs/01-arquitectura-y-base-de-datos.md) · [`supabase/migrations/`](supabase/migrations) (8 migraciones) |
| 2 · Tutor IA «Lía» | ✅ | [`docs/02-tutor-ia-lia.md`](docs/02-tutor-ia-lia.md) · [`prompts/tutor-lia.system.md`](prompts/tutor-lia.system.md) · [`src/lib/tutor/`](src/lib/tutor) |
| 3 · Aula interactiva (Next.js) | pendiente | |
| 4 · Población del banco léxico | pendiente | |

## Verificación

```bash
npm install
npm run typecheck          # tipos de src/ y scripts/
npm run verificar:tutor    # ejemplos del prompt vs. contrato JSON + validador
npm run verificar:db       # aplica las migraciones en un PostgreSQL local con pgvector y ejecuta la prueba de humo
```

`verificar:db` usa una base desechable `idiomas_test` (o `DATABASE_URL`) y un *stub* mínimo de Supabase (`supabase/tests/00_stub_supabase.sql`) que simula `auth.users`, `auth.uid()` y los roles. En Supabase real, las migraciones se aplican con `supabase db push`.
