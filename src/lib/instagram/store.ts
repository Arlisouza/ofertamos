import { cacheLife, cacheTag } from "next/cache";
import { OFFERS_TAG } from "@/lib/offers";
import { getAdminClient, getPublicClient } from "@/lib/supabase";
import type { Offer } from "@/lib/types";
import { at, dayOf } from "./dates";
import type { InstagramPost, PostOffer } from "./types";

export const INSTAGRAM_TAG = "instagram";
const TABLE = "instagram_posts";
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function getPost(id: string): Promise<InstagramPost | null> {
  if (!UUID.test(id)) return null;
  const { data, error } = await getAdminClient().from(TABLE).select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Erro ao ler o post: ${error.message}`);
  return data as InstagramPost | null;
}

/** Posts a partir de um dia, na ordem em que saem. */
export async function listPosts(fromDay: string): Promise<InstagramPost[]> {
  const { data, error } = await getAdminClient().from(TABLE).select("*").gte("day", fromDay).order("scheduled_at");
  if (error) throw new Error(`Erro ao ler os posts: ${error.message}`);
  return (data ?? []) as InstagramPost[];
}

export type NewPost = Pick<InstagramPost, "day" | "slot" | "template" | "scheduled_at" | "headline" | "caption" | "offers"> &
  Partial<Pick<InstagramPost, "narration">>;

/** Não sobrescreve: se a vaga do dia já tem post, fica o que estava lá. */
export async function insertPost(post: NewPost): Promise<void> {
  const { error } = await getAdminClient().from(TABLE).upsert(post, { onConflict: "day,slot", ignoreDuplicates: true });
  if (error) throw new Error(`Erro ao gravar o post: ${error.message}`);
}

/**
 * Muda o post só se ele ainda estiver em um dos status de `from`. Devolve false quando não estava,
 * o que impede publicar duas vezes ou mexer em um post que acabou de sair.
 */
export async function updatePost(
  id: string,
  from: InstagramPost["status"][],
  values: Partial<Omit<InstagramPost, "id">>,
): Promise<boolean> {
  const { data, error } = await getAdminClient()
    .from(TABLE)
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", id)
    .in("status", from)
    .select("id");
  if (error) throw new Error(`Erro ao gravar o post: ${error.message}`);
  return (data ?? []).length > 0;
}

export async function listDue(now: Date): Promise<InstagramPost[]> {
  const { data, error } = await getAdminClient()
    .from(TABLE)
    .select("*")
    .eq("status", "aprovado")
    .lte("scheduled_at", now.toISOString())
    .order("scheduled_at")
    .limit(5);
  if (error) throw new Error(`Erro ao ler os posts do horário: ${error.message}`);
  return (data ?? []) as InstagramPost[];
}

/** Reels de hoje em diante. Os de hoje entram mesmo depois do horário, porque ainda dá para escolher outro no painel. */
export async function listUpcomingReels(): Promise<InstagramPost[]> {
  const { data, error } = await getAdminClient()
    .from(TABLE)
    .select("*")
    .eq("template", "reel")
    .in("status", ["rascunho", "erro", "aprovado"])
    .gte("scheduled_at", at(dayOf(new Date()), "00:00").toISOString())
    .order("scheduled_at");
  if (error) throw new Error(`Erro ao ler os reels: ${error.message}`);
  return (data ?? []) as InstagramPost[];
}

const BUCKET = "instagram";

/** Guarda o MP4 e apaga o vídeo anterior do mesmo post. Devolve o endereço público. */
export async function saveReelFile(post: Pick<InstagramPost, "id" | "video">, key: string, mp4: Buffer): Promise<string> {
  const bucket = getAdminClient().storage.from(BUCKET);
  const path = `${post.id}/${key}.mp4`;
  const { error } = await bucket.upload(path, mp4, { contentType: "video/mp4", upsert: true });
  if (error) throw new Error(`Erro ao guardar o vídeo: ${error.message}`);
  if (post.video?.url && post.video.key !== key) {
    const { error: removeError } = await bucket.remove([`${post.id}/${post.video.key}.mp4`]);
    if (removeError) console.error("Vídeo antigo não apagado:", removeError.message);
  }
  return bucket.getPublicUrl(path).data.publicUrl;
}

/** Cliques que saíram da página /instagram nos últimos `days` dias, por oferta. */
export async function clicksFromInstagram(days = 7): Promise<Map<string, number>> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const counts = new Map<string, number>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await getAdminClient()
      .from("clicks")
      .select("offer_id")
      .gte("created_at", since)
      .like("referer", "%/instagram%")
      .order("id")
      .range(from, from + 999);
    if (error) throw new Error(`Erro ao contar cliques: ${error.message}`);
    for (const { offer_id } of data ?? []) counts.set(offer_id, (counts.get(offer_id) ?? 0) + 1);
    if ((data ?? []).length < 1000) return counts;
  }
}

/** Produto de um post publicado, com o preço de agora. */
export interface PublishedOffer {
  headline: string;
  offer: Pick<Offer, "id" | "external_id" | "source" | "store_name" | "title" | "price" | "old_price" | "image_url" | "affiliate_url">;
}

/** Ofertas dos posts publicados, da mais nova para a mais antiga. As que saíram do ar não aparecem. */
export async function listPublishedOffers(limit = 60): Promise<PublishedOffer[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(INSTAGRAM_TAG, OFFERS_TAG);

  const db = getPublicClient();
  if (!db) return [];
  const { data, error } = await db
    .from(TABLE)
    .select("headline, offers")
    .eq("status", "publicado")
    .order("published_at", { ascending: false })
    .limit(limit);
  // A página faz parte da publicação do site: sem a tabela (migração ainda não rodada), fica vazia.
  if (error) {
    console.error("Página do Instagram sem posts:", error.message);
    return [];
  }
  const items = new Map<string, string>();
  for (const post of (data ?? []) as { headline: string; offers: PostOffer[] }[]) {
    for (const o of post.offers) {
      if (!items.has(o.id)) items.set(o.id, (o.headline || post.headline).replaceAll("\n", " "));
    }
  }
  if (items.size === 0) return [];
  const { data: offers, error: offersError } = await db
    .from("offers")
    .select("id, external_id, source, store_name, title, price, old_price, image_url, affiliate_url")
    .in("id", [...items.keys()].slice(0, limit))
    .eq("active", true);
  if (offersError) throw new Error(`Erro ao buscar ofertas: ${offersError.message}`);
  const byId = new Map((offers ?? []).map((o) => [o.id as string, o]));
  return [...items].flatMap(([id, headline]) => {
    const o = byId.get(id);
    return o
      ? [{ headline, offer: { ...o, price: o.price == null ? null : Number(o.price), old_price: o.old_price == null ? null : Number(o.old_price) } as PublishedOffer["offer"] }]
      : [];
  });
}
