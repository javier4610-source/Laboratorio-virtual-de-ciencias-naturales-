# 13 · Curso guiado por módulos (`/curso`)

El curso ordena todo el contenido de la academia en un recorrido único, de lo más básico a lo más
complejo, igual para los cuatro idiomas (inglés, francés, español y chino).

## Estructura

- **6 niveles** del MCER: A1, A2, B1, B2, C1 y C2.
- **6 módulos por nivel**, es decir **36 módulos por idioma**. Cada módulo tiene un objetivo
  comunicativo (por ejemplo, «Presentarse», «Contar el fin de semana», «Matizar una opinión») y un
  punto gramatical que va de las estructuras más sencillas (ser/estar, artículos, presente) a las más
  complejas (subjuntivo, voz pasiva, inversión, registros formales, partículas y complementos en chino).
- **5 pasos por módulo**:
  1. **Vocabulario**: las palabras del nivel repartidas en 6 bloques (entre 55 y 110 por módulo),
     con traducción, pronunciación y audio. Cada módulo recibe una parte equilibrada de las tres fuentes
     del nivel: la 1.ª ampliación (+1000 palabras), la 2.ª ampliación (+2000) y el mazo inicial.
  2. **Frases**: 8 oraciones completas por módulo, escritas para el nivel y el punto gramatical del
     módulo (288 por idioma). Las palabras del vocabulario aparecen subrayadas y muestran su traducción
     al pasar el cursor; cada frase tiene audio, traducción (que se puede ocultar para practicar) y, en
     chino, pinyin.
  3. **Gramática**: explicación breve, tres ejemplos con audio (y pinyin en chino) y, si existe,
     enlace a los ejercicios de `/gramatica`.
  4. **Escucha**: 12 preguntas (6 palabras, 3 ejemplos gramaticales y 3 frases del módulo); se oye el
     audio y se elige la traducción. La puntuación se guarda.
  5. **Conversación**: «¿Cómo dirías…?» con 5 frases (los 3 ejemplos y 2 frases del módulo): el
     estudiante escribe o dice en voz alta la frase y se compara con el modelo (correcto, casi o
     inténtalo otra vez). Al final, enlace al aula con Lía en ese nivel.

## Vocabulario por idioma

| Idioma | Base | 1.ª ampliación | 2.ª ampliación | Total |
|---|---|---|---|---|
| Francés | 100 | 1039 | 2011 | 3150 |
| Inglés | 100 | 1003 | 2009 | 3112 |
| Español | 100 | 1007 | 2007 | 3114 |
| Chino | 100 | 1031 | 2004 | 3135 |

La 2.ª ampliación se reparte así: A1 ≈ 250, A2 ≈ 330, B1 ≈ 400, B2 ≈ 400, C1 ≈ 340 y C2 ≈ 280. Está
en `src/lib/srs/decks/mil/{idioma}-{d,e,f}.ts`, con el mismo formato compacto que la 1.ª
(`{idioma}-{a,b,c}.ts`). Solo se añaden líneas al final, porque el identificador de cada palabra
depende de su posición. Las palabras también entran en el entrenador de `/vocabulario`, que las abre
según el nivel del estudiante.

## Navegación

- Botones **Paso anterior / Paso siguiente** dentro del módulo.
- Botones **Módulo anterior / Módulo siguiente** al pie: pasan de A1·6 a A2·1 (avisan de «¡nuevo
  nivel!») y así hasta C2·6, el final del curso.
- Pestañas de nivel y tarjetas de módulo en la vista general, con el progreso de cada uno.
- La dirección refleja el módulo (`/curso?lang=fr&nivel=A2&m=A2-3`), así que se puede compartir o
  guardar como marcador.

Un módulo queda **completado** al visitar sus cinco pasos. El progreso se guarda en el navegador
(`localStorage`, clave `curso:v1:<idioma>`) y el botón «Continuar» lleva al último módulo abierto.

## Archivos

| Archivo | Contenido |
|---|---|
| `src/lib/course/syllabus/{en,fr,es,zh}.ts` | Temario: una línea por módulo (nivel, objetivo, punto gramatical, explicación, 3 ejemplos y código de ejercicio opcional) |
| `src/lib/course/index.ts` | Lectura del temario, reparto del vocabulario, resaltado de palabras en las frases, preguntas de escucha y corrección |
| `src/lib/course/sentences/{en,fr,es,zh}.ts` | Frases completas: `módulo \| frase \| traducción` (en chino, `módulo \| frase \| pinyin \| traducción`), 8 por módulo |
| `src/lib/course/progress.ts` | Progreso guardado |
| `src/components/course/` | Vista general (`course-app.tsx`) y módulo (`module-view.tsx`) |
| `scripts/verificar-curso.ts` | `npm run verificar:curso`: 36 módulos por idioma, 8 frases por módulo con vocabulario enlazado, ejemplos, códigos, vocabulario de las dos ampliaciones sin huecos ni repeticiones, 12 preguntas de escucha deterministas |
| `e2e/curso.e2e.ts` | Prueba de interfaz: los cinco pasos (con las frases y su traducción plegable), escucha, conversación, siguiente/anterior y cambio de nivel |
