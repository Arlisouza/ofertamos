import { cacheLife, cacheTag } from "next/cache";
import { isBlaze } from "./highlight";
import { interleave } from "./mix";
import { listOffers, MIX_SOURCES, OFFERS_TAG, toCard } from "./offers";
import { SUSPECT_TITLE } from "./sources/aliexpress";
import { fold } from "./terms";
import type { CardOffer, Offer } from "./types";

/**
 * Escolha dos produtos dos banners (Arli, 27/12/2026). Os banners são montados com ofertas do
 * banco, então preço e foto acompanham a sincronização e produto que sai do ar sai do banner.
 */

/** Tipos de produto que rendem banner. Cada tipo aparece uma vez só em todos os banners. */
const TYPES = {
  eletronicos: [
    "fones? de ouvido", "caixa de som", "webcam", "camera veicular", "cameras? (de )?seguranca", "microfone",
    "power bank|carregador portatil", "gamepad|controle pc", "teclado", "projetor", "smart ?watch|relogio inteligente|pulseira inteligente",
    "smart tv", "tablet",
  ],
  casa: [
    "garrafa|copo termico|caneca", "torneira", "aspirador", "moedor", "processador de alimentos", "mixer", "panela", "air ?fryer|fritadeira",
    "liquidificador", "cafeteira", "ventilador", "potes de vidro", "lancheira|marmita", "luminaria", "porta joias|caixa de joias",
    "organizador", "capa elastica", "almofada", "toalhas",
  ],
  moda: [
    "mochila", "bolsa", "tenis", "sandalia|rasteira|rasteirinha", "botas?", "shorts?", "camiseta|blusa", "jaqueta|casaco", "cinto",
    "secador", "escova secadora|hair styler", "mascara de cilios", "perfume", "oculos de sol",
  ],
} as const;

type Theme = keyof typeof TYPES;

const CATEGORIES_OF: Record<Theme, string[]> = {
  eletronicos: ["eletronicos"],
  casa: ["casa", "eletrodomesticos"],
  moda: ["moda", "acessorios", "beleza"],
};

const MATCHERS = Object.entries(TYPES).flatMap(([theme, types]) =>
  types.map((t) => ({ theme, regex: new RegExp(`\\b(${t})s?\\b`) })),
);

/** Além das marcas comuns em cópias, produtos feitos para marca alheia, que confundem no banner. */
const NOT_FOR_BANNER = /airpods|alexa|iphone|ipad|samsung|galaxy|cicaplast|marisa|replica|usado|refil|motocicleta|pe[cç]a de reposi/i;

/** Em português o nome do produto vem no começo do título; o resto são detalhes. */
const TITLE_START = 40;
const MIN_PRICE = 20;
const MAX_PRICE = 2500;
const MIN_DISCOUNT = 0.2;

/** Produtos por banner: três aparecem e os outros entram no lugar de foto que não abre. */
const PICKS = 5;
/** Menor quantidade que rende um banner. */
export const BANNER_TILES = 3;

type Candidate = { offer: Offer; type: number; score: number };

function candidate(offer: Offer): Candidate[] {
  const { price, old_price, title } = offer;
  if (offer.source === "amazon" || price == null || !old_price) return [];
  const saving = old_price - price;
  if (price < MIN_PRICE || price > MAX_PRICE || saving / old_price < MIN_DISCOUNT) return [];
  if (SUSPECT_TITLE.test(title) || NOT_FOR_BANNER.test(title)) return [];
  // Só o começo do título: "Rádio de emergência ... com power bank" é um rádio.
  const start = fold(title).slice(0, TITLE_START);
  const type = MATCHERS.findIndex((m) => m.regex.test(start));
  if (type < 0) return [];
  // Desconto alto conta mais, e a economia em reais desempata a favor do produto que vale a visita.
  return [{ offer, type, score: (saving / old_price) * Math.log(saving + 1) + (offer.featured ? 100 : 0) }];
}

export type BannerId = "dia" | "queima" | Theme;
export type BannerPicks = Record<BannerId, CardOffer[]>;

/** Melhores ofertas de cada banner, com as lojas intercaladas e sem repetir tipo de produto entre banners. */
export async function bannerPicks(): Promise<BannerPicks> {
  "use cache";
  cacheLife("hours");
  cacheTag(OFFERS_TAG);

  const themes = Object.keys(TYPES) as Theme[];
  /** Por tema e loja, da melhor para a pior. */
  const pools = await Promise.all(
    themes.map((theme) =>
      Promise.all(
        MIX_SOURCES.map(async (source) =>
          (await Promise.all(CATEGORIES_OF[theme].map((category) => listOffers({ source, category, limit: 200 }))))
            .flat()
            .flatMap(candidate)
            .sort((a, b) => b.score - a.score),
        ),
      ),
    ),
  );
  const all = MIX_SOURCES.map((_, s) => pools.flatMap((p) => p[s]).sort((a, b) => b.score - a.score));

  const types = new Set<number>();
  let turn = 0;
  const pick = (lists: Candidate[][]): CardOffer[] => {
    // A loja que abre muda a cada banner, para nenhuma ficar sempre na frente.
    const stocked = lists.map((l) => l.filter((c) => !types.has(c.type))).filter((l) => l.length > 0);
    if (stocked.length < 2) return []; // banner de uma loja só não entra na página inicial
    const first = turn++ % stocked.length;
    const taken = new Set<number>();
    // Um produto por tipo, escolhido loja a loja: a de catálogo menor não perde a vez.
    const queues = [...stocked.slice(first), ...stocked.slice(0, first)].map((l) => [...l]);
    const chosen: Offer[][] = queues.map(() => []);
    for (let round = 0; round < PICKS; round++) {
      queues.forEach((q, s) => {
        const next = q.find((c) => !types.has(c.type) && !taken.has(c.type));
        if (!next || taken.size >= PICKS) return;
        taken.add(next.type);
        chosen[s].push(next.offer);
      });
    }
    const picks = interleave(chosen);
    if (picks.length < BANNER_TILES || new Set(picks.slice(0, BANNER_TILES).map((o) => o.source)).size < 2) return [];
    taken.forEach((t) => types.add(t));
    return picks.map(toCard);
  };

  const queima = pick(all.map((l) => l.filter((c) => isBlaze(c.offer))));
  // Nos temas entram só os tipos do próprio tema: a loja às vezes põe um secador em "casa".
  const [eletronicos, casa, moda] = pools.map((lists, t) =>
    pick(lists.map((l) => l.filter((c) => MATCHERS[c.type].theme === themes[t]))),
  );
  return { queima, eletronicos, casa, moda, dia: pick(all) };
}
