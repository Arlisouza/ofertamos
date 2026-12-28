/** Escolha da pessoa sobre os cookies do Google Analytics e do Pixel da Meta. Fica só no aparelho dela. */
export type Consent = "sim" | "nao";

// Nome novo desde o Pixel da Meta (28/12/2026): quem tinha aceitado só o Google Analytics responde de novo.
const KEY = "ofertamos-cookies-2";
const OLD_KEY = "ofertamos-cookies";
const EVENT = "ofertamos-cookies";

/** null = ainda não escolheu. */
export function readConsent(): Consent | null {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "sim" || v === "nao") return v;
    return localStorage.getItem(OLD_KEY) === "nao" ? "nao" : null; // quem já recusou não é perguntado de novo
  } catch {
    return "nao"; // navegador que bloqueia o armazenamento: não mede nem fica perguntando
  }
}

export function saveConsent(value: Consent | null): void {
  try {
    if (value) localStorage.setItem(KEY, value);
    else {
      localStorage.removeItem(KEY);
      localStorage.removeItem(OLD_KEY);
    }
  } catch {
    // sem armazenamento, a escolha vale só como "não"
  }
  if (value === "nao") {
    // Apaga os cookies já criados pelo Analytics (_ga e _ga_*) e pela Meta (_fbp e _fbc), no site e no domínio.
    for (const name of document.cookie.split("; ").map((c) => c.split("=")[0])) {
      if (!/^_(ga|fbp$|fbc$)/.test(name)) continue;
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
