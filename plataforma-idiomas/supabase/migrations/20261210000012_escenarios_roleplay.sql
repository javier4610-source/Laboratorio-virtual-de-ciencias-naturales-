-- =============================================================================
-- 0012 · Simulador de roleplay: escenarios publicados
-- GENERADO por scripts/escenarios-sql.ts desde src/lib/roleplay/scenarios.ts.
-- No editar a mano: cambia el escenario en TypeScript y ejecuta «npm run roleplay:sql».
-- language_code = null: cada escenario vale para todos los idiomas.
-- success_criteria guarda las frases útiles por idioma.
-- =============================================================================

insert into public.roleplay_scenarios
  (slug, language_code, min_level, max_level, domain, title, setting, tutor_role, learner_role, objectives, success_criteria, max_turns, status)
values
  ('cafeteria', null, 'A1'::public.cefr_level, 'A2'::public.cefr_level, 'food', '{"es":"En la cafetería","en":"At the café"}'::jsonb, '{"es":"Una cafetería pequeña del centro, a media mañana. Hay café, té, zumos y cruasanes.","en":"A small café in the town centre, mid-morning. There is coffee, tea, juice and croissants."}'::jsonb, '{"role":{"es":"Camarera amable y paciente","en":"Friendly, patient waitress"}}'::jsonb, '{"role":{"es":"Cliente que quiere tomar algo","en":"A customer who wants a drink"}}'::jsonb, '[{"id":"saludar","description":{"es":"Saluda a la camarera","en":"Greet the waitress"}},{"id":"pedir","description":{"es":"Pide una bebida o algo de comer","en":"Order a drink or something to eat"}},{"id":"pagar","description":{"es":"Pregunta cuánto es o pide la cuenta","en":"Ask how much it is or ask for the bill"}}]'::jsonb, '{"fr":["Bonjour !","Je voudrais un café, s''il vous plaît.","C''est combien ?","L''addition, s''il vous plaît."],"en":["Hello!","I''d like a coffee, please.","How much is it?","Can I have the bill, please?"],"es":["¡Buenos días!","Quería un café, por favor.","¿Cuánto es?","La cuenta, por favor."],"zh":["你好！","我要一杯咖啡。","多少钱？","买单。"]}'::jsonb, 8, 'published'),
  ('hotel', null, 'A2'::public.cefr_level, 'B1'::public.cefr_level, 'travel', '{"es":"Llegada al hotel","en":"Checking in at the hotel"}'::jsonb, '{"es":"La recepción de un hotel por la tarde. Tienes una reserva y acabas de llegar con tu maleta.","en":"A hotel reception in the evening. You have a booking and have just arrived with your suitcase."}'::jsonb, '{"role":{"es":"Recepcionista del hotel","en":"Hotel receptionist"}}'::jsonb, '{"role":{"es":"Huésped con una reserva","en":"A guest with a booking"}}'::jsonb, '[{"id":"reserva","description":{"es":"Di que tienes una reserva y a qué nombre","en":"Say you have a booking and under what name"}},{"id":"noches","description":{"es":"Di cuántas noches te quedas","en":"Say how many nights you are staying"}},{"id":"desayuno","description":{"es":"Pregunta por el desayuno","en":"Ask about breakfast"}}]'::jsonb, '{"fr":["J''ai une réservation au nom de…","Pour trois nuits.","Le petit-déjeuner est à quelle heure ?"],"en":["I have a reservation under the name…","For three nights.","What time is breakfast?"],"es":["Tengo una reserva a nombre de…","Para tres noches.","¿A qué hora es el desayuno?"],"zh":["我预订了房间，我叫……","住三个晚上。","早饭几点？"]}'::jsonb, 10, 'published'),
  ('entrevista', null, 'B1'::public.cefr_level, 'B2'::public.cefr_level, 'work', '{"es":"Entrevista de trabajo","en":"Job interview"}'::jsonb, '{"es":"Una entrevista para un puesto de atención al cliente en una empresa internacional.","en":"An interview for a customer-service job at an international company."}'::jsonb, '{"role":{"es":"Entrevistadora de recursos humanos, seria pero cordial","en":"HR interviewer, serious but friendly"}}'::jsonb, '{"role":{"es":"Candidato al puesto","en":"Job candidate"}}'::jsonb, '[{"id":"presentarse","description":{"es":"Preséntate y di qué haces ahora","en":"Introduce yourself and say what you do now"}},{"id":"experiencia","description":{"es":"Habla de tu experiencia","en":"Talk about your experience"}},{"id":"preguntar","description":{"es":"Haz una pregunta sobre el puesto","en":"Ask a question about the job"}}]'::jsonb, '{"fr":["Je m''appelle… et je travaille comme…","J''ai travaillé trois ans dans…","Quels sont les horaires du poste ?"],"en":["My name is… and I work as…","I have worked for three years in…","What are the working hours?"],"es":["Me llamo… y trabajo como…","He trabajado tres años en…","¿Cuál es el horario del puesto?"],"zh":["我叫……，现在在……工作。","我在……工作了三年。","这个工作的时间是怎么样的？"]}'::jsonb, 12, 'published')
on conflict (slug) do update set
  min_level = excluded.min_level,
  max_level = excluded.max_level,
  domain = excluded.domain,
  title = excluded.title,
  setting = excluded.setting,
  tutor_role = excluded.tutor_role,
  learner_role = excluded.learner_role,
  objectives = excluded.objectives,
  success_criteria = excluded.success_criteria,
  max_turns = excluded.max_turns,
  status = excluded.status;
