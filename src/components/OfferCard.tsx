import Link from "next/link";
import { discountPercent, formatPrice } from "@/lib/format";
import { hidesPrice, storeButtonLabel } from "@/lib/store-label";
import type { Offer, OfferInput } from "@/lib/types";
import { Carousel } from "./Carousel";
import { StoreButton } from "./StoreButton";

export function OfferImage({
  offer,
  className,
}: {
  offer: Pick<Offer, "image_url" | "title">;
  className?: string;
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
      src={offer.image_url}
      alt={offer.title}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={`object-contain bg-white ${className ?? ""}`}
    />
  );
}

export function OfferCard({ offer }: { offer: Offer }) {
  const noPrice = hidesPrice(offer);
  const discount = noPrice ? null : discountPercent(offer.price, offer.old_price);
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white p-2 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
      <Link href={`/oferta/${offer.id}`} className="relative block">
        <OfferImage offer={offer} className="aspect-square w-full rounded-xl" />
        {discount ? (
          <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
            -{discount}%
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col gap-2 px-1.5 pb-1 pt-3">
        <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          {offer.store_name}
        </span>
        <Link
          href={`/oferta/${offer.id}`}
          className="line-clamp-2 text-sm font-medium text-zinc-900 group-hover:text-marca-escuro"
        >
          {offer.title}
        </Link>
        <div className="mt-auto">
          {offer.old_price && discount ? (
            <div className="text-xs text-zinc-400 line-through">{formatPrice(offer.old_price)}</div>
          ) : null}
          {noPrice || offer.price == null ? null : (
            <div className="text-lg font-bold text-zinc-900">{formatPrice(offer.price)}</div>
          )}
          {offer.coupon_code ? (
            <div className="mt-1 text-xs text-emerald-700">
              Cupom: <strong>{offer.coupon_code}</strong>
            </div>
          ) : null}
        </div>
        <StoreButton
          offer={offer}
          className="mt-2 rounded-lg bg-marca px-3 py-2 text-center text-sm font-semibold text-white hover:bg-marca-escuro"
        />
      </div>
    </article>
  );
}

export function OfferGrid({ offers, empty }: { offers: Offer[]; empty?: string }) {
  if (offers.length === 0) {
    return <p className="py-12 text-center text-zinc-500">{empty ?? "Nenhuma oferta encontrada."}</p>;
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {offers.map((o) => (
        <OfferCard key={o.id} offer={o} />
      ))}
    </div>
  );
}

export function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="aspect-[3/5] animate-pulse rounded-xl bg-zinc-100" />
      ))}
    </div>
  );
}

/** Produto vindo da busca ao vivo na API da loja (não fica salvo no banco). */
export function LiveOfferCard({ offer }: { offer: OfferInput }) {
  const discount = discountPercent(offer.price, offer.old_price);
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
      <div className="relative">
        <OfferImage offer={offer} className="aspect-square w-full" />
        {discount ? (
          <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
            -{discount}%
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">{offer.store_name}</span>
        <p className="line-clamp-2 text-sm font-medium text-zinc-900">{offer.title}</p>
        <div className="mt-auto">
          {offer.old_price && discount ? (
            <div className="text-xs text-zinc-400 line-through">{formatPrice(offer.old_price)}</div>
          ) : null}
          {offer.price != null ? (
            <div className="text-lg font-bold text-zinc-900">{formatPrice(offer.price)}</div>
          ) : null}
        </div>
        <a
          href={offer.affiliate_url}
          target="_blank"
          rel="sponsored nofollow noopener"
          className="mt-2 rounded-lg bg-marca px-3 py-2 text-center text-sm font-semibold text-white hover:bg-marca-escuro"
        >
          {storeButtonLabel(offer)}
        </a>
      </div>
    </article>
  );
}

/** Vitrine de ofertas que desliza para o lado, com setas no computador. */
export function OfferRow({ offers, empty, label }: { offers: Offer[]; empty?: string; label?: string }) {
  if (offers.length === 0) {
    return <p className="rounded-xl bg-white py-8 text-center text-sm text-zinc-500">{empty ?? "Em breve, novas ofertas aqui."}</p>;
  }
  return (
    <Carousel label={label}>
      {offers.map((o) => (
        <div key={o.id} className="w-44 shrink-0 snap-start sm:w-52 lg:w-[calc((100%-4rem)/5)]">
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
