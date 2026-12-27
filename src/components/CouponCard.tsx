import type { Coupon } from "@/lib/cupons";
import { CTA_CLASS } from "@/lib/store-label";
import { CopyCode } from "./CopyCode";

/** Cupom geral de uma loja. O link vai direto para a loja, com o destino e a relação de afiliado visíveis. */
export function CouponCard({ coupon }: { coupon: Coupon }) {
  return (
    <article className="flex h-full flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <p className="text-xs text-zinc-500">Cupom da {coupon.store} · Publicidade, link de afiliado</p>
      <h2 className="text-lg font-bold leading-snug">{coupon.title}</h2>
      <p className="text-sm text-zinc-600">{coupon.conditions}</p>
      <div className="mt-auto flex flex-col gap-3">
        <p className="text-xs text-zinc-500">Validade: {coupon.validity}</p>
        {coupon.code ? <CopyCode code={coupon.code} /> : null}
        <a
          href={coupon.url}
          target="_blank"
          rel="sponsored nofollow noopener"
          className={`rounded-lg px-4 py-3 text-center font-semibold ${CTA_CLASS}`}
        >
          {coupon.cta}
        </a>
      </div>
    </article>
  );
}
