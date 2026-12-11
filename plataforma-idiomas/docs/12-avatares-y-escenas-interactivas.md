# 12 · Avatares y escenas interactivas

## Avatares

- **Lía** tiene un retrato fijo (`LIA` en `src/lib/avatar/types.ts`). Aparece en cada mensaje del aula,
  en el escenario lateral y en las escenas.
- **El estudiante** diseña el suyo en `/avatar`: tono de piel (8), forma de la cara (4), peinado (9),
  color de pelo (10), color de ojos (6), cejas (4), barba (5), gafas (4), pendientes (3), ropa (5),
  color de la ropa (10), fondo (8) y nombre. Cada opción se ve en miniatura con el resto del avatar.
  También hay botones «Aleatorio» y «Deshacer».
- El avatar se guarda en este navegador (`localStorage`, clave `avatar:v1`). No hace falta cuenta.
  Al leerlo se valida (`sanitizeAvatar`), así que un valor manipulado no puede inyectar nada en el SVG.
- La barra superior muestra el avatar del estudiante y enlaza con el estudio.

### El retrato (`src/components/avatar/portrait.tsx`)

Es un SVG por capas:

1. Fondo con degradado.
2. Pelo trasero.
3. Cuello y ropa.
4. Orejas.
5. Cabeza con luz radial y sombra de mandíbula.
6. Mejillas.
7. Barba.
8. Ojos con iris en degradado, pupila, dos brillos y sombra del párpado.
9. Cejas, nariz y boca.
10. Pelo delantero con mechones.
11. Gafas y pendientes.

Lo que lo hace parecer vivo:

- **Parpadeo**: un párpado del color de la piel se cierra cada 5,4 s.
- **Respiración y balanceo**: movimientos leves de los hombros y la cabeza.
- **Habla**: con `speaking`, la boca recorre ocho formas de visema (apertura y anchura, con dientes y
  lengua) y la cabeza asiente. En el aula se enciende mientras suena la voz de Lía (`speech.state.key`).
- **Expresiones** (`mood`):
  - `neutral`.
  - `happy`: sonrisa con dientes, cejas arriba y mejillas.
  - `thinking`: mirada de lado y una ceja alzada. Lía la pone mientras escribe; el estudiante, cuando
    debe reintentar.
  - `surprised`.

Con «reducir movimiento» se desactivan el parpadeo, el balanceo, la celebración y el confeti.

## Escenario (`src/components/avatar/stage.tsx`)

Lía y el estudiante aparecen frente a frente sobre un decorado ilustrado según la situación: aula,
cafetería, hotel o aeropuerto, estación, farmacia, oficina o servicios. En el ordenador el escenario va
en la columna lateral, con el papel de Lía como rótulo. En el móvil se muestra una tira compacta sobre
la conversación.

## Escenas más interactivas

- **«Prueba a decir»**: tres frases sugeridas, ordenadas para que primero salgan las que cumplen el
  siguiente objetivo pendiente. Un clic la pone en el cuadro de texto.
- **Pista**: indica el siguiente objetivo y una frase de ejemplo que lo cumple.
- Sugerencias y pistas usan las mismas pistas léxicas (`cues`) del guion de cada escena
  (`src/lib/roleplay/hints.ts`), de modo que siempre son coherentes con lo que el sistema reconoce.
- **Barra de progreso** de objetivos (`role="progressbar"`).
- **Celebración** al cumplir un objetivo: aviso «¡Objetivo cumplido!» con confeti, y Lía y el
  estudiante sonríen.
- En el móvil el resumen de la escena se pliega (título y progreso) y se despliega con «Objetivos».

## Pruebas

`e2e/avatar.e2e.ts` comprueba lo siguiente:

- Se crea el avatar, se guarda y se conserva al recargar.
- El avatar aparece en el escenario y junto a los mensajes del estudiante.
- La frase sugerida rellena el cuadro y, al enviarla, cumple el objetivo y lanza la celebración.
- La pista funciona.
- La boca de Lía se abre mientras habla.

Se revisó la accesibilidad (axe, WCAG 2 A/AA) de `/avatar`, `/roleplay` y `/aula` en tema claro y
oscuro, sin incidencias. En esta fase también se oscurecieron un poco los colores de los tonos del
chino en tema claro, para que el pinyin tenga contraste suficiente.

## Voz de Lía (0.14.1)

Lía usa una voz femenina suave.

- **Navegador** (`src/lib/speech/voices.ts`): los navegadores no dicen el género de cada voz, así que se
  deduce del nombre (voces de Windows, Edge, Chrome, macOS/iOS y Android). Las voces se puntúan así:
  - +100 si la voz es femenina;
  - −100 si es masculina;
  - +25 si es natural o neuronal;
  - +5 si coincide la variante exacta del idioma.

  La voz suena un 5 % más lenta, con un tono casi natural si es femenina. Si el dispositivo solo tiene
  voces masculinas, el tono sube (1,35) y el aula lo avisa.
- **Ajustes del aula → «Voz de Lía»**: lista las voces del idioma, con las femeninas primero, y tiene un
  botón «Probar». La elección se guarda por idioma en este navegador (`voz:v1`) y vale para todos los
  módulos.
- **Servidor** (con `OPENAI_API_KEY`): voz `shimmer`, la femenina más suave, con instrucciones de tono
  tranquilo y cálido.
- `npm run verificar:voces` comprueba la elección con nombres reales de voces de cada sistema.
