import { NextResponse, type NextRequest } from "next/server";
import { isAdminAuthorization } from "@/lib/admin-auth";
import { clientKey, countFailure, isBlocked } from "@/lib/login-limit";

/**
 * - Protege o painel com senha (ADMIN_PASSWORD).
 * - Com EM_BREVE=1, mostra a tela "em breve" em todas as páginas públicas.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const authorization = request.headers.get("authorization");
    const key = clientKey(request.headers.get("x-forwarded-for"));
    if (authorization && isBlocked(key)) {
      return new NextResponse("Muitas tentativas. Espere 15 minutos e tente de novo.", {
        status: 429,
        headers: { "Retry-After": "900", "Content-Type": "text/plain; charset=utf-8" },
      });
    }
    if (isAdminAuthorization(authorization)) return NextResponse.next();
    // Sem senha é só a primeira visita: o navegador ainda vai perguntar.
    if (authorization) countFailure(key);
    return new NextResponse("Acesso restrito", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="Ofertamos admin", charset="UTF-8"' },
    });
  }

  if (process.env.EM_BREVE === "1" && pathname !== "/em-breve") {
    return NextResponse.rewrite(new URL("/em-breve", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Tudo menos arquivos estáticos, API e robots/sitemap.
  matcher: ["/((?!_next/|api/|marca/|robots.txt|sitemap.xml|mapa/|icon|apple-icon|favicon).*)"],
};
