# Fase 1 · Arquitectura del sistema y esquema de base de datos

> Academia digital de idiomas — inglés, francés, español y chino mandarín, de A0 a C2.
> El SQL completo está en [`supabase/migrations/`](../supabase/migrations) y se valida con `npm run verificar:db`.

## 1. Visión general

```mermaid
flowchart LR
  subgraph Cliente["Navegador (Next.js App Router · React Server Components)"]
    UI["Aula: chat multimodal, karaoke, panel de traducción, feedback"]
    MIC["Captura de audio (MediaRecorder / AudioWorklet)"]
    WSA["Web Speech API (TTS de respaldo)"]
  end

  subgraph Edge["Servidor Next.js (Route Handlers · Server Actions)"]
    TUTOR["/api/tutor — orquestador del turno (streaming)"]
    STT["/api/speech/transcribe"]
    TTS["/api/speech/synthesize"]
    PRON["/api/pronunciation/assess"]
    SRS["Server Actions SRS (ts-fsrs)"]
    VAL["Validador TutorTurn + control de nivel"]
  end

  subgraph IA["Proveedores de IA (intercambiables)"]
    LLM["LLM con salida estructurada"]
    STTP["STT: gpt-4o-transcribe / Whisper"]
    TTSP["TTS neuronal: OpenAI nova·shimmer / ElevenLabs"]
    EMB["Embeddings: text-embedding-3-small"]
    PA["Evaluación de pronunciación: Azure PA o servicio propio wav2vec2 + F0"]
  end

  subgraph Supabase
    PG[("PostgreSQL 15 + pgvector + pg_trgm")]
    AUTH["Auth (JWT)"]
    ST["Storage: audio/ (TTS caché, grabaciones con consentimiento)"]
    RT["Realtime (progreso en vivo, multi-dispositivo)"]
  end

  UI -->|texto| TUTOR
  MIC -->|audio| STT --> TUTOR
  MIC -->|audio + texto de referencia| PRON
  TUTOR --> LLM
  TUTOR --> VAL --> PG
  TUTOR -->|oraciones completas| TTS --> TTSP
  TTS --> ST
  STT --> STTP
  PRON --> PA
  SRS --> PG
  UI --> AUTH
  UI <-->|RLS| PG
  UI --> WSA
  PG -.-> RT -.-> UI
```

### Decisiones clave

| Decisión | Elección | Motivo |
|---|---|---|
| Arquitectura de voz | **Cascada** STT → LLM → TTS, no voz-a-voz nativa | La corrección pedagógica exige un JSON estructurado (errores con posición, fonética, traducción) que un modelo de voz a voz no entrega con fiabilidad. La cascada permite además validar y cachear cada etapa. |
| Lógica del SRS | **FSRS** (ts-fsrs) en el servidor; estado en PostgreSQL | Según los benchmarks públicos del proyecto FSRS, logra la misma retención con un 20-30 % menos de repasos que SM-2, y se puede reoptimizar con el historial de cada usuario. La BD aplica el repaso de forma atómica (`apply_srs_review`). |
| Decisiones pedagógicas | **Deterministas en el servidor** | El número de intento, cuánto revelar, el cupo de correcciones y la velocidad de voz los calcula el código (`prompt.ts`), no el modelo. El LLM redacta; no decide políticas. |
| Fuente de verdad fonética | **Diccionario de la BD** por encima del LLM | Los modelos se equivocan con el AFI y el pinyin. Las transcripciones del banco léxico se inyectan como `<lexicon_hints>` y el validador comprueba la coherencia tono/pinyin. |
| Prompt de sistema | **100 % estático** + contexto dinámico aparte | El prompt idéntico para todos se cachea en el proveedor (menos latencia y coste por turno). |
| Multi-idioma de explicación | Tabla `languages` con FK, no `enum` | Añadir portugués o alemán como idioma nativo es un `insert`, no una migración. |

## 2. Flujo de un turno del tutor (voz)

```mermaid
sequenceDiagram
  autonumber
  participant U as Estudiante
  participant C as Cliente
  participant S as /api/tutor
  participant STT
  participant PA as Evaluador de pronunciación
  participant DB as PostgreSQL
  participant L as LLM
  participant T as TTS

  U->>C: habla (MediaRecorder, opus)
  C->>S: audio + conversation_id
  par transcripción y evaluación en paralelo
    S->>STT: audio (verbatim, idioma fijado)
    S->>PA: audio + transcripción provisional
  end
  S->>DB: perfil, nivel, errores pendientes, patrones de error, memoria, pistas léxicas
  S->>L: system (cacheado) + historial + <session_context>
  L-->>S: JSON TutorTurn (streaming parcial)
  S-->>C: feedback y reply a medida que se completan
  loop por cada oración completa de reply
    S->>T: texto + velocidad del nivel
    T-->>C: audio + alineación por palabra → karaoke
  end
  S->>S: validar (offsets, tokens, tonos, revelación, cupo)
  S->>DB: messages, learner_errors, can_do_progress, memoria, tarjetas SRS nuevas
```

**Presupuesto de latencia (voz a voz, objetivo < 2,5 s al primer audio):** STT 300–700 ms · carga de contexto 50 ms (consultas en paralelo) · LLM primer fragmento útil 600–900 ms · TTS primer byte 250–400 ms. El `feedback` se muestra en pantalla en cuanto llega; el audio empieza con la primera oración de `reply`.

**Detalle importante sobre la transcripción:** los STT modernos tienden a «normalizar» lo que oyen (corrigen gramática y concordancias). Por eso se fija el idioma, se pide transcripción literal, y el prompt prohíbe deducir errores de pronunciación del texto: solo se comentan si vienen del evaluador acústico.

## 3. Voz, karaoke y pronunciación

### 3.1 Síntesis (TTS)

| Uso | Proveedor | Alineación palabra a palabra |
|---|---|---|
| Contenido de lecciones y ejemplos (pregenerado) | ElevenLabs (endpoint *with timestamps*) o voz nativa grabada | Del proveedor (por carácter → se agrupa por token) o alineador forzado (Montreal Forced Aligner) |
| Respuestas en vivo de Lía | OpenAI TTS `nova` / `shimmer` (baja latencia) | No la devuelve: se obtiene con STT con marcas de tiempo por palabra sobre el audio generado, en segundo plano; mientras tanto, resaltado estimado por duración silábica |
| Sin red / proveedor caído | Web Speech API | Eventos `boundary` (`charIndex`) del navegador; en chino el soporte varía según el navegador |

Todo audio generado se guarda en `audio_assets` con `content_hash = sha256(texto|voz|velocidad|variante)`: la misma frase nunca se sintetiza dos veces. Velocidades: 0.75× (A0–A1), 1.0× (A2–B2), 1.25× (C1–C2), con preferencia del usuario en `profiles.tts_rate_override`. Para 0.75× se pide al proveedor la velocidad nativa (no se ralentiza el audio en el cliente, que distorsiona la voz).

### 3.2 Laboratorio de pronunciación

Dos opciones de motor, detrás de la misma interfaz (`engine` en `pronunciation_attempts`):

1. **Gestionado:** Azure AI Speech *Pronunciation Assessment* — puntuación por fonema, palabra y fluidez para en-US/en-GB, fr-FR, es-ES/es-MX y zh-CN. La cobertura de prosodia y de detalle por idioma cambia con las versiones del servicio: verificar al contratar.
2. **Propio (recomendado a medio plazo):**
   - Fonemas: modelo CTC de fonemas (wav2vec2/XLS-R afinado) + puntuación GOP (*Goodness of Pronunciation*) contra la transcripción esperada del diccionario.
   - Tonos del mandarín: extracción de F0 (pYIN/CREPE), conversión a semitonos respecto a la media del hablante (normaliza voces graves y agudas), segmentación por sílaba con la alineación forzada y clasificación del contorno (alto plano / ascendente / bajo / descendente / neutro). Se guarda la curva del estudiante y la de referencia para el gráfico comparativo.
   - Francés: atención específica a nasales /ɑ̃ ɔ̃ ɛ̃/, /y/ vs /u/ y /ʁ/; se muestra el par mínimo cuando el fonema reconocido es otro (rue/roue).

## 4. Modelo de datos

### 4.1 Mapa de dominios

```mermaid
erDiagram
  languages ||--o{ lexemes : ""
  lexemes ||--o{ lexeme_pronunciations : "por variante"
  lexemes ||--o{ lexeme_senses : "acepciones"
  lexeme_senses ||--o{ sense_translations : ""
  lexeme_senses ||--o{ lexeme_examples : ""
  lexemes ||--o{ lexeme_characters : "solo zh"
  hanzi ||--o{ lexeme_characters : ""
  audio_assets ||--o{ lexeme_pronunciations : ""
  units ||--o{ lessons : ""
  lessons ||--o{ exercises : ""
  lessons }o--o{ grammar_points : ""
  lessons }o--o{ lexeme_senses : ""
  profiles ||--o{ enrollments : "un idioma = una matrícula"
  enrollments ||--o{ skill_progress : "θ por destreza"
  enrollments ||--o{ level_progress : ""
  profiles ||--o{ srs_cards : ""
  lexeme_senses ||--o{ srs_cards : ""
  srs_cards ||--o{ srs_review_logs : ""
  enrollments ||--o{ conversations : ""
  conversations ||--o{ messages : ""
  messages ||--o{ learner_errors : ""
  grammar_points ||--o{ learner_errors : "rule_code"
  profiles ||--o{ pronunciation_attempts : ""
  assessments ||--o{ assessment_attempts : ""
  assessment_attempts ||--o| certificates : ""
```

### 4.2 Migraciones

| Archivo | Contenido |
|---|---|
| `…0001_extensiones_y_catalogos.sql` | pgvector, pg_trgm, unaccent, pgcrypto; `immutable_unaccent()` y `search_key()`; enums (`cefr_level` ordenado A0<…<C2, `skill`, `part_of_speech` con `classifier`, `particle`, `chengyu`, `register`…); `languages`; `cefr_level_specs` con la distribución del banco léxico |
| `…0002_lexico.sql` | `audio_assets` (con alineación), `lexemes`, `lexeme_pronunciations` (AFI · pinyin con marcas y numérico · tonos de citación y de sandhi · zhuyin), `lexeme_senses` (con `vector(1536)` e índice HNSW), `sense_translations`, `lexeme_examples` (tokens para karaoke), `hanzi` (radical, IDS, trazos, tipo de formación, componente semántico/fonético), `lexeme_characters` (lectura por palabra: 行 xíng/háng), `lexeme_relations` (falsos amigos y cognados entre idiomas) |
| `…0003_curriculo.sql` | Descriptores *can-do* del MCER, `grammar_points` (los `rule_code` que cita el tutor), unidades, lecciones, ejercicios con parámetros TRI 2PL, escenarios de roleplay con rango de nivel y objetivos |
| `…0004_usuarios_y_progreso.sql` | `profiles` (preferencias del aula y consentimiento de voz), `enrollments`, `skill_progress` (θ y error típico por destreza), `level_progress`, `can_do_progress`, progreso de lecciones e intentos, evaluaciones (diagnóstica adaptativa, de unidad, de nivel), certificados con código de verificación, `daily_activity` |
| `…0005_repeticion_espaciada.sql` | `srs_parameters` (pesos FSRS por usuario e idioma), `srs_cards` (por acepción y tipo: reconocimiento, producción, audición, cloze, pronunciación, tono, hanzi), `srs_review_logs`, `apply_srs_review()` (atómica, con control de doble envío) y `get_review_queue()` (vencidas por atraso relativo + nuevas según cupo diario local) |
| `…0006_tutor_y_pronunciacion.sql` | `conversations`, `messages` (payload JSON validado, cadena de reintentos, telemetría del modelo), `learner_errors` (normalización de cada corrección, enlazada automáticamente al punto gramatical), `tutor_memory`, `pronunciation_attempts` (fonemas, tonos, curvas F0) |
| `…0007_seguridad_rls.sql` | RLS en todas las tablas y privilegios por columna (ver §5) |
| `…0008_busqueda_y_vistas.sql` | `match_senses()` (semántica limitada al nivel), `search_lexicon()` (sin acentos, por forma tradicional, por pinyin sin tonos «nihao» → 你好, por traducción), `lemmas_above_level()` (verificación de nivel de las respuestas del tutor), vistas de retención real, vocabulario consolidado por nivel y perfil de errores, `verify_certificate()` pública |

### 4.3 Por qué el SRS trabaja sobre acepciones

Una tarjeta es `(usuario, acepción, tipo)`. «Banco» (asiento) y «banco» (entidad) se aprenden y olvidan por separado; y en chino 了 como partícula de aspecto y 了 (liǎo) en 了解 son unidades distintas. Cada acepción puede generar varias tarjetas complementarias: en chino típicamente reconocimiento + tono + hanzi; en francés reconocimiento + producción (con el género).

### 4.4 Progreso MCER medible

- **Destrezas separadas** (`skill_progress`): comprensión auditiva, lectora, interacción y producción oral, escritura, mediación, más vocabulario, gramática y pronunciación. Un estudiante puede ser B1 leyendo y A2 hablando; la interfaz lo muestra así.
- **Habilidad θ (TRI):** cada ejercicio tiene dificultad *b* y discriminación *a*; cada respuesta actualiza θ y su error típico. Los umbrales θ → nivel se calibran con estudiantes de nivel conocido.
- **Prueba diagnóstica adaptativa:** `assessments.kind = 'placement'`, `is_adaptive`, se detiene cuando el error típico baja de `stop_se` (habitualmente 15–25 ítems frente a 60+ de una prueba lineal).
- **Examen de nivel:** plano por destrezas y nota mínima por destreza que no se compensa (como DELF/DELE). Superado → `certificates` con código verificable públicamente.
- **Descriptores *can-do*:** el tutor aporta evidencias (`can_do_evidence`) que se acumulan en `can_do_progress`; el estudiante ve «Ya puedes pedir en un restaurante» además de porcentajes.

> **Aviso académico:** los certificados internos acreditan el dominio medido por la plataforma según los descriptores del MCER, pero no sustituyen a las certificaciones oficiales (Cambridge/IELTS, DELF/DALF, DELE/SIELE, HSK). La interfaz debe decirlo explícitamente.

## 5. Seguridad y privacidad

| Categoría | Política |
|---|---|
| Contenido pedagógico | Lectura pública solo si `status = 'published'`; escritura únicamente con `service_role`. Los ejercicios de evaluación (sin lección) no son legibles desde el cliente para no filtrar respuestas. |
| Datos personales editables | Cada usuario solo ve y edita sus filas (`auth.uid()`). |
| Datos que dan mérito | XP, nivel, notas, certificados, errores detectados, mensajes del tutor: **solo lectura** para el usuario; los escribe el servidor. Privilegios por columna: p. ej. en `enrollments` el usuario puede cambiar su meta y su variante, pero no `current_level` ni `xp_total`. |
| Historial SRS | Solo se escribe a través de `apply_srs_review()` (SECURITY DEFINER que valida la propiedad). |
| Voz | Las grabaciones solo se guardan con `voice_data_consent_at`; retención recomendada de 30 días en Storage con política de borrado; las puntuaciones se conservan sin el audio. |
| Memoria del tutor | Acotada a 8 KB, sin categorías sensibles (lo exige el prompt) y borrable por el usuario («olvida lo que sabes de mí»). |
| Claves de IA | Solo en el servidor; límite de turnos por minuto y por día por usuario; registro de tokens por mensaje para controlar costes. |
| Menores | Si se admiten menores de 14/16 años (según país), consentimiento parental y desactivación de la memoria del tutor por defecto. |

La prueba de humo (`supabase/tests/99_prueba_humo.sql`) comprueba, entre otras cosas, que un usuario no ve filas de otro, que no puede subirse de nivel ni escribir el historial SRS directamente, y que un doble envío de un repaso se rechaza.

## 6. Escalabilidad

- **Léxico:** 20 000 lexemas y ~35 000 acepciones son un volumen pequeño para PostgreSQL; el índice HNSW con 1 536 dimensiones ocupa del orden de 250–400 MB. Si se amplía mucho el banco, se puede pasar a `halfvec` (pgvector ≥ 0.7) para reducir a la mitad.
- **Historial de repasos:** es la tabla que más crece (~100–200 filas por usuario activo y día). A partir de decenas de millones de filas, particionar por mes (`reviewed_at`); el índice BRIN ya está preparado para ese patrón.
- **Mensajes:** `payload` JSONB de 2–6 KB por turno del tutor. Archivar conversaciones de más de 12 meses en almacenamiento frío conservando `learner_errors`, que es lo que alimenta la pedagogía.
- **Caché:** audio por `content_hash`; prompt de sistema cacheado por el proveedor; pistas léxicas por idioma y nivel en memoria del servidor.

## 7. Diseño del currículo (resumen)

**A0 = Pre-A1** del Volumen Complementario del MCER (2020): el nivel anterior a A1, para principiantes absolutos (y, en chino, para quien nunca ha visto un carácter ni distingue tonos).

Distribución de las **5 000 unidades léxicas por idioma** (tabla `cefr_level_specs`):

| Nivel | Nuevas | Acumuladas | Horas guiadas orientativas | Velocidad TTS |
|---|---:|---:|---:|---:|
| A0 | 150 | 150 | 30 | 0.75 |
| A1 | 550 | 700 | 90 | 0.75 |
| A2 | 800 | 1 500 | 180 | 1.0 |
| B1 | 1 000 | 2 500 | 350 | 1.0 |
| B2 | 1 100 | 3 600 | 550 | 1.0 |
| C1 | 800 | 4 400 | 800 | 1.25 |
| C2 | 600 | 5 000 | 1 100 | 1.25 |

Dos precisiones honestas:

1. **5 000 es el núcleo activo, no el techo.** Un hablante C2 reconoce del orden de 8 000–10 000 familias de palabras; el banco de 5 000 cubre el vocabulario productivo de alta frecuencia y las expresiones clave por registro. El esquema no impone límite: la ampliación a C1–C2 es solo contenido.
2. **Chino:** se alinea con los niveles HSK 3.0 (2021), cuya lista completa supera las 11 000 palabras. La equivalencia HSK ↔ MCER no es oficial y es objeto de debate; `external_equivalence` la marca como aproximada. Además, las horas para un hispanohablante en chino son sensiblemente mayores que en francés o inglés; los valores de la tabla son por defecto y deben ajustarse por idioma.

La estrategia de población (fuentes de frecuencia, enriquecimiento con IA, revisión humana, importación idempotente por `source_ref`) es la **fase 4**.
