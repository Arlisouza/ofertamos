/** Intercala as listas: o 1º de cada uma, depois o 2º de cada uma, e assim por diante. */
export function interleave<T>(lists: T[][]): T[] {
  const out: T[] = [];
  const longest = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < longest; i++) {
    for (const list of lists) if (i < list.length) out.push(list[i]);
  }
  return out;
}

/**
 * Intercala as listas sem deixar uma loja predominar (Arli, 27/12/2026): nenhuma passa da soma
 * das outras em mais de um item. Quando só uma loja tem ofertas, devolve as dela.
 */
export function balance<T>(lists: T[][], limit: number): T[] {
  const counts = lists.map((l) => l.length);
  const total = counts.reduce((a, b) => a + b, 0);
  const biggest = Math.max(0, ...counts);
  const others = total - biggest;
  const capped = others === 0 ? lists : lists.map((l) => l.slice(0, others + 1));
  return interleave(capped).slice(0, limit);
}
