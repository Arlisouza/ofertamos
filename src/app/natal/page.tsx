import { InfiniteOffers } from "@/components/InfiniteOffers";
import { GridSkeleton } from "@/components/OfferCard";
import { feedPage } from "@/lib/offers";
import { Gift } from "lucide-react";
import { Suspense } from "react";

export const metadata = {
  title: "Especial de Natal",
  description: "Presentes e decoração de Natal com desconto.",
  alternates: { canonical: "/natal" },
};

async function ChristmasOffers() {
  return (
    <InfiniteOffers
      first={await feedPage({ campaign: "natal" })}
      params={{ campanha: "natal" }}
      empty="As ofertas de Natal estão sendo atualizadas. Volte em instantes."
    />
  );
}

export default function ChristmasPage() {
  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <span className="rounded-full bg-destaque p-3 text-marca">
          <Gift className="h-6 w-6" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-bold">Especial de Natal</h1>
          <p className="text-sm text-zinc-600">Presentes e decoração com desconto, escolhidos entre os mais vendidos.</p>
        </div>
      </div>
      <Suspense fallback={<GridSkeleton />}>
        <ChristmasOffers />
      </Suspense>
    </>
  );
}
