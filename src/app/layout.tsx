import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { CATEGORIES } from "@/lib/catalog";
import { isDemoMode } from "@/lib/supabase";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ofertamos.com.br";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        {isDemoMode ? (
          <div className="bg-amber-100 px-4 py-1.5 text-center text-xs text-amber-900">
            Modo demonstração: as ofertas abaixo são exemplos. Configure o Supabase para mostrar
            ofertas reais.
          </div>
        ) : null}
        <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
            <Link href="/" className="shrink-0" aria-label="Ofertamos, página inicial">
              {/* eslint-disable-next-line @next/next/no-img-element -- SVG da marca, sem otimização */}
              <img
                src="/marca/ofertamos-logo.svg"
                alt="Ofertamos.com.br"
                width={716}
                height={160}
                className="h-9 w-auto sm:h-11"
              />
            </Link>
            <form action="/busca" className="flex flex-1">
              <input
                type="search"
                name="q"
                placeholder="Buscar ofertas..."
                aria-label="Buscar ofertas"
                className="w-full rounded-l-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-marca"
              />
              <button
                type="submit"
                className="rounded-r-lg bg-marca px-4 text-sm font-semibold text-white hover:bg-marca-escuro"
              >
                Buscar
              </button>
            </form>
          </div>
          <nav className="mx-auto flex max-w-7xl gap-4 overflow-x-auto px-4 pb-2 text-sm text-zinc-600">
            {CATEGORIES.filter((c) => c.slug !== "outros").map((c) => (
              <Link
                key={c.slug}
                href={`/categoria/${c.slug}`}
                className="shrink-0 hover:text-marca-escuro"
              >
                {c.name}
              </Link>
            ))}
            <Link href="/lojas" className="shrink-0 font-medium hover:text-marca-escuro">
              Lojas
            </Link>
          </nav>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>

        <footer className="border-t border-zinc-200 bg-white">
          <div className="mx-auto max-w-7xl space-y-2 px-4 py-6 text-xs text-zinc-500">
            <p>
              O Ofertamos participa de programas de afiliados. Quando você compra por um link do
              site, podemos receber uma comissão da loja, sem custo extra para você. Preços e
              disponibilidade podem mudar a qualquer momento: confira sempre na loja antes de
              comprar.
            </p>
            <p>Como Associado da Amazon, ganho com compras qualificadas.</p>
            <p className="flex gap-4">
              <Link href="/sobre" className="hover:underline">
                Sobre e transparência
              </Link>
              <Link href="/privacidade" className="hover:underline">
                Política de privacidade
              </Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
