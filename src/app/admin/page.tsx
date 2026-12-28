import { formatPrice } from "@/lib/format";
import { listOffersForAdmin } from "@/lib/offers";
import { isDemoMode } from "@/lib/supabase";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { OfferForm } from "./OfferForm";
import { PriceCheck } from "./PriceCheck";
import { OfferRowActions } from "./OfferRowActions";
import { mlConnectionStatus } from "@/lib/sources/mercadolivre";

async function MercadoLivreStatus() {
  await connection();
  if (isDemoMode || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const status = await mlConnectionStatus().catch(() => "desconectado" as const);
  const box = "rounded-xl border p-3 text-sm";
  if (status === "sem-chaves") {
    return (
      <p className={`${box} border-amber-200 bg-amber-50 text-amber-900`}>
        Mercado Livre: cadastre ML_CLIENT_ID e ML_CLIENT_SECRET no Cloud Run para ativar o
        preenchimento automático.
      </p>
    );
  }
  if (status === "conectado") {
    return (
      <p className={`${box} border-emerald-200 bg-emerald-50 text-emerald-800`}>
        Mercado Livre conectado: cole o link de afiliado e use &ldquo;Preencher pelo Mercado Livre&rdquo;.
      </p>
    );
  }
  return (
    <p className={`${box} border-zinc-200 bg-white`}>
      Mercado Livre ainda não conectado.{" "}
      <a href="/admin/mercadolivre/conectar" className="font-semibold text-marca hover:underline">
        Conectar minha conta
      </a>
    </p>
  );
}

export const metadata = { title: "Painel", robots: { index: false, follow: false } };

async function OfferTable() {
  await connection();
  if (isDemoMode || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return (
      <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
        Configure o Supabase (SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY) para
        cadastrar e ver ofertas.
      </p>
    );
  }
  const offers = await listOffersForAdmin(150);
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500">
          <tr>
            <th className="p-2">Oferta</th>
            <th className="p-2">Loja</th>
            <th className="p-2">Preço</th>
            <th className="p-2">Origem</th>
            <th className="p-2">Status</th>
            <th className="p-2" />
          </tr>
        </thead>
        <tbody>
          {offers.map((o) => (
            <tr key={o.id} className="border-t border-zinc-100">
              <td className="max-w-xs truncate p-2">
                <a href={`/oferta/${o.id}`} target="_blank" className="hover:underline">{o.title}</a>
              </td>
              <td className="p-2">{o.store_name}</td>
              <td className="p-2">{o.price == null ? "—" : formatPrice(o.price)}</td>
              <td className="p-2">{o.manual ? "Manual" : "Automática"}</td>
              <td className="p-2">
                {o.active ? "Ativa" : "Pausada"}
                {o.featured ? " · Destaque" : ""}
                {o.ships_from_brazil ? " · Já no Brasil" : ""}
              </td>
              <td className="p-2">
                <OfferRowActions id={o.id} active={o.active} featured={o.featured} inBrazil={Boolean(o.ships_from_brazil)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <div className="space-y-3">
        <Suspense>
          <MercadoLivreStatus />
        </Suspense>
        <OfferForm />
      </div>
      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Ofertas</h2>
          <Link href="/admin/instagram" className="text-sm font-semibold text-marca hover:underline">
            Posts do Instagram →
          </Link>
        </div>
        <Suspense>
          <PriceCheck />
        </Suspense>
        <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-zinc-100" />}>
          <OfferTable />
        </Suspense>
      </section>
    </div>
  );
}
