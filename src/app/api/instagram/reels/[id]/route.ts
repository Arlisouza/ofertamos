import { isCronAuthorized } from "@/lib/cron-auth";
import { reelKey } from "@/lib/instagram/reel";
import { getPost, saveReelFile, updatePost } from "@/lib/instagram/store";
import type { PostStatus, ReelVideo } from "@/lib/instagram/types";

export const maxDuration = 120;

/** O Cloud Run recusa pedidos acima de 32 MB. */
const MAX_BYTES = 30 * 1024 * 1024;
const OPEN: PostStatus[] = ["rascunho", "erro"];

/**
 * Recebe o resultado do gerador para a versão `?key=` do post: o MP4 no corpo ou, se a voz não saiu
 * certa, um texto com o motivo.
 */
export async function POST(request: Request, { params }: RouteContext<"/api/instagram/reels/[id]">) {
  if (!isCronAuthorized(request)) return new Response("Não autorizado", { status: 401 });
  const post = await getPost((await params).id);
  if (!post || post.template !== "reel") return new Response("Reel não encontrado", { status: 404 });
  const key = new URL(request.url).searchParams.get("key") ?? "";
  // O post foi editado enquanto o vídeo era feito: este já não serve, e o próximo pedido traz o roteiro novo.
  if (key !== reelKey(post) || !OPEN.includes(post.status)) return new Response("O post mudou", { status: 409 });

  let video: ReelVideo;
  if (request.headers.get("content-type") === "video/mp4") {
    const mp4 = Buffer.from(await request.arrayBuffer());
    if (mp4.length > MAX_BYTES || mp4.toString("latin1", 4, 8) !== "ftyp") return new Response("Arquivo inválido", { status: 400 });
    video = { key, url: await saveReelFile(post, key, mp4) };
  } else {
    video = { key, error: (await request.text()).slice(0, 300) || "Falha sem detalhes." };
  }
  return (await updatePost(post.id, OPEN, { video })) ? Response.json({ ok: true }) : new Response("O post mudou", { status: 409 });
}
