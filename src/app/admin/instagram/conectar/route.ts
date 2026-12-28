import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { igAuthorizeUrl, igConfigured } from "@/lib/instagram/api";

/** Leva o dono do site à tela oficial da Meta para autorizar a publicação. */
export async function GET() {
  if (!igConfigured()) {
    return new Response("Cadastre INSTAGRAM_APP_ID, INSTAGRAM_CONFIG_ID e INSTAGRAM_APP_SECRET no Cloud Run primeiro.", { status: 400 });
  }
  const state = randomBytes(16).toString("hex");
  // "__session" é o único cookie que o Firebase Hosting repassa ao servidor.
  (await cookies()).set("__session", state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/admin/instagram",
    maxAge: 600,
  });
  return Response.redirect(igAuthorizeUrl(state), 302);
}
