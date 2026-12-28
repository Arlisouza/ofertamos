import { InfiniteOffers } from "@/components/InfiniteOffers";
import { GridSkeleton } from "@/components/OfferCard";
import { searchPage, searchTerm } from "@/lib/live-search";
import type { Metadata } from "next";
import { Suspense } from "react";

type SP = Promise<Record<string, string | string[] | undefined>>;

async function typedTerm(searchParams: SP): Promise<string> {
  const { q } = await searchParams;
  return ((Array.isArray(q) ? q[0] : q) ?? "").trim().slice(0, 100);
}

export async function generateMetadata({ searchParams }: PageProps<"/busca">): Promise<Metadata> {
  const raw = await typedTerm(searchParams);
  return { title: raw ? `${raw}: resultados da busca` : "Busca", robots: { index: false } };
}

async function Offers({ term }: { term: string }) {
  const first = await searchPage(term);
  return (
    <>
      {first.similar && first.offers.length > 0 ? (
        <p className="mb-4 text-zinc-600">
          Não encontramos exatamente esse produto agora. Veja opções semelhantes:
        </p>
      ) : null}
      <InfiniteOffers
        key={term}
        first={first}
        params={{ q: term }}
        empty="Nenhuma oferta encontrada para essa busca. Tente outras palavras."
      />
    </>
  );
}

async function Results({ searchParams }: { searchParams: SP }) {
  const raw = await typedTerm(searchParams);
  const term = searchTerm(raw);
  if (!term) return <p className="text-zinc-500">Digite o que você procura na busca acima.</p>;
  return (
    <>
      <h1 className="mb-4 break-words text-xl font-bold md:text-2xl">Resultados para &ldquo;{raw}&rdquo;</h1>
      <Suspense key={term} fallback={<GridSkeleton />}>
        <Offers term={term} />
      </Suspense>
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
