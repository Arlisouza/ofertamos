import { OfferImage, OfferRow, RowSkeleton } from "@/components/OfferCard";
import { Section } from "@/components/Section";
import { StoreButton } from "@/components/StoreButton";
import { formatPrice } from "@/lib/format";
import { listPublishedOffers } from "@/lib/instagram/store";
import { listBalanced } from "@/lib/offers";
import { CTA_CLASS, soldAt } from "@/lib/store-label";
import { Factory, Ticket, Truck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

export const metadata = {
  title: "Achados do Instagram",
  description: "Os produtos que apareceram no @ofertamos, com o preço de agora e o link da loja.",
  alternates: { canonical: "/instagram" },
};

const SHORTCUTS = [
  { href: "/cupons", label: "Cupons", Icon: Ticket },
  { href: "/ja-no-brasil", label: "Já no Brasil", Icon: Truck },
  { href: "/fabricado-no-brasil", label: "Fabricado no Brasil", Icon: Factory },
];

/** Os botões vão direto à loja: o clique que sai desta página conta como vindo do Instagram. */
async function Posted() {
  const items = await listPublishedOffers();
  if (items.length === 0) {
    return <p className="mb-10 rounded-xl bg-white p-6 text-center text-sm text-zinc-600">Os achados dos posts aparecem aqui assim que são publicados.</p>;
  }
  return (
    <ul className="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map(({ headline, offer }) => (
        <li key={offer.id} className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-2 shadow-sm">
          <OfferImage offer={offer} className="aspect-square w-full rounded-xl" />
          <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3">
            <h2 className="font-bold leading-tight">{headline}</h2>
            <p className="mt-1 line-clamp-2 text-xs text-zinc-500">{offer.title}</p>
            {offer.price == null ? null : <p className="mt-auto pt-2 text-lg font-bold">{formatPrice(offer.price)}</p>}
            <StoreButton offer={offer} className={`mt-2 rounded-lg px-3 py-2.5 text-center text-sm font-semibold ${CTA_CLASS}`} />
            <p className="mt-1 truncate text-center text-[11px] text-zinc-500">{soldAt(offer)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

async function More() {
  return <OfferRow label="Outras ofertas" offers={await listBalanced({ limit: 16 })} />;
}

export default function InstagramPage() {
  return (
    <>
      <h1 className="text-2xl font-extrabold">Viu no Instagram? Está aqui.</h1>
      <p className="mb-4 mt-1 text-sm text-zinc-600">Os produtos do @ofertamos, do post mais novo ao mais antigo. Links de afiliado: podemos receber comissão da loja.</p>
      <nav className="mb-6 flex flex-wrap gap-2" aria-label="Atalhos">
        {SHORTCUTS.map(({ href, label, Icon }) => (
          <Link key={href} href={href} className="flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-sm font-semibold hover:border-marca hover:text-marca">
            <Icon className="h-4 w-4" aria-hidden /> {label}
          </Link>
        ))}
      </nav>
      <Suspense fallback={<div className="mb-10 h-64 animate-pulse rounded-xl bg-zinc-200/60" />}>
        <Posted />
      </Suspense>
      <Section title="Mais ofertas de hoje" href="/">
        <Suspense fallback={<RowSkeleton />}>
          <More />
        </Suspense>
      </Section>
    </>
  );
}
