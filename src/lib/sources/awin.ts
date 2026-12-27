import { gunzipSync } from "node:zlib";
import Papa from "papaparse";
import { categorize, slugify } from "../catalog";
import { parsePrice } from "../format";
import type { Collected, OfferInput } from "../types";
import { SYNC_CONFIG } from "./config";

/**
 * Awin: feeds de produtos das lojas que aprovaram você.
 * No painel Awin: Ferramentas > Create-a-Feed. Escolha as lojas, formato CSV, e inclua as colunas:
 *   aw_product_id, product_name, aw_deep_link, search_price, rrp_price, product_price_old,
 *   merchant_image_url, aw_image_url, merchant_name, merchant_category, category_name
 * Copie a URL gerada e coloque em AWIN_FEED_URLS (várias URLs separadas por vírgula).
 */

type Row = Record<string, string | undefined>;

export function awinConfigured(): boolean {
  return Boolean(process.env.AWIN_FEED_URLS?.trim());
}

async function downloadCsv(url: string): Promise<string> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Awin feed HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  // Feeds podem vir comprimidos (gzip começa com 1f 8b).
  const raw = buf[0] === 0x1f && buf[1] === 0x8b ? gunzipSync(buf) : buf;
  return raw.toString("utf8");
}

export function parseAwinCsv(csv: string, maxRows: number, minDiscount: number): OfferInput[] {
  const { data } = Papa.parse<Row>(csv, { header: true, skipEmptyLines: true });
  const offers: OfferInput[] = [];

  for (const r of data) {
    if (offers.length >= maxRows) break;
    const id = r.aw_product_id;
    const title = r.product_name?.trim();
    const link = r.aw_deep_link;
    const price = parsePrice(r.search_price);
    if (!id || !title || !link || !price) continue;

    const oldPrice = parsePrice(r.rrp_price) ?? parsePrice(r.product_price_old);
    const discount = oldPrice && oldPrice > price ? ((oldPrice - price) / oldPrice) * 100 : 0;
    if (discount < minDiscount) continue;

    const merchant = r.merchant_name?.trim() || "Loja parceira";
    offers.push({
      source: "awin",
      external_id: id,
      title,
      price,
      old_price: oldPrice && oldPrice > price ? oldPrice : null,
      image_url: r.merchant_image_url || r.aw_image_url || null,
      store_name: merchant,
      store_slug: slugify(merchant),
      category_slug: categorize(title, r.merchant_category ?? r.category_name),
      affiliate_url: link,
      product_url: null,
      commission_rate: null,
      coupon_code: null,
    });
  }
  return offers;
}

export async function fetchAwinOffers(): Promise<Collected> {
  const urls = (process.env.AWIN_FEED_URLS ?? "")
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);
  const { maxPerFeed, minDiscount } = SYNC_CONFIG.awin;
  const all: OfferInput[] = [];
  for (const url of urls) {
    const csv = await downloadCsv(url);
    all.push(...parseAwinCsv(csv, maxPerFeed, minDiscount));
  }
  return { offers: all };
}
