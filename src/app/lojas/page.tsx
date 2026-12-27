import { listStores } from "@/lib/offers";
import { PARTNER_STORES } from "@/lib/site";
import { Store } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Lojas parceiras", alternates: { canonical: "/lojas" } };

export default async function StoresPage() {
  const withOffers = await listStores();
  const all = new Map(PARTNER_STORES.map((s) => [s.slug, s.name]));
  for (const s of withOffers) all.set(s.slug, s.name);
  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">Lojas parceiras</h1>
      <p className="mb-6 text-zinc-600">Escolha uma loja para ver só as ofertas dela.</p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[...all].map(([slug, name]) => (
          <li key={slug}>
            <Link
              href={`/loja/${slug}`}
              className="flex flex-col items-center gap-3 rounded-xl border border-zinc-200 bg-white p-6 text-center font-semibold hover:border-marca hover:text-marca"
            >
              <span className="rounded-full bg-destaque/20 p-3 text-marca">
                <Store className="h-6 w-6" aria-hidden />
              </span>
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
