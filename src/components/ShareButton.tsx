"use client";

import { Check, Share2 } from "lucide-react";
import { useState } from "react";
import { SITE } from "@/lib/site";

/** Abre o compartilhar do celular (WhatsApp e outros). Onde ele não existe, copia o link. */
export function ShareButton({ title, path }: { title: string; path: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const url = new URL(path, SITE.url).href;

  async function share() {
    if (navigator.share) {
      // Fechar a janela sem escolher ninguém também cai aqui, e não é erro.
      await navigator.share({ title, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
      setTimeout(() => setStatus("idle"), 2500);
    } catch {
      setStatus("failed");
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className="flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-2 text-sm font-semibold text-zinc-800 hover:border-marca active:bg-zinc-100"
    >
      {status === "copied" ? <Check className="h-4 w-4" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
      <span aria-live="polite">
        {status === "copied" ? "Link copiado" : status === "failed" ? "Copie o endereço da página" : "Compartilhar"}
      </span>
    </button>
  );
}
