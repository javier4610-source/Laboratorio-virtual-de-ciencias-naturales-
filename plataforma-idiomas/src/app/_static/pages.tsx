"use client";
/**
 * Páginas de la versión estática (GitHub Pages). Sin servidor: Lía corre en el navegador
 * (con IA real si se configuró NEXT_PUBLIC_API_URL; si no, en modo demostración), la voz es la del
 * navegador y el progreso se guarda en este equipo.
 * Los parámetros de la URL se leen en el cliente (no hay searchParams en una exportación).
 */
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Classroom, type Capabilities } from "@/components/classroom/classroom";
import { warmUpTutorServer } from "@/components/classroom/use-tutor";
import { GrammarPractice } from "@/components/grammar/practice";
import { PronunciationLab } from "@/components/pronunciation/lab";
import { ScenarioPicker } from "@/components/roleplay/scenario-picker";
import { Trainer } from "@/components/vocabulary/trainer";
import { AvatarStudio } from "@/components/avatar/studio";
import { CourseApp } from "@/components/course/course-app";
import { scenarioBySlug } from "@/lib/roleplay/scenarios";
import { CefrLevel, TargetLanguage } from "@/lib/tutor/schema";

const CAPS: Capabilities = { engine: process.env.NEXT_PUBLIC_API_URL ? "claude" : "demo", serverTts: false, serverStt: false, accounts: false };

function useParams() {
  const p = useSearchParams();
  const lang = TargetLanguage.safeParse(p.get("lang"));
  const nivel = CefrLevel.safeParse(p.get("nivel"));
  return {
    language: lang.success ? lang.data : "fr",
    level: nivel.success ? nivel.data : null,
    get: (k: string) => p.get(k),
  } as const;
}

const Loading = () => <div className="min-h-dvh bg-background" aria-busy="true" />;
const withParams = (Inner: () => React.ReactNode) =>
  function Page() {
    useEffect(warmUpTutorServer, []);
    return <Suspense fallback={<Loading />}><Inner /></Suspense>;
  };

export const AulaStatic = withParams(function Aula() {
  const { language, level } = useParams();
  return <Classroom capabilities={CAPS} initialLanguage={language} initialLevel={level ?? "A1"} />;
});

export const RoleplayStatic = withParams(function Roleplay() {
  const { language, level, get } = useParams();
  const scenario = scenarioBySlug(get("escena"));
  if (!scenario) return <ScenarioPicker initialLanguage={language} />;
  return <Classroom key={scenario.slug} capabilities={CAPS} initialLanguage={language} initialLevel={level ?? scenario.minLevel} scenario={scenario} />;
});

export const GramaticaStatic = withParams(function Gramatica() {
  const { language, get } = useParams();
  return <GrammarPractice serverTts={false} initialLanguage={language} initialPoint={get("punto")} />;
});

export const PronunciacionStatic = withParams(function Pronunciacion() {
  const { language } = useParams();
  return <PronunciationLab serverTts={false} serverStt={false} initialLanguage={language} />;
});

export const VocabularioStatic = withParams(function Vocabulario() {
  const { language, level } = useParams();
  return <Trainer mode="local" serverTts={false} initialLanguage={language} initialLevel={level ?? "A1"} />;
});

export const AvatarStatic = withParams(function Avatar() {
  const p = useSearchParams();
  const lang = TargetLanguage.safeParse(p.get("lang"));
  return <AvatarStudio language={lang.success ? lang.data : undefined} />;
});

export const CursoStatic = withParams(function Curso() {
  const { language, level, get } = useParams();
  return <CourseApp initialLanguage={language} initialLevel={level} initialModule={get("m")} initialLesson={get("clase")} />;
});
