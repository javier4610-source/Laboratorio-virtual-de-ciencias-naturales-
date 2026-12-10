#!/usr/bin/env bash
# Carga el banco léxico generado por `npm run lexico` en una base desechable con el
# esquema completo (validar.sh) y comprueba: restricciones, cupos por nivel,
# idempotencia (se carga DOS veces) y búsquedas (lema, pinyin, vectorial).
# Uso: supabase/tests/probar_carga_lexico.sh datos/lexico/fr datos/lexico/zh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
dirs=()
for d in "$@"; do dirs+=("$(cd "$d" && pwd)"); done
"$here/validar.sh" > /dev/null
DB="${DATABASE_URL:-idiomas_test}"
q() { psql -v ON_ERROR_STOP=1 -X -q -d "$DB" "$@"; }

for pass in 1 2; do
  for d in "${dirs[@]}"; do
    for f in "$d"/carga-*.sql "$d"/embeddings-*.sql; do q -f "$f"; done
  done
  echo "✔ carga $pass aplicada"
  q -At -c "select (select count(*) from public.lexemes) + (select count(*) from public.lexeme_senses) + (select count(*) from public.sense_translations) + (select count(*) from public.lexeme_examples)" > "/tmp/lexico_count_$pass"
done
[[ "$(cat /tmp/lexico_count_1)" == "$(cat /tmp/lexico_count_2)" ]] || { echo "✘ la segunda carga duplicó filas"; exit 1; }
echo "✔ idempotente: mismas filas tras dos cargas ($(cat /tmp/lexico_count_2) entre unidades, acepciones, traducciones y ejemplos)"

q <<'SQL'
\pset footer off
\echo '— Unidades por idioma y nivel (objetivo: cefr_level_specs.new_lexemes_in_level)'
select l.language_code as idioma, l.cefr_level as nivel, count(*) as unidades, s.new_lexemes_in_level as objetivo,
       case when count(*) = s.new_lexemes_in_level then 'ok' else 'DISTINTO' end as estado
from public.lexemes l
join public.cefr_level_specs s on s.language_code = l.language_code and s.level = l.cefr_level
where l.source in ('wordfreq', 'hsk3')   -- excluye las filas de ejemplo de la prueba de humo
group by 1, 2, 4 order by 1, 2;

do $$
declare bad int;
begin
  select count(*) into bad from public.lexemes l
  where not exists (select 1 from public.lexeme_pronunciations p where p.lexeme_id = l.id and p.is_primary);
  if bad > 0 then raise exception 'unidades sin pronunciación principal: %', bad; end if;
  select count(*) into bad from public.lexeme_senses s join public.lexemes l on l.id = s.lexeme_id
  where l.source in ('wordfreq', 'hsk3') and s.embedding is null;
  if bad > 0 then raise exception 'acepciones sin embedding: %', bad; end if;
  select count(*) into bad from public.lexeme_pronunciations p join public.lexemes l on l.id = p.lexeme_id
  where l.language_code = 'zh' and (p.pinyin_numeric is null or cardinality(p.tones) <> cardinality(regexp_split_to_array(p.pinyin_numeric, '\s+')));
  if bad > 0 then raise exception 'pinyin/tonos incoherentes: %', bad; end if;
  select count(*) into bad from public.lexemes where status <> 'draft' and id in (
    select l.id from public.lexemes l join public.lexeme_examples e on e.sense_id in (select id from public.lexeme_senses where lexeme_id = l.id) where e.source = 'ia:simulado');
  if bad > 0 then raise exception 'contenido simulado fuera de borrador: %', bad; end if;
  raise notice 'OK: pronunciaciones, embeddings, pinyin y estados coherentes';
end $$;

\echo '— Búsquedas (publicando temporalmente: solo lo publicado es visible)'
begin;
update public.lexemes set status = 'published';
\echo '  «nihao» sin tonos y «etre» sin acento'
select lemma, matched_on from public.search_lexicon('zh', 'nihao', 3);
select lemma, matched_on from public.search_lexicon('fr', 'etre', 3);
\echo '  vectorial: la acepción más cercana a «être» es ella misma y las demás quedan lejos'
select lemma, round(similarity::numeric, 3) as similitud
from public.match_senses((select embedding from public.lexeme_senses s join public.lexemes l on l.id = s.lexeme_id where l.lemma = 'être' limit 1), 'fr', 'C2', 3, 0);
rollback;
SQL
echo "✔ Banco léxico cargado y verificado"
