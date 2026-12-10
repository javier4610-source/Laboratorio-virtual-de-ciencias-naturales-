-- =============================================================================
-- 0004 · Usuarios, matrículas por idioma, progreso MCER, evaluaciones
--        diagnósticas y certificados
-- =============================================================================

create table public.profiles (
  id                     uuid primary key references auth.users (id) on delete cascade,
  display_name           text,
  native_language        text not null default 'es' references public.languages (code),
  ui_locale              text not null default 'es',
  timezone               text not null default 'America/Bogota',
  theme                  text not null default 'system' check (theme in ('light', 'dark', 'system')),
  -- Preferencias del aula
  zh_script              public.zh_script not null default 'simplified',
  show_phonetics         boolean not null default true,
  show_translation       boolean not null default true,    -- estado inicial del interruptor
  tts_rate_override      numeric(3,2) check (tts_rate_override in (0.75, 1.00, 1.25)),  -- null = según nivel
  tutor_voice            text not null default 'nova',
  correction_intensity   text not null default 'balanced' check (correction_intensity in ('gentle', 'balanced', 'strict')),
  feedback_language_mode text not null default 'native' check (feedback_language_mode in ('native', 'target_from_b2')),
  daily_goal_minutes     smallint not null default 15 check (daily_goal_minutes between 5 and 240),
  -- Consentimiento de voz (datos sensibles): sin él no se guardan grabaciones.
  voice_data_consent_at  timestamptz,
  onboarding_completed   boolean not null default false,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Crea el perfil al registrarse (Supabase Auth).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Matrícula: un estudiante puede cursar varios idiomas en paralelo
-- -----------------------------------------------------------------------------
create table public.enrollments (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  language_code    text not null references public.languages (code),
  target_variant   text not null,                       -- 'es-MX', 'zh-TW'…
  current_level    public.cefr_level not null default 'A0',
  placement_level  public.cefr_level,                   -- resultado de la prueba diagnóstica
  goal_level       public.cefr_level not null default 'B2',
  is_active        boolean not null default true,
  xp_total         integer not null default 0,
  streak_current   integer not null default 0,
  streak_best      integer not null default 0,
  last_activity_on date,
  started_at       timestamptz not null default now(),
  unique (user_id, language_code)
);

create or replace function public.check_enrollment_language()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_lang public.languages;
begin
  select * into v_lang from public.languages where code = new.language_code;
  if not v_lang.is_target then
    raise exception 'El idioma % no se ofrece como idioma de estudio', new.language_code;
  end if;
  if not (new.target_variant = any (v_lang.variants)) then
    raise exception 'Variante % no soportada para %', new.target_variant, new.language_code;
  end if;
  return new;
end;
$$;

create trigger enrollments_check_language before insert or update of language_code, target_variant
  on public.enrollments for each row execute function public.check_enrollment_language();

-- Estimación de dominio por destreza (escala logit TRI; se traduce a nivel MCER).
create table public.skill_progress (
  enrollment_id   uuid not null references public.enrollments (id) on delete cascade,
  skill           public.skill not null,
  ability_theta   numeric(5,3) not null default -3,     -- θ
  theta_se        numeric(5,3) not null default 1.5,    -- error típico de θ
  estimated_level public.cefr_level not null default 'A0',
  evidence_count  integer not null default 0,
  updated_at      timestamptz not null default now(),
  primary key (enrollment_id, skill)
);

create table public.level_progress (
  enrollment_id   uuid not null references public.enrollments (id) on delete cascade,
  level           public.cefr_level not null,
  status          text not null default 'locked' check (status in ('locked', 'in_progress', 'exam_ready', 'passed')),
  lessons_done    integer not null default 0,
  lessons_total   integer not null default 0,
  lexemes_mastered integer not null default 0,          -- tarjetas con estabilidad ≥ 21 días
  passed_at       timestamptz,
  primary key (enrollment_id, level)
);

create table public.can_do_progress (
  enrollment_id   uuid not null references public.enrollments (id) on delete cascade,
  descriptor_id   uuid not null references public.can_do_descriptors (id),
  evidence_count  integer not null default 0,
  last_evidence   jsonb,                                 -- id de mensaje/ejercicio que lo acredita
  achieved_at     timestamptz,
  primary key (enrollment_id, descriptor_id)
);

create table public.lesson_progress (
  user_id         uuid not null references public.profiles (id) on delete cascade,
  lesson_id       uuid not null references public.lessons (id) on delete cascade,
  status          text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed')),
  best_score      numeric(5,2) check (best_score between 0 and 100),
  attempts        integer not null default 0,
  time_spent_s    integer not null default 0,
  completed_at    timestamptz,
  primary key (user_id, lesson_id)
);

create table public.exercise_attempts (
  id              bigint generated always as identity primary key,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  exercise_id     uuid not null references public.exercises (id) on delete cascade,
  assessment_attempt_id uuid,                            -- FK añadida abajo
  response        jsonb not null,
  is_correct      boolean,
  score           numeric(5,2) check (score between 0 and 100),
  ai_feedback     jsonb,                                 -- mismo formato que las correcciones del tutor
  duration_ms     integer,
  created_at      timestamptz not null default now()
);

create index exercise_attempts_user_idx on public.exercise_attempts (user_id, created_at desc);
create index exercise_attempts_item_idx on public.exercise_attempts (exercise_id);   -- recalibración TRI

-- -----------------------------------------------------------------------------
-- Evaluaciones: diagnóstica (adaptativa), de unidad y examen de nivel
-- -----------------------------------------------------------------------------
create table public.assessments (
  id                 uuid primary key default gen_random_uuid(),
  language_code      text not null references public.languages (code),
  kind               text not null check (kind in ('placement', 'unit_checkpoint', 'level_exam')),
  level              public.cefr_level,                   -- null en la diagnóstica
  unit_id            uuid references public.units (id),
  -- Plano de la prueba: {"listening": 0.25, "reading": 0.25, "spoken_production": 0.25, "writing": 0.25}
  blueprint          jsonb not null,
  is_adaptive        boolean not null default false,      -- TAC (test adaptativo computarizado)
  min_items          smallint,
  max_items          smallint,
  stop_se            numeric(4,3),                        -- detener cuando SE(θ) < stop_se
  pass_threshold     numeric(5,2) check (pass_threshold between 0 and 100),
  min_skill_score    numeric(5,2),                        -- mínimo por destreza (no se compensa)
  time_limit_minutes smallint,
  status             public.content_status not null default 'draft',
  check (kind <> 'level_exam' or level is not null),
  check (kind <> 'unit_checkpoint' or unit_id is not null)
);

create table public.assessment_attempts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  assessment_id    uuid not null references public.assessments (id),
  status           text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'graded', 'invalidated')),
  started_at       timestamptz not null default now(),
  submitted_at     timestamptz,
  -- Traza del TAC: [{"exercise_id": "…", "theta_before": -1.2, "correct": true, "theta_after": -0.8}, …]
  item_log         jsonb not null default '[]',
  skill_scores     jsonb,                                 -- {"listening": 78.5, …}
  final_theta      numeric(5,3),
  estimated_level  public.cefr_level,
  passed           boolean,
  integrity_flags  jsonb not null default '[]'            -- cambios de pestaña, pegado de texto…
);

alter table public.exercise_attempts
  add constraint exercise_attempts_assessment_fk
  foreign key (assessment_attempt_id) references public.assessment_attempts (id) on delete cascade;

create table public.certificates (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references public.profiles (id) on delete cascade,
  language_code      text not null references public.languages (code),
  level              public.cefr_level not null,
  attempt_id         uuid not null unique references public.assessment_attempts (id),
  verification_code  text not null unique default upper(encode(extensions.gen_random_bytes(6), 'hex')),
  skill_scores       jsonb not null,
  issued_at          timestamptz not null default now(),
  revoked_at         timestamptz,
  unique (user_id, language_code, level)
);

-- -----------------------------------------------------------------------------
-- Actividad diaria (rachas, métricas, mapa de calor)
-- -----------------------------------------------------------------------------
create table public.daily_activity (
  user_id            uuid not null references public.profiles (id) on delete cascade,
  language_code      text not null references public.languages (code),
  activity_date      date not null,                       -- en la zona horaria del usuario
  xp                 integer not null default 0,
  minutes            integer not null default 0,
  reviews_done       integer not null default 0,
  new_cards          integer not null default 0,
  lessons_completed  integer not null default 0,
  speaking_seconds   integer not null default 0,
  tutor_turns        integer not null default 0,
  primary key (user_id, language_code, activity_date)
);
