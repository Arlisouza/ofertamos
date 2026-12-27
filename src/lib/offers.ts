import { cacheLife, cacheTag } from "next/cache";
import { SAMPLE_OFFERS } from "./sample-data";
import { getAdminClient, getPublicClient } from "./supabase";
import type { Offer, OfferInput } from "./types";

export const OFFERS_TAG = "offers";

export interface OfferQuery {
  store?: string;
  category?: string;
  search?: string;
  featured?: boolean;
  withCoupon?: boolean;
  /** Campanha sazonal, ex.: "natal". */
  campaign?: string;
  limit?: number;
}

/** Lista ofertas ativas. Fica em cache por alguns minutos e é renovada após cada sincronização. */
export async function listOffers(query: OfferQuery = {}): Promise<Offer[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(OFFERS_TAG);

  const limit = query.limit ?? 48;
  const db = getPublicClient();

  if (!db) {
    const search = query.search?.toLowerCase();
    return SAMPLE_OFFERS.filter(
      (o) =>
        (!query.store || o.store_slug === query.store) &&
        (!query.category || o.category_slug === query.category) &&
        (!query.featured || o.featured) &&
        (!query.withCoupon || Boolean(o.coupon_code)) &&
        (!query.campaign || o.campaign === query.campaign) &&
        (!search || o.title.toLowerCase().includes(search)),
    ).slice(0, limit);
  }

  let q = db
    .from("offers")
    .select("*")
    .eq("active", true)
    .order("featured", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(limit);
  if (query.store) q = q.eq("store_slug", query.store);
  if (query.category) q = q.eq("category_slug", query.category);
  if (query.featured) q = q.eq("featured", true);
  if (query.withCoupon) q = q.not("coupon_code", "is", null);
  if (query.campaign) q = q.eq("campaign", query.campaign);
  if (query.search) {
    q = q.textSearch("title", query.search, { type: "websearch", config: "portuguese" });
  }

  const { data, error } = await q;
  if (error) throw new Error(`Erro ao buscar ofertas: ${error.message}`);
  return (data ?? []).map(normalize);
}

/** Ofertas com maior desconto em %, entre as mais recentes. */
export async function listTopDiscounts(limit = 10): Promise<Offer[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(OFFERS_TAG);
  const recent = await listOffers({ limit: 300 });
  const pct = (o: Offer) =>
    o.price != null && o.old_price && o.old_price > o.price ? (o.old_price - o.price) / o.old_price : 0;
  return recent
    .filter((o) => pct(o) > 0)
    .sort((a, b) => pct(b) - pct(a))
    .slice(0, limit);
}

export async function getOffer(id: string): Promise<Offer | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(OFFERS_TAG);

  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = getPublicClient();
  if (!db) return SAMPLE_OFFERS.find((o) => o.id === id) ?? null;

  const { data, error } = await db.from("offers").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Erro ao buscar oferta: ${error.message}`);
  return data ? normalize(data) : null;
}

/** Limite de endereços por arquivo de sitemap é 50.000; a folga fica para as páginas fixas. */
const SITEMAP_MAX_OFFERS = 45_000;
/** O Supabase devolve no máximo 1.000 linhas por consulta. */
const SITEMAP_PAGE = 1000;

export type SitemapOffer = Pick<
  Offer,
  "id" | "store_slug" | "category_slug" | "campaign" | "coupon_code" | "updated_at"
>;

/** Todas as ofertas ativas, só com os campos do sitemap. Quem chama cuida do cache. */
export async function listOffersForSitemap(): Promise<SitemapOffer[]> {
  const db = getPublicClient();
  if (!db) return SAMPLE_OFFERS;

  const offers: SitemapOffer[] = [];
  // Avança pelo id (e não por posição) para não pular linhas se a sincronização rodar no meio.
  let lastId: string | null = null;
  while (offers.length < SITEMAP_MAX_OFFERS) {
    let q = db
      .from("offers")
      .select("id, store_slug, category_slug, campaign, coupon_code, updated_at")
      .eq("active", true)
      .order("id")
      .limit(SITEMAP_PAGE);
    if (lastId) q = q.gt("id", lastId);
    const { data, error } = await q;
    if (error) throw new Error(`Erro ao buscar ofertas do sitemap: ${error.message}`);
    const rows = (data ?? []) as SitemapOffer[];
    if (rows.length === 0) break;
    offers.push(...rows);
    lastId = rows[rows.length - 1].id;
  }
  return offers;
}

/** Lojas com ofertas ativas, para o menu. */
export async function listStores(): Promise<{ slug: string; name: string }[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(OFFERS_TAG);

  const db = getPublicClient();
  const rows = db
    ? ((await db.from("offers").select("store_slug, store_name").eq("active", true).limit(5000))
        .data ?? [])
    : SAMPLE_OFFERS;
  const stores = new Map<string, string>();
  for (const r of rows) stores.set(r.store_slug, r.store_name);
  return [...stores].map(([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name));
}

// ---------- Escrita (somente servidor) ----------

/** Grava ou atualiza ofertas vindas de um coletor. Retorna quantas foram gravadas. */
export async function upsertOffers(offers: OfferInput[]): Promise<number> {
  if (offers.length === 0) return 0;
  const db = getAdminClient();
  const now = new Date().toISOString();
  // Sem "manual" definido, a linha nova recebe o padrão do banco (false) e uma oferta
  // cadastrada à mão continua manual, para a sincronização não desativá-la depois.
  const rows = offers.map(({ manual, ...o }) => ({
    ...o,
    ...(manual === undefined ? {} : { manual }),
    active: true,
    last_seen_at: now,
    updated_at: now,
  }));
  let saved = 0;
  for (let i = 0; i < rows.length; i += 500) {
    const chunk = rows.slice(i, i + 500);
    const { error } = await db.from("offers").upsert(chunk, { onConflict: "source,external_id" });
    if (error) throw new Error(`Erro ao gravar ofertas: ${error.message}`);
    saved += chunk.length;
  }
  return saved;
}

/** Desativa ofertas automáticas de uma fonte que não apareceram nas últimas `hours` horas. */
export async function deactivateStale(source: string, hours = 48): Promise<void> {
  const cutoff = new Date(Date.now() - hours * 3600_000).toISOString();
  const { error } = await getAdminClient()
    .from("offers")
    .update({ active: false })
    .eq("source", source)
    .eq("manual", false)
    .lt("last_seen_at", cutoff);
  if (error) throw new Error(`Erro ao desativar ofertas antigas: ${error.message}`);
}

export async function recordClick(offerId: string, referer: string | null): Promise<void> {
  const { error } = await getAdminClient()
    .from("clicks")
    .insert({ offer_id: offerId, referer: referer?.slice(0, 500) ?? null });
  if (error) console.error("Falha ao registrar clique", error.message);
}

/** Lista para o painel: inclui inativas e as mais recentes primeiro. */
export async function listOffersForAdmin(limit = 100): Promise<Offer[]> {
  const { data, error } = await getAdminClient()
    .from("offers")
    .select("*")
    .order("manual", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map(normalize);
}

function normalize(row: Record<string, unknown>): Offer {
  return {
    ...(row as unknown as Offer),
    price: row.price == null ? null : Number(row.price),
    old_price: row.old_price == null ? null : Number(row.old_price),
    commission_rate: row.commission_rate == null ? null : Number(row.commission_rate),
  };
}
