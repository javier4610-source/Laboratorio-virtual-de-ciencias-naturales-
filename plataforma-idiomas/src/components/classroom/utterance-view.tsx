"use client";
/**
 * Un enunciado en el idioma meta, multimodal:
 *   texto original · fonética sobre cada palabra (AFI, o pinyin por carácter) ·
 *   colores de tono · glosa al pasar el cursor · traducción conmutable ·
 *   resaltado palabra a palabra sincronizado con el audio.
 */
import { useEffect, useMemo, useState } from "react";
import { Languages, Pause, Volume2 } from "lucide-react";
import type { DeepPartial } from "@/lib/tutor/protocol";
import type { Token, Utterance } from "@/lib/tutor/schema";
import { tokenOffsets } from "@/lib/speech/timing";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ClassroomSettings } from "./settings";

interface Props {
  utterance: DeepPartial<Utterance>;
  language: string;
  settings: ClassroomSettings;
  activeToken: number | null; // índice resaltado; null = no se está reproduciendo
  speaking: boolean;
  onPlay?: () => void;
  onStop?: () => void;
  size?: "md" | "lg";
  testId?: string;
}

const isComplete = (u: DeepPartial<Utterance>): u is Utterance =>
  typeof u.text === "string" && Array.isArray(u.tokens) && u.tokens.every((t) => t && typeof t.surface === "string");

export function UtteranceView({ utterance, language, settings, activeToken, speaking, onPlay, onStop, size = "md", testId }: Props) {
  const [showTranslation, setShowTranslation] = useState(settings.showTranslation);
  const [altScript, setAltScript] = useState(false);
  useEffect(() => setShowTranslation(settings.showTranslation), [settings.showTranslation]);

  const isZh = language === "zh";
  const complete = isComplete(utterance);
  const text = utterance.text ?? "";

  const segments = useMemo(() => {
    if (!complete) return null;
    const tokens = utterance.tokens as Token[];
    const offsets = tokenOffsets(text, tokens);
    const altChars = utterance.text_alt_script ? Array.from(utterance.text_alt_script) : null;
    const sameLength = altChars && altChars.length === Array.from(text).length;
    let cursor = 0;
    return tokens.map((token, i) => {
      const gap = text.slice(cursor, offsets[i]);
      cursor = offsets[i] + token.surface.length;
      // Escritura alternativa (tradicional/simplificada) carácter a carácter cuando es 1:1.
      let surface = token.surface;
      if (altScript && sameLength) {
        const start = Array.from(text.slice(0, offsets[i])).length;
        surface = altChars!.slice(start, start + Array.from(token.surface).length).join("");
      }
      return { gap, token, surface, index: i };
    });
  }, [complete, utterance, text, altScript]);

  return (
    <div className="group/utt" data-testid={testId}>
      <div className="flex items-start gap-2">
        <p
          lang={language}
          className={cn(
            "flex-1 leading-[2.6] text-foreground",
            size === "lg" ? "text-xl" : "text-[17px]",
            isZh && "font-cjk tracking-wide",
            !settings.showPhonetics && "leading-relaxed",
          )}
        >
          {segments
            ? segments.map(({ gap, token, surface, index }) => (
                <span key={index}>
                  {gap}
                  {token.is_punctuation ? (
                    <span>{surface}</span>
                  ) : (
                    <TokenView
                      token={token}
                      surface={surface}
                      isZh={isZh}
                      settings={settings}
                      active={activeToken === index}
                    />
                  )}
                </span>
              ))
            : <span className="text-muted-foreground">{text}<span className="caret" /></span>}
        </p>
        {complete && (onPlay || onStop) && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="mt-1 text-muted-foreground hover:text-primary"
            aria-label={speaking ? "Detener audio" : "Escuchar"}
            onClick={speaking ? onStop : onPlay}
            data-testid="play-utterance"
          >
            {speaking ? <Pause /> : <Volume2 />}
          </Button>
        )}
      </div>

      {complete && (
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {settings.showPhonetics && utterance.phonetic && (
            <span className={cn("text-muted-foreground", isZh ? "font-sans" : "font-ipa")} data-testid="utterance-phonetic">
              {isZh ? utterance.phonetic : `/${utterance.phonetic}/`}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowTranslation((v) => !v)}
            className="inline-flex items-center gap-1 rounded text-xs font-medium text-primary/80 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-expanded={showTranslation}
            data-testid="toggle-translation"
          >
            <Languages className="size-3.5" />
            {showTranslation ? "Ocultar traducción" : "Traducción"}
          </button>
          {utterance.text_alt_script && (
            <button
              type="button"
              onClick={() => setAltScript((v) => !v)}
              className="rounded border border-border px-1.5 text-xs text-muted-foreground hover:text-foreground"
              title="Cambiar entre caracteres simplificados y tradicionales"
            >
              {altScript ? "简" : "繁"}
            </button>
          )}
        </div>
      )}
      {complete && showTranslation && (
        <p className="mt-1 border-l-2 border-primary/30 pl-3 text-[15px] text-muted-foreground" data-testid="utterance-translation">
          {utterance.translation}
        </p>
      )}
    </div>
  );
}

function TokenView({ token, surface, isZh, settings, active }: { token: Token; surface: string; isZh: boolean; settings: ClassroomSettings; active: boolean }) {
  const chars = Array.from(surface);
  const syllables = token.phonetic.trim().split(/\s+/);
  const perChar = isZh && syllables.length === chars.length;

  const body = perChar ? (
    chars.map((ch, k) => (
      <ruby key={k} className={cn(settings.toneColors && token.tones && `tone-${token.tones[k]}`)}>
        {ch}
        {settings.showPhonetics && <rt>{syllables[k]}</rt>}
      </ruby>
    ))
  ) : (
    <ruby>
      {surface}
      {settings.showPhonetics && <rt className={cn(!isZh && "font-ipa")}>{token.phonetic}</rt>}
    </ruby>
  );

  return (
    <Tooltip delayDuration={250}>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          data-token
          data-active={active || undefined}
          className={cn(
            "token cursor-help rounded-md px-[1px] transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            active && "bg-highlight text-highlight-foreground",
          )}
        >
          {body}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top">
        <div className="flex items-baseline gap-2">
          <span className={cn("text-base font-semibold", isZh && "font-cjk")}>{token.lemma ?? token.surface}</span>
          <span className={cn("text-muted-foreground", !isZh && "font-ipa")}>{isZh ? token.phonetic : `/${token.phonetic}/`}</span>
        </div>
        <div className="mt-0.5">{token.gloss}</div>
      </TooltipContent>
    </Tooltip>
  );
}
