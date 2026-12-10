/** POST /api/vocabulario/palabras → añade al repaso una palabra destacada en el aula. */
import { NextResponse } from "next/server";
import { z } from "zod";
import { TargetLanguage } from "@/lib/tutor/schema";
import { addLemma } from "@/lib/srs/server";
import { errorResponse, sessionDb } from "../_auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({ language: TargetLanguage, lemma: z.string().trim().min(1).max(80) });

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Petición no válida." }, { status: 400 });
  const session = await sessionDb();
  if (session.error) return session.error;
  try {
    return NextResponse.json(await addLemma(session.db, body.data.language, body.data.lemma));
  } catch (e) {
    return errorResponse(e);
  }
}
