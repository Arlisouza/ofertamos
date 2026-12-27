import { createHash } from "node:crypto";
import { categorize } from "../catalog";
import { parsePrice } from "../format";
import type { Collected, OfferInput } from "../types";
import { keywordsOf, SYNC_CONFIG, type SyncSlice } from "./config";

/**
 * Shopee Afiliados: Open API (GraphQL).
 * Credenciais: no painel affiliate.shopee.com.br, menu "Open API" (AppID e Secret).
 * Autenticação: Authorization: SHA256 Credential=AppId, Timestamp=ts, Signature=sha256(AppId+ts+payload+Secret)
 */
const ENDPOINT = "https://open-api.affiliate.shopee.com.br/graphql";

interface ShopeeNode {
  itemId: number | string;
  productName: string;
  priceMin: string;
  priceMax: string;
  priceDiscountRate: number | null;
  imageUrl: string;
  offerLink: string;
  productLink: string;
  commissionRate: string | null;
  shopName: string | null;
}

export function shopeeConfigured(): boolean {
  return Boolean(process.env.SHOPEE_APP_ID && process.env.SHOPEE_SECRET);
}

/** A API falha de vez em quando para um pedido que funciona logo depois, então repete antes de desistir. */
async function shopeeRequest<T>(query: string): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await shopeeRequestOnce<T>(query);
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

async function shopeeRequestOnce<T>(query: string): Promise<T> {
  const appId = process.env.SHOPEE_APP_ID!;
  const secret = process.env.SHOPEE_SECRET!;
  const payload = JSON.stringify({ query });
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha256")
    .update(`${appId}${timestamp}${payload}${secret}`)
    .digest("hex");

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${signature}`,
    },
    body: payload,
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok || json.errors?.length) {
    throw new Error(`Shopee API: ${JSON.stringify(json.errors ?? json).slice(0, 300)}`);
  }
  return json.data as T;
}

/** Máximo de produtos por página aceito pela API. */
const PAGE_SIZE = 50;

/** Busca uma página de produtos na Shopee por palavra-chave (usada na sincronização e na busca ao vivo). */
export async function searchShopee(
  keyword: string,
  { page = 1, sortType = 1, minDiscount = 0 }: {
    page?: number;
    /** 1 = relevância, 2 = mais vendidos */
    sortType?: number;
    minDiscount?: number;
  } = {},
): Promise<{ offers: OfferInput[]; more: boolean }> {
  const query = `{
    productOfferV2(keyword: ${JSON.stringify(keyword)}, sortType: ${sortType}, page: ${page}, limit: ${PAGE_SIZE}) {
      nodes { itemId productName priceMin priceMax priceDiscountRate imageUrl offerLink productLink commissionRate shopName }
      pageInfo { hasNextPage }
    }
  }`;
  const data = await shopeeRequest<{
    productOfferV2: { nodes: ShopeeNode[]; pageInfo: { hasNextPage: boolean } };
  }>(query);
  const offers: OfferInput[] = [];
  for (const n of data.productOfferV2.nodes) {
    const price = parsePrice(n.priceMin);
    if (!price || !n.offerLink) continue;
    const rate = n.priceDiscountRate ?? 0;
    if (rate < minDiscount) continue;
    const oldPrice = rate > 0 && rate < 100 ? Math.round((price / (1 - rate / 100)) * 100) / 100 : null;
    offers.push({
      source: "shopee",
      external_id: String(n.itemId),
      title: n.productName,
      price,
      old_price: oldPrice,
      image_url: n.imageUrl || null,
      store_name: "Shopee",
      store_slug: "shopee",
      category_slug: categorize(n.productName),
      affiliate_url: n.offerLink,
      product_url: n.productLink || null,
      commission_rate: n.commissionRate ? Number(n.commissionRate) : null,
      coupon_code: null,
    });
  }
  return { offers, more: data.productOfferV2.pageInfo.hasNextPage };
}

export async function fetchShopeeOffers(slice: SyncSlice): Promise<Collected> {
  const { minDiscount, pagesPerRound, rounds } = SYNC_CONFIG.shopee;
  const offers = new Map<string, OfferInput>();
  let failures = 0;
  let lastError: unknown;
  for (const keyword of keywordsOf(slice)) {
    const first = (slice.round % rounds) * pagesPerRound + 1;
    for (let page = first; page < first + pagesPerRound; page++) {
      try {
        const res = await searchShopee(keyword, { page, sortType: 2, minDiscount });
        for (const o of res.offers) offers.set(o.external_id, o);
        if (!res.more) break;
      } catch (err) {
        // Uma palavra com erro não derruba as outras.
        failures++;
        lastError = err;
        break;
      }
    }
  }
  if (offers.size === 0 && failures > 0) throw lastError;
  return {
    offers: [...offers.values()],
    warning: failures > 0 ? `${failures} palavras falharam. Último erro: ${(lastError as Error).message}` : undefined,
  };
}
