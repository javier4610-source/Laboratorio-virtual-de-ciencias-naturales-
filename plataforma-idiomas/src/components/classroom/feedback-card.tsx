"use client";
/**
 * Retroalimentación correctiva de Lía, en el orden pedagógico:
 *   (a) validación del esfuerzo · (b) dónde está el error · (c) la regla · (d) reintento.
 * Las correcciones y la respuesta modelo solo aparecen en el turno final validado.
 */
import Link from "next/link";
import { BookOpenCheck, CheckCircle2, Eye, Lightbulb, RotateCcw, Sparkles } from "lucide-react";
import { grammarPoint } from "@/lib/grammar/content";
import type { DeepPartial } from "@/lib/tutor/protocol";
import type { DetectedError, Feedback, Utterance } from "@/lib/tutor/schema";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const CATEGORY_LABEL: Record<DetectedError["category"], string> = {
  grammar: "Gramática",
  vocabulary: "Vocabulario",
  spelling: "Ortografía",
  accent_mark: "Tildes y acentos",
  word_order: "Orden de palabras",
  agreement: "Concordancia",
  verb_form: "Forma verbal",
  register: "Registro",
  pronunciation: "Pronunciación",
  tone: "Tono",
  character: "Carácter",
  measure_word: "Clasificador",
  pragmatics: "Uso comunicativo",
};

interface Props {
  feedback: DeepPartial<Feedback>;
  final: boolean;
  feedbackLanguage: string;
  awaitingRetry: boolean;
  canReveal: boolean;
  busy: boolean;
  onRetry: () => void;
  onReveal: () => void;
  renderModelAnswer: (u: Utterance) => React.ReactNode;
}

export function FeedbackCard({ feedback, final, feedbackLanguage, awaitingRetry, canReveal, busy, onRetry, onReveal, renderModelAnswer }: Props) {
  const errors = (feedback.errors ?? []).filter((e): e is DeepPartial<DetectedError> => !!e && e.addressed !== false);
  const hasErrors = errors.length > 0;

  return (
    <section
      lang={feedbackLanguage}
      aria-label="Corrección de Lía"
      data-testid="feedback-card"
      className={cn(
        "rounded-xl border p-4 text-[15px] leading-relaxed",
        hasErrors ? "border-warning/40 bg-warning/[0.06]" : "border-success/30 bg-success/[0.06]",
      )}
    >
      {/* (a) Validación del esfuerzo */}
      {feedback.encouragement && (
        <p className="flex gap-2" data-testid="feedback-encouragement">
          {hasErrors ? <Sparkles className="mt-1 size-4 shrink-0 text-warning" /> : <CheckCircle2 className="mt-1 size-4 shrink-0 text-success" />}
          <span>{feedback.encouragement}</span>
        </p>
      )}

      {/* (b) Dónde · (c) Por qué */}
      {errors.map((e, i) => (
        <div key={e.id ?? i} className="mt-3 rounded-lg bg-card/80 p-3 shadow-[0_0_0_1px_var(--border)]" data-testid="feedback-error">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            {e.category && <Badge tone="warning">{CATEGORY_LABEL[e.category]}</Badge>}
            {e.fragment && (
              <span className="text-sm">
                <span className="text-muted-foreground">Dónde: </span>
                <mark className="error-mark rounded px-1 font-medium" data-testid="feedback-fragment">{e.fragment}</mark>
              </span>
            )}
          </div>
          {e.explanation && <p data-testid="feedback-explanation">{e.explanation}</p>}
          {e.hint && (
            <p className="mt-1.5 flex gap-2 text-sm text-muted-foreground" data-testid="feedback-hint">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>{e.hint}</span>
            </p>
          )}
          {final && grammarPoint(e.rule_code) && (
            <Link
              href={`/gramatica?lang=${grammarPoint(e.rule_code)!.language}&punto=${encodeURIComponent(e.rule_code!)}`}
              className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              data-testid="practice-rule-link"
            >
              <BookOpenCheck className="size-4" /> Practicar esta regla
            </Link>
          )}
          {final && e.correction && (
            <p className="mt-2 flex items-center gap-2 text-sm" data-testid="feedback-correction">
              <CheckCircle2 className="size-4 shrink-0 text-success" />
              <span className="text-muted-foreground">Forma correcta:</span>
              <strong className="font-semibold text-success">{e.correction}</strong>
            </p>
          )}
        </div>
      ))}

      {final && feedback.model_answer && (
        <div className="mt-3 rounded-lg border border-success/30 bg-card p-3" data-testid="model-answer">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-success">Respuesta modelo</p>
          {renderModelAnswer(feedback.model_answer as Utterance)}
        </div>
      )}

      {/* (d) Reintento */}
      {final && feedback.retry_instruction && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
          <p className="mr-auto font-medium" data-testid="feedback-retry">{feedback.retry_instruction}</p>
          {awaitingRetry && (
            <>
              <Button size="sm" onClick={onRetry} disabled={busy} data-testid="retry-button">
                <RotateCcw /> Corregir mi frase
              </Button>
              {canReveal && (
                <Button size="sm" variant="ghost" onClick={onReveal} disabled={busy} data-testid="reveal-button">
                  <Eye /> Ver respuesta
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
