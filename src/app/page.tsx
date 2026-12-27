import { CategoryIcon } from "@/components/CategoryIcon";
import { CommunityCta } from "@/components/CommunityCta";
import { HeroBanner, type Slide } from "@/components/HeroBanner";
import { OfferRow, RowSkeleton } from "@/components/OfferCard";
import { Section } from "@/components/Section";
import { StoreTabs } from "@/components/StoreTabs";
import { TemuHighlight } from "@/components/TemuHighlight";
import { CATEGORIES } from "@/lib/catalog";
import { listOffers, listTopDiscounts } from "@/lib/offers";
import { PARTNER_STORES, SITE } from "@/lib/site";
import { BadgeCheck, Flame, Gift, Percent, Store, Ticket, Wallet } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

/** Categorias que ganham uma vitrine própria na página inicial. */
const HOME_CATEGORIES = ["eletronicos", "eletrodomesticos", "casa", "moda", "beleza"];

const HAS_COMMUNITY = Boolean(SITE.telegramUrl || SITE.whatsappUrl);

const ALL_SLIDES: Slide[] = [
  // Especial de Natal (Arli, 22/12/2026). Retirar depois das festas.
  {
    tag: "Especial de Natal",
    title: "Presentes de Natal",
    highlight: "com desconto",
    text: "Decoração, brinquedos e presentes entre os mais vendidos do AliExpress.",
    cta: "Ver presentes",
    href: "/natal",
    tone: "marca",
  },
  {
    tag: SITE.slogan,
    title: "As melhores ofertas da internet,",
    highlight: "em um só lugar",
    text: "Os produtos mais vendidos do AliExpress com os melhores preços, e em breve outras lojas.",
    cta: "Ver ofertas do dia",
    href: "#ofertas-do-dia",
    tone: "marca",
  },
  {
    tag: "Cupons",
    title: "Cupons de desconto",
    highlight: "para usar hoje",
    text: "Copie o código, aplique no carrinho da loja e pague menos.",
    cta: "Ver cupons",
    href: "/cupons",
    tone: "destaque",
  },
  {
    tag: "Comunidade",
    title: "Receba as promoções",
    highlight: "antes de todo mundo",
    text: "Entre no grupo do Ofertamos no Telegram ou no WhatsApp. É grátis.",
    cta: "Quero participar",
    href: "#comunidade",
    tone: "escuro",
  },
];

// Sem link de grupo, não oferece Telegram/WhatsApp (Arli pediu para retirar em 17/12/2026).
const SLIDES = ALL_SLIDES.filter((s) => HAS_COMMUNITY || s.href !== "#comunidade");

const BENEFITS = [
  { icon: BadgeCheck, title: "Vendedores bem avaliados", text: "Só produtos com boas notas e milhares de vendas." },
  { icon: Wallet, title: "Mesmo preço da loja", text: "Você compra direto na loja, sem pagar nada a mais." },
  { icon: Ticket, title: "Cupons verificados", text: "Códigos de desconto reunidos em uma só página.", href: "/cupons" },
  { icon: Flame, title: "Os mais vendidos", text: "Seleção dos produtos em alta no AliExpress.", href: "#ofertas-do-dia" },
];

function Benefits() {
  return (
    <div className="relative z-10 -mt-10 mb-10 grid grid-cols-2 gap-2 px-2 sm:gap-3 md:grid-cols-4 md:px-6">
      {BENEFITS.map(({ icon: Icon, title, text, href }) => {
        const body = (
          <>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-destaque/25 text-marca sm:h-11 sm:w-11">
              <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden />
            </span>
            <span>
              <span className="block text-sm font-bold leading-tight text-zinc-900 sm:text-base">{title}</span>
              <span className="mt-0.5 hidden text-sm text-zinc-600 sm:block">{text}</span>
            </span>
          </>
        );
        const cls = "flex items-center gap-2.5 rounded-2xl border border-zinc-200 bg-white p-3 shadow-md sm:items-start sm:gap-3 sm:p-4";
        return href ? (
          <Link key={title} href={href} className={`${cls} hover:border-marca`}>{body}</Link>
        ) : (
          <div key={title} className={cls}>{body}</div>
        );
      })}
    </div>
  );
}

function Categories() {
  return (
    <Section title="Explore por categoria">
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {CATEGORIES.filter((c) => c.slug !== "outros").map((c) => (
          <Link
            key={c.slug}
            href={`/categoria/${c.slug}`}
            className="group flex flex-col items-center gap-2 rounded-2xl border border-zinc-200 bg-white p-4 text-center text-sm font-medium shadow-sm hover:border-marca"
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

async function Featured() {
  const offers = await listOffers({ featured: true, limit: 12 });
  return <OfferRow label="Ofertas do dia" offers={offers.length ? offers : await listOffers({ limit: 12 })} />;
}

async function Christmas() {
  const offers = await listOffers({ campaign: "natal", limit: 12 });
  if (offers.length === 0) return null;
  return (
    <Section title="Especial de Natal" icon={<Gift className="h-5 w-5 text-marca" />} href="/natal" linkLabel="Ver todos">
      <OfferRow label="Especial de Natal" offers={offers} />
    </Section>
  );
}

async function TopDiscounts() {
  return <OfferRow label="Maiores descontos" offers={await listTopDiscounts(12)} />;
}

async function Coupons() {
  const offers = await listOffers({ withCoupon: true, limit: 10 });
  if (offers.length === 0) return null;
  return (
    <Section title="Cupons para aproveitar" icon={<Ticket className="h-5 w-5 text-marca" />} href="/cupons" linkLabel="Ver cupons">
      <OfferRow label="Cupons" offers={offers} />
    </Section>
  );
}

async function ByStore() {
  const tabs = await Promise.all(
    PARTNER_STORES.map(async (s) => ({ ...s, offers: await listOffers({ store: s.slug, limit: 10 }) })),
  );
  return <StoreTabs tabs={tabs} />;
}

async function CategorySection({ slug }: { slug: string }) {
  const offers = await listOffers({ category: slug, limit: 10 });
  if (offers.length === 0) return null;
  const name = CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
  return (
    <Section
      title={`${name} em oferta`}
      icon={<CategoryIcon slug={slug} className="h-5 w-5 text-marca" />}
      href={`/categoria/${slug}`}
    >
      <OfferRow label={name} offers={offers} />
    </Section>
  );
}

export const metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <HeroBanner slides={SLIDES} />
      <Benefits />
      <Suspense fallback={<RowSkeleton />}>
        <Christmas />
      </Suspense>
      <div id="ofertas-do-dia" className="scroll-mt-4">
        <Section title="Ofertas do dia para aproveitar" icon={<Flame className="h-5 w-5 text-marca" />}>
          <Suspense fallback={<RowSkeleton />}>
            <Featured />
          </Suspense>
        </Section>
      </div>
      <TemuHighlight />
      <Section title="Maiores descontos" icon={<Percent className="h-5 w-5 text-marca" />}>
        <Suspense fallback={<RowSkeleton />}>
          <TopDiscounts />
        </Suspense>
      </Section>
      <Section title="Ofertas por loja" icon={<Store className="h-5 w-5 text-marca" />} href="/lojas" linkLabel="Ver lojas">
        <Suspense fallback={<RowSkeleton />}>
          <ByStore />
        </Suspense>
      </Section>
      <Suspense>
        <Coupons />
      </Suspense>
      <Categories />
      {HAS_COMMUNITY ? (
        <div id="comunidade" className="scroll-mt-4">
          <CommunityCta />
        </div>
      ) : null}
      {HOME_CATEGORIES.map((slug) => (
        <Suspense key={slug} fallback={<RowSkeleton />}>
          <CategorySection slug={slug} />
        </Suspense>
      ))}
    </>
  );
}
