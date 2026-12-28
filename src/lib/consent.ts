/** Escolha da pessoa sobre os cookies de medição do Google Analytics. Fica só no aparelho dela. */
export type Consent = "sim" | "nao";

const KEY = "ofertamos-cookies";
const EVENT = "ofertamos-cookies";

/** null = ainda não escolheu. */
export function readConsent(): Consent | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "sim" || v === "nao" ? v : null;
  } catch {
    return "nao"; // navegador que bloqueia o armazenamento: não mede nem fica perguntando
  }
}

export function saveConsent(value: Consent | null): void {
  try {
    if (value) localStorage.setItem(KEY, value);
    else localStorage.removeItem(KEY);
  } catch {
    // sem armazenamento, a escolha vale só como "não"
  }
  if (value === "nao") {
    // Apaga os cookies que o Analytics já tinha criado (_ga e _ga_*), no site e no domínio.
    for (const name of document.cookie.split("; ").map((c) => c.split("=")[0])) {
      if (!name.startsWith("_ga")) continue;
      document.cookie = `${name}=; Max-Age=0; path=/`;
      document.cookie = `${name}=; Max-Age=0; path=/; domain=.${location.hostname.replace(/^www\./, "")}`;
    }
  }
  window.dispatchEvent(new Event(EVENT));
}

export function onConsentChange(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}
