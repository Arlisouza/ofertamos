"use client";

import Link from "next/link";
import { useState } from "react";
import { discountPercent, formatDay, formatPrice } from "@/lib/format";
import { CTA_CLASS, hidesPrice, soldAt } from "@/lib/store-label";
import type { CardOffer } from "@/lib/types";
import { Carousel } from "./Carousel";
import { HighlightTag, useHighlight } from "./HighlightTag";
import { StoreButton } from "./StoreButton";

export function OfferImage({
  offer,
  className,
  onBroken,
}: {
  offer: Pick<CardOffer, "image_url" | "title">;
  className?: string;
  /** Chamado quando a foto não abre. */
  onBroken?: () => void;
}) {
  if (!offer.image_url) {
    return (
      <div
        className={`flex items-center justify-center bg-destaque/15 text-5xl font-extrabold text-marca/30 ${className ?? ""}`}
        aria-hidden
      >
        %
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagens vêm de muitas lojas diferentes
    <img
      // A foto pode falhar antes de o React assumir a página; nesse caso onError não dispara.
      ref={(img) => {
        if (img?.complete && img.currentSrc && img.naturalWidth === 0) onBroken?.();
      }}
      onError={onBroken}
      src={offer.image_url}
      alt={offer.title}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={`object-contain bg-white ${className ?? ""}`}
    />
  );
}

/** Cores do cartão, as mesmas dos banners (o que cada uma significa está em src/lib/highlight.ts). */
const LOOKS = {
  normal: {
    card: "border-zinc-200 bg-white",
    title: "text-zinc-900",
    titleHover: "group-hover:text-marca-escuro",
    old: "text-zinc-400",
    price: "text-zinc-900",
    coupon: "text-emerald-700",
    store: "text-zinc-500",
    cta: CTA_CLASS,
  },
  queima: {
    card: "border-zinc-800 bg-zinc-950",
    title: "text-white",
    titleHover: "group-hover:text-destaque",
    old: "text-zinc-400",
    price: "text-destaque",
    coupon: "text-emerald-300",
    store: "text-zinc-400",
    cta: "bg-destaque text-zinc-900 shadow-sm hover:brightness-95",
  },
  prazo: {
    card: "border-purple-900 bg-purple-800",
    title: "text-white",
    titleHover: "group-hover:text-destaque",
    old: "text-purple-200",
    price: "text-white",
    coupon: "text-white",
    store: "text-purple-200",
    cta: "bg-destaque text-zinc-900 shadow-sm hover:brightness-95",
  },
  super: {
    card: "border-marca-escuro bg-marca-escuro",
    title: "text-white",
    titleHover: "group-hover:text-destaque",
    old: "text-red-100",
    price: "text-white",
    coupon: "text-white",
    store: "text-red-100",
    cta: "bg-destaque text-zinc-900 shadow-sm hover:brightness-95",
  },
  economia: {
    card: "border-amber-400 bg-destaque",
    title: "text-zinc-900",
    titleHover: "group-hover:text-marca-escuro",
    old: "text-zinc-700",
    price: "text-zinc-900",
    coupon: "text-zinc-900",
    store: "text-zinc-700",
    cta: "bg-marca text-white shadow-sm hover:bg-marca-escuro",
  },
};

/**
 * Cartão de oferta. Produto da busca ao vivo não tem página própria: só o botão leva à loja.
 * Todo anúncio precisa ter foto (Arli, 27/12/2026): se ela não abre, o cartão some.
 */
export function OfferCard({ offer }: { offer: CardOffer }) {
  const [broken, setBroken] = useState(false);
  const look = LOOKS[useHighlight(offer) ?? "normal"];
  if (broken || !offer.image_url) return null;
  const noPrice = hidesPrice(offer);
  const discount = noPrice ? null : discountPercent(offer.price, offer.old_price);
  const picture = (
    <>
      <OfferImage offer={offer} className="aspect-square w-full rounded-xl" onBroken={() => setBroken(true)} />
      {discount ? (
        <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
          -{discount}%
        </span>
      ) : null}
      <HighlightTag offer={offer} className="absolute -bottom-2 left-1/2 -translate-x-1/2 ring-2 ring-white/20" />
    </>
  );
  const titleClass = `line-clamp-2 text-sm font-medium ${look.title}`;
  return (
    <article className={`group flex h-full flex-col overflow-hidden rounded-2xl border p-2 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg ${look.card}`}>
      {offer.id ? (
        <Link href={`/oferta/${offer.id}`} className="relative block">{picture}</Link>
      ) : (
        <div className="relative">{picture}</div>
      )}
      <div className="flex flex-1 flex-col gap-2 px-1.5 pb-1 pt-3">
        {offer.id ? (
          <Link href={`/oferta/${offer.id}`} className={`${titleClass} ${look.titleHover}`}>
            {offer.title}
          </Link>
        ) : (
          <p className={titleClass}>{offer.title}</p>
        )}
        <div className="mt-auto">
          {offer.old_price && discount ? (
            <div className={`text-xs line-through ${look.old}`}>{formatPrice(offer.old_price)}</div>
          ) : null}
          {noPrice || offer.price == null ? null : (
            <div className={`text-lg font-bold ${look.price}`}>{formatPrice(offer.price)}</div>
          )}
          {offer.coupon_code ? (
            <div className={`mt-1 text-xs ${look.coupon}`}>
              Cupom: <strong>{offer.coupon_code}</strong>
              {offer.expires_at ? ` (até ${formatDay(offer.expires_at)})` : null}
            </div>
          ) : null}
        </div>
        <StoreButton
          offer={offer}
          className={`mt-2 rounded-lg px-3 py-2 text-center text-sm font-semibold ${look.cta}`}
        />
        <p className={`truncate text-center text-[11px] ${look.store}`}>{soldAt(offer)}</p>
      </div>
    </article>
  );
}

export const GRID_CLASS = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

export function GridSkeleton() {
  return (
    <div className={GRID_CLASS}>
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="aspect-[3/5] animate-pulse rounded-xl bg-zinc-100" />
      ))}
    </div>
  );
}

/** Vitrine de ofertas que desliza para o lado, com setas no computador. */
export function OfferRow({ offers, empty, label }: { offers: CardOffer[]; empty?: string; label?: string }) {
  if (offers.length === 0) {
    return <p className="rounded-xl bg-white py-8 text-center text-sm text-zinc-500">{empty ?? "Em breve, novas ofertas aqui."}</p>;
  }
  return (
    <Carousel label={label}>
      {offers.map((o) => (
        <div key={o.id} className="w-44 shrink-0 snap-start empty:hidden sm:w-52 lg:w-[calc((100%-4rem)/5)]">
          <OfferCard offer={o} />
        </div>
      ))}
    </Carousel>
  );
}

export function RowSkeleton() {
  return (
    <div className="flex gap-4 overflow-hidden">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="aspect-[3/5] w-44 shrink-0 animate-pulse rounded-2xl bg-zinc-200/60 sm:w-52 lg:w-[calc((100%-4rem)/5)]" />
      ))}
    </div>
  );
}
