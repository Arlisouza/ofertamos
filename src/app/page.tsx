import { GridSkeleton, OfferGrid } from "@/components/OfferCard";
import { listOffers } from "@/lib/offers";
import { Suspense } from "react";

async function Featured() {
  const offers = await listOffers({ featured: true, limit: 10 });
  if (offers.length === 0) return null;
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-xl font-bold">Destaques do dia</h2>
      <OfferGrid offers={offers} />
    </section>
  );
}

async function Latest() {
  const offers = await listOffers({ limit: 40 });
  return <OfferGrid offers={offers} empty="Ainda não há ofertas. Volte em breve!" />;
}

export default function Home() {
  return (
    <>
      <Suspense fallback={<GridSkeleton />}>
        <Featured />
      </Suspense>
      <section>
        <h2 className="mb-3 text-xl font-bold">Ofertas mais recentes</h2>
        <Suspense fallback={<GridSkeleton />}>
          <Latest />
        </Suspense>
      </section>
    </>
  );
}
