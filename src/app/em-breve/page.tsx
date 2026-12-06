import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Em breve",
  description: "Estamos preparando algo muito especial para quem quer economizar.",
};

/** Tela de espera: cobre cabeçalho e rodapé enquanto o site não é lançado (EM_BREVE=1). */
export default function EmBrevePage() {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-auto bg-white px-6 text-center">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-marca" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2 bg-destaque" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/marca/ofertamos-logo-slogan.svg"
        alt="Ofertamos: sempre o melhor"
        className="w-full max-w-md"
      />
      <p className="mt-10 inline-block rounded-full bg-destaque px-5 py-1.5 text-sm font-bold uppercase tracking-wider text-neutral-900">
        Em breve
      </p>
      <h1 className="mt-5 max-w-2xl text-2xl font-extrabold leading-tight text-neutral-900 sm:text-4xl">
        Estamos preparando algo <span className="text-marca">muito especial</span> para quem quer
        economizar.
      </h1>
      <p className="mt-4 max-w-xl text-base text-neutral-600 sm:text-lg">
        As melhores ofertas e cupons das maiores lojas do Brasil, reunidos em um só lugar.
      </p>
    </div>
  );
}
