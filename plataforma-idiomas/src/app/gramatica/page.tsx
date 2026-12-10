import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GrammarPractice } from "@/components/grammar/practice";
import { getCapabilities } from "@/lib/server/capabilities";
import { getAuthContext } from "@/lib/supabase/server";
import { TargetLanguage } from "@/lib/tutor/schema";

export const metadata: Metadata = { title: "Gramática" };
export const dynamic = "force-dynamic";

export default async function GramaticaPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const auth = await getAuthContext();
  if (!auth.ok) redirect("/login?next=/gramatica");
  const language = TargetLanguage.safeParse(params.lang);
  return (
    <GrammarPractice
      serverTts={getCapabilities().serverTts}
      initialLanguage={language.success ? language.data : "fr"}
      initialPoint={params.punto ?? null}
    />
  );
}
