import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { SITE } from "@/lib/site";
import { mlExchangeCode } from "@/lib/sources/mercadolivre";

/** Volta da autorização do Mercado Livre: troca o código pelo token e guarda no banco. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const jar = await cookies();
  const expected = jar.get("ml_state")?.value;
  jar.delete({ name: "ml_state", path: "/admin/mercadolivre" });
  const back = new URL("/admin", SITE.url);
  if (!code || !state || state !== expected) {
    back.searchParams.set("ml", "erro");
    return Response.redirect(back, 302);
  }
  try {
    await mlExchangeCode(code);
    back.searchParams.set("ml", "ok");
  } catch {
    back.searchParams.set("ml", "erro");
  }
  return Response.redirect(back, 302);
}
