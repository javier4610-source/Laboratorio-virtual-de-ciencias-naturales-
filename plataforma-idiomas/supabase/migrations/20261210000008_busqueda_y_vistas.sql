-- =============================================================================
-- 0008 · Búsqueda (semántica, difusa, por pinyin), control de nivel léxico,
--        vistas de métricas de retención y perfil de errores
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Búsqueda semántica: «palabras para hablar de sentirse cansado», limitada a
-- lo que el estudiante puede manejar (p_max_level).
-- -----------------------------------------------------------------------------
create or replace function public.match_senses(
  p_query_embedding extensions.vector(1536),
  p_language        text,
  p_max_level       public.cefr_level default 'C2',
  p_count           integer default 20,
  p_min_similarity  double precision default 0.30
)
returns table (sense_id uuid, lexeme_id uuid, lemma text, definition text,
               cefr_level public.cefr_level, similarity double precision)
language sql
stable
security invoker
set search_path = ''
as $$
  select s.id, l.id, l.lemma, s.definition, coalesce(s.cefr_level, l.cefr_level),
         1 - (s.embedding operator(extensions.<=>) p_query_embedding)
  from public.lexeme_senses s
  join public.lexemes l on l.id = s.lexeme_id
  where l.language_code = p_language
    and l.status = 'published'
    and coalesce(s.cefr_level, l.cefr_level) <= p_max_level
    and s.embedding is not null
    and 1 - (s.embedding operator(extensions.<=>) p_query_embedding) >= p_min_similarity
  order by s.embedding operator(extensions.<=>) p_query_embedding
  limit least(p_count, 100);
$$;

-- -----------------------------------------------------------------------------
-- Búsqueda léxica tolerante: lema sin acentos, forma tradicional, pinyin sin
-- tonos ('nihao' → 你好) o traducción.
-- -----------------------------------------------------------------------------
create or replace function public.search_lexicon(p_language text, p_query text, p_limit integer default 20)
returns table (lexeme_id uuid, lemma text, pos public.part_of_speech,
               cefr_level public.cefr_level, matched_on text, score real)
language sql
stable
security invoker
set search_path = ''
as $$
  with q as (select public.search_key(p_query) as k,
                    regexp_replace(lower(p_query), '[0-9\s]', '', 'g') as py),
  hits as (
    select l.id, l.lemma, l.pos, l.cefr_level, 'lemma'::text as matched_on,
           extensions.similarity(l.search_key, q.k) as score
    from public.lexemes l, q
    where l.language_code = p_language and l.status = 'published'
      and (l.search_key operator(extensions.%) q.k or l.lemma = p_query or l.lemma_traditional = p_query)
    union all
    select l.id, l.lemma, l.pos, l.cefr_level, 'pinyin',
           extensions.similarity(replace(p.pinyin_plain, ' ', ''), q.py)
    from public.lexeme_pronunciations p
    join public.lexemes l on l.id = p.lexeme_id, q
    where p_language = 'zh' and l.status = 'published'
      and replace(p.pinyin_plain, ' ', '') operator(extensions.%) q.py
    union all
    select l.id, l.lemma, l.pos, l.cefr_level, 'translation',
           extensions.similarity(public.search_key(t.translation), q.k)
    from public.sense_translations t
    join public.lexeme_senses s on s.id = t.sense_id
    join public.lexemes l on l.id = s.lexeme_id, q
    where l.language_code = p_language and l.status = 'published'
      and public.search_key(t.translation) = q.k
  )
  select distinct on (id) id, lemma, pos, cefr_level, matched_on, score
  from hits
  order by id, score desc
  limit p_limit;
$$;

-- -----------------------------------------------------------------------------
-- Control de nivel: dado un conjunto de lemas que el tutor usó, devuelve los
-- que superan el nivel del estudiante (o no están en el banco). El servidor lo
-- usa para verificar «level_fit» en vez de confiar solo en el modelo.
-- -----------------------------------------------------------------------------
create or replace function public.lemmas_above_level(p_language text, p_level public.cefr_level, p_lemmas text[])
returns table (lemma text, lexicon_level public.cefr_level, in_lexicon boolean)
language sql
stable
security invoker
set search_path = ''
as $$
  select x.lemma, min(l.cefr_level), bool_or(l.id is not null)
  from unnest(p_lemmas) as x(lemma)
  left join public.lexemes l
    on l.language_code = p_language and l.status = 'published'
   and (l.lemma = x.lemma or l.lemma_traditional = x.lemma or l.search_key = public.search_key(x.lemma))
  group by x.lemma
  having min(l.cefr_level) > p_level or bool_or(l.id is not null) is not true;
$$;

-- -----------------------------------------------------------------------------
-- Vistas (security_invoker: respetan la RLS de quien consulta)
-- -----------------------------------------------------------------------------

-- Retención real (proporción de repasos en estado 'review' no fallados), 30 días.
create view public.v_retention_30d with (security_invoker = true) as
select c.user_id,
       c.language_code,
       count(*)                                                         as reviews,
       count(*) filter (where r.state_before = 'review')                as mature_reviews,
       round(avg((r.rating > 1)::int) filter (where r.state_before = 'review') * 100, 1) as true_retention_pct,
       round(avg(r.review_duration_ms) / 1000.0, 1)                     as avg_seconds_per_card
from public.srs_review_logs r
join public.srs_cards c on c.id = r.card_id
where r.reviewed_at >= now() - interval '30 days'
group by c.user_id, c.language_code;

-- Tamaño del vocabulario consolidado por nivel (estabilidad ≥ 21 días = «maduro»).
create view public.v_vocabulary_by_level with (security_invoker = true) as
select c.user_id,
       c.language_code,
       coalesce(s.cefr_level, l.cefr_level)                              as level,
       count(distinct s.id) filter (where c.stability >= 21)            as mature_senses,
       count(distinct s.id) filter (where c.state in ('learning', 'relearning') or c.stability < 21) as learning_senses,
       spec.new_lexemes_in_level                                        as level_target
from public.srs_cards c
join public.lexeme_senses s on s.id = c.sense_id
join public.lexemes l on l.id = s.lexeme_id
join public.cefr_level_specs spec on spec.language_code = c.language_code
                                  and spec.level = coalesce(s.cefr_level, l.cefr_level)
group by c.user_id, c.language_code, coalesce(s.cefr_level, l.cefr_level), spec.new_lexemes_in_level;

-- Perfil de errores recurrentes (entra en el prompt del tutor como contexto).
create view public.v_error_profile with (security_invoker = true) as
select e.user_id,
       e.language_code,
       e.category,
       e.rule_code,
       count(*)                                                    as occurrences,
       count(*) filter (where e.resolved)                          as resolved_on_retry,
       round(avg(e.resolved::int) * 100, 0)                        as resolution_rate_pct,
       max(e.created_at)                                           as last_seen,
       (array_agg(e.fragment || ' → ' || coalesce(e.correction, '?') order by e.created_at desc))[1:3] as recent_examples
from public.learner_errors e
where e.created_at >= now() - interval '60 days'
group by e.user_id, e.language_code, e.category, e.rule_code;

-- Verificación pública de certificados (sin exponer la tabla).
create or replace function public.verify_certificate(p_code text)
returns table (display_name text, language text, level public.cefr_level, issued_at timestamptz, valid boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.display_name, lg.name_en, c.level, c.issued_at, c.revoked_at is null
  from public.certificates c
  join public.profiles p on p.id = c.user_id
  join public.languages lg on lg.code = c.language_code
  where c.verification_code = upper(p_code);
$$;

grant execute on function public.verify_certificate to anon, authenticated;
