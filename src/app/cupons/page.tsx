import { CouponCard } from "@/components/CouponCard";
import { InfiniteOffers } from "@/components/InfiniteOffers";
import { COUPONS, COUPONS_CHECKED_AT } from "@/lib/cupons";
import { feedPage } from "@/lib/offers";
import { Ticket } from "lucide-react";
import { Suspense } from "react";

export const metadata = {
  title: "Cupons de desconto",
  description: "Cupons de desconto da Temu, Shein, Shopee e de outras lojas parceiras, com as condições de cada um.",
  alternates: { canonical: "/cupons" },
};

function StoreCoupons() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {COUPONS.map((c) => (
        <CouponCard key={c.id} coupon={c} />
      ))}
    </div>
  );
}

async function CouponOffers() {
  const first = await feedPage({ withCoupon: true });
  if (first.offers.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="mb-4 text-xl font-bold">Produtos com cupom</h2>
      <InfiniteOffers first={first} params={{ cupom: "1" }} />
    </section>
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
          <p className="text-sm text-zinc-600">
            Copie o código ou resgate na loja. Conferidos em {COUPONS_CHECKED_AT}; a loja pode mudar as regras.
          </p>
        </div>
      </div>
      <StoreCoupons />
      <Suspense fallback={null}>
        <CouponOffers />
      </Suspense>
    </>
  );
}
