-- =============================================================================
-- 0006 · Tutor IA «Lía»: conversaciones, mensajes estructurados, perfil de
--        errores del estudiante, memoria y laboratorio de pronunciación
-- =============================================================================

create table public.conversations (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  enrollment_id    uuid not null references public.enrollments (id) on delete cascade,
  language_code    text not null references public.languages (code),
  mode             text not null check (mode in ('free_talk', 'roleplay', 'lesson_support', 'pronunciation_drill', 'writing_review')),
  scenario_id      uuid references public.roleplay_scenarios (id),
  lesson_id        uuid references public.lessons (id),
  level_at_start   public.cefr_level not null,
  title            text,
  status           text not null default 'active' check (status in ('active', 'completed', 'abandoned')),
  -- Resumen acumulado (memoria de corto plazo para contextos largos).
  rolling_summary  text,
  objectives_met   text[] not null default '{}',     -- ids de objetivos del escenario cumplidos
  started_at       timestamptz not null default now(),
  ended_at         timestamptz,
  check (mode <> 'roleplay' or scenario_id is not null)
);

create index conversations_user_idx on public.conversations (user_id, started_at desc);

create table public.messages (
  id                 uuid primary key default gen_random_uuid(),
  conversation_id    uuid not null references public.conversations (id) on delete cascade,
  user_id            uuid not null references public.profiles (id) on delete cascade,
  role               text not null check (role in ('learner', 'tutor', 'system_event')),
  input_modality     text check (input_modality in ('text', 'voice')),
  -- Learner: texto escrito o transcripción STT literal.  Tutor: texto plano de las respuestas.
  content_text       text not null,
  -- Tutor: objeto TutorTurn completo validado (ver src/lib/tutor/schema.ts).
  payload            jsonb,
  stt_confidence     numeric(4,3),
  learner_audio_path text,                           -- solo con consentimiento de voz
  tutor_audio_id     uuid references public.audio_assets (id) on delete set null,
  -- Reintento pedagógico: el intento n.º X responde a la corrección del mensaje padre.
  retry_of_message_id uuid references public.messages (id),
  attempt_number     smallint not null default 1 check (attempt_number between 1 and 5),
  -- Telemetría del modelo
  model              text,
  prompt_version     text,
  input_tokens       integer,
  output_tokens      integer,
  latency_first_token_ms integer,
  created_at         timestamptz not null default now(),
  check (role <> 'tutor' or payload is not null)
);

create index messages_conversation_idx on public.messages (conversation_id, created_at);

-- -----------------------------------------------------------------------------
-- Errores del estudiante: cada corrección del tutor se normaliza aquí.
-- Alimenta la memoria del tutor, el plan de repaso y la analítica docente.
-- -----------------------------------------------------------------------------
create type public.error_category as enum (
  'grammar', 'vocabulary', 'spelling', 'accent_mark', 'word_order', 'agreement',
  'verb_form', 'register', 'pronunciation', 'tone', 'character', 'measure_word', 'pragmatics'
);

create table public.learner_errors (
  id                 bigint generated always as identity primary key,
  user_id            uuid not null references public.profiles (id) on delete cascade,
  language_code      text not null references public.languages (code),
  message_id         uuid not null references public.messages (id) on delete cascade,
  category           public.error_category not null,
  severity           text not null check (severity in ('minor', 'major', 'critical')),
  fragment           text not null,                  -- tramo erróneo, literal
  span_start         integer,
  span_end           integer,
  correction         text,
  rule_code          text,                           -- coincide con grammar_points.code si existe
  grammar_point_id   uuid references public.grammar_points (id),
  lexeme_id          uuid references public.lexemes (id),
  was_addressed      boolean not null default true,  -- false = registrado sin mencionarlo (límite por turno)
  resolved           boolean,                        -- null = pendiente de reintento
  attempts_to_resolve smallint,
  created_at         timestamptz not null default now(),
  check (span_start is null or span_end > span_start)
);

create index learner_errors_profile_idx on public.learner_errors (user_id, language_code, created_at desc);
create index learner_errors_rule_idx on public.learner_errors (user_id, rule_code) where rule_code is not null;

-- Rellena grammar_point_id a partir de rule_code (el modelo solo conoce el código).
create or replace function public.link_error_grammar_point()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.rule_code is not null and new.grammar_point_id is null then
    select id into new.grammar_point_id from public.grammar_points where code = new.rule_code;
  end if;
  return new;
end;
$$;

create trigger learner_errors_link_rule before insert on public.learner_errors
  for each row execute function public.link_error_grammar_point();

-- Memoria de largo plazo del tutor (datos que el estudiante compartió, metas).
create table public.tutor_memory (
  user_id        uuid not null references public.profiles (id) on delete cascade,
  language_code  text not null references public.languages (code),
  facts          jsonb not null default '{}',        -- {"interests": ["fútbol"], "job": "enfermera"}
  updated_at     timestamptz not null default now(),
  primary key (user_id, language_code),
  check (pg_column_size(facts) < 8192)               -- acotada: es contexto del prompt
);

-- -----------------------------------------------------------------------------
-- Laboratorio de pronunciación y fonética
-- -----------------------------------------------------------------------------
create table public.pronunciation_attempts (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references public.profiles (id) on delete cascade,
  language_code      text not null references public.languages (code),
  variant            text not null,
  reference_text     text not null,
  reference_phonetic text,
  lexeme_id          uuid references public.lexemes (id),
  example_id         uuid references public.lexeme_examples (id),
  message_id         uuid references public.messages (id) on delete set null,
  learner_audio_path text,
  engine             text not null,                   -- 'azure_pa', 'wav2vec2_gop', …
  -- Puntuaciones 0-100
  overall_score      numeric(5,2),
  accuracy_score     numeric(5,2),
  fluency_score      numeric(5,2),
  completeness_score numeric(5,2),
  prosody_score      numeric(5,2),
  -- [{"word": "rue", "phoneme": "y", "expected": "y", "recognized": "u", "score": 41, "start_ms": 120, "end_ms": 260}]
  phonemes           jsonb not null default '[]',
  -- Mandarín: [{"syllable": "mǎ", "expected_tone": 3, "detected_tone": 2, "confidence": 0.82,
  --             "f0_semitones": [..], "start_ms": 0, "end_ms": 310}]
  tones              jsonb not null default '[]',
  -- Curva de F0 normalizada del estudiante y de la referencia, para el gráfico comparativo.
  pitch_learner      jsonb,
  pitch_reference    jsonb,
  created_at         timestamptz not null default now()
);

create index pronunciation_attempts_user_idx on public.pronunciation_attempts (user_id, language_code, created_at desc);
