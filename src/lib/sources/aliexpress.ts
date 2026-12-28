import { createHmac } from "node:crypto";
import { categorize } from "../catalog";
import { parsePrice } from "../format";
import { relevance } from "../terms";
import type { Collected, OfferInput } from "../types";
import { keywordsOf, SYNC_CONFIG, type SyncSlice } from "./config";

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
  product_video_url?: string;
  product_detail_url?: string;
  promotion_link?: string;
  target_sale_price?: string;
  target_original_price?: string;
  sale_price?: string;
  original_price?: string;
  commission_rate?: string;
  first_level_category_name?: string;
  promo_code_info?: { promo_code?: string; code_availabletime_end?: string; code_quantity?: string };
}

/** Cupom do produto que a API devolve, se ainda vale. */
function couponOf(p: AeProduct): { coupon_code: string | null; expires_at: string | null } {
  const none = { coupon_code: null, expires_at: null };
  const info = p.promo_code_info;
  const code = info?.promo_code?.trim();
  if (!code || info?.code_quantity === "0") return none;
  // A API não diz o fuso do horário. Lido como o da China, o cupom sai do site antes de vencer, nunca depois.
  const end = Date.parse(`${info?.code_availabletime_end?.replace(" ", "T")}+08:00`);
  if (Number.isNaN(end) || end <= Date.now()) return none;
  return { coupon_code: code, expires_at: new Date(end).toISOString() };
}

/**
 * Vídeo que o vendedor colocou no produto. Sempre em https, para tocar no site.
 * Só vale arquivo .mp4: em 28/12/2026 a API passou a mandar também endereços internos do AliExpress
 * (".../internalPullVideo?..."), que nunca respondem no navegador.
 */
function videoOf(p: AeProduct): string | null {
  const url = p.product_video_url?.trim().replace(/^(http:)?\/\//, "https://");
  return url && /^https:\/\/[^?#]+\.mp4([?#]|$)/i.test(url) ? url : null;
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

/**
 * O app em fase de teste aceita poucas chamadas por segundo. As chamadas desta instância
 * passam em fila, com um intervalo mínimo, e repetem quando a API pede para esperar.
 */
const MIN_GAP_MS = 1100;
let queue: Promise<unknown> = Promise.resolve();
let lastCall = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function aeRequest(method: string, extra: Record<string, string>) {
  const run = async () => {
    for (let attempt = 0; ; attempt++) {
      const wait = lastCall + MIN_GAP_MS - Date.now();
      if (wait > 0) await sleep(wait);
      lastCall = Date.now();
      try {
        return await aeRequestOnce(method, extra);
      } catch (err) {
        if (attempt < 3 && /ApiCallLimit/.test((err as Error).message)) {
          await sleep(1500 * (attempt + 1));
          continue;
        }
        throw err;
      }
    }
  };
  const p = queue.then(run, run);
  queue = p.catch(() => undefined);
  return p;
}

async function aeRequestOnce(method: string, extra: Record<string, string>) {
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
    // Sem limite, uma chamada presa seguraria a fila inteira.
    signal: AbortSignal.timeout(15_000),
  });
  const json = await res.json();
  if (!res.ok || json.error_response) {
    throw new Error(`AliExpress API: ${JSON.stringify(json.error_response ?? json).slice(0, 300)}`);
  }
  return json;
}

function toOffers(json: Record<string, unknown>, key: string, minDiscount: number): OfferInput[] {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const resp = (json as any)[key]?.resp_result;
  // 405 = nenhum produto. Outro código é erro, e não uma lista vazia.
  if (resp?.resp_code && ![200, 405].includes(Number(resp.resp_code))) {
    throw new Error(`AliExpress API: ${String(resp.resp_msg ?? resp.resp_code)}`);
  }
  const result = resp?.result;
  const raw = result?.products?.product ?? result?.products ?? [];
  const products: AeProduct[] = Array.isArray(raw) ? raw : [];
  const offers: OfferInput[] = [];
  for (const p of products) {
    const price = parsePrice(p.target_sale_price ?? p.sale_price);
    const oldPrice = parsePrice(p.target_original_price ?? p.original_price);
    if (!price || !p.promotion_link) continue;
    const discount = oldPrice && oldPrice > price ? ((oldPrice - price) / oldPrice) * 100 : 0;
    if (discount < minDiscount) continue;
    const video = videoOf(p);
    offers.push({
      source: "aliexpress",
      external_id: String(p.product_id),
      title: p.product_title,
      price,
      old_price: oldPrice && oldPrice > price ? oldPrice : null,
      image_url: p.product_main_image_url ?? null,
      // Sem vídeo que toque, o campo fica de fora e a gravação mantém o endereço bom que já existir.
      ...(video ? { video_url: video } : {}),
      store_name: "AliExpress",
      store_slug: "aliexpress",
      category_slug: categorize(p.product_title),
      affiliate_url: p.promotion_link,
      product_url: p.product_detail_url ?? null,
      commission_rate: parsePrice(p.commission_rate),
      ...couponOf(p),
    });
  }
  return offers;
}

const COMMON = {
  target_currency: "BRL",
  target_language: "PT",
  ship_to_country: "BR",
};

/**
 * Busca no catálogo inteiro do AliExpress (usada na busca ao vivo do site), por página.
 * A API às vezes devolve produtos sem relação com o termo (ex.: "furadeira" -> pantufas),
 * então ficam primeiro os que têm as palavras buscadas no título; os sem nenhuma não aparecem.
 */
export async function searchAliExpress(
  keyword: string,
  page: number,
): Promise<{ offers: OfferInput[]; more: boolean }> {
  const read = async (n: number) => {
    const json = await aeRequest("aliexpress.affiliate.product.query", {
      ...COMMON,
      keywords: keyword,
      page_no: String(n),
      page_size: "50",
      tracking_id: process.env.ALIEXPRESS_TRACKING_ID!,
    });
    return toOffers(json, "aliexpress_affiliate_product_query_response", 0);
  };
  // A primeira página lê duas da API, para ter mais candidatos na ordenação por relevância. As seguintes
  // leem uma só: a fila espaça as chamadas em mais de 1 segundo, e quem busca está esperando.
  const pages = await Promise.allSettled(page === 1 ? [read(1), read(2)] : [read(page + 1)]);
  if (pages.every((r) => r.status === "rejected")) throw (pages[0] as PromiseRejectedResult).reason;
  const last = pages[pages.length - 1];
  const more = last.status === "rejected" || last.value.length > 0;
  const seen = new Set<string>();
  const offers = pages
    .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    .filter((o) => !seen.has(o.external_id) && seen.add(o.external_id) && !SUSPECT_TITLE.test(o.title));

  const scored = offers
    .map((o) => ({ o, score: relevance(o.title, keyword) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return { offers: scored.map((x) => x.o), more };
}

export interface PriceUpdate {
  external_id: string;
  price: number;
  old_price: number | null;
  image_url: string | null;
  video_url: string | null;
  coupon_code: string | null;
  expires_at: string | null;
}

/**
 * Preço atual de produtos já cadastrados (até 50 por chamada).
 * Devolve só os produtos que a API ainda encontra; os ausentes estão fora do ar ou sem envio ao Brasil.
 */
export async function fetchAliExpressPrices(ids: string[]): Promise<PriceUpdate[]> {
  const json = await aeRequest("aliexpress.affiliate.productdetail.get", {
    ...COMMON,
    product_ids: ids.join(","),
    tracking_id: process.env.ALIEXPRESS_TRACKING_ID!,
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = (json as any).aliexpress_affiliate_productdetail_get_response?.resp_result;
  if (result && result.resp_code && Number(result.resp_code) !== 200 && Number(result.resp_code) !== 405) {
    throw new Error(`AliExpress API: ${String(result.resp_msg ?? result.resp_code)}`);
  }
  const raw = result?.result?.products?.product ?? [];
  const products: AeProduct[] = Array.isArray(raw) ? raw : [];
  const out: PriceUpdate[] = [];
  for (const p of products) {
    const price = parsePrice(p.target_sale_price ?? p.sale_price);
    if (!price) continue;
    const oldPrice = parsePrice(p.target_original_price ?? p.original_price);
    out.push({
      external_id: String(p.product_id),
      price,
      old_price: oldPrice && oldPrice > price ? oldPrice : null,
      image_url: p.product_main_image_url ?? null,
      video_url: videoOf(p),
      ...couponOf(p),
    });
  }
  return out;
}

/**
 * Diz se um produto sai do Brasil, pelo país de envio de cada variação.
 * Só é `true` quando todas saem daqui: com estoque também em outro país, o preço mostrado
 * pode ser o do envio de fora. Sem país informado em alguma, devolve `null` (não dá para saber).
 */
export function shipsFromBrazil(countries: (string | undefined)[]): boolean | null {
  const known = countries.map((c) => c?.trim().toUpperCase()).filter(Boolean);
  if (known.some((c) => c !== "BR")) return false;
  return known.length > 0 && known.length === countries.length ? true : null;
}

/** Confere na API de onde o produto é enviado. Uma chamada por produto (a API não aceita lote). */
export async function fetchAliExpressOrigin(productId: string): Promise<boolean | null> {
  const json = await aeRequest("aliexpress.affiliate.product.sku.detail.get", {
    ship_to_country: COMMON.ship_to_country,
    target_currency: COMMON.target_currency,
    target_language: COMMON.target_language,
    product_id: productId,
    need_deliver_info: "Yes",
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const outer = (json as any).aliexpress_affiliate_product_sku_detail_get_response?.result;
  // 405 = a API não encontra o produto para envio ao Brasil.
  if (Number(outer?.code) === 405) return null;
  if (!outer?.result) throw new Error(`AliExpress API: resposta sem variações: ${JSON.stringify(json).slice(0, 300)}`);
  // A API costuma embrulhar listas em um objeto com uma única chave.
  const info = outer.result.ae_item_sku_info ?? [];
  const skus = Array.isArray(info) ? info : Object.values(info).find(Array.isArray) ?? [];
  return shipsFromBrazil((skus as { ship_from_country?: string }[]).map((s) => s.ship_from_country));
}

/**
 * Títulos com marca ou personagem famoso, comuns em cópias não licenciadas.
 * Ficam fora da sincronização automática para não divulgar falsificação.
 */
export const SUSPECT_TITLE =
  /pok[eé]mon|pikachu|disney|pixar|marvel|homem-aranha|spider-?man|stitch|hello kitty|sanrio|kuromi|lego|nike|adidas|naruto|one piece|dragon ball|anime|barbie|harry potter|batman|minecraft|\bjbl\b|apple|iphone original|airpods|samsung original|xiaomi original|rolex|louis vuitton|gucci|chanel|makita|dewalt|bosch|stanley|ray-?ban|oakley|lacoste|tommy|calvin klein/i;

/** `deliveryDays` pede só produtos com entrega estimada em até esse número de dias. */
export async function fetchAliExpressOffers(slice: SyncSlice, deliveryDays?: number): Promise<Collected> {
  const { minDiscount, rounds } = SYNC_CONFIG.aliexpress;
  const offers = new Map<string, OfferInput>();
  let failures = 0;
  let lastError: unknown;
  for (const keyword of keywordsOf(slice)) {
    let found: OfferInput[];
    try {
      const json = await aeRequest("aliexpress.affiliate.product.query", {
        ...COMMON,
        keywords: keyword,
        page_no: String((slice.round % rounds) + 1),
        page_size: "50",
        sort: "LAST_VOLUME_DESC",
        ...(deliveryDays ? { delivery_days: String(deliveryDays) } : {}),
        tracking_id: process.env.ALIEXPRESS_TRACKING_ID!,
      });
      found = toOffers(json, "aliexpress_affiliate_product_query_response", minDiscount);
    } catch (err) {
      failures++;
      lastError = err;
      continue;
    }
    for (const o of found) {
      if (SUSPECT_TITLE.test(o.title)) continue;
      offers.set(o.external_id, o);
    }
  }
  if (offers.size === 0 && failures > 0) throw lastError;
  return {
    offers: [...offers.values()],
    warning: failures > 0 ? `${failures} palavras falharam. Último erro: ${(lastError as Error).message}` : undefined,
  };
}
