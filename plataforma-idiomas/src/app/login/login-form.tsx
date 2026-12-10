"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  return (
    <form
      className="mt-5 space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        const { error } = await createBrowserSupabase().auth.signInWithOtp({
          email,
          options: { emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
        });
        setState(error ? "error" : "sent");
      }}
    >
      <input
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="tu@correo.com"
        className="h-11 w-full rounded-lg border border-input bg-background px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <Button className="w-full" disabled={state === "sending"}>{state === "sending" ? "Enviando…" : "Enviar enlace"}</Button>
      {state === "sent" && <p className="text-sm text-success">Revisa tu correo y abre el enlace.</p>}
      {state === "error" && <p className="text-sm text-danger">No se pudo enviar el enlace. Inténtalo de nuevo.</p>}
    </form>
  );
}
