import { cacheLife, cacheTag } from "next/cache";
import { CATEGORIES } from "./catalog";
import { GUIDES } from "./guides";
import { listOffers, listOffersForSitemap, OFFERS_TAG, SITEMAP_PARTS } from "./offers";
import { SITE } from "./site";

/**
 * Mapa do site para os buscadores: /sitemap.xml aponta para /mapa/paginas.xml e /mapa/0.xml a /mapa/f.xml.
 * Dividido porque cada arquivo aceita no máximo 50 mil endereços. Renovado após cada sincronização.
 */
const XMLNS = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
const HEADERS = { "Content-Type": "application/xml; charset=utf-8" };

type Entry = { path: string; lastmod?: string };

const xml = (body: string) => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}\n`, { headers: HEADERS });

export function sitemapIndex(): Response {
  const files = ["paginas", ...SITEMAP_PARTS].map((p) => `<sitemap><loc>${SITE.url}/mapa/${p}.xml</loc></sitemap>`);
  return xml(`<sitemapindex ${XMLNS}>\n${files.join("\n")}\n</sitemapindex>`);
}

/** null = arquivo que não existe. */
export async function sitemapFile(name: string): Promise<Response | null> {
  const part = name.replace(/\.xml$/, "");
  if (!name.endsWith(".xml") || (part !== "paginas" && !SITEMAP_PARTS.includes(part))) return null;
  const entries = part === "paginas" ? await pages() : await offerPages(part);
  const urls = entries.map(
    ({ path, lastmod }) => `<url><loc>${SITE.url}${path}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`,
  );
  return xml(`<urlset ${XMLNS}>\n${urls.join("\n")}\n</urlset>`);
}

async function offerPages(part: string): Promise<Entry[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(OFFERS_TAG);
  return (await listOffersForSitemap(part)).map((o) => ({ path: `/oferta/${o.id}`, lastmod: o.updated_at }));
}

async function pages(): Promise<Entry[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(OFFERS_TAG);
  // Só entram listas que têm ofertas: página vazia não ajuda na busca.
  const has = async (path: string, query: Parameters<typeof listOffers>[0]) =>
    (await listOffers({ ...query, limit: 1 })).length > 0 ? [path] : [];
  const lists = await Promise.all([
    has("/natal", { campaign: "natal" }),
    has("/ja-no-brasil", { inBrazil: true }),
    has("/fabricado-no-brasil", { madeInBrazil: true }),
    ...CATEGORIES.map((c) => has(`/categoria/${c.slug}`, { category: c.slug })),
  ]);
  return [
    ...["/", ...lists.flat(), "/cupons", "/guias", "/sobre", "/como-funciona", "/contato", "/termos", "/privacidade"].map(
      (path) => ({ path }),
    ),
    ...GUIDES.map((g) => ({ path: `/guias/${g.slug}`, lastmod: g.updated })),
  ];
}
