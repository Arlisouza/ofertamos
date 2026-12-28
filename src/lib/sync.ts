import { categorize } from "./catalog";
import { clearExpiredCoupons, deactivateStale, upsertOffers } from "./offers";
import { getAdminClient } from "./supabase";
import { aliexpressConfigured, fetchAliExpressOffers, fetchAliExpressOrigin, fetchAliExpressPrices } from "./sources/aliexpress";
import { awinConfigured, fetchAwinOffers } from "./sources/awin";
import { SYNC_CONFIG, type SyncSlice } from "./sources/config";
import { fetchShopeeOffers, findShopeeProduct, shopeeConfigured } from "./sources/shopee";
import { fetchMagaluOffers } from "./sources/shopee-magalu";
import { fetchShopeeFeed, shopeeFeedConfigured } from "./sources/shopee-feed";
import type { Collected, OfferInput } from "./types";

interface Source {
  name: string;
  configured: () => boolean;
  fetch: (slice: SyncSlice) => Promise<Collected>;
}

const SOURCES: Source[] = [
  { name: "shopee", configured: shopeeConfigured, fetch: fetchShopeeOffers },
  { name: "aliexpress", configured: aliexpressConfigured, fetch: fetchAliExpressOffers },
  { name: "awin", configured: awinConfigured, fetch: fetchAwinOffers },
];

export interface SyncResult {
  source: string;
  status: "ok" | "skipped" | "error";
  saved?: number;
  /** Ofertas manuais desativadas porque a loja não encontra mais o produto. */
  deactivated?: number;
  error?: string;
  /** Falhas parciais: a loja respondeu, mas não para tudo o que foi pedido. */
  warning?: string;
  /** Conferência de origem: quantos produtos foram conferidos e quantos saem do Brasil. */
  checked?: number;
  inBrazil?: number;
}

/**
 * Atualiza preço, preço antigo e imagem das ofertas do AliExpress cadastradas à mão
 * (curadoria pelo portal de afiliados). Produto que a API não encontra mais sai do site.
 */
export async function refreshAliExpressManual(): Promise<SyncResult> {
  const db = getAdminClient();
  const { data, error } = await db
    .from("offers")
    .select("*")
    .eq("source", "aliexpress")
    .eq("manual", true)
    .eq("active", true)
    // Oferta cadastrada no painel pode ter um código interno no lugar do número do produto: a API não a acharia
    // e ela sairia do ar por engano.
    .filter("external_id", "match", "^[0-9]+$")
    .limit(5000);
  if (error) throw new Error(`Erro ao ler ofertas: ${error.message}`);
  const rows = data ?? [];
  const now = new Date().toISOString();
  let saved = 0;
  const gone: string[] = [];

  for (let i = 0; i < rows.length; i += 50) {
    const batch = rows.slice(i, i + 50);
    const prices = await fetchAliExpressPrices(batch.map((r) => String(r.external_id)));
    const byId = new Map(prices.map((p) => [p.external_id, p]));
    const updated = batch.flatMap((r) => {
      const p = byId.get(String(r.external_id));
      if (!p) return [];
      return [{ ...r, price: p.price, old_price: p.old_price, image_url: p.image_url ?? r.image_url, video_url: p.video_url ?? r.video_url, ...(p.coupon_code ? { coupon_code: p.coupon_code, expires_at: p.expires_at } : {}), last_seen_at: now, updated_at: now }];
    });
    // Só desativa ausentes quando a API respondeu algo neste lote (evita apagar tudo num erro da API).
    if (prices.length > 0) gone.push(...batch.filter((r) => !byId.has(String(r.external_id))).map((r) => r.id as string));
    if (updated.length) {
      const { error: upErr } = await db.from("offers").upsert(updated, { onConflict: "source,external_id" });
      if (upErr) throw new Error(`Erro ao gravar preços: ${upErr.message}`);
      saved += updated.length;
    }
  }
  // Deixa de ser manual: se a API voltar a trazer o produto, ele volta ao ar (só pausa feita no painel é definitiva).
  if (gone.length) {
    const { error: offErr } = await db.from("offers").update({ active: false, manual: false, updated_at: now }).in("id", gone);
    if (offErr) throw new Error(`Erro ao desativar ofertas: ${offErr.message}`);
  }
  return { source: "aliexpress-precos", status: "ok", saved, deactivated: gone.length };
}

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

/**
 * Confere de onde o AliExpress envia cada produto, para a seção "Já no Brasil".
 * A API de busca não informa a origem, então é uma chamada por produto. Como não dá tempo de
 * conferir o catálogo todo de uma vez, a ordem é: confirmados que precisam de nova conferência,
 * produtos de entrega rápida ainda não conferidos e, por fim, o resto do catálogo.
 */
export async function checkAliExpressOrigins(slice: SyncSlice): Promise<SyncResult> {
  const { budgetMs, deliveryDays, recheckBrazilDays, recheckOthersDays } = SYNC_CONFIG.origin;
  const deadline = Date.now() + budgetMs;
  const db = getAdminClient();
  const cutoff = daysAgo(recheckOthersDays);
  const pending = () =>
    // Oferta cadastrada no painel pode ter um código interno no lugar do número do produto.
    db.from("offers").select("external_id").eq("source", "aliexpress").eq("active", true).filter("external_id", "match", "^[0-9]+$");
  const ids = new Set<string>();
  const add = ({ data, error }: { data: { external_id: string }[] | null; error: { message: string } | null }) => {
    if (error) throw new Error(`Erro ao ler ofertas: ${error.message}`);
    for (const r of data ?? []) ids.add(r.external_id);
  };

  add(await pending().eq("ships_from_brazil", true).lt("origin_checked_at", daysAgo(recheckBrazilDays)).limit(500));

  const { offers: fast, warning } = await fetchAliExpressOffers(slice, deliveryDays);
  await upsertOffers(fast);
  for (let i = 0; i < fast.length; i += 100) {
    add(
      await pending()
        .in("external_id", fast.slice(i, i + 100).map((o) => o.external_id))
        .or(`origin_checked_at.is.null,origin_checked_at.lt.${cutoff}`),
    );
  }
  add(
    await pending()
      .or(`origin_checked_at.is.null,origin_checked_at.lt.${cutoff}`)
      .order("origin_checked_at", { nullsFirst: true })
      .limit(500),
  );

  let checked = 0;
  let inBrazil = 0;
  let failures = 0;
  let failuresInRow = 0;
  let lastError: Error | undefined;
  for (const id of ids) {
    if (Date.now() > deadline) break;
    let origin: boolean | null;
    try {
      origin = await fetchAliExpressOrigin(id);
      failuresInRow = 0;
    } catch (err) {
      failures++;
      lastError = err as Error;
      // Falhas seguidas são problema da API ou de permissão, não do produto.
      if (++failuresInRow >= 5) break;
      continue;
    }
    const { error } = await db
      .from("offers")
      .update({ ships_from_brazil: origin, origin_checked_at: new Date().toISOString() })
      .eq("source", "aliexpress")
      .eq("external_id", id);
    if (error) throw new Error(`Erro ao gravar a origem: ${error.message}`);
    checked++;
    if (origin) inBrazil++;
  }
  if (checked === 0 && lastError) throw lastError;
  const warnings = [warning, lastError && `${failures} produtos falharam. Último erro: ${lastError.message}`].filter(Boolean);
  return { source: "aliexpress-origem", status: "ok", checked, inBrazil, warning: warnings.join(" ") || undefined };
}

/**
 * Produtos da Shopee fabricados no Brasil, pela lista oficial do dia.
 * A lista não traz o link de afiliado: ele é pedido à API uma vez por produto e guardado no banco.
 */
export async function syncShopeeMadeInBrazil(): Promise<SyncResult> {
  const { budgetMs, keepApiPriceHours } = SYNC_CONFIG.shopeeFeed;
  const deadline = Date.now() + budgetMs;
  const db = getAdminClient();
  const products = await fetchShopeeFeed();
  const freshSince = Date.now() - keepApiPriceHours * 3600_000;

  const known = new Map<string, { affiliate_url: string; store_name: string; fresh: boolean }>();
  for (let i = 0; i < products.length; i += 100) {
    const { data, error } = await db
      .from("offers")
      .select("external_id, affiliate_url, store_name, active, last_seen_at")
      .eq("source", "shopee")
      .in("external_id", products.slice(i, i + 100).map((p) => p.external_id));
    if (error) throw new Error(`Erro ao ler ofertas: ${error.message}`);
    for (const r of data ?? []) {
      known.set(r.external_id, {
        affiliate_url: r.affiliate_url,
        store_name: r.store_name,
        fresh: r.active && Date.parse(r.last_seen_at) > freshSince,
      });
    }
  }

  // Produto já conhecido e sem leitura recente da API: a lista do dia renova o preço.
  const save: OfferInput[] = products.flatMap((p) => {
    const k = known.get(p.external_id);
    return k && !k.fresh ? [{ ...p, affiliate_url: k.affiliate_url, store_name: k.store_name }] : [];
  });

  let failures = 0;
  let failuresInRow = 0;
  let missing = 0;
  let waiting = 0;
  let lastError: Error | undefined;
  // Começa em um ponto diferente a cada vez, para os que estão fora do programa não travarem a fila.
  const unknown = products.filter((p) => !known.has(p.external_id));
  const shift = unknown.length ? Math.floor(Math.random() * unknown.length) : 0;
  for (const p of [...unknown.slice(shift), ...unknown.slice(0, shift)]) {
    // Falhas seguidas são problema da API, não do produto.
    if (Date.now() > deadline || failuresInRow >= 5) {
      waiting++;
      continue;
    }
    try {
      const offer = await findShopeeProduct(p.external_id);
      failuresInRow = 0;
      if (offer) save.push({ ...offer, category_slug: p.category_slug });
      else missing++;
    } catch (err) {
      failures++;
      failuresInRow++;
      lastError = err as Error;
    }
  }

  const saved = await upsertOffers(save);
  // A marca vai em uma gravação à parte porque também vale para os que não precisaram de atualização.
  const mark = [...new Set([...known.keys(), ...save.map((o) => o.external_id)])];
  for (let i = 0; i < mark.length; i += 100) {
    const { error } = await db
      .from("offers")
      .update({ made_in_brazil: true })
      .eq("source", "shopee")
      .in("external_id", mark.slice(i, i + 100));
    if (error) throw new Error(`Erro ao marcar ofertas: ${error.message}`);
  }
  const notes = [
    waiting && `${waiting} produtos ficaram para a próxima vez.`,
    missing && `${missing} estão fora do programa de afiliados.`,
    lastError && `${failures} falharam. Último erro: ${lastError.message}`,
  ].filter(Boolean);
  return { source: "shopee-fabricados", status: "ok", checked: products.length, saved, warning: notes.join(" ") || undefined };
}

/**
 * Passa as ofertas antigas para a categoria certa quando as palavras de src/lib/catalog.ts mudam. Sem mudança, só lê.
 * Oferta cadastrada no painel fica onde a pessoa pôs.
 */
export async function recategorize(): Promise<SyncResult> {
  const db = getAdminClient();
  const moves = new Map<string, string[]>();
  let checked = 0;
  for (let after = "00000000-0000-0000-0000-000000000000"; ; ) {
    const { data, error } = await db
      .from("offers")
      .select("id, title, category_slug")
      .eq("active", true)
      .eq("manual", false)
      .gt("id", after)
      .order("id")
      .limit(1000);
    if (error) throw new Error(`Erro ao ler ofertas: ${error.message}`);
    for (const o of data ?? []) {
      const slug = categorize(o.title);
      if (slug !== o.category_slug) moves.set(slug, [...(moves.get(slug) ?? []), o.id]);
    }
    checked += data?.length ?? 0;
    if (!data || data.length < 1000) break;
    after = data[data.length - 1].id;
  }
  let saved = 0;
  for (const [category_slug, ids] of moves) {
    for (let i = 0; i < ids.length; i += 200) {
      const chunk = ids.slice(i, i + 200);
      const { error } = await db.from("offers").update({ category_slug }).in("id", chunk);
      if (error) throw new Error(`Erro ao mudar categorias: ${error.message}`);
      saved += chunk.length;
    }
  }
  return { source: "categorias", status: "ok", checked, saved };
}

/** Busca ofertas em todas as lojas com API configurada. Uma loja com erro não trava as outras. */
export async function syncAll(slice: SyncSlice, only?: string): Promise<SyncResult[]> {
  const results: SyncResult[] = [];
  for (const source of SOURCES) {
    if (only && source.name !== only) continue;
    if (!source.configured()) {
      results.push({ source: source.name, status: "skipped" });
      continue;
    }
    try {
      const { offers, warning } = await source.fetch(slice);
      const saved = await upsertOffers(offers);
      // Só na última parte, com as outras já gravadas, e nunca depois de uma leitura que não trouxe nada:
      // se a loja ficar dias fora do ar, a primeira parte a voltar não apaga o resto do catálogo.
      if (saved > 0 && slice.part === slice.parts - 1) await deactivateStale(source.name, SYNC_CONFIG.staleAfterHours);
      results.push({ source: source.name, status: "ok", saved, warning });
    } catch (err) {
      results.push({ source: source.name, status: "error", error: (err as Error).message });
    }
  }
  // Lê a tabela inteira, então roda uma vez por volta, não a cada chamada.
  if (!only || only === "cupons-vencidos") {
    try {
      await clearExpiredCoupons();
      if (only) results.push({ source: "cupons-vencidos", status: "ok" });
    } catch (err) {
      results.push({ source: "cupons-vencidos", status: "error", error: (err as Error).message });
    }
  }
  if ((!only || only === "aliexpress-precos") && aliexpressConfigured()) {
    try {
      results.push(await refreshAliExpressManual());
    } catch (err) {
      results.push({ source: "aliexpress-precos", status: "error", error: (err as Error).message });
    }
  }
  // As quatro abaixo são demoradas, então só rodam quando pedidas pelo nome.
  if (only === "shopee-magalu") {
    if (shopeeConfigured()) {
      try {
        const { offers, warning } = await fetchMagaluOffers(slice);
        results.push({ source: "shopee-magalu", status: "ok", saved: await upsertOffers(offers), warning });
      } catch (err) {
        results.push({ source: "shopee-magalu", status: "error", error: (err as Error).message });
      }
    } else {
      results.push({ source: "shopee-magalu", status: "skipped" });
    }
  }
  if (only === "shopee-fabricados") {
    if (shopeeConfigured() && shopeeFeedConfigured()) {
      try {
        results.push(await syncShopeeMadeInBrazil());
      } catch (err) {
        results.push({ source: "shopee-fabricados", status: "error", error: (err as Error).message });
      }
    } else {
      results.push({ source: "shopee-fabricados", status: "skipped" });
    }
  }
  if (only === "categorias") {
    try {
      results.push(await recategorize());
    } catch (err) {
      results.push({ source: "categorias", status: "error", error: (err as Error).message });
    }
  }
  if (only === "aliexpress-origem" && aliexpressConfigured()) {
    try {
      results.push(await checkAliExpressOrigins(slice));
    } catch (err) {
      const message = (err as Error).message;
      // Permissão pedida à AliExpress em 28/12/2026 e ainda não liberada: não é falha da sincronização.
      const waiting = /InsufficientPermission/i.test(message);
      results.push({ source: "aliexpress-origem", status: waiting ? "skipped" : "error", error: message });
    }
  }
  return results;
}
