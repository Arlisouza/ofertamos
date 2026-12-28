"use client";

import "./globals.css";

/** Falha no próprio topo do site: esta página substitui tudo, por isso traz o próprio html. */
export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-dvh flex-col items-center justify-center bg-zinc-100 px-4 text-center text-zinc-900">
        <title>Ofertamos</title>
        <h1 className="text-2xl font-bold">O Ofertamos não abriu</h1>
        <p className="mt-2 text-zinc-600">O problema é nosso e costuma passar em instantes.</p>
        <button type="button" onClick={() => retry()} className="mt-6 rounded-lg bg-destaque px-6 py-3 font-bold">
          Tentar de novo
        </button>
      </body>
    </html>
  );
}
