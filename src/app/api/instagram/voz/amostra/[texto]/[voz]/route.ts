import { speak, VOICES, type Voice } from "@/lib/instagram/voice";

/** Amostras para escolher a voz. Textos fixos e cada gravação feita uma vez só, então ninguém gasta por aqui. */
const TEXTS: Record<string, string> = {
  reel: "Três achados pra consertar tudo em casa, tudo até sessenta reais! Móvel pra montar? Essa ferramenta poupa a sua mão, por cinquenta e nove reais. Será que cabe? Meça antes de comprar, com a trena: treze reais e noventa. Tudo no ofertamos ponto com ponto br. Qual você levaria?",
  explica:
    "Cansou de pular de loja em loja atrás de promoção? O Ofertamos junta ofertas de várias lojas em um só lugar. Funciona assim: você busca o que quer, ou escolhe uma categoria. Cada oferta já mostra o preço, o desconto e a loja que vende. Gostou? Toque no botão e compre direto no site da loja. A gente não vende nada: pagamento, entrega e garantia são com a loja. Ainda tem cupom de desconto, e usar o site é de graça. Salve este vídeo e procure sua oferta no ofertamos ponto com ponto br.",
};
const made = new Map<string, Promise<Buffer>>();

export async function GET(_: Request, { params }: { params: Promise<{ texto: string; voz: string }> }) {
  const { texto, voz } = await params;
  const text = Object.hasOwn(TEXTS, texto) ? TEXTS[texto] : null;
  if (!text || !VOICES.includes(voz as Voice)) return new Response("Não encontrado", { status: 404 });
  const key = `${texto}/${voz}`;
  if (!made.has(key)) made.set(key, speak(text, voz as Voice));
  try {
    const audio = await made.get(key)!;
    return new Response(new Uint8Array(audio), { headers: { "Content-Type": "audio/wav", "Cache-Control": "public, max-age=86400, s-maxage=86400" } });
  } catch (err) {
    made.delete(key);
    console.error("Amostra de voz:", err);
    return new Response("A gravação falhou", { status: 502 });
  }
}
