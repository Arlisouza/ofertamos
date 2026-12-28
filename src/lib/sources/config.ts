/**
 * O que a sincronização automática busca na Shopee e no AliExpress.
 * Lista ampla para cobrir todas as categorias do site (Arli pediu "todos os produtos possíveis").
 * Edite as palavras para mudar o tipo de oferta que aparece no site.
 */
const KEYWORDS = [
  // Celulares e acessórios
  "capa celular", "película celular", "carregador turbo", "cabo usb c", "power bank", "suporte celular carro", "fone bluetooth", "fone de ouvido", "smartwatch", "pulseira inteligente",
  // Eletrônicos e informática
  "caixa de som bluetooth", "microfone", "webcam", "teclado mecânico", "mouse sem fio", "mouse gamer", "headset gamer", "controle gamer", "ssd", "pendrive", "cartão de memória", "hub usb", "câmera de segurança", "lâmpada inteligente", "projetor", "tablet", "drone", "ring light", "tripé",
  // Casa e cozinha
  "organizador", "utensílios de cozinha", "faca de cozinha", "panela", "garrafa térmica", "pote hermético", "luminária led", "fita led", "luz noturna", "cortina de luz", "decoração casa", "tapete", "capa de almofada", "jardim", "ferramentas", "chave de fenda", "jogo de chaves", "trena", "mini furadeira",
  // Eletrodomésticos portáteis
  "air fryer", "mini processador", "mixer", "umidificador", "aspirador portátil", "ventilador portátil", "balança digital", "seladora",
  // Beleza e saúde
  "maquiagem", "pincel maquiagem", "skincare", "sérum facial", "cílios postiços", "unhas", "secador de cabelo", "escova alisadora", "aparador de pelos", "barbeador", "massageador",
  // Moda
  "relógio masculino", "relógio feminino", "brinco", "colar", "pulseira", "anel", "bolsa feminina", "mochila", "carteira masculina", "óculos de sol", "tênis", "boné", "meia",
  // Esportes e lazer
  "academia", "elástico exercício", "garrafa academia", "bicicleta acessórios", "camping", "pesca",
  // Bebês, brinquedos e pets
  "brinquedo educativo", "blocos de montar", "pelúcia", "quebra-cabeça", "carrinho controle remoto", "bebê", "pet", "brinquedo para gato", "coleira",
  // Carro e moto
  "acessórios carro", "aspirador automotivo", "câmera veicular", "moto acessórios",
  // Papelaria e presentes
  "papelaria", "caneta", "presente",
];

/**
 * Pedaço da sincronização. As palavras são divididas em `parts` chamadas (cada chamada tem
 * 5 minutos no servidor), e cada rodada lê uma página mais funda do catálogo das lojas.
 */
export interface SyncSlice {
  /** De 0 até parts - 1. */
  part: number;
  parts: number;
  /** Número da execução; escolhe quais páginas do catálogo ler. */
  round: number;
}

export function keywordsOf({ part, parts }: SyncSlice): string[] {
  return KEYWORDS.filter((_, i) => i % parts === part);
}

/**
 * `rounds` é em quantas rodadas o catálogo dá a volta. O GitHub roda umas 5 vezes por dia, então
 * 5 rodadas cabem com folga em `staleAfterHours`; aumentar um exige rever o outro.
 */
export const SYNC_CONFIG = {
  shopee: {
    /** Páginas de 50 produtos lidas por palavra em cada rodada. */
    pagesPerRound: 2,
    rounds: 5,
    /** Só traz produtos com pelo menos este % de desconto. 0 = sem limite (Arli, 27/12/2026). */
    minDiscount: 0,
  },
  aliexpress: {
    rounds: 5,
    minDiscount: 0,
  },
  /** Conferência do país de envio (seção "Já no Brasil"). */
  origin: {
    /** Tempo de cada chamada; o servidor corta em 5 minutos. */
    budgetMs: 240_000,
    /** Procura primeiro entre produtos com entrega rápida, que têm mais chance de estar no Brasil. */
    deliveryDays: 7,
    /** Produto confirmado no Brasil é conferido de novo depois destes dias, porque o estoque muda. */
    recheckBrazilDays: 3,
    /** E os demais, depois destes. */
    recheckOthersDays: 14,
  },
  /** Loja oficial da Magalu na Shopee. */
  shopeeMagalu: {
    /** Páginas de 50 produtos lidas em cada rodada. */
    pagesPerRound: 40,
    rounds: 5,
    budgetMs: 200_000,
  },
  /** Lista diária da Shopee (seção "Fabricado no Brasil"). */
  shopeeFeed: {
    /** Tempo para buscar links de afiliado de produtos novos; os que faltarem ficam para a próxima vez. */
    budgetMs: 200_000,
    /** Preço lido pela API há menos tempo que isto é mais novo que o da lista e não é trocado. */
    keepApiPriceHours: 24,
  },
  awin: {
    /** Máximo de produtos lidos por feed (feeds podem ter centenas de milhares). */
    maxPerFeed: 20_000,
    minDiscount: 0,
  },
  /** Ofertas automáticas que somem da loja por este tempo são desativadas. */
  staleAfterHours: 48,
};
