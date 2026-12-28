"use client";

import { Exits } from "@/components/Exits";

/** Falha ao montar uma página. O topo, com a busca, continua no lugar. */
export default function PageError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div role="alert" className="py-10 text-center">
      <h1 className="text-2xl font-bold">Não conseguimos carregar esta página</h1>
      <p className="mt-2 text-zinc-600">O problema é nosso e costuma passar em instantes.</p>
      <button type="button" onClick={() => retry()} className="mt-4 rounded-lg border border-zinc-300 bg-white px-6 py-3 font-bold hover:border-marca">
        Tentar de novo
      </button>
      <div>
        <Exits />
      </div>
    </div>
  );
}
