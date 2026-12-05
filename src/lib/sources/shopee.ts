import { createHash } from "node:crypto";
import { categorize } from "../catalog";
import { parsePrice } from "../format";
import type { OfferInput } from "../types";
import { SYNC_CONFIG } from "./config";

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

async function shopeeRequest<T>(query: string): Promise<T> {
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

/** Busca produtos na Shopee por palavra-chave (usada na sincronização e na busca ao vivo). */
export async function searchShopee(
  keyword: string,
  limit: number,
  minDiscount = 0,
  sortType = 2, // 1 = relevância, 2 = mais vendidos
): Promise<OfferInput[]> {
  const query = `{
    productOfferV2(keyword: ${JSON.stringify(keyword)}, sortType: ${sortType}, page: 1, limit: ${limit}) {
      nodes { itemId productName priceMin priceMax priceDiscountRate imageUrl offerLink productLink commissionRate shopName }
    }
  }`;
  const data = await shopeeRequest<{ productOfferV2: { nodes: ShopeeNode[] } }>(query);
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
  return offers;
}

export async function fetchShopeeOffers(): Promise<OfferInput[]> {
  const { keywords, perKeyword, minDiscount } = SYNC_CONFIG.shopee;
  const offers = new Map<string, OfferInput>();
  for (const keyword of keywords) {
    for (const o of await searchShopee(keyword, perKeyword, minDiscount)) offers.set(o.external_id, o);
  }
  return [...offers.values()];
}
