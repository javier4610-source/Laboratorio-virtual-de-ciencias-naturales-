# Fase 3 · Aula interactiva

Aplicación Next.js (App Router, TypeScript, Tailwind 4, componentes estilo shadcn/ui sobre Radix) con el aula principal: chat multimodal con la tutora Lía, audio con resaltado palabra a palabra, traducción y fonética conmutables, y corrección en tiempo real según el protocolo a–d de la fase 2.

| Claro | Oscuro | Móvil |
|---|---|---|
| ![Aula, tema claro](img/aula-light.png) | ![Aula, tema oscuro](img/aula-dark.png) | ![Aula en móvil](img/mobile.png) |

## Cómo ejecutarla

```bash
cd plataforma-idiomas
npm install
cp .env.example .env.local   # opcional: sin claves funciona en modo demostración
npm run dev                  # http://localhost:3000 → «Empezar a practicar»
```

| Servicio | Variable(s) | Sin configurar |
|---|---|---|
| Tutora (Claude) | `ant auth login` o `ANTHROPIC_API_KEY`; `TUTOR_MODEL` (por defecto `claude-opus-5-5`), `TUTOR_EFFORT` (por defecto `low`) | **Modo demostración**: tutora guionizada y determinista en los 4 idiomas, con los mismos errores, pistas y escalada que la real |
| Voz neuronal (TTS) y dictado (STT) | `OPENAI_API_KEY` (`gpt-4o-mini-tts`, voz femenina suave `shimmer`; `gpt-4o-transcribe`) | Voz femenina del navegador (Web Speech API) y reconocimiento de voz del navegador cuando existe |
| Cuentas y persistencia | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Almacén en memoria del servidor, sin inicio de sesión |

`TUTOR_ENGINE=demo` fuerza la demostración aunque haya credenciales (lo usan las pruebas E2E).

Con Supabase: aplicar las migraciones (`supabase db push`, incluida la nueva `20261210000009_estado_del_turno.sql`) y activar el enlace mágico por correo en Auth. El acceso a `/aula` exige sesión; `/auth/callback` intercambia el código.

## Estructura

```
plataforma-idiomas/
├─ prompts/tutor-lia.system.md        prompt de sistema (fase 2; + saludo inicial y errores pendientes)
├─ supabase/migrations/               esquema (fase 1) + 0009 estado del turno
├─ src/
│  ├─ app/
│  │  ├─ page.tsx                     portada
│  │  ├─ aula/page.tsx                aula (server component: sesión + capacidades)
│  │  ├─ login/ · auth/callback/      enlace mágico de Supabase
│  │  └─ api/
│  │     ├─ tutor/route.ts            turno de la tutora → NDJSON en streaming
│  │     └─ speech/{synthesize,transcribe}/route.ts   TTS / STT
│  ├─ components/
│  │  ├─ ui/                          button, switch, tooltip, segmented, badge
│  │  └─ classroom/
│  │     ├─ classroom.tsx             cabecera, conversación, paneles laterales
│  │     ├─ use-tutor.ts              estado del chat y lectura del stream
│  │     ├─ utterance-view.tsx        frase: ruby AFI/pinyin, tonos, glosas, karaoke, traducción
│  │     ├─ feedback-card.tsx         corrección a) b) c) d), «Corregir mi frase», «Ver respuesta»
│  │     ├─ learner-bubble.tsx        mensaje del alumno con el error subrayado
│  │     ├─ composer.tsx              entrada de texto + micrófono
│  │     └─ settings.ts               ajustes persistidos en localStorage
│  ├─ lib/
│  │  ├─ tutor/
│  │  │  ├─ schema.ts · validate.ts · prompt.ts   contrato, validador y contexto (fase 2)
│  │  │  ├─ protocol.ts            eventos del stream (meta/partial/reset/final/error)
│  │  │  ├─ turn-state.ts          intento, errores pendientes, ids estables
│  │  │  ├─ pipeline.ts            esquema → ids → validador → estado
│  │  │  ├─ engine-claude.ts       Claude con salida estructurada en streaming
│  │  │  └─ engine-demo.ts         tutora guionizada
│  │  ├─ speech/                   use-speech (TTS + karaoke), use-dictation (STT), timing
│  │  ├─ server/                   store (memoria | Supabase), catálogo, OpenAI, capacidades
│  │  └─ supabase/                 clientes servidor/navegador
│  └─ proxy.ts                     refresco de la sesión de Supabase
├─ scripts/verificar-{tutor,demo}.ts
└─ e2e/aula.e2e.ts                 Playwright
```

## Flujo de un turno

1. **Cliente** (`use-tutor.ts`) envía `POST /api/tutor` con `start`, `message` o `reveal`.
2. **Servidor** (`api/tutor/route.ts`) autentica, carga la conversación y su `turn_state`, y **decide la pedagogía** de forma determinista: número de intento, política de revelado (pista → forma correcta → respuesta completa), tope de correcciones y velocidad de voz. Construye el contexto con `buildSessionContext` (fase 2).
3. **Motor**: Claude (`client.beta.messages.stream` con `output_config.format = zodOutputFormat(TutorTurnSchema)`, prompt de sistema cacheado, `effort` bajo para chat) o la demo. Los parciales se analizan con `partial-json` y se envían como eventos `partial` **redactados**: la corrección y la respuesta modelo nunca viajan antes del turno final validado.
4. **Canalización** (`pipeline.ts`): esquema zod → ids de error estables (el mismo error conserva su id entre intentos) → `validateTutorTurn` (posiciones exactas, tonos/pinyin coherentes, política de revelado, nada de corrección prematura) → nuevo `turn_state`. Si falla de forma fatal, se regenera una vez (evento `reset`) con una nota de reparación.
5. **Persistencia**: mensajes, errores del alumno (abiertos/resueltos), memoria de la tutora y estado del turno.
6. **Cliente** renderiza: tarjeta de corrección (validación del esfuerzo, fragmento exacto, regla en el idioma nativo, pista, petición de reintento), subrayado ondulado del error en el mensaje del alumno, respuesta con fonética y reproducción.

### Audio y karaoke

`use-speech.ts` intenta en orden: voz neuronal del servidor (mp3, cacheado por hash) → voz del navegador (elige voz femenina, usa eventos `boundary` y, si no llegan en 450 ms, una línea de tiempo estimada por sílabas) → línea de tiempo silenciosa. El token activo se marca con `data-active` y se resalta. Velocidades 0.75× / 1× / 1.25×, o «Auto» (la decide el servidor según el nivel).

### Chino

Pinyin por carácter sobre cada hanzi (`<ruby>`), colores de tono (1.º–4.º y neutro) conmutables, alternancia simplificado/tradicional cuando el turno trae `text_alt_script`.

## Verificación realizada

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` | sin errores |
| `npm run build` (Next 16, Turbopack) | correcto |
| `npm run verificar:tutor` | ejemplos del prompt válidos contra el contrato |
| `npm run verificar:demo` | demo válida en EN/FR/ES/ZH: saludo, respuestas, error con pista, 2.º intento con forma correcta, reintento correcto |
| `npm run verificar:db` | migraciones 0001–0010 + prueba de humo |
| `npm run verificar:claude` | camino real de Claude contra una API simulada: streaming, petición (esquema, `fallbacks`, caché), salida cortada → regeneración, credencial inválida → aviso y modo demostración |
| `npm run test:e2e` (Playwright, modo demo) | 3 pruebas: flujo error → pista → reintento → éxito con traducción; «Ver respuesta» en chino; karaoke activo al reproducir |

**No verificado aquí** (requiere credenciales reales): llamadas a Claude, a la voz de OpenAI y a Supabase.

## Si el servidor no funciona

1. **Ejecuta los comandos dentro de `plataforma-idiomas/`.** En la raíz del repositorio, `npm run dev` arranca el Laboratorio Virtual, que es otro proyecto.
2. **Node 20.9 o superior** (`node -v`). Next.js 16 no arranca con versiones anteriores.
3. Tras cambiar `.env.local` o hacer `ant auth login`, **reinicia** `npm run dev`.
4. Abre **http://localhost:3000/api/estado**. Indica qué motor usa la tutora y de dónde sale la credencial (sin mostrarla), el último fallo de la IA con su causa, la voz y las cuentas.
5. Si la IA falla (credencial caducada, modelo no disponible, red, límite de uso), el aula muestra un aviso con la causa y **sigue funcionando en modo demostración**. Vuelve a intentar con Claude pasado un minuto. Los errores de un turno muestran también su detalle técnico.
6. Con Supabase configurado, `/aula` exige iniciar sesión (enlace mágico). Para probar sin cuentas, deja vacías las variables `NEXT_PUBLIC_SUPABASE_*`.
7. **La página se queda cargando** («Preparando tu repaso…», el aula no responde al enviar): ábrela en
   **http://localhost:3000**. En desarrollo, Next.js 16 solo entrega su JavaScript a los orígenes permitidos; el
   proyecto ya permite `127.0.0.1`, las IP de red privada (192.168.x.x, 10.x.x.x, 172.x.x.x) y los nombres
   `.local` (`allowedDevOrigins` en `next.config.ts`). Para otra dirección o dominio, arranca con
   `DEV_ORIGINS=mi-host npm run dev` (en PowerShell: `$env:DEV_ORIGINS="mi-host"; npm run dev`). Reinicia
   `npm run dev` después de actualizar.
8. **Tras `git pull`, ejecuta `npm install`.** Si falta alguna dependencia, `npm run dev` lo indica y se detiene.
9. **Con Supabase**, aplica las migraciones nuevas (`supabase db push`). Si faltan, el entrenador de vocabulario lo
   dice («aplica las migraciones pendientes»). Sin el banco léxico cargado (fase 4) el mazo con cuentas está vacío;
   sin cuentas se usa el mazo de demostración.
