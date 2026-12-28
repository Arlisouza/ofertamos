"use client";

import { BookOpen, Factory, Flame, Ticket, Truck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { CategoryIcon } from "./CategoryIcon";

type Item = { href: string; label: string; slug?: string; icon?: "flame" | "ticket" | "truck" | "factory" | "book" };

const FIXED = { flame: Flame, ticket: Ticket, truck: Truck, factory: Factory, book: BookOpen };

/** Fileira de "verticais" com ícone redondo, como as abas de produtos de um site de viagens. */
export function VerticalNav({ items }: { items: Item[] }) {
  return <NavList items={items} path={usePathname()} />;
}

/** Mesma fileira sem item ativo, mostrada enquanto o endereço da página carrega. */
export function NavList({ items, path }: { items: Item[]; path: string }) {
  const nav = useRef<HTMLElement>(null);
  // No celular a fileira passa da tela: sem isto, quem abre "Moda" não vê onde está.
  useEffect(() => {
    const row = nav.current;
    const current = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && current) row.scrollLeft = current.offsetLeft - row.offsetLeft - (row.clientWidth - current.offsetWidth) / 2;
  }, [path]);
  return (
    <nav ref={nav} aria-label="Seções do site" className="-mx-4 flex gap-1 xl:gap-0 overflow-x-auto px-4 [scrollbar-width:none] md:justify-between [&::-webkit-scrollbar]:hidden">
      {items.map((it) => {
        const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
        // Verde e amarelo para dar destaque (Arli, 27/12/2026).
        const brazil = it.icon === "factory";
        const Icon = it.icon ? FIXED[it.icon] : null;
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className="group flex w-20 shrink-0 xl:w-18 flex-col items-center gap-1.5 py-1 text-center text-xs font-medium text-white"
          >
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-full transition ${
                brazil
                  ? `bg-green-700 text-yellow-300 shadow ring-2 group-hover:bg-green-600 ${active ? "ring-white" : "ring-yellow-300"}`
                  : active
                    ? "bg-white text-marca shadow"
                    : "bg-white/15 text-white group-hover:bg-white/25"
              }`}
            >
              {Icon ? <Icon className="h-5 w-5" aria-hidden /> : <CategoryIcon slug={it.slug ?? ""} className="h-5 w-5" />}
            </span>
            <span className={`leading-tight ${brazil ? "font-bold text-yellow-300" : active ? "font-bold text-white" : ""}`}>{it.label.replace("Eletrodomésticos", "Eletro\u00ADdomésticos")}</span>
          </Link>
        );
      })}
    </nav>
  );
}
