import { COUPONS_CHECKED_AT } from "@/lib/cupons";
import { formatDay, formatPrice } from "@/lib/format";
import { THEMES, type Idea, type ThemeId } from "./ideas";
import type { PostOffer } from "./types";

// Link de afiliado é publicidade (Conar): o aviso vem na primeira linha, antes do "mais".
const AD = "Publicidade | ";

/** Com espaço comum: o que o Intl põe depois de "R$" é outro caractere, que ninguém digita ao editar. */
const brl = (value: number) => formatPrice(value).replaceAll("\u00a0", " ");

/** O preço é conferido de novo na hora de publicar, por isso a data é a do dia do post. */
const seen = (when: Date, many = false) =>
  many
    ? `Preços vistos em ${formatDay(when.toISOString())}, podem mudar.`
    : `Preço visto em ${formatDay(when.toISOString())}, pode mudar.`;

export function dealCaption(idea: Idea, offer: PostOffer, when: Date, showOld = false): string {
  const old = showOld && offer.old_price ? ` A loja informa que antes custava ${brl(offer.old_price)}.` : "";
  return `${AD}${idea.hook}

${brl(offer.price)} na Shopee.${old} ${seen(when)}

O link está no perfil. ${idea.ask}

#achadinhos #${THEMES[idea.theme].tag} #ofertas`;
}

export function listCaption(theme: ThemeId, offers: PostOffer[], cap: number, when: Date): string {
  const list = offers.map((o, i) => `${i + 1}. ${shortTitle(o.title)}, ${brl(o.price)}`).join("\n");
  return `${AD}${THEMES[theme].hook} ${offers.length} achados até R$ ${cap}.

${list}

À venda na Shopee. ${seen(when, true)} Links no perfil.

Qual você levaria?

#achadinhos #${THEMES[theme].tag} #ofertas`;
}

export function versusCaption(a: PostOffer, b: PostOffer, when: Date): string {
  return `${AD}Só pode levar um. Qual?

A: ${shortTitle(a.title)}, ${brl(a.price)}
B: ${shortTitle(b.title)}, ${brl(b.price)}

À venda na Shopee. ${seen(when, true)} Links no perfil.

Comente A ou B.

#achadinhos #ofertas`;
}

export function couponsCaption(): string {
  return `${AD}Antes de fechar o carrinho, dê uma olhada na lista de cupons.

Está em ofertamos.com.br/cupons, com as condições de cada um. Conferida em ${COUPONS_CHECKED_AT.slice(0, 5)}. O link está no perfil.

Salve para lembrar na próxima compra.

#cupom #ofertas #economizar`;
}

/** Começo do título do anúncio, sem cortar palavra no meio nem terminar em "de" ou "para". */
export function shortTitle(title: string, max = 42): string {
  let out = "";
  for (const word of title.replace(/\s+/g, " ").trim().split(" ")) {
    if (`${out} ${word}`.trim().length > max) break;
    out = `${out} ${word}`.trim();
  }
  const trimmed = out.replace(/(\s+(de|da|do|para|com|em|e|a|o|p\/|c\/|\W+))+$/i, "").replace(/[\s,;:|/-]+$/, "");
  return trimmed || title.slice(0, max);
}

/** Quebra o título em até 3 linhas para a arte, quando não há frase pronta. */
export function titleLines(title: string): string {
  const lines = [""];
  for (const word of shortTitle(title, 36).split(" ")) {
    const line = `${lines.at(-1)} ${word}`.trim();
    if (line.length <= 14 || !lines.at(-1)) lines[lines.length - 1] = line;
    else if (lines.length < 3) lines.push(word);
    else break;
  }
  return lines.join("\n");
}

/** Preço redondo acima do mais caro da lista, para a frase "até R$ X" ser verdade. */
export function roundCap(prices: number[]): number {
  const top = Math.max(...prices);
  const step = top <= 100 ? 10 : 50;
  return Math.ceil(top / step) * step;
}

/** Troca um preço na legenda sem mexer no resto, que pode ter sido editado à mão. */
export function replacePrice(caption: string, from: number, to: number): string {
  return caption.replaceAll("\u00a0", " ").replaceAll(brl(from), brl(to));
}

/** Acerta a data do "preço visto em" quando o post muda de dia. */
export function replaceDay(caption: string, to: Date): string {
  return caption.replace(/(vistos? em )\d{2}\/\d{2}/g, `$1${formatDay(to.toISOString())}`);
}

/** Troca o "até R$ X" das listas quando o preço mais alto muda de faixa. */
export function replaceCap(text: string, from: number, to: number): string {
  return text.replace(new RegExp(`(até R\\$ )${from}(?![\\d,])`, "g"), `$1${to}`);
}

const UNITS = "zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove".split(" ");
const TENS = "vinte trinta quarenta cinquenta sessenta setenta oitenta noventa".split(" ");
const HUNDREDS = "cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos".split(" ");

/** Número por extenso, de 0 a 999.999. */
export function inWords(n: number): string {
  if (n < 20) return UNITS[n];
  if (n < 100) return TENS[Math.floor(n / 10) - 2] + (n % 10 ? ` e ${UNITS[n % 10]}` : "");
  if (n === 100) return "cem";
  if (n < 1000) return HUNDREDS[Math.floor(n / 100) - 1] + (n % 100 ? ` e ${inWords(n % 100)}` : "");
  const thousands = Math.floor(n / 1000);
  const rest = n % 1000;
  const joint = rest === 0 ? "" : rest < 100 || rest % 100 === 0 ? " e " : " ";
  return `${thousands === 1 ? "mil" : `${inWords(thousands)} mil`}${joint}${rest ? inWords(rest) : ""}`;
}

/** Preço do jeito que se fala: "dezesseis e noventa e nove", "treze reais e noventa", "trinta reais". */
export function spokenPrice(price: number): string {
  const total = Math.round(price * 100);
  const [reais, cents] = [Math.floor(total / 100), total % 100];
  const money = `${inWords(reais)} ${reais === 1 ? "real" : "reais"}`;
  if (cents === 0) return money;
  // "Dezesseis e cinco" confundiria: com poucos centavos, fala por inteiro.
  if (cents < 10) return `${money} e ${inWords(cents)} ${cents === 1 ? "centavo" : "centavos"}`;
  // "Treze e noventa" soa como "três e noventa": de onze a quinze, "reais" separa as duas partes.
  return `${inWords(reais).endsWith("ze") ? money : inWords(reais)} e ${inWords(cents)}`;
}
