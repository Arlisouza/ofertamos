import { detectSource } from "./catalog";
import { parsePrice } from "./format";

export interface LinkPreview {
  source: string | null;
  title: string | null;
  image: string | null;
  price: number | null;
}

const MAX_BYTES = 1_500_000;

function meta(html: string, prop: string): string | null {
  const re = new RegExp(
    `<meta[^>]+(?:property|name|itemprop)=["']${prop}["'][^>]*content=["']([^"']+)["']|<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name|itemprop)=["']${prop}["']`,
    "i",
  );
  const m = html.match(re);
  return m ? decode(m[1] ?? m[2]) : null;
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

/**
 * Lê título, imagem e preço de um link de loja (tags Open Graph).
 * Só aceita links das lojas conhecidas, para o servidor não buscar endereços arbitrários.
 */
export async function previewLink(url: string): Promise<LinkPreview> {
  const source = detectSource(url);
  if (!source) return { source: null, title: null, image: null, price: null };

  const res = await fetch(url, {
    redirect: "follow",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; OfertamosBot/1.0)",
      "Accept-Language": "pt-BR,pt;q=0.9",
    },
  });
  // Depois de redirecionar (links curtos), continua precisando ser uma loja conhecida.
  if (!detectSource(res.url)) return { source, title: null, image: null, price: null };
  const html = (await res.text()).slice(0, MAX_BYTES);

  const title = meta(html, "og:title") ?? html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim() ?? null;
  const image = meta(html, "og:image");
  const price = parsePrice(
    meta(html, "product:price:amount") ?? meta(html, "og:price:amount") ?? meta(html, "price"),
  );
  return { source, title: title ? decode(title) : null, image, price };
}
