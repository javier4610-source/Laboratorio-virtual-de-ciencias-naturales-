-- =============================================================================
-- 0003 · Currículo MCER: descriptores «can-do», gramática, unidades, lecciones,
--        ejercicios (con parámetros TRI) y escenarios de inmersión (roleplay)
-- =============================================================================

-- Descriptores «Puedo…» del MCER, comunes a los cuatro idiomas.
create table public.can_do_descriptors (
  id           uuid primary key default gen_random_uuid(),
  code         text not null unique,                 -- 'SI.A2.03' (skill.level.nº)
  skill        public.skill not null,
  level        public.cefr_level not null,
  description  jsonb not null,                       -- {"es": "Puedo pedir comida en un restaurante…"}
  cefr_scale   text                                  -- escala del Volumen Complementario 2020
);

-- -----------------------------------------------------------------------------
-- Puntos gramaticales (fuente de verdad de los rule_code que cita el tutor)
-- -----------------------------------------------------------------------------
create table public.grammar_points (
  id              uuid primary key default gen_random_uuid(),
  language_code   text not null references public.languages (code),
  code            text not null unique check (code ~ '^[a-z]{2}\.[a-z0-9_.]+$'),  -- 'fr.adj.agreement.gender'
  level           public.cefr_level not null,
  title           jsonb not null,                    -- por idioma de explicación
  summary         jsonb not null,                    -- explicación breve (≤ 3 oraciones) por idioma
  structure       text,                              -- 'Sujeto + 把 + Objeto + Verbo + Complemento'
  examples        jsonb not null default '[]',       -- [{"text": "…", "phonetic": "…", "translations": {…}}]
  common_errors   jsonb not null default '[]',       -- errores típicos por idioma nativo (interferencia L1)
  prerequisites   uuid[] not null default '{}',
  status          public.content_status not null default 'draft',
  updated_at      timestamptz not null default now()
);

create index grammar_points_level_idx on public.grammar_points (language_code, level);
create trigger grammar_points_updated_at before update on public.grammar_points
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Unidades y lecciones
-- -----------------------------------------------------------------------------
create table public.units (
  id             uuid primary key default gen_random_uuid(),
  language_code  text not null references public.languages (code),
  level          public.cefr_level not null,
  position       smallint not null,
  slug           text not null,
  title          jsonb not null,
  description    jsonb not null default '{}',
  theme          text,                               -- 'family', 'work', 'health'…
  status         public.content_status not null default 'draft',
  unique (language_code, level, position),
  unique (language_code, slug)
);

create table public.unit_can_do (
  unit_id     uuid not null references public.units (id) on delete cascade,
  descriptor_id uuid not null references public.can_do_descriptors (id),
  primary key (unit_id, descriptor_id)
);

create type public.lesson_kind as enum (
  'vocabulary', 'grammar', 'listening', 'reading', 'pronunciation',
  'tones', 'hanzi', 'writing', 'roleplay', 'review', 'checkpoint'
);

create table public.lessons (
  id                 uuid primary key default gen_random_uuid(),
  unit_id            uuid not null references public.units (id) on delete cascade,
  position           smallint not null,
  kind               public.lesson_kind not null,
  title              jsonb not null,
  -- Bloques de contenido: teoría, diálogo con audio alineado, tabla, etc.
  content            jsonb not null default '[]',
  estimated_minutes  smallint not null default 10 check (estimated_minutes between 1 and 90),
  xp_reward          smallint not null default 10,
  status             public.content_status not null default 'draft',
  unique (unit_id, position)
);

create table public.lesson_grammar_points (
  lesson_id        uuid not null references public.lessons (id) on delete cascade,
  grammar_point_id uuid not null references public.grammar_points (id),
  primary key (lesson_id, grammar_point_id)
);

create table public.lesson_senses (
  lesson_id  uuid not null references public.lessons (id) on delete cascade,
  sense_id   uuid not null references public.lexeme_senses (id),
  role       text not null default 'target' check (role in ('target', 'review', 'passive')),
  primary key (lesson_id, sense_id)
);

-- -----------------------------------------------------------------------------
-- Ejercicios: banco calibrable con Teoría de Respuesta al Ítem (2PL)
-- -----------------------------------------------------------------------------
create type public.exercise_kind as enum (
  'multiple_choice', 'cloze', 'sentence_builder', 'translation', 'dictation',
  'listening_comprehension', 'reading_comprehension', 'matching',
  'speak_repeat', 'speak_free', 'tone_identification', 'tone_production',
  'hanzi_recognition', 'hanzi_writing', 'free_writing', 'error_correction'
);

create table public.exercises (
  id                uuid primary key default gen_random_uuid(),
  lesson_id         uuid references public.lessons (id) on delete cascade,  -- null = solo banco de evaluación
  language_code     text not null references public.languages (code),
  position          smallint,
  kind              public.exercise_kind not null,
  skill             public.skill not null,
  level             public.cefr_level not null,
  prompt            jsonb not null,                  -- enunciado, opciones, audio, imagen
  solution          jsonb not null,                  -- respuesta(s) canónica(s)
  accepted_answers  jsonb not null default '[]',     -- variantes válidas (con/sin contracción…)
  grading           text not null default 'exact' check (grading in ('exact', 'normalized', 'ai_rubric', 'speech_score')),
  rubric            jsonb,                           -- para producción escrita/oral evaluada por IA
  grammar_point_id  uuid references public.grammar_points (id),
  audio_asset_id    uuid references public.audio_assets (id) on delete set null,
  -- Parámetros TRI 2PL (se recalibran con datos reales de respuesta)
  irt_difficulty    numeric(5,3) not null default 0,        -- b
  irt_discrimination numeric(5,3) not null default 1 check (irt_discrimination > 0),  -- a
  irt_calibrated_n  integer not null default 0,
  status            public.content_status not null default 'draft'
);

create index exercises_bank_idx on public.exercises (language_code, skill, level) where status = 'published';
create index exercises_lesson_idx on public.exercises (lesson_id, position);

-- -----------------------------------------------------------------------------
-- Escenarios de inmersión (roleplay)
-- -----------------------------------------------------------------------------
create table public.roleplay_scenarios (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique,
  language_code     text references public.languages (code),   -- null = disponible en todos
  min_level         public.cefr_level not null,
  max_level         public.cefr_level not null,
  domain            text not null,                    -- 'job_interview', 'doctor', 'academic_debate', 'travel'
  title             jsonb not null,
  setting           jsonb not null,                   -- descripción de la situación por idioma
  tutor_role        jsonb not null,                   -- {"role": "recepcionista", "traits": […]}
  learner_role      jsonb not null,
  objectives        jsonb not null,                   -- [{"id": "o1", "description": {…}}]
  success_criteria  jsonb not null default '[]',
  max_turns         smallint not null default 20,
  status            public.content_status not null default 'draft',
  check (min_level <= max_level)
);

create table public.scenario_senses (
  scenario_id uuid not null references public.roleplay_scenarios (id) on delete cascade,
  sense_id    uuid not null references public.lexeme_senses (id),
  primary key (scenario_id, sense_id)
);
