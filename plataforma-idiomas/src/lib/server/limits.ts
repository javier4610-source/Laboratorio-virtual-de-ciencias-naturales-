/**
 * Protección de una plataforma abierta (sin cuentas): cada turno con IA real cuesta dinero,
 * así que se limita por dirección IP y por día. Al superar el tope diario global, Lía sigue
 * respondiendo en modo demostración (gratis) hasta el día siguiente.
 *
 *   TUTOR_LIMIT_PER_HOUR   turnos por IP y hora   (por defecto 60)
 *   TUTOR_LIMIT_PER_DAY    turnos por IP y día    (por defecto 300)
 *   TUTOR_DAILY_LIMIT      turnos con IA en total por día (por defecto 3000; 0 = sin tope)
 *
 * Contadores en memoria: con una sola instancia (Render, Railway…) es suficiente.
 */
const num = (v: string | undefined, d: number) => (v && /^\d+$/.test(v) ? Number(v) : d);
const PER_HOUR = num(process.env.TUTOR_LIMIT_PER_HOUR, 60);
const PER_DAY = num(process.env.TUTOR_LIMIT_PER_DAY, 300);
const DAILY_AI = num(process.env.TUTOR_DAILY_LIMIT, 3000);

const HOUR = 3_600_000;
const day = () => new Date().toISOString().slice(0, 10);

const g = globalThis as unknown as { __tutorLimits?: { day: string; ai: number; ips: Map<string, number[]>; perDay: Map<string, number> } };
const st = (g.__tutorLimits ??= { day: day(), ai: 0, ips: new Map(), perDay: new Map() });

function rollDay() {
  const d = day();
  if (st.day !== d) {
    st.day = d;
    st.ai = 0;
    st.perDay.clear();
  }
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] || req.headers.get("x-real-ip") || "local").trim();
}

/** Registra un turno de esta IP; devuelve un mensaje si supera el límite. */
export function takeTurn(ip: string): string | null {
  rollDay();
  const now = Date.now();
  const recent = (st.ips.get(ip) ?? []).filter((t: number) => now - t < HOUR);
  const today = st.perDay.get(ip) ?? 0;
  if (recent.length >= PER_HOUR) return "Has enviado muchos mensajes seguidos. Descansa unos minutos y seguimos.";
  if (today >= PER_DAY) return "Has llegado al límite de práctica de hoy. ¡Vuelve mañana!";
  recent.push(now);
  st.ips.set(ip, recent);
  st.perDay.set(ip, today + 1);
  if (st.ips.size > 50_000) st.ips.delete(st.ips.keys().next().value!);
  return null;
}

/** ¿Queda presupuesto de IA hoy? Si sí, lo consume. */
export function takeAiTurn(): boolean {
  rollDay();
  if (DAILY_AI > 0 && st.ai >= DAILY_AI) return false;
  st.ai += 1;
  return true;
}

export const limitsSummary = () => ({ por_ip_hora: PER_HOUR, por_ip_dia: PER_DAY, ia_por_dia: DAILY_AI || "sin tope", ia_usada_hoy: st.ai });
