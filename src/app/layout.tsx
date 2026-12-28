import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { CircleHelp, MessageCircle, Search, Send, Ticket } from "lucide-react";
import { Analytics } from "@/components/Analytics";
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
    images: [{ url: "/marca/ofertamos-logo-slogan.png", width: 1200, height: 250 }],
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
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5">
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
        <div className="mx-auto max-w-7xl px-4 pt-3">
          <Suspense fallback={<NavList items={verticals} path="" />}>
            <VerticalNav items={verticals} />
          </Suspense>
          <form action="/busca" className="pb-5 pt-3" role="search">
            <p className="mb-2 text-lg font-bold">Encontre ofertas em todas as lojas</p>
            <div className="flex flex-col gap-2 rounded-xl bg-white p-2 shadow-lg sm:flex-row">
              <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-zinc-200 px-3 focus-within:border-marca">
                <Search className="h-5 w-5 shrink-0 text-zinc-400" aria-hidden />
                <span className="sr-only">O que você procura?</span>
                <input
                  type="search"
                  name="q"
                  placeholder="O que você procura? Ex.: air fryer, fone bluetooth"
                  className="w-full min-w-0 py-3 text-zinc-900 outline-none"
                />
              </label>
              <button type="submit" className="rounded-lg bg-destaque px-8 py-3 font-bold text-zinc-900 hover:brightness-95">
                Buscar
              </button>
            </div>
          </form>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const col = "space-y-2 text-sm";
  const link = "text-zinc-600 hover:text-marca";
  return (
    <footer className="mt-8 border-t border-zinc-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- SVG da marca */}
          <img src="/marca/ofertamos-logo-slogan.svg" alt="Ofertamos: sempre o melhor" width={717} height={150} className="h-12 w-auto" />
          <p className="mt-3 max-w-sm text-sm text-zinc-600">
            Reunimos as melhores promoções das maiores lojas online do Brasil, para você economizar
            sem perder tempo.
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
        <div className={col}>
          <h3 className="font-bold text-zinc-900">Categorias</h3>
          {navCategories.slice(0, 6).map((c) => (
            <Link key={c.slug} href={`/categoria/${c.slug}`} className={`block ${link}`}>{c.name}</Link>
          ))}
        </div>
        <div className={col}>
          <h3 className="font-bold text-zinc-900">Ofertas</h3>
          <Link href="/" className={`block ${link}`}>Todas as ofertas</Link>
          <Link href="/cupons" className={`block ${link}`}>Cupons</Link>
          <Link href="/guias" className={`block ${link}`}>Guias de compra</Link>
        </div>
        <div className={col}>
          <h3 className="font-bold text-zinc-900">Institucional</h3>
          <Link href="/sobre" className={`block ${link}`}>Sobre o Ofertamos</Link>
          <Link href="/como-funciona" className={`block ${link}`}>Como funciona</Link>
          <Link href="/contato" className={`block ${link}`}>Contato</Link>
          <Link href="/termos" className={`block ${link}`}>Termos de uso</Link>
          <Link href="/privacidade" className={`block ${link}`}>Política de privacidade</Link>
        </div>
      </div>
      <div className="border-t border-zinc-200 bg-zinc-50">
        <div className="mx-auto max-w-7xl space-y-2 px-4 py-5 text-xs text-zinc-500">
          <p>
            O Ofertamos participa de programas de afiliados. Quando você compra por um link do site,
            podemos receber uma comissão da loja, sem custo extra para você. Preços e disponibilidade
            podem mudar a qualquer momento: confira sempre na loja antes de comprar.
          </p>
          {/* Frase exigida pela cláusula 5 dos termos de afiliados da Shein. */}
          <p>Como afiliado da SHEIN, eu recebo por compras elegíveis.</p>
          <p>
            O Ofertamos não vende produtos. A responsabilidade pela venda, incluindo pagamento, entrega, troca e
            garantia, é totalmente da loja de destino.
          </p>
          <p>
            Responsável pela produção do site: CNPJ {SITE.cnpj}. Contato:{" "}
            <a href={`mailto:${SITE.contactEmail}`} className="hover:underline">{SITE.contactEmail}</a>
          </p>
          <p>© Ofertamos.com.br. Todos os direitos reservados.</p>
        </div>
      </div>
    </footer>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-100/60 text-zinc-900">
        {isDemoMode ? (
          <div className="bg-zinc-900 px-4 py-1.5 text-center text-xs text-white">
            Modo demonstração: as ofertas abaixo são exemplos. Configure o Supabase para mostrar
            ofertas reais.
          </div>
        ) : null}
        <Header />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>
        <Footer />
        <Suspense fallback={null}>
          <Analytics />
        </Suspense>
      </body>
    </html>
  );
}
