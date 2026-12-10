# 10 · Lía con IA real, abierta a todo el mundo (sin cuentas)

La IA necesita una clave de Anthropic, y una clave **no puede ir en GitHub Pages** (cualquiera la
leería). Por eso la IA vive en un pequeño servidor y la web de GitHub Pages le habla:

```
Navegador ──► GitHub Pages (/idiomas/, archivos)      ──►  servidor en Render (/api/tutor, clave secreta) ──► Claude
              si el servidor no responde → modo demostración en el navegador
```

Sin Supabase configurado no hay cuentas: cualquiera entra y practica. Las conversaciones viven en
la memoria del servidor (se pierden si se reinicia; el progreso de vocabulario y gramática se
guarda en el navegador de cada persona).

## Puesta en marcha (una vez)

1. **Clave de Anthropic**: en console.anthropic.com → API Keys → crear una. Pon un límite de
   gasto mensual en Billing (recomendado en una plataforma abierta).
2. **Render** (render.com, cuenta gratuita, iniciar sesión con GitHub):
   New → **Blueprint** → este repositorio → *Blueprint Path*: `plataforma-idiomas/render.yaml`
   → Render pide `ANTHROPIC_API_KEY`: pégala ahí → **Apply**. Tarda unos minutos.
   Comprueba `https://<tu-servicio>.onrender.com/api/estado` → `"motor": "claude"`.
3. **Conectar GitHub Pages**: en GitHub → Settings → Secrets and variables → Actions →
   pestaña *Variables* → New variable `IDIOMAS_API_URL` = `https://<tu-servicio>.onrender.com`.
   La próxima publicación ya usa la IA real.

La dirección de Render también es una versión completa de la plataforma con IA (sin pasar por
GitHub Pages).

## Protección de una plataforma abierta

| Variable | Por defecto | Qué hace |
| --- | --- | --- |
| `TUTOR_LIMIT_PER_HOUR` | 60 | turnos por persona (IP) y hora → después, «descansa unos minutos» |
| `TUTOR_LIMIT_PER_DAY` | 300 | turnos por persona y día |
| `TUTOR_DAILY_LIMIT` | 3000 (2000 en render.yaml) | turnos con IA de toda la plataforma al día; después responde la demo, gratis |
| `ALLOWED_ORIGINS` | GitHub Pages del proyecto | qué webs pueden usar la API (CORS); el resto recibe 403 sin gastar IA |
| `TUTOR_MODEL` / `TUTOR_EFFORT` | ver docs/02 | modelo y esfuerzo de la tutora |

`/api/estado` muestra el motor, los límites y cuántos turnos con IA se han usado hoy.
Prueba automática: `npm run build && npm run verificar:abierta`.

## Plan gratuito de Render

El servidor se duerme tras 15 minutos sin uso y tarda ~1 minuto en despertar. La web lo despierta
al abrirse y espera hasta 90 s el primer turno; si no llega, esa sesión sigue en modo demostración.
Con el plan *Starter* no se duerme.
