import { OfferImage } from "@/components/OfferCard";
import { getCategory } from "@/lib/catalog";
import { discountPercent, formatPrice } from "@/lib/format";
import { getOffer } from "@/lib/offers";
import { CTA_CLASS, hidesPrice } from "@/lib/store-label";
import { StoreButton } from "@/components/StoreButton";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export async function generateMetadata({ params }: PageProps<"/oferta/[id]">): Promise<Metadata> {
  const { id } = await params;
  const offer = await getOffer(id);
  if (!offer) return {};
  return {
    title: offer.title,
    description:
      hidesPrice(offer) || offer.price == null
        ? `${offer.title} na ${offer.store_name}.`
        : `${offer.title} por ${formatPrice(offer.price)} na ${offer.store_name}.`,
    alternates: { canonical: `/oferta/${offer.id}` },
    openGraph: offer.image_url ? { images: [offer.image_url] } : undefined,
  };
}

async function OfferDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const offer = await getOffer(id);
  if (!offer) notFound();
  const noPrice = hidesPrice(offer);
  const discount = noPrice ? null : discountPercent(offer.price, offer.old_price);
  const category = getCategory(offer.category_slug);
  const updated = new Date(offer.updated_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });

  return (
    <article className="grid gap-6 rounded-xl border border-zinc-200 bg-white p-4 md:grid-cols-2 md:p-8">
      <OfferImage offer={offer} className="aspect-square w-full rounded-lg" />
      <div className="flex flex-col gap-3">
        <div className="text-sm text-zinc-500">
          <Link href={`/loja/${offer.store_slug}`} className="hover:underline">{offer.store_name}</Link>
          {category ? (
            <>
              {" · "}
              <Link href={`/categoria/${category.slug}`} className="hover:underline">{category.name}</Link>
            </>
          ) : null}
        </div>
        <h1 className="text-2xl font-bold">{offer.title}</h1>
        {offer.old_price && discount ? (
          <div className="text-zinc-400">
            <span className="line-through">{formatPrice(offer.old_price)}</span>{" "}
            <span className="font-semibold text-red-600">-{discount}%</span>
          </div>
        ) : null}
        {noPrice || offer.price == null ? null : (
          <div className="text-3xl font-extrabold">{formatPrice(offer.price)}</div>
        )}
        {offer.coupon_code ? (
          <div className="rounded-lg border border-dashed border-emerald-500 bg-emerald-50 p-3 text-sm">
            Use o cupom <strong>{offer.coupon_code}</strong>
          </div>
        ) : null}
        <StoreButton
          offer={offer}
          className={`rounded-lg px-6 py-3 text-center text-lg font-semibold ${CTA_CLASS}`}
        />
        <p className="text-xs text-zinc-500">
          {noPrice
            ? "O preço atual aparece na loja. Link de afiliado."
            : `Preço verificado em ${updated}. Pode mudar a qualquer momento: confira na loja antes de comprar. Link de afiliado.`}
        </p>
      </div>
    </article>
  );
}

export default function OfferPage({ params }: PageProps<"/oferta/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-zinc-100" />}>
      <OfferDetails params={params} />
    </Suspense>
  );
}
