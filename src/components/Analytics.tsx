"use client";

import { GoogleAnalytics } from "@next/third-parties/google";
import { usePathname } from "next/navigation";
import { SITE } from "@/lib/site";

/** Tag do Google Analytics. Fica de fora do painel /admin e quando NEXT_PUBLIC_GA_ID está vazio. */
export function Analytics() {
  const pathname = usePathname();
  if (!SITE.gaId || pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return <GoogleAnalytics gaId={SITE.gaId} />;
}
