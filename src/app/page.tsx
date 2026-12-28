import { CategoryIcon } from "@/components/CategoryIcon";
import { CommunityCta } from "@/components/CommunityCta";
import { HeroBanner, type Slide } from "@/components/HeroBanner";
import { InfiniteOffers } from "@/components/InfiniteOffers";
import { GridSkeleton, OfferRow, RowSkeleton } from "@/components/OfferCard";
import { JsonLd } from "@/components/JsonLd";
import { Section } from "@/components/Section";
import { Stories } from "@/components/Stories";
import { TemuHighlight } from "@/components/TemuHighlight";
import { bannerPicks, type BannerId } from "@/lib/banners";
import { CATEGORIES } from "@/lib/catalog";
import { feedPage, listBalanced, listStories, listTopDiscounts, toCard } from "@/lib/offers";
import { SITE } from "@/lib/site";
import { siteData } from "@/lib/structured-data";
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

const CHANNELS = [SITE.whatsappUrl && "WhatsApp", SITE.telegramUrl && "Telegram"].filter(Boolean).join(" ou no ");
const HAS_COMMUNITY = CHANNELS !== "";

const DAY_SLIDE: Slide = {
  tag: SITE.slogan,
  title: "As melhores ofertas da internet,",
  highlight: "em um só lugar",
  text: "Promoções de várias lojas, todas juntas, atualizadas ao longo do dia.",
  cta: "Ver ofertas do dia",
  href: "#ofertas-do-dia",
  tone: "marca",
};

/** Banners com produtos escolhidos entre as melhores ofertas (src/lib/banners.ts). */
const PRODUCT_SLIDES: (Slide & { id: BannerId })[] = [
  {
    id: "queima",
    tag: "Queima geral",
    title: "Preço lá embaixo,",
    highlight: "70% off ou mais",
    text: "Os maiores descontos que encontramos nas lojas parceiras.",
    cta: "Ver maiores descontos",
    href: "#maiores-descontos",
    tone: "queima",
  },
  {
    id: "eletronicos",
    tag: "Eletrônicos",
    title: "Tecnologia que cabe",
    highlight: "no seu bolso",
    text: "Som, imagem e acessórios em promoção.",
    cta: "Ver eletrônicos",
    href: "/categoria/eletronicos",
    tone: "escuro",
  },
  {
    id: "casa",
    tag: "Casa e cozinha",
    title: "Sua casa mais prática",
    highlight: "gastando pouco",
    text: "Utilidades e eletroportáteis em oferta.",
    cta: "Ver ofertas para casa",
    href: "/categoria/casa",
    tone: "destaque",
  },
  {
    id: "moda",
    tag: "Moda e beleza",
    title: "Renove o visual",
    highlight: "pagando menos",
    text: "Roupas, calçados, bolsas e cuidados em promoção.",
    cta: "Ver ofertas de moda",
    href: "/categoria/moda",
    tone: "rosa",
  },
];

const TEXT_SLIDES: Slide[] = [
  {
    tag: "Cupons",
    title: "Cupons de desconto",
    highlight: "para usar hoje",
    text: "Copie o código, aplique no carrinho da loja e pague menos.",
    cta: "Ver cupons",
    href: "/cupons",
    tone: "marca",
  },
  {
    tag: "Comunidade",
    title: "Receba os achados",
    highlight: "no seu celular",
    text: `Siga o canal do Ofertamos no ${CHANNELS}. É grátis.`,
    cta: "Quero seguir",
    href: "#comunidade",
    tone: "escuro",
  },
];

// Sem link de canal, não oferece Telegram/WhatsApp (Arli pediu para retirar em 17/12/2026).
const LAST_SLIDES = TEXT_SLIDES.filter((s) => HAS_COMMUNITY || s.href !== "#comunidade");

/** Banner sem produtos bons o bastante no dia não aparece. */
async function Banners() {
  const picks = await bannerPicks();
  const withProducts = PRODUCT_SLIDES.flatMap(({ id, ...s }) => (picks[id].length ? [{ ...s, offers: picks[id] }] : []));
  return <HeroBanner slides={[{ ...DAY_SLIDE, offers: picks.dia }, ...withProducts, ...LAST_SLIDES]} />;
}

const BENEFITS = [
  { icon: BadgeCheck, title: "Várias lojas juntas", short: "Várias lojas", text: "Veja tudo e escolha sem abrir vários sites." },
  { icon: Wallet, title: "Compra direto na loja", short: "Compra direto na loja", text: "Você paga e recebe pela loja, sem custo extra.", href: "/como-funciona" },
  { icon: Ticket, title: "Cupons das lojas", short: "Cupons das lojas", text: "Códigos de desconto reunidos em uma só página.", href: "/cupons" },
  { icon: Flame, title: "Ofertas do dia", short: "Ofertas do dia", text: "Uma seleção que muda ao longo do dia.", href: "#ofertas-do-dia" },
];

/** No celular, uma faixa só, baixa, para as ofertas aparecerem antes (Arli, 27/12/2026). No computador, quatro cartões. */
function Benefits() {
  return (
    <div className="relative z-10 mb-5 mt-3 grid grid-cols-4 rounded-2xl border border-zinc-200 bg-white py-2 shadow-sm md:-mt-10 md:mb-10 md:gap-3 md:border-0 md:bg-transparent md:px-6 md:py-0 md:shadow-none">
      {BENEFITS.map(({ icon: Icon, title, short, text, href }) => {
        const body = (
          <>
            <span className="flex shrink-0 items-center justify-center text-marca md:h-11 md:w-11 md:rounded-xl md:bg-destaque/25">
              <Icon className="h-5 w-5 md:h-6 md:w-6" aria-hidden />
            </span>
            <span>
              <span className="block text-[11px] font-semibold leading-tight text-zinc-800 md:hidden">{short}</span>
              <span className="hidden font-bold leading-tight text-zinc-900 md:block">{title}</span>
              <span className="mt-0.5 hidden text-sm text-zinc-600 md:block">{text}</span>
            </span>
          </>
        );
        const cls = "flex flex-col items-center gap-1 px-1 text-center md:flex-row md:items-start md:gap-3 md:rounded-2xl md:border md:border-zinc-200 md:bg-white md:p-4 md:text-left md:shadow-md";
        return href ? (
          <Link key={title} href={href} className={`${cls} md:hover:border-marca`}>{body}</Link>
        ) : (
          <div key={title} className={cls}>{body}</div>
        );
      })}
    </div>
  );
}

/** Hífen opcional: na coluna estreita do celular o nome quebra em "Eletro-domésticos". */
const breakable = (name: string) => name.replace("Eletrodomésticos", "Eletro\u00ADdomésticos");

/** Todas as categorias à vista em poucas linhas no celular e uma no computador, sem rolar (Arli, 27/12/2026). */
function Categories() {
  return (
    <Section title="Explore por categoria">
      <div className="flex flex-wrap justify-center gap-y-3">
        {CATEGORIES.filter((c) => c.slug !== "outros").map((c) => (
          <Link
            key={c.slug}
            href={`/categoria/${c.slug}`}
            className="group flex w-1/5 min-w-0 flex-col items-center gap-1 px-0.5 text-center lg:w-[calc(100%/13)] text-[10px] font-medium leading-tight hover:text-marca min-[360px]:text-[11px] min-[360px]:leading-tight sm:text-sm sm:leading-tight lg:text-xs"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-destaque/20 text-marca transition group-hover:bg-marca group-hover:text-white sm:h-12 sm:w-12">
              <CategoryIcon slug={c.slug} className="h-5 w-5 sm:h-6 sm:w-6" />
            </span>
            {breakable(c.name)}
          </Link>
        ))}
      </div>
    </Section>
  );
}

/** Menos que isso, a linha de stories fica vazia demais e não aparece. */
const MIN_STORIES = 4;

async function ProductStories() {
  const offers = await listStories();
  return offers.length < MIN_STORIES ? null : <Stories offers={offers} />;
}

const DAY = { limit: 12 };

async function Featured() {
  const offers = await listBalanced(DAY);
  return <OfferRow label="Ofertas do dia" offers={offers.map(toCard)} />;
}

async function TopDiscounts() {
  // O que já está na fileira de cima não se repete aqui.
  const [top, day] = await Promise.all([listTopDiscounts(24), listBalanced(DAY)]);
  const shown = new Set(day.map((o) => o.id));
  const offers = top.filter((o) => !shown.has(o.id)).slice(0, 12);
  return <OfferRow label="Maiores descontos" offers={offers.map(toCard)} />;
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
      title={name}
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
      <JsonLd data={siteData()} />
      <h1 className="sr-only">Ofertamos: ofertas, promoções e cupons das lojas online em um só lugar</h1>
      <Suspense fallback={<HeroBanner slides={[DAY_SLIDE]} />}>
        <Banners />
      </Suspense>
      <Benefits />
      <Suspense>
        <ProductStories />
      </Suspense>
      <div id="ofertas-do-dia" className="scroll-mt-4">
        <Section title="Ofertas do dia" icon={<Flame className="h-5 w-5 text-marca" />}>
          <Suspense fallback={<RowSkeleton />}>
            <Featured />
          </Suspense>
        </Section>
      </div>
      <TemuHighlight />
      <div id="maiores-descontos" className="scroll-mt-4">
        <Section title="Maiores descontos" icon={<Percent className="h-5 w-5 text-marca" />}>
          <Suspense fallback={<RowSkeleton />}>
            <TopDiscounts />
          </Suspense>
        </Section>
      </div>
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
      <div id="todas-as-ofertas" className="scroll-mt-4">
        <Section title="Todas as ofertas" icon={<ShoppingBag className="h-5 w-5 text-marca" />}>
          <Suspense fallback={<GridSkeleton />}>
            <AllOffers />
          </Suspense>
        </Section>
      </div>
    </>
  );
}
