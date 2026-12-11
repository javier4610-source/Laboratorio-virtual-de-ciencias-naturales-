"use client";
/** Mensaje del estudiante con los errores subrayados en su posición exacta. */
import { Mic } from "lucide-react";
import type { DetectedError } from "@/lib/tutor/schema";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { CATEGORY_LABEL } from "./feedback-card";

export function LearnerBubble({ text, modality, errors, language, avatar }: { text: string; modality: "text" | "voice"; errors: DetectedError[]; language: string; avatar?: React.ReactNode }) {
  // Tramos no solapados, ordenados por posición.
  const spans = errors
    .filter((e) => e.start >= 0 && text.slice(e.start, e.start + e.fragment.length) === e.fragment)
    .sort((a, b) => a.start - b.start)
    .filter((e, i, arr) => i === 0 || e.start >= arr[i - 1].start + arr[i - 1].fragment.length);

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  spans.forEach((e, i) => {
    if (e.start > cursor) parts.push(text.slice(cursor, e.start));
    parts.push(
      <Tooltip key={i} delayDuration={150}>
        <TooltipTrigger asChild>
          <span
            tabIndex={0}
            data-testid="learner-error"
            className={cn("learner-error rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", `severity-${e.severity}`, !e.addressed && "opacity-70")}
          >
            {e.fragment}
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <p className="font-medium">{CATEGORY_LABEL[e.category]}</p>
          {e.addressed ? <p className="mt-0.5 text-muted-foreground">{e.hint || e.explanation}</p> : <p className="mt-0.5 text-muted-foreground">Lo repasaremos más adelante.</p>}
        </TooltipContent>
      </Tooltip>,
    );
    cursor = e.start + e.fragment.length;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));

  return (
    <div className="flex items-start justify-end gap-3" data-testid="learner-message">
      <div className="max-w-[85%] rounded-2xl rounded-br-md bg-learner px-4 py-2.5 text-[16px] leading-relaxed text-learner-foreground shadow-sm">
        <p lang={language} className={cn(language === "zh" && "font-cjk")}>{parts}</p>
        {modality === "voice" && (
          <p className="mt-1 flex items-center gap-1 text-xs opacity-70">
            <Mic className="size-3" /> Transcrito de tu voz
          </p>
        )}
      </div>
      {avatar}
    </div>
  );
}
