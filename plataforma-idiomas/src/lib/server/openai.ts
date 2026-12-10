import "server-only";
import OpenAI from "openai";

export const openaiConfigured = () => Boolean(process.env.OPENAI_API_KEY);

let client: OpenAI | null = null;
export const getOpenAI = () => (client ??= new OpenAI());
