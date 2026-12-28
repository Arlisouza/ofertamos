import type { CardOffer } from "./types";

/**
 * Destaque do cartão, com as cores dos banners (Arli, 27/12/2026). Vale o primeiro que servir:
 * - "prazo": roxo, só quando existe uma data de término de verdade (validade do cupom);
 * - "queima": preto com um foguinho, só para desconto realmente alto;
 * - "super": vermelho, desconto alto;
 * - "economia": amarelo, muitos reais a menos, mesmo com porcentagem menor.
 * O resto fica branco: se todos tivessem cor, nenhum chamaria atenção.
 */
export type Highlight = "prazo" | "queima" | "super" | "economia";

const BLAZE_PERCENT = 70;
/** Economia mínima em reais, para um item de R$ 2 com "90% off" não virar queima geral. */
const BLAZE_SAVING = 30;
const SUPER_PERCENT = 60;
const BIG_SAVING = 50;
/** Quantos dias antes do fim o prazo entra em destaque. */
const DEADLINE_DAYS = 5;

type Priced = Pick<CardOffer, "price" | "old_price">;

/** Economia em reais; 0 quando não há preço antigo maior. */
export function savingOf({ price, old_price }: Priced): number {
  return price == null || !old_price ? 0 : Math.max(0, old_price - price);
}

export function isBlaze(offer: Priced): boolean {
  const saving = savingOf(offer);
  return saving >= BLAZE_SAVING && saving / offer.old_price! >= BLAZE_PERCENT / 100;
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
  if (isBlaze(offer)) return "queima";
  const saving = savingOf(offer);
  if (saving <= 0) return null;
  if (saving / offer.old_price! >= SUPER_PERCENT / 100) return "super";
  return saving >= BIG_SAVING ? "economia" : null;
}
