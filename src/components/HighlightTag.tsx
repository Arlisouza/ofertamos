"use client";

import { Clock, Flame } from "lucide-react";
import { formatDay } from "@/lib/format";
import { highlightOf, type Highlight } from "@/lib/highlight";
import type { CardOffer } from "@/lib/types";
import { useNow } from "@/lib/use-now";

type Fields = Pick<CardOffer, "source" | "price" | "old_price" | "coupon_code" | "expires_at">;

export function useHighlight(offer: Fields): Highlight | null {
  return highlightOf(offer, useNow(Boolean(offer.coupon_code && offer.expires_at)));
}

/** Etiqueta "Queima geral" ou "Cupom só até 31/12". */
export function HighlightTag({ offer, className = "" }: { offer: Fields; className?: string }) {
  const highlight = useHighlight(offer);
  if (!highlight) return null;
  const Icon = highlight === "queima" ? Flame : Clock;
  return (
    <span
      className={`inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold leading-none ${
        highlight === "queima" ? "bg-zinc-950 text-destaque" : "bg-purple-700 text-white"
      } ${className}`}
    >
      <Icon className={`h-3.5 w-3.5 ${highlight === "queima" ? "fill-orange-500 text-orange-500" : ""}`} aria-hidden />
      {highlight === "queima" ? "Queima geral" : `Cupom só até ${formatDay(offer.expires_at!)}`}
    </span>
  );
}
