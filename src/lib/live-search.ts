import { cacheLife } from "next/cache";
import { aliexpressConfigured, searchAliExpress } from "./sources/aliexpress";
import { searchShopee, shopeeConfigured } from "./sources/shopee";
import type { OfferInput } from "./types";

export interface LiveResults {
  store: string;
  offers: OfferInput[];
}

/** Lojas com busca ao vivo no catálogo inteiro (só as que têm API oficial de afiliados). */
export const LIVE_STORES = [
  { slug: "shopee", name: "Shopee", configured: shopeeConfigured },
  { slug: "aliexpress", name: "AliExpress", configured: aliexpressConfigured },
];

/**
 * Busca ao vivo nas APIs das lojas. Fica em cache por algumas horas para cada termo,
 * para não estourar os limites das APIs. Uma loja com erro não derruba as outras.
 */
export async function liveSearch(query: string, store?: string): Promise<LiveResults[]> {
  "use cache";
  cacheLife("hours");

  const term = query.trim().toLowerCase().slice(0, 100);
  if (term.length < 2) return [];

  const tasks = LIVE_STORES.filter((s) => (!store || s.slug === store) && s.configured()).map(
    async (s): Promise<LiveResults> => {
      try {
        const offers =
          s.slug === "shopee" ? await searchShopee(term, 20, 0, 1) : await searchAliExpress(term, 20);
        return { store: s.name, offers };
      } catch (err) {
        console.error(`Busca ao vivo falhou na ${s.name}:`, (err as Error).message);
        return { store: s.name, offers: [] };
      }
    },
  );
  return Promise.all(tasks);
}
