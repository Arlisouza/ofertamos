import { sitemapFile } from "@/lib/sitemap";

export async function GET(_request: Request, { params }: RouteContext<"/mapa/[parte]">) {
  const { parte } = await params;
  return (await sitemapFile(parte)) ?? new Response("Não encontrado", { status: 404 });
}
