/**
 * Entrada de un turno de Lía a partir de la conversación guardada: perfil del estudiante,
 * modo de la sesión (libre o roleplay), estado del reintento y mensaje. Común al servidor
 * (/api/tutor) y a la versión estática que corre en el navegador.
 */
import type { ConversationRecord, TurnExtras } from "@/lib/server/store";
import { sessionFor } from "@/lib/roleplay/session";
import type { SessionContextInput } from "./prompt";

export const LANGUAGE_NAMES: Record<string, string> = {
  es: "español", en: "English", fr: "français", zh: "中文", pt: "português", de: "Deutsch", it: "italiano",
};

export interface TurnMessage {
  learnerText: string;
  sessionStart: boolean;
  requestedAnswer: boolean;
  modality: "text" | "voice";
  sttConfidence?: number;
}

/** Número de intento del mensaje actual respecto a los errores pendientes. */
export const currentAttempt = (conv: ConversationRecord) => (conv.state.pending.length ? conv.state.nextAttempt : 1);

export function buildTurnInput(conv: ConversationRecord, extras: TurnExtras, a: TurnMessage): SessionContextInput {
  return {
    learner: {
      nativeLanguage: conv.nativeLanguage,
      nativeLanguageName: LANGUAGE_NAMES[conv.nativeLanguage] ?? conv.nativeLanguage,
      targetLanguage: conv.language,
      targetVariant: conv.variant,
      level: conv.level,
      zhScript: conv.settings.zhScript,
      correctionIntensity: conv.settings.correctionIntensity,
      feedbackLanguageMode: conv.settings.feedbackLanguageMode,
      speechRateOverride: conv.settings.speechRateOverride,
      displayName: conv.settings.displayName,
    },
    session: sessionFor({ scenario: conv.scenario, nativeLanguage: conv.nativeLanguage, objectivesMet: conv.state.objectivesMet, tutorTurns: conv.tutorTurns }),
    retry: {
      pendingErrorIds: conv.state.pending.map((p) => p.id),
      pendingErrors: conv.state.pending,
      attemptNumber: currentAttempt(conv),
      learnerRequestedAnswer: a.requestedAnswer,
    },
    message: { text: a.learnerText, modality: a.modality, sttConfidence: a.sttConfidence, sessionStart: a.sessionStart },
    grammarCatalog: extras.grammarCatalog,
    canDoTargets: extras.canDoTargets,
    knownErrorPatterns: extras.knownErrorPatterns,
    learnerMemory: conv.memory,
    lexiconHints: extras.lexiconHints,
  };
}
