import { GridSkeleton, OfferGrid } from "@/components/OfferCard";
import { listOffers } from "@/lib/offers";
import { Suspense } from "react";

export const metadata = { title: "Busca", robots: { index: false } };

async function Results({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 100) ?? "";
  if (!q) return <p className="text-zinc-500">Digite o que você procura na busca acima.</p>;
  const offers = await listOffers({ search: q, limit: 60 });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Resultados para &ldquo;{q}&rdquo;</h1>
      <OfferGrid offers={offers} empty="Nenhuma oferta encontrada para essa busca." />
    </>
  );
}

export default function SearchPage({ searchParams }: PageProps<"/busca">) {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}
