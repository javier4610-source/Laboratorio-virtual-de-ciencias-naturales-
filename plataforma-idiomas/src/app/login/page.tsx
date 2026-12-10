import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { supabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/aula";
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-6">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-sm">
        <p className="flex items-center gap-2 font-serif text-xl font-semibold"><GraduationCap className="size-6 text-primary" /> Academia Lía</p>
        {supabaseConfigured ? (
          <>
            <h1 className="mt-6 text-lg font-semibold">Entra con tu correo</h1>
            <p className="mt-1 text-sm text-muted-foreground">Te enviaremos un enlace para entrar sin contraseña.</p>
            {error && <p className="mt-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">El enlace no es válido o ha caducado.</p>}
            <LoginForm next={safeNext} />
          </>
        ) : (
          <>
            <p className="mt-6 text-sm text-muted-foreground">
              Las cuentas no están activadas en esta instalación (faltan las variables de Supabase). Puedes usar el aula sin registrarte.
            </p>
            <Link href="/aula" className="mt-4 inline-block font-medium text-primary hover:underline">Ir al aula</Link>
          </>
        )}
      </div>
    </main>
  );
}
