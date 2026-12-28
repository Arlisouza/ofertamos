import { clearExpiredCoupons, deactivateStale, upsertOffers } from "./offers";
import { getAdminClient } from "./supabase";
import { aliexpressConfigured, fetchAliExpressOffers, fetchAliExpressPrices } from "./sources/aliexpress";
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
  return results;
}
