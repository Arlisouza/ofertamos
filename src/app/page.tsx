import { CategoryIcon } from "@/components/CategoryIcon";
import { CommunityCta } from "@/components/CommunityCta";
import { OfferRow, RowSkeleton } from "@/components/OfferCard";
import { Section } from "@/components/Section";
import { CATEGORIES } from "@/lib/catalog";
import { listOffers, listStores, listTopDiscounts } from "@/lib/offers";
import { PARTNER_STORES, SITE } from "@/lib/site";
import { Flame, Percent, ShieldCheck, Store, Tag, Ticket } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

/** Categorias que ganham uma seção própria na página inicial. */
const HOME_CATEGORIES = ["eletronicos", "eletrodomesticos", "casa", "moda", "beleza"];

function Hero() {
  return (
    <section className="relative mb-8 overflow-hidden rounded-2xl bg-gradient-to-br from-marca to-marca-escuro text-white">
      <div className="absolute -right-16 -top-20 h-48 w-48 rounded-full bg-destaque/30" aria-hidden />
      <div className="absolute -bottom-16 right-24 h-32 w-32 rounded-full bg-white/10" aria-hidden />
      <div className="relative grid gap-6 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-10">
        <div className="max-w-2xl">
          <p className="mb-2 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            {SITE.slogan}
          </p>
          <h1 className="text-3xl font-extrabold leading-tight md:text-5xl">
            As melhores ofertas da internet, em um só lugar
          </h1>
          <p className="mt-3 text-white/85 md:text-lg">
            Promoções da Shopee, Mercado Livre, Amazon, Magalu, AliExpress e mais, atualizadas
            todos os dias.
          </p>
          <form action="/busca" className="mt-5 flex max-w-xl overflow-hidden rounded-xl bg-white shadow-lg">
            <input
              type="search"
              name="q"
              placeholder="O que você procura hoje?"
              aria-label="Buscar ofertas"
              className="min-w-0 flex-1 px-4 py-3 text-zinc-900 outline-none"
            />
            <button type="submit" className="bg-destaque px-5 font-bold text-zinc-900 hover:brightness-95">
              Buscar
            </button>
          </form>
        </div>
        <ul className="hidden gap-3 text-sm md:grid">
          {[
            { icon: Flame, text: "Ofertas novas todo dia" },
            { icon: ShieldCheck, text: "Só lojas oficiais e conhecidas" },
            { icon: Tag, text: "Você paga o preço da loja" },
          ].map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 backdrop-blur">
              <Icon className="h-5 w-5 text-destaque" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Categories() {
  return (
    <Section title="Categorias">
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {CATEGORIES.filter((c) => c.slug !== "outros").map((c) => (
          <Link
            key={c.slug}
            href={`/categoria/${c.slug}`}
            className="group flex flex-col items-center gap-2 rounded-xl border border-zinc-200 bg-white p-4 text-center text-sm font-medium hover:border-marca"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-destaque/20 text-marca transition group-hover:bg-marca group-hover:text-white">
              <CategoryIcon slug={c.slug} className="h-6 w-6" />
            </span>
            {c.name}
          </Link>
        ))}
      </div>
    </Section>
  );
}

async function Stores() {
  const withOffers = await listStores();
  const all = new Map(PARTNER_STORES.map((s) => [s.slug, s.name]));
  for (const s of withOffers) all.set(s.slug, s.name);
  return (
    <Section title="Lojas parceiras" icon={<Store className="h-5 w-5 text-marca" />} href="/lojas" linkLabel="Ver lojas">
      <div className="flex flex-wrap gap-3">
        {[...all].map(([slug, name]) => (
          <Link
            key={slug}
            href={`/loja/${slug}`}
            className="rounded-xl border border-zinc-200 bg-white px-5 py-3 font-semibold hover:border-marca hover:text-marca"
          >
            {name}
          </Link>
        ))}
      </div>
    </Section>
  );
}

async function Featured() {
  const offers = await listOffers({ featured: true, limit: 10 });
  return <OfferRow offers={offers.length ? offers : await listOffers({ limit: 10 })} />;
}

async function TopDiscounts() {
  return <OfferRow offers={await listTopDiscounts(10)} />;
}

async function Coupons() {
  const offers = await listOffers({ withCoupon: true, limit: 5 });
  if (offers.length === 0) return null;
  return (
    <Section title="Cupons de desconto" icon={<Ticket className="h-5 w-5 text-marca" />} href="/cupons" linkLabel="Ver cupons">
      <OfferRow offers={offers} />
    </Section>
  );
}

async function CategorySection({ slug }: { slug: string }) {
  const offers = await listOffers({ category: slug, limit: 5 });
  if (offers.length === 0) return null;
  const name = CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
  return (
    <Section
      title={name}
      icon={<CategoryIcon slug={slug} className="h-5 w-5 text-marca" />}
      href={`/categoria/${slug}`}
    >
      <OfferRow offers={offers} />
    </Section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Section title="Destaques do dia" icon={<Flame className="h-5 w-5 text-marca" />}>
        <Suspense fallback={<RowSkeleton />}>
          <Featured />
        </Suspense>
      </Section>
      <Categories />
      <Section title="Maiores descontos" icon={<Percent className="h-5 w-5 text-marca" />}>
        <Suspense fallback={<RowSkeleton />}>
          <TopDiscounts />
        </Suspense>
      </Section>
      <Suspense>
        <Coupons />
      </Suspense>
      <CommunityCta />
      {HOME_CATEGORIES.map((slug) => (
        <Suspense key={slug} fallback={<RowSkeleton />}>
          <CategorySection slug={slug} />
        </Suspense>
      ))}
      <Suspense>
        <Stores />
      </Suspense>
    </>
  );
}
