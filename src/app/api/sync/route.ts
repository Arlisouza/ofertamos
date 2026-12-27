import { OFFERS_TAG } from "@/lib/offers";
import { syncAll } from "@/lib/sync";
import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";

export const maxDuration = 300;

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Sincroniza as ofertas das lojas com API.
 * Chamado de hora em hora pelo GitHub Actions (.github/workflows/sync.yml).
 * Uso: POST /api/sync?source=shopee&parte=1&partes=3&rodada=42  com  Authorization: Bearer CRON_SECRET
 * parte/partes dividem as palavras-chave; rodada escolhe quais páginas do catálogo ler.
 */
export async function POST(request: Request) {
  if (!authorized(request)) return new Response("Não autorizado", { status: 401 });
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
  revalidateTag(OFFERS_TAG, "max");
  const failed = results.some((r) => r.status === "error");
  return Response.json({ results }, { status: failed ? 207 : 200 });
}
