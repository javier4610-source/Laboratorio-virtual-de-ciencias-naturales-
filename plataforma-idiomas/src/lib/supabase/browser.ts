"use client";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseAnonKey, supabaseUrl } from "./config";

export const createBrowserSupabase = () => createBrowserClient(supabaseUrl, supabaseAnonKey);
