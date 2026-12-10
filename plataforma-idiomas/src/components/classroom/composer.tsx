"use client";
import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";
import { Loader2, Mic, SendHorizontal, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useDictation } from "@/lib/speech/use-dictation";
import { cn } from "@/lib/utils";

export interface ComposerHandle {
  fill: (text: string) => void;
  focus: () => void;
}

interface Props {
  disabled: boolean;
  awaitingRetry: boolean;
  language: string;
  variant: string;
  serverStt: boolean;
  onSend: (text: string, modality: "text" | "voice", confidence?: number) => void;
  onNotice: (message: string) => void;
}

export const Composer = forwardRef<ComposerHandle, Props>(function Composer(
  { disabled, awaitingRetry, language, variant, serverStt, onSend, onNotice },
  ref,
) {
  const [text, setText] = useState("");
  const areaRef = useRef<HTMLTextAreaElement>(null);

  useImperativeHandle(ref, () => ({
    fill: (t) => {
      setText(t);
      requestAnimationFrame(() => {
        areaRef.current?.focus();
        areaRef.current?.setSelectionRange(t.length, t.length);
      });
    },
    focus: () => areaRef.current?.focus(),
  }));

  const onVoice = useCallback((t: string, confidence?: number) => onSend(t, "voice", confidence), [onSend]);
  const dictation = useDictation({ serverStt, variant, onResult: onVoice, onError: onNotice });

  const submit = () => {
    if (!text.trim() || disabled) return;
    onSend(text, "text");
    setText("");
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-2 shadow-sm focus-within:ring-2 focus-within:ring-ring/40">
      <div className="flex items-end gap-2">
        <textarea
          ref={areaRef}
          lang={language}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          rows={1}
          maxLength={2000}
          placeholder={awaitingRetry ? "Vuelve a escribir tu frase aplicando la corrección…" : "Escribe tu respuesta…"}
          aria-label="Tu mensaje para Lía"
          data-testid="composer-input"
          className={cn(
            "field-sizing-content max-h-40 min-h-10 flex-1 resize-none bg-transparent px-3 py-2 text-[16px] leading-relaxed outline-none placeholder:text-muted-foreground",
            language === "zh" && "font-cjk",
          )}
        />
        <Tooltip>
          <TooltipTrigger asChild>
            <span>
              <Button
                type="button"
                variant={dictation.recording ? "danger" : "ghost"}
                size="icon"
                disabled={disabled || !dictation.supported || dictation.transcribing}
                onClick={() => (dictation.recording ? dictation.stop() : void dictation.start())}
                aria-label={dictation.recording ? "Detener grabación" : "Hablar"}
                aria-pressed={dictation.recording}
                data-testid="mic-button"
              >
                {dictation.transcribing ? <Loader2 className="animate-spin" /> : dictation.recording ? <Square /> : <Mic />}
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>
            {dictation.supported ? (dictation.recording ? "Pulsa para terminar" : "Habla con Lía") : "Tu navegador no permite dictado por voz"}
          </TooltipContent>
        </Tooltip>
        <Button type="button" size="icon" onClick={submit} disabled={disabled || !text.trim()} aria-label="Enviar" data-testid="send-button">
          <SendHorizontal />
        </Button>
      </div>
    </div>
  );
});
