import { isCronAuthorized } from "@/lib/cron-auth";
import { speak, VOICE, VOICES } from "@/lib/instagram/voice";

export const maxDuration = 120;
/** Um reel tem perto de 350 letras. O limite evita gasto por engano. */
const MAX_TEXT = 1500;

/** Grava uma locução. Chamada pelo workflow "Gerar reels", com `{ text, voice? }`. */
export async function POST(request: Request) {
  if (!isCronAuthorized(request)) return new Response("Não autorizado", { status: 401 });
  const { text, voice = VOICE } = await request.json();
  if (typeof text !== "string" || !text.trim() || text.length > MAX_TEXT) return new Response("Texto inválido", { status: 400 });
  if (!VOICES.includes(voice)) return new Response("Voz desconhecida", { status: 400 });
  try {
    return new Response(new Uint8Array(await speak(text, voice)), { headers: { "Content-Type": "audio/wav" } });
  } catch (err) {
    console.error("Locução:", err);
    return new Response(err instanceof Error ? err.message : "A gravação falhou", { status: 502 });
  }
}
