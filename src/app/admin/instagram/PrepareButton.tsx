"use client";

import { useState } from "react";
import { prepareDayAction } from "./actions";

const DAYS = 7;

/** Prepara a semana um dia por vez, mostrando o andamento. */
export function PrepareButton() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    let created = 0;
    try {
      for (let day = 0; day < DAYS; day++) {
        setText(`Preparando o dia ${day + 1} de ${DAYS}...`);
        const result = await prepareDayAction(day);
        if (!result.ok) {
          setText(result.message);
          return;
        }
        created += result.created;
      }
      setText(created ? `${created} posts novos para revisar.` : "A semana já estava pronta.");
    } catch {
      setText("A conexão caiu no meio. Toque de novo para continuar de onde parou.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-zinc-600" role="status">{text}</span>
      <button onClick={run} disabled={busy} className="rounded-lg bg-marca px-4 py-2 text-sm font-semibold text-white hover:bg-marca-escuro disabled:opacity-60">
        Preparar a semana
      </button>
    </div>
  );
}
