import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Trainer } from "@/components/vocabulary/trainer";
import { getCapabilities } from "@/lib/server/capabilities";
import { getAuthContext } from "@/lib/supabase/server";
import { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";

export const metadata: Metadata = { title: "Vocabulario" };
export const dynamic = "force-dynamic";

export default async function VocabularioPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const auth = await getAuthContext();
  if (!auth.ok) redirect("/login?next=/vocabulario");
  const capabilities = getCapabilities();
  const language = TargetLanguage.safeParse(params.lang);
  const level = CefrLevel.safeParse(params.nivel);
  return (
    <Trainer
      mode={capabilities.accounts ? "cuenta" : "local"}
      serverTts={capabilities.serverTts}
      initialLanguage={language.success ? language.data : "fr"}
      initialLevel={level.success ? level.data : "A1"}
    />
  );
}
