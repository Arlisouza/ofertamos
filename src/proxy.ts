import { NextResponse, type NextRequest } from "next/server";
import { isAdminAuthorization } from "@/lib/admin-auth";

/**
 * - Protege o painel com senha (ADMIN_PASSWORD).
 * - Com EM_BREVE=1, mostra a tela "em breve" em todas as páginas públicas.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (isAdminAuthorization(request.headers.get("authorization"))) return NextResponse.next();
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
  matcher: ["/((?!_next/|api/|marca/|robots.txt|sitemap.xml|icon|apple-icon|favicon).*)"],
};
