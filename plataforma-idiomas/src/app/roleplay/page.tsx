import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Classroom } from "@/components/classroom/classroom";
import { ScenarioPicker } from "@/components/roleplay/scenario-picker";
import { getCapabilities } from "@/lib/server/capabilities";
import { getAuthContext } from "@/lib/supabase/server";
import { scenarioBySlug } from "@/lib/roleplay/scenarios";
import { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";

export const metadata: Metadata = { title: "Roleplay" };
export const dynamic = "force-dynamic";

export default async function RoleplayPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const auth = await getAuthContext();
  if (!auth.ok) redirect("/login?next=/roleplay");

  const parsed = TargetLanguage.safeParse(params.lang);
  const language = parsed.success ? parsed.data : "fr";
  const scenario = scenarioBySlug(params.escena);
  if (!scenario) return <ScenarioPicker initialLanguage={language} />;

  const level = CefrLevel.safeParse(params.nivel);
  return (
    <Classroom
      key={scenario.slug}
      capabilities={getCapabilities()}
      initialLanguage={language}
      initialLevel={level.success ? level.data : scenario.minLevel}
      scenario={scenario}
    />
  );
}
