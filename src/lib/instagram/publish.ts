import { formatPrice } from "@/lib/format";
import { SITE } from "@/lib/site";
import { getAdminClient } from "@/lib/supabase";
import { igPublish, igStatus, UncertainPublishError } from "./api";
import { pageCount } from "./art";
import { COVER_MS, currentVideo } from "./reel";
import { listDue, updatePost } from "./store";
import { replaceCap, replaceDay, replacePrice, roundCap } from "./text";
import { isStory, type InstagramPost } from "./types";

/** Post aprovado que passou tanto do horário (ex.: conexão caída) volta para a pessoa em vez de sair atrasado. */
const MAX_LATE_MS = 6 * 3600_000;

export type Outcome = "publicado" | "voltou" | "erro" | "ocupado";

/** Endereço da arte. O `v` muda a cada edição, para ninguém ver uma versão antiga guardada. */
export function artPath(post: Pick<InstagramPost, "id" | "updated_at">, page = 0): string {
  return `/api/instagram/arte/${post.id}/${page}?v=${Date.parse(post.updated_at)}`;
}

/**
 * Confere as ofertas do post com o banco. Devolve o que mudou, ou null se está tudo igual.
 * `gone`: alguma oferta saiu do ar, e só trocando por outra o post volta a valer.
 */
export async function priceChanges(post: InstagramPost): Promise<{ values: Partial<InstagramPost>; gone: boolean } | null> {
  if (post.offers.length === 0) return null;
  const { data, error } = await getAdminClient()
    .from("offers")
    .select("id, price, old_price, active")
    .in("id", post.offers.map((o) => o.id));
  if (error) throw new Error(`Erro ao conferir os preços: ${error.message}`);
  const current = new Map((data ?? []).map((o) => [o.id as string, o]));

  const notes: string[] = [];
  let gone = false;
  let caption = post.caption;
  const offers = post.offers.map((o) => {
    const now = current.get(o.id);
    const name = o.title.slice(0, 40);
    if (!now?.active || now.price == null) {
      gone = true;
      notes.push(`"${name}" saiu do ar: troque a oferta.`);
      return o;
    }
    const price = Number(now.price);
    // O preço antigo só aparece na queima geral.
    const old_price = now.old_price == null ? null : Number(now.old_price);
    const oldChanged = post.template === "queima" && old_price !== o.old_price;
    if (price === o.price && !oldChanged) return o;
    if (price !== o.price) notes.push(`"${name}" mudou de ${formatPrice(o.price)} para ${formatPrice(price)}.`);
    if (oldChanged) notes.push(`O preço anterior de "${name}" mudou.`);
    caption = replacePrice(caption, o.price, price);
    if (oldChanged && o.old_price && old_price) caption = replacePrice(caption, o.old_price, old_price);
    return { ...o, price, old_price };
  });
  if (notes.length === 0) return null;
  // Listas prometem "até R$ X": a promessa acompanha o preço mais alto.
  let headline = post.headline;
  if (post.template === "lista" || post.template === "reel") {
    const [from, to] = [post.offers, offers].map((list) => roundCap(list.map((o) => o.price)));
    headline = replaceCap(headline, from, to);
    caption = replaceCap(caption, from, to);
  }
  if (post.template === "reel" && !gone) notes.push("O vídeo será refeito com o preço novo.");
  const note = `${notes.join(" ")} Confira a arte e a legenda e aprove de novo.`;
  return { values: { offers, headline, caption, note }, gone };
}

/** Publica um post aprovado. Ele só sai se o preço continua o mesmo; senão, volta para aprovação. */
export async function publishPost(post: InstagramPost): Promise<Outcome> {
  // Reserva o post: duas chamadas ao mesmo tempo não publicam duas vezes.
  if (!(await updatePost(post.id, ["aprovado"], { status: "publicando", note: null }))) return "ocupado";
  try {
    const changes = await priceChanges(post);
    if (changes) {
      await updatePost(post.id, ["publicando"], { ...changes.values, status: "rascunho" });
      return "voltou";
    }
    const video = post.template === "reel" ? currentVideo(post) : null;
    if (post.template === "reel" && !video) {
      await updatePost(post.id, ["publicando"], { status: "rascunho", note: "O vídeo ainda não está pronto para esta versão do post." });
      return "voltou";
    }
    const version = { id: post.id, updated_at: new Date().toISOString() };
    const media_id = await igPublish({
      images: Array.from({ length: pageCount(post) }, (_, i) => new URL(artPath(version, i), SITE.url).href),
      caption: post.caption,
      story: isStory(post),
      video: video ? { url: video, coverMs: COVER_MS } : undefined,
    });
    try {
      await updatePost(post.id, ["publicando"], { status: "publicado", media_id, published_at: new Date().toISOString() });
    } catch (err) {
      throw new UncertainPublishError(err instanceof Error ? err.message : "O site não registrou a publicação.");
    }
    return "publicado";
  } catch (err) {
    const message = err instanceof Error ? err.message : "Falha desconhecida.";
    const note = err instanceof UncertainPublishError ? `${message.replace(/\.$/, "")}. Olhe o perfil antes de tentar de novo: o post pode ter saído.` : message;
    await updatePost(post.id, ["publicando"], { status: "erro", note });
    return "erro";
  }
}

/** Publica o que está aprovado e no horário. Sem conexão com o Instagram, não mexe em nada. */
export async function publishDue(now = new Date()): Promise<Record<string, Outcome> | "sem-conexao"> {
  if ((await igStatus()) !== "conectado") return "sem-conexao";
  const results: Record<string, Outcome> = {};
  for (const post of await listDue(now)) {
    if (now.getTime() - Date.parse(post.scheduled_at) > MAX_LATE_MS) {
      await updatePost(post.id, ["aprovado"], { status: "rascunho", note: "Passou do horário sem sair. Escolha outro horário e aprove de novo." });
      results[post.id] = "voltou";
    } else {
      results[post.id] = await publishPost(post);
    }
  }
  return results;
}

/** Muda o horário e acerta a data do preço na legenda. */
export function reschedule(caption: string, when: Date): Pick<InstagramPost, "scheduled_at" | "caption"> {
  return { scheduled_at: when.toISOString(), caption: replaceDay(caption, when) };
}
