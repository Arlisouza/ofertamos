import { readConsent } from "@/lib/consent";
import { SITE } from "@/lib/site";

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
  disablePushState: boolean;
};
type PixelWindow = Window & { fbq?: Fbq; _fbq?: Fbq };

/** Carrega o Pixel da Meta uma vez. Só pode ser chamado depois do "Aceitar". */
export function loadPixel(id: string): void {
  const w = window as PixelWindow;
  if (w.fbq) {
    w.fbq("consent", "grant");
    return;
  }
  const fbq = ((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  }) as Fbq;
  fbq.queue = [];
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  // As páginas são contadas pelo site: a contagem automática seguiria medindo depois do "Recusar" e no /admin.
  fbq.disablePushState = true;
  w.fbq = fbq;
  w._fbq ??= fbq;
  // Sem coleta automática de textos de botões e formulários da página.
  fbq("set", "autoConfig", false, id);
  fbq("init", id);
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.append(script);
}

export function stopPixel(): void {
  (window as PixelWindow).fbq?.("consent", "revoke");
}

/** Envia um evento só com o "Aceitar" em vigor. */
export function trackPixel(kind: "track" | "trackCustom", name: string, data?: Record<string, unknown>): void {
  if (!SITE.metaPixelId || readConsent() !== "sim") return;
  (window as PixelWindow).fbq?.(kind, name, data);
}
