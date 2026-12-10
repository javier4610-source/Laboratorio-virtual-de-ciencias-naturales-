-- =============================================================================
-- 0009 · Estado pedagógico de la conversación (fase 3)
--
-- Errores pendientes de reintento, número del próximo intento y contador de ids.
-- Lo escribe solo el servidor (service_role); estructura en src/lib/tutor/turn-state.ts.
-- =============================================================================

alter table public.conversations
  add column turn_state jsonb not null default '{"pending": [], "nextAttempt": 1, "errorSeq": 0, "objectivesMet": []}'
  check (jsonb_typeof(turn_state) = 'object');

-- El cliente puede leer la fila (RLS "propio: select") pero no cambiar esta columna:
-- los privilegios de UPDATE por columna de 0007 ya la excluyen.
