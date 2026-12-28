import { GUIDES } from "@/lib/guides";
import Link from "next/link";

export const metadata = {
  title: "Guias de compra",
  description: "Guias curtos para comprar melhor pela internet: como escolher, o que conferir no anúncio e quanto você paga de imposto.",
  alternates: { canonical: "/guias" },
};

export default function GuidesPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Guias de compra</h1>
      <p className="mb-6 mt-1 text-zinc-600">O que conferir antes de comprar, em linguagem simples.</p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link href={`/guias/${g.slug}`} className="block h-full rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm hover:border-marca">
              <h2 className="font-bold text-zinc-900">{g.title}</h2>
              <p className="mt-2 text-sm text-zinc-600">{g.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
