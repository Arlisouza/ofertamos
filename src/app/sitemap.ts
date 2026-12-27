import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { CATEGORIES } from "@/lib/catalog";
import { listOffersForSitemap, OFFERS_TAG } from "@/lib/offers";
import { PARTNER_STORES, SITE } from "@/lib/site";
import { isDemoMode } from "@/lib/supabase";

/** Mapa do site para os buscadores. Renovado após cada sincronização de ofertas. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  cacheTag(OFFERS_TAG);

  // No modo demonstração as ofertas são fictícias e não devem ir para o Google.
  const offers = isDemoMode ? [] : await listOffersForSitemap();

  // Só entram listas que têm ofertas: página vazia não ajuda na busca.
  const categories = new Set(offers.map((o) => o.category_slug));
  const stores = new Set([...PARTNER_STORES.map((s) => s.slug), ...offers.map((o) => o.store_slug)]);

  const paths = [
    "/",
    ...(offers.some((o) => o.campaign === "natal") ? ["/natal"] : []),
    ...(offers.some((o) => o.coupon_code) ? ["/cupons"] : []),
    "/lojas",
    ...CATEGORIES.filter((c) => categories.has(c.slug)).map((c) => `/categoria/${c.slug}`),
    ...[...stores].map((slug) => `/loja/${slug}`),
    "/sobre",
    "/como-funciona",
    "/contato",
    "/termos",
    "/privacidade",
  ];

  return [
    ...paths.map((path) => ({ url: new URL(path, SITE.url).href })),
    ...offers.map((o) => ({
      url: new URL(`/oferta/${o.id}`, SITE.url).href,
      lastModified: o.updated_at,
    })),
  ];
}
