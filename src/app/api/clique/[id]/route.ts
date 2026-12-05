import { getOffer, recordClick } from "@/lib/offers";
import { isDemoMode } from "@/lib/supabase";
import { after } from "next/server";

/** Registra um clique no botão da loja (enviado pelo navegador com sendBeacon). */
export async function POST(request: Request, { params }: RouteContext<"/api/clique/[id]">) {
  const { id } = await params;
  if (isDemoMode || !process.env.SUPABASE_SERVICE_ROLE_KEY) return new Response(null, { status: 204 });
  const offer = await getOffer(id);
  if (!offer) return new Response(null, { status: 404 });
  const referer = request.headers.get("referer");
  after(() => recordClick(offer.id, referer));
  return new Response(null, { status: 204 });
}
