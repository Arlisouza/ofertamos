import { cacheLife } from "next/cache";
import { categorize } from "./catalog";
import { interleave } from "./mix";
import { feedPage, pausedKeys, searchStored, toCard } from "./offers";
import { aliexpressConfigured, searchAliExpress } from "./sources/aliexpress";
import { searchShopee, shopeeConfigured } from "./sources/shopee";
import { mainWord, matchesAll, relevance } from "./terms";
import type { CardOffer, OfferInput, OfferPage } from "./types";

type StoreSearch = (term: string, page: number) => Promise<{ offers: OfferInput[]; more: boolean }>;

/** Lojas com busca ao vivo no catálogo inteiro (só as que têm API oficial de afiliados). */
const LIVE_STORES: { name: string; configured: () => boolean; search: StoreSearch }[] = [
  { name: "Shopee", configured: shopeeConfigured, search: (term, page) => searchShopee(term, { page }) },
  { name: "AliExpress", configured: aliexpressConfigured, search: searchAliExpress },
];

/** Quanto a busca espera cada loja. Passou disso, mostra o que já tem; a resposta fica em cache para a próxima vez. */
const STORE_WAIT_MS = 6000;

type Part = { offers: CardOffer[]; more: boolean };

/** Uma origem lenta ou com erro (loja ou banco) não derruba nem segura a busca inteira. */
async function orEmpty(name: string, part: Promise<Part>): Promise<Part> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<Part>((resolve) => {
    timer = setTimeout(() => resolve({ offers: [], more: true }), STORE_WAIT_MS);
  });
  const safe = part.catch((err: Error) => {
    console.error(`Busca falhou em ${name}:`, err.message);
    return { offers: [], more: false };
  });
  return Promise.race([safe, late]).finally(() => clearTimeout(timer));
}

/** Trava de segurança contra robôs; as lojas param de responder bem antes disso. */
const MAX_PAGE = 100;

/**
 * Uma página da busca ao vivo em uma loja. Fica em cache por algumas horas para cada termo,
 * para não estourar os limites das APIs.
 */
async function livePage(name: string, term: string, page: number): Promise<{ offers: CardOffer[]; more: boolean }> {
  "use cache";
  cacheLife("hours");
  const store = LIVE_STORES.find((s) => s.name === name)!;
  const { offers, more } = await store.search(term, page);
  return { offers: offers.filter((o) => o.image_url?.startsWith("http")).map(toCard), more };
}

/** Termo limpo, ou null quando é curto demais para buscar. */
export function searchTerm(raw: string): string | null {
  const term = raw.trim().toLowerCase().slice(0, 100);
  return term.length < 2 ? null : term;
}

/**
 * Uma página de resultados de um termo: ofertas do banco e resultados ao vivo de todas as lojas,
 * intercalados. Uma loja com erro não derruba as outras.
 */
async function results(term: string, page: number): Promise<{ offers: CardOffer[]; more: boolean }> {
  const [paused, ...parts] = await Promise.all([
    pausedKeys().catch(() => [] as string[]),
    orEmpty("banco", searchStored(term, page)),
    ...LIVE_STORES.filter((s) => s.configured()).map((s) => orEmpty(s.name, livePage(s.name, term, page))),
  ]);
  // Oferta pausada no painel também não volta pela busca ao vivo.
  const seen = new Set<string>(paused);
  const bySource = new Map<string, CardOffer[]>();
  for (const o of parts.flatMap((p) => p.offers)) {
    const key = `${o.source}-${o.external_id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    bySource.set(o.source, [...(bySource.get(o.source) ?? []), o]);
  }
  // Em cada loja, primeiro o que mais combina com a busca; depois as lojas são intercaladas.
  const ranked = [...bySource.values()].map((list) =>
    list
      .map((o) => ({ o, score: relevance(o.title, term) }))
      .sort((a, b) => b.score - a.score)
      .map((x) => x.o),
  );
  return {
    offers: interleave(ranked),
    more: page < MAX_PAGE && parts.some((p) => p.more),
  };
}

/**
 * Busca sem fim e sem beco sem saída (Arli, 27/12/2026). Passa por três etapas, marcadas no cursor:
 *   "2"      página 2 do que a pessoa digitou;
 *   "s1"     semelhantes: só a palavra principal ("fone xyz 9000" -> "fone");
 *   "f..."   outras ofertas da mesma categoria, ou de todo o site se não der para saber qual é.
 */
export async function searchPage(term: string, cursor = "1"): Promise<OfferPage> {
  const main = mainWord(term);

  if (/^\d+$/.test(cursor)) {
    const page = Math.min(MAX_PAGE, Math.max(1, Number(cursor)));
    const { offers, more } = await results(term, page);
    const next = more ? String(page + 1) : main ? "s1" : "f";
    if (offers.length === 0 && !more) return searchPage(term, next);
    return { offers, next, similar: !offers.some((o) => matchesAll(o.title, term)) };
  }

  if (main && /^s\d+$/.test(cursor)) {
    const page = Math.min(MAX_PAGE, Math.max(1, Number(cursor.slice(1))));
    const { offers, more } = await results(main, page);
    const next = more ? `s${page + 1}` : "f";
    if (offers.length === 0 && !more) return searchPage(term, next);
    return { offers, next, similar: true };
  }

  if (cursor.startsWith("f")) {
    const [scope, rest] = [cursor[1], cursor.slice(2)];
    const category = scope === "t" ? "outros" : categorize(term);
    // "fc" = mesma categoria, "ft" = todo o site.
    let where = category === "outros" ? "t" : "c";
    let feed = await feedPage(where === "c" ? { category } : {}, rest || undefined);
    if (!rest && where === "c" && feed.offers.length === 0) {
      where = "t";
      feed = await feedPage({});
    }
    return { offers: feed.offers, next: feed.next && `f${where}${feed.next}`, similar: true };
  }

  return { offers: [], next: null };
}
