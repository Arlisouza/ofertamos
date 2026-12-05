"use client";

import Link from "next/link";
import { useState } from "react";
import type { Offer } from "@/lib/types";
import { OfferRow } from "./OfferCard";

/** Abas por loja: troca a vitrine sem sair da página. */
export function StoreTabs({ tabs }: { tabs: { slug: string; name: string; offers: Offer[] }[] }) {
  const [active, setActive] = useState(tabs[0]?.slug);
  const tab = tabs.find((t) => t.slug === active) ?? tabs[0];
  if (!tab) return null;
  return (
    <div>
      <div role="tablist" aria-label="Lojas" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden">
        {tabs.map((t) => {
          const on = t.slug === tab.slug;
          return (
            <button
              key={t.slug}
              role="tab"
              type="button"
              aria-selected={on}
              onClick={() => setActive(t.slug)}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                on ? "border-marca bg-marca text-white" : "border-zinc-300 bg-white text-zinc-700 hover:border-marca hover:text-marca"
              }`}
            >
              {t.name}
            </button>
          );
        })}
      </div>
      <OfferRow offers={tab.offers} label={`Ofertas ${tab.name}`} empty={`Em breve, ofertas da ${tab.name} aqui.`} />
      <Link href={`/loja/${tab.slug}`} className="mt-1 inline-block text-sm font-semibold text-marca hover:underline">
        Ver todas as ofertas da {tab.name} →
      </Link>
    </div>
  );
}
