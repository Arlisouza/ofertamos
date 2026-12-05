import { deactivateStale, upsertOffers } from "./offers";
import { aliexpressConfigured, fetchAliExpressOffers } from "./sources/aliexpress";
import { awinConfigured, fetchAwinOffers } from "./sources/awin";
import { SYNC_CONFIG } from "./sources/config";
import { fetchShopeeOffers, shopeeConfigured } from "./sources/shopee";
import type { OfferInput } from "./types";

interface Source {
  name: string;
  configured: () => boolean;
  fetch: () => Promise<OfferInput[]>;
}

const SOURCES: Source[] = [
  { name: "shopee", configured: shopeeConfigured, fetch: fetchShopeeOffers },
  { name: "aliexpress", configured: aliexpressConfigured, fetch: fetchAliExpressOffers },
  { name: "awin", configured: awinConfigured, fetch: fetchAwinOffers },
];

export interface SyncResult {
  source: string;
  status: "ok" | "skipped" | "error";
  saved?: number;
  error?: string;
}

/** Busca ofertas em todas as lojas com API configurada. Uma loja com erro não trava as outras. */
export async function syncAll(only?: string): Promise<SyncResult[]> {
  const results: SyncResult[] = [];
  for (const source of SOURCES) {
    if (only && source.name !== only) continue;
    if (!source.configured()) {
      results.push({ source: source.name, status: "skipped" });
      continue;
    }
    try {
      const offers = await source.fetch();
      const saved = await upsertOffers(offers);
      await deactivateStale(source.name, SYNC_CONFIG.staleAfterHours);
      results.push({ source: source.name, status: "ok", saved });
    } catch (err) {
      results.push({ source: source.name, status: "error", error: (err as Error).message });
    }
  }
  return results;
}
