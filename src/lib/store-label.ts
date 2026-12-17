import type { Offer } from "./types";

/** Chamadas do botão de compra (Arli, 17/12/2026). A loja aparece no cartão, acima do título. */
const CTA_LABELS = ["Aproveite agora", "Quero essa oferta", "Garantir o meu", "Pegar desconto", "Comprar com desconto"];

/** Escolhe sempre a mesma chamada para a mesma oferta (servidor e navegador mostram igual). */
export function ctaLabel(key: string): string {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return CTA_LABELS[h % CTA_LABELS.length];
}

/** Botão verde de compra. */
export const CTA_CLASS = "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm";

/** Texto do botão de saída. Amazon e Mercado Livre exigem deixar claro para qual loja vai. */
export function storeButtonLabel(offer: Pick<Offer, "source" | "store_name"> & { id?: string; external_id?: string }): string {
  const key = offer.id ?? offer.external_id;
  if (key && offer.source !== "amazon" && offer.source !== "mercadolivre") return ctaLabel(key);
  switch (offer.source) {
    case "mercadolivre":
      return "Ver no Mercado Livre";
    case "magalu":
      return "Ver no Magalu";
    case "aliexpress":
      return "Ver no AliExpress";
    case "amazon":
      return "Ver preço na Amazon";
    case "shopee":
      return "Ver na Shopee";
    default:
      return `Ver na loja ${offer.store_name}`;
  }
}

/**
 * Amazon: sem a API oficial, não podemos mostrar preço nem guardar imagem
 * (regras do Programa de Associados). Só a API libera isso.
 */
export function hidesPrice(offer: Pick<Offer, "source" | "price">): boolean {
  return offer.source === "amazon" || offer.price == null;
}
