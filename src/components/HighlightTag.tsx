"use client";

import { Clock, Flame, PiggyBank, Zap } from "lucide-react";
import { formatDay } from "@/lib/format";
import { highlightOf, savingOf, type Highlight } from "@/lib/highlight";
import type { CardOffer } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import type { ReactNode } from "react";

type Fields = Pick<CardOffer, "source" | "price" | "old_price" | "coupon_code" | "expires_at">;

export function useHighlight(offer: Fields): Highlight | null {
  return highlightOf(offer, useNow(Boolean(offer.coupon_code && offer.expires_at)));
}

/** O cupom ainda vale? Entre uma sincronização e outra ele pode vencer com a página já guardada em cache. */
export function useCouponValid(offer: Pick<CardOffer, "coupon_code" | "expires_at">): boolean {
  const now = useNow(Boolean(offer.coupon_code && offer.expires_at));
  return now == null || !offer.expires_at || Date.parse(offer.expires_at) > now;
}

/** Caixa do cupom na página da oferta. Some quando o cupom vence. */
export function CouponBox({ offer, children }: { offer: Pick<CardOffer, "coupon_code" | "expires_at">; children: ReactNode }) {
  if (!useCouponValid(offer)) return null;
  return <div className="rounded-lg border border-emerald-500 bg-emerald-50 p-3 text-sm">{children}</div>;
}

const TAGS = {
  prazo: { Icon: Clock, tag: "bg-purple-700 text-white", icon: "" },
  queima: { Icon: Flame, tag: "bg-zinc-950 text-destaque", icon: "fill-orange-500 text-orange-500" },
  super: { Icon: Zap, tag: "bg-marca-escuro text-white", icon: "fill-destaque text-destaque" },
  economia: { Icon: PiggyBank, tag: "bg-zinc-900 text-destaque", icon: "" },
};

function label(highlight: Highlight, offer: Fields): string {
  switch (highlight) {
    case "prazo":
      return `Cupom só até ${formatDay(offer.expires_at!)}`;
    case "queima":
      return "Queima geral";
    case "super":
      return "Super desconto";
    case "economia":
      return `Economize R$ ${Math.floor(savingOf(offer)).toLocaleString("pt-BR")}`;
  }
}

/** Etiqueta que explica a cor do cartão, ex.: "Queima geral" ou "Cupom só até 31/12". */
export function HighlightTag({ offer, className = "" }: { offer: Fields; className?: string }) {
  const highlight = useHighlight(offer);
  if (!highlight) return null;
  const { Icon, tag, icon } = TAGS[highlight];
  return (
    <span
      className={`inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold leading-none ${tag} ${className}`}
    >
      <Icon className={`h-3.5 w-3.5 ${icon}`} aria-hidden />
      {label(highlight, offer)}
    </span>
  );
}
