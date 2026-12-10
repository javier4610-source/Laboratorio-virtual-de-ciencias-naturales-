-- =============================================================================
-- 0001 · Extensiones, tipos enumerados y catálogos de referencia
-- Plataforma de idiomas (EN · FR · ES · ZH) — niveles A0 → C2
-- Destino: Supabase (PostgreSQL 15+) con pgvector.
-- =============================================================================

create schema if not exists extensions;

create extension if not exists pgcrypto  with schema extensions;  -- digest() para huellas de audio
create extension if not exists pg_trgm   with schema extensions;  -- búsqueda difusa de lemas
create extension if not exists unaccent  with schema extensions;  -- búsqueda sin diacríticos (é → e)
create extension if not exists vector    with schema extensions;  -- pgvector: búsqueda semántica

-- unaccent() no es IMMUTABLE y no puede usarse en índices ni columnas generadas.
-- Este envoltorio fija el diccionario y sí es inmutable.
create or replace function public.immutable_unaccent(text)
returns text
language sql
immutable parallel safe strict
set search_path = ''
as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, $1) $$;

-- Clave de búsqueda: minúsculas, sin diacríticos, espacios normalizados.
create or replace function public.search_key(text)
returns text
language sql
immutable parallel safe strict
set search_path = ''
as $$ select regexp_replace(lower(public.immutable_unaccent(trim($1))), '\s+', ' ', 'g') $$;

-- -----------------------------------------------------------------------------
-- Tipos enumerados (valores estables; el orden de declaración importa)
-- -----------------------------------------------------------------------------

-- El orden permite comparar: 'A1' < 'B2'. A0 equivale a «Pre-A1» del
-- Volumen Complementario del MCER (2020).
create type public.cefr_level as enum ('A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2');

create type public.skill as enum (
  'listening', 'reading', 'spoken_interaction', 'spoken_production',
  'writing', 'mediation', 'vocabulary', 'grammar', 'pronunciation'
);

create type public.phonetic_system as enum ('ipa', 'pinyin');

create type public.part_of_speech as enum (
  'noun', 'proper_noun', 'verb', 'auxiliary', 'adjective', 'adverb', 'pronoun',
  'determiner', 'article', 'preposition', 'conjunction', 'interjection',
  'numeral', 'classifier',      -- 量词 (clasificador / medida en chino)
  'particle',                   -- 了, 吗, 的…
  'prefix', 'suffix',
  'phrase', 'idiom', 'phrasal_verb', 'collocation',
  'chengyu'                     -- 成语 (expresión fija de cuatro caracteres)
);

create type public.register as enum (
  'neutral', 'formal', 'colloquial', 'slang', 'business', 'academic',
  'literary', 'technical', 'vulgar', 'archaic'
);

create type public.grammatical_gender as enum ('masculine', 'feminine', 'neuter', 'common', 'epicene');

create type public.zh_script as enum ('simplified', 'traditional', 'both');

create type public.content_status as enum ('draft', 'in_review', 'published', 'retired');

-- -----------------------------------------------------------------------------
-- Idiomas: los 4 de estudio y cualquier idioma nativo para las explicaciones
-- -----------------------------------------------------------------------------
create table public.languages (
  code              text primary key check (code ~ '^[a-z]{2,3}$'),     -- ISO 639-1/3
  name_en           text not null,
  native_name       text not null,
  is_target         boolean not null default false,  -- se puede estudiar
  is_explanation    boolean not null default true,   -- el tutor puede explicar en él
  phonetic_system   public.phonetic_system,          -- null si no es idioma de estudio
  is_tonal          boolean not null default false,
  default_variant   text,                            -- BCP 47, p. ej. 'fr-FR'
  variants          text[] not null default '{}',    -- variantes regionales soportadas
  check (not is_target or (phonetic_system is not null and default_variant is not null))
);

insert into public.languages
  (code, name_en, native_name, is_target, phonetic_system, is_tonal, default_variant, variants)
values
  ('en', 'English',  'English',  true, 'ipa',    false, 'en-US', '{en-US,en-GB}'),
  ('fr', 'French',   'Français', true, 'ipa',    false, 'fr-FR', '{fr-FR,fr-CA}'),
  ('es', 'Spanish',  'Español',  true, 'ipa',    false, 'es-ES', '{es-ES,es-MX,es-CO,es-AR}'),
  ('zh', 'Mandarin Chinese', '中文', true, 'pinyin', true, 'zh-CN', '{zh-CN,zh-TW}');

-- Idiomas nativos adicionales para las explicaciones (ampliable sin migrar tipos).
insert into public.languages (code, name_en, native_name)
values ('pt', 'Portuguese', 'Português'), ('de', 'German', 'Deutsch'), ('it', 'Italian', 'Italiano');

-- -----------------------------------------------------------------------------
-- Metadatos pedagógicos de cada nivel MCER (por idioma)
-- -----------------------------------------------------------------------------
create table public.cefr_level_specs (
  language_code          text not null references public.languages (code),
  level                  public.cefr_level not null,
  target_lexicon_size    integer not null check (target_lexicon_size > 0),  -- acumulado al terminar el nivel
  new_lexemes_in_level   integer not null check (new_lexemes_in_level > 0),
  guided_hours           integer not null,             -- horas guiadas orientativas
  default_tts_rate       numeric(3,2) not null check (default_tts_rate between 0.5 and 1.5),
  max_tutor_sentence_len smallint not null,             -- palabras (o caracteres en zh) por oración
  external_equivalence   text,                          -- p. ej. 'HSK 3.0 nivel 3 (aprox.)'
  description            jsonb not null default '{}',   -- {"es": "...", "en": "..."}
  primary key (language_code, level)
);

-- Distribución del banco de 5 000 unidades léxicas por idioma (ver docs/01).
insert into public.cefr_level_specs
  (language_code, level, target_lexicon_size, new_lexemes_in_level, guided_hours, default_tts_rate, max_tutor_sentence_len, external_equivalence)
select l.code, s.level::public.cefr_level, s.cum, s.n, s.hours, s.rate, s.maxlen,
       case when l.code = 'zh' then s.hsk end
from public.languages l
cross join (values
  ('A0',  150,  150,   30, 0.75,  6, 'HSK 3.0 nivel 1 (parcial, aprox.)'),
  ('A1',  700,  550,   90, 0.75, 10, 'HSK 3.0 nivel 1-2 (aprox.)'),
  ('A2', 1500,  800,  180, 1.00, 14, 'HSK 3.0 nivel 2-3 (aprox.)'),
  ('B1', 2500, 1000,  350, 1.00, 18, 'HSK 3.0 nivel 4 (aprox.)'),
  ('B2', 3600, 1100,  550, 1.00, 24, 'HSK 3.0 nivel 5-6 (aprox.)'),
  ('C1', 4400,  800,  800, 1.25, 30, 'HSK 3.0 nivel 7-8 (aprox.)'),
  ('C2', 5000,  600, 1100, 1.25, 40, 'HSK 3.0 nivel 9 (aprox.)')
) as s(level, cum, n, hours, rate, maxlen, hsk)
where l.is_target;

-- -----------------------------------------------------------------------------
-- Utilidad: updated_at automático
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
