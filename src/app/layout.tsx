import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { MessageCircle, Search, Send, Store, Ticket } from "lucide-react";
import { CATEGORIES } from "@/lib/catalog";
import { PARTNER_STORES, SITE } from "@/lib/site";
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
    "Ofertas e promoções da Shopee, Mercado Livre, Amazon, Magalu, AliExpress e outras lojas, reunidas em um só lugar.",
  openGraph: {
    siteName: "Ofertamos",
    locale: "pt_BR",
    type: "website",
    images: [{ url: "/marca/ofertamos-logo-slogan.png", width: 1200, height: 250 }],
  },
};

const navCategories = CATEGORIES.filter((c) => c.slug !== "outros");

function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="hidden bg-destaque text-xs font-medium text-zinc-900 sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5">
          <span>Ofertas atualizadas todos os dias nas maiores lojas do Brasil</span>
          <span className="flex gap-4">
            {SITE.telegramUrl ? (
              <a href={SITE.telegramUrl} target="_blank" rel="noopener" className="flex items-center gap-1 hover:underline">
                <Send className="h-3.5 w-3.5" aria-hidden /> Grupo no Telegram
              </a>
            ) : null}
            {SITE.whatsappUrl ? (
              <a href={SITE.whatsappUrl} target="_blank" rel="noopener" className="flex items-center gap-1 hover:underline">
                <MessageCircle className="h-3.5 w-3.5" aria-hidden /> Grupo no WhatsApp
              </a>
            ) : null}
            <Link href="/como-funciona" className="hover:underline">Como funciona</Link>
          </span>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:gap-6">
        <Link href="/" className="shrink-0" aria-label="Ofertamos, página inicial">
          {/* eslint-disable-next-line @next/next/no-img-element -- SVG da marca */}
          <img src="/marca/ofertamos-logo.svg" alt="Ofertamos.com.br" width={716} height={160} className="h-8 w-auto sm:h-11" />
        </Link>
        <form action="/busca" className="flex min-w-0 flex-1">
          <input
            type="search"
            name="q"
            placeholder="Buscar ofertas..."
            aria-label="Buscar ofertas"
            className="w-full min-w-0 rounded-l-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-marca"
          />
          <button type="submit" aria-label="Buscar" className="rounded-r-lg bg-marca px-3 text-white hover:bg-marca-escuro sm:px-4">
            <Search className="h-4 w-4" aria-hidden />
          </button>
        </form>
        <nav className="hidden items-center gap-5 text-sm font-semibold md:flex">
          <Link href="/cupons" className="flex items-center gap-1.5 hover:text-marca">
            <Ticket className="h-4 w-4" aria-hidden /> Cupons
          </Link>
          <Link href="/lojas" className="flex items-center gap-1.5 hover:text-marca">
            <Store className="h-4 w-4" aria-hidden /> Lojas
          </Link>
        </nav>
      </div>
      <nav className="mx-auto flex max-w-7xl gap-5 overflow-x-auto px-4 pb-2 text-sm text-zinc-600" aria-label="Categorias">
        {navCategories.map((c) => (
          <Link key={c.slug} href={`/categoria/${c.slug}`} className="shrink-0 hover:text-marca">
            {c.name}
          </Link>
        ))}
        <Link href="/cupons" className="shrink-0 font-semibold text-marca md:hidden">Cupons</Link>
        <Link href="/lojas" className="shrink-0 font-semibold text-marca md:hidden">Lojas</Link>
      </nav>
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
          <h3 className="font-bold text-zinc-900">Lojas</h3>
          {PARTNER_STORES.map((s) => (
            <Link key={s.slug} href={`/loja/${s.slug}`} className={`block ${link}`}>{s.name}</Link>
          ))}
          <Link href="/cupons" className={`block ${link}`}>Cupons</Link>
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
          <p>Como Associado da Amazon, ganho com compras qualificadas.</p>
          <p>© Ofertamos.com.br. Todos os direitos reservados.</p>
        </div>
      </div>
    </footer>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        {isDemoMode ? (
          <div className="bg-zinc-900 px-4 py-1.5 text-center text-xs text-white">
            Modo demonstração: as ofertas abaixo são exemplos. Configure o Supabase para mostrar
            ofertas reais.
          </div>
        ) : null}
        <Header />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
