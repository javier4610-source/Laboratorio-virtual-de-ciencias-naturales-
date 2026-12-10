-- =============================================================================
-- 0002 · Banco léxico multilingüe (≥ 5 000 unidades por idioma)
--
-- Modelo:  lexeme (forma léxica) 1─N sense (acepción) 1─N translation / example
--          lexeme 1─N pronunciation (por variante regional) ─ audio_asset
--          lexeme N─M hanzi (solo chino)       lexeme N─M lexeme (relaciones)
-- El SRS trabaja sobre ACEPCIONES, no sobre formas: «banco» (asiento) y
-- «banco» (entidad) son tarjetas distintas.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Recursos de audio (TTS pregenerado, grabaciones nativas, audio del tutor).
-- La alineación palabra a palabra alimenta el resaltado tipo karaoke.
-- -----------------------------------------------------------------------------
create table public.audio_assets (
  id              uuid primary key default gen_random_uuid(),
  storage_path    text not null unique,                 -- bucket 'audio' de Supabase Storage
  mime_type       text not null default 'audio/mpeg',
  duration_ms     integer check (duration_ms > 0),
  language_variant text not null,                       -- BCP 47: 'zh-CN', 'fr-FR'…
  source_text     text not null,
  provider        text not null check (provider in ('native_speaker', 'elevenlabs', 'openai', 'azure', 'google', 'web_speech')),
  voice_id        text,                                 -- 'nova', 'shimmer', id de ElevenLabs…
  speaking_rate   numeric(3,2) not null default 1.00 check (speaking_rate between 0.5 and 1.5),
  -- [{ "token": "bonjour", "char_start": 0, "char_end": 7, "start_ms": 0, "end_ms": 420 }, …]
  alignment       jsonb check (alignment is null or jsonb_typeof(alignment) = 'array'),
  alignment_source text check (alignment_source in ('provider', 'forced_aligner', 'stt_word_timestamps', 'manual')),
  -- Huella de (texto, voz, velocidad, variante): evita volver a sintetizar lo mismo.
  content_hash    text not null unique,
  created_at      timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Formas léxicas
-- -----------------------------------------------------------------------------
create table public.lexemes (
  id                uuid primary key default gen_random_uuid(),
  language_code     text not null references public.languages (code),
  lemma             text not null check (length(trim(lemma)) > 0),  -- zh: forma simplificada
  lemma_traditional text,                                           -- zh: forma tradicional
  homograph_index   smallint not null default 1,  -- distingue homógrafos con la misma categoría
  pos               public.part_of_speech not null,
  is_multiword      boolean generated always as (lemma ~ '\s' or pos in ('phrase','idiom','phrasal_verb','collocation','chengyu')) stored,
  cefr_level        public.cefr_level not null,
  frequency_rank    integer check (frequency_rank > 0),   -- 1 = la más frecuente en su idioma
  zipf_frequency    numeric(3,2) check (zipf_frequency between 0 and 8),
  registers         public.register[] not null default '{neutral}',
  domains           text[] not null default '{}',          -- 'travel', 'health', 'business'…
  -- Morfología propia de cada idioma: plural, femenino, participio, conjugación irregular…
  gender            public.grammatical_gender,
  morphology        jsonb not null default '{}',
  -- Chino
  hsk_level         smallint check (hsk_level between 1 and 9),   -- HSK 3.0
  measure_words     text[],                                         -- 个, 本, 张…
  -- Enriquecimiento
  etymology         text,
  usage_notes       jsonb not null default '{}',   -- {"es": "…", "en": "…"} por idioma de explicación
  image_url         text,
  search_key        text generated always as (public.search_key(lemma)) stored,
  -- Calidad editorial
  status            public.content_status not null default 'draft',
  source            text,                          -- corpus o lista de origen
  source_ref        text,                          -- id externo para importaciones idempotentes
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (language_code, lemma, pos, homograph_index),
  check (language_code = 'zh' or (lemma_traditional is null and hsk_level is null and measure_words is null)),
  check (language_code <> 'zh' or gender is null)   -- el mandarín no tiene género gramatical
);

create index lexemes_level_freq_idx  on public.lexemes (language_code, cefr_level, frequency_rank);
create index lexemes_search_trgm_idx on public.lexemes using gin (search_key extensions.gin_trgm_ops);
create index lexemes_domains_idx     on public.lexemes using gin (domains);
create index lexemes_trad_idx        on public.lexemes (lemma_traditional) where lemma_traditional is not null;
create unique index lexemes_source_ref_idx on public.lexemes (language_code, source, source_ref) where source_ref is not null;

create trigger lexemes_updated_at before update on public.lexemes
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Pronunciación por variante regional (IPA o pinyin + tonos)
-- -----------------------------------------------------------------------------
create table public.lexeme_pronunciations (
  id               uuid primary key default gen_random_uuid(),
  lexeme_id        uuid not null references public.lexemes (id) on delete cascade,
  variant          text not null,                 -- 'en-GB', 'es-MX', 'zh-CN'…
  is_primary       boolean not null default false,
  -- Idiomas con AFI
  ipa              text,                          -- transcripción amplia sin barras: ˈwɔːtə
  syllables        text[],                        -- {'wa','ter'} para resaltado silábico
  stressed_syllable smallint,                     -- índice 1-based
  -- Mandarín
  pinyin_marked    text,                          -- nǐ hǎo
  pinyin_numeric   text,                          -- ni3 hao3  (fuente de verdad para tonos)
  pinyin_plain     text generated always as (regexp_replace(lower(pinyin_numeric), '[0-9]', '', 'g')) stored,
  tones            smallint[],                    -- tonos de citación: {3,3}   (5 = neutro)
  sandhi_tones     smallint[],                    -- tonos realizados:  {2,3}
  zhuyin           text,                          -- ㄋㄧˇ ㄏㄠˇ (opcional, usuarios de Taiwán)
  audio_asset_id   uuid references public.audio_assets (id) on delete set null,
  unique (lexeme_id, variant),
  check (ipa is not null or pinyin_numeric is not null),
  check (tones is null or tones <@ array[1,2,3,4,5]::smallint[]),
  check (sandhi_tones is null or (tones is not null and cardinality(sandhi_tones) = cardinality(tones))),
  check (tones is null or pinyin_numeric is null
         or cardinality(tones) = cardinality(regexp_split_to_array(trim(pinyin_numeric), '\s+')))
);

create unique index lexeme_pron_primary_idx on public.lexeme_pronunciations (lexeme_id) where is_primary;
create index lexeme_pron_pinyin_idx on public.lexeme_pronunciations using gin (pinyin_plain extensions.gin_trgm_ops) where pinyin_plain is not null;

-- -----------------------------------------------------------------------------
-- Acepciones (unidad de aprendizaje del SRS y de la búsqueda semántica)
-- -----------------------------------------------------------------------------
create table public.lexeme_senses (
  id              uuid primary key default gen_random_uuid(),
  lexeme_id       uuid not null references public.lexemes (id) on delete cascade,
  sense_index     smallint not null default 1,
  definition      text not null,                    -- definición sencilla en el idioma meta
  cefr_level      public.cefr_level,                -- si la acepción es más avanzada que la forma
  registers       public.register[],
  domains         text[],
  -- Vector de "lema + definición + traducciones + ejemplo" (p. ej. text-embedding-3-small).
  embedding       extensions.vector(1536),
  embedding_model text,
  unique (lexeme_id, sense_index)
);

create index lexeme_senses_embedding_idx on public.lexeme_senses
  using hnsw (embedding extensions.vector_cosine_ops) with (m = 16, ef_construction = 64);

create table public.sense_translations (
  id             uuid primary key default gen_random_uuid(),
  sense_id       uuid not null references public.lexeme_senses (id) on delete cascade,
  language_code  text not null references public.languages (code),
  translation    text not null,
  rank           smallint not null default 1,      -- 1 = traducción preferente
  notes          text,
  unique (sense_id, language_code, rank)
);

create index sense_translations_lookup_idx on public.sense_translations (language_code, public.search_key(translation));

create table public.lexeme_examples (
  id              uuid primary key default gen_random_uuid(),
  sense_id        uuid not null references public.lexeme_senses (id) on delete cascade,
  text            text not null,
  text_traditional text,                           -- zh
  phonetic        text,                            -- AFI o pinyin de la oración completa
  translations    jsonb not null default '{}',     -- {"es": "…", "en": "…"}
  -- Segmentación para resaltado/glosas: [{"surface":"我","phonetic":"wǒ","lemma":"我"}, …]
  tokens          jsonb check (tokens is null or jsonb_typeof(tokens) = 'array'),
  cefr_level      public.cefr_level not null,
  register        public.register not null default 'neutral',
  audio_asset_id  uuid references public.audio_assets (id) on delete set null,
  source          text,
  status          public.content_status not null default 'draft'
);

create index lexeme_examples_sense_idx on public.lexeme_examples (sense_id);

-- -----------------------------------------------------------------------------
-- Caracteres chinos: radicales, componentes, trazos y etimología
-- -----------------------------------------------------------------------------
create table public.hanzi (
  character          text primary key check (char_length(character) = 1),
  traditional        text check (traditional is null or char_length(traditional) = 1),
  radical            text not null,                -- radical Kangxi: 氵
  radical_number     smallint check (radical_number between 1 and 214),
  radical_meaning    jsonb not null default '{}',  -- {"es": "agua", "en": "water"}
  stroke_count       smallint not null check (stroke_count > 0),
  decomposition_ids  text,                         -- Ideographic Description Sequence: ⿰氵每
  components         text[] not null default '{}',
  formation_type     text check (formation_type in ('pictographic', 'ideographic', 'compound_ideographic', 'phono_semantic', 'loan', 'other')),
  semantic_component text,
  phonetic_component text,
  etymology          jsonb not null default '{}',
  stroke_order_url   text,                         -- datos SVG para animación de trazos
  hsk_level          smallint check (hsk_level between 1 and 9),
  frequency_rank     integer
);

create table public.lexeme_characters (
  lexeme_id   uuid not null references public.lexemes (id) on delete cascade,
  position    smallint not null check (position >= 1),
  character   text not null references public.hanzi (character),
  pinyin      text not null,                       -- lectura en esta palabra (polifonía: 行 xíng/háng)
  primary key (lexeme_id, position)
);

create index lexeme_characters_char_idx on public.lexeme_characters (character);

-- -----------------------------------------------------------------------------
-- Relaciones léxicas (también entre idiomas: falsos amigos, cognados)
-- -----------------------------------------------------------------------------
create table public.lexeme_relations (
  from_lexeme_id uuid not null references public.lexemes (id) on delete cascade,
  to_lexeme_id   uuid not null references public.lexemes (id) on delete cascade,
  relation       text not null check (relation in (
                   'synonym', 'antonym', 'hypernym', 'hyponym', 'derivation',
                   'collocation', 'variant', 'measure_word', 'cognate', 'false_friend')),
  note           jsonb not null default '{}',
  primary key (from_lexeme_id, to_lexeme_id, relation),
  check (from_lexeme_id <> to_lexeme_id)
);
