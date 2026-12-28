import Papa from "papaparse";
import { categorize } from "../catalog";
import { parsePrice } from "../format";
import type { OfferInput } from "../types";

/**
 * Lista oficial de produtos da Shopee para afiliados (CSV atualizado uma vez por dia).
 * Copie o link em affiliate.shopee.com.br > Criativo > Feed de produto e coloque em SHOPEE_FEED_URLS
 * (várias URLs separadas por vírgula).
 *
 * A lista traz o país de FABRICAÇÃO informado pelo vendedor, e não de onde o produto é enviado.
 * O link que vem nela não tem o código de afiliado, então não pode ser usado no site.
 */

/** Atributo "país de origem" (fabricação) da Shopee. */
const COUNTRY_ATTRIBUTE = 100037;

interface Row {
  itemid?: string;
  title?: string;
  price?: string;
  sale_price?: string;
  image_link?: string;
  product_link?: string;
  global_category1?: string;
  global_item_attributes?: string;
}

export type FeedProduct = Omit<OfferInput, "affiliate_url">;

export function shopeeFeedConfigured(): boolean {
  return Boolean(process.env.SHOPEE_FEED_URLS?.trim());
}

/** O vendedor informou o Brasil como país de fabricação? */
export function madeInBrazil(attributes: string | undefined): boolean {
  if (!attributes) return false;
  try {
    const list = JSON.parse(attributes) as { attr_id: number; formatted_value?: string }[];
    return list.some((a) => a.attr_id === COUNTRY_ATTRIBUTE && /^bra[sz]il$/i.test(a.formatted_value?.trim() ?? ""));
  } catch {
    return false;
  }
}

/** Produtos fabricados no Brasil, sem repetição. Lê linha a linha para não guardar as descrições longas. */
export function parseShopeeFeed(csv: string): FeedProduct[] {
  const products = new Map<string, FeedProduct>();
  Papa.parse<Row>(csv, {
    header: true,
    skipEmptyLines: true,
    step: ({ data: r }) => {
      if (!madeInBrazil(r.global_item_attributes)) return;
      const price = parsePrice(r.sale_price) ?? parsePrice(r.price);
      const full = parsePrice(r.price);
      const title = r.title?.trim();
      if (!r.itemid || !title || !price || !r.image_link?.startsWith("http")) return;
      products.set(r.itemid, {
        source: "shopee",
        external_id: r.itemid,
        title,
        price,
        old_price: full && full > price ? full : null,
        image_url: r.image_link,
        store_name: "Shopee",
        store_slug: "shopee",
        category_slug: categorize(title, r.global_category1),
        product_url: r.product_link || null,
        commission_rate: null,
        coupon_code: null,
      });
    },
  });
  return [...products.values()];
}

export async function fetchShopeeFeed(): Promise<FeedProduct[]> {
  const urls = (process.env.SHOPEE_FEED_URLS ?? "").split(",").map((u) => u.trim()).filter(Boolean);
  const all = new Map<string, FeedProduct>();
  for (const url of urls) {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`Lista da Shopee: HTTP ${res.status}`);
    const csv = (await res.text()).replace(/^\uFEFF/, "");
    // Sem login ou com link vencido, a Shopee pode responder uma página ou um JSON no lugar da lista.
    if (!csv.slice(0, 2000).includes("global_item_attributes")) {
      throw new Error("Lista da Shopee: a resposta não é a lista de produtos. Copie o link de novo no painel.");
    }
    for (const p of parseShopeeFeed(csv)) all.set(p.external_id, p);
  }
  return [...all.values()];
}
