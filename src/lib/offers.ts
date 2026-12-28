import { cacheLife, cacheTag } from "next/cache";
import { SAMPLE_OFFERS } from "./sample-data";
import { getAdminClient, getPublicClient } from "./supabase";
import { balance, interleave } from "./mix";
import { mainWord, matchesAll, relevance } from "./terms";
import type { Guide } from "./guides";
import { discountPercent } from "./format";
import type { CardOffer, Offer, OfferInput, OfferOrder, OfferPage, StoryOffer } from "./types";

export const OFFERS_TAG = "offers";

/** Todo anúncio precisa ter foto (Arli, 27/12/2026). O filtro também descarta nulo e vazio. */
const HAS_PHOTO = "http%";

export interface OfferQuery {
  source?: string;
  category?: string;
  search?: string;
  featured?: boolean;
  withCoupon?: boolean;
  withVideo?: boolean;
  /** Campanha sazonal, ex.: "natal". */
  campaign?: string;
  /** Só ofertas com envio confirmado de dentro do Brasil. */
  inBrazil?: boolean;
  /** Só ofertas fabricadas no Brasil, segundo o vendedor. */
  madeInBrazil?: boolean;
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
        (!query.source || o.source === query.source) &&
        (!query.category || o.category_slug === query.category) &&
        (!query.featured || o.featured) &&
        (!query.withCoupon || Boolean(o.coupon_code)) &&
        (!query.withVideo || Boolean(o.video_url)) &&
        (!query.campaign || o.campaign === query.campaign) &&
        (!query.inBrazil || Boolean(o.ships_from_brazil)) &&
        (!query.madeInBrazil || Boolean(o.made_in_brazil)) &&
        (!search || o.title.toLowerCase().includes(search)),
    ).slice(0, limit);
  }

  let q = db
    .from("offers")
    .select("*")
    .eq("active", true)
    .like("image_url", HAS_PHOTO)
    .order("featured", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(limit);
  if (query.source) q = q.eq("source", query.source);
  if (query.category) q = q.eq("category_slug", query.category);
  if (query.featured) q = q.eq("featured", true);
  if (query.withCoupon) q = q.not("coupon_code", "is", null);
  if (query.withVideo) q = q.not("video_url", "is", null);
  if (query.campaign) q = q.eq("campaign", query.campaign);
  if (query.inBrazil) q = q.eq("ships_from_brazil", true);
  if (query.madeInBrazil) q = q.eq("made_in_brazil", true);
  if (query.search) {
    q = q.textSearch("title", query.search, { type: "websearch", config: "portuguese" });
  }

  const { data, error } = await q;
  if (error) throw new Error(`Erro ao buscar ofertas: ${error.message}`);
  return (data ?? []).map(normalize).map(withCheckedPrice);
}

/**
 * Fontes que podem ter ofertas. As listas buscam em cada uma e intercalam o resultado, para que
 * uma loja com muito mais produtos (ou sincronizada por último) não esconda as outras.
 */
export const MIX_SOURCES = ["shopee", "aliexpress", "shein", "temu", "awin", "mercadolivre", "magalu", "amazon"];

/**
 * Ofertas para as vitrines da página inicial, com as lojas intercaladas e equilibradas.
 * As destacadas de cada loja vêm primeiro (ordem de listOffers).
 */
export async function listBalanced(query: OfferQuery & { limit: number }): Promise<Offer[]> {
  return balance(
    await Promise.all(MIX_SOURCES.map((source) => listOffers({ ...query, source }))),
    query.limit,
  );
}

/**
 * Produtos com vídeo para os stories, variando as categorias. Hoje só a API do AliExpress traz vídeo;
 * uma loja nova com vídeo entra sozinha, equilibrada com as outras.
 */
export async function listStories(limit = 12): Promise<StoryOffer[]> {
  const lists = await Promise.all(
    MIX_SOURCES.map(async (source) => {
      const byCategory = new Map<string, Offer[]>();
      for (const o of await listOffers({ source, withVideo: true, limit: 100 })) {
        byCategory.set(o.category_slug, [...(byCategory.get(o.category_slug) ?? []), o]);
      }
      return interleave([...byCategory.values()]);
    }),
  );
  return balance(lists, limit).map((o) => ({ ...toCard(o), id: o.id, image_url: o.image_url!, video_url: o.video_url! }));
}

/** Ofertas com maior desconto em %, entre as mais recentes de cada loja, intercaladas. */
export async function listTopDiscounts(limit = 10): Promise<Offer[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(OFFERS_TAG);
  const pct = (o: Offer) =>
    o.price != null && o.old_price && o.old_price > o.price ? (o.old_price - o.price) / o.old_price : 0;
  const lists = await Promise.all(
    MIX_SOURCES.map(async (source) =>
      (await listOffers({ source, limit: 200 }))
        .filter((o) => pct(o) > 0)
        .sort((a, b) => pct(b) - pct(a))
        .slice(0, limit),
    ),
  );
  return balance(lists, limit);
}

/** Ofertas de um guia: o produto em si, sem acessórios, na faixa de preço dele e com as lojas equilibradas. */
export async function listForGuide(filter: NonNullable<Guide["offers"]>, limit = 10): Promise<Offer[]> {
  const lists = await Promise.all(
    MIX_SOURCES.map(async (source) =>
      (await listOffers({ source, search: filter.search, limit: 200 })).filter(
        (o) =>
          filter.match.test(o.title) &&
          !filter.skip.test(o.title) &&
          o.price != null &&
          o.price >= (filter.minPrice ?? 0) &&
          o.price <= (filter.maxPrice ?? Infinity),
      ),
    ),
  );
  return balance(lists, limit);
}

// ---------- Listas sem fim ----------

export interface FeedFilter {
  category?: string;
  campaign?: string;
  withCoupon?: boolean;
  inBrazil?: boolean;
  madeInBrazil?: boolean;
}

const FEED_PAGE = 40;
const CARD_COLUMNS =
  "id, source, external_id, title, price, old_price, price_max, image_url, store_name, affiliate_url, coupon_code, expires_at, updated_at";
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const FIRST_ID = "00000000-0000-0000-0000-000000000000";

/**
 * Ponto da lista. O id das ofertas é sorteado, então andar por id já embaralha os produtos.
 * A lista começa em `start` (muda a cada hora), vai até o maior id e dá a volta até `start`.
 */
interface FeedCursor {
  start: string;
  /** Por loja: último id mostrado e se já deu a volta. Loja fora daqui acabou. */
  at: Record<string, { id: string; wrapped: boolean }>;
}

function parseCursor(raw: string): FeedCursor | null {
  const [start, ...parts] = raw.split("~");
  if (!UUID.test(start)) return null;
  const at: FeedCursor["at"] = {};
  for (const part of parts) {
    const [source, id, wrapped] = part.split(".");
    if (!MIX_SOURCES.includes(source) || !UUID.test(id ?? "")) return null;
    at[source] = { id, wrapped: wrapped === "1" };
  }
  return { start, at };
}

function formatCursor({ start, at }: FeedCursor): string | null {
  const parts = Object.entries(at).map(([s, p]) => `${s}.${p.id}.${p.wrapped ? 1 : 0}`);
  return parts.length ? [start, ...parts].join("~") : null;
}

function firstCursor(): FeedCursor {
  // Passo fixo por hora, espalhado pelo espaço de ids, para a lista começar em lugares diferentes.
  const hour = Math.floor(Date.now() / 3600_000);
  const start = `${((hour * 2654435761) % 2 ** 32).toString(16).padStart(8, "0")}-0000-0000-0000-000000000000`;
  return { start, at: Object.fromEntries(MIX_SOURCES.map((s) => [s, { id: start, wrapped: false }])) };
}

async function readFeed(
  filter: FeedFilter,
  source: string,
  start: string,
  pos: { id: string; wrapped: boolean },
): Promise<{ offer: CardOffer; wrapped: boolean }[]> {
  const db = getPublicClient();
  const read = async (after: string, until: string | null, limit: number): Promise<CardOffer[]> => {
    if (!db) {
      return SAMPLE_OFFERS.filter(
        (o) =>
          o.source === source &&
          o.id > after &&
          (!until || o.id <= until) &&
          (!filter.category || o.category_slug === filter.category) &&
          (!filter.campaign || o.campaign === filter.campaign) &&
          (!filter.inBrazil || Boolean(o.ships_from_brazil)) &&
          (!filter.madeInBrazil || Boolean(o.made_in_brazil)) &&
          (!filter.withCoupon || Boolean(o.coupon_code)),
      ).slice(0, limit);
    }
    let q = db
      .from("offers")
      .select(CARD_COLUMNS)
      .eq("active", true)
      .like("image_url", HAS_PHOTO)
      .eq("source", source)
      .gt("id", after)
      .order("id")
      .limit(limit);
    if (until) q = q.lte("id", until);
    if (filter.category) q = q.eq("category_slug", filter.category);
    if (filter.campaign) q = q.eq("campaign", filter.campaign);
    if (filter.inBrazil) q = q.eq("ships_from_brazil", true);
    if (filter.madeInBrazil) q = q.eq("made_in_brazil", true);
    if (filter.withCoupon) q = q.not("coupon_code", "is", null);
    const { data, error } = await q;
    if (error) throw new Error(`Erro ao buscar ofertas: ${error.message}`);
    return (data ?? []).map((r) => toCard(withCheckedPrice(r)));
  };

  const rows = pos.wrapped ? [] : (await read(pos.id, null, FEED_PAGE)).map((offer) => ({ offer, wrapped: false }));
  if (rows.length < FEED_PAGE) {
    const rest = await read(pos.wrapped ? pos.id : FIRST_ID, start, FEED_PAGE - rows.length);
    rows.push(...rest.map((offer) => ({ offer, wrapped: true })));
  }
  return rows;
}

/** Próxima parte da lista misturada. Sem `cursor`, começa do início; cursor inválido devolve lista vazia. */
export async function feedPage(filter: FeedFilter, cursor?: string): Promise<OfferPage> {
  "use cache";
  cacheTag(OFFERS_TAG);

  const cur = cursor ? parseCursor(cursor) : firstCursor();
  if (!cur) {
    cacheLife("hours");
    return { offers: [], next: null };
  }

  const lists = await Promise.all(
    Object.entries(cur.at).map(([source, pos]) => readFeed(filter, source, cur.start, pos)),
  );
  const picked = interleave(lists).slice(0, FEED_PAGE);
  // Categoria nova começa vazia: confere de novo em um minuto, e não só daqui a uma hora.
  if (picked.length > 0) cacheLife("hours");
  else cacheLife("minutes");

  // Loja que trouxe menos que o pedido e já foi toda mostrada sai do cursor.
  const at: FeedCursor["at"] = {};
  Object.entries(cur.at).forEach(([source, pos], i) => {
    const used = picked.filter((r) => r.offer.source === source);
    if (lists[i].length < FEED_PAGE && used.length === lists[i].length) return;
    const last = used.at(-1);
    at[source] = last ? { id: last.offer.id!, wrapped: last.wrapped } : pos;
  });
  return { offers: picked.map((r) => r.offer), next: formatCursor({ start: cur.start, at }) };
}

const ORDERS: Record<OfferOrder, { column: "price" | "discount"; ascending: boolean }> = {
  "menor-preco": { column: "price", ascending: true },
  "maior-preco": { column: "price", ascending: false },
  "maior-desconto": { column: "discount", ascending: false },
};

export const isOfferOrder = (v: string | null): v is OfferOrder => v != null && Object.hasOwn(ORDERS, v);

/** Uma categoria em ordem de preço ou desconto, com as lojas juntas. O cursor é "valor~id" da última oferta. */
export async function sortedPage(category: string, order: OfferOrder, cursor?: string): Promise<OfferPage> {
  "use cache";
  cacheLife("hours");
  cacheTag(OFFERS_TAG);

  const db = getPublicClient();
  const { column, ascending } = ORDERS[order];
  if (!db) {
    const value = (o: Offer) => (column === "price" ? o.price : discountPercent(o.price, o.old_price));
    const offers = SAMPLE_OFFERS.filter((o) => o.category_slug === category && value(o) != null);
    offers.sort((a, b) => (value(a)! - value(b)!) * (ascending ? 1 : -1));
    return { offers: offers.map(toCard), next: null };
  }
  let q = db
    .from("offers")
    .select(`${CARD_COLUMNS}, discount`)
    .eq("active", true)
    .eq("category_slug", category)
    .like("image_url", HAS_PHOTO)
    .not(column, "is", null)
    .order(column, { ascending })
    .order("id")
    .limit(FEED_PAGE);
  if (cursor) {
    const [value, id] = cursor.split("~");
    if (!/^\d+(\.\d+)?$/.test(value) || !UUID.test(id ?? "")) return { offers: [], next: null };
    q = q.or(`${column}.${ascending ? "gt" : "lt"}.${value},and(${column}.eq.${value},id.gt.${id})`);
  }
  const { data, error } = await q;
  if (error) throw new Error(`Erro ao ordenar ofertas: ${error.message}`);
  const rows = data ?? [];
  const last = rows.at(-1);
  return {
    // Preço vencido (loja sem API) fica de fora: não dá para dizer em que lugar da ordem ele está.
    offers: rows.map((r) => toCard(withCheckedPrice(r))).filter((o) => o.price != null),
    next: last && rows.length === FEED_PAGE ? `${Number(last[column])}~${last.id}` : null,
  };
}

const SEARCH_PAGE = 40;
/** Quantas ofertas do banco entram em uma busca. Depois delas, seguem as das lojas, ao vivo. */
const SEARCH_POOL = 200;

/** Ofertas do banco para um termo, das que mais combinam para as que menos combinam. */
export async function storedMatches(term: string): Promise<CardOffer[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(OFFERS_TAG);

  const db = getPublicClient();
  let hits: CardOffer[];
  if (!db) {
    hits = SAMPLE_OFFERS.filter((o) => matchesAll(o.title, term)).map(toCard);
  } else {
    const { data, error } = await db
      .from("offers")
      .select(CARD_COLUMNS)
      .eq("active", true)
      .like("image_url", HAS_PHOTO)
      .textSearch("title", term, { type: "websearch", config: "portuguese" })
      // Não ordenar só por id: o banco percorre a tabela inteira em vez do índice de texto e passa do tempo limite.
      .order("updated_at", { ascending: false })
      .order("id")
      .limit(SEARCH_POOL);
    if (error) throw new Error(`Erro ao buscar ofertas: ${error.message}`);
    hits = (data ?? []).map((r) => toCard(withCheckedPrice(r)));
  }
  return hits
    .map((o) => ({ o, score: relevance(o.title, term) }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.o);
}

/** Uma página de `storedMatches` (a primeira é 1). */
export async function searchStored(term: string, page: number): Promise<{ offers: CardOffer[]; more: boolean }> {
  const hits = await storedMatches(term);
  const from = (page - 1) * SEARCH_PAGE;
  return { offers: hits.slice(from, from + SEARCH_PAGE), more: hits.length > from + SEARCH_PAGE };
}

/** Ofertas parecidas, para a página da oferta: mesmo tipo de produto e, se faltar, a mesma categoria. */
export async function listSimilar(offer: Pick<Offer, "id" | "title" | "category_slug">, limit = 10): Promise<CardOffer[]> {
  const [same, category] = await Promise.all([
    storedMatches(mainWord(offer.title) ?? offer.title).catch(() => [] as CardOffer[]),
    listBalanced({ category: offer.category_slug, limit: limit * 2 }),
  ]);
  const bySource = MIX_SOURCES.map((s) => same.filter((o) => o.source === s && o.id !== offer.id));
  const seen = new Set<string | undefined>([offer.id]);
  return [...balance(bySource, limit), ...category.map(toCard)].filter((o) => !seen.has(o.id) && seen.add(o.id)).slice(0, limit);
}

/** Lojas sem API para nós: o preço só muda quando alguém confere no painel. */
export const HAND_CHECKED = ["shein", "temu", "magalu", "mercadolivre"];
/** Depois deste prazo sem conferência, o anúncio fica no ar sem o preço, para não mostrar um valor velho. */
export const PRICE_VALID_DAYS = 7;

function withCheckedPrice<T extends { source: string; price: unknown; old_price: unknown; updated_at: string }>(o: T): T {
  const old = Date.now() - Date.parse(o.updated_at) > PRICE_VALID_DAYS * 86_400_000;
  return old && HAND_CHECKED.includes(o.source) ? { ...o, price: null, old_price: null, price_max: null } : o;
}

/** Para o painel: ofertas no ar de lojas sem API, da conferida há mais tempo para a mais recente. */
export async function listToCheck(limit = 100): Promise<(Offer & { days: number })[]> {
  const { data, error } = await getAdminClient()
    .from("offers")
    .select("*")
    .eq("active", true)
    .in("source", HAND_CHECKED)
    .order("updated_at")
    .limit(limit);
  if (error) throw new Error(error.message);
  const now = Date.now();
  return (data ?? []).map((row) => ({ ...normalize(row), days: Math.floor((now - Date.parse(row.updated_at)) / 86_400_000) }));
}

/** Só os campos do cartão: a comissão e os dados internos não vão para o navegador. */
export function toCard(o: Record<string, unknown> | Offer | OfferInput): CardOffer {
  const r = o as CardOffer;
  return {
    id: r.id,
    source: r.source,
    external_id: r.external_id,
    title: r.title,
    price: r.price == null ? null : Number(r.price),
    old_price: r.old_price == null ? null : Number(r.old_price),
    price_max: r.price_max == null ? null : Number(r.price_max),
    image_url: r.image_url,
    store_name: r.store_name,
    affiliate_url: r.affiliate_url,
    coupon_code: r.coupon_code,
    expires_at: r.expires_at,
  };
}

export async function getOffer(id: string): Promise<Offer | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(OFFERS_TAG);

  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = getPublicClient();
  if (!db) return SAMPLE_OFFERS.find((o) => o.id === id) ?? null;

  const { data, error } = await db.from("offers").select("*").eq("id", id).eq("active", true).maybeSingle();
  if (error) throw new Error(`Erro ao buscar oferta: ${error.message}`);
  return data ? withCheckedPrice(normalize(data)) : null;
}

/** O mapa do site é dividido pelo primeiro dígito do id, que é sorteado: 16 arquivos de tamanho parecido. */
export const SITEMAP_PARTS = [..."0123456789abcdef"];
/** O Supabase devolve no máximo 1.000 linhas por consulta. */
const SITEMAP_PAGE = 1000;
/** Limite de endereços por arquivo de mapa do site. */
const SITEMAP_MAX = 50_000;

/** Ofertas ativas de uma parte do mapa do site. Quem chama cuida do cache. */
export async function listOffersForSitemap(part: string): Promise<Pick<Offer, "id" | "updated_at">[]> {
  const db = getPublicClient();
  if (!db) return []; // no modo demonstração as ofertas são fictícias e não devem ir para o Google

  const offers: Pick<Offer, "id" | "updated_at">[] = [];
  const last = `${part}fffffff-ffff-ffff-ffff-ffffffffffff`;
  // Avança pelo id (e não por posição) para não pular linhas se a sincronização rodar no meio.
  let after = `${part}0000000-0000-0000-0000-000000000000`;
  while (offers.length < SITEMAP_MAX) {
    const { data, error } = await db
      .from("offers")
      .select("id, updated_at")
      .eq("active", true)
      .like("image_url", HAS_PHOTO)
      .gt("id", after)
      .lte("id", last)
      .order("id")
      .limit(SITEMAP_PAGE);
    if (error) throw new Error(`Erro ao buscar ofertas do sitemap: ${error.message}`);
    offers.push(...(data ?? []));
    if (!data || data.length < SITEMAP_PAGE) break;
    after = data[data.length - 1].id;
  }
  return offers;
}

// ---------- Escrita (somente servidor) ----------

/**
 * Ofertas pausadas por uma pessoa no painel ("loja-código"). Pausar marca a oferta como manual, e é a
 * combinação manual + inativa que a sincronização respeita.
 */
export async function pausedKeys(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(OFFERS_TAG);
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return [];
  return readPausedKeys();
}

async function readPausedKeys(): Promise<string[]> {
  const db = getAdminClient();
  const keys: string[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("offers")
      .select("source, external_id")
      .eq("active", false)
      .eq("manual", true)
      .order("id")
      .range(from, from + 999);
    if (error) throw new Error(`Erro ao ler ofertas pausadas: ${error.message}`);
    keys.push(...(data ?? []).map((r) => `${r.source}-${r.external_id}`));
    if ((data ?? []).length < 1000) return keys;
  }
}

/** Grava ou atualiza ofertas vindas de um coletor. Retorna quantas foram gravadas. */
export async function upsertOffers(offers: OfferInput[]): Promise<number> {
  if (offers.length === 0) return 0;
  const db = getAdminClient();
  const now = new Date().toISOString();
  // Sem "manual" definido, a linha nova recebe o padrão do banco (false) e uma oferta
  // cadastrada à mão continua manual, para a sincronização não desativá-la depois.
  // Oferta pausada no painel não volta ao ar sozinha.
  const paused = new Set(await readPausedKeys());
  const allowed = offers.filter((o) => !paused.has(`${o.source}-${o.external_id}`));
  const rows = allowed.map(({ manual, ...o }) => ({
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

/** Apaga os cupons vencidos. A oferta continua no site, sem o cupom. */
export async function clearExpiredCoupons(): Promise<void> {
  const { error } = await getAdminClient()
    .from("offers")
    .update({ coupon_code: null, expires_at: null })
    .lt("expires_at", new Date().toISOString());
  if (error) throw new Error(`Erro ao apagar cupons vencidos: ${error.message}`);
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

/** Só o caminho da página de origem: o endereço completo levaria junto o que a pessoa buscou. */
function pathOf(referer: string | null): string | null {
  try {
    return referer ? new URL(referer).pathname.slice(0, 500) : null;
  } catch {
    return null;
  }
}

export async function recordClick(offerId: string, referer: string | null): Promise<void> {
  const { error } = await getAdminClient()
    .from("clicks")
    .insert({ offer_id: offerId, referer: pathOf(referer) });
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
