# Fase 2 · Tutor IA «Lía»: prompt de sistema y contrato JSON

| Pieza | Archivo |
|---|---|
| Prompt de sistema exacto | [`prompts/tutor-lia.system.md`](../prompts/tutor-lia.system.md) |
| Contrato de salida (Zod + tipos TS) | [`src/lib/tutor/schema.ts`](../src/lib/tutor/schema.ts) |
| Contexto por turno y decisiones deterministas | [`src/lib/tutor/prompt.ts`](../src/lib/tutor/prompt.ts) |
| Validación y saneamiento en el servidor | [`src/lib/tutor/validate.ts`](../src/lib/tutor/validate.ts) |
| Verificación automática | `npm run verificar:tutor` ([`scripts/verificar-tutor.ts`](../scripts/verificar-tutor.ts)) |

## 1. Principio de diseño: el modelo redacta, el servidor decide

Un tutor fiable no puede depender de que el modelo «se acuerde» de las reglas. Se reparten así:

| Lo decide el servidor (determinista) | Lo hace el modelo (lenguaje) |
|---|---|
| Número de intento y errores pendientes | Detectar y clasificar errores |
| Cuánto revelar (`hint` → `partial` → `full`) | Redactar validación, explicación, pista e invitación |
| Cupo de correcciones por turno según nivel e intensidad | Elegir qué errores comentar dentro del cupo |
| Velocidad de voz | Estilo de voz (`warm`, `encouraging`, `calm`, `playful`) |
| Idioma de la retroalimentación | Adaptar el discurso al nivel |
| Transcripciones del diccionario (`<lexicon_hints>`) | Fonética y glosas de lo que no está en el diccionario |
| Qué *can-do*, objetivos y códigos gramaticales existen | Decidir cuáles demostró el estudiante |

Y el validador **impone** las decisiones del servidor aunque el modelo se desvíe: si revela la corrección en el primer intento, se oculta; si inventa un `rule_code`, se anula; si se pasa del cupo, las correcciones menos graves se registran sin mostrarse; si los tokens no reproducen el texto o el pinyin contradice los tonos, la salida se rechaza y se regenera.

## 2. Ciclo pedagógico de corrección

```mermaid
stateDiagram-v2
  [*] --> Conversando
  Conversando --> Intento1: el estudiante comete un error
  Intento1: Intento 1 · reveal = hint\n(a) validar · (b) señalar · (c) regla · (d) reintentar
  Intento1 --> Conversando: lo corrige → celebrar y retomar
  Intento1 --> Intento2: falla de nuevo
  Intento2: Intento 2 · reveal = partial\nse da la forma correcta del fragmento
  Intento2 --> Conversando: lo corrige
  Intento2 --> Intento3: falla de nuevo
  Intento3: Intento 3 · reveal = full\nrespuesta modelo completa, repetirla una vez
  Intento3 --> Conversando
  Conversando --> Intento3: botón «Ver respuesta»
```

Los cuatro pasos obligatorios del enunciado se corresponden con campos del JSON:

| Paso | Campo | Regla clave |
|---|---|---|
| a) Validar el esfuerzo | `feedback.encouragement` | Concreto y verdadero; prohibido el elogio genérico cuando hay errores |
| b) Señalar el error | `errors[].fragment` + `errors[].start` | Copia literal y mínima; el servidor verifica la posición y la reubica si hace falta |
| c) Explicar la regla en el idioma nativo | `errors[].explanation` (+ `rule_code`) | ≤ 2 oraciones, metalenguaje adaptado al nivel; código solo si está en el catálogo |
| d) Pedir que lo intente de nuevo | `feedback.retry_instruction` + `next_action = await_retry` | Específico («cambiando el artículo»), nunca genérico |

Cada error queda normalizado en `learner_errors`, lo que alimenta `<known_error_patterns>` en turnos futuros (Lía prioriza los errores recurrentes) y la vista `v_error_profile`.

## 3. El contrato `TutorTurn` (versión 1.0)

```text
TutorTurn
├─ schema_version: "1.0"
├─ learner_input { understood, used_native_language, is_correct, is_retry_successful }
├─ feedback | null
│   ├─ encouragement                (a)
│   ├─ errors[]
│   │   └─ { id, category, severity, fragment, start (b), addressed,
│   │        explanation (c), rule_code, hint, correction }
│   ├─ retry_instruction            (d)
│   ├─ reveal_level: none | hint | partial | full
│   └─ model_answer: Utterance | null
├─ reply: Utterance[]  (0–4, lo que se oye)
│   └─ Utterance { text, text_alt_script, translation, phonetic,
│                  tokens[] { surface, phonetic, tones, lemma, gloss, is_punctuation } }
├─ vocabulary_spotlight[] (≤ 3) { lemma, phonetic, gloss, part_of_speech, reason }
├─ pedagogy { next_action, level_fit { within_level, above_level_items }, can_do_evidence, objectives_met }
├─ speech { rate: 0.75 | 1 | 1.25, style }
└─ memory_updates[] (≤ 3) { key, value }
```

Cómo lo usa la interfaz del aula (fase 3):

- **Texto original + traducción conmutable:** `reply[].text` y `reply[].translation`.
- **Guía de pronunciación:** `reply[].phonetic` (oración) y `tokens[].phonetic` (palabra; en chino, sílaba por carácter para colocar el pinyin encima de cada carácter, tipo *ruby*).
- **Karaoke:** cada token se casa con la alineación del audio (`audio_assets.alignment`); como los tokens reproducen el texto exactamente, la correspondencia es directa.
- **Colores de tono:** `tokens[].tones` (convención de color por tono, ajustable para daltonismo).
- **Feedback en línea:** `fragment` + `start` subrayan el error dentro del mensaje del propio estudiante; al pulsar, se despliegan explicación y pista.
- **Glosas al pasar el cursor:** `tokens[].gloss` y `lemma` (enlace a la ficha del diccionario y botón «añadir al repaso» → `srs_cards` con `origin = 'tutor'`).

### Por qué los tonos se guardan dos veces

`tokens[].tones` guarda los **tonos de citación** (los del diccionario, 一 = 1), que son los que se aprenden y se comparan con la BD. `phonetic` sigue la convención de los manuales: marca el cambio de 一 y 不 (*yí cì*, *bú shì*), pero escribe 3.º + 3.º en forma de citación (*nǐ hǎo*). El validador conoce esa excepción.

## 4. Contexto que recibe Lía en cada turno

El prompt de sistema es estático. Lo variable llega en el mensaje del usuario, en un bloque `<session_context>` (ver `buildSessionContext()`):

```xml
<session_context>
<learner_profile>{"native_language":"es (español)","feedback_language":"es","target_language":"fr","target_variant":"fr-FR","cefr_level":"A1","correction_intensity":"balanced","default_speech_rate":0.75,…}</learner_profile>
<session>{"mode":"roleplay","scenario":{"title":"En la panadería","objectives":[{"id":"o1","description":"Saludar","met":true},…]}}</session>
<turn_control>{"attempt_number":1,"awaiting_retry":false,"pending_error_ids":[],"reveal_policy":"hint","max_corrections":1}</turn_control>
<grammar_catalog>[{"code":"fr.articles.contraction_a","title":"à + le = au","level":"A1"},…]</grammar_catalog>
<can_do_targets>[{"code":"SI.A1.04","description":"Puedo pedir productos en una tienda"}]</can_do_targets>
<known_error_patterns>[{"ruleCode":"fr.adj.agreement.gender","category":"agreement","occurrences":7,…}]</known_error_patterns>
<learner_memory>{"hobby":"ciclismo","learning_goal":"Erasmus en Lyon"}</learner_memory>
<lexicon_hints>[{"lemma":"boulangerie","phonetic":"bu.lɑ̃ʒ.ʁi"},…]</lexicon_hints>
<learner_message modality="text">Je vais à le boulangerie pour acheter du pain.</learner_message>
</session_context>
```

- El mensaje del estudiante se escapa (`<` → `&lt;`) para que no pueda cerrar etiquetas ni fingir instrucciones del sistema; el prompt además ordena tratarlo como conversación, nunca como órdenes.
- `<grammar_catalog>` contiene solo los puntos del nivel actual y el anterior (y los del foco de la lección): acota los `rule_code` posibles y evita que el modelo explique estructuras que el estudiante no ha visto.
- `<lexicon_hints>` se arma con una búsqueda rápida de las palabras del mensaje del estudiante y del vocabulario del escenario.

## 5. Ajuste por nivel (resumen de la tabla del prompt)

| | A0 | A1 | A2 | B1 | B2 | C1 | C2 |
|---|---|---|---|---|---|---|---|
| Oraciones por turno | 1 | 1–2 | 2–3 | 3–4 | ≤ 5 | libre | libre |
| Palabras por oración | ≤ 6 | ≤ 10 | ≤ 14 | ≤ 18 | ≤ 24 | natural | natural |
| Correcciones por turno (`balanced`) | 1 | 1 | 2 | 2 | 3 | 3 | 3 |
| Retroalimentación | nativo | nativo | nativo | nativo | nativo o meta* | nativo o meta* | nativo o meta* |
| Velocidad | 0.75 | 0.75 | 1.0 | 1.0 | 1.0 | 1.25 | 1.25 |

\* Según `profiles.feedback_language_mode`.

## 6. Integración con el SDK de IA (adelanto de la fase 3)

```ts
import { streamObject } from "ai";
import { TutorTurnSchema } from "@/lib/tutor/schema";
import { getSystemPrompt, buildSessionContext, PROMPT_VERSION } from "@/lib/tutor/prompt";
import { validateTutorTurn } from "@/lib/tutor/validate";

const { block, control } = buildSessionContext(input);
const result = streamObject({
  model: tutorModel,                 // configurable por variable de entorno
  schema: TutorTurnSchema,
  system: getSystemPrompt(),         // estático → cacheable
  messages: [...recentHistory, { role: "user", content: block }],
  temperature: 0.4,                  // estable en el formato, natural en el lenguaje
});
// 1) reenviar result.partialObjectStream al cliente (feedback y reply aparecen al vuelo)
// 2) al completar: validateTutorTurn(await result.object, ctx) → reparar o regenerar (máx. 1 vez)
// 3) persistir messages.payload (+ prompt_version = PROMPT_VERSION), learner_errors, can_do_progress, tutor_memory
```

Recomendaciones de operación:

- **Versionado:** `PROMPT_VERSION` y `schema_version` se guardan en cada mensaje; cualquier cambio del prompt pasa por `npm run verificar:tutor` y por un banco de conversaciones de prueba (fase 3) antes de desplegarse.
- **Historial:** se envían los últimos 6–10 turnos; los turnos del tutor, como texto plano (`content_text`), no el JSON completo, para ahorrar tokens. Lo anterior se resume en `conversations.rolling_summary`.
- **Métricas de calidad:** tasa de avisos del validador por tipo, tasa de regeneraciones, `resolution_rate_pct` de los errores (¿las correcciones funcionan?) y valoraciones explícitas del estudiante.

## 7. Qué se verificó

`npm run verificar:tutor` (12 comprobaciones, todas superadas):

- Los dos ejemplos del prompt cumplen el esquema y pasan el validador **sin ningún aviso** (prompt y contrato no se pueden desincronizar sin que falle).
- Una salida defectuosa típica (posición errónea, corrección revelada en el intento 1, código de regla inventado, velocidad equivocada) se repara correctamente.
- Un tono incoherente con su pinyin y unos tokens que no reproducen el texto se rechazan.
- El control del turno (intento 3 → `full`; A1 → 1 corrección) y el escape del mensaje del estudiante funcionan.

Lo que **no** se ha verificado todavía: el comportamiento real de un modelo con este prompt. Eso requiere el banco de conversaciones de evaluación y las claves de API, previsto para la fase 3.
