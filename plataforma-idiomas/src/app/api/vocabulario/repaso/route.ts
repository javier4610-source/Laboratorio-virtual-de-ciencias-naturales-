/** POST /api/vocabulario/repaso → califica una tarjeta (FSRS en el servidor + apply_srs_review). */
import { NextResponse } from "next/server";
import { z } from "zod";
import { submitReview } from "@/lib/srs/server";
import { errorResponse, sessionDb } from "../_auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  cardId: z.uuid(),
  grade: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  expectedLastReview: z.iso.datetime({ offset: true }).nullable(),
  durationMs: z.number().int().min(0).max(3_600_000).nullable().default(null),
});

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Petición no válida." }, { status: 400 });
  const session = await sessionDb();
  if (session.error) return session.error;
  try {
    return NextResponse.json(await submitReview(session.db, body.data));
  } catch (e) {
    return errorResponse(e);
  }
}
