# 9 · Versión estática en GitHub Pages

La plataforma completa necesita un servidor Node (rutas `/api`, cuentas con Supabase, Lía con
Claude). GitHub Pages solo sirve archivos, así que se publica además una **versión estática** que
funciona entera en el navegador:

**https://javier4610-source.github.io/laboratorio-virtual-de-ciencias-naturales-/idiomas/**

(La raíz de ese sitio sigue siendo el Laboratorio Virtual de Ciencias Naturales.)

## Qué incluye

| Sección | En la versión estática |
| --- | --- |
| Aula con Lía | Modo demostración: el mismo motor guionizado que usa el servidor sin clave, ejecutado en el navegador (`src/lib/tutor/local-tutor.ts`). Corrección en cuatro pasos, AFI/pinyin, karaoke. |
| Roleplay | Las tres escenas, con objetivos y cierre. |
| Vocabulario | Repetición espaciada FSRS guardada en este navegador (`localStorage`). |
| Gramática | Completa (contenido y corrección son locales). |
| Pronunciación | Completa: voz y reconocimiento del navegador, tonos con el micrófono. |

No incluye: cuentas, sincronización entre dispositivos, Lía con IA real ni voz de servidor. Para eso
hay que desplegar la versión con servidor (`npm run build && npm start`, ver la guía de despliegue).

## Cómo se compila

```bash
NEXT_BASE_PATH=/laboratorio-virtual-de-ciencias-naturales-/idiomas npm run build:estatico   # → out/
```

- `STATIC_EXPORT=1` (lo pone el script) activa en `next.config.ts` `output: "export"`, `trailingSlash`
  y `pageExtensions: ["static.tsx"]`: solo se compilan `layout.static.tsx` y los `page.static.tsx`,
  así que las rutas `/api`, el inicio de sesión y `proxy.ts` quedan fuera.
- Las páginas estáticas (`src/app/_static/pages.tsx`) leen los parámetros de la URL en el cliente.
- `NEXT_PUBLIC_STATIC=1` hace que `useTutor` hable con el tutor local en lugar de `/api/tutor`.

El flujo `.github/workflows/deploy.yml` del repositorio compila esta versión después de las
pruebas del laboratorio de ciencias y la copia en `dist/idiomas/` antes de publicar.

## Service worker del laboratorio de ciencias

El laboratorio de ciencias instala un service worker en la raíz del sitio que respondía a
cualquier página con el propio laboratorio. Ahora (`scripts/sw-template.js` del repositorio):

- deja pasar a la red todo lo que esté bajo `./idiomas/`;
- si al instalarse una versión nueva hay una pestaña abierta en `./idiomas/` (controlada aún por
  un service worker antiguo, que mostraba el laboratorio), se activa sin esperar al aviso de
  actualización y recarga esa pestaña.

Si aun así aparece el laboratorio de ciencias en `/idiomas/`, basta recargar la página una vez.
