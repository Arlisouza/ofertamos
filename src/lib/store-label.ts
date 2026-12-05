import type { Offer } from "./types";

/** Texto do botão de saída, sempre dizendo para qual loja o visitante vai. */
export function storeButtonLabel(offer: Pick<Offer, "source" | "store_name">): string {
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
