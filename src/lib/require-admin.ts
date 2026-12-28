import { headers } from "next/headers";
import { isAdminAuthorization } from "./admin-auth";

/** Toda ação do painel confere a senha de novo: a ação pode ser chamada sem passar pela página. */
export async function requireAdmin(): Promise<void> {
  const h = await headers();
  if (!isAdminAuthorization(h.get("authorization"))) throw new Error("Não autorizado");
}
