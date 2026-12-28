/**
 * Guias de compra. Regras:
 * - só critérios e fatos conferidos; nunca dizer que testamos um produto;
 * - não comparar produtos do Mercado Livre com concorrentes (cláusula 5.3 dos termos de afiliados);
 * - ao mudar o texto, mudar `updated`. Imposto e regra de voo mudam: conferir na fonte.
 */
export interface Guide {
  slug: string;
  title: string;
  description: string;
  published: string;
  updated: string;
  /** Resposta direta, no topo: é o trecho que buscadores e assistentes costumam citar. */
  answer: string;
  sections: { title: string; text?: string[]; list?: string[] }[];
  sources?: { label: string; url: string }[];
  /** Categoria relacionada, com link no fim do guia. */
  category?: string;
  /** Ofertas do site mostradas no guia. */
  offers?: {
    title: string;
    /** Termo da busca no banco (sintaxe websearch do Postgres). */
    search: string;
    /** O título precisa combinar com `match` e não com `skip` (acessórios e nomes típicos de imitação). */
    match: RegExp;
    skip: RegExp;
    minPrice?: number;
    maxPrice?: number;
  };
}

const ANATEL = {
  label: "Agência Gov: cuidados com equipamentos sem certificação da Anatel",
  url: "https://agenciagov.ebc.com.br/noticias/202411/consumidor-deve-tomar-cuidado-para-nao-adquirir-equipamentos-sem-certificacao",
};

export const GUIDES: Guide[] = [
  {
    slug: "fone-bluetooth-ate-100-reais",
    title: "Fone Bluetooth até R$ 100: como escolher",
    description: "O que olhar em um fone Bluetooth de até R$ 100: formato, bateria, microfone, resistência à água e promessas para desconfiar.",
    published: "2026-12-28",
    updated: "2026-12-28",
    category: "eletronicos",
    answer:
      "Até R$ 100, priorize encaixe confortável, Bluetooth 5.0 ou mais novo, bateria informada por carga (e não só a soma com o estojo) e boas avaliações de quem já comprou. Cancelamento de ruído ativo de qualidade é raro nessa faixa: muitos anúncios usam o termo para falar só do microfone.",
    sections: [
      {
        title: "Escolha primeiro o formato",
        list: [
          "Intra-auricular, com ponta de silicone: isola melhor o barulho e segura mais no treino.",
          "Semi-aberto, sem silicone: incomoda menos quem não gosta de pressão no ouvido, mas deixa entrar som de fora.",
          "Headphone, com arco: costuma ter bateria maior e é confortável para trabalhar, mas ocupa mais espaço.",
        ],
      },
      {
        title: "O que conferir no anúncio",
        list: [
          "Bateria: procure as horas de uso por carga. “30 horas” quase sempre soma as recargas do estojo.",
          "Resistência à água: IPX4 aguenta suor e respingos. Não significa que pode mergulhar.",
          "Microfone: leia avaliações que falem de ligação. É onde os fones baratos mais decepcionam.",
          "Atraso no som: para jogos, procure “modo de baixa latência”. Para vídeo, a maioria dos aplicativos já compensa.",
          "Compatibilidade: Bluetooth funciona com Android e iPhone, mas funções extras podem depender de aplicativo.",
        ],
      },
      {
        title: "Quando desconfiar",
        list: [
          "Fone de marca famosa por uma fração do preço normal: há grande chance de ser imitação.",
          "Cancelamento de ruído “ENC”: é para a sua voz na ligação, não silencia o ambiente para você. O que faz isso é o “ANC”.",
          "Anúncio sem marca, sem modelo e sem avaliações com foto.",
        ],
      },
      {
        title: "Homologação da Anatel",
        text: ["Aparelhos que transmitem por rádio, como os Bluetooth, precisam de aprovação da Anatel para serem vendidos no Brasil. Procure o selo ou o número no produto, no manual ou na descrição do anúncio."],
      },
    ],
    sources: [ANATEL],
    offers: {
      title: "Fones Bluetooth de até R$ 100 em oferta agora",
      search: "fone bluetooth",
      match: /^(?=.*\b(fones?|headphones?|headsets?|earbuds)\b)(?=.*bluetooth)/i,
      skip: /\b(capa|capinha|case|cabo|suporte|adaptador|receptor|transmissor|almofadas?|espumas?|capacete|infantil|caixa de som|pontas?|ponteiras?|bolsa|substitui\w*|reposi\w*)\b|[oó]culos|air ?pods|airs? ?pro|pods ?pro|in ?pods|\bpro ?[4-6]\b|\b(i12|e6s|a6s)\b/i,
      minPrice: 15,
      maxPrice: 100,
    },
  },
  {
    slug: "como-escolher-air-fryer",
    title: "Como escolher uma air fryer: litros, potência e voltagem",
    description: "Quantos litros para cada família, diferença entre cesto e forno, voltagem, limpeza e o que conferir antes de comprar uma air fryer.",
    published: "2026-12-28",
    updated: "2026-12-28",
    category: "eletrodomesticos",
    answer:
      "Como ponto de partida: 3 a 4 litros atendem 1 ou 2 pessoas, 5 a 6 litros atendem 3 ou 4, e acima disso vale olhar modelos tipo forno ou de dois cestos. Antes de pagar, confira a voltagem (127 V ou 220 V), porque a maioria das air fryers não é bivolt.",
    sections: [
      {
        title: "Litros não contam a história toda",
        text: ["O que faz a comida ficar crocante é o ar circular. Por isso conta mais a área do fundo do cesto do que a altura: comida empilhada cozinha, mas não doura. Entre dois modelos com os mesmos litros, o cesto mais largo rende mais."],
      },
      {
        title: "Cesto ou forno?",
        list: [
          "Cesto: esquenta rápido, ocupa menos espaço e é mais simples de limpar.",
          "Forno: tem prateleiras e cabe pizza ou assadeira, mas é maior e tem mais peças para lavar.",
          "Dois cestos: prepara dois pratos ao mesmo tempo. Só compensa se houver espaço na bancada.",
        ],
      },
      {
        title: "O que conferir antes de comprar",
        list: [
          "Voltagem igual à da sua tomada.",
          "Potência: a maioria fica entre 1.200 W e 2.000 W. Evite ligar em extensão ou benjamim.",
          "Medidas do aparelho e espaço livre atrás, para a saída de ar quente.",
          "Cesto removível e antiaderente. Não use esponja de aço, que risca o revestimento.",
          "Selo do Inmetro e assistência técnica no Brasil.",
        ],
      },
      {
        title: "Quanto custa usar",
        text: ["Multiplique a potência em kW pelo tempo em horas e pela tarifa da sua conta de luz. Exemplo: 1.500 W por 20 minutos gastam 0,5 kWh. Com tarifa de R$ 1,00 por kWh, são R$ 0,50 por uso. O gasto real costuma ser menor, porque o aparelho desliga a resistência quando chega à temperatura."],
      },
    ],
    offers: {
      title: "Air fryers em oferta agora",
      search: "\"air fryer\" OR fritadeira",
      match: /air ?fryer|fritadeira/i,
      skip: /\b(formas?|capas?|tapetes?|papel|forros?|grelhas?|acess[oó]rios?|cestos? (em|de) silicone|silicone|term[oô]metros?|suportes?|protetor\w*|pe[cç]as?|bandejas?|pin[cç]a|livro|receitas?|compat[ií]vel|reposi\w*|substitui\w*|\u00f3leo spray|borrifador)\b/i,
      minPrice: 150,
    },
  },
  {
    slug: "como-escolher-power-bank",
    title: "Power bank: quantos mAh você precisa e o que pode no avião",
    description: "Quantas cargas um power bank de 10.000 ou 20.000 mAh dá de verdade, qual potência escolher e as regras da ANAC para levar no avião.",
    published: "2026-12-28",
    updated: "2026-12-28",
    category: "eletronicos",
    answer:
      "Um power bank de 10.000 mAh costuma dar de uma a duas cargas em um celular atual, e um de 20.000 mAh, de duas a quatro. No avião, ele só vai na bagagem de mão: até dois por passageiro, de até 100 Wh cada (cerca de 27.000 mAh).",
    sections: [
      {
        title: "Por que 10.000 mAh não carregam 10.000 mAh",
        text: ["A capacidade anunciada é a da bateria interna, que trabalha perto de 3,7 V. Para sair pela porta USB, a energia é convertida, e parte vira calor. Na prática, conte com 60% a 70% do número anunciado. Procure no anúncio a “capacidade nominal” ou “de saída”, que é a mais honesta."],
      },
      {
        title: "Escolha a potência certa",
        list: [
          "10 W: carga comum, para fones e celulares simples.",
          "20 W a 30 W com USB-C PD: carga rápida para a maioria dos celulares.",
          "45 W ou mais: necessário para muitos notebooks. Confira a potência do seu carregador original.",
        ],
        text: ["A carga só fica rápida se o power bank, o cabo e o celular aceitarem o mesmo padrão."],
      },
      {
        title: "Regras para levar no avião",
        list: [
          "Sempre na bagagem de mão, nunca na despachada.",
          "Até dois por passageiro, de até 100 Wh cada.",
          "Entre 100 Wh e 160 Wh, só com autorização da companhia aérea. Acima de 160 Wh, é proibido.",
          "Guarde embaixo do assento ou no bolsão da poltrona, não no compartimento superior.",
        ],
        text: ["Para saber os Wh: mAh × 3,7 ÷ 1.000. Um modelo de 20.000 mAh tem 74 Wh. As companhias podem ter regras próprias, então confira antes da viagem."],
      },
      {
        title: "Quando desconfiar",
        list: [
          "Capacidade enorme em corpo pequeno e leve: bateria de verdade pesa.",
          "Anúncio de “caixa” ou “case” de power bank: muitas vezes vem sem as baterias.",
          "Produto sem marca ou sem informar Wh e potência de cada porta.",
        ],
      },
    ],
    sources: [
      { label: "Brasilturis: ANAC atualiza regras para power banks em voos (maio de 2026)", url: "https://brasilturis.com.br/2026/05/21/anac-atualiza-regras-para-transporte-de-power-banks-em-voos/" },
    ],
    offers: {
      title: "Power banks em oferta agora",
      search: "\"power bank\" OR powerbank OR \"carregador portatil\"",
      match: /^(?=.*(power ?bank|carregador port[aá]til))(?=.*mah)/i,
      skip: /\b(caixas?|carca[cç]a|diy|capas?|case|cabo usb|lanterna|farol|holofote|fones?|placa|suporte|bolsa|ventilador|aquecedor|solda|partida|bateria de carro|sem bateria|bomba|compressor|infla\w*|calibrador|soprador|aspirador)\b/i,
      minPrice: 25,
    },
  },
  {
    slug: "como-escolher-smartwatch-barato",
    title: "Smartwatch barato vale a pena? O que olhar antes de comprar",
    description: "O que um smartwatch barato faz bem, o que ele não faz, e como conferir tela, bateria, GPS e compatibilidade antes de comprar.",
    published: "2026-12-28",
    updated: "2026-12-28",
    category: "eletronicos",
    answer:
      "Vale a pena para ver notificações, contar passos e acompanhar treinos simples. Não vale se você precisa de medições de saúde confiáveis, de muitos aplicativos ou de pagamento por aproximação, que são raros nos modelos baratos.",
    sections: [
      {
        title: "O que conferir no anúncio",
        list: [
          "Compatibilidade com o seu celular e a versão mínima de Android ou iOS.",
          "GPS próprio ou “GPS conectado”: o segundo depende de levar o celular junto.",
          "Tela: AMOLED tem preto mais profundo e costuma ser melhor de ler no sol do que as telas simples.",
          "Bateria em dias de uso típico, e não em modo de espera.",
          "Resistência à água: IP67 ou IP68 aguentam chuva e suor. Para nadar, procure 5 ATM.",
          "Nome do aplicativo: veja a nota dele na loja de aplicativos antes de comprar o relógio.",
        ],
      },
      {
        title: "Medições de saúde: use só como referência",
        text: ["Batimentos e oxigenação em relógios baratos servem para acompanhar tendências, não para diagnóstico. Desconfie de relógio que promete medir glicose sem furar o dedo: não confie nessa medida para decidir tratamento e fale com seu médico."],
      },
      {
        title: "Quando desconfiar",
        list: [
          "Relógio “original” muito parecido com o de uma marca famosa e com preço dez vezes menor.",
          "Anúncio que promete todas as funções dos modelos caros.",
          "Falta de manual em português e de informação sobre garantia.",
        ],
      },
      {
        title: "Homologação da Anatel",
        text: ["Aparelhos que transmitem por rádio, como os Bluetooth, precisam de aprovação da Anatel para serem vendidos no Brasil. Procure o selo ou o número no produto, no manual ou na descrição do anúncio."],
      },
    ],
    sources: [ANATEL],
    offers: {
      title: "Smartwatches em oferta agora",
      search: "smartwatch OR \"relógio inteligente\"",
      match: /smart ?watch|rel[oó]gio inteligente/i,
      skip: /^\s*(\d+\s*(p[cç]s|pe[cç]as|un)?\s*)?(kit\s+)?(pulseiras?|pel[ií]culas?|carregador|cabo|capa|case|suporte|base|protetor|correia)\b|\b(pulseira para|acess[oó]rios?|compat[ií]vel com (apple|garmin|samsung)|pel[ií]culas?)\b|glicose|glicemia|\becg\b|press[aã]o arterial|\b(s\d+|gt) ?(ultra|pro)|s[eé]rie ?\d|microwear|apple/i,
      minPrice: 60,
      maxPrice: 400,
    },
  },
  {
    slug: "imposto-compra-internacional",
    title: "Imposto em compra internacional: quanto você paga em 2026",
    description: "Compras até US$ 50 têm imposto de importação zero em sites do Remessa Conforme, mas pagam ICMS. Veja as regras e um exemplo de conta.",
    published: "2026-12-28",
    updated: "2026-12-28",
    answer:
      "Em sites do programa Remessa Conforme, compras de até US$ 50 têm imposto de importação zero e pagam só o ICMS do seu estado, de 17% a 20%. Acima de US$ 50, o imposto de importação é de 60%, com desconto de US$ 30 no valor do imposto, mais o ICMS.",
    sections: [
      {
        title: "As regras hoje",
        list: [
          "Até US$ 50, em site participante: imposto de importação 0% e ICMS de 17% a 20%.",
          "De US$ 50 a US$ 3.000, em site participante: 60% de imposto, menos US$ 30, mais ICMS.",
          "Site fora do programa: 60% sem desconto, mais ICMS, em qualquer valor.",
        ],
        text: ["O limite de US$ 50 soma produto, frete e seguro. A alíquota zero vale desde 12 de maio de 2026, para compras de pessoa física."],
      },
      {
        title: "Exemplo de conta",
        text: ["Compra de R$ 100 em site participante, abaixo de US$ 50, com ICMS de 17%: o ICMS é calculado “por dentro”, então são R$ 100 ÷ 0,83 = R$ 120,48. Você paga R$ 20,48 de imposto."],
      },
      {
        title: "Como não ter surpresa",
        list: [
          "Veja o total na tela de pagamento: os sites participantes cobram os impostos ali, antes do envio.",
          "Confira se o produto sai do Brasil. Nesse caso não há imposto de importação para você pagar.",
          "Some o frete: ele conta para o limite de US$ 50.",
        ],
      },
      {
        title: "As regras podem mudar",
        text: ["O governo pode alterar as alíquotas. Este texto foi conferido em 28 de dezembro de 2026. Antes de uma compra maior, veja a página da Receita Federal."],
      },
    ],
    sources: [
      { label: "Receita Federal: Programa Remessa Conforme", url: "https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/manuais/remessas-postal-e-expressa/programa-remessa-conforme-o-que-e-como-funciona" },
      { label: "Forbes Brasil: como ficam as compras internacionais (setembro de 2026)", url: "https://forbes.com.br/forbes-money/2026/09/taxa-das-blusinhas-veja-como-ficam-as-compras-internacionais/" },
    ],
  },
  {
    slug: "como-saber-se-o-desconto-e-real",
    title: "Como saber se o desconto é real antes de comprar",
    description: "Passo a passo para conferir se uma promoção vale mesmo: preço final, histórico, vendedor, avaliações e seus direitos na compra online.",
    published: "2026-12-28",
    updated: "2026-12-28",
    answer:
      "Ignore a porcentagem e compare o preço final, com frete, com o de outras lojas para o mesmo modelo. O preço “de” é informado pelo vendedor e pode nunca ter sido cobrado. Se o valor final não for menor do que o normal, não há desconto.",
    sections: [
      {
        title: "Confira em cinco passos",
        list: [
          "Copie o nome e o modelo exatos e procure o mesmo produto em outras lojas.",
          "Compare o total com frete, e não só o preço do anúncio.",
          "Veja o histórico em um site comparador de preços, quando houver.",
          "Olhe a nota do vendedor e leia as avaliações com foto, principalmente as ruins.",
          "Teste o cupom no carrinho antes de decidir: muitos têm valor mínimo ou limite de uso.",
        ],
      },
      {
        title: "Sinais de alerta",
        list: [
          "Preço muito abaixo de todos os outros, em produto de marca.",
          "Vendedor que pede para pagar fora do site ou aplicativo da loja.",
          "Link que leva a um endereço diferente do site oficial.",
        ],
      },
      {
        title: "Seus direitos na compra pela internet",
        list: [
          "Arrependimento: você pode desistir em até 7 dias depois de receber, sem explicar o motivo (artigo 49 do Código de Defesa do Consumidor).",
          "Garantia legal: 90 dias para reclamar de defeito em produto durável e 30 dias em não durável (artigo 26).",
        ],
        text: ["Em compras de vendedores de fora do país, pode ser mais difícil exigir esses direitos. Use a proteção ao comprador da própria loja e fique atento ao prazo para abrir disputa."],
      },
      {
        title: "E os descontos que aparecem no Ofertamos?",
        text: ["O preço atual e o desconto vêm da loja. Quando ela informa só a porcentagem, o preço anterior é uma conta nossa a partir dela. Não temos como garantir que o preço anterior foi praticado. Por isso, faça essa conferência antes de comprar."],
      },
    ],
    sources: [
      { label: "Idec: direitos de quem compra pela internet", url: "https://idec.org.br/consultas/dicas-e-direitos/os-direitos-dos-consumidores-que-realizam-compras-pela-internet" },
      { label: "Jus: garantia legal e direito de arrependimento", url: "https://jus.com.br/artigos/104322/garantia-legal-e-direito-de-arrependimento" },
    ],
  },
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
