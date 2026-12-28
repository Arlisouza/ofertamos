import { discountPercent } from "./format";
import type { CardOffer, Offer } from "./types";

/** Chamadas do botão de compra (Arli, 17/12/2026). A loja aparece em texto pequeno no cartão. */
const CTA_LABELS = ["Aproveite agora", "Quero essa oferta", "Garantir o meu"];
/** Só para produto que mostra desconto. Curtas, para caberem em uma linha no celular. */
const DISCOUNT_LABELS = [...CTA_LABELS, "Pegar desconto", "Quero o desconto"];

/** Escolhe sempre a mesma chamada para a mesma oferta (servidor e navegador mostram igual). */
export function ctaLabel(key: string, discounted: boolean): string {
  const labels = discounted ? DISCOUNT_LABELS : CTA_LABELS;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return labels[h % labels.length];
}

/** Botão verde de compra. */
export const CTA_CLASS = "bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm transition active:scale-[0.97] motion-reduce:active:scale-100";

/** Texto do botão de saída. Amazon e Mercado Livre exigem deixar claro para qual loja vai. */
export function storeButtonLabel(offer: Pick<CardOffer, "id" | "external_id" | "source" | "store_name" | "price" | "old_price">): string {
  const key = offer.id ?? offer.external_id;
  if (key && offer.source !== "amazon" && offer.source !== "mercadolivre") return ctaLabel(key, discountPercent(offer.price, offer.old_price) != null);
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
 * Loja de destino em texto discreto (Arli, 27/12/2026). Fica sempre visível porque Mercado Livre
 * e Temu exigem destino claro. Só texto: Shopee, Magalu e Shein não permitem usar o logotipo.
 */
export function soldAt(offer: Pick<Offer, "source" | "store_name">): string {
  if (offer.source === "awin") return `Vendido por ${offer.store_name}`;
  // Ex.: "Magalu na Shopee". A compra é na Shopee, e isso tem de ficar claro.
  if (offer.source === "shopee" && offer.store_name !== "Shopee") return `Vendido pela ${offer.store_name}`;
  const masculine = ["aliexpress", "mercadolivre", "magalu", "tiktok"].includes(offer.source);
  return `Vendido ${masculine ? "no" : "na"} ${offer.store_name}`;
}

/**
 * Amazon: sem a API oficial, não podemos mostrar preço nem guardar imagem
 * (regras do Programa de Associados). Só a API libera isso.
 */
export function hidesPrice(offer: Pick<Offer, "source" | "price">): boolean {
  return offer.source === "amazon" || offer.price == null;
}
