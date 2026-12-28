import { searchPage, searchTerm } from "@/lib/live-search";
import { feedPage } from "@/lib/offers";

/**
 * Próxima parte das listas sem fim (usada por InfiniteOffers).
 * Busca: ?q=fone&cursor=2. Listas: ?categoria=casa&cursor=... (ou campanha=natal, cupom=1, brasil=1, fabricado=1, ou nada).
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const cursor = params.get("cursor") ?? "";
  if (params.has("q")) {
    const term = searchTerm(params.get("q")!);
    return Response.json(term ? await searchPage(term, cursor || undefined) : { offers: [], next: null });
  }
  return Response.json(
    await feedPage(
      {
        category: params.get("categoria") ?? undefined,
        campaign: params.get("campanha") ?? undefined,
        withCoupon: params.has("cupom") || undefined,
        inBrazil: params.has("brasil") || undefined,
        madeInBrazil: params.has("fabricado") || undefined,
      },
      cursor || undefined,
    ),
  );
}
