# 11 · Diseño de la interfaz

Rediseño visual de toda la plataforma (versión 0.13.0): una identidad propia, una navegación común
y color con significado (nivel, idioma, módulo). Todo es CSS y SVG propios: no hay imágenes externas,
así que la página pesa poco y se adapta al tema claro y oscuro.

## Identidad

- **Marca** (`src/components/brand/logo.tsx`): dos bocadillos que se superponen sobre un degradado
  índigo → violeta → coral. El nombre «Lía» va con el mismo degradado (`.text-brand-gradient`).
- **Paleta** (`src/app/globals.css`): además de los colores base, hay variables para
  - la marca: `--brand-1..3`;
  - los niveles del MCER: `--lvl-A0 … --lvl-C2`, del verde de los primeros pasos (A1) al dorado de la maestría (C2);
  - los idiomas: `--lang-en`, `--lang-fr`, `--lang-es` y `--lang-zh`.

  Cada variable tiene su versión para el tema oscuro.
- **Acento por contexto**: las clases `lvl-XX`, `lang-xx` o el estilo `accentStyle(var)` fijan `--accent-c`.
  Los componentes lo usan con `accent-chip`, `accent-solid`, `accent-text`, `accent-soft`, `accent-bar` y `card-lift`.
  Así, una misma tarjeta toma el color de su nivel, de su idioma o de su módulo.
- **Fondos de marca con texto blanco** (`.bg-brand-gradient`): usan tonos fijos e intensos en los dos temas, para que el contraste no dependa del tema.

## Navegación común

`AppBar` (`src/components/brand/app-bar.tsx`) está en todas las páginas. Muestra:
- la marca, que enlaza al inicio;
- los cinco módulos con su icono y su color, con el actual resaltado (`aria-current="page"`);
- el cambio de tema claro/oscuro.

Los enlaces conservan el idioma y, en aula y vocabulario, el nivel elegido. En móvil se ven solo los iconos (la barra se desliza) y el nombre del módulo actual. El catálogo de módulos (`src/lib/modules.ts`) es el mismo para la barra, la portada y el pie de página. La cabecera de cada módulo solo conserva sus propios controles: idioma, nivel, explicaciones…

## Páginas

| Página | Qué cambia |
|---|---|
| Inicio | Portada con ilustración (globo con saludos en los cuatro idiomas y su AFI o pinyin), cifras calculadas del contenido, tarjetas de idioma con su color y monograma, tarjetas de módulo, ruta de niveles A0 → C2 con lo que sabes hacer en cada uno, el método de corrección en cuatro pasos, llamada final y pie de página |
| Roleplay | Tarjetas con cabecera ilustrada en el color de su ámbito (comida, viajes, salud…), la primera frase útil de la escena en el idioma elegido, nivel de entrada y salida con color y filtro por nivel |
| Gramática | Cabecera ilustrada (bloques de palabras), barra de progreso, grupos por nivel con su insignia y temas con una franja del color del nivel |
| Vocabulario | Cabecera ilustrada (tarjetas con emoji), estadísticas con icono y color e insignia de nivel en cada tarjeta |
| Pronunciación | Cabecera ilustrada (onda de voz y micrófono) |
| Aula | Avatar de Lía con la marca; barra común en lugar de los enlaces sueltos a otros módulos |

Las ilustraciones (`src/components/brand/illustrations.tsx`: `HeroIllustration`, `CorrectionIllustration`,
`FlashcardsIllustration`, `BlocksIllustration`, `SoundIllustration`) y la cabecera reutilizable `PageHero`
usan las variables de color. Las animaciones (flotación suave, elevación de tarjetas) se desactivan con
`prefers-reduced-motion`.

## Accesibilidad

Revisado con axe (WCAG 2 A/AA) en inicio, roleplay, gramática, vocabulario, pronunciación y aula, en tema claro y oscuro: sin incidencias.

- Los textos de las insignias de color mezclan el acento con el color del texto para pasar 4,5:1.
- La marca de agua decorativa de las tarjetas de idioma va en `::after`, así que no cuenta como texto.
- Los idiomas se representan con su monograma (EN, FR, ES, 中), no con banderas, porque un idioma no es un país.
