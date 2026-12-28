import { InfiniteOffers } from "@/components/InfiniteOffers";
import { GridSkeleton } from "@/components/OfferCard";
import { feedPage } from "@/lib/offers";
import { Factory } from "lucide-react";
import { Suspense } from "react";

export const metadata = {
  title: "Fabricado no Brasil",
  description: "Ofertas de produtos fabricados no Brasil, segundo os vendedores.",
  alternates: { canonical: "/fabricado-no-brasil" },
};

async function MadeInBrazilOffers() {
  return (
    <InfiniteOffers
      first={await feedPage({ madeInBrazil: true })}
      params={{ fabricado: "1" }}
      empty="Esta lista está sendo atualizada. Volte em instantes."
    />
  );
}

export default function MadeInBrazilPage() {
  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <span className="rounded-full bg-destaque p-3 text-marca">
          <Factory className="h-6 w-6" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-bold">Fabricado no Brasil</h1>
          <p className="text-sm text-zinc-600">
            País de fabricação informado pelo vendedor. Confira na loja de onde sai o envio e o prazo para o seu CEP.
          </p>
        </div>
      </div>
      <Suspense fallback={<GridSkeleton />}>
        <MadeInBrazilOffers />
      </Suspense>
    </>
  );
}
