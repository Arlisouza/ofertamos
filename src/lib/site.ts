/** Configurações do site que mudam sem mexer no código (variáveis de ambiente). */
export const SITE = {
  name: "Ofertamos",
  slogan: "Sempre o melhor",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://ofertamos.com.br",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || null,
  telegramUrl: process.env.NEXT_PUBLIC_TELEGRAM_URL || null,
  whatsappUrl: process.env.NEXT_PUBLIC_WHATSAPP_URL || null,
  instagramUrl: process.env.NEXT_PUBLIC_INSTAGRAM_URL || null,
  /** ID de medição do Google Analytics (G-...). Vazio desliga a tag. */
  gaId: process.env.NEXT_PUBLIC_GA_ID || null,
};

/** Lojas parceiras mostradas no menu e na página inicial, mesmo antes de terem ofertas. */
// Por enquanto só o AliExpress (Arli, 17/12/2026). Reative as outras lojas quando os programas forem aprovados:
// { slug: "shopee", name: "Shopee" }, { slug: "mercado-livre", name: "Mercado Livre" },
// { slug: "amazon", name: "Amazon" }, { slug: "magalu", name: "Magalu" },
export const PARTNER_STORES = [{ slug: "aliexpress", name: "AliExpress" }];
