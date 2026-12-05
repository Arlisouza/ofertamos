import { GridSkeleton, LiveOfferCard, OfferGrid } from "@/components/OfferCard";
import { LIVE_STORES, liveSearch } from "@/lib/live-search";
import { listOffers, listStores } from "@/lib/offers";
import Link from "next/link";
import { Suspense } from "react";

export const metadata = { title: "Busca", robots: { index: false } };

type SP = Promise<Record<string, string | string[] | undefined>>;

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 100) ?? "";
}

async function StoreFilter({ q, store }: { q: string; store: string }) {
  const stored = await listStores();
  const stores = new Map(stored.map((s) => [s.slug, s.name]));
  for (const s of LIVE_STORES) if (s.configured()) stores.set(s.slug, s.name);
  const chip = (slug: string, name: string) => {
    const active = slug === store;
    const params = new URLSearchParams({ q, ...(slug ? { loja: slug } : {}) });
    return (
      <Link
        key={slug || "todas"}
        href={`/busca?${params}`}
        className={`shrink-0 rounded-full border px-3 py-1 text-sm ${
          active ? "border-orange-500 bg-orange-500 text-white" : "border-zinc-300 bg-white hover:border-orange-400"
        }`}
      >
        {name}
      </Link>
    );
  };
  return (
    <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
      {chip("", "Todas as lojas")}
      {[...stores].sort((a, b) => a[1].localeCompare(b[1])).map(([slug, name]) => chip(slug, name))}
    </div>
  );
}

async function LiveSection({ q, store }: { q: string; store: string }) {
  const results = await liveSearch(q, store || undefined);
  const withOffers = results.filter((r) => r.offers.length > 0);
  if (withOffers.length === 0) return null;
  return (
    <>
      {withOffers.map((r) => (
        <section key={r.store} className="mt-10">
          <h2 className="mb-3 text-lg font-bold">Mais resultados na {r.store}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {r.offers.map((o) => (
              <LiveOfferCard key={`${o.source}-${o.external_id}`} offer={o} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

async function Results({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = first(sp.q);
  const store = first(sp.loja);
  if (!q) return <p className="text-zinc-500">Digite o que você procura na busca acima.</p>;
  const offers = await listOffers({ search: q, store: store || undefined, limit: 60 });
  const liveStore = LIVE_STORES.some((s) => s.slug === store);
  return (
    <>
      <h1 className="mb-3 text-2xl font-bold">Resultados para &ldquo;{q}&rdquo;</h1>
      <StoreFilter q={q} store={store} />
      <h2 className="mb-3 text-lg font-bold">Ofertas selecionadas</h2>
      <OfferGrid
        offers={offers}
        empty={
          liveStore || !store
            ? "Nenhuma oferta selecionada para essa busca. Veja abaixo os resultados direto das lojas."
            : "Nenhuma oferta encontrada nessa loja."
        }
      />
      {!store || liveStore ? (
        <Suspense fallback={<div className="mt-10"><GridSkeleton /></div>}>
          <LiveSection q={q} store={store} />
        </Suspense>
      ) : null}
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
