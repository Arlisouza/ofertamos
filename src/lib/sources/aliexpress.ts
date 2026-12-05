import { createHmac } from "node:crypto";
import { categorize } from "../catalog";
import { parsePrice } from "../format";
import type { OfferInput } from "../types";
import { SYNC_CONFIG } from "./config";

/**
 * AliExpress Affiliate API (AliExpress Open Platform).
 * Credenciais: crie um app "Affiliates API" em openservice.aliexpress.com (App Key e App Secret).
 * Tracking ID: no painel portals.aliexpress.com, menu Ferramentas > Tracking ID.
 * Assinatura: HMAC-SHA256 dos parâmetros ordenados (chave+valor), em hexadecimal maiúsculo.
 */
const ENDPOINT = "https://api-sg.aliexpress.com/sync";

interface AeProduct {
  product_id: number | string;
  product_title: string;
  product_main_image_url?: string;
  product_detail_url?: string;
  promotion_link?: string;
  target_sale_price?: string;
  target_original_price?: string;
  sale_price?: string;
  original_price?: string;
  commission_rate?: string;
  first_level_category_name?: string;
}

export function aliexpressConfigured(): boolean {
  return Boolean(
    process.env.ALIEXPRESS_APP_KEY &&
      process.env.ALIEXPRESS_APP_SECRET &&
      process.env.ALIEXPRESS_TRACKING_ID,
  );
}

export function signAliExpress(params: Record<string, string>, secret: string): string {
  const base = Object.keys(params)
    .sort()
    .map((k) => k + params[k])
    .join("");
  return createHmac("sha256", secret).update(base, "utf8").digest("hex").toUpperCase();
}

async function aeRequest(method: string, extra: Record<string, string>) {
  const params: Record<string, string> = {
    app_key: process.env.ALIEXPRESS_APP_KEY!,
    method,
    sign_method: "sha256",
    timestamp: String(Date.now()),
    ...extra,
  };
  params.sign = signAliExpress(params, process.env.ALIEXPRESS_APP_SECRET!);

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body: new URLSearchParams(params),
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok || json.error_response) {
    throw new Error(`AliExpress API: ${JSON.stringify(json.error_response ?? json).slice(0, 300)}`);
  }
  return json;
}

function toOffers(json: Record<string, unknown>, key: string, minDiscount: number): OfferInput[] {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = (json as any)[key]?.resp_result?.result;
  const raw = result?.products?.product ?? result?.products ?? [];
  const products: AeProduct[] = Array.isArray(raw) ? raw : [];
  const offers: OfferInput[] = [];
  for (const p of products) {
    const price = parsePrice(p.target_sale_price ?? p.sale_price);
    const oldPrice = parsePrice(p.target_original_price ?? p.original_price);
    if (!price || !p.promotion_link) continue;
    const discount = oldPrice && oldPrice > price ? ((oldPrice - price) / oldPrice) * 100 : 0;
    if (discount < minDiscount) continue;
    offers.push({
      source: "aliexpress",
      external_id: String(p.product_id),
      title: p.product_title,
      price,
      old_price: oldPrice && oldPrice > price ? oldPrice : null,
      image_url: p.product_main_image_url ?? null,
      store_name: "AliExpress",
      store_slug: "aliexpress",
      category_slug: categorize(p.product_title, p.first_level_category_name),
      affiliate_url: p.promotion_link,
      product_url: p.product_detail_url ?? null,
      commission_rate: parsePrice(p.commission_rate),
      coupon_code: null,
    });
  }
  return offers;
}

const COMMON = {
  target_currency: "BRL",
  target_language: "PT",
  ship_to_country: "BR",
};

/** Busca no catálogo inteiro do AliExpress (usada na busca ao vivo do site). */
export async function searchAliExpress(keyword: string, limit: number): Promise<OfferInput[]> {
  const json = await aeRequest("aliexpress.affiliate.product.query", {
    ...COMMON,
    keywords: keyword,
    page_no: "1",
    page_size: String(Math.min(limit, 50)),
    tracking_id: process.env.ALIEXPRESS_TRACKING_ID!,
  });
  return toOffers(json, "aliexpress_affiliate_product_query_response", 0);
}

export async function fetchAliExpressOffers(): Promise<OfferInput[]> {
  const { keywords, perKeyword, minDiscount } = SYNC_CONFIG.aliexpress;
  const offers = new Map<string, OfferInput>();
  for (const keyword of keywords) {
    const json = await aeRequest("aliexpress.affiliate.hotproduct.query", {
      ...COMMON,
      keywords: keyword,
      page_no: "1",
      page_size: String(Math.min(perKeyword, 50)),
      sort: "LAST_VOLUME_DESC",
      tracking_id: process.env.ALIEXPRESS_TRACKING_ID!,
    });
    for (const o of toOffers(json, "aliexpress_affiliate_hotproduct_query_response", minDiscount)) {
      offers.set(o.external_id, o);
    }
  }
  return [...offers.values()];
}
