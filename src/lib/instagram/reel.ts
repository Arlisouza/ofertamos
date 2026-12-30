import { createHash } from "node:crypto";
import { framePhoto } from "./photo";
import { inWords, roundCap, spokenPrice } from "./text";
import type { InstagramPost } from "./types";

/**
 * Reel com voz: o site escreve o roteiro e a pasta reels/ (GitHub Actions) confere a voz e monta o vídeo,
 * porque filmar a cena precisa de mais memória e tempo do que o site tem.
 */

/** Instante da capa no perfil: a abertura já com o título inteiro. Também está em reels/cena.mjs. */
export const COVER_MS = 1500;
const OUTRO = "Tudo no ofertamos ponto com ponto br. Qual você levaria?";
/** Aumente quando o visual ou a voz mudar, para refazer os vídeos ainda não publicados. */
const VERSION = 6;
const PHOTO = 924;

export interface Line {
  /** O que a locutora diz, com números por extenso. */
  text: string;
  /** Trecho de `text` com o preço, que precisa ser dito exatamente assim. */
  price: string;
}

export interface ReelScript {
  /** Título da abertura. */
  cover: string;
  /** Aviso pequeno na tela. */
  note: string;
  take: number;
  /** Abertura, uma fala por produto e a despedida. */
  lines: Line[];
  products: { headline: string; price: number }[];
}

const fill = (text: string, slot: string, price: string): Line => ({ text: text.replace(slot, price), price });

export function reelScript(post: InstagramPost): ReelScript {
  const cap = roundCap(post.offers.map((o) => o.price));
  return {
    cover: post.headline,
    // Sem data: ela fica na legenda, e assim mudar o dia do post não obriga a refazer o vídeo.
    note: "Vendido na Shopee. Preços podem mudar.",
    take: post.take,
    lines: [
      fill(post.narration ?? "Três achados de hoje, tudo até {teto}!", "{teto}", `${inWords(cap)} reais`),
      ...post.offers.map((o) => fill(o.say ?? "Olha esse achado, por {preço}.", "{preço}", spokenPrice(o.price))),
      { text: OUTRO, price: "" },
    ],
    products: post.offers.map((o) => ({ headline: o.headline, price: o.price })),
  };
}

/** Muda quando muda qualquer coisa que se vê ou se ouve no vídeo. */
export function reelKey(post: InstagramPost): string {
  const photos = post.offers.map((o) => [o.image_url, o.zoom, o.x, o.y]);
  return createHash("sha256").update(JSON.stringify([VERSION, reelScript(post), photos])).digest("hex").slice(0, 16);
}

/** Endereço do vídeo, se ele corresponde à versão atual do post. */
export function currentVideo(post: InstagramPost): string | null {
  return post.video?.url && post.video.key === reelKey(post) ? post.video.url : null;
}

/** Pronto para aprovar sem abrir: horário no futuro, sem aviso pendente e, se for reel, com o vídeo atual. */
export function canApprove(post: InstagramPost): boolean {
  if (post.status !== "rascunho" || post.note || Date.parse(post.scheduled_at) <= Date.now()) return false;
  return post.template !== "reel" || currentVideo(post) !== null;
}

export type ReelState = { url: string } | { error: string } | "gerando";

export function reelState(post: InstagramPost): ReelState {
  const url = currentVideo(post);
  if (url) return { url };
  return post.video?.error && post.video.key === reelKey(post) ? { error: post.video.error } : "gerando";
}

/** Roteiro com as fotos já recortadas, tudo de que o gerador precisa. */
export async function reelJob(post: InstagramPost) {
  const photos = await Promise.all(post.offers.map((o) => framePhoto(o, PHOTO)));
  const script = reelScript(post);
  return { id: post.id, key: reelKey(post), ...script, products: script.products.map((p, i) => ({ ...p, photo: photos[i] })) };
}
