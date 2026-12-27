import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ofertamos.com.br";
  return {
    // Links de afiliado e áreas internas não podem ser indexados (regra da Shopee e boa prática).
    rules: { userAgent: "*", allow: "/", disallow: ["/ir/", "/api/", "/admin"] },
    host: site,
    sitemap: `${site}/sitemap.xml`,
  };
}
