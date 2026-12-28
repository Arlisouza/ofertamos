"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { discountPercent, formatDeadline, formatPrice, priceVaries } from "@/lib/format";
import { thumb } from "@/lib/image";
import { CTA_CLASS, hidesPrice, soldAt } from "@/lib/store-label";
import type { CardOffer } from "@/lib/types";
import { Carousel } from "./Carousel";
import { HighlightTag, useCouponValid, useHighlight } from "./HighlightTag";
import { countStoreClick, StoreButton } from "./StoreButton";

export function OfferImage({
  offer,
  className,
  onBroken,
  original = false,
  priority = false,
}: {
  offer: Pick<CardOffer, "image_url" | "title">;
  className?: string;
  /** Chamado quando a foto não abre. */
  onBroken?: () => void;
  /** Foto em tamanho cheio (página da oferta). Nos cartões vai a reduzida, bem mais leve. */
  original?: boolean;
  /** Foto principal da tela: carrega logo, sem esperar a rolagem. */
  priority?: boolean;
}) {
  const url = offer.image_url;
  const small = url && !original ? thumb(url) : url;
  const [useOriginal, setUseOriginal] = useState(false);
  /** Muda para tentar a mesma foto de novo. */
  const [attempt, setAttempt] = useState(0);
  const [offline, setOffline] = useState(false);

  // Queda de internet não é foto quebrada: espera a rede voltar e tenta de novo.
  useEffect(() => {
    if (!offline) return;
    const retry = () => {
      setOffline(false);
      setAttempt((n) => n + 1);
    };
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [offline]);

  if (!url || !small) {
    return (
      <div
        className={`flex items-center justify-center bg-destaque/15 text-5xl font-extrabold text-marca/30 ${className ?? ""}`}
        aria-hidden
      >
        %
      </div>
    );
  }
  const src = useOriginal ? url : small;
  const fail = () => {
    if (!navigator.onLine) setOffline(true);
    else if (src !== url) setUseOriginal(true);
    else onBroken?.();
  };
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagens vêm de muitas lojas diferentes
    <img
      key={`${src}-${attempt}`}
      // A foto pode falhar antes de o React assumir a página; nesse caso onError não dispara.
      ref={(img) => {
        if (!offline && img?.complete && img.currentSrc && img.naturalWidth === 0) fail();
      }}
      onError={fail}
      src={src}
      alt={offer.title}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      referrerPolicy="no-referrer"
      className={`object-contain bg-white ${className ?? ""}`}
    />
  );
}

/** Selo de desconto menor que isto não chama ninguém ("-1%"). */
const MIN_BADGE = 5;

/** Cores do cartão, as mesmas dos banners (o que cada uma significa está em src/lib/highlight.ts). */
const LOOKS = {
  normal: {
    card: "border-zinc-200 bg-white",
    title: "text-zinc-900",
    titleHover: "group-hover:text-marca-escuro",
    old: "text-zinc-500",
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
    cta: "bg-destaque text-zinc-900 shadow-sm transition hover:brightness-95 active:scale-[0.97] motion-reduce:active:scale-100",
  },
  prazo: {
    card: "border-purple-900 bg-purple-800",
    title: "text-white",
    titleHover: "group-hover:text-destaque",
    old: "text-purple-200",
    price: "text-white",
    coupon: "text-white",
    store: "text-purple-200",
    cta: "bg-destaque text-zinc-900 shadow-sm transition hover:brightness-95 active:scale-[0.97] motion-reduce:active:scale-100",
  },
  super: {
    card: "border-marca-escuro bg-marca-escuro",
    title: "text-white",
    titleHover: "group-hover:text-destaque",
    old: "text-red-100",
    price: "text-white",
    coupon: "text-white",
    store: "text-red-100",
    cta: "bg-destaque text-zinc-900 shadow-sm transition hover:brightness-95 active:scale-[0.97] motion-reduce:active:scale-100",
  },
  economia: {
    card: "border-amber-400 bg-destaque",
    title: "text-zinc-900",
    titleHover: "group-hover:text-marca-escuro",
    old: "text-zinc-700",
    price: "text-zinc-900",
    coupon: "text-zinc-900",
    store: "text-zinc-700",
    cta: "bg-marca text-white shadow-sm transition hover:bg-marca-escuro active:scale-[0.97] motion-reduce:active:scale-100",
  },
};

/**
 * Cartão de oferta.
 * Todo anúncio precisa ter foto (Arli, 27/12/2026): se ela não abre, o cartão some.
 */
export function OfferCard({ offer }: { offer: CardOffer }) {
  const [broken, setBroken] = useState(false);
  const couponValid = useCouponValid(offer);
  const look = LOOKS[useHighlight(offer) ?? "normal"];
  if (broken || !offer.image_url) return null;
  const noPrice = hidesPrice(offer);
  const discount = noPrice ? null : discountPercent(offer.price, offer.old_price);
  const picture = (
    <>
      <OfferImage offer={offer} className="aspect-square w-full rounded-xl" onBroken={() => setBroken(true)} />
      {discount && discount >= MIN_BADGE ? (
        <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
          -{discount}%
        </span>
      ) : null}
      <HighlightTag offer={offer} className="absolute -bottom-2 left-1/2 -translate-x-1/2 ring-2 ring-white/20" />
    </>
  );
  const titleClass = `line-clamp-2 min-h-10 text-sm font-medium ${look.title}`;
  // Produto da busca ao vivo não tem página aqui: a foto e o nome levam à loja, como o botão.
  const toStore = { href: offer.affiliate_url, target: "_blank", rel: "sponsored nofollow noopener", onClick: () => countStoreClick(offer) };
  return (
    <article className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border p-2 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg active:brightness-95 ${look.card}`}>
      {/* A foto repete o link do nome: fica fora da navegação por teclado e do leitor de tela. */}
      {offer.id ? (
        <Link href={`/oferta/${offer.id}`} tabIndex={-1} aria-hidden className="relative block">{picture}</Link>
      ) : (
        <a {...toStore} tabIndex={-1} aria-hidden className="relative block">{picture}</a>
      )}
      <div className="flex flex-1 flex-col gap-2 px-1.5 pb-1 pt-3">
        <h3 className={titleClass}>
          {offer.id ? (
            <Link href={`/oferta/${offer.id}`} className={look.titleHover}>{offer.title}</Link>
          ) : (
            <a {...toStore} className={look.titleHover}>{offer.title}</a>
          )}
        </h3>
        <div>
          {offer.old_price && discount ? (
            <div className={`text-xs ${look.old}`}><span className="sr-only">De </span><s>{formatPrice(offer.old_price)}</s></div>
          ) : null}
          {noPrice || offer.price == null ? (
            <div className={`text-sm font-semibold ${look.price}`}>Veja o preço na loja</div>
          ) : (
            <div className={`text-lg font-bold ${look.price}`}>
              {priceVaries(offer) ? <span className="block text-[11px] font-medium leading-tight opacity-80">A partir de</span> : <span className="sr-only">Por </span>}
              {formatPrice(offer.price)}
            </div>
          )}
          {offer.coupon_code && couponValid ? (
            <div className={`mt-1 text-xs ${look.coupon}`}>
              Cupom: <strong>{offer.coupon_code}</strong>
              {offer.expires_at ? ` (até ${formatDeadline(offer.expires_at)})` : null}
            </div>
          ) : null}
        </div>
        <StoreButton
          offer={offer}
          className={`mt-auto rounded-lg px-1 py-2.5 text-center text-[13px] font-semibold sm:px-3 sm:text-sm ${look.cta}`}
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
        <div key={o.id} className="w-40 shrink-0 snap-start empty:hidden sm:w-52 lg:w-[calc((100%-4rem)/5)]">
          <OfferCard offer={o} />
        </div>
      ))}
    </Carousel>
  );
}

export function RowSkeleton() {
  return (
    <div className="flex gap-3 overflow-hidden md:gap-4">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="aspect-[3/5] w-40 shrink-0 animate-pulse rounded-2xl bg-zinc-200/60 sm:w-52 lg:w-[calc((100%-4rem)/5)]" />
      ))}
    </div>
  );
}
