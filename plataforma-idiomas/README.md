# Plataforma de idiomas · Academia digital (EN · FR · ES · ZH, A0 → C2)

Proyecto independiente dentro de este repositorio (no comparte código ni build con el Laboratorio Virtual).

**Probar en línea (sin instalar nada, modo demostración):** https://javier4610-source.github.io/Laboratorio-virtual-de-ciencias-naturales-/idiomas/

| Fase | Estado | Entregables |
|---|---|---|
| 1 · Arquitectura y base de datos | ✅ | [`docs/01-arquitectura-y-base-de-datos.md`](docs/01-arquitectura-y-base-de-datos.md) · [`supabase/migrations/`](supabase/migrations) (11 migraciones) |
| 2 · Tutor IA «Lía» | ✅ | [`docs/02-tutor-ia-lia.md`](docs/02-tutor-ia-lia.md) · [`prompts/tutor-lia.system.md`](prompts/tutor-lia.system.md) · [`src/lib/tutor/`](src/lib/tutor) |
| 3 · Aula interactiva (Next.js) | ✅ | [`docs/03-aula-interactiva.md`](docs/03-aula-interactiva.md) · [`src/app/`](src/app) · [`src/components/classroom/`](src/components/classroom) |
| 4 · Población del banco léxico | ✅ | [`docs/04-poblacion-lexico.md`](docs/04-poblacion-lexico.md) · [`scripts/lexico/`](scripts/lexico) · [`src/lib/lexico/`](src/lib/lexico) |
| 5 · Entrenador de vocabulario (FSRS) | ✅ | [`docs/05-entrenador-vocabulario.md`](docs/05-entrenador-vocabulario.md) · [`src/lib/srs/`](src/lib/srs) · [`src/components/vocabulary/`](src/components/vocabulary) · `/vocabulario` |
| 6 · Práctica de gramática | ✅ | [`docs/06-practica-gramatica.md`](docs/06-practica-gramatica.md) · [`src/lib/grammar/`](src/lib/grammar) · [`src/components/grammar/`](src/components/grammar) · `/gramatica` |
| 7 · Simulador de roleplay | ✅ | [`docs/07-simulador-roleplay.md`](docs/07-simulador-roleplay.md) · [`src/lib/roleplay/`](src/lib/roleplay) · `/roleplay` |
| 8 · Laboratorio de pronunciación | ✅ | [`docs/08-laboratorio-pronunciacion.md`](docs/08-laboratorio-pronunciacion.md) · [`src/lib/pronunciation/`](src/lib/pronunciation) · `/pronunciacion` |
| 9 · Versión estática (GitHub Pages) | ✅ | [`docs/09-version-estatica-github-pages.md`](docs/09-version-estatica-github-pages.md) · [`src/app/_static/`](src/app/_static) · [`src/lib/tutor/local-tutor.ts`](src/lib/tutor/local-tutor.ts) · `npm run build:estatico` |
| 10 · IA real abierta (sin cuentas) | ✅ | [`docs/10-ia-real-abierta.md`](docs/10-ia-real-abierta.md) · [`render.yaml`](render.yaml) · [`src/lib/server/limits.ts`](src/lib/server/limits.ts) · `npm run verificar:abierta` |
| 11 · Más contenido | ✅ | más de 1100 palabras por idioma (100 de base + más de 1000 de A1 a C2 con emoji, se abren según tu nivel) · 10 puntos de gramática por idioma (A0–B2, 230 ejercicios) · 7 escenas de roleplay (estación, restaurante, farmacia y reclamación B2 nuevas) |
| 12 · Interfaz renovada | ✅ | [`docs/11-diseno-interfaz.md`](docs/11-diseno-interfaz.md) · [`src/components/brand/`](src/components/brand) · barra común, colores por nivel e idioma, ilustraciones SVG propias, portada nueva |
| 13 · Avatares y escenas interactivas | ✅ | [`docs/12-avatares-y-escenas-interactivas.md`](docs/12-avatares-y-escenas-interactivas.md) · [`src/components/avatar/`](src/components/avatar) · Lía con retrato propio que parpadea y mueve la boca al hablar, estudio `/avatar` para crear el tuyo, escenario con decorado, frases sugeridas, pistas y celebración por objetivo |
| 14 · Curso guiado por módulos | ✅ | [`docs/13-curso-guiado.md`](docs/13-curso-guiado.md) · [`src/lib/course/`](src/lib/course) · `/curso`: cada nivel A1–C2 dividido en 6 módulos (36 por idioma) de lo básico a lo complejo, con vocabulario, frases completas, gramática, escucha y conversación; botones de paso y de módulo anterior/siguiente · `npm run verificar:curso` |
| 15 · Frases y 2.ª ampliación | ✅ | [`docs/13-curso-guiado.md`](docs/13-curso-guiado.md) · paso «Frases» en cada módulo (8 oraciones por módulo, 288 por idioma, con el vocabulario enlazado) · +2000 palabras más por idioma de A1 a C2 (unas 3100 en total), repartidas por niveles y módulos |
| 16 · Gramática y roleplay hasta C2 | ✅ | [`docs/06-practica-gramatica.md`](docs/06-practica-gramatica.md) · [`docs/07-simulador-roleplay.md`](docs/07-simulador-roleplay.md) · 5 puntos de gramática más por idioma (B2–C2, 100 ejercicios; 15 por idioma en total) enlazados con los módulos del curso · 4 escenas nuevas: médico y piso de alquiler (B1–B2), negociación salarial y debate (C1–C2); 11 en total |
| 17 · Clases tipo Assimil | ✅ | [`docs/13-curso-guiado.md`](docs/13-curso-guiado.md#clases-tipo-assimil) · [`src/lib/course/lessons/`](src/lib/course/lessons) · 3 clases por módulo (2 diálogos completos y repaso con «segunda ola»), 108 por idioma de A1 a C2. Incluyen notas numeradas, ejercicios, audio por personaje, ilustraciones propias y los botones «Clase anterior» / «Clase siguiente», que cruzan de módulo y de nivel · `npm run verificar:clases` |
| 18 · Pronunciación en las clases y jerga | ✅ | [`docs/13-curso-guiado.md`](docs/13-curso-guiado.md#expresiones-coloquiales-y-jerga-3ª-ampliación) · AFI bajo cada línea de diálogo y ejercicio en inglés, francés y español (pinyin en chino), con botón para ocultarla · ~1000 expresiones coloquiales, jerga y frases hechas por idioma (A1–C2), con registro y zona, en una sección propia de cada módulo y con la etiqueta «Coloquial» en `/vocabulario` · `npm run verificar:clases` · `npm run verificar:srs` |
| 19 · 216 clases, voces naturales e interfaz | ✅ | [`docs/13-curso-guiado.md`](docs/13-curso-guiado.md#clases-tipo-assimil) · 6 clases por módulo (4 diálogos y 2 repasos), **216 por idioma** · al menos 3 expresiones o jerga nuevas en cada diálogo (~3000 en total, sin repetirse) · audio neuronal pregenerado (Kokoro) por personaje en líneas y expresiones · diálogo como transcripción con iniciales por personaje y portada actualizada · `npm run verificar:clases` |

## Ejecutar el aula

```bash
npm install
npm run dev      # http://localhost:3000 — sin claves arranca en modo demostración
```

Configuración (Claude, voz, Supabase): ver [`docs/03-aula-interactiva.md`](docs/03-aula-interactiva.md) y `.env.example`.

## Verificación

```bash
npm run typecheck          # tipos de src/ y scripts/
npm run verificar:tutor    # ejemplos del prompt vs. contrato JSON + validador
npm run verificar:demo     # tutora de demostración en los 4 idiomas por la misma canalización
npm run verificar:claude   # camino real de Claude contra una API simulada (requiere npm run build)
npm run verificar:lexico   # pipeline del banco léxico (unidades + Batches API simulada)
npm run verificar:srs      # entrenador de vocabulario: FSRS, corrección, sesión, modo local y servidor simulado
npm run verificar:gramatica # práctica de gramática: contenido, corrección por fragmentos y retroalimentación en 4 pasos
npm run verificar:roleplay  # simulador de roleplay: guion, objetivos, cierre de escena y migración al día
npm run verificar:pronunciacion # laboratorio: F0 (YIN), tonos del chino, lectura palabra a palabra y contenido
npm run build && npm run test:e2e   # pruebas de navegador (Playwright) en modo demostración
npm run verificar:db       # aplica las migraciones en un PostgreSQL local con pgvector y ejecuta la prueba de humo
npm run verificar:entrenador-db  # lo anterior + funciones SQL del entrenador con RLS
```

`verificar:db` usa una base desechable `idiomas_test` (o `DATABASE_URL`) y un *stub* mínimo de Supabase (`supabase/tests/00_stub_supabase.sql`) que simula `auth.users`, `auth.uid()` y los roles. En Supabase real, las migraciones se aplican con `supabase db push`.
