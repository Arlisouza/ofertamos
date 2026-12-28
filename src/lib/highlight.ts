import type { CardOffer } from "./types";

/**
 * Destaque do cartão (Arli, 27/12/2026):
 * - "queima": fundo preto com um foguinho, só para desconto realmente alto;
 * - "prazo": fundo roxo, só quando existe uma data de término de verdade (validade do cupom).
 */
export type Highlight = "queima" | "prazo";

const BLAZE_PERCENT = 70;
/** Economia mínima em reais, para um item de R$ 2 com "90% off" não virar queima geral. */
const BLAZE_SAVING = 30;
/** Quantos dias antes do fim o prazo entra em destaque. */
const DEADLINE_DAYS = 5;

type Priced = Pick<CardOffer, "price" | "old_price">;

export function isBlaze({ price, old_price }: Priced): boolean {
  if (price == null || !old_price) return false;
  const saving = old_price - price;
  return saving >= BLAZE_SAVING && saving / old_price >= BLAZE_PERCENT / 100;
}

/** `now` = null enquanto a página ainda não sabe a hora (HTML guardado em cache): sem destaque de prazo. */
export function highlightOf(
  offer: Priced & Pick<CardOffer, "coupon_code" | "expires_at" | "source">,
  now: number | null,
): Highlight | null {
  if (offer.source === "amazon") return null; // preço da Amazon não pode aparecer
  if (now != null && offer.coupon_code && offer.expires_at) {
    const left = Date.parse(offer.expires_at) - now;
    if (left > 0 && left <= DEADLINE_DAYS * 86_400_000) return "prazo";
  }
  return isBlaze(offer) ? "queima" : null;
}
