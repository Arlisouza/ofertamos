"use client";

import { useTransition } from "react";
import { setActiveAction, setFeaturedAction } from "./actions";

export function OfferRowActions({ id, active, featured }: { id: string; active: boolean; featured: boolean }) {
  const [pending, start] = useTransition();
  const btn = "rounded border px-2 py-1 text-xs hover:bg-zinc-50 disabled:opacity-50";
  return (
    <div className="flex gap-1">
      <button className={btn} disabled={pending} onClick={() => start(() => setFeaturedAction(id, !featured))}>
        {featured ? "Tirar destaque" : "Destacar"}
      </button>
      <button className={btn} disabled={pending} onClick={() => start(() => setActiveAction(id, !active))}>
        {active ? "Pausar" : "Reativar"}
      </button>
    </div>
  );
}
