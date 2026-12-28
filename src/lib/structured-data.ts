import { hidesPrice } from "./store-label";
import { SITE } from "./site";
import type { Offer } from "./types";

const abs = (path: string) => new URL(path, SITE.url).href;

export const ORGANIZATION_ID = abs("/#organizacao");

export function siteData() {
  const social = [SITE.instagramUrl, SITE.telegramUrl, SITE.whatsappUrl].filter(Boolean);
  return {
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: SITE.name,
        alternateName: "Ofertamos.com.br",
        url: SITE.url,
        logo: abs("/marca/ofertamos-logo.png"),
        taxID: SITE.cnpj,
        ...(SITE.contactEmail ? { email: SITE.contactEmail } : {}),
        ...(social.length ? { sameAs: social } : {}),
      },
      {
        "@type": "WebSite",
        name: SITE.name,
        alternateName: "Ofertamos.com.br",
        url: SITE.url,
        inLanguage: "pt-BR",
        publisher: { "@id": ORGANIZATION_ID },
      },
    ],
  };
}

/** Caminho da página, do início até ela. */
export function breadcrumbData(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Início", path: "/" }, ...items].map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: abs(item.path),
    })),
  };
}

/**
 * Produto com preço. Quem vende é a loja, não o Ofertamos. Sem preço visível (Amazon) não há o que
 * declarar, e o Google só aceita produto com oferta ou avaliação: nesse caso devolve null.
 */
export function productData(offer: Offer) {
  if (hidesPrice(offer) || offer.price == null) return null;
  return {
    "@type": "Product",
    name: offer.title,
    ...(offer.image_url ? { image: offer.image_url } : {}),
    offers: {
      "@type": "Offer",
      url: abs(`/oferta/${offer.id}`),
      price: offer.price.toFixed(2),
      priceCurrency: "BRL",
      seller: { "@type": "Organization", name: offer.store_name },
    },
  };
}

export function articleData(guide: { slug: string; title: string; description: string; published: string; updated: string }) {
  return {
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    datePublished: guide.published,
    dateModified: guide.updated,
    inLanguage: "pt-BR",
    mainEntityOfPage: abs(`/guias/${guide.slug}`),
    author: { "@type": "Organization", "@id": ORGANIZATION_ID, name: SITE.name, url: abs("/sobre") },
    publisher: { "@type": "Organization", "@id": ORGANIZATION_ID, name: SITE.name, url: SITE.url },
  };
}
