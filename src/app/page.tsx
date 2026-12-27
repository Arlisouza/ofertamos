import { CategoryIcon } from "@/components/CategoryIcon";
import { CommunityCta } from "@/components/CommunityCta";
import { HeroBanner, type Slide } from "@/components/HeroBanner";
import { InfiniteOffers } from "@/components/InfiniteOffers";
import { GridSkeleton, OfferRow, RowSkeleton } from "@/components/OfferCard";
import { Section } from "@/components/Section";
import { TemuHighlight } from "@/components/TemuHighlight";
import { CATEGORIES } from "@/lib/catalog";
import { feedPage, listBalanced, listTopDiscounts, toCard } from "@/lib/offers";
import { SITE } from "@/lib/site";
import type { Offer } from "@/lib/types";
import { BadgeCheck, Flame, Percent, ShoppingBag, Ticket, Truck, Wallet } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

/** Categorias que ganham uma vitrine própria na página inicial. */
const HOME_CATEGORIES = ["eletronicos", "eletrodomesticos", "casa", "moda", "beleza"];

/** Menor vitrine de categoria que vale mostrar. */
const MIN_ROW = 5;

/** Vitrine de uma loja só não entra na página inicial, para nenhum parceiro predominar (Arli, 27/12/2026). */
const oneStore = (offers: Offer[]) => new Set(offers.map((o) => o.source)).size < 2;

const HAS_COMMUNITY = Boolean(SITE.telegramUrl || SITE.whatsappUrl);

const ALL_SLIDES: Slide[] = [
  {
    tag: SITE.slogan,
    title: "As melhores ofertas da internet,",
    highlight: "em um só lugar",
    text: "Os produtos mais vendidos das melhores lojas, todos juntos, com os melhores preços.",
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
  { icon: BadgeCheck, title: "Várias lojas juntas", text: "Veja tudo e escolha sem abrir vários sites." },
  { icon: Wallet, title: "Mesmo preço da loja", text: "Você compra direto na loja, sem pagar nada a mais." },
  { icon: Ticket, title: "Cupons verificados", text: "Códigos de desconto reunidos em uma só página.", href: "/cupons" },
  { icon: Flame, title: "Os mais vendidos", text: "Seleção dos produtos em alta.", href: "#ofertas-do-dia" },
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
  const offers = await listBalanced({ limit: 12 });
  return <OfferRow label="Ofertas do dia" offers={offers.map(toCard)} />;
}

async function TopDiscounts() {
  return <OfferRow label="Maiores descontos" offers={(await listTopDiscounts(12)).map(toCard)} />;
}

async function Coupons() {
  const offers = await listBalanced({ withCoupon: true, limit: 10 });
  if (oneStore(offers)) return null;
  return (
    <Section title="Cupons para aproveitar" icon={<Ticket className="h-5 w-5 text-marca" />} href="/cupons" linkLabel="Ver cupons">
      <OfferRow label="Cupons" offers={offers.map(toCard)} />
    </Section>
  );
}

/** Só produtos com envio do Brasil confirmado pela loja (Arli, 27/12/2026). */
async function InBrazil() {
  const offers = await listBalanced({ inBrazil: true, limit: 12 });
  if (oneStore(offers)) return null;
  return (
    <Section title="Já no Brasil, pronto para entrega" icon={<Truck className="h-5 w-5 text-marca" />} href="/ja-no-brasil">
      <OfferRow label="Já no Brasil" offers={offers.map(toCard)} />
    </Section>
  );
}

async function CategorySection({ slug }: { slug: string }) {
  const offers = await listBalanced({ category: slug, limit: 10 });
  if (offers.length < MIN_ROW || oneStore(offers)) return null;
  const name = CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
  return (
    <Section
      title={`${name} em oferta`}
      icon={<CategoryIcon slug={slug} className="h-5 w-5 text-marca" />}
      href={`/categoria/${slug}`}
    >
      <OfferRow label={name} offers={offers.map(toCard)} />
    </Section>
  );
}

/** Todas as ofertas de todas as lojas, misturadas e sem fim. */
async function AllOffers() {
  return <InfiniteOffers first={await feedPage({})} params={{}} />;
}

export const metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <HeroBanner slides={SLIDES} />
      <Benefits />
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
      <Suspense>
        <InBrazil />
      </Suspense>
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
      <Section title="Todas as ofertas" icon={<ShoppingBag className="h-5 w-5 text-marca" />}>
        <Suspense fallback={<GridSkeleton />}>
          <AllOffers />
        </Suspense>
      </Section>
    </>
  );
}
