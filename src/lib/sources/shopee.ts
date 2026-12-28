import { createHash } from "node:crypto";
import { categorize } from "../catalog";
import { parsePrice } from "../format";
import type { Collected, OfferInput } from "../types";
import { keywordsOf, SYNC_CONFIG, type SyncSlice } from "./config";
import { magaluStoreName } from "./shopee-magalu";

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
async function shopeeRequest<T>(query: string, attempts = 3): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await shopeeRequestOnce<T>(query);
    } catch (err) {
      if (attempt >= attempts) throw err;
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
    signal: AbortSignal.timeout(15_000),
  });
  const json = await res.json();
  if (!res.ok || json.errors?.length) {
    throw new Error(`Shopee API: ${JSON.stringify(json.errors ?? json).slice(0, 300)}`);
  }
  return json.data as T;
}

/** O próprio título diz que é cópia: fica fora, para não divulgar falsificação. */
const COPY_TITLE = /r[ée]plica|primeira linha|(?<!\d)1 ?: ?1(?!\d)/i;

/** Máximo de produtos por página aceito pela API. */
const PAGE_SIZE = 50;

/** Busca uma página de produtos na Shopee por palavra-chave (usada na sincronização e na busca ao vivo). */
export async function searchShopee(
  keyword: string,
  { page = 1, sortType = 1, minDiscount = 0, attempts }: {
    page?: number;
    /** 1 = relevância, 2 = mais vendidos */
    sortType?: number;
    minDiscount?: number;
    /** Quantas vezes tentar cada chamada (padrão: 3). */
    attempts?: number;
  } = {},
): Promise<{ offers: OfferInput[]; more: boolean }> {
  return queryProducts(
    `keyword: ${JSON.stringify(keyword)}, sortType: ${sortType}, page: ${page}, limit: ${PAGE_SIZE}`,
    minDiscount,
    attempts,
  );
}

/** Lojas oficiais (Shopee Mall) que têm este nome e estão no programa de afiliados. */
export async function findShopeeOfficialShops(name: string): Promise<{ shopId: string; shopName: string }[]> {
  const data = await shopeeRequest<{
    shopOfferV2: { nodes: { shopId: number | string; shopName: string }[] };
  }>(`{
    shopOfferV2(keyword: ${JSON.stringify(name)}, shopType: [1], page: 1, limit: ${PAGE_SIZE}) {
      nodes { shopId shopName }
    }
  }`);
  return data.shopOfferV2.nodes.map((n) => ({ shopId: String(n.shopId), shopName: n.shopName }));
}

/** Uma página de produtos de uma loja da Shopee, dos mais vendidos para os menos. */
export async function listShopeeShop(shopId: string, page: number): Promise<{ offers: OfferInput[]; more: boolean }> {
  if (!/^\d+$/.test(shopId)) throw new Error(`Loja da Shopee inválida: ${shopId}`);
  return queryProducts(`shopId: ${shopId}, sortType: 2, page: ${page}, limit: ${PAGE_SIZE}`, 0, 2);
}

/** Um produto pelo número, com o link de afiliado. null = fora do programa de afiliados ou fora do ar. */
export async function findShopeeProduct(itemId: string): Promise<OfferInput | null> {
  if (!/^\d+$/.test(itemId)) return null;
  const { offers } = await queryProducts(`itemId: ${itemId}, page: 1, limit: 1`, 0, 2);
  return offers.find((o) => o.external_id === itemId) ?? null;
}

async function queryProducts(
  args: string,
  minDiscount: number,
  attempts?: number,
): Promise<{ offers: OfferInput[]; more: boolean }> {
  const query = `{
    productOfferV2(${args}) {
      nodes { itemId productName priceMin priceMax priceDiscountRate imageUrl offerLink productLink commissionRate shopName }
      pageInfo { hasNextPage }
    }
  }`;
  const data = await shopeeRequest<{
    productOfferV2: { nodes: ShopeeNode[]; pageInfo: { hasNextPage: boolean } };
  }>(query, attempts);
  const offers: OfferInput[] = [];
  for (const n of data.productOfferV2.nodes) {
    const price = parsePrice(n.priceMin);
    if (!price || !n.offerLink || COPY_TITLE.test(n.productName)) continue;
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
      store_name: magaluStoreName(n.shopName) ?? "Shopee",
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

/** O servidor corta a chamada em 5 minutos; parar antes garante que o que já foi lido seja gravado. */
const SYNC_BUDGET_MS = 150_000;

export async function fetchShopeeOffers(slice: SyncSlice): Promise<Collected> {
  const { minDiscount, pagesPerRound, rounds } = SYNC_CONFIG.shopee;
  const offers = new Map<string, OfferInput>();
  let failures = 0;
  let skipped = 0;
  const deadline = Date.now() + SYNC_BUDGET_MS;
  let lastError: unknown;
  // Cada rodada começa em uma palavra diferente: se o tempo acabar, não são sempre as mesmas que ficam de fora.
  const words = keywordsOf(slice);
  const shift = (slice.round * 17) % words.length;
  for (const keyword of [...words.slice(shift), ...words.slice(0, shift)]) {
    if (Date.now() > deadline) {
      skipped++;
      continue;
    }
    const first = (slice.round % rounds) * pagesPerRound + 1;
    for (let page = first; page < first + pagesPerRound; page++) {
      try {
        const res = await searchShopee(keyword, { page, sortType: 2, minDiscount, attempts: 2 });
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
    warning:
      failures + skipped > 0
        ? `${failures} palavras falharam e ${skipped} ficaram sem tempo. Último erro: ${(lastError as Error | undefined)?.message ?? "nenhum"}`
        : undefined,
  };
}
