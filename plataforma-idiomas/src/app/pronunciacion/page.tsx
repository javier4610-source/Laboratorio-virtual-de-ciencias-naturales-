import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PronunciationLab } from "@/components/pronunciation/lab";
import { getCapabilities } from "@/lib/server/capabilities";
import { getAuthContext } from "@/lib/supabase/server";
import { TargetLanguage } from "@/lib/tutor/schema";

export const metadata: Metadata = { title: "Pronunciación" };
export const dynamic = "force-dynamic";

export default async function PronunciacionPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const auth = await getAuthContext();
  if (!auth.ok) redirect("/login?next=/pronunciacion");
  const language = TargetLanguage.safeParse(params.lang);
  const capabilities = getCapabilities();
  return (
    <PronunciationLab
      serverTts={capabilities.serverTts}
      serverStt={capabilities.serverStt}
      initialLanguage={language.success ? language.data : "fr"}
    />
  );
}
