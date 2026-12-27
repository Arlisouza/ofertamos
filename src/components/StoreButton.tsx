"use client";

import { storeButtonLabel } from "@/lib/store-label";
import type { CardOffer } from "@/lib/types";

/**
 * Botão que leva direto ao link de afiliado da loja (o destino fica visível ao passar o mouse)
 * e conta o clique em segundo plano.
 */
export function StoreButton({
  offer,
  className,
}: {
  offer: Pick<CardOffer, "id" | "external_id" | "source" | "store_name" | "price" | "old_price" | "affiliate_url">;
  className?: string;
}) {
  return (
    <a
      href={offer.affiliate_url}
      target="_blank"
      rel="sponsored nofollow noopener"
      onClick={() => {
        if (!offer.id) return;
        try {
          navigator.sendBeacon(`/api/clique/${offer.id}`);
        } catch {
          // contar o clique nunca pode impedir a ida à loja
        }
      }}
      className={className}
    >
      {storeButtonLabel(offer)}
    </a>
  );
}
