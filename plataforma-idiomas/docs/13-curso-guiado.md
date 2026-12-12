# 13 · Curso guiado por módulos (`/curso`)

El curso ordena todo el contenido de la academia en un recorrido único, de lo más básico a lo más
complejo, igual para los cuatro idiomas (inglés, francés, español y chino).

## Estructura

- **6 niveles** del MCER: A1, A2, B1, B2, C1 y C2.
- **6 módulos por nivel**, es decir **36 módulos por idioma**. Cada módulo tiene un objetivo
  comunicativo (por ejemplo, «Presentarse», «Contar el fin de semana», «Matizar una opinión») y un
  punto gramatical que va de las estructuras más sencillas (ser/estar, artículos, presente) a las más
  complejas (subjuntivo, voz pasiva, inversión, registros formales, partículas y complementos en chino).
- **4 pasos por módulo**:
  1. **Vocabulario**: las palabras del nivel repartidas en 6 bloques consecutivos (al menos 10
     por módulo), con traducción, pronunciación y audio. Primero van las de la ampliación, ordenadas por
     temas, y después las del mazo inicial.
  2. **Gramática**: explicación breve, tres ejemplos con audio (y pinyin en chino) y, si existe,
     enlace a los ejercicios de `/gramatica`.
  3. **Escucha**: 9 preguntas (6 palabras y 3 frases del módulo); se oye el audio y se elige la
     traducción. La puntuación se guarda.
  4. **Conversación**: «¿Cómo dirías…?»: el estudiante escribe o dice en voz alta la frase y se
     compara con el modelo (correcto, casi o inténtalo otra vez). Al final, enlace al aula con Lía en
     ese nivel.

## Navegación

- Botones **Paso anterior / Paso siguiente** dentro del módulo.
- Botones **Módulo anterior / Módulo siguiente** al pie: pasan de A1·6 a A2·1 (avisan de «¡nuevo
  nivel!») y así hasta C2·6, el final del curso.
- Pestañas de nivel y tarjetas de módulo en la vista general, con el progreso de cada uno.
- La dirección refleja el módulo (`/curso?lang=fr&nivel=A2&m=A2-3`), así que se puede compartir o
  guardar como marcador.

Un módulo queda **completado** al visitar sus cuatro pasos. El progreso se guarda en el navegador
(`localStorage`, clave `curso:v1:<idioma>`) y el botón «Continuar» lleva al último módulo abierto.

## Archivos

| Archivo | Contenido |
|---|---|
| `src/lib/course/syllabus/{en,fr,es,zh}.ts` | Temario: una línea por módulo (nivel, objetivo, punto gramatical, explicación, 3 ejemplos y código de ejercicio opcional) |
| `src/lib/course/index.ts` | Lectura del temario, reparto del vocabulario, preguntas de escucha y corrección de frases |
| `src/lib/course/progress.ts` | Progreso guardado |
| `src/components/course/` | Vista general (`course-app.tsx`) y módulo (`module-view.tsx`) |
| `scripts/verificar-curso.ts` | `npm run verificar:curso`: 36 módulos por idioma, ejemplos, códigos, vocabulario sin huecos ni repeticiones, escucha determinista |
| `e2e/curso.e2e.ts` | Prueba de interfaz: pasos, escucha, conversación, siguiente/anterior y cambio de nivel |
