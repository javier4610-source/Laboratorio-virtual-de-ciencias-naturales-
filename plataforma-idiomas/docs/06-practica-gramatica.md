# Fase 6 · Práctica de gramática

Ruta: **`/gramatica`** (también `/gramatica?lang=fr&punto=fr.avoir.age` para abrir un punto concreto).

## Qué hace

1. **Vista general.** Los puntos gramaticales del idioma, agrupados por nivel MCER, con una barra de
   dominio (mejor sesión, % de ejercicios resueltos a la primera). Un punto está dominado con ≥ 80 %.
2. **Ficha del punto.** Título, la regla en ≤ 3 oraciones, la estructura y ejemplos con la voz de Lía
   (0.75× / 1× / 1.25×), traducción conmutable y pinyin en chino.
3. **Ejercicios** (cuatro tipos): elegir la opción, completar el hueco, ordenar las palabras y corregir
   una frase con un error.
4. **Retroalimentación en cuatro pasos**, la misma pedagogía que en el aula:
   - (a) valida el esfuerzo («¡Casi! Vas muy bien encaminado.»);
   - (b) señala el fragmento exacto que falla (diferencia por palabras; por caracteres en chino);
   - (c) explica la regla en el idioma de explicación, o la nota del error típico si se reconoce;
   - (d) pide otro intento. En el segundo, con una pista («empieza por «à…»»); al tercero se revela la respuesta.
5. **Resumen** con la puntuación, las frases para repasar y el progreso guardado en el navegador
   (`localStorage`, clave `gramatica:v1:<idioma>`).

## Contenido

`src/lib/grammar/content/{fr,en,es,zh}.ts` y sus ampliaciones `{fr,en,es,zh}-2.ts` (A1–B2) y `{fr,en,es,zh}-3.ts`
(B2–C2): **60 puntos (15 por idioma, de A0 a C2) y 330 ejercicios**, ordenados por nivel en la vista general.
Los puntos de la tercera tanda están enlazados con los módulos del curso guiado que tratan el mismo tema
(campo `code` del temario en `src/lib/course/syllabus/`), y Lía puede citarlos (`STATIC_GRAMMAR`).

| Idioma | Puntos |
|---|---|
| Francés | à + le → au · la edad con avoir · concordancia del adjetivo · ne… pas (pas de) · futur proche · passé composé con être · imparfait o passé composé · le/la/les y lui/leur · subjonctif tras il faut que · si + imparfait → conditionnel · **B2–C2:** estilo indirecto en pasado · c'est… qui / que · subjuntivo tras conjunciones · concordancia del participio con avoir · imperfecto y pluscuamperfecto de subjuntivo |
| Inglés | be para la edad · -s de tercera persona · a/an · presente continuo · comparativos · going to · pasado irregular · present perfect o past simple · primer condicional · pasiva · **B2–C2:** tercer condicional y wish · inversión · condicionales mixtos · subjuntivo formal · elipsis (so, do so, neither) |
| Español | estar para estados · nombres en -ma · gustar · hay o está · pretérito regular · pronombres lo/la/le/se lo · por o para · indefinido o imperfecto · subjuntivo tras querer que · si + imperfecto de subjuntivo · **B2–C2:** estilo indirecto · subjuntivo en oraciones temporales · valores de se · correlación de tiempos · atenuación y lítote |
| Chino | 吗 · 很 + adjetivo · clasificador 杯 · posesión con 的 · 了 · 在 (acción en curso) · 过 (experiencias) · 把 · comparaciones con 比 · 会 / 能 / 可以 · **B2–C2:** pasiva con 被 · 即使…也… y 无论…都… · 难道 y 何必 · chino clásico (之, 于, 以) · 固然…但… y 与其…不如… |

Los `code` coinciden con Los `code` coinciden con
`grammar_points.code` y con los `rule_code` que cita Lía, así que **cada corrección del aula muestra
«Practicar esta regla»**, que abre la ficha del punto.

Para añadir un punto: crea el objeto `GrammarPoint` en el archivo del idioma (explicaciones `es` y `en`,
ejercicios con `mistakes` para los errores típicos) y ejecuta `npm run verificar:gramatica`, que comprueba:

- que cada ejercicio tenga respuestas válidas;
- que las palabras de «ordenar» formen la respuesta;
- que cada error típico se reconozca y no sea una respuesta correcta;
- que todos los `rule_code` del catálogo tengan su práctica.

## Pruebas

```bash
npm run verificar:gramatica
```

```bash
npx playwright test e2e/gramatica.e2e.ts --trace off
```
