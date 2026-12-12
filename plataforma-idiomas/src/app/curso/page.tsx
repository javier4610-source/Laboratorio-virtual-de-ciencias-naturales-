import type { Metadata } from "next";
import { CourseApp } from "@/components/course/course-app";
import { getCapabilities } from "@/lib/server/capabilities";
import { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";

export const metadata: Metadata = { title: "Curso guiado" };
export const dynamic = "force-dynamic";

export default async function CursoPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const language = TargetLanguage.safeParse(params.lang);
  const level = CefrLevel.safeParse(params.nivel);
  return (
    <CourseApp
      serverTts={getCapabilities().serverTts}
      initialLanguage={language.success ? language.data : "en"}
      initialLevel={level.success ? level.data : null}
      initialModule={params.m ?? null}
      initialLesson={params.clase ?? null}
    />
  );
}
