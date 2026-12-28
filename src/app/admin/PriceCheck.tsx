import { STORE_NAMES } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { listToCheck, PRICE_VALID_DAYS } from "@/lib/offers";
import { isDemoMode } from "@/lib/supabase";
import { connection } from "next/server";
import { confirmPriceAction, setActiveAction } from "./actions";

/**
 * Conferência à mão das lojas sem API (Shein, Temu, TikTok Shop e outras). A Shein proíbe robô, então quem abre a página do
 * produto e olha o preço é sempre uma pessoa.
 */
export async function PriceCheck() {
  await connection();
  if (isDemoMode || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const rows = await listToCheck();
  if (rows.length === 0) return null;
  const oldLinks = rows.filter((o) => o.oldLink).length;
  const late = rows.filter((o) => o.days >= PRICE_VALID_DAYS).length;
  const btn = "rounded border px-2 py-2 text-xs font-semibold hover:bg-zinc-50";
  return (
    <details open={late > 0 || oldLinks > 0} className="mb-4 rounded-xl border border-zinc-200 bg-white p-4">
      <summary className="cursor-pointer font-semibold">
        Conferir preços à mão: {late > 0 ? `${late} vencidos de ${rows.length}` : `${rows.length} em dia`}
      </summary>
      <p className="mt-2 text-sm text-zinc-600">
        Abra o produto e veja o preço. Se for o mesmo, toque em Confirmar. Se mudou, digite o novo antes. Depois de{" "}
        {PRICE_VALID_DAYS} dias sem conferir, o anúncio continua no ar, mas sem o preço.
      </p>
      {oldLinks > 0 ? (
        <p className="mt-2 text-sm font-semibold text-red-700">
          Link do TikTok Shop vale até 100 dias. Nos marcados com &quot;trocar link&quot;, copie um link novo no app do
          TikTok, publique a oferta de novo e pause a antiga.
        </p>
      ) : null}
      <ul className="mt-3 divide-y divide-zinc-100">
        {rows.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
            <a href={o.product_url ?? o.affiliate_url} target="_blank" rel="noreferrer" className="min-w-40 flex-1 truncate font-medium text-marca-escuro underline">
              {o.title}
            </a>
            <span className={`text-xs ${o.days >= PRICE_VALID_DAYS ? "font-semibold text-red-700" : "text-zinc-600"}`}>
              {o.source === "awin" ? o.store_name : STORE_NAMES[o.source]}, há {o.days === 1 ? "1 dia" : `${o.days} dias`}
            </span>
            {o.oldLink ? <span className="text-xs font-semibold text-red-700">trocar link</span> : null}
            <form action={confirmPriceAction.bind(null, o.id)} className="flex gap-1">
              <input
                name="price"
                inputMode="decimal"
                aria-label={`Preço novo de ${o.title}`}
                placeholder={o.price == null ? "Preço" : formatPrice(o.price)}
                className="w-28 rounded border border-zinc-300 px-2 py-2 text-base sm:text-sm"
              />
              <button className={btn}>Confirmar</button>
            </form>
            <form action={setActiveAction.bind(null, o.id, false)}>
              <button className={btn}>Pausar</button>
            </form>
          </li>
        ))}
      </ul>
    </details>
  );
}
