-- =============================================================================
-- 0007 · Seguridad a nivel de fila (RLS) y privilegios por columna
--
-- Principios:
--   · Contenido pedagógico: lectura pública solo si está publicado; escritura
--     únicamente con service_role (panel editorial / scripts de importación).
--   · Datos personales: cada usuario ve y edita solo lo suyo.
--   · Datos que dan mérito (XP, nivel, certificados, notas de examen, errores
--     detectados por la IA): solo lectura para el usuario; los escribe el
--     servidor con service_role, para evitar trampas desde el cliente.
-- =============================================================================

-- Activar RLS en todas las tablas del esquema public.
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- Catálogos y contenido: lectura pública
-- -----------------------------------------------------------------------------
create policy "lectura pública" on public.languages          for select using (true);
create policy "lectura pública" on public.cefr_level_specs   for select using (true);
create policy "lectura pública" on public.can_do_descriptors for select using (true);
create policy "lectura pública" on public.hanzi              for select using (true);
create policy "lectura pública" on public.audio_assets       for select using (true);

create policy "publicados" on public.lexemes            for select using (status = 'published');
create policy "publicados" on public.grammar_points     for select using (status = 'published');
create policy "publicados" on public.units              for select using (status = 'published');
create policy "publicados" on public.lessons            for select using (status = 'published');
create policy "publicados" on public.roleplay_scenarios for select using (status = 'published');
create policy "publicados" on public.lexeme_examples    for select using (status = 'published');
-- Ejercicios: los de evaluación (sin lección) no se exponen, para no filtrar las respuestas.
create policy "de lecciones publicadas" on public.exercises
  for select to authenticated using (status = 'published' and lesson_id is not null);
create policy "publicadas" on public.assessments for select to authenticated using (status = 'published');

-- Tablas hijas: visibles si su forma léxica padre lo es.
create policy "según lexema" on public.lexeme_pronunciations for select
  using (exists (select 1 from public.lexemes l where l.id = lexeme_id and l.status = 'published'));
create policy "según lexema" on public.lexeme_senses for select
  using (exists (select 1 from public.lexemes l where l.id = lexeme_id and l.status = 'published'));
create policy "según lexema" on public.lexeme_characters for select
  using (exists (select 1 from public.lexemes l where l.id = lexeme_id and l.status = 'published'));
create policy "según lexema" on public.lexeme_relations for select
  using (exists (select 1 from public.lexemes l where l.id = from_lexeme_id and l.status = 'published'));
create policy "según acepción" on public.sense_translations for select
  using (exists (select 1 from public.lexeme_senses s join public.lexemes l on l.id = s.lexeme_id
                 where s.id = sense_id and l.status = 'published'));
create policy "lectura" on public.unit_can_do           for select using (true);
create policy "lectura" on public.lesson_grammar_points for select using (true);
create policy "lectura" on public.lesson_senses         for select using (true);
create policy "lectura" on public.scenario_senses       for select using (true);

-- -----------------------------------------------------------------------------
-- Datos personales editables por el propio usuario
-- -----------------------------------------------------------------------------
create policy "propio: select" on public.profiles for select to authenticated using (id = auth.uid());
create policy "propio: update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "propio: select" on public.enrollments for select to authenticated using (user_id = auth.uid());
create policy "propio: insert" on public.enrollments for insert to authenticated
  with check (user_id = auth.uid() and current_level = 'A0' and xp_total = 0 and placement_level is null);
create policy "propio: update" on public.enrollments for update to authenticated using (user_id = auth.uid());

create policy "propio: all" on public.srs_parameters for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "propio: select" on public.srs_cards for select to authenticated using (user_id = auth.uid());
create policy "propio: insert" on public.srs_cards for insert to authenticated
  with check (user_id = auth.uid() and state = 'new' and reps = 0);
create policy "propio: update" on public.srs_cards for update to authenticated using (user_id = auth.uid());
create policy "propio: delete" on public.srs_cards for delete to authenticated using (user_id = auth.uid());

create policy "propio: select" on public.conversations for select to authenticated using (user_id = auth.uid());
create policy "propio: insert" on public.conversations for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.enrollments e where e.id = enrollment_id and e.user_id = auth.uid()));
create policy "propio: update" on public.conversations for update to authenticated using (user_id = auth.uid());

create policy "propio: select" on public.tutor_memory for select to authenticated using (user_id = auth.uid());
create policy "propio: delete" on public.tutor_memory for delete to authenticated using (user_id = auth.uid());  -- «olvida lo que sabes de mí»

-- -----------------------------------------------------------------------------
-- Solo lectura para el usuario (los escribe el servidor con service_role)
-- -----------------------------------------------------------------------------
create policy "propio" on public.messages               for select to authenticated using (user_id = auth.uid());
create policy "propio" on public.learner_errors         for select to authenticated using (user_id = auth.uid());
create policy "propio: select" on public.pronunciation_attempts for select to authenticated using (user_id = auth.uid());
create policy "propio" on public.srs_review_logs        for select to authenticated using (user_id = auth.uid());
create policy "propio" on public.lesson_progress        for select to authenticated using (user_id = auth.uid());
create policy "propio" on public.exercise_attempts      for select to authenticated using (user_id = auth.uid());
create policy "propio" on public.assessment_attempts    for select to authenticated using (user_id = auth.uid());
create policy "propio" on public.certificates           for select to authenticated using (user_id = auth.uid());
create policy "propio" on public.daily_activity         for select to authenticated using (user_id = auth.uid());
create policy "propio: select" on public.skill_progress for select to authenticated
  using (exists (select 1 from public.enrollments e where e.id = enrollment_id and e.user_id = auth.uid()));
create policy "propio: select" on public.level_progress for select to authenticated
  using (exists (select 1 from public.enrollments e where e.id = enrollment_id and e.user_id = auth.uid()));
create policy "propio: select" on public.can_do_progress for select to authenticated
  using (exists (select 1 from public.enrollments e where e.id = enrollment_id and e.user_id = auth.uid()));

-- -----------------------------------------------------------------------------
-- Privilegios por columna: la política RLS dice QUÉ FILAS; esto, QUÉ COLUMNAS.
-- -----------------------------------------------------------------------------
revoke update on public.profiles from authenticated;
grant update (display_name, native_language, ui_locale, timezone, theme, zh_script, show_phonetics,
              show_translation, tts_rate_override, tutor_voice, correction_intensity,
              feedback_language_mode, daily_goal_minutes, voice_data_consent_at, onboarding_completed)
  on public.profiles to authenticated;

revoke update on public.enrollments from authenticated;
grant update (target_variant, goal_level, is_active) on public.enrollments to authenticated;

-- El estado de memoria solo cambia vía apply_srs_review(); el usuario puede suspender/enterrar.
revoke update on public.srs_cards from authenticated;
grant update (suspended, buried_until) on public.srs_cards to authenticated;

revoke update on public.conversations from authenticated;
grant update (title, status) on public.conversations to authenticated;

revoke execute on function public.apply_srs_review from public, anon;
grant execute on function public.apply_srs_review to authenticated;
