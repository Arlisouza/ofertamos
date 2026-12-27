import { GridSkeleton, OfferGrid } from "@/components/OfferCard";
import { listOffers } from "@/lib/offers";
import type { Metadata } from "next";
import { Suspense } from "react";

export async function generateMetadata({ params }: PageProps<"/loja/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [first] = await listOffers({ store: slug, limit: 1 });
  const name = first?.store_name ?? slug;
  return {
    title: `Ofertas ${name}`,
    description: `Promoções e cupons da ${name} hoje.`,
    alternates: { canonical: `/loja/${slug}` },
  };
}

async function StoreOffers({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const offers = await listOffers({ store: slug, limit: 60 });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Ofertas {offers[0]?.store_name ?? ""}</h1>
      <OfferGrid offers={offers} empty="Nenhuma oferta desta loja agora." />
    </>
  );
}

export default function StorePage({ params }: PageProps<"/loja/[slug]">) {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <StoreOffers params={params} />
    </Suspense>
  );
}
