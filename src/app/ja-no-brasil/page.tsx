import { InfiniteOffers } from "@/components/InfiniteOffers";
import { GridSkeleton } from "@/components/OfferCard";
import { feedPage } from "@/lib/offers";
import { Truck } from "lucide-react";
import { Suspense } from "react";

export const metadata = {
  title: "Já no Brasil",
  description: "Ofertas de produtos que já estão no Brasil, enviados de dentro do país.",
  alternates: { canonical: "/ja-no-brasil" },
};

async function BrazilOffers() {
  return (
    <InfiniteOffers
      first={await feedPage({ inBrazil: true })}
      params={{ brasil: "1" }}
      empty="Estamos conferindo quais produtos já estão no Brasil. Enquanto isso, veja os outros anúncios no menu acima."
    />
  );
}

export default function InBrazilPage() {
  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <span className="rounded-full bg-destaque p-3 text-marca">
          <Truck className="h-6 w-6" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-bold">Já no Brasil</h1>
          <p className="text-sm text-zinc-600">
            Produtos com envio de dentro do país. Confira o prazo e o frete para o seu CEP na loja antes de comprar.
          </p>
        </div>
      </div>
      <Suspense fallback={<GridSkeleton />}>
        <BrazilOffers />
      </Suspense>
    </>
  );
}
