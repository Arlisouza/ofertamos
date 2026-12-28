import { JsonLd } from "@/components/JsonLd";
import { CopyCode } from "@/components/CopyCode";
import { OfferImage, OfferRow } from "@/components/OfferCard";
import { Section } from "@/components/Section";
import { SITE } from "@/lib/site";
import { getCategory } from "@/lib/catalog";
import { discountPercent, formatDeadline, formatPrice, priceVaries } from "@/lib/format";
import { getOffer, listSimilar, toCard } from "@/lib/offers";
import { breadcrumbData, productData } from "@/lib/structured-data";
import { CTA_CLASS, hidesPrice, soldAt } from "@/lib/store-label";
import { CouponBox, HighlightTag } from "@/components/HighlightTag";
import { ShareButton } from "@/components/ShareButton";
import { StoreButton } from "@/components/StoreButton";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export async function generateMetadata({ params }: PageProps<"/oferta/[id]">): Promise<Metadata> {
  const { id } = await params;
  const offer = await getOffer(id);
  if (!offer) return {};
  const price = hidesPrice(offer) || offer.price == null ? null : formatPrice(offer.price);
  const description = price ? `${offer.title} por ${price}. ${soldAt(offer)}.` : `${offer.title} em oferta.`;
  return {
    title: offer.title,
    description,
    alternates: { canonical: `/oferta/${offer.id}` },
    // É o que aparece quando alguém manda o link no WhatsApp.
    openGraph: {
      siteName: SITE.name,
      locale: "pt_BR",
      type: "website",
      title: price ? `${price}: ${offer.title}` : offer.title,
      description,
      url: `/oferta/${offer.id}`,
      images: offer.image_url ? [offer.image_url] : undefined,
    },
  };
}

async function OfferDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const offer = await getOffer(id);
  if (!offer?.image_url) notFound(); // todo anúncio precisa ter foto
  const noPrice = hidesPrice(offer);
  const discount = noPrice ? null : discountPercent(offer.price, offer.old_price);
  const category = getCategory(offer.category_slug);
  const updated = new Date(offer.updated_at).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  });

  const product = productData(offer);

  return (
    <article className="grid gap-4 rounded-xl border border-zinc-200 bg-white p-4 md:grid-cols-2 md:gap-8 md:p-8 lg:grid-cols-[28rem_minmax(0,1fr)]">
      {product ? <JsonLd data={product} /> : null}
      <JsonLd
        data={breadcrumbData([
          ...(category ? [{ name: category.name, path: `/categoria/${category.slug}` }] : []),
          { name: offer.title, path: `/oferta/${offer.id}` },
        ])}
      />
      <OfferImage offer={offer} original priority className="mx-auto aspect-square w-full max-w-64 rounded-lg md:max-w-none" />
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          {category ? (
            <Link href={`/categoria/${category.slug}`} className="w-fit py-2 text-sm text-zinc-600 hover:underline">
              {category.name}
            </Link>
          ) : (
            <span />
          )}
          <ShareButton title={offer.title} path={`/oferta/${offer.id}`} />
        </div>
        <HighlightTag offer={toCard(offer)} />
        <h1 className="text-xl font-bold leading-snug md:text-2xl">{offer.title}</h1>
        {offer.old_price && discount ? (
          <div className="text-zinc-500">
            <span className="sr-only">De </span>
            <s>{formatPrice(offer.old_price)}</s>{" "}
            <span className="font-semibold text-red-600">-{discount}%</span>
          </div>
        ) : null}
        {noPrice || offer.price == null ? null : (
          <div className="text-3xl font-extrabold">
            <span className="sr-only">Por </span>
            {formatPrice(offer.price)}</div>
        )}
        {/* A API da Shopee informa o menor preço entre as opções do anúncio. */}
        {offer.source === "shopee" && !noPrice ? (
          <p className="text-sm text-zinc-600">
            {priceVaries(offer)
              ? `Preço da opção mais barata. As outras custam até ${formatPrice(offer.price_max!)}.`
              : "Preço da opção mais barata. Outra cor ou tamanho pode custar mais."}
          </p>
        ) : null}
        {offer.coupon_code ? (
          <CouponBox offer={toCard(offer)}>
            <p className="mb-2">
              Use o cupom no carrinho da loja
              {offer.expires_at ? `, até ${formatDeadline(offer.expires_at)}` : null}. Confira o valor mínimo.
            </p>
            <CopyCode code={offer.coupon_code} />
          </CouponBox>
        ) : null}
        <StoreButton
          offer={toCard(offer)}
          className={`rounded-lg px-6 py-3 text-center text-lg font-semibold max-md:hidden ${CTA_CLASS}`}
        />
        <p className="text-sm text-zinc-700">
          Você compra no site da loja. Frete e impostos, se houver, aparecem lá antes do pagamento.
        </p>
        <p className="text-xs text-zinc-600">
          {soldAt(offer)}.{" "}
          {noPrice
            ? "O preço atual aparece na loja. Link de afiliado."
            : `Preço verificado em ${updated}. Pode mudar a qualquer momento: confira na loja antes de comprar. Link de afiliado.`}
        </p>
      </div>
      {/* No celular o botão fica sempre à mão, sem precisar rolar a página. */}
      <div
        data-barra-compra
        className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-4px_16px_rgb(0_0_0/0.08)] md:hidden"
      >
        <div className="flex items-center gap-3">
          {noPrice || offer.price == null ? null : (
            <strong className="shrink-0 text-xl font-extrabold">{formatPrice(offer.price)}</strong>
          )}
          <StoreButton
            offer={toCard(offer)}
            className={`min-w-0 flex-1 rounded-lg px-3 py-3 text-center font-semibold ${CTA_CLASS}`}
          />
        </div>
        <p className="mt-1 text-center text-[11px] text-zinc-600">{soldAt(offer)}</p>
      </div>
    </article>
  );
}

async function Similar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const offer = await getOffer(id);
  if (!offer?.image_url) return null;
  const offers = await listSimilar(offer).catch(() => []);
  if (offers.length < 2) return null;
  return (
    <div className="mt-8">
      <Section title="Veja também" href={offer.category_slug ? `/categoria/${offer.category_slug}` : undefined}>
        <OfferRow label="Produtos parecidos" offers={offers} />
      </Section>
    </div>
  );
}

export default function OfferPage({ params }: PageProps<"/oferta/[id]">) {
  return (
    <>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-zinc-100" />}>
        <OfferDetails params={params} />
      </Suspense>
      <Suspense>
        <Similar params={params} />
      </Suspense>
    </>
  );
}
