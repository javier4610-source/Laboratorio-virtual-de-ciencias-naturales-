import type { Metadata } from "next";
import { AvatarStudio } from "@/components/avatar/studio";
import { TargetLanguage } from "@/lib/tutor/schema";

export const metadata: Metadata = { title: "Tu avatar" };

export default async function AvatarPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const language = TargetLanguage.safeParse(params.lang);
  return <AvatarStudio language={language.success ? language.data : undefined} />;
}
