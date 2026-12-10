-- =============================================================================
-- Entrenador de vocabulario (FSRS): alta de tarjetas desde el banco léxico,
-- desbloqueo progresivo, detalle para la interfaz y estadísticas del mazo.
--
-- Todas las funciones son SECURITY INVOKER: se ejecutan con la sesión del usuario y
-- respetan RLS (solo léxico publicado; solo sus propias tarjetas). El estado de
-- memoria sigue cambiando únicamente con apply_srs_review() (0005).
-- =============================================================================

-- Nuevo origen: tarjetas creadas automáticamente desde el banco de la fase 4.
alter table public.srs_cards drop constraint if exists srs_cards_origin_check;
alter table public.srs_cards add constraint srs_cards_origin_check
  check (origin in ('lesson', 'tutor', 'roleplay', 'reading', 'manual', 'placement', 'vocabulary_bank'));

-- ¿Tiene la acepción un ejemplo publicado que contenga la palabra (para la tarjeta de huecos)?
-- Misma regla que clozeTarget() en src/lib/srs/content.ts.
create or replace function public.srs_has_cloze_example(p_sense_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1
    from public.lexeme_examples e
    join public.lexeme_senses s on s.id = e.sense_id
    join public.lexemes l on l.id = s.lexeme_id
    where e.sense_id = p_sense_id and e.status = 'published'
      and (strpos(lower(e.text), lower(l.lemma)) > 0
           or (l.lemma_traditional is not null and strpos(e.text, l.lemma_traditional) > 0)
           or coalesce(e.tokens, '[]'::jsonb) @> jsonb_build_array(jsonb_build_object('lemma', l.lemma)))
  );
$$;

-- -----------------------------------------------------------------------------
-- Alta automática: las siguientes `p_count` acepciones principales publicadas hasta
-- `p_max_level`, de la más básica y frecuente a la menos, que el usuario aún no tenga.
-- Cada palabra entra con una tarjeta de reconocimiento.
-- -----------------------------------------------------------------------------
create or replace function public.srs_add_from_bank(
  p_language  text,
  p_max_level public.cefr_level,
  p_count     integer default 20
)
returns integer
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_inserted integer;
begin
  if auth.uid() is null then
    raise exception 'Se requiere sesión' using errcode = '42501';
  end if;
  insert into public.srs_cards (user_id, sense_id, language_code, card_type, origin)
  select auth.uid(), s.id, l.language_code, 'recognition', 'vocabulary_bank'
  from public.lexeme_senses s
  join public.lexemes l on l.id = s.lexeme_id
  where l.language_code = p_language
    and l.status = 'published'
    and s.sense_index = 1
    and coalesce(s.cefr_level, l.cefr_level) <= p_max_level
    and not exists (select 1 from public.srs_cards c where c.user_id = auth.uid() and c.sense_id = s.id)
  order by coalesce(s.cefr_level, l.cefr_level), l.frequency_rank nulls last, l.lemma
  limit least(greatest(p_count, 0), 200)
  on conflict (user_id, sense_id, card_type) do nothing;
  get diagnostics v_inserted = row_count;
  return v_inserted;
end;
$$;

-- -----------------------------------------------------------------------------
-- Alta de una palabra concreta (p. ej. el vocabulario destacado por Lía en el aula).
-- Devuelve la acepción, o null si la palabra no está publicada en el banco.
-- -----------------------------------------------------------------------------
create or replace function public.srs_add_lemma(
  p_language text,
  p_lemma    text,
  p_origin   text default 'tutor'
)
returns uuid
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_sense uuid;
begin
  if auth.uid() is null then
    raise exception 'Se requiere sesión' using errcode = '42501';
  end if;
  select s.id into v_sense
  from public.lexemes l
  join public.lexeme_senses s on s.lexeme_id = l.id and s.sense_index = 1
  where l.language_code = p_language and l.status = 'published'
    and (l.lemma = p_lemma or l.lemma_traditional = p_lemma or l.search_key = public.search_key(p_lemma))
  order by (l.lemma = p_lemma) desc, l.frequency_rank nulls last, l.homograph_index
  limit 1;
  if v_sense is null then
    return null;
  end if;
  insert into public.srs_cards (user_id, sense_id, language_code, card_type, origin)
  values (auth.uid(), v_sense, p_language, 'recognition', p_origin)
  on conflict (user_id, sense_id, card_type) do nothing;
  return v_sense;
end;
$$;

-- -----------------------------------------------------------------------------
-- Progresión receptiva → productiva: cuando la tarjeta de reconocimiento se gradúa,
-- se crean las de escritura y escucha, la de huecos (si hay ejemplo) y la de tonos (zh).
-- Misma regla que siblingTypes() en src/lib/srs/types.ts.
-- -----------------------------------------------------------------------------
create or replace function public.srs_unlock_siblings(p_sense_id uuid)
returns integer
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_language text;
  v_has_tones boolean;
  v_inserted integer;
begin
  select c.language_code into v_language
  from public.srs_cards c
  where c.user_id = auth.uid() and c.sense_id = p_sense_id
    and c.card_type = 'recognition' and c.state = 'review';
  if v_language is null then
    return 0;   -- sin reconocimiento graduado no se desbloquea nada
  end if;

  select exists (
    select 1 from public.lexeme_senses s
    join public.lexeme_pronunciations p on p.lexeme_id = s.lexeme_id and p.is_primary
    where s.id = p_sense_id and coalesce(cardinality(p.tones), 0) > 0
  ) into v_has_tones;

  insert into public.srs_cards (user_id, sense_id, language_code, card_type, origin)
  select auth.uid(), p_sense_id, v_language, t.card_type, 'vocabulary_bank'
  from (values ('recall'::public.card_type), ('listening'), ('cloze'), ('tone')) as t (card_type)
  where t.card_type in ('recall', 'listening')
     or (t.card_type = 'cloze' and public.srs_has_cloze_example(p_sense_id))
     or (t.card_type = 'tone' and v_language = 'zh' and v_has_tones)
  on conflict (user_id, sense_id, card_type) do nothing;
  get diagnostics v_inserted = row_count;
  return v_inserted;
end;
$$;

-- -----------------------------------------------------------------------------
-- Detalle de las tarjetas para la interfaz, en una sola consulta: estado FSRS,
-- palabra, pronunciación principal, traducciones en el idioma de explicación
-- (con español e inglés de reserva) y el primer ejemplo publicado.
-- -----------------------------------------------------------------------------
create or replace function public.srs_card_details(p_card_ids uuid[], p_explain text default 'es')
returns table (card jsonb)
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id, 'card_type', c.card_type, 'state', c.state, 'due', c.due,
    'stability', c.stability, 'difficulty', c.difficulty,
    'elapsed_days', c.elapsed_days, 'scheduled_days', c.scheduled_days,
    'learning_step', c.learning_step, 'reps', c.reps, 'lapses', c.lapses,
    'last_review_at', c.last_review_at,
    'sense_id', s.id, 'language_code', l.language_code,
    'lemma', l.lemma, 'lemma_traditional', l.lemma_traditional,
    'pos', l.pos, 'gender', l.gender,
    'cefr_level', coalesce(s.cefr_level, l.cefr_level),
    'definition', s.definition,
    'ipa', p.ipa, 'pinyin_numeric', p.pinyin_numeric, 'pinyin_marked', p.pinyin_marked, 'tones', p.tones,
    'translations', tr.list,
    'example', ex.obj
  )
  from unnest(p_card_ids) with ordinality as ids (id, ord)
  join public.srs_cards c on c.id = ids.id and c.user_id = auth.uid()
  join public.lexeme_senses s on s.id = c.sense_id
  join public.lexemes l on l.id = s.lexeme_id
  left join lateral (
    select pr.* from public.lexeme_pronunciations pr
    where pr.lexeme_id = l.id
    order by pr.is_primary desc, pr.variant
    limit 1
  ) p on true
  left join lateral (
    select jsonb_agg(t.translation order by t.rank) as list
    from public.sense_translations t
    where t.sense_id = s.id
      and t.language_code = (
        select t2.language_code from public.sense_translations t2
        where t2.sense_id = s.id and t2.language_code in (p_explain, 'es', 'en')
        order by t2.language_code = p_explain desc, t2.language_code = 'es' desc
        limit 1)
  ) tr on true
  left join lateral (
    select jsonb_build_object(
      'text', e.text, 'phonetic', e.phonetic,
      'translation', coalesce(e.translations ->> p_explain, e.translations ->> 'es', e.translations ->> 'en'),
      'tokens', e.tokens) as obj
    from public.lexeme_examples e
    where e.sense_id = s.id and e.status = 'published'
    order by e.cefr_level, length(e.text)
    limit 1
  ) ex on true
  order by ids.ord;
$$;

-- -----------------------------------------------------------------------------
-- Cifras del mazo para la portada del entrenador.
-- -----------------------------------------------------------------------------
create or replace function public.srs_deck_stats(p_language text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with today as (
    select (now() at time zone coalesce(
             (select timezone from public.profiles where id = auth.uid()), 'UTC'))::date as d
  ),
  activity as (
    select coalesce(sum(a.reviews_done), 0) as reviews, coalesce(sum(a.new_cards), 0) as fresh
    from public.daily_activity a, today
    where a.user_id = auth.uid() and a.language_code = p_language and a.activity_date = today.d
  ),
  params as (
    select coalesce((select new_cards_per_day from public.srs_parameters
                     where user_id = auth.uid() and language_code = p_language), 20) as per_day
  ),
  cards as (
    select * from public.srs_cards
    where user_id = auth.uid() and language_code = p_language and not suspended
  )
  select jsonb_build_object(
    'due', (select count(*) from cards where state <> 'new' and due <= now()
              and (buried_until is null or buried_until <= now())),
    'fresh', least((select count(*) from cards where state = 'new'),
                   greatest((select per_day from params) - (select fresh from activity), 0)),
    'learning', (select count(*) from cards where state in ('learning', 'relearning')),
    'mature', (select count(*) from cards where state = 'review' and scheduled_days >= 21),
    'total', (select count(*) from cards),
    'reviews_today', (select reviews from activity),
    'new_available', (select count(*) from cards where state = 'new'),
    'allowance', greatest((select per_day from params) - (select fresh from activity), 0),
    'per_day', (select per_day from params)
  );
$$;

-- -----------------------------------------------------------------------------
-- Cola de repaso (redefinida de 0005): entre las nuevas, primero las palabras que el
-- estudiante añadió desde el aula (origin = 'tutor'). Igual que el almacén local.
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
    order by (c.origin = 'tutor') desc, c.created_at   -- las elegidas en el aula, primero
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

revoke execute on function public.srs_add_from_bank(text, public.cefr_level, integer) from public, anon;
revoke execute on function public.srs_add_lemma(text, text, text) from public, anon;
revoke execute on function public.srs_unlock_siblings(uuid) from public, anon;
revoke execute on function public.srs_card_details(uuid[], text) from public, anon;
revoke execute on function public.srs_deck_stats(text) from public, anon;
revoke execute on function public.srs_has_cloze_example(uuid) from public, anon;
grant execute on function public.srs_add_from_bank(text, public.cefr_level, integer) to authenticated;
grant execute on function public.srs_add_lemma(text, text, text) to authenticated;
grant execute on function public.srs_unlock_siblings(uuid) to authenticated;
grant execute on function public.srs_card_details(uuid[], text) to authenticated;
grant execute on function public.srs_deck_stats(text) to authenticated;
grant execute on function public.srs_has_cloze_example(uuid) to authenticated;
