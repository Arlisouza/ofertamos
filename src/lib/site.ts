/** Configurações do site que mudam sem mexer no código (variáveis de ambiente). */
export const SITE = {
  name: "Ofertamos",
  slogan: "Sempre o melhor",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://ofertamos.com.br",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "ceo@solucaomarketing.com.br",
  /** Empresa responsável pela produção do site (Arli, 27/12/2026). */
  cnpj: "19.198.353/0001-76",
  telegramUrl: process.env.NEXT_PUBLIC_TELEGRAM_URL || null,
  whatsappUrl: process.env.NEXT_PUBLIC_WHATSAPP_URL || null,
  instagramUrl: process.env.NEXT_PUBLIC_INSTAGRAM_URL || null,
  /** ID de medição do Google Analytics (G-...). Vazio desliga a tag. */
  gaId: process.env.NEXT_PUBLIC_GA_ID || null,
  /** ID do Pixel da Meta. Vazio desliga. */
  metaPixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID || null,
};
