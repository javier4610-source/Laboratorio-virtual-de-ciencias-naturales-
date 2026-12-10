import "server-only";
import { NextResponse } from "next/server";
import { supabaseConfigured } from "@/lib/supabase/config";
import { createSessionClient } from "@/lib/supabase/server";
import { SrsError } from "@/lib/srs/server";

/**
 * Cliente de sesión para las rutas del entrenador. Sin Supabase el entrenador
 * funciona en el navegador (modo local) y estas rutas responden 404 «local».
 */
export async function sessionDb() {
  if (!supabaseConfigured) {
    return { error: NextResponse.json({ error: "Sin cuentas: el entrenador funciona en modo local.", mode: "local" }, { status: 404 }) };
  }
  const db = await createSessionClient();
  const { data } = await db.auth.getUser();
  if (!data.user) return { error: NextResponse.json({ error: "Inicia sesión para usar el entrenador." }, { status: 401 }) };
  return { db };
}

export function errorResponse(e: unknown) {
  if (e instanceof SrsError) return NextResponse.json({ error: e.message }, { status: e.status });
  console.error("[vocabulario]", e);
  return NextResponse.json({ error: "Error inesperado del entrenador." }, { status: 500 });
}
