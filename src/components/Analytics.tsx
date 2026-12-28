"use client";

import { GoogleAnalytics } from "@next/third-parties/google";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { onConsentChange, readConsent, saveConsent } from "@/lib/consent";
import { SITE } from "@/lib/site";

/**
 * Google Analytics, só depois do "Aceitar" (pedido do Arli, 28/12/2026), e o aviso que faz a pergunta.
 * Fica de fora do painel /admin e quando NEXT_PUBLIC_GA_ID está vazio.
 */
export function Analytics() {
  const pathname = usePathname();
  // No servidor vale "nao": nem aviso nem medição no HTML inicial.
  const consent = useSyncExternalStore(onConsentChange, readConsent, () => "nao" as const);
  const on = Boolean(SITE.gaId) && consent === "sim";

  // Quem aceitou e depois recusou: desliga a medição sem precisar recarregar.
  useEffect(() => {
    if (SITE.gaId) (window as unknown as Record<string, unknown>)[`ga-disable-${SITE.gaId}`] = !on;
  }, [on]);

  if (!SITE.gaId || pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return (
    <>
      {on ? <GoogleAnalytics gaId={SITE.gaId} /> : null}
      {consent === null ? <CookieNotice /> : null}
    </>
  );
}

function CookieNotice() {
  const btn = "flex-1 rounded-lg px-4 py-2.5 text-sm font-bold sm:flex-none sm:px-6";
  return (
    <section
      aria-label="Aviso de cookies"
      data-aviso-cookies
      className="fixed inset-x-3 bottom-3 z-30 mx-auto max-w-3xl rounded-2xl border border-zinc-200 bg-white p-3 shadow-xl sm:flex sm:items-center sm:gap-4 sm:p-4"
    >
      <p className="text-sm text-zinc-700">
        Podemos usar cookies do Google Analytics para saber quais páginas ajudam mais?{" "}
        <Link href="/privacidade" className="font-medium text-marca-escuro underline underline-offset-2">Saiba mais</Link>
      </p>
      <div className="mt-2.5 flex shrink-0 gap-2 sm:mt-0">
        <button type="button" onClick={() => saveConsent("nao")} className={`${btn} border border-zinc-300 text-zinc-800 hover:border-zinc-500`}>
          Recusar
        </button>
        <button type="button" onClick={() => saveConsent("sim")} className={`${btn} border border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-700`}>
          Aceitar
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
