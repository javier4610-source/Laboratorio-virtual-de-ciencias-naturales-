-- =============================================================================
-- Corrección de search_lexicon (migración 0008).
--
-- `select distinct on (id) … order by id, score desc limit n` ordenaba por el uuid:
-- con un banco real (miles de unidades) el límite se quedaba con resultados
-- arbitrarios («etre» no devolvía «être»). Ahora: se deduplica por unidad y después
-- se ordena por relevancia (puntuación, coincidencia exacta, nivel y frecuencia).
-- Además, la coincidencia exacta de pinyin sin espacios ni tonos («nihao») puntúa 1.
-- =============================================================================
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
    select l.id, l.lemma, l.pos, l.cefr_level, l.frequency_rank, 'lemma'::text as matched_on,
           case when l.search_key = q.k or l.lemma = p_query or l.lemma_traditional = p_query then 1::real
                else extensions.similarity(l.search_key, q.k) end as score
    from public.lexemes l, q
    where l.language_code = p_language and l.status = 'published'
      and (l.search_key operator(extensions.%) q.k or l.lemma = p_query or l.lemma_traditional = p_query)
    union all
    select l.id, l.lemma, l.pos, l.cefr_level, l.frequency_rank, 'pinyin',
           case when replace(p.pinyin_plain, ' ', '') = q.py then 1::real
                else extensions.similarity(replace(p.pinyin_plain, ' ', ''), q.py) end
    from public.lexeme_pronunciations p
    join public.lexemes l on l.id = p.lexeme_id, q
    where p_language = 'zh' and l.status = 'published'
      and replace(p.pinyin_plain, ' ', '') operator(extensions.%) q.py
    union all
    select l.id, l.lemma, l.pos, l.cefr_level, l.frequency_rank, 'translation',
           extensions.similarity(public.search_key(t.translation), q.k)
    from public.sense_translations t
    join public.lexeme_senses s on s.id = t.sense_id
    join public.lexemes l on l.id = s.lexeme_id, q
    where l.language_code = p_language and l.status = 'published'
      and public.search_key(t.translation) = q.k
  ),
  best as (
    select distinct on (id) id, lemma, pos, cefr_level, frequency_rank, matched_on, score
    from hits
    order by id, score desc
  )
  select id, lemma, pos, cefr_level, matched_on, score
  from best
  order by score desc, cefr_level, frequency_rank nulls last, lemma
  limit least(p_limit, 100);
$$;
