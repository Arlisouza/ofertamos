import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { igExchangeCode } from "@/lib/instagram/api";
import { SITE } from "@/lib/site";

/** Volta da autorização do Instagram: troca o código pelo token e guarda no banco. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const jar = await cookies();
  const expected = jar.get("__session")?.value;
  jar.delete({ name: "__session", path: "/admin/instagram" });
  const back = new URL("/admin/instagram", SITE.url);
  if (!code || !state || state !== expected) {
    back.searchParams.set("conexao", "erro");
    return Response.redirect(back, 302);
  }
  try {
    await igExchangeCode(code);
    back.searchParams.set("conexao", "ok");
  } catch (err) {
    console.error("Conexão com o Instagram falhou:", err instanceof Error ? err.message : err);
    back.searchParams.set("conexao", "erro");
  }
  return Response.redirect(back, 302);
}
