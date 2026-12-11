# Fase 5 · Entrenador de vocabulario (repetición espaciada FSRS)

Página: **`/vocabulario`** (enlazada desde la portada, la cabecera del aula y el panel «Vocabulario de la sesión»).

## Qué hace

| Tarjeta | Anverso | El estudiante… | Corrección |
|---|---|---|---|
| **Significado** (`recognition`) | palabra + AFI/pinyin + audio | recuerda el significado y lo muestra (Espacio) | se califica a sí mismo |
| **Escritura** (`recall`) | traducción(es) + categoría y género | escribe la palabra | tolerante (ver abajo) |
| **Escucha** (`listening`) | solo audio (a 0,75×/1×/1,25×) | elige entre 4 significados | automática |
| **En contexto** (`cloze`) | ejemplo con hueco + su traducción | escribe la forma que falta («mangeons», no «manger») | tolerante |
| **Tonos** (`tone`, chino) | caracteres + pinyin sin tildes + audio | marca el tono de cada sílaba (1–4, neutro) | sílaba a sílaba |

**Progresión receptiva → productiva.** Cada palabra entra solo con la tarjeta de significado. Cuando esta se gradúa
(primer paso a «repaso»), se desbloquean escritura y escucha, la de contexto si hay un ejemplo publicado que
contenga la palabra, y la de tonos en chino. Así el estudiante no produce palabras que todavía no reconoce.
La regla está duplicada a propósito en TypeScript (`siblingTypes()`) y en SQL (`srs_unlock_siblings()`), y ambas
están cubiertas por pruebas.

**Calificación.** Cuatro botones —Otra vez · Difícil · Bien · Fácil (teclas 1–4)— con el próximo intervalo debajo
(«1 min», «10 min», «2 d»…). En las tarjetas con corrección automática se resalta la calificación sugerida
(Intro la aplica), pero el estudiante decide:

| Veredicto | Ejemplo | Sugerida |
|---|---|---|
| correcto | «Chat», «le chat», «ni3 hao3», «nǐ hǎo», «你好» | Bien |
| falta el artículo esperado | «chat» cuando se pedía «le chat» | Bien (con aviso) |
| solo tildes | «pequeno» → pequeño | Difícil |
| una errata (palabras de ≥ 5 letras) | «travailer» | Difícil |
| pinyin sin tonos o con un tono mal | «ni hao» | Difícil |
| forma equivocada en contexto | «manger» en vez de «mangeons» | Difícil |
| otra palabra | — | Otra vez |

**Sesión.** Primero los repasos vencidos (los más atrasados antes), intercalando una nueva cada cuatro; las tarjetas
en aprendizaje vuelven cuando vence su paso (1 min, 10 min) y, si no queda nada más, se adelantan las que vencen en
menos de 20 min. Nunca salen seguidas dos tarjetas de la misma palabra si hay alternativa. Al final: tarjetas
repasadas, porcentaje recordado a la primera, tiempo y tarjetas desbloqueadas.

## Algoritmo: FSRS-6

Se usa [`ts-fsrs`](https://github.com/open-spaced-repetition/ts-fsrs) 5.4.2 (MIT; la 6.x exige Node ≥ 24),
con los parámetros de `srs_parameters` (retención deseada 0,90, pasos `{1 min, 10 min}`, reaprendizaje
`{10 min}`, intervalo máximo, *fuzz*, pesos propios si se han optimizado). Los `interval[]` de Postgres se
convierten a pasos de ts-fsrs con `pgIntervalsToSteps()`. Las columnas FSRS de `srs_cards` corresponden 1:1 con la
tarjeta de ts-fsrs (`src/lib/srs/scheduler.ts`).

## Dos modos

### Con cuentas (Supabase configurado)

```
navegador ──GET  /api/vocabulario?lang&nivel&explicar──► loadQueue()
          ──POST /api/vocabulario/repaso {cardId, grade, expectedLastReview, durationMs}──► submitReview()
          ──POST /api/vocabulario/palabras {language, lemma}──► addLemma()   (botón del aula)
```

Todo va con el **cliente de sesión** del usuario (RLS y `auth.uid()`), nunca con `service_role`:

1. `srs_deck_stats()` → si hay menos nuevas que el cupo del día, `srs_add_from_bank(idioma, nivel, n)` añade las
   siguientes acepciones **publicadas** del banco de la fase 4, de la más básica y frecuente a la menos
   (nivel: el elegido en la página o el de la matrícula).
2. `get_review_queue()` (fase 1; redefinida en la migración 0011 para que las palabras añadidas desde el aula vayan
   antes que las del banco) → `srs_card_details(ids, idioma_explicación)`: palabra, pronunciación principal,
   traducciones (con español/inglés de reserva) y primer ejemplo publicado, en una sola consulta.
3. Al calificar, el servidor lee la tarjeta, calcula el nuevo estado con ts-fsrs y lo guarda con
   `apply_srs_review()` (SECURITY DEFINER, registra el repaso y la actividad diaria). `expectedLastReview` es el
   testigo de concurrencia: un doble clic o una segunda pestaña reciben **409** en lugar de duplicar el repaso.
   Si se gradúa una tarjeta de significado, `srs_unlock_siblings()`.

El usuario no puede modificar el estado de memoria por su cuenta: `UPDATE` sobre `srs_cards` solo permite
`suspended` y `buried_until` (fase 1), y las funciones nuevas son SECURITY INVOKER y no ejecutables por `anon`.

### Sin cuentas (modo local)

El entrenador funciona igual en el navegador con `LocalSrsStore` (localStorage, clave `vocabulario:v1:<idioma>`):
mazo de **100 palabras por idioma** (55 A1, 25 A2, 20 B1), revisadas a mano y ordenadas por temas (AFI amplio
en-US, fr-FR, es-ES; pinyin numérico como fuente de los tonos; ejemplo con traducción en cada una), cupo de 10 nuevas
al día y las mismas reglas de desbloqueo. **Solo se abren las palabras de tu nivel o inferiores** (A1 → 55, A2 → 80,
B1 o más → 100); las tarjetas ya empezadas se conservan si bajas de nivel. Las palabras que se añaden desde el aula
entran por delante de las del mazo. El mazo base está en `src/lib/srs/demo-deck.ts` y la ampliación por idioma en
`src/lib/srs/decks/{fr,en,es,zh}.ts`: las palabras nuevas se añaden **al final**, porque el id de cada tarjeta es su
posición.

#### Ampliación grande (más de 1000 palabras nuevas por idioma, A1 → C2)

Encima de esas 100 palabras, cada idioma tiene una ampliación de **más de 1000 palabras** repartidas por niveles, cada
una con su emoji o símbolo (se ve en el anverso y en la respuesta):

| Idioma | Nuevas | A1 | A2 | B1 | B2 | C1 | C2 |
|---|---|---|---|---|---|---|---|
| Francés | 1039 | 155 | 254 | 250 | 200 | 116 | 64 |
| Inglés | 1003 | 154 | 235 | 224 | 202 | 109 | 79 |
| Español | 1007 | 153 | 237 | 233 | 200 | 110 | 74 |
| Chino | 1031 | 160 | 245 | 241 | 192 | 115 | 78 |

Están en `src/lib/srs/decks/mil/<idioma>-{a,b,c}.ts` en un formato compacto de una línea por palabra
(`lema|categoría|fonética|traducciones 1|traducciones 2|emoji`, con cabeceras `# A1` … `# C2`; lo lee `parse.ts`).
Se descargan **bajo demanda**, solo el idioma que estudias (`ensureBigDeck()` en `demo-deck.ts`), y sus ids siguen tras
la base (`demo-fr-101`, `demo-fr-102`…), así que también aquí solo se añade al final. No llevan ejemplo, así que no
generan tarjeta de huecos; sí de escritura, escucha y, en chino, tonos. El chino usa como guía los niveles HSK 3.0
(1 → A1, 2 → A2, 3 → B1, 4 → B2, 5-6 → C1, 7-9 → C2), con pinyin en tonos de citación (一 = yi1, 不 = bu4) revisado
contra la lista oficial. Las nuevas entran **por nivel** (todas las A1 de la base y de la ampliación antes que las A2…),
y el nivel se elige en la barra superior del entrenador. `verificar:srs` comprueba que cada idioma supera las 1000,
que no se repite ningún lema con la base, que todas tienen traducción y que los tonos del chino cuadran con los
caracteres.

## Archivos

| Archivo | Contenido |
|---|---|
| `src/lib/srs/types.ts` | tipos, parámetros por defecto, `siblingTypes()` |
| `src/lib/srs/scheduler.ts` | ts-fsrs: `review()`, `preview()`, `retrievability()`, `formatInterval()`, `pgIntervalsToSteps()` |
| `src/lib/srs/answer.ts` | corrección tolerante (`checkAnswer`, `checkTones`) |
| `src/lib/srs/session.ts` | orden de la sesión |
| `src/lib/srs/content.ts` | huecos, distractores, filas SQL → tarjetas, tonos desde pinyin marcado |
| `src/lib/srs/local-store.ts` · `demo-deck.ts` | modo local |
| `src/lib/srs/server.ts` · `src/app/api/vocabulario/` | modo con cuentas |
| `src/components/vocabulary/` | interfaz (`trainer.tsx`) y estado (`use-trainer.ts`) |
| `supabase/migrations/20261210000011_entrenador_vocabulario.sql` | funciones SQL y origen `vocabulary_bank` |

## Pruebas

```bash
npm run verificar:srs            # 14 pruebas puras + 6 del servidor con un Supabase simulado
npm run verificar:entrenador-db  # migraciones + funciones SQL con RLS en PostgreSQL local
npm run build && npm run test:e2e   # incluye 4 pruebas de navegador del entrenador (modo local)
```

`verificar:entrenador-db` comprueba, con RLS activo: alta desde el banco (solo publicado, por nivel y frecuencia,
idempotente, con límite), detalle e idiomas de reserva, que no se desbloquea nada sin graduar, desbloqueo con y sin
ejemplo y con tonos en chino, estadísticas, alta por lema (sin borradores ni duplicados), prioridad de las palabras
del aula en la cola, que la memoria no se puede tocar con `UPDATE`, aislamiento entre usuarios y que `anon` no
puede ejecutar las funciones.

No verificado aquí: la ruta completa contra un proyecto Supabase real (PostgREST); está cubierta por partes (SQL en
PostgreSQL local y la lógica del servidor con un cliente simulado).

## Pendiente / ampliaciones

- Optimizar los pesos FSRS por usuario con su historial (`srs_review_logs` → `srs_parameters.weights`).
- Tarjetas `pronunciation` y `hanzi` (laboratorio de pronunciación y escritura de caracteres).
- Suspender/enterrar tarjetas desde la interfaz (las columnas ya están permitidas).
