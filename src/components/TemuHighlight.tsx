import { CTA_CLASS } from "@/lib/store-label";
import { TEMU } from "@/lib/temu";
import { Ticket } from "lucide-react";

/**
 * Destaque da Temu com o link de afiliado, em faixa baixa para não tomar a tela (Arli, 27/12/2026).
 * Regras do programa: o destino do link e a relação de afiliado precisam ficar claros,
 * e o link vai direto para a Temu, sem redirecionamento nosso.
 */
export function TemuHighlight() {
  return (
    <section className="mb-8 md:mb-10 rounded-2xl border border-zinc-200 bg-white px-4 py-3 shadow-sm">
      <p className="text-[11px] text-zinc-500">Publicidade, link de afiliado</p>
      <h2 className="flex items-center gap-1.5 font-extrabold leading-tight md:text-lg">
        <Ticket className="hidden h-5 w-5 shrink-0 text-marca sm:block" aria-hidden />
        R$&nbsp;300 em cupons na Temu
      </h2>
      <div className="mt-0.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-zinc-600 md:text-sm">
            Para quem baixa o app pela primeira vez ou volta depois de 14 dias. Valem as regras da Temu.
          </p>
          <p className="mt-1 text-xs md:text-sm">
            Código: <strong className="select-all">{TEMU.code}</strong>
          </p>
        </div>
        <a
          href={TEMU.url}
          target="_blank"
          rel="sponsored nofollow noopener"
          className={`shrink-0 rounded-lg px-4 py-3 text-center text-sm font-semibold ${CTA_CLASS}`}
        >
          Pegar na Temu
        </a>
      </div>
    </section>
  );
}
