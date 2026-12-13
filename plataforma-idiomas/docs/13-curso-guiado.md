# 13 · Curso guiado por módulos (`/curso`)

El curso ordena todo el contenido de la academia en un recorrido único, de lo más básico a lo más
complejo, igual para los cuatro idiomas (inglés, francés, español y chino).

## Estructura

- **6 niveles** del MCER: A1, A2, B1, B2, C1 y C2.
- **6 módulos por nivel**, es decir **36 módulos por idioma**. Cada módulo tiene un objetivo
  comunicativo (por ejemplo, «Presentarse», «Contar el fin de semana», «Matizar una opinión») y un
  punto gramatical que va de las estructuras más sencillas (ser/estar, artículos, presente) a las más
  complejas (subjuntivo, voz pasiva, inversión, registros formales, partículas y complementos en chino).
- **6 pasos por módulo**:
  1. **Clases**: seis clases con el método Assimil (ver la sección siguiente).
  2. **Vocabulario**: las palabras del nivel repartidas en 6 bloques (entre 55 y 110 por módulo),
     con traducción, pronunciación y audio. Cada módulo recibe una parte equilibrada de las tres fuentes
     del nivel: la 1.ª ampliación (+1000 palabras), la 2.ª ampliación (+2000) y el mazo inicial.
  3. **Frases**: 8 oraciones completas por módulo, escritas para el nivel y el punto gramatical del
     módulo (288 por idioma). Las palabras del vocabulario aparecen subrayadas y muestran su traducción
     al pasar el cursor; cada frase tiene audio, traducción (que se puede ocultar para practicar) y, en
     chino, pinyin.
  4. **Gramática**: explicación breve, tres ejemplos con audio (y pinyin en chino) y, si existe,
     enlace a los ejercicios de `/gramatica`.
  5. **Escucha**: 12 preguntas (6 palabras, 3 ejemplos gramaticales y 3 frases del módulo); se oye el
     audio y se elige la traducción. La puntuación se guarda.
  6. **Conversación**: «¿Cómo dirías…?» con 5 frases (los 3 ejemplos y 2 frases del módulo): el
     estudiante escribe o dice en voz alta la frase y se compara con el modelo (correcto, casi o
     inténtalo otra vez). Al final, enlace al aula con Lía en ese nivel.

## Vocabulario por idioma

| Idioma | Base | 1.ª ampliación | 2.ª ampliación | 3.ª · coloquial y jerga | Total |
|---|---|---|---|---|---|
| Francés | 100 | 1039 | 2011 | 1002 | 4152 |
| Inglés | 100 | 1003 | 2009 | 1036 | 4148 |
| Español | 100 | 1007 | 2007 | 1015 | 4129 |
| Chino | 100 | 1031 | 2004 | 1017 | 4152 |

La 2.ª ampliación se reparte así: A1 ≈ 250, A2 ≈ 330, B1 ≈ 400, B2 ≈ 400, C1 ≈ 340 y C2 ≈ 280. Está
en `src/lib/srs/decks/mil/{idioma}-{d,e,f}.ts`, con el mismo formato compacto que la 1.ª
(`{idioma}-{a,b,c}.ts`). Solo se añaden líneas al final, porque el identificador de cada palabra
depende de su posición. Las palabras también entran en el entrenador de `/vocabulario`, que las abre
según el nivel del estudiante.

### Expresiones coloquiales y jerga (3.ª ampliación)

Unas 1000 expresiones por idioma que se oyen en el día a día: muletillas, saludos informales,
reacciones, jerga juvenil y de internet, frases hechas y refranes. Van de A1 (las más sencillas, como
«¡qué guay!», *gonna* o 哈喽) a C2 (modismos, refranes y, en chino, *xiehouyu* y chengyu
coloquiales). Cada entrada indica su registro y su zona entre paréntesis: (fam.), (argot),
(malsonante), (vulgar), (EE. UU.), (R. U.), (España), (México), (Arg.), (norte), (jerga de
internet)… Así se distinguen el *verlan* francés, el argot británico y el estadounidense, las
variantes del español de España y de América y la jerga del norte y del sur de China.

- En el paso **Vocabulario** de cada módulo aparecen en su propia sección, «Expresiones coloquiales y
  jerga», con un aviso sobre las malsonantes.
- En `/vocabulario` llevan la etiqueta **Coloquial** al dar la vuelta a la tarjeta.
- La pronunciación se genera sin conexión: AFI con espeak-ng (inglés, francés y español) y pinyin con
  pypinyin (chino), revisada a mano en préstamos, siglas, polífonos y tonos neutros
  (`scripts/rellenar-fonetica.py` rellena las fonéticas marcadas con `*`).
- Archivos: `src/lib/srs/decks/mil/{idioma}-{g,h,i,j}.ts` (tanda 3, `COLLOQUIAL_WAVE`).

## Clases tipo Assimil

Cada módulo empieza con **seis clases**: diálogo, diálogo, repaso, diálogo, diálogo, repaso. Son
**216 clases por idioma** (864 en total, 576 de ellas con diálogo). La metodología sigue la del método Assimil. Los diálogos y
las notas son originales: no se copia el texto de ningún libro.

- **Diálogo completo** de 6 a 14 líneas, con el vocabulario acumulado del nivel. Tiene entre 2 y 4
  personajes y un tema cotidiano: saludos, familia, compras, viajes, trabajo, salud, noticias,
  debates… Cada línea va numerada y lleva:
  - su traducción, que se puede ocultar;
  - en chino, el pinyin, que también se puede ocultar;
  - en inglés, francés y español, la **pronunciación en AFI** debajo de la línea (también bajo las
    frases del ejercicio 1), que se oculta con el botón «Pronunciación»;
  - un botón para oírla.
- **Expresiones nuevas** en cada clase de diálogo: al menos tres frases hechas, muletillas o jerga
  que salen en el propio diálogo y que no se han presentado antes en el curso (unas 3000 en total:
  704 en francés, 864 en inglés, 829 en español y 638 en chino). Cada una tiene audio, pronunciación
  (AFI o pinyin) y traducción; los repasos vuelven a mostrar las de sus dos clases.
- **Audio por diálogo y por línea.** «Escuchar el diálogo» lee la conversación entera. Cada personaje
  tiene su propia voz (femenina o masculina según el reparto, con tono distinto si hay dos del mismo
  tipo), y hay modo «Lento». Las líneas y expresiones usan **voces neuronales pregeneradas** (Kokoro,
  modelo abierto con licencia Apache 2.0) guardadas como MP3 en `public/audio/`, mucho más naturales
  que las del sistema; si un texto cambia y su audio aún no se ha regenerado, se usa la voz del
  navegador (Web Speech) como respaldo.
- **Notas numeradas**, que remiten a las líneas del diálogo: gramática, usos y cultura.
- **Ejercicio 1 · ¿Qué significa?**: frases nuevas con las palabras de la clase; la traducción se
  descubre con un botón.
- **Ejercicio 2 · Completa**: huecos sacados del diálogo, con corrección tolerante a acentos.
- **Clases 3 y 6 · Repaso y segunda ola**: reúnen las notas y expresiones de las dos clases anteriores. La «segunda ola» propone
  traducir del español al idioma meta líneas de los diálogos ya estudiados.
- **Ilustración propia** (SVG) por tema: 31 escenas, como café, estación, hospital o debate.
- **Navegación**: los botones «Clase anterior» y «Clase siguiente» recorren las 216 clases y cruzan de
  módulo y de nivel. La URL guarda la clase (`/curso?lang=fr&m=A1-1&clase=2`).

Las traducciones y las notas están en español, salvo en el curso de español, donde están en inglés.

| Archivo | Contenido |
|---|---|
| `src/lib/course/lessons/{en,fr,es,zh}.ts` | 144 diálogos por idioma, en texto. Cada clase se declara así: `## A1-1 · Título · tema`; el reparto con `@ Nombre=f`; las líneas con `Nombre: texto \| traducción` (en chino: `texto \| pinyin \| traducción`); las notas con `> 1,3: nota`; los ejercicios con `? frase \| traducción`; las expresiones con `! expresión \| traducción` (en chino, `! expresión \| pinyin \| traducción`) |
| `src/lib/course/lessons/index.ts` | Lectura del formato, carga diferida por idioma, pronunciación y generación de huecos |
| `src/lib/course/lessons/pron/{en,fr,es}.ts` | Pronunciación AFI de cada línea y ejercicio (`A1-1.1:3\|…`), generada con `npm run generar:pron-clases` (espeak-ng, español peninsular, inglés estadounidense) |
| `public/audio/{idioma}/`, `src/lib/course/lessons/audio/{idioma}.ts` | Audio neuronal de cada línea y expresión, y su índice con la huella del texto. Se genera con `scripts/generar-audio-clases.py` (solo sintetiza lo que falta y borra lo que ya no se usa) |
| `src/lib/speech/dialogue.ts`, `use-dialogue.ts` | Reparto de voces por personaje y reproducción encadenada |
| `src/components/course/lessons-step.tsx`, `lesson-art.tsx` | Vista de la clase e ilustraciones |
| `scripts/verificar-clases.ts` | `npm run verificar:clases`. Comprueba: 4 diálogos por módulo; títulos sin repetir; al menos 3 expresiones nuevas por diálogo, presentes en él y sin repetirse en el curso; turnos alternos; reparto y número de líneas por nivel; notas con referencias válidas; ejercicios; en chino, una sílaba de pinyin por carácter; en los demás, AFI en cada línea; uso del vocabulario del nivel |

## Navegación

- Botones **Paso anterior / Paso siguiente** dentro del módulo.
- Botones **Módulo anterior / Módulo siguiente** al pie: pasan de A1·6 a A2·1 (avisan de «¡nuevo
  nivel!») y así hasta C2·6, el final del curso.
- Pestañas de nivel y tarjetas de módulo en la vista general, con el progreso de cada uno.
- La dirección refleja el módulo (`/curso?lang=fr&nivel=A2&m=A2-3`), así que se puede compartir o
  guardar como marcador.

Un módulo queda **completado** al visitar sus seis pasos. El progreso se guarda en el navegador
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
| `e2e/curso.e2e.ts` | Prueba de interfaz: las clases (seis clases, diálogo, traducción, notas, expresiones nuevas, ejercicios, repaso, clase siguiente/anterior cruzando de módulo, pinyin en chino), los seis pasos (con las frases y su traducción plegable), escucha, conversación, siguiente/anterior y cambio de nivel |
