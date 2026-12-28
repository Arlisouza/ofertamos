import { SITE } from "@/lib/site";
import { getAdminClient } from "@/lib/supabase";

/**
 * Instagram pela API oficial (login unificado), com a conta autorizada uma vez em /admin/instagram/conectar.
 * Documentação: developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login
 */
const GRAPH = "https://graph.facebook.com/v27.0";
const PROVIDER = "instagram";
/** O token vale para todas as contas do portfólio empresarial que foram marcadas; só esta recebe posts. */
const ACCOUNT = "ofertamos";
const YEAR = 365 * 86_400_000;

export function igConfigured() {
  return Boolean(process.env.INSTAGRAM_APP_ID && process.env.INSTAGRAM_CONFIG_ID && process.env.INSTAGRAM_APP_SECRET);
}

export function igRedirectUri() {
  return `${SITE.url}/admin/instagram/callback`;
}

export function igAuthorizeUrl(state: string) {
  const q = new URLSearchParams({
    client_id: process.env.INSTAGRAM_APP_ID ?? "",
    // As permissões ficam na configuração criada no painel da Meta.
    config_id: process.env.INSTAGRAM_CONFIG_ID ?? "",
    redirect_uri: igRedirectUri(),
    response_type: "code",
    prompt: "login",
    state,
  });
  return `https://www.facebook.com/dialog/oauth?${q}`;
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

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Id da conta que publica, ou erro se o token não alcança o @ofertamos. */
async function accountId(token: string): Promise<string> {
  type Accounts = { data?: { id: string; username: string }[] };
  const { data = [] } = await call<Accounts>(`${GRAPH}/me/assigned_instagram_accounts?fields=id,username&limit=100`, { headers: bearer(token) });
  const account = data.find((a) => a.username.toLowerCase() === ACCOUNT);
  if (!account) throw new Error(`A conexão não inclui o @${ACCOUNT}. Conecte de novo e marque essa conta.`);
  return account.id;
}

/** Troca o código da autorização pelo token e só guarda se ele der acesso ao @ofertamos. */
export async function igExchangeCode(code: string) {
  const t = await call<{ access_token?: string; expires_in?: number }>(`${GRAPH}/oauth/access_token`, {
    method: "POST",
    body: new URLSearchParams({
      client_id: process.env.INSTAGRAM_APP_ID ?? "",
      client_secret: process.env.INSTAGRAM_APP_SECRET ?? "",
      redirect_uri: igRedirectUri(),
      code,
    }),
  });
  if (!t.access_token) throw new Error("A Meta não devolveu o token.");
  await accountId(t.access_token);
  const now = Date.now();
  const { error } = await getAdminClient()
    .from("integration_tokens")
    .upsert({
      provider: PROVIDER,
      access_token: t.access_token,
      // Não há token separado para renovar: quando este vence, é só conectar de novo.
      refresh_token: t.access_token,
      // Sem prazo na resposta, o token não vence.
      expires_at: new Date(now + (t.expires_in ? t.expires_in * 1000 : 10 * YEAR)).toISOString(),
      updated_at: new Date(now).toISOString(),
    });
  if (error) throw new Error(`Erro ao guardar o token: ${error.message}`);
}

async function readToken() {
  const { data, error } = await getAdminClient()
    .from("integration_tokens")
    .select("access_token, expires_at")
    .eq("provider", PROVIDER)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as { access_token: string; expires_at: string } | null;
}

export type IgStatus = "sem-chaves" | "desconectado" | "vencido" | "conectado";

export async function igStatus(): Promise<IgStatus> {
  if (!igConfigured()) return "sem-chaves";
  const token = await readToken();
  if (!token) return "desconectado";
  return Date.parse(token.expires_at) > Date.now() ? "conectado" : "vencido";
}

async function accessToken(): Promise<string> {
  const token = await readToken();
  if (!token || Date.parse(token.expires_at) <= Date.now()) throw new Error("Conecte o Instagram no painel.");
  return token.access_token;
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
  const headers = bearer(token);
  const post = (path: string, params: Record<string, string>) =>
    call<{ id: string }>(`${GRAPH}/${path}`, { method: "POST", headers, body: new URLSearchParams(params) });

  const account = await accountId(token);

  /** Espera a Meta baixar e conferir o arquivo. Vídeo demora mais, mas a rotina tem 5 minutos no total. */
  const ready = async (id: string) => {
    for (let i = 0; i < (video ? 36 : 20); i++) {
      const { status_code } = await call<{ status_code: string }>(`${GRAPH}/${id}?fields=status_code`, { headers });
      if (status_code === "FINISHED") return id;
      if (status_code !== "IN_PROGRESS") throw new Error(`O Instagram não aceitou o arquivo (${status_code}).`);
      await new Promise((r) => setTimeout(r, video ? 5000 : 3000));
    }
    throw new Error("O Instagram demorou demais para preparar o post.");
  };

  let container: string;
  if (video) {
    const params = { media_type: "REELS", video_url: video.url, thumb_offset: String(video.coverMs), share_to_feed: "true", caption };
    container = (await post(`${account}/media`, params)).id;
  } else if (images.length > 1) {
    const children: string[] = [];
    for (const image_url of images) {
      children.push(await ready((await post(`${account}/media`, { image_url, is_carousel_item: "true" })).id));
    }
    container = (await post(`${account}/media`, { media_type: "CAROUSEL", children: children.join(","), caption })).id;
  } else {
    const params: Record<string, string> = story ? { media_type: "STORIES", image_url: images[0] } : { image_url: images[0], caption };
    container = (await post(`${account}/media`, params)).id;
  }
  await ready(container);
  try {
    return (await post(`${account}/media_publish`, { creation_id: container })).id;
  } catch (err) {
    throw new UncertainPublishError(err instanceof Error ? err.message : "Falha ao publicar.");
  }
}
