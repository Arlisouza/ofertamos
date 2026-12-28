import { clearExpiredCoupons, deactivateStale, upsertOffers } from "./offers";
import { getAdminClient } from "./supabase";
import { aliexpressConfigured, fetchAliExpressOffers, fetchAliExpressOrigin, fetchAliExpressPrices } from "./sources/aliexpress";
import { awinConfigured, fetchAwinOffers } from "./sources/awin";
import { SYNC_CONFIG, type SyncSlice } from "./sources/config";
import { fetchShopeeOffers, shopeeConfigured } from "./sources/shopee";
import type { Collected } from "./types";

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
      return [{ ...r, price: p.price, old_price: p.old_price, image_url: p.image_url ?? r.image_url, video_url: p.video_url, ...(p.coupon_code ? { coupon_code: p.coupon_code, expires_at: p.expires_at } : {}), last_seen_at: now, updated_at: now }];
    });
    // Só desativa ausentes quando a API respondeu algo neste lote (evita apagar tudo num erro da API).
    if (prices.length > 0) gone.push(...batch.filter((r) => !byId.has(String(r.external_id))).map((r) => r.id as string));
    if (updated.length) {
      const { error: upErr } = await db.from("offers").upsert(updated, { onConflict: "source,external_id" });
      if (upErr) throw new Error(`Erro ao gravar preços: ${upErr.message}`);
      saved += updated.length;
    }
  }
  if (gone.length) {
    const { error: offErr } = await db.from("offers").update({ active: false, updated_at: now }).in("id", gone);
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
      await deactivateStale(source.name, SYNC_CONFIG.staleAfterHours);
      results.push({ source: source.name, status: "ok", saved, warning });
    } catch (err) {
      results.push({ source: source.name, status: "error", error: (err as Error).message });
    }
  }
  try {
    await clearExpiredCoupons();
  } catch (err) {
    results.push({ source: "cupons-vencidos", status: "error", error: (err as Error).message });
  }
  if ((!only || only === "aliexpress-precos") && aliexpressConfigured()) {
    try {
      results.push(await refreshAliExpressManual());
    } catch (err) {
      results.push({ source: "aliexpress-precos", status: "error", error: (err as Error).message });
    }
  }
  // Demorada, então só roda quando pedida pelo nome.
  if (only === "aliexpress-origem" && aliexpressConfigured()) {
    try {
      results.push(await checkAliExpressOrigins(slice));
    } catch (err) {
      results.push({ source: "aliexpress-origem", status: "error", error: (err as Error).message });
    }
  }
  return results;
}
