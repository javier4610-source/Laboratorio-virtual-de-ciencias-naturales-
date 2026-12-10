-- =============================================================================
-- 0005 · Repetición espaciada (FSRS)
--
-- El cálculo del siguiente intervalo vive en el servidor de la aplicación
-- (librería ts-fsrs); la base de datos guarda el estado de memoria de cada
-- tarjeta (estabilidad S, dificultad D), aplica el repaso de forma atómica y
-- conserva el historial completo para reoptimizar los pesos de cada usuario.
-- SM-2 se puede emular con los mismos campos (ease ≈ difficulty, interval).
-- =============================================================================

create type public.srs_state as enum ('new', 'learning', 'review', 'relearning');

create type public.card_type as enum (
  'recognition',     -- idioma meta → significado
  'recall',          -- significado → idioma meta (producción)
  'listening',       -- audio → significado
  'cloze',           -- completar en una oración de ejemplo
  'pronunciation',   -- leer en voz alta (puntuado)
  'tone',            -- zh: identificar/producir los tonos
  'hanzi'            -- zh: reconocer/escribir el carácter
);

-- Parámetros FSRS por usuario e idioma (los pesos se reoptimizan con su historial).
create table public.srs_parameters (
  user_id              uuid not null references public.profiles (id) on delete cascade,
  language_code        text not null references public.languages (code),
  algorithm            text not null default 'fsrs-6' check (algorithm in ('fsrs-5', 'fsrs-6', 'sm-2')),
  weights              double precision[],                -- null = pesos por defecto de la librería
  desired_retention    numeric(3,2) not null default 0.90 check (desired_retention between 0.70 and 0.99),
  maximum_interval_days integer not null default 36500,
  new_cards_per_day    smallint not null default 20 check (new_cards_per_day between 0 and 200),
  max_reviews_per_day  smallint not null default 250,
  learning_steps       interval[] not null default '{1 minute,10 minutes}',
  relearning_steps     interval[] not null default '{10 minutes}',
  enable_fuzz          boolean not null default true,
  optimized_at         timestamptz,
  optimized_on_reviews integer,
  primary key (user_id, language_code),
  check (weights is null or cardinality(weights) in (17, 19, 21))
);

create table public.srs_cards (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  sense_id        uuid not null references public.lexeme_senses (id) on delete cascade,
  language_code   text not null references public.languages (code),   -- desnormalizado para la cola
  card_type       public.card_type not null,
  state           public.srs_state not null default 'new',
  due             timestamptz not null default now(),
  stability       double precision not null default 0 check (stability >= 0),           -- días
  difficulty      double precision not null default 0 check (difficulty between 0 and 10),
  elapsed_days    integer not null default 0,
  scheduled_days  integer not null default 0,
  learning_step   smallint not null default 0,
  reps            integer not null default 0,
  lapses          integer not null default 0,
  last_review_at  timestamptz,
  suspended       boolean not null default false,
  buried_until    timestamptz,
  origin          text not null default 'lesson' check (origin in ('lesson', 'tutor', 'roleplay', 'reading', 'manual', 'placement')),
  origin_ref      uuid,                                              -- p. ej. el mensaje del tutor
  created_at      timestamptz not null default now(),
  unique (user_id, sense_id, card_type)
);

-- Cola de repaso: «tarjetas vencidas de este usuario en este idioma».
create index srs_cards_queue_idx on public.srs_cards (user_id, language_code, due)
  where not suspended and state <> 'new';
create index srs_cards_new_idx on public.srs_cards (user_id, language_code, created_at)
  where not suspended and state = 'new';

-- Historial inmutable de repasos (entrada del optimizador FSRS).
-- A gran escala: particionar por rango mensual de reviewed_at.
create table public.srs_review_logs (
  id                bigint generated always as identity primary key,
  card_id           uuid not null references public.srs_cards (id) on delete cascade,
  user_id           uuid not null references public.profiles (id) on delete cascade,
  rating            smallint not null check (rating between 1 and 4),  -- 1 Otra vez · 2 Difícil · 3 Bien · 4 Fácil
  state_before      public.srs_state not null,
  due_before        timestamptz not null,
  stability_before  double precision not null,
  difficulty_before double precision not null,
  stability_after   double precision not null,
  difficulty_after  double precision not null,
  elapsed_days      integer not null,
  scheduled_days    integer not null,
  review_duration_ms integer,
  reviewed_at       timestamptz not null default now()
);

create index srs_review_logs_user_idx on public.srs_review_logs (user_id, reviewed_at desc);
create index srs_review_logs_time_brin on public.srs_review_logs using brin (reviewed_at);

-- -----------------------------------------------------------------------------
-- Aplica un repaso calculado por ts-fsrs: actualiza la tarjeta y registra el log
-- en una sola transacción. Comprueba propiedad y concurrencia optimista
-- (p_expected_last_review) para que un doble clic no duplique el repaso.
-- SECURITY DEFINER: el usuario no puede escribir el historial directamente
-- (evita inflar métricas); esta función es la única vía y valida auth.uid().
-- -----------------------------------------------------------------------------
create or replace function public.apply_srs_review(
  p_card_id              uuid,
  p_rating               smallint,
  p_expected_last_review timestamptz,
  p_new_state            public.srs_state,
  p_new_due              timestamptz,
  p_new_stability        double precision,
  p_new_difficulty       double precision,
  p_elapsed_days         integer,
  p_scheduled_days       integer,
  p_learning_step        smallint,
  p_duration_ms          integer default null
)
returns public.srs_cards
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_card    public.srs_cards;
  v_was_new boolean;
begin
  if p_rating not between 1 and 4 then
    raise exception 'Calificación fuera de rango: %', p_rating;
  end if;

  select * into v_card
  from public.srs_cards
  where id = p_card_id and user_id = auth.uid()
  for update;

  if not found then
    raise exception 'Tarjeta inexistente o ajena' using errcode = 'P0002';
  end if;

  if v_card.last_review_at is distinct from p_expected_last_review then
    raise exception 'La tarjeta cambió desde que se mostró (repaso duplicado)' using errcode = '40001';
  end if;

  v_was_new := v_card.state = 'new';

  insert into public.srs_review_logs (
    card_id, user_id, rating, state_before, due_before, stability_before, difficulty_before,
    stability_after, difficulty_after, elapsed_days, scheduled_days, review_duration_ms)
  values (
    v_card.id, v_card.user_id, p_rating, v_card.state, v_card.due, v_card.stability, v_card.difficulty,
    p_new_stability, p_new_difficulty, p_elapsed_days, p_scheduled_days, p_duration_ms);

  update public.srs_cards set
    state          = p_new_state,
    due            = p_new_due,
    stability      = p_new_stability,
    difficulty     = p_new_difficulty,
    elapsed_days   = p_elapsed_days,
    scheduled_days = p_scheduled_days,
    learning_step  = p_learning_step,
    reps           = reps + 1,
    lapses         = lapses + case when p_rating = 1 and v_card.state = 'review' then 1 else 0 end,
    last_review_at = now()
  where id = v_card.id
  returning * into v_card;

  insert into public.daily_activity (user_id, language_code, activity_date, reviews_done, new_cards)
  values (
    v_card.user_id, v_card.language_code,
    (now() at time zone coalesce((select timezone from public.profiles where id = v_card.user_id), 'UTC'))::date,
    1, case when v_was_new then 1 else 0 end)
  on conflict (user_id, language_code, activity_date) do update
    set reviews_done = public.daily_activity.reviews_done + 1,
        new_cards    = public.daily_activity.new_cards + excluded.new_cards;

  return v_card;
end;
$$;

-- -----------------------------------------------------------------------------
-- Sesión de repaso: vencidas primero (las más atrasadas en proporción a su
-- intervalo), luego nuevas respetando el cupo diario.
-- -----------------------------------------------------------------------------
create or replace function public.get_review_queue(p_language text, p_limit integer default 50)
returns table (
  card_id        uuid,
  card_type      public.card_type,
  state          public.srs_state,
  due            timestamptz,
  last_review_at timestamptz,
  sense_id       uuid,
  lexeme_id      uuid,
  lemma          text,
  definition     text,
  cefr_level     public.cefr_level
)
language sql
stable
security invoker
set search_path = ''
as $$
  with params as (
    select coalesce(
      (select new_cards_per_day from public.srs_parameters where user_id = auth.uid() and language_code = p_language), 20
    ) as new_per_day
  ),
  introduced_today as (            -- tarjetas nuevas ya estudiadas hoy (día local del usuario)
    select coalesce(sum(d.new_cards), 0) as n
    from public.daily_activity d
    where d.user_id = auth.uid() and d.language_code = p_language
      and d.activity_date = (now() at time zone coalesce(
            (select timezone from public.profiles where id = auth.uid()), 'UTC'))::date
  ),
  due_cards as (
    select c.*, 0 as bucket,
           extract(epoch from (now() - c.due)) / greatest(c.scheduled_days, 1) as overdue_ratio
    from public.srs_cards c
    where c.user_id = auth.uid() and c.language_code = p_language
      and not c.suspended and c.state <> 'new' and c.due <= now()
      and (c.buried_until is null or c.buried_until <= now())
  ),
  new_cards as (
    select c.*, 1 as bucket, 0::numeric as overdue_ratio
    from public.srs_cards c
    where c.user_id = auth.uid() and c.language_code = p_language
      and not c.suspended and c.state = 'new'
    order by c.created_at
    limit greatest((select new_per_day from params) - (select n from introduced_today), 0)
  )
  select q.id, q.card_type, q.state, q.due, q.last_review_at, s.id, l.id, l.lemma, s.definition,
         coalesce(s.cefr_level, l.cefr_level)
  from (select * from due_cards union all select * from new_cards) q
  join public.lexeme_senses s on s.id = q.sense_id
  join public.lexemes l on l.id = s.lexeme_id
  order by q.bucket, q.overdue_ratio desc, q.due
  limit p_limit;
$$;
