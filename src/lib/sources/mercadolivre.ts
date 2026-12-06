import { SITE } from "@/lib/site";
import { getAdminClient } from "@/lib/supabase";

/**
 * Mercado Livre pela API oficial (developers.mercadolivre.com.br), com a conta do próprio dono
 * do site autorizada uma única vez em /admin/mercadolivre/conectar.
 * Nada de raspagem: o link de afiliado só é seguido até o endereço final (cabeçalho Location)
 * para descobrir o código do anúncio; título, foto e preço vêm da API.
 */

const API = "https://api.mercadolibre.com";
const PROVIDER = "mercadolivre";

export function mlConfigured() {
  return Boolean(process.env.ML_CLIENT_ID && process.env.ML_CLIENT_SECRET);
}

export function mlRedirectUri() {
  return process.env.ML_REDIRECT_URI || `${SITE.url}/admin/mercadolivre/callback`;
}

export function mlAuthorizeUrl(state: string) {
  const q = new URLSearchParams({
    response_type: "code",
    client_id: process.env.ML_CLIENT_ID ?? "",
    redirect_uri: mlRedirectUri(),
    state,
  });
  return `https://auth.mercadolivre.com.br/authorization?${q}`;
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

async function requestToken(params: Record<string, string>): Promise<TokenResponse> {
  const res = await fetch(`${API}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({
      client_id: process.env.ML_CLIENT_ID ?? "",
      client_secret: process.env.ML_CLIENT_SECRET ?? "",
      ...params,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Mercado Livre recusou o token (${res.status}).`);
  return res.json();
}

async function saveToken(t: TokenResponse) {
  const { error } = await getAdminClient()
    .from("integration_tokens")
    .upsert({
      provider: PROVIDER,
      access_token: t.access_token,
      refresh_token: t.refresh_token,
      // Margem de 5 minutos antes de expirar.
      expires_at: new Date(Date.now() + (t.expires_in - 300) * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    });
  if (error) throw new Error(`Erro ao guardar o token: ${error.message}`);
}

export async function mlExchangeCode(code: string) {
  await saveToken(
    await requestToken({ grant_type: "authorization_code", code, redirect_uri: mlRedirectUri() }),
  );
}

export async function mlConnectionStatus(): Promise<"sem-chaves" | "desconectado" | "conectado"> {
  if (!mlConfigured()) return "sem-chaves";
  const { data } = await getAdminClient()
    .from("integration_tokens")
    .select("provider")
    .eq("provider", PROVIDER)
    .maybeSingle();
  return data ? "conectado" : "desconectado";
}

/** Token válido; renova sozinho (o refresh_token do ML é de uso único, então guardamos o novo). */
async function accessToken(): Promise<string> {
  const { data, error } = await getAdminClient()
    .from("integration_tokens")
    .select("access_token, refresh_token, expires_at")
    .eq("provider", PROVIDER)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Conecte a conta do Mercado Livre no painel primeiro.");
  if (new Date(data.expires_at).getTime() > Date.now()) return data.access_token;
  const fresh = await requestToken({ grant_type: "refresh_token", refresh_token: data.refresh_token });
  await saveToken(fresh);
  return fresh.access_token;
}

/** Segue redirecionamentos do link (ex.: meli.la) lendo só o cabeçalho Location. */
async function finalUrl(url: string): Promise<string> {
  let current = url;
  for (let i = 0; i < 6; i++) {
    const res = await fetch(current, { method: "HEAD", redirect: "manual", cache: "no-store" });
    const next = res.headers.get("location");
    if (!next || res.status < 300 || res.status >= 400) break;
    current = new URL(next, current).toString();
  }
  return current;
}

export interface MlIds {
  itemId: string | null;
  productId: string | null;
}

/** Extrai o código do anúncio (MLB123…) e/ou do produto de catálogo (/p/MLB123…). */
export function parseMlIds(url: string): MlIds {
  const norm = (s: string) => s.replace(/^MLB-?/i, "MLB");
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return { itemId: null, productId: null };
  }
  const product = u.pathname.match(/\/p\/(MLB-?\d+)/i)?.[1];
  const fromParam = u.searchParams.get("item_id") ?? u.searchParams.get("wid");
  const fromPath = u.pathname.match(/(MLB-?\d{6,})/i)?.[1];
  const itemRaw = fromParam ?? (product ? null : fromPath);
  return {
    itemId: itemRaw && /^MLB-?\d+$/i.test(itemRaw) ? norm(itemRaw).toUpperCase() : null,
    productId: product ? norm(product).toUpperCase() : null,
  };
}

export interface MlPrefill {
  title: string;
  price: number | null;
  oldPrice: number | null;
  imageUrl: string | null;
  productUrl: string | null;
}

async function apiGet<T>(path: string, token: string): Promise<T | null> {
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store",
  });
  if (res.status === 403 || res.status === 404) return null;
  if (!res.ok) throw new Error(`API do Mercado Livre respondeu ${res.status}.`);
  return res.json();
}

interface MlItem {
  title: string;
  price: number | null;
  original_price: number | null;
  permalink?: string;
  pictures?: { secure_url?: string; url?: string }[];
  thumbnail?: string;
}

interface MlProduct {
  name: string;
  permalink?: string;
  pictures?: { url?: string }[];
  buy_box_winner?: { price?: number; original_price?: number | null; item_id?: string } | null;
}

/** Busca título, foto e preço de um link de afiliado do Mercado Livre pela API oficial. */
export async function mlPrefill(affiliateUrl: string): Promise<MlPrefill> {
  const resolved = await finalUrl(affiliateUrl);
  const ids = parseMlIds(resolved);
  if (!ids.itemId && !ids.productId) {
    throw new Error("Não achei o código do anúncio nesse link. Preencha à mão.");
  }
  const token = await accessToken();

  if (ids.itemId) {
    const item = await apiGet<MlItem>(
      `/items/${ids.itemId}?attributes=title,price,original_price,permalink,pictures,thumbnail`,
      token,
    );
    if (item) {
      return {
        title: item.title,
        price: item.price ?? null,
        oldPrice: item.original_price ?? null,
        imageUrl: item.pictures?.[0]?.secure_url ?? item.pictures?.[0]?.url ?? item.thumbnail ?? null,
        productUrl: item.permalink ?? null,
      };
    }
  }
  if (ids.productId) {
    const p = await apiGet<MlProduct>(`/products/${ids.productId}`, token);
    if (p) {
      return {
        title: p.name,
        price: p.buy_box_winner?.price ?? null,
        oldPrice: p.buy_box_winner?.original_price ?? null,
        imageUrl: p.pictures?.[0]?.url ?? null,
        productUrl: p.permalink ?? null,
      };
    }
  }
  throw new Error("A API do Mercado Livre não liberou os dados desse anúncio. Preencha à mão.");
}
