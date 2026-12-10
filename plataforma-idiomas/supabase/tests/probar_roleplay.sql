-- Prueba del simulador de roleplay (migración 0012) con RLS activo: los escenarios
-- sembrados son visibles y una conversación en modo roleplay se guarda y se lee
-- con su escenario, como hacen SupabaseStore.create/get.
-- Se ejecuta tras validar.sh sobre la misma base:  ./probar_roleplay.sh
\set ON_ERROR_STOP on

insert into auth.users (id, email) values ('55555555-5555-5555-5555-555555555555', 'roleplay@example.test');

set role authenticated;
select set_config('request.jwt.claim.sub', '55555555-5555-5555-5555-555555555555', false);

do $$
declare
  v_count int; v_scenario uuid; v_enr uuid; v_conv uuid; v_slug text; v_obj jsonb;
begin
  select count(*) into v_count from public.roleplay_scenarios where status = 'published';
  if v_count <> 3 then raise exception 'se esperaban 3 escenarios publicados, hay %', v_count; end if;

  select id, objectives into v_scenario, v_obj from public.roleplay_scenarios where slug = 'cafeteria';
  if jsonb_array_length(v_obj) <> 3 or v_obj -> 0 ->> 'id' <> 'saludar' then
    raise exception 'objetivos de la cafetería inesperados: %', v_obj;
  end if;

  insert into public.enrollments (user_id, language_code, target_variant)
  values ('55555555-5555-5555-5555-555555555555', 'fr', 'fr-FR') returning id into v_enr;

  -- Modo roleplay sin escenario: lo impide la restricción de la tabla.
  begin
    insert into public.conversations (user_id, enrollment_id, language_code, mode, level_at_start)
    values ('55555555-5555-5555-5555-555555555555', v_enr, 'fr', 'roleplay', 'A1');
    raise exception 'se aceptó un roleplay sin escenario';
  exception when check_violation then null;
  end;

  insert into public.conversations (user_id, enrollment_id, language_code, mode, scenario_id, level_at_start)
  values ('55555555-5555-5555-5555-555555555555', v_enr, 'fr', 'roleplay', v_scenario, 'A1')
  returning id into v_conv;

  -- El estudiante no puede marcar objetivos: eso lo hace el servidor (service_role).
  begin
    update public.conversations set objectives_met = array['saludar'] where id = v_conv;
    raise exception 'el estudiante pudo cambiar objectives_met';
  exception when insufficient_privilege then null;
  end;

  select s.slug into v_slug
  from public.conversations c join public.roleplay_scenarios s on s.id = c.scenario_id
  where c.id = v_conv;
  if v_slug is distinct from 'cafeteria' then raise exception 'escenario leído: %', v_slug; end if;
end $$;

reset role;

-- Como el servidor: guarda los objetivos cumplidos.
update public.conversations set objectives_met = array['saludar'], turn_state = turn_state || '{"objectivesMet": ["saludar"]}'
where user_id = '55555555-5555-5555-5555-555555555555';
do $$ begin
  if (select objectives_met from public.conversations where user_id = '55555555-5555-5555-5555-555555555555') <> array['saludar'] then
    raise exception 'objetivos no guardados';
  end if;
end $$;

-- La siembra es idempotente: reaplicar la migración no duplica escenarios.
\ir ../migrations/20261210000012_escenarios_roleplay.sql
do $$ begin
  if (select count(*) from public.roleplay_scenarios) <> 3 then raise exception 'la siembra no es idempotente'; end if;
end $$;

select '✔ Roleplay: escenarios sembrados, RLS y conversación con escenario' as resultado;
