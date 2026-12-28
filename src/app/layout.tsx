import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { CircleHelp, MessageCircle, Send, Ticket } from "lucide-react";
import { Analytics } from "@/components/Analytics";
import { SearchField, SearchInput } from "@/components/SearchField";
import { NavList, VerticalNav } from "@/components/VerticalNav";
import { Suspense } from "react";
import { CATEGORIES } from "@/lib/catalog";
import { listOffers } from "@/lib/offers";
import { SITE } from "@/lib/site";
import { isDemoMode } from "@/lib/supabase";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "Ofertamos: as melhores ofertas da internet",
    template: "%s | Ofertamos",
  },
  description:
    "Ofertas e promoções das melhores lojas online, todas juntas em um só lugar.",
  openGraph: {
    siteName: "Ofertamos",
    locale: "pt_BR",
    type: "website",
    images: [{ url: "/marca/ofertamos-compartilhar.png", width: 1200, height: 630, alt: "Ofertamos: sempre o melhor" }],
  },
  // Prova para a Admitad (Mitgo) que o site é nosso. Não remover: é por ela que vem o catálogo da Shein.
  verification: { other: { "mitgo-verification": "f5a4fc6c-d183-455b-b7ac-b2ad3e226dfb" } },
};

const navCategories = CATEGORIES.filter((c) => c.slug !== "outros");

const allVerticals = [
  { href: "/", label: "Ofertas do dia", icon: "flame" as const },
  { href: "/cupons", label: "Cupons", icon: "ticket" as const },
  { href: "/ja-no-brasil", label: "Já no Brasil", icon: "truck" as const },
  { href: "/fabricado-no-brasil", label: "Fabricado no Brasil", icon: "factory" as const },
  ...navCategories.map((c) => ({ href: `/categoria/${c.slug}`, label: c.name, slug: c.slug })),
  // Guias só no menu, por último: o Arli não quer guias no meio das ofertas (27/12/2026).
  { href: "/guias", label: "Guias", icon: "book" as const },
];

async function Header() {
  // Estes atalhos só aparecem quando a página tem ofertas.
  const [inBrazil, madeInBrazil] = await Promise.all([
    listOffers({ inBrazil: true, limit: 1 }).catch(() => []),
    listOffers({ madeInBrazil: true, limit: 1 }).catch(() => []),
  ]);
  const verticals = allVerticals.filter(
    (v) =>
      (v.href !== "/ja-no-brasil" || inBrazil.length > 0) &&
      (v.href !== "/fabricado-no-brasil" || madeInBrazil.length > 0),
  );
  return (
    <header>
      <div className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 md:py-2.5">
          <Link href="/" className="shrink-0" aria-label="Ofertamos, página inicial">
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG da marca */}
            <img src="/marca/ofertamos-logo.svg" alt="Ofertamos.com.br" width={716} height={160} className="h-9 w-auto sm:h-11" />
          </Link>
          <nav className="flex items-center gap-2 text-sm font-semibold text-zinc-700">
            {SITE.telegramUrl ? (
              <a href={SITE.telegramUrl} target="_blank" rel="noopener" className="hidden items-center gap-1.5 rounded-full border border-zinc-200 px-3 py-1.5 hover:border-marca hover:text-marca sm:flex">
                <Send className="h-4 w-4" aria-hidden /> Telegram
              </a>
            ) : null}
            {SITE.whatsappUrl ? (
              <a href={SITE.whatsappUrl} target="_blank" rel="noopener" className="hidden items-center gap-1.5 rounded-full border border-zinc-200 px-3 py-1.5 hover:border-marca hover:text-marca sm:flex">
                <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
              </a>
            ) : null}
            <Link href="/como-funciona" className="hidden items-center gap-1.5 rounded-full border border-zinc-200 px-3 py-1.5 hover:border-marca hover:text-marca md:flex">
              <CircleHelp className="h-4 w-4" aria-hidden /> Como funciona
            </Link>
            <Link href="/cupons" className="flex items-center gap-1.5 rounded-full bg-destaque px-3 py-1.5 text-zinc-900 hover:brightness-95">
              <Ticket className="h-4 w-4" aria-hidden /> Cupons
            </Link>
          </nav>
        </div>
      </div>
      <div className="bg-gradient-to-b from-marca to-marca-escuro text-white">
        <div className="mx-auto max-w-7xl px-4 pt-2 md:pt-3">
          <Suspense fallback={<NavList items={verticals} path="" />}>
            <VerticalNav items={verticals} />
          </Suspense>
          <form action="/busca" className="pb-3 pt-2 md:pb-5 md:pt-3" role="search">
            <p className="mb-2 hidden text-lg font-bold md:block">Encontre ofertas em todas as lojas</p>
            <Suspense fallback={<SearchInput />}>
              <SearchField />
            </Suspense>
          </form>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const col = "text-sm";
  // Altura de dedo: cada link ocupa uns 36 px no celular.
  const link = "block py-2 text-zinc-600 hover:text-marca-escuro md:py-1";
  return (
    <footer className="mt-4 border-t border-zinc-200 bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-4 gap-y-8 px-4 py-8 sm:py-10 lg:grid-cols-5">
        <div className="col-span-2 lg:col-span-1">
          {/* eslint-disable-next-line @next/next/no-img-element -- SVG da marca */}
          <img src="/marca/ofertamos-logo-slogan.svg" alt="Ofertamos: sempre o melhor" width={717} height={150} className="h-12 w-auto" />
          <p className="mt-3 max-w-sm text-sm text-zinc-600">
            Reunimos promoções de várias lojas online em um só lugar, para você economizar sem perder
            tempo.
          </p>
          <div className="mt-4 flex gap-3">
            {SITE.telegramUrl ? (
              <a href={SITE.telegramUrl} target="_blank" rel="noopener" aria-label="Telegram" className="rounded-full bg-marca p-2 text-white hover:bg-marca-escuro">
                <Send className="h-4 w-4" aria-hidden />
              </a>
            ) : null}
            {SITE.whatsappUrl ? (
              <a href={SITE.whatsappUrl} target="_blank" rel="noopener" aria-label="WhatsApp" className="rounded-full bg-marca p-2 text-white hover:bg-marca-escuro">
                <MessageCircle className="h-4 w-4" aria-hidden />
              </a>
            ) : null}
          </div>
        </div>
        <div className="col-span-2 text-sm">
          <h2 className="font-bold text-zinc-900">Categorias</h2>
          <div className="mt-1 grid grid-cols-2 gap-x-4">
            {navCategories.map((c) => (
              <Link key={c.slug} href={`/categoria/${c.slug}`} className={link}>{c.name}</Link>
            ))}
          </div>
        </div>
        <div className={col}>
          <h2 className="mb-1 font-bold text-zinc-900">Ofertas</h2>
          <Link href="/#todas-as-ofertas" className={link}>Todas as ofertas</Link>
          <Link href="/cupons" className={link}>Cupons</Link>
          <Link href="/guias" className={link}>Guias de compra</Link>
        </div>
        <div className={col}>
          <h2 className="mb-1 font-bold text-zinc-900">Institucional</h2>
          <Link href="/sobre" className={link}>Sobre o Ofertamos</Link>
          <Link href="/como-funciona" className={link}>Como funciona</Link>
          <Link href="/contato" className={link}>Contato</Link>
          <Link href="/termos" className={link}>Termos de uso</Link>
          <Link href="/privacidade" className={link}>Política de privacidade</Link>
        </div>
      </div>
      <div className="border-t border-zinc-200 bg-zinc-50">
        <div className="mx-auto max-w-7xl space-y-2 px-4 py-5 text-xs text-zinc-600">
          {/*
            Texto único, sem loja em frase separada (Arli, 27/12/2026). A cláusula 5 dos termos da Shein exige dizer,
            com o nome dela, que o afiliado recebe por compras elegíveis: não tirar esse trecho. Só citar loja ativa no site.
          */}
          <p>
            O Ofertamos é um site de divulgação de ofertas e não vende produtos. Como afiliados de AliExpress, SHEIN,
            Shopee e Temu, recebemos comissão por compras elegíveis feitas pelos nossos links, sem custo adicional para
            você. Preços e disponibilidade podem mudar sem aviso e devem ser confirmados na loja. A responsabilidade
            pela venda, incluindo pagamento, entrega, troca e garantia, é totalmente da loja de destino.
          </p>
          <p>
            © Ofertamos.com.br. Todos os direitos reservados. Responsável pela produção do site: CNPJ{" "}
            <span className="whitespace-nowrap">{SITE.cnpj}</span>. Contato:{" "}
            <a href={`mailto:${SITE.contactEmail}`} className="hover:underline">{SITE.contactEmail}</a>
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-100/60 text-zinc-900">
        <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:font-bold focus:shadow-lg">
          Pular para o conteúdo
        </a>
        {isDemoMode ? (
          <div className="bg-zinc-900 px-4 py-1.5 text-center text-xs text-white">
            Modo demonstração: as ofertas abaixo são exemplos. Configure o Supabase para mostrar
            ofertas reais.
          </div>
        ) : null}
        <Header />
        <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 outline-none md:py-6">{children}</main>
        <Footer />
        <Suspense fallback={null}>
          <Analytics />
        </Suspense>
      </body>
    </html>
  );
}
