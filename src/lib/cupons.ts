import { TEMU } from "./temu";

/** Cupom geral de uma loja parceira, tirado do painel de afiliado (os cupons por produto ficam nas ofertas). */
export interface Coupon {
  id: string;
  /** Loja, mostrada só em texto pequeno, sem logotipo (Arli, 27/12/2026). */
  store: string;
  title: string;
  conditions: string;
  /** Sem código = o desconto é resgatado na página da loja. */
  code?: string;
  url: string;
  cta: string;
  validity: string;
}

/** Data da última conferência nos painéis. Atualize junto com a lista. */
export const COUPONS_CHECKED_AT = "27/12/2026";

export const COUPONS: Coupon[] = [
  {
    id: "temu-30",
    store: "Temu",
    title: "30% de desconto na primeira compra pelo aplicativo",
    conditions:
      "Pedidos acima de R$ 100, desconto máximo de R$ 120. Use o código em até 1 hora depois de baixar o aplicativo pela primeira vez. Quem reinstala após 14 dias ou mais ganha 10% acima de R$ 50, até R$ 50.",
    code: TEMU.code,
    url: TEMU.url,
    cta: "Usar na Temu",
    validity: "A loja não informa data de término",
  },
  {
    id: "temu-300",
    store: "Temu",
    title: "Pacote de cupons de R$ 300",
    conditions:
      "Para quem baixa o aplicativo pela primeira vez ou reinstala após 14 dias ou mais. Entre pelo botão para receber. Não soma com o desconto de 30% no mesmo pedido.",
    code: TEMU.code,
    url: TEMU.url,
    cta: "Pegar pacote na Temu",
    validity: "A loja não informa data de término",
  },
  {
    id: "shein-50",
    store: "Shein",
    title: "Cupom de 50% de desconto para novos usuários",
    conditions: "Só para novos usuários da loja. Entre pelo botão e confira o valor mínimo e o limite do desconto na página da loja.",
    url: "https://onelink.shein.com/65/6clmmkzxl6a9",
    cta: "Pegar cupom na Shein",
    validity: "A loja não informa data de término",
  },
  {
    id: "shopee-dia",
    store: "Shopee",
    title: "Cupons do dia: descontos e cashback",
    conditions:
      "Entre na sua conta e toque em “Eu quero” no cupom. Cada um tem valor mínimo próprio e quantidade limitada, então pode aparecer como esgotado.",
    url: "https://s.shopee.com.br/115bOxpt1P",
    cta: "Ver cupons na Shopee",
    validity: "Mudam com frequência, até esgotar",
  },
];
