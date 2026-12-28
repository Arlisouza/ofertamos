/** Texto sem acento e em minúsculas, para comparar. */
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Plural simples em português: "fones" -> "fone", "celulares" -> "celular", "cartoes" -> "cartao". */
const singular = (w: string) => {
  if (w.length <= 4 || !w.endsWith("s")) return w;
  if (w.endsWith("oes")) return `${w.slice(0, -3)}ao`;
  return /[rz]es$/.test(w) ? w.slice(0, -2) : w.slice(0, -1);
};

/** Palavras de ligação: não ajudam a achar o produto. */
const STOP = new Set(["de", "da", "do", "das", "dos", "em", "no", "na", "nos", "nas", "um", "uma", "ou", "os", "as", "ao", "com", "sem", "para", "pra", "por", "que"]);

const words = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(Boolean).map(singular);

/** Palavras da busca que dizem algo, sem acento e no singular. Números ("iphone 17") e siglas ("tv") contam. */
export function searchTerms(keyword: string): string[] {
  return words(keyword).filter((w) => (w.length >= 2 || /\d/.test(w)) && !STOP.has(w));
}

/** Texto do título para comparar: como veio e com as palavras no singular. */
function indexOfTitle(title: string) {
  const list = words(title);
  return { list, set: new Set(list), text: `${fold(title)} ${list.join(" ")}` };
}

/** Palavra curta só vale inteira: "tv" não está em "festividade". */
const has = (t: ReturnType<typeof indexOfTitle>, term: string) =>
  term.length <= 3 ? t.set.has(term) : t.text.includes(term);

/** O título tem todas as palavras buscadas? */
export function matchesAll(title: string, term: string): boolean {
  const t = indexOfTitle(title);
  return searchTerms(term).every((w) => has(t, w));
}

/** No começo do título, indicam um acessório ou peça, e não o produto procurado. */
const ACCESSORY = new Set([
  "capa", "capinha", "case", "pelicula", "suporte", "forma", "forro", "tapete", "adesivo", "cabo", "refil", "peca", "pulseira", "grelha",
  "papel", "protetor", "estojo", "acessorio", "adaptador", "carregador", "bateria", "reposicao", "organizador", "espeto", "lamina",
  "filtro", "cesto", "botao", "bolsa", "tampa", "caixa", "cabide", "ima", "base", "cinta", "bandeja", "almofada", "copo", "termometro", "fonte", "tomada",
]);

/**
 * Quanto o título combina com a busca. 0 = não tem nenhuma das palavras.
 * Sobe quem tem todas as palavras, juntas e no começo; desce acessório de quem procurou o produto
 * ("forma para air fryer" fica depois da air fryer).
 */
export function relevance(title: string, term: string): number {
  const terms = searchTerms(term);
  if (terms.length === 0) return 1;
  const t = indexOfTitle(title);
  const hits = terms.filter((w) => has(t, w)).length;
  if (hits === 0) return 0;
  let score = 50 + hits * 10;
  if (hits === terms.length) score += 20;
  const phrase = terms.join(" ");
  // Sem as palavras de ligação, "caixa de som" também é uma frase.
  if (t.list.filter((w) => !STOP.has(w)).join(" ").includes(phrase)) score += 15;
  const at = t.list.findIndex((w) => w.includes(terms[0]));
  if (at >= 0 && at <= 1) score += 12;
  else if (at >= 0 && at <= 3) score += 6;
  if (t.list.slice(0, at > 0 ? Math.min(at, 6) : 3).some((w) => ACCESSORY.has(w) && !terms.includes(w))) score -= 25;
  if (at > 0 && t.list.slice(Math.max(0, at - 3), at).some((w) => w === "para" || w === "p" || w === "compativel")) score -= 15;
  return Math.max(1, score);
}

/** Palavras que não dizem qual é o produto. */
const VAGUE = new Set([
  "para", "com", "sem", "dos", "das", "uma", "por", "kit", "jogo", "conjunto", "mini", "novo", "nova",
  "original", "barato", "barata", "promocao", "oferta", "melhor", "peca", "pecas", "pcs", "unidade", "unidades", "par", "pares",
]);

/** Nomes de duas ou mais palavras, em que uma sozinha é outra coisa ("air" de air fryer). */
const COMPOUND =
  /(?<![\p{L}\p{N}])(air ?fryer|power ?bank|ar[- ]condicionado|micro[- ]?ondas|caixas? de som|smart ?tv|ring light|fones? de ouvido|m[aá]quina de \p{L}+|guarda[- ]\p{L}+|porta[- ]\p{L}+)(?![\p{L}\p{N}])/iu;

/**
 * A palavra que diz o que é o produto, com acento: em português ela costuma vir primeiro
 * ("capa iphone 17 azul" -> "capa"). null quando a busca já é só essa palavra.
 */
export function mainWord(term: string): string | null {
  const list = term.split(/[^\p{L}\p{N}]+/u).filter((w) => /^(tv|pc)$/i.test(w) || (w.length >= 3 && !/^\d/.test(w)));
  const first = list.find((w) => !VAGUE.has(fold(w)));
  const compound = term.match(COMPOUND)?.[1];
  // Só vale se o nome composto for o produto, e não um detalhe no fim ("capa para fone de ouvido").
  const main = compound && first && compound.toLowerCase().startsWith(first.toLowerCase()) ? compound : first;
  return main && main !== term ? main : null;
}
