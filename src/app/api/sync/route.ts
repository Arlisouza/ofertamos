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
 * Uso: POST /api/sync  (ou /api/sync?source=shopee)  com  Authorization: Bearer CRON_SECRET
 */
export async function POST(request: Request) {
  if (!authorized(request)) return new Response("Não autorizado", { status: 401 });
  const only = new URL(request.url).searchParams.get("source") ?? undefined;
  const results = await syncAll(only);
  revalidateTag(OFFERS_TAG, "max");
  const failed = results.some((r) => r.status === "error");
  return Response.json({ results }, { status: failed ? 207 : 200 });
}
