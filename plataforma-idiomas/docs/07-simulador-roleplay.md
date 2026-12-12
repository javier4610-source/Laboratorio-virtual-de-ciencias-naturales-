# Fase 7 · Simulador de roleplay

Ruta: **`/roleplay`** (selector de escenas) y `/roleplay?lang=fr&escena=cafeteria` (la escena).

## Qué hace

Lía interpreta un papel y el estudiante cumple los **objetivos comunicativos** de la escena.
Es el aula de siempre, con todas sus funciones:

- voz a 0.75/1/1.25×;
- karaoke palabra a palabra;
- AFI o pinyin;
- dictado;
- corrección en cuatro pasos.

Además, la escena añade:

- **Ficha de la escena**: situación, papel de Lía y del estudiante, objetivos (se marcan al cumplirse)
  y contador de turnos.
- **Frases útiles** en el panel lateral: al tocarlas se escriben en el cuadro de mensaje.
- **Corrección sin romper la escena**: el error se corrige en `feedback` y la réplica sigue en personaje.
  Un objetivo no cuenta hasta que la frase es correcta.
- **Cierre**: cuando se cumplen todos los objetivos o se agotan los turnos, Lía cierra la escena
  (`next_action = end_scenario`). Aparece un resumen con objetivos, turnos y correcciones resueltas,
  y las opciones «Repetir escena» y «Otra escena».

| Escena | Nivel | Papel de Lía | Objetivos |
|---|---|---|---|
| `cafeteria` | A1–A2 | camarera | saludar · pedir · preguntar el precio / pedir la cuenta |
| `hotel` | A2–B1 | recepcionista | reserva a tu nombre · número de noches · preguntar por el desayuno |
| `entrevista` | B1–B2 | entrevistadora | presentarse · hablar de tu experiencia · preguntar por el puesto |
| `estacion` | A1–A2 | taquillera | pedir un billete · preguntar la hora de salida · preguntar el andén |
| `restaurante` | A2–B1 | camarero | pedir mesa · pedir una recomendación · pedir el plato principal |
| `farmacia` | A2–B1 | farmacéutica | explicar el síntoma · pedir un medicamento · preguntar la dosis |
| `reclamacion` | B2–C1 | agente de atención al cliente | explicar el problema · dar el número de pedido · pedir reembolso, cambio o reparación |
| `medico` | B1–B2 | médica de familia | describir los síntomas · decir desde cuándo · pedir un justificante o la baja |
| `piso` | B1–B2 | agente inmobiliaria | preguntar el alquiler y los gastos · preguntar por la fianza o el contrato · preguntar cuándo entrar a vivir |
| `negociacion` | C1–C2 | directora de recursos humanos | argumentar lo que aportas · proponer una cifra · proponer una alternativa |
| `debate` | C1–C2 | moderadora | exponer tu postura · responder a una objeción reconociéndola · concluir |

## Cómo funciona

- `src/lib/roleplay/scenarios.ts` es la **fuente de verdad** de los escenarios. Contiene:
  - textos en español e inglés;
  - las frases útiles en los 4 idiomas.

  La migración `0012` se genera desde ahí con `npm run roleplay:sql`.
- `src/lib/roleplay/session.ts` convierte la conversación en el bloque `session` del contexto de Lía.
  El bloque lleva:
  - `mode: "roleplay"`;
  - la escena en el idioma de explicación;
  - los objetivos con `met`;
  - `turns_used` y `max_turns`.

  El validador solo acepta en `objectives_met` los ids de la escena.
- Con la **tutora IA**, Claude interpreta el papel según las reglas de `prompts/tutor-lia.system.md` (modo `roleplay`).
- En **modo demostración**, `src/lib/roleplay/demo-script.ts` guioniza a Lía:
  - apertura;
  - una frase para provocar cada objetivo;
  - cierre.

  Reconoce los objetivos con pistas léxicas por idioma.
- En Supabase la conversación se guarda con `mode = 'roleplay'` y `scenario_id`. Los objetivos van en
  `objectives_met` y `turn_state`, que escribe solo el servidor.

## Añadir un escenario

1. Añádelo a `SCENARIOS`, con `phrases` en los 4 idiomas.
2. Añade su guion de demostración en `ROLEPLAY_DEMO` (o en `demo-script-2.ts` / `demo-script-3.ts`, que se integran en él):
   - apertura;
   - `nudges` y `cues` por objetivo;
   - cierre en los 4 idiomas.
3. `npm run roleplay:sql` y aplica la migración.
4. `npm run verificar:roleplay`. Comprueba que:
   - el guion es válido;
   - las frases útiles completan la escena;
   - un error no cuenta como objetivo;
   - la escena se cierra al agotar los turnos;
   - la migración está al día.

## Pruebas

```bash
npm run verificar:roleplay
```

```bash
npm run verificar:roleplay-db
```

```bash
npx playwright test e2e/roleplay.e2e.ts --trace off
```
