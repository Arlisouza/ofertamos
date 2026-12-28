"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** Código do cupom com botão de copiar. */
export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 py-1 pl-3 pr-1">
      <strong className="select-all break-all">{code}</strong>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            setFailed(true); // sem permissão para copiar: o código continua selecionável
          }
        }}
        className="flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold text-marca-escuro hover:bg-zinc-100"
      >
        {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
        <span aria-live="polite">{copied ? "Copiado" : failed ? "Segure o código" : "Copiar"}</span>
      </button>
    </div>
  );
}
