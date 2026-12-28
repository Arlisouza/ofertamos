"use client";

import { useEffect, useRef, useState } from "react";
import type { OfferOrder, OfferPage } from "@/lib/types";
import { InfiniteOffers } from "./InfiniteOffers";
import { GridSkeleton } from "./OfferCard";

const ORDERS: { value: OfferOrder | ""; label: string }[] = [
  { value: "", label: "Variadas" },
  { value: "menor-preco", label: "Menor preço" },
  { value: "maior-preco", label: "Maior preço" },
  { value: "maior-desconto", label: "Maior desconto" },
];

/** Lista sem fim com a escolha da ordem. A ordem fica no endereço, para o voltar do navegador não perdê-la. */
export function SortableOffers({
  first,
  params,
  empty,
}: {
  first: OfferPage;
  params: Record<string, string>;
  empty?: string;
}) {
  const [order, setOrder] = useState<OfferOrder | "">("");
  const [page, setPage] = useState<OfferPage | null>(first);
  const [failed, setFailed] = useState(false);
  /** Número do último pedido: a resposta de uma escolha anterior é ignorada. */
  const request = useRef(0);

  async function choose(value: OfferOrder | "") {
    const mine = ++request.current;
    setOrder(value);
    setFailed(false);
    const url = new URL(location.href);
    if (value) url.searchParams.set("ordem", value);
    else url.searchParams.delete("ordem");
    if (url.href !== location.href) history.replaceState(null, "", url);
    if (!value) return setPage(first);
    setPage(null);
    try {
      const res = await fetch(`/api/ofertas?${new URLSearchParams({ ...params, ordem: value })}`);
      if (!res.ok) throw new Error(String(res.status));
      const sorted: OfferPage = await res.json();
      if (mine === request.current) setPage(sorted);
    } catch {
      if (mine === request.current) setFailed(true);
    }
  }

  // O servidor entrega a página sem a ordem (ela é igual para todos), e o navegador aplica a do endereço.
  const start = useRef(choose);
  useEffect(() => {
    const saved = ORDERS.find((o) => o.value && o.value === new URLSearchParams(location.search).get("ordem"));
    if (saved) queueMicrotask(() => void start.current(saved.value));
  }, []);

  if (first.offers.length === 0) return <InfiniteOffers first={first} params={params} empty={empty} />;
  return (
    <>
      <label className="mb-3 flex items-center justify-end gap-2 text-sm text-zinc-600">
        Ordenar por
        <select
          value={order}
          onChange={(e) => void choose(e.target.value as OfferOrder | "")}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base font-medium text-zinc-900 sm:text-sm"
        >
          {ORDERS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </label>
      {page ? (
        <InfiniteOffers key={order} first={page} params={order ? { ...params, ordem: order } : params} empty={empty} />
      ) : failed ? (
        <div role="alert" className="py-12 text-center text-zinc-600">
          <p className="mb-3">Não deu para ordenar as ofertas agora.</p>
          <button type="button" onClick={() => void choose(order)} className="rounded-lg bg-marca px-8 py-3 font-bold text-white hover:bg-marca-escuro">
            Tentar de novo
          </button>
        </div>
      ) : (
        <div role="status" aria-label="Ordenando ofertas"><GridSkeleton /></div>
      )}
    </>
  );
}
