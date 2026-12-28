import type { Collected, OfferInput } from "../types";
import { SYNC_CONFIG, type SyncSlice } from "./config";
import { findShopeeOfficialShops, listShopeeShop } from "./shopee";

/**
 * Produtos da Magalu, pela loja oficial que ela abriu na Shopee em outubro de 2026.
 * O programa de afiliados da própria Magalu não tem API e proíbe copiar os produtos do site dela.
 * Aqui o link, a foto e o preço vêm da API da Shopee, e é a Shopee que paga a comissão.
 */

/** Nomes procurados na Shopee para achar a loja. */
const SEARCHES = ["Magalu", "Magazine Luiza"];

/** Nome de loja sem acento, pontuação nem as palavras "loja oficial". */
function plain(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(loja|oficial|official|store|brasil)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Como a loja aparece no anúncio, ou null se não for a Magalu. O nome tem de bater inteiro, para não pegar imitação. */
export function magaluStoreName(shopName: string | null | undefined): string | null {
  return ["magalu", "magazine luiza"].includes(plain(shopName ?? "")) ? "Magalu na Shopee" : null;
}

export async function fetchMagaluOffers({ round }: SyncSlice): Promise<Collected> {
  const { pagesPerRound, rounds, budgetMs } = SYNC_CONFIG.shopeeMagalu;
  const deadline = Date.now() + budgetMs;

  const found = (await Promise.all(SEARCHES.map(findShopeeOfficialShops))).flat();
  const shops = [...new Set(found.filter((s) => magaluStoreName(s.shopName)).map((s) => s.shopId))];
  if (shops.length === 0) {
    const names = [...new Set(found.map((s) => s.shopName))].slice(0, 20).join(", ") || "nenhuma";
    return { offers: [], warning: `Loja da Magalu não encontrada no programa da Shopee. Lojas parecidas: ${names}.` };
  }

  const offers = new Map<string, OfferInput>();
  let lastError: Error | undefined;
  for (const shopId of shops) {
    let first = (round % rounds) * pagesPerRound + 1;
    let empty = true;
    for (let page = first; page < first + pagesPerRound && Date.now() < deadline; page++) {
      try {
        const res = await listShopeeShop(shopId, page);
        if (first > 1 && empty && res.offers.length === 0 && !res.more) {
          // Esta rodada começaria depois do fim do catálogo: volta ao início, para atualizar os preços.
          // Vale também quando a primeira página deu erro e só a seguinte mostrou que o catálogo acabou.
          first = 1;
          page = 0;
          continue;
        }
        if (res.offers.length > 0) empty = false;
        for (const o of res.offers) offers.set(o.external_id, o);
        if (!res.more) break;
      } catch (err) {
        // A API falha em parte das chamadas: uma página com erro não impede as seguintes.
        lastError = err as Error;
      }
    }
  }
  if (offers.size === 0 && lastError) throw lastError;
  return { offers: [...offers.values()], warning: lastError && `Parte das páginas falhou. Último erro: ${lastError.message}` };
}
