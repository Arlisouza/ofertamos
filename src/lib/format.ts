const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatPrice(value: number): string {
  return brl.format(value);
}

/** Dia e mês no horário de Brasília, ex.: "31/12". */
export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
}

/** Fim da validade do cupom, com a hora quando ele acaba antes do fim do dia: "29/12, 11h59". */
export function formatDeadline(iso: string): string {
  const time = new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
  return time >= "23:00" ? formatDay(iso) : `${formatDay(iso)}, ${time.replace(":", "h")}`;
}

/** Desconto em %, arredondado. Retorna null se não houver preço antigo maior. */
export function discountPercent(price: number | null, oldPrice: number | null): number | null {
  if (price == null || !oldPrice || oldPrice <= price) return null;
  return Math.round(((oldPrice - price) / oldPrice) * 100);
}

/** O anúncio tem opções com preços diferentes: o preço mostrado é o da mais barata. */
export function priceVaries(o: { price: number | null; price_max?: number | null }): boolean {
  return o.price != null && o.price_max != null && o.price_max > o.price;
}

/** Preço digitado por uma pessoa: "1.299" é mil duzentos e noventa e nove. As APIs usam ponto decimal (parsePrice). */
export function parseTypedPrice(value: unknown): number | null {
  const s = String(value ?? "").replace(/[^\d.,]/g, "");
  return parsePrice(/^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s);
}

/** Converte "R$ 1.234,56", "1234.56" ou número em number. */
export function parsePrice(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  let s = value.replace(/[^\d.,]/g, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}
