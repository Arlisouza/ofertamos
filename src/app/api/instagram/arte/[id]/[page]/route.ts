import { pageCount, renderPage } from "@/lib/instagram/art";
import { getPost } from "@/lib/instagram/store";
import { isDemoMode } from "@/lib/supabase";

/**
 * Arte de um post em JPEG. O endereço é público porque a Meta baixa a imagem daqui para publicar,
 * mas só quem conhece o id sorteado do post chega nela.
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/instagram/arte/[id]/[page]">) {
  const { id, page } = await params;
  const index = Number(page);
  if (isDemoMode || !process.env.SUPABASE_SERVICE_ROLE_KEY) return new Response("Sem banco de dados", { status: 404 });
  const post = await getPost(id);
  if (!post || !Number.isInteger(index) || index < 0 || index >= pageCount(post)) {
    return new Response("Arte não encontrada", { status: 404 });
  }
  try {
    const jpeg = await renderPage(post, index);
    return new Response(new Uint8Array(jpeg), {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=600", "X-Robots-Tag": "noindex" },
    });
  } catch (err) {
    console.error("Falha ao montar a arte:", err);
    return new Response("Não foi possível montar a arte", { status: 502 });
  }
}
