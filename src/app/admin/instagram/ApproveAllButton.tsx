"use client";

import { useState, useTransition } from "react";
import { approveAllAction } from "./actions";

/** Aprova tudo o que está pronto. Pede confirmação, porque os posts saem sozinhos no horário. */
export function ApproveAllButton({ count }: { count: number }) {
  const [asking, setAsking] = useState(false);
  const [text, setText] = useState("");
  const [busy, start] = useTransition();

  const approve = () =>
    start(async () => {
      try {
        setText((await approveAllAction()).message);
      } catch {
        setText("A conexão caiu. Atualize a página para ver o que foi aprovado.");
      }
      setAsking(false);
    });

  if (count === 0) return text ? <span className="text-sm text-zinc-600" role="status">{text}</span> : null;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-sm text-zinc-600" role="status">
        {asking ? (count === 1 ? "Aprovar 1 post? Ele sai no horário marcado." : `Aprovar ${count} posts? Cada um sai no horário marcado.`) : text}
      </span>
      <button
        onClick={asking ? approve : () => setAsking(true)}
        disabled={busy}
        className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        {busy ? "Aprovando..." : asking ? "Sim, aprovar" : `Aprovar todos (${count})`}
      </button>
      {asking && !busy ? (
        <button onClick={() => setAsking(false)} className="text-sm text-zinc-600 hover:underline">
          Cancelar
        </button>
      ) : null}
    </div>
  );
}
