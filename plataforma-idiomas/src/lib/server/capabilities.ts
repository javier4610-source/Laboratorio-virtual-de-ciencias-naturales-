import "server-only";
import { claudeConfigured } from "@/lib/tutor/engine-claude";
import { openaiConfigured } from "./openai";
import { supabaseConfigured } from "@/lib/supabase/config";
import type { Capabilities } from "@/components/classroom/classroom";

export const getCapabilities = (): Capabilities => ({
  engine: claudeConfigured() ? "claude" : "demo",
  serverTts: openaiConfigured(),
  serverStt: openaiConfigured(),
  accounts: supabaseConfigured,
});
