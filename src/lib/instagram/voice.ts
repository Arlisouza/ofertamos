/**
 * Locução dos vídeos: voz brasileira do Google Cloud Text-to-Speech.
 * No Cloud Run o acesso é o da própria conta de serviço, sem chave para guardar.
 */
const TOKEN = "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token";
const SPEECH = "https://texttospeech.googleapis.com/v1/text:synthesize";
const LOCALE = "pt-BR";

/** Vozes femininas "Chirp 3: HD", as mais naturais do serviço. */
export const VOICES = ["Aoede", "Kore", "Leda", "Sulafat", "Zephyr", "Achernar", "Despina", "Vindemiatrix"] as const;
export type Voice = (typeof VOICES)[number];
export const VOICE: Voice = "Aoede";

/** Grava `text` e devolve um WAV de 24 kHz. */
export async function speak(text: string, voice: Voice = VOICE): Promise<Buffer> {
  const auth = await fetch(TOKEN, { headers: { "Metadata-Flavor": "Google" }, cache: "no-store", signal: AbortSignal.timeout(5_000) });
  if (!auth.ok) throw new Error(`O Google não deu acesso à voz (${auth.status}).`);
  const { access_token } = (await auth.json()) as { access_token: string };
  const res = await fetch(SPEECH, {
    method: "POST",
    headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode: LOCALE, name: `${LOCALE}-Chirp3-HD-${voice}` },
      audioConfig: { audioEncoding: "LINEAR16", sampleRateHertz: 24_000 },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`A voz do Google respondeu ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const { audioContent } = (await res.json()) as { audioContent: string };
  return Buffer.from(audioContent, "base64");
}
