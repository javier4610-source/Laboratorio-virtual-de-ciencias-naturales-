# Fase 8 · Laboratorio de pronunciación

Ruta: **`/pronunciacion`** (`?lang=fr|en|es|zh`).

## Secciones

1. **Sonidos.** Los contrastes que más cuestan a quien habla español o inglés. Cada uno trae su
   explicación, cómo colocar la boca y pares mínimos con audio y AFI/pinyin.

   | Idioma | Contrastes |
   |---|---|
   | Francés | [u]/[y], nasales [ɑ̃]/[ɔ̃], [ə]/[e] |
   | Inglés | [iː]/[ɪ], [θ]/[s], [æ]/[ʌ] |
   | Español | [ɾ]/[r], vocales puras, b = v |
   | Chino | el tono cambia la palabra, «zh»/«z» |

   Cada contraste se practica de dos formas:
   - **Entrena el oído**: 6 rondas; suena una palabra del par y eliges cuál fue.
   - **Ahora dilo tú**: grabas la palabra y se comprueba si se reconoce. Si se entiende la otra
     palabra del par, te lo dice: «Se entendió «rue», la otra palabra del par».
2. **Frases.** Modelo con karaoke palabra a palabra, AFI/pinyin y traducción. Al **leer en voz alta**,
   el reconocimiento de voz se alinea con la frase, palabra a palabra (carácter a carácter en chino):
   - en verde, las palabras entendidas;
   - marcadas, las que sonaron a otra cosa;
   - subrayadas en rojo, las que no se oyeron.

   La retroalimentación sigue los cuatro pasos:
   - (a) ánimo;
   - (b) qué palabras fallaron y cómo sonaron;
   - (c) el sonido y cómo articularlo;
   - (d) escuchar a 0.75× y repetir.
3. **Tonos (chino).** Ocho sílabas: mā/má/mǎ/mà y tāng/táng/tǎng/tàng.
   - Al decirla se capta la **curva de F0** del micrófono y se dibuja sobre la del tono esperado.
   - El laboratorio clasifica la curva como llana, ascendente, con valle o descendente.
   - Si el tono no coincide, explica qué forma tuvo tu voz y cómo producir la correcta.

## Cómo funciona

- `src/lib/pronunciation/pitch.ts`: F0 con **YIN**, en estos pasos:
  - diferencia cuadrática;
  - media acumulada normalizada;
  - umbral;
  - interpolación parabólica.

  La señal se decima a ~16 kHz. Después, `contourSemitones` toma el tramo sonoro más largo, rellena
  huecos, corrige saltos de octava y suaviza la curva.
- `src/lib/pronunciation/tones.ts`: clasifica la forma de la curva en semitonos relativos al propio
  hablante, así que funciona igual con voces graves y agudas. El tono neutro no se evalúa.
- `src/lib/pronunciation/use-mic-pitch.ts`: micrófono con Web Audio, una ventana cada 20 ms y 1,8 s de
  grabación. **El audio no sale del navegador.**
- `src/lib/pronunciation/scoring.ts`: alineación de la lectura (LCS) y los cuatro pasos.
- Reconocimiento de voz:
  - con `OPENAI_API_KEY`: `/api/speech/transcribe`, que hace una transcripción literal;
  - sin clave: el reconocimiento del navegador (Chrome, Edge, Safari).

  El reconocimiento no es un juez fonético: si una palabra no se reconoce, probablemente se alejó de la
  pronunciación esperada, y así se presenta.

## Pruebas

```bash
npm run verificar:pronunciacion
```

Usa señales sintéticas y comprueba que:

- la F0 tiene un error menor del 1 %, también con la fundamental débil;
- el silencio y el ruido no dan F0;
- los 4 tonos se reconocen en voz grave y aguda, con vibrato y ruido;
- la alineación de la lectura y la retroalimentación son correctas;
- todo el contenido tiene AFI/pinyin alineado.

```bash
npx playwright test e2e/pronunciacion.e2e.ts --trace off
```

Las pruebas de extremo a extremo simulan el reconocimiento de voz y un micrófono: un oscilador cuya
frecuencia sube, con la forma del 2.º tono. Así recorren la cadena real de Web Audio, YIN y el
clasificador en Chromium.
