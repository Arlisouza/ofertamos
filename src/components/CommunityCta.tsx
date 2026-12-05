import { MessageCircle, Send } from "lucide-react";
import { SITE } from "@/lib/site";

/** Convite para os grupos. Os links vêm de NEXT_PUBLIC_TELEGRAM_URL e NEXT_PUBLIC_WHATSAPP_URL. */
export function CommunityCta() {
  const btn =
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-5 py-3 font-semibold transition";
  return (
    <section className="mb-10 overflow-hidden rounded-2xl bg-marca text-white">
      <div className="flex flex-col items-start gap-5 p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <div>
          <h2 className="text-2xl font-extrabold">Receba as melhores ofertas primeiro</h2>
          <p className="mt-1 text-white/85">
            Entre no nosso grupo e receba as promoções assim que elas aparecem. É grátis e você sai
            quando quiser.
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          {SITE.telegramUrl ? (
            <a href={SITE.telegramUrl} target="_blank" rel="noopener" className={`${btn} bg-white text-marca hover:bg-white/90`}>
              <Send className="h-5 w-5" aria-hidden /> Telegram
            </a>
          ) : (
            <span className={`${btn} cursor-default bg-white/20 text-white/80`}>
              <Send className="h-5 w-5" aria-hidden /> Telegram (em breve)
            </span>
          )}
          {SITE.whatsappUrl ? (
            <a href={SITE.whatsappUrl} target="_blank" rel="noopener" className={`${btn} bg-destaque text-zinc-900 hover:brightness-95`}>
              <MessageCircle className="h-5 w-5" aria-hidden /> WhatsApp
            </a>
          ) : (
            <span className={`${btn} cursor-default bg-white/20 text-white/80`}>
              <MessageCircle className="h-5 w-5" aria-hidden /> WhatsApp (em breve)
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
