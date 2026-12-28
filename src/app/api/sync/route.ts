import { isCronAuthorized } from "@/lib/cron-auth";
import { OFFERS_TAG } from "@/lib/offers";
import { syncAll } from "@/lib/sync";
import { revalidateTag } from "next/cache";

export const maxDuration = 300;

/**
 * Sincroniza as ofertas das lojas com API.
 * Chamado de hora em hora pelo GitHub Actions (.github/workflows/sync.yml).
 * Uso: POST /api/sync?source=shopee&parte=1&partes=3&rodada=42  com  Authorization: Bearer CRON_SECRET
 * renovar=nao grava sem renovar as listas do site; a última chamada da volta deve renovar.
 * parte/partes dividem as palavras-chave; rodada escolhe quais páginas do catálogo ler.
 */
export async function POST(request: Request) {
  if (!isCronAuthorized(request)) return new Response("Não autorizado", { status: 401 });
  const params = new URL(request.url).searchParams;
  const int = (name: string, fallback: number) => {
    const n = Number(params.get(name) ?? fallback);
    return Number.isInteger(n) && n >= 0 ? n : fallback;
  };
  const parts = Math.max(1, int("partes", 3));
  const slice = {
    parts,
    part: Math.min(Math.max(1, int("parte", 1)), parts) - 1,
    round: int("rodada", 0),
  };
  const results = await syncAll(slice, params.get("source") ?? undefined);
  // Renovar faz o site reler todas as listas do banco, então a volta de hora em hora renova só na última chamada.
  if (params.get("renovar") !== "nao") revalidateTag(OFFERS_TAG, "max");
  // 502 faz o workflow do GitHub ficar vermelho; com 207 a falha passava por sucesso.
  const failed = results.some((r) => r.status === "error");
  return Response.json({ results }, { status: failed ? 502 : 200 });
}
