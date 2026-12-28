"use client";

import { useSyncExternalStore } from "react";

const MINUTE = 60_000;
const subscribe = (onChange: () => void) => {
  const t = setInterval(onChange, MINUTE);
  return () => clearInterval(t);
};
const idle = () => () => {};

/** Hora atual, por minuto. null no servidor e no HTML em cache. Desligado, não cria relógio. */
export function useNow(enabled: boolean): number | null {
  return useSyncExternalStore(
    enabled ? subscribe : idle,
    () => (enabled ? Math.floor(Date.now() / MINUTE) * MINUTE : null),
    () => null,
  );
}
