import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Classroom } from "@/components/classroom/classroom";
import { getCapabilities } from "@/lib/server/capabilities";
import { getAuthContext } from "@/lib/supabase/server";
import { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";

export const metadata: Metadata = { title: "Aula" };
export const dynamic = "force-dynamic";

export default async function AulaPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const auth = await getAuthContext();
  if (!auth.ok) redirect("/login?next=/aula");

  const language = TargetLanguage.safeParse(params.lang);
  const level = CefrLevel.safeParse(params.nivel);
  return (
    <Classroom
      capabilities={getCapabilities()}
      initialLanguage={language.success ? language.data : "fr"}
      initialLevel={level.success ? level.data : "A1"}
    />
  );
}
