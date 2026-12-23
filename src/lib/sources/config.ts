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
    /**
     * Cada palavra traz até `perKeyword` produtos mais vendidos com desconto, de hora em hora.
     * Lista ampla para cobrir todas as categorias do site (Arli pediu "todos os produtos possíveis").
     */
    keywords: [
      // Celulares e acessórios
      "capa celular", "película celular", "carregador turbo", "cabo usb c", "power bank", "suporte celular carro", "fone bluetooth", "fone de ouvido", "smartwatch", "pulseira inteligente",
      // Eletrônicos e informática
      "caixa de som bluetooth", "microfone", "webcam", "teclado mecânico", "mouse sem fio", "mouse gamer", "headset gamer", "controle gamer", "ssd", "pendrive", "cartão de memória", "hub usb", "câmera de segurança", "lâmpada inteligente", "projetor", "tablet", "drone", "ring light", "tripé",
      // Casa e cozinha
      "organizador", "utensílios de cozinha", "faca de cozinha", "panela", "garrafa térmica", "pote hermético", "luminária led", "fita led", "luz noturna", "cortina de luz", "decoração casa", "tapete", "capa de almofada", "jardim", "ferramentas", "chave de fenda", "jogo de chaves", "trena", "mini furadeira",
      // Eletrodomésticos portáteis
      "mini processador", "mixer", "umidificador", "aspirador portátil", "ventilador portátil", "balança digital", "seladora",
      // Beleza e saúde
      "maquiagem", "pincel maquiagem", "skincare", "sérum facial", "cílios postiços", "unhas", "secador de cabelo", "escova alisadora", "aparador de pelos", "barbeador", "massageador",
      // Moda
      "relógio masculino", "relógio feminino", "brinco", "colar", "pulseira", "anel", "bolsa feminina", "mochila", "carteira masculina", "óculos de sol", "boné", "meia",
      // Esportes e lazer
      "academia", "elástico exercício", "garrafa academia", "bicicleta acessórios", "camping", "pesca",
      // Bebês, brinquedos e pets
      "brinquedo educativo", "blocos de montar", "pelúcia", "quebra-cabeça", "carrinho controle remoto", "bebê", "pet", "brinquedo para gato", "coleira",
      // Carro e moto
      "acessórios carro", "aspirador automotivo", "câmera veicular", "moto acessórios",
      // Papelaria e presentes
      "papelaria", "caneta", "presente",
    ],
    perKeyword: 50,
    minDiscount: 10,
  },
  awin: {
    /** Máximo de produtos lidos por feed (feeds podem ter centenas de milhares). */
    maxPerFeed: 2000,
    minDiscount: 10,
  },
  /** Ofertas automáticas que somem da loja por este tempo são desativadas. */
  staleAfterHours: 48,
};
