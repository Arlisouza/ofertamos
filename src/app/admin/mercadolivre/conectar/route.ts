import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { mlAuthorizeUrl, mlConfigured } from "@/lib/sources/mercadolivre";

/** Leva o dono do site à tela oficial do Mercado Livre para autorizar o app (uma vez só). */
export async function GET() {
  if (!mlConfigured()) {
    return new Response("Cadastre ML_CLIENT_ID e ML_CLIENT_SECRET no Cloud Run primeiro.", { status: 400 });
  }
  const state = randomBytes(16).toString("hex");
  (await cookies()).set("ml_state", state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/admin/mercadolivre",
    maxAge: 600,
  });
  return Response.redirect(mlAuthorizeUrl(state), 302);
}
