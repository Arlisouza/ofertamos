import { isCronAuthorized } from "@/lib/cron-auth";
import { priceChanges } from "@/lib/instagram/publish";
import { reelJob, reelKey } from "@/lib/instagram/reel";
import { listUpcomingReels, updatePost } from "@/lib/instagram/store";

export const maxDuration = 120;

/**
 * Próximo reel que precisa de vídeo, ou `null`. Chamada pelo workflow "Gerar reels".
 * Aproveita para conferir os preços: se um mudou, o vídeo é refeito antes do horário do post.
 */
export async function GET(request: Request) {
  if (!isCronAuthorized(request)) return new Response("Não autorizado", { status: 401 });
  for (const post of await listUpcomingReels()) {
    const changes = await priceChanges(post);
    if (changes) {
      const known = post.status === "rascunho" && changes.values.note === post.note;
      if (!known && !(await updatePost(post.id, [post.status], { ...changes.values, status: "rascunho" }))) continue;
      // Oferta fora do ar: a pessoa precisa trocar antes, e refazer o vídeo não adianta.
      if (changes.gone) continue;
      Object.assign(post, changes.values);
    }
    if (post.video?.key !== reelKey(post)) return Response.json(await reelJob(post));
  }
  return Response.json(null);
}
