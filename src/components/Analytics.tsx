"use client";

import { GoogleAnalytics } from "@next/third-parties/google";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { onConsentChange, readConsent, saveConsent } from "@/lib/consent";
import { loadPixel, stopPixel, trackPixel } from "@/lib/meta-pixel";
import { SITE } from "@/lib/site";

/**
 * Google Analytics e Pixel da Meta, só depois do "Aceitar" (pedido do Arli, 28/12/2026), e o aviso que faz a pergunta.
 * Fica de fora do painel /admin e quando os dois IDs estão vazios.
 */
export function Analytics() {
  const pathname = usePathname();
  // No servidor vale "nao": nem aviso nem medição no HTML inicial.
  const consent = useSyncExternalStore(onConsentChange, readConsent, () => "nao" as const);
  const on = consent === "sim";

  // Quem aceitou e depois recusou: desliga a medição sem precisar recarregar.
  useEffect(() => {
    if (SITE.gaId) (window as unknown as Record<string, unknown>)[`ga-disable-${SITE.gaId}`] = !on;
  }, [on]);

  if (!(SITE.gaId || SITE.metaPixelId) || pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return (
    <>
      {on && SITE.gaId ? <GoogleAnalytics gaId={SITE.gaId} /> : null}
      {SITE.metaPixelId ? <MetaPixel id={SITE.metaPixelId} on={on} pathname={pathname} /> : null}
      {consent === null ? <CookieNotice /> : null}
    </>
  );
}

/** Conta cada página, o produto aberto e a busca feita. */
function MetaPixel({ id, on, pathname }: { id: string; on: boolean; pathname: string }) {
  const query = useSearchParams().get("q");
  useEffect(() => {
    if (!on) return stopPixel();
    loadPixel(id);
    trackPixel("track", "PageView");
    const offer = pathname.match(/^\/oferta\/([^/]+)$/)?.[1];
    if (offer) trackPixel("track", "ViewContent", { content_ids: [offer], content_type: "product" });
    if (pathname === "/busca" && query) trackPixel("track", "Search", { search_string: query });
  }, [id, on, pathname, query]);
  return null;
}

function CookieNotice() {
  return (
    <section
      aria-label="Aviso de cookies"
      data-aviso-cookies
      className="fixed inset-x-3 bottom-3 z-30 mx-auto max-w-3xl rounded-2xl border border-zinc-200 bg-white p-3 pb-1 shadow-xl sm:flex sm:items-center sm:gap-4 sm:p-4"
    >
      <p className="text-sm text-zinc-700">
        {SITE.metaPixelId
          ? "Podemos usar cookies do Google e da Meta para medir as visitas e mostrar anúncios do Ofertamos a você?"
          : "Podemos usar cookies do Google Analytics para saber quais páginas ajudam mais?"}{" "}
        <Link href="/privacidade" className="font-medium text-marca-escuro underline underline-offset-2">Saiba mais</Link>
      </p>
      {/* "Aceitar" verde e "Recusar" menor, sem caixa, embaixo (pedido do Arli, 28/12/2026). */}
      <div className="mt-2.5 flex shrink-0 flex-col items-center gap-0.5 sm:mt-0 sm:w-40">
        <button
          type="button"
          onClick={() => saveConsent("sim")}
          className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
        >
          Aceitar
        </button>
        <button
          type="button"
          onClick={() => saveConsent("nao")}
          className="min-h-11 px-6 text-xs font-medium text-zinc-700 underline underline-offset-2 hover:text-zinc-900 sm:min-h-8"
        >
          Recusar
        </button>
      </div>
    </section>
  );
}

/** Na política de privacidade: abre a pergunta de novo. */
export function ChangeCookies() {
  return (
    <button type="button" onClick={() => saveConsent(null)} className="font-medium text-marca-escuro underline underline-offset-2">
      Mudar minha escolha de cookies
    </button>
  );
}
