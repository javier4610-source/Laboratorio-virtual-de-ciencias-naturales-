-- Prueba de las funciones del entrenador de vocabulario (migración 0011) con RLS activo.
-- Se ejecuta tras validar.sh sobre la misma base:  ./probar_entrenador.sh
\set ON_ERROR_STOP on

-- ---------------------------------------------------------------------------
-- Datos: un estudiante nuevo y un pequeño banco publicado (más un borrador).
-- ---------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('33333333-3333-3333-3333-333333333333', 'entrenador@example.test'),
  ('44444444-4444-4444-4444-444444444444', 'otra@example.test');

create temp table banco (lemma text primary key, sense uuid);
grant all on banco to authenticated;

do $$
declare
  v_lex uuid; v_sense uuid;
  r record;
begin
  for r in select * from (values
      ('fr', 'manger',      'verb', 'A1', 2,   'published', 'mɑ̃.ʒe',  null::text,  null::smallint[]),
      ('fr', 'chat',        'noun', 'A1', 5,   'published', 'ʃa',      null,        null),
      ('fr', 'pomme',       'noun', 'A2', 900, 'published', 'pɔm',     null,        null),
      ('fr', 'fromage',     'noun', 'A2', 1000,'published', 'fʁɔ.maʒ', null,        null),
      ('fr', 'sérendipité', 'noun', 'C2', 40000,'published','se.ʁɑ̃.di.pi.te', null, null),
      ('fr', 'brouillon',   'noun', 'A1', 1,   'draft',     'bʁu.jɔ̃', null,        null),
      ('zh', '水',          'noun', 'A1', 3,   'published', null,      'shui3',     '{3}')
    ) as t(lang, lemma, pos, lvl, rank, status, ipa, pinyin, tones)
  loop
    insert into public.lexemes (language_code, lemma, pos, cefr_level, frequency_rank, status, source)
    values (r.lang, r.lemma, r.pos::public.part_of_speech, r.lvl::public.cefr_level, r.rank,
            r.status::public.content_status, 'prueba_entrenador')
    returning id into v_lex;
    insert into public.lexeme_pronunciations (lexeme_id, variant, is_primary, ipa, pinyin_numeric, pinyin_marked, tones)
    values (v_lex, case r.lang when 'zh' then 'zh-CN' else 'fr-FR' end, true, r.ipa, r.pinyin,
            case when r.pinyin is not null then 'shuǐ' end, r.tones);
    insert into public.lexeme_senses (lexeme_id, definition) values (v_lex, 'déf. ' || r.lemma) returning id into v_sense;
    insert into public.sense_translations (sense_id, language_code, translation, rank) values
      (v_sense, 'es', 'es:' || r.lemma, 1), (v_sense, 'es', 'es2:' || r.lemma, 2), (v_sense, 'en', 'en:' || r.lemma, 1);
    insert into banco values (r.lemma, v_sense);
  end loop;

  -- «manger» tiene un ejemplo con la forma conjugada (el hueco se resuelve por tokens).
  insert into public.lexeme_examples (sense_id, text, phonetic, translations, tokens, cefr_level, status)
  select sense, 'Nous mangeons à midi.', 'nu mɑ̃.ʒɔ̃ a mi.di', '{"es": "Comemos a mediodía.", "en": "We eat at noon."}',
         '[{"surface": "Nous", "lemma": "nous"}, {"surface": "mangeons", "lemma": "manger"}]', 'A1', 'published'
  from banco where lemma = 'manger';
  -- «chat» solo tiene un ejemplo en borrador: no cuenta.
  insert into public.lexeme_examples (sense_id, text, translations, cefr_level, status)
  select sense, 'Le chat dort.', '{}', 'A1', 'draft' from banco where lemma = 'chat';
end $$;

-- ---------------------------------------------------------------------------
-- Como el estudiante (rol authenticated, RLS activo)
-- ---------------------------------------------------------------------------
set role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);

do $$
declare
  v_n integer;
  v_lemmas text[];
  v_card jsonb;
  v_id uuid;
  v_row public.srs_cards;
  v_stats jsonb;
begin
  -- 1. Alta desde el banco: solo publicado, ≤ A1, ordenado por frecuencia.
  v_n := public.srs_add_from_bank('fr', 'A1', 10);
  select array_agg(l.lemma order by l.frequency_rank) into v_lemmas
  from public.srs_cards c join public.lexeme_senses s on s.id = c.sense_id join public.lexemes l on l.id = s.lexeme_id
  where c.user_id = auth.uid() and l.source = 'prueba_entrenador';
  if v_lemmas is distinct from array['manger', 'chat'] then
    raise exception 'Alta desde el banco incorrecta: %', v_lemmas;
  end if;
  if exists (select 1 from public.srs_cards where user_id = auth.uid() and card_type <> 'recognition') then
    raise exception 'Solo debía crearse la tarjeta de reconocimiento';
  end if;
  -- Idempotente: repetir no duplica.
  perform public.srs_add_from_bank('fr', 'A1', 10);
  if (select count(*) from public.srs_cards where user_id = auth.uid()) <> v_n then
    raise exception 'srs_add_from_bank no es idempotente';
  end if;
  -- Con p_count = 1 respeta el límite (A2 añade solo «pomme», la siguiente).
  if public.srs_add_from_bank('fr', 'A2', 1) <> 1 then raise exception 'Límite p_count ignorado'; end if;

  -- 2. Detalle: traducciones por rango en el idioma pedido, ejemplo con tokens.
  select c.id into v_id from public.srs_cards c join banco b on b.sense = c.sense_id where b.lemma = 'manger';
  select d.card into v_card from public.srs_card_details(array[v_id], 'es') d;
  if v_card ->> 'lemma' <> 'manger' or v_card -> 'translations' <> '["es:manger", "es2:manger"]'::jsonb
     or v_card #>> '{example,translation}' <> 'Comemos a mediodía.' or v_card ->> 'ipa' <> 'mɑ̃.ʒe'
     or jsonb_array_length(v_card #> '{example,tokens}') <> 2 then
    raise exception 'Detalle incorrecto: %', v_card;
  end if;
  select d.card into v_card from public.srs_card_details(array[v_id], 'pt') d;   -- sin portugués → español
  if v_card -> 'translations' <> '["es:manger", "es2:manger"]'::jsonb then
    raise exception 'Reserva de idioma incorrecta: %', v_card -> 'translations';
  end if;

  -- 3. Sin graduar no se desbloquea nada.
  if public.srs_unlock_siblings((select sense from banco where lemma = 'manger')) <> 0 then
    raise exception 'Desbloqueo prematuro';
  end if;

  -- 4. Repaso «Fácil» (lo calcula ts-fsrs en el servidor; aquí, valores plausibles) y desbloqueo.
  v_row := public.apply_srs_review(v_id, 4::smallint, null, 'review', now() + interval '8 days',
                                   8.3, 3.2, 0, 8, 0::smallint, 4200);
  if v_row.state <> 'review' or v_row.reps <> 1 then raise exception 'apply_srs_review falló: %', v_row; end if;
  if public.srs_unlock_siblings((select sense from banco where lemma = 'manger')) <> 3 then
    raise exception 'manger: se esperaban recall, listening y cloze';
  end if;
  if public.srs_unlock_siblings((select sense from banco where lemma = 'manger')) <> 0 then
    raise exception 'El desbloqueo no es idempotente';
  end if;

  select c.id into v_id from public.srs_cards c join banco b on b.sense = c.sense_id where b.lemma = 'chat';
  perform public.apply_srs_review(v_id, 3::smallint, null, 'review', now() + interval '2 days', 2.3, 5.1, 0, 2, 0::smallint);
  if public.srs_unlock_siblings((select sense from banco where lemma = 'chat')) <> 2 then
    raise exception 'chat: sin ejemplo publicado, solo recall y listening';
  end if;

  -- 5. Estadísticas: 2 repasos hoy (2 nuevas introducidas), nada vencido.
  v_stats := public.srs_deck_stats('fr');
  if (v_stats ->> 'reviews_today')::int <> 2 or (v_stats ->> 'due')::int <> 0
     or (v_stats ->> 'total')::int <> (select count(*) from public.srs_cards where user_id = auth.uid() and language_code = 'fr')
     or (v_stats ->> 'fresh')::int <> least((v_stats ->> 'new_available')::int, 18)
     or (v_stats ->> 'allowance')::int <> 18 then
    raise exception 'Estadísticas incorrectas: %', v_stats;
  end if;

  -- 6. Alta por lema (aula): insensible a mayúsculas, sin duplicar; borradores no.
  if public.srs_add_lemma('fr', 'Fromage') is distinct from (select sense from banco where lemma = 'fromage') then
    raise exception 'srs_add_lemma no encontró «Fromage»';
  end if;
  if public.srs_add_lemma('fr', 'pomme') is distinct from (select sense from banco where lemma = 'pomme') then
    raise exception 'srs_add_lemma no encontró «pomme»';
  end if;
  if public.srs_add_lemma('fr', 'brouillon') is not null then raise exception 'Se añadió un borrador'; end if;
  if (select count(*) from public.srs_cards c join banco b on b.sense = c.sense_id where b.lemma = 'pomme') <> 1 then
    raise exception 'srs_add_lemma duplicó la tarjeta';
  end if;

  -- 7. Chino: la tarjeta de tonos aparece al graduarse.
  perform public.srs_add_lemma('zh', '水');
  select c.id into v_id from public.srs_cards c join banco b on b.sense = c.sense_id where b.lemma = '水';
  perform public.apply_srs_review(v_id, 4::smallint, null, 'review', now() + interval '8 days', 8.3, 3.2, 0, 8, 0::smallint);
  if public.srs_unlock_siblings((select sense from banco where lemma = '水')) <> 3 then
    raise exception '水: se esperaban recall, listening y tone';
  end if;
  if not exists (select 1 from public.srs_cards c join banco b on b.sense = c.sense_id where b.lemma = '水' and c.card_type = 'tone') then
    raise exception 'Falta la tarjeta de tonos';
  end if;
  select d.card into v_card from public.srs_card_details(array[v_id], 'en') d;
  if v_card -> 'translations' <> '["en:水"]'::jsonb or v_card -> 'tones' <> '[3]'::jsonb then
    raise exception 'Detalle zh incorrecto: %', v_card;
  end if;

  -- 8. En la cola, las palabras añadidas desde el aula van antes que las del banco.
  if (select q.lemma from public.get_review_queue('fr', 50) q where q.state = 'new' limit 1) <> 'fromage' then
    raise exception 'La palabra del aula no encabeza las nuevas: %',
      (select array_agg(q.lemma) from public.get_review_queue('fr', 50) q);
  end if;

  -- 9. La memoria no se puede tocar directamente (solo con apply_srs_review).
  begin
    update public.srs_cards set stability = 999 where id = v_id;
    raise exception 'UPDATE directo de stability permitido';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Otra persona no ve ni toca las tarjetas ajenas.
select set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false);
do $$
begin
  if exists (select 1 from public.srs_card_details(
       (select array_agg(id) from public.srs_cards), 'es')) then
    raise exception 'Fuga de tarjetas ajenas';
  end if;
  if (select count(*) from public.srs_cards) <> 0 then raise exception 'RLS de srs_cards'; end if;
  if public.srs_unlock_siblings((select sense from banco where lemma = 'manger')) <> 0 then
    raise exception 'Desbloqueo sobre tarjetas ajenas';
  end if;
end $$;

-- Anónimo: sin permiso de ejecución.
reset role;
set role anon;
do $$
begin
  perform public.srs_add_from_bank('fr', 'A1', 5);
  raise exception 'anon pudo ejecutar srs_add_from_bank';
exception when insufficient_privilege then null;
end $$;
reset role;

select '✔ Entrenador de vocabulario: funciones SQL verificadas' as resultado;
