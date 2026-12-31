import { recordLiveClick } from "@/lib/offers";
import { isDemoMode } from "@/lib/supabase";
import { after } from "next/server";

/** Lojas da busca ao vivo. O código do produto nelas é sempre numérico. */
const LIVE_SOURCES = ["shopee", "aliexpress"];

/** Registra um clique em produto da busca ao vivo, que não está no banco: /api/clique?loja=shopee&produto=123 */
export async function POST(request: Request) {
  const params = new URL(request.url).searchParams;
  const source = params.get("loja") ?? "";
  const externalId = params.get("produto") ?? "";
  if (!LIVE_SOURCES.includes(source) || !/^\d{1,20}$/.test(externalId)) return new Response(null, { status: 400 });
  if (isDemoMode || !process.env.SUPABASE_SERVICE_ROLE_KEY) return new Response(null, { status: 204 });
  const referer = request.headers.get("referer");
  after(() => recordLiveClick(source, externalId, referer));
  return new Response(null, { status: 204 });
}
