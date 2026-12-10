import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseConfigured, supabaseUrl } from "./config";
import { MemoryStore, SupabaseStore, type ConversationStore } from "@/lib/server/store";

/** Cliente con la sesión del usuario (cookies): respeta RLS. */
export async function createSessionClient() {
  const cookieStore = await cookies();
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) cookieStore.set(name, value, options);
        } catch {
          // Llamado desde un Server Component: el middleware refresca la sesión.
        }
      },
    },
  });
}

/** Cliente de servicio: solo en el servidor y SOLO tras verificar al usuario. */
function createServiceClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY");
  return createClient(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export type AuthContext =
  | { ok: true; userId: string | null; store: ConversationStore }
  | { ok: false; status: 401 };

const memoryStore = new MemoryStore();

export async function getAuthContext(): Promise<AuthContext> {
  if (!supabaseConfigured) return { ok: true, userId: null, store: memoryStore };
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getUser(); // valida el JWT con Supabase Auth
  if (!data.user) return { ok: false, status: 401 };
  return { ok: true, userId: data.user.id, store: new SupabaseStore(createServiceClient()) };
}
