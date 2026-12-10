/** GET /api/vocabulario?lang=fr&nivel=A1&explicar=es → cola de repaso del día (con cuentas). */
import { NextResponse, type NextRequest } from "next/server";
import { TargetLanguage } from "@/lib/tutor/schema";
import { loadQueue } from "@/lib/srs/server";
import { errorResponse, sessionDb } from "./_auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const language = TargetLanguage.safeParse(q.get("lang"));
  if (!language.success) return NextResponse.json({ error: "Idioma no válido." }, { status: 400 });
  const explainIn = /^[a-z]{2}$/.test(q.get("explicar") ?? "") ? q.get("explicar")! : "es";
  const session = await sessionDb();
  if (session.error) return session.error;
  try {
    return NextResponse.json(await loadQueue(session.db, language.data, { level: q.get("nivel"), explainIn }));
  } catch (e) {
    return errorResponse(e);
  }
}
