-- Prueba de humo: datos mínimos + flujo SRS + aislamiento por RLS.
\set ON_ERROR_STOP on
grant usage on schema extensions to anon, authenticated, service_role;

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'luis@example.com');

-- Léxico de muestra (francés y chino)
with l as (
  insert into public.lexemes (language_code, lemma, pos, cefr_level, frequency_rank, gender, status, morphology)
  values ('fr', 'boulangerie', 'noun', 'A1', 2140, 'feminine', 'published', '{"plural":"boulangeries"}')
  returning id
), p as (
  insert into public.lexeme_pronunciations (lexeme_id, variant, is_primary, ipa, syllables, stressed_syllable)
  select id, 'fr-FR', true, 'bu.lɑ̃ʒ.ʁi', '{bou,lan,ge,rie}', 4 from l
), s as (
  insert into public.lexeme_senses (lexeme_id, definition) select id, 'Magasin où l''on vend du pain.' from l returning id
)
insert into public.sense_translations (sense_id, language_code, translation) select id, 'es', 'panadería' from s;

with l as (
  insert into public.lexemes (language_code, lemma, lemma_traditional, pos, cefr_level, frequency_rank, hsk_level, status)
  values ('zh', '你好', '你好', 'phrase', 'A0', 120, 1, 'published') returning id
), p as (
  insert into public.lexeme_pronunciations (lexeme_id, variant, is_primary, pinyin_marked, pinyin_numeric, tones, sandhi_tones)
  select id, 'zh-CN', true, 'nǐ hǎo', 'ni3 hao3', '{3,3}', '{2,3}' from l
), h as (
  insert into public.hanzi (character, radical, radical_number, stroke_count, decomposition_ids, formation_type)
  values ('你', '亻', 9, 7, '⿰亻尔', 'phono_semantic'), ('好', '女', 38, 6, '⿰女子', 'compound_ideographic')
)
insert into public.lexeme_senses (lexeme_id, definition) select id, '见面时的问候语' from l;

insert into public.lexeme_characters (lexeme_id, position, character, pinyin)
select id, v.pos, v.ch, v.py from public.lexemes, (values (1,'你','nǐ'),(2,'好','hǎo')) v(pos,ch,py) where lemma = '你好';

-- Restricción: tonos y sílabas deben coincidir (debe FALLAR)
do $$ begin
  insert into public.lexeme_pronunciations (lexeme_id, variant, pinyin_numeric, tones)
  select id, 'zh-TW', 'ni3 hao3', '{3}' from public.lexemes where lemma = '你好';
  raise exception 'ERROR: se aceptó un número de tonos incorrecto';
exception when check_violation then raise notice 'OK: tonos inconsistentes rechazados';
end $$;

-- Restricción: búsqueda sin acentos y por pinyin
select 'busqueda lemma' as caso, * from public.search_lexicon('fr', 'BOULANGERIE');
select 'busqueda pinyin' as caso, * from public.search_lexicon('zh', 'nihao');

-- ---- Como Ana (authenticated) ----
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

select 'perfil creado por trigger' as caso, display_name, native_language from public.profiles;
insert into public.enrollments (user_id, language_code, target_variant) values (auth.uid(), 'fr', 'fr-FR');

-- Variante no soportada (debe FALLAR)
do $$ begin
  insert into public.enrollments (user_id, language_code, target_variant) values (auth.uid(), 'zh', 'fr-FR');
  raise exception 'ERROR: variante inválida aceptada';
exception when raise_exception then raise notice 'OK: variante inválida rechazada';
end $$;

-- No puede subirse el nivel a sí misma (privilegio por columna)
do $$ begin
  update public.enrollments set current_level = 'C2';
  raise exception 'ERROR: el usuario pudo cambiar su nivel';
exception when insufficient_privilege then raise notice 'OK: current_level protegido';
end $$;

insert into public.srs_cards (user_id, sense_id, language_code, card_type)
select auth.uid(), s.id, 'fr', 'recognition' from public.lexeme_senses s
join public.lexemes l on l.id = s.lexeme_id where l.lemma = 'boulangerie';

select 'cola de repaso' as caso, lemma, state, card_type from public.get_review_queue('fr');

select 'repaso aplicado' as caso, state, reps, round(stability::numeric, 2) as stability, scheduled_days
from public.apply_srs_review(
  (select id from public.srs_cards limit 1), 3::smallint, null, 'learning', now() + interval '10 minutes',
  2.31, 5.1, 0, 0, 1::smallint, 4200);

-- Doble clic: mismo last_review esperado (null) → debe FALLAR
do $$ begin
  perform public.apply_srs_review((select id from public.srs_cards limit 1), 3::smallint, null,
    'review', now() + interval '1 day', 3.0, 5.0, 0, 1, 0::smallint, 1000);
  raise exception 'ERROR: repaso duplicado aceptado';
exception when serialization_failure then raise notice 'OK: repaso duplicado rechazado';
end $$;

select 'actividad diaria' as caso, reviews_done, new_cards from public.daily_activity;
select 'cola tras cupo' as caso, count(*) from public.get_review_queue('fr');

-- ---- Como Luis: no ve nada de Ana ----
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select 'aislamiento RLS (todo 0)' as caso,
  (select count(*) from public.srs_cards) as cards,
  (select count(*) from public.enrollments) as enrollments,
  (select count(*) from public.srs_review_logs) as logs,
  (select count(*) from public.profiles where id <> auth.uid()) as perfiles_ajenos;

do $$ begin
  insert into public.srs_review_logs (card_id, user_id, rating, state_before, due_before, stability_before,
    difficulty_before, stability_after, difficulty_after, elapsed_days, scheduled_days)
  values (gen_random_uuid(), auth.uid(), 4, 'new', now(), 0, 0, 1, 1, 0, 1);
  raise exception 'ERROR: escritura directa del historial permitida';
exception when insufficient_privilege then raise notice 'OK: historial SRS no escribible por el cliente';
end $$;

reset role;
select 'nivel por encima' as caso, * from public.lemmas_above_level('fr', 'A0', array['boulangerie', 'xyzinexistente']);
select 'vista vocabulario' as caso, level, learning_senses, level_target from public.v_vocabulary_by_level;
