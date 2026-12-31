"use client";

import { sendGAEvent } from "@next/third-parties/google";
import { readConsent } from "@/lib/consent";
import { trackPixel } from "@/lib/meta-pixel";
import { SITE } from "@/lib/site";
import { soldAt, storeButtonLabel } from "@/lib/store-label";
import type { CardOffer } from "@/lib/types";

/** Conta a ida à loja, sem nunca impedir a saída. */
export function countStoreClick(offer: Pick<CardOffer, "id" | "source" | "external_id">) {
  try {
    if (SITE.gaId && readConsent() === "sim") sendGAEvent("event", "clique_loja", { loja: offer.source, pagina: location.pathname });
    trackPixel("trackCustom", "CliqueLoja", { loja: offer.source, content_ids: offer.id ? [offer.id] : [], content_type: "product" });
    // Sem `id` = produto da busca ao vivo, que não está no banco.
    const live = new URLSearchParams({ loja: offer.source, produto: offer.external_id });
    navigator.sendBeacon(offer.id ? `/api/clique/${offer.id}` : `/api/clique?${live}`);
  } catch {
    // contar o clique nunca pode impedir a ida à loja
  }
}

/**
 * Botão que leva direto ao link de afiliado da loja (o destino fica visível ao passar o mouse)
 * e conta o clique em segundo plano.
 */
export function StoreButton({
  offer,
  className,
}: {
  offer: Pick<CardOffer, "id" | "title" | "external_id" | "source" | "store_name" | "price" | "old_price" | "affiliate_url">;
  className?: string;
}) {
  const label = storeButtonLabel(offer);
  return (
    <a
      // Sem isto, o leitor de tela lê dezenas de "Aproveite agora" iguais.
      aria-label={`${label}: ${offer.title}. ${soldAt(offer)}, abre em outra aba`}
      href={offer.affiliate_url}
      target="_blank"
      rel="sponsored nofollow noopener"
      onClick={() => countStoreClick(offer)}
      className={className}
    >
      {label}
    </a>
  );
}
