import { getOffer, recordClick } from "@/lib/offers";
import { isDemoMode } from "@/lib/supabase";
import { after } from "next/server";

/** Link de saída: conta o clique e manda o visitante para a loja com o link de afiliado. */
export async function GET(request: Request, { params }: RouteContext<"/ir/[id]">) {
  const { id } = await params;
  const offer = await getOffer(id);
  if (!offer) return Response.redirect(new URL("/", request.url), 302);

  if (!isDemoMode && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const referer = request.headers.get("referer");
    after(() => recordClick(offer.id, referer));
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: offer.affiliate_url,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
