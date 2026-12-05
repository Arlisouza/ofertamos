/**
 * O que a sincronização automática busca em cada loja.
 * Edite as palavras-chave para mudar o tipo de oferta que aparece no site.
 */
export const SYNC_CONFIG = {
  shopee: {
    keywords: [
      "fone bluetooth",
      "smartwatch",
      "air fryer",
      "organizador",
      "maquiagem",
      "tênis",
      "carregador",
      "panela",
    ],
    perKeyword: 20,
    /** Só traz produtos com pelo menos este % de desconto. */
    minDiscount: 15,
  },
  aliexpress: {
    keywords: ["smartwatch", "fone bluetooth", "acessórios celular", "ferramentas", "led"],
    perKeyword: 20,
    minDiscount: 20,
  },
  awin: {
    /** Máximo de produtos lidos por feed (feeds podem ter centenas de milhares). */
    maxPerFeed: 2000,
    minDiscount: 10,
  },
  /** Ofertas automáticas que somem da loja por este tempo são desativadas. */
  staleAfterHours: 48,
};
