import { CTA_CLASS } from "@/lib/store-label";
import { TEMU } from "@/lib/temu";
import { Ticket } from "lucide-react";

/**
 * Destaque da Temu com o link de afiliado (Arli, 27/12/2026).
 * Regras do programa: o destino do link e a relação de afiliado precisam ficar claros,
 * e o link vai direto para a Temu, sem redirecionamento nosso.
 */
export function TemuHighlight() {
  return (
    <section className="mb-10 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm md:p-7">
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Temu · Publicidade, link de afiliado</p>
          <h2 className="mt-1 flex items-center gap-2 text-xl font-extrabold md:text-2xl">
            <Ticket className="h-6 w-6 shrink-0 text-marca" aria-hidden />
            Pacote de cupons de R$&nbsp;300 na Temu
          </h2>
          <p className="mt-1 text-zinc-600">
            Para quem baixa o aplicativo da Temu pela primeira vez ou reinstala. Valem as regras da Temu.
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center">
          <p className="rounded-lg border border-dashed border-zinc-300 px-4 py-3 text-center text-sm">
            Código: <strong className="select-all text-base">{TEMU.code}</strong>
          </p>
          <a
            href={TEMU.url}
            target="_blank"
            rel="sponsored nofollow noopener"
            className={`rounded-lg px-5 py-3 text-center font-semibold ${CTA_CLASS}`}
          >
            Pegar cupons na Temu
          </a>
        </div>
      </div>
    </section>
  );
}
