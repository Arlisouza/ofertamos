import { CATEGORIES } from "@/lib/catalog";
import Link from "next/link";

/** Saídas para quem caiu em uma página sem conteúdo. */
export function Exits() {
  return (
    <>
      <Link href="/" className="mt-6 inline-block rounded-lg bg-destaque px-6 py-3 font-bold text-zinc-900 hover:brightness-95">
        Ver ofertas de hoje
      </Link>
      <p className="mt-8 text-sm text-zinc-600">Ou escolha uma categoria:</p>
      <ul className="mx-auto mt-3 flex max-w-xl flex-wrap justify-center gap-2">
        {CATEGORIES.filter((c) => c.slug !== "outros").map((c) => (
          <li key={c.slug}>
            <Link href={`/categoria/${c.slug}`} className="block rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm font-medium hover:border-marca">
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
