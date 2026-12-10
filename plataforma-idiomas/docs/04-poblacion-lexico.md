# Fase 4 · Población del banco léxico

Objetivo: **≥ 5 000 unidades léxicas por idioma** (inglés, francés, español, chino), cada una con nivel MCER, pronunciación (AFI o pinyin con tonos), hasta 3 acepciones con definición sencilla, traducciones, un ejemplo de su nivel y *embedding* para la búsqueda semántica, repartidas exactamente según `cefr_level_specs` (migración 0001):

| A0 | A1 | A2 | B1 | B2 | C1 | C2 | Total |
|---|---|---|---|---|---|---|---|
| 150 | 550 | 800 | 1 000 | 1 100 | 800 | 600 | 5 000 |

## Estrategia en una frase

Las **listas** (frecuencias reales, programa HSK 3.0) deciden **qué** palabras entran; un **modelo** (Claude, por lotes) aporta **criterio pedagógico** para filtrarlas y nivelarlas y **redacta** las fichas; un **validador determinista** comprueba todo lo comprobable; y una **persona** revisa antes de publicar.

```mermaid
flowchart LR
  F["wordfreq + simplemma<br/>(en, fr, es)"] --> C[1 · candidatos]
  H["HSK 3.0<br/>(zh)"] --> C
  X["CEFRLex / Wiktextract<br/>(opcionales)"] -.-> C
  C --> T["2 · triaje<br/>Claude, lote"]
  T --> N["3 · nivelación<br/>cupos exactos"]
  N --> E["4 · enriquecimiento<br/>Claude, lote + repesca"]
  E --> V{validador}
  V -- errores --> E
  V --> S["5 · SQL idempotente"]
  S --> B[(Supabase)]
  E --> M["6 · embeddings<br/>text-embedding-3-small"] --> B
  B --> R["7 · informe + revisión humana<br/>draft → in_review → published"]
```

## Fuentes y licencias

| Fuente | Uso | Licencia | Estado de la comprobación |
|---|---|---|---|
| [wordfreq](https://github.com/rspeer/wordfreq) 3.1 | Frecuencia de formas (en, fr, es) | Código Apache-2.0; **datos CC BY-SA 4.0**, con créditos a SUBTLEX, OpenSubtitles y Google Books | Verificada en su README. Datos congelados en 2021 («unlikely to be updated again») |
| [simplemma](https://pypi.org/project/simplemma/) 2.0 | Lematización (formas → lemas) | MIT | Verificada (metadatos del paquete) |
| [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) | Lista HSK 3.0 (zh): niveles, pinyin numérico, tradicional, clasificadores, frecuencia | MIT | Verificada. Sus **significados** proceden de CC-CEDICT (CC BY-SA, sin verificar desde aquí): solo se usan como pista para el modelo, **no se guardan** |
| CEFRLex (FLELex, ELELex, EFLLex) | Nivel graduado opcional (en, fr, es) | **Sin verificar** (el servidor no era accesible desde este entorno) | Opcional. Revisar la licencia antes de un uso comercial |
| Wiktextract / kaikki.org | AFI de diccionario opcional | Contenido de Wiktionary (CC BY-SA); **sin verificar desde aquí** | Opcional. Sin él, el AFI lo genera el modelo y queda anotado para revisión |

**Implicaciones a revisar con asesoría legal antes de producción:**
1. *ShareAlike* de wordfreq: el banco guarda `frequency_rank` y `zipf_frequency` derivados. Si se considera una adaptación, esos datos deberían compartirse bajo CC BY-SA. Alternativa: guardar solo la banda de nivel y descartar las cifras.
2. Atribución: una página de créditos en la plataforma con wordfreq (y SUBTLEX, OpenSubtitles, Google Books), complete-hsk-vocabulary y, si se usan, CEFRLex y Wiktionary.
3. El contenido redactado por el modelo (definiciones, ejemplos, traducciones) no procede de ninguna lista. Se marca como `source = 'ia:<modelo>'`.

## Etapas

Todo se ejecuta con `npm run lexico -- <etapa> --idioma <en|fr|es|zh>`. Cada etapa lee y escribe en `datos/lexico/<idioma>/` (fuera del repositorio) y puede repetirse.

| # | Etapa | Entrada → salida | Qué hace |
|---|---|---|---|
| 0 | (Python) `exportar_frecuencias.py` | wordfreq → `frecuencias.jsonl` | 80 000 formas más frecuentes → lemas con simplemma → frecuencia sumada por lema. Restituye las elisiones del francés (`l` → `le`, `qu` → `que`) |
| 1 | `candidatos` | → `candidatos.jsonl` | en/fr/es: los 7 500 lemas más frecuentes (margen para el triaje) + nivel CEFRLex y AFI de Wiktextract si se aportan. zh: lista HSK 3.0 completa sin nombres propios |
| 2 | `triaje` | → `triaje.jsonl` | Claude por lotes de 100 palabras, esfuerzo bajo. Para cada una: ¿entra en un curso general? (fuera nombres propios, siglas, palabras extranjeras, restos), lema corregido si estaba mal lematizado (se funde con el existente), categoría y nivel estimado. El chino no pasa por triaje: el programa HSK ya está curado |
| 3 | `nivelar` | → `nivelado.jsonl` | Nivel con **cupos exactos** (ver abajo) |
| 4 | `enriquecer` | → `enriquecido.jsonl`, `rechazados.jsonl` | Claude por lotes de 10 fichas, esfuerzo medio, salida estructurada. Validación determinista; lo que falla se repite con una llamada normal que incluye los errores (repesca). Reanudable: un corte retoma el mismo lote y una nueva ejecución solo pide lo que falta |
| 5 | `sql` | → `carga-NNN.sql` | SQL idempotente en ficheros de 500 fichas |
| 6 | `embeddings` | → `embeddings-NNN.sql` | `text-embedding-3-small` (1536 dimensiones) de «lema (categoría): definición \| traducción» |
| 7 | `informe` | → `informe.md` | Cobertura por nivel, avisos frecuentes, equivalencia HSK observada y muestra de revisión |

### Nivelación (etapa 3)

Cada palabra reúne hasta cuatro estimaciones de nivel (escala 0–6 = A0–C2), que se ponderan así:

| Estimación | Peso | Notas |
|---|---|---|
| Lista graduada CEFRLex (si se aporta) | 0.5 | Nivel = primer nivel en que aparece la palabra |
| Orden HSK 3.0 (zh) | 0.6 | En chino la frecuencia no puntúa: el programa oficial manda y la frecuencia solo desempata dentro de cada nivel HSK |
| Nivel estimado por el modelo en el triaje | 0.5 | Aporta criterio pedagógico: «bonjour» o «kilómetro» se aprenden antes de lo que dice su frecuencia |
| Posición por frecuencia | 0.2 | |

Con la media ponderada se ordenan las palabras y se reparten los cupos en orden. Así el banco tiene **exactamente** las unidades de cada nivel. Se marcan para revisión las palabras cuyo nivel final se aleja dos o más niveles del que propone el modelo o la lista graduada.

**Equivalencia HSK observada** con datos reales (5 000 palabras):

| A0 | A1 | A2 | B1 | B2 | C1 | C2 |
|---|---|---|---|---|---|---|
| HSK 1 | HSK 1–2 | HSK 2–3 | HSK 3–4 | HSK 4–5 | HSK 5–6 | HSK 6 |

Con 5 000 palabras el banco cubre **HSK 1–6** (5 363 palabras en total). La banda HSK 7–9 (5 606 palabras más) requiere ampliar el objetivo, por ejemplo con `--objetivo 11000` (el excedente se reparte entre C1 y C2). Las etiquetas orientativas de `cefr_level_specs.external_equivalence` (fase 1: C1 ≈ HSK 7–8, C2 ≈ HSK 9) describen la competencia, no el contenido de este banco de 5 000.

### Calidad: validador y estados

El validador (`src/lib/lexico/validacion.ts`) clasifica cada problema en tres grupos:
- **Errores** (la ficha se vuelve a pedir): lema distinto, falta el AFI, traducciones o ejemplo vacíos, sílaba tónica fuera de rango, pinyin de la fuente ausente.
- **Avisos** (la ficha entra como `draft`): ejemplo que no contiene la palabra, ejemplo demasiado largo para su nivel, sustantivo sin género, género en inglés o chino, nivel lejos de su estimación.
- **Notas** (no cambian el estado): AFI generado por el modelo en lugar de tomado de un diccionario.

Estados en la base de datos:
- `draft`: tiene avisos, o es contenido simulado (**nunca sale de borrador**).
- `in_review`: listo para revisión humana.
- `published`: solo con `--publicar` tras la revisión. La búsqueda y el tutor solo ven lo publicado. Una recarga nunca despublica.

**Política de revisión recomendada:** A0–A1 se revisan al completo (son 700 fichas por idioma y lo que más se ve). Del resto, todos los borradores más una muestra del 10 % (el informe la lista). Si la muestra de un nivel supera un 5 % de fichas con fallos, se revisa el nivel entero.

### Idempotencia y seguridad de los datos

- Identificadores **UUID v5** deterministas a partir de idioma + fuente + referencia. Repetir la carga actualiza las mismas filas (comprobado: dos cargas producen las mismas filas).
- Las **acepciones nunca se borran**: las tarjetas SRS (`srs_cards.sense_id … on delete cascade`) de los estudiantes apuntan a ellas. Si cambia la definición, el *embedding* se invalida y se recalcula.
- Homógrafos (mismo lema y categoría, distinta lectura, p. ej. 行 xíng/háng): `homograph_index` estable.

## Coste orientativo

Precios de la API por lotes (50 % de descuento) para el modelo por defecto (`claude-opus-5-5`: 4 $/20 $ por millón de tokens de entrada/salida en tarifa normal). El prompt de sistema (~1 000 tokens) se cachea.

| Etapa | Peticiones por idioma | Tokens de salida (estimación) | Coste por idioma |
|---|---|---|---|
| Triaje (en/fr/es) | ~75 | ~0,4 M | ~4 $ |
| Enriquecimiento | ~500 | ~5 M (≈ 1 000 por ficha, razonamiento incluido) | ~50 $ |
| Embeddings | 1 por cada 512 acepciones | — | < 0,05 $ |

En total, **unos 200–250 $ por los cuatro idiomas**. Es una estimación: el razonamiento del modelo y la longitud real de las fichas varían. **Antes de lanzarlo completo, haz un piloto** con `--objetivo 200` en un idioma, revisa `informe.md` y mira el uso real en la consola de Anthropic. El modelo se cambia con `LEXICO_MODEL`.

## Cómo ejecutarlo (en tu ordenador)

**Requisitos:** Node.js 20.9 o superior, Python 3 (https://www.python.org/downloads/; en Windows marca «Add python.exe to PATH») y Git.

```bash
git clone -b claude/intelligent-rubin-19yarn https://github.com/javier4610-source/laboratorio-virtual-de-ciencias-naturales-.git
cd laboratorio-virtual-de-ciencias-naturales-/plataforma-idiomas
npm install
ant auth login        # o define ANTHROPIC_API_KEY
```

**1 · Piloto** (200 palabras de francés, unos 2–3 $):
```bash
npm run lexico:ejecutar -- --piloto
```
Revisa `datos/lexico/fr/informe.md` y el gasto en la consola de Anthropic.

**2 · Todo** (cuatro idiomas, 5 000 palabras cada uno):
```bash
npm run lexico:ejecutar
```
Cada lote de Claude puede tardar hasta una hora (la Batches API tiene un máximo de 24 h). Si cierras la terminal, vuelve a lanzar el mismo comando: retoma donde iba sin pagar de nuevo lo ya hecho.

Opciones:
- `--idiomas fr,zh`: solo esos idiomas.
- `--objetivo 11000`: más palabras por idioma.
- `--cargar`: además carga en Supabase; necesita `psql` y `DATABASE_URL`.
- Con `OPENAI_API_KEY` definida también calcula los *embeddings*; sin ella los omite.

Ese comando ejecuta por ti las etapas que siguen; también pueden lanzarse una a una:

```bash
python -m pip install -r scripts/lexico/requirements.txt
python scripts/lexico/exportar_frecuencias.py --idioma fr --salida datos/lexico/fr/frecuencias.jsonl
npm run lexico -- todo --idioma fr
```

Carga en Supabase (en orden: primero `carga-*`, después `embeddings-*`; se puede repetir):
```bash
for f in datos/lexico/*/carga-*.sql datos/lexico/*/embeddings-*.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"; done
```
En Windows (PowerShell):
```powershell
Get-ChildItem datos\lexico\*\carga-*.sql, datos\lexico\*\embeddings-*.sql | ForEach-Object { psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f $_.FullName }
```

Las fuentes opcionales se añaden en la etapa `candidatos`:
- AFI de diccionario: `--wiktextract datos/lexico/fr/kaikki-fr.jsonl.gz`.
- Nivel graduado: `--cefrlex FLELex.tsv --cefrlex-palabra word --cefrlex-niveles "A1=freq_A1,A2=freq_A2,B1=freq_B1,B2=freq_B2,C1=freq_C1,C2=freq_C2"`. Los nombres de columna dependen de la versión del fichero.

Otras opciones:
- `--traducciones-extra pt,de,it`: traduce también a esos idiomas de explicación.
- `--fichas-por-peticion 10`
- `--espera-ms 60000`: intervalo de consulta del lote.

## Verificación realizada

| Comprobación | Resultado |
|---|---|
| Datos reales: wordfreq + simplemma (en, fr, es) y lista HSK 3.0 (zh) | 12 000 lemas por idioma; HSK 3.0: 10 924 palabras sin nombres propios |
| Nivelación con datos reales (fr, zh) | Cupos exactos 150/550/800/1000/1100/800/600; en chino cada nivel MCER abarca 1–2 niveles HSK consecutivos |
| `npm run verificar:lexico` | Pinyin (ü, «ou», erhua, mayúsculas), cupos, prioridad del HSK, validador, UUID v5 y, contra una Batches API simulada: triaje, enriquecimiento, repesca, peticiones (esquema, caché, sin `fallbacks`) y SQL |
| `supabase/tests/probar_carga_lexico.sh` (fr + zh, 10 000 unidades con fichas y *embeddings* simulados) | Esquema completo + carga **dos veces** (idempotente) + restricciones (pinyin/tonos, pronunciación principal, *embeddings*) + nada simulado fuera de borrador + búsquedas por lema, pinyin sin tonos y vectorial |

La prueba con datos reales destapó un fallo de la fase 1, ya corregido en la migración `20261210000010_busqueda_ordenada.sql`: `search_lexicon` ordenaba los resultados por uuid, así que con miles de unidades «etre» no devolvía «être» ni «nihao» devolvía 你好.

**No verificado aquí:** llamadas reales a Claude y a OpenAI (no hay credenciales en este entorno) y las fuentes opcionales (kaikki.org y CEFRLex no son accesibles desde este entorno). Sus adaptadores siguen el formato documentado y deben probarse con un volcado real. El primer paso real recomendado es el piloto de 200 palabras.

### Limitaciones conocidas

- simplemma resuelve la ambigüedad sin contexto («fue» → *ser*, también de *ir*). Afecta solo a la frecuencia sumada, no al contenido.
- wordfreq pasa todo a minúsculas: los nombres propios llegan como candidatos y los elimina el triaje.
- Datos de frecuencia de 2021: palabras muy recientes quedan infrarrepresentadas.
