"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CardOffer, OfferPage } from "@/lib/types";
import { GRID_CLASS, GridSkeleton, OfferCard } from "./OfferCard";

/** Quantas partes carregam sozinhas antes de pedir um toque, para dar para chegar ao rodapé. */
const AUTO_LOADS = 5;

const keyOf = (o: CardOffer) => `${o.source}-${o.external_id}`;

function Cards({ offers }: { offers: CardOffer[] }) {
  return (
    <div className={GRID_CLASS}>
      {offers.map((o) => (
        <OfferCard key={keyOf(o)} offer={o} />
      ))}
    </div>
  );
}

/** Lista sem fim: carrega mais ofertas quando a pessoa chega perto do final. */
export function InfiniteOffers({
  first,
  params,
  empty = "Nenhuma oferta encontrada.",
}: {
  first: OfferPage;
  /** Filtros da lista, repassados a /api/ofertas. */
  params: Record<string, string>;
  empty?: string;
}) {
  const [offers, setOffers] = useState(first.offers);
  /** Busca: a partir daqui os produtos são só parecidos com o que a pessoa procurou. */
  const [similarFrom, setSimilarFrom] = useState<number | null>(null);
  const [next, setNext] = useState(first.next);
  const [autoLeft, setAutoLeft] = useState(AUTO_LOADS);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const query = new URLSearchParams(params).toString();

  const load = useCallback(async () => {
    if (busy.current || !next) return;
    busy.current = true;
    setStatus("loading");
    try {
      const res = await fetch(`/api/ofertas?${query}${query ? "&" : ""}cursor=${encodeURIComponent(next)}`);
      if (!res.ok) throw new Error(String(res.status));
      const page: OfferPage = await res.json();
      const seen = new Set(offers.map(keyOf));
      setOffers([...offers, ...page.offers.filter((o) => !seen.has(keyOf(o)))]);
      if (page.similar && !first.similar) setSimilarFrom((n) => n ?? offers.length);
      setNext(page.next);
      setStatus("idle");
    } catch {
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }, [next, query, offers, first.similar]);

  const auto = Boolean(next) && autoLeft > 0 && status === "idle";
  useEffect(() => {
    const el = sentinel.current;
    if (!auto || !el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setAutoLeft((n) => n - 1);
        void load();
      },
      { rootMargin: "800px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [auto, load]);

  return (
    <>
      {offers.length > 0 ? (
        <>
          <Cards offers={similarFrom == null ? offers : offers.slice(0, similarFrom)} />
          {similarFrom != null && offers.length > similarFrom ? (
            <>
              <h2 className="mb-3 mt-10 text-lg font-bold">Produtos semelhantes</h2>
              <Cards offers={offers.slice(similarFrom)} />
            </>
          ) : null}
        </>
      ) : !next ? (
        <p className="py-12 text-center text-zinc-500">{empty}</p>
      ) : null}
      <div ref={sentinel} aria-hidden />
      {status === "loading" ? (
        <div className="mt-3" role="status" aria-label="Carregando mais ofertas">
          <GridSkeleton />
        </div>
      ) : null}
      {next && status !== "loading" && (autoLeft === 0 || status === "error") ? (
        <div className="mt-8 text-center">
          {status === "error" ? (
            <p role="alert" className="mb-3 text-sm text-zinc-600">Não deu para carregar mais ofertas agora.</p>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setAutoLeft(AUTO_LOADS);
              void load();
            }}
            className="rounded-lg bg-marca px-8 py-3 font-bold text-white hover:bg-marca-escuro"
          >
            {status === "error" ? "Tentar de novo" : "Ver mais ofertas"}
          </button>
        </div>
      ) : null}
    </>
  );
}
