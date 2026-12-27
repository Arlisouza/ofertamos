import { InfiniteOffers } from "@/components/InfiniteOffers";
import { GridSkeleton } from "@/components/OfferCard";
import { feedPage } from "@/lib/offers";
import { Ticket } from "lucide-react";
import { Suspense } from "react";

export const metadata = {
  title: "Cupons de desconto",
  description: "Cupons de desconto válidos das lojas parceiras.",
  alternates: { canonical: "/cupons" },
};

async function CouponOffers() {
  return (
    <InfiniteOffers
      first={await feedPage({ withCoupon: true })}
      params={{ cupom: "1" }}
      empty="Nenhum cupom ativo agora. Entre no nosso grupo para receber os próximos assim que saírem."
    />
  );
}

export default function CouponsPage() {
  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <span className="rounded-full bg-destaque p-3 text-marca">
          <Ticket className="h-6 w-6" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-bold">Cupons de desconto</h1>
          <p className="text-sm text-zinc-600">Copie o cupom e use no carrinho da loja.</p>
        </div>
      </div>
      <Suspense fallback={<GridSkeleton />}>
        <CouponOffers />
      </Suspense>
    </>
  );
}
