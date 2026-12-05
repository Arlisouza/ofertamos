import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

/** Sem Supabase configurado, o site roda em modo demonstração com ofertas de exemplo. */
export const isDemoMode = !url || !anonKey;

let publicClient: SupabaseClient | null = null;
let adminClient: SupabaseClient | null = null;

/** Cliente só de leitura (respeita RLS: vê apenas ofertas ativas). */
export function getPublicClient(): SupabaseClient | null {
  if (isDemoMode) return null;
  publicClient ??= createClient(url!, anonKey!, { auth: { persistSession: false } });
  return publicClient;
}

/** Cliente com permissão de escrita. Usar SOMENTE no servidor. */
export function getAdminClient(): SupabaseClient {
  if (!url || !serviceKey) {
    throw new Error(
      "Supabase não configurado: defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.",
    );
  }
  adminClient ??= createClient(url, serviceKey, { auth: { persistSession: false } });
  return adminClient;
}
