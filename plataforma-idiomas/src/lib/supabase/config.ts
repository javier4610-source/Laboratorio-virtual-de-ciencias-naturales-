export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
/** Sin estas variables la plataforma funciona sin cuentas (conversaciones en memoria). */
export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
