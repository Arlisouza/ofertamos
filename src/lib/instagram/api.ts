import { SITE } from "@/lib/site";
import { getAdminClient } from "@/lib/supabase";

/**
 * Instagram pela API oficial (login do Instagram), com a conta do próprio dono autorizada uma vez em
 * /admin/instagram/conectar. Documentação: developers.facebook.com/docs/instagram-platform
 */
const GRAPH = "https://graph.instagram.com";
const VERSION = "v27.0";
const PROVIDER = "instagram";
const SCOPES = "instagram_business_basic,instagram_business_content_publish";
const DAY = 86_400_000;

export function igConfigured() {
  return Boolean(process.env.INSTAGRAM_APP_ID && process.env.INSTAGRAM_APP_SECRET);
}

export function igRedirectUri() {
  return `${SITE.url}/admin/instagram/callback`;
}

export function igAuthorizeUrl(state: string) {
  const q = new URLSearchParams({
    client_id: process.env.INSTAGRAM_APP_ID ?? "",
    redirect_uri: igRedirectUri(),
    response_type: "code",
    scope: SCOPES,
    state,
  });
  return `https://www.instagram.com/oauth/authorize?${q}`;
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(60_000), ...init });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) {
    // Só a mensagem da Meta: o endereço da chamada pode levar o token.
    const message = body?.error?.error_user_msg ?? body?.error?.message ?? body?.error_message ?? "sem detalhes";
    throw new Error(`O Instagram respondeu ${res.status}: ${message}`);
  }
  return body as T;
}

interface LongToken {
  access_token: string;
  expires_in: number;
}

async function saveToken(t: LongToken) {
  const now = Date.now();
  const { error } = await getAdminClient()
    .from("integration_tokens")
    .upsert({
      provider: PROVIDER,
      access_token: t.access_token,
      // O Instagram renova o próprio token: não existe um separado para isso.
      refresh_token: t.access_token,
      expires_at: new Date(now + t.expires_in * 1000).toISOString(),
      updated_at: new Date(now).toISOString(),
    });
  if (error) throw new Error(`Erro ao guardar o token: ${error.message}`);
}

/** Troca o código da autorização por um token de 60 dias. */
export async function igExchangeCode(code: string) {
  type Short = { access_token: string };
  const short = await call<Short & { data?: Short[] }>("https://api.instagram.com/oauth/access_token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: process.env.INSTAGRAM_APP_ID ?? "",
      client_secret: process.env.INSTAGRAM_APP_SECRET ?? "",
      grant_type: "authorization_code",
      redirect_uri: igRedirectUri(),
      code,
    }),
  });
  const token = short.data?.[0]?.access_token ?? short.access_token;
  if (!token) throw new Error("O Instagram não devolveu o token.");
  const q = new URLSearchParams({ grant_type: "ig_exchange_token", client_secret: process.env.INSTAGRAM_APP_SECRET ?? "", access_token: token });
  await saveToken(await call<LongToken>(`${GRAPH}/access_token?${q}`));
}

async function readToken() {
  const { data, error } = await getAdminClient()
    .from("integration_tokens")
    .select("access_token, expires_at, updated_at")
    .eq("provider", PROVIDER)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as { access_token: string; expires_at: string; updated_at: string } | null;
}

export type IgStatus = "sem-chaves" | "desconectado" | "vencido" | "conectado";

export async function igStatus(): Promise<IgStatus> {
  if (!igConfigured()) return "sem-chaves";
  const token = await readToken();
  if (!token) return "desconectado";
  return Date.parse(token.expires_at) > Date.now() ? "conectado" : "vencido";
}

/** Token válido. O de 60 dias é renovado uma vez por semana; a Meta exige pelo menos 24 horas de uso. */
async function accessToken(): Promise<string> {
  const token = await readToken();
  if (!token || Date.parse(token.expires_at) <= Date.now()) throw new Error("Conecte o Instagram no painel.");
  if (Date.now() - Date.parse(token.updated_at) < 7 * DAY) return token.access_token;
  try {
    const q = new URLSearchParams({ grant_type: "ig_refresh_token", access_token: token.access_token });
    const fresh = await call<LongToken>(`${GRAPH}/refresh_access_token?${q}`);
    await saveToken(fresh);
    return fresh.access_token;
  } catch (err) {
    // O token atual ainda vale; a renovação é tentada de novo no próximo post.
    console.error("Falha ao renovar o token do Instagram:", err instanceof Error ? err.message : err);
    return token.access_token;
  }
}

export interface Media {
  /** Endereços públicos das imagens em JPEG. Mais de uma vira carrossel. */
  images: string[];
  caption: string;
  story: boolean;
  /** Reel: endereço público do MP4 e o instante usado como capa. Com ele, `images` não é usado. */
  video?: { url: string; coverMs: number };
}

/** Falha depois do pedido de publicação: o post pode ter saído, então não se deve repetir sem olhar. */
export class UncertainPublishError extends Error {}

export async function igPublish({ images, caption, story, video }: Media): Promise<string> {
  const token = await accessToken();
  const api = `${GRAPH}/${VERSION}`;
  const headers = { Authorization: `Bearer ${token}` };
  const post = (path: string, params: Record<string, string>) =>
    call<{ id: string }>(`${api}/${path}`, { method: "POST", headers, body: new URLSearchParams(params) });

  const me = await call<{ user_id: string }>(`${api}/me?fields=user_id`, { headers });

  /** Espera a Meta baixar e conferir o arquivo. Vídeo demora mais, mas a rotina tem 5 minutos no total. */
  const ready = async (id: string) => {
    for (let i = 0; i < (video ? 36 : 20); i++) {
      const { status_code } = await call<{ status_code: string }>(`${api}/${id}?fields=status_code`, { headers });
      if (status_code === "FINISHED") return id;
      if (status_code !== "IN_PROGRESS") throw new Error(`O Instagram não aceitou o arquivo (${status_code}).`);
      await new Promise((r) => setTimeout(r, video ? 5000 : 3000));
    }
    throw new Error("O Instagram demorou demais para preparar o post.");
  };

  let container: string;
  if (video) {
    const params = { media_type: "REELS", video_url: video.url, thumb_offset: String(video.coverMs), share_to_feed: "true", caption };
    container = (await post(`${me.user_id}/media`, params)).id;
  } else if (images.length > 1) {
    const children: string[] = [];
    for (const image_url of images) {
      children.push(await ready((await post(`${me.user_id}/media`, { image_url, is_carousel_item: "true" })).id));
    }
    container = (await post(`${me.user_id}/media`, { media_type: "CAROUSEL", children: children.join(","), caption })).id;
  } else {
    const params: Record<string, string> = story ? { media_type: "STORIES", image_url: images[0] } : { image_url: images[0], caption };
    container = (await post(`${me.user_id}/media`, params)).id;
  }
  await ready(container);
  try {
    return (await post(`${me.user_id}/media_publish`, { creation_id: container })).id;
  } catch (err) {
    throw new UncertainPublishError(err instanceof Error ? err.message : "Falha ao publicar.");
  }
}
