/** Texto sem acento e em minúsculas, para comparar. */
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const singular = (w: string) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w);

/** Palavras da busca com 3+ letras, sem acento, cortando plural simples ("fones" -> "fone"). */
export function searchTerms(keyword: string): string[] {
  return fold(keyword)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3)
    .map(singular);
}

/** O título tem todas as palavras buscadas? */
export function matchesAll(title: string, term: string): boolean {
  const text = fold(title);
  return searchTerms(term).every((t) => text.includes(t));
}

/** Palavras que não dizem qual é o produto. */
const VAGUE = new Set([
  "para", "com", "sem", "dos", "das", "uma", "por", "kit", "jogo", "conjunto", "mini", "novo", "nova",
  "original", "barato", "barata", "promocao", "oferta", "melhor",
]);

/**
 * A palavra que diz o que é o produto, com acento: em português ela costuma vir primeiro
 * ("capa iphone 17 azul" -> "capa"). null quando a busca já é só essa palavra.
 */
export function mainWord(term: string): string | null {
  const words = term.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3);
  const main = words.find((w) => !VAGUE.has(fold(w)));
  return main && main !== term ? main : null;
}
