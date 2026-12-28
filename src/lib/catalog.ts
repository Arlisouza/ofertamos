import { fold } from "./terms";
import type { Source } from "./types";

export interface Category {
  slug: string;
  name: string;
  /** Texto da página da categoria e do resultado na busca do Google (até uns 155 caracteres). */
  intro: string;
  /** Palavras que levam a oferta para cá, sem acento, como expressão regular. O plural em "s" é aceito. */
  keywords: string[];
}

export const CATEGORIES: Category[] = [
  {
    slug: "celulares",
    name: "Celulares",
    intro: "Ofertas de celulares, capas, películas, carregadores e suportes. Confira o modelo exato do seu aparelho antes de comprar.",
    keywords: ["celular", "smartphone", "telefone", "iphone", "galaxy [asz]\\d+\\w*", "samsung galaxy", "xiaomi", "redmi", "poco", "motorola", "moto [ge]\\d*", "realme", "pelicula", "capinha", "pau de selfie", "bastao de selfie", "magsafe", "vidro temperado", "chip de celular"],
  },
  {
    slug: "informatica",
    name: "Informática",
    intro: "Ofertas de notebooks, monitores, teclados, mouses, SSDs, tablets e roteadores. Compare as especificações e a voltagem na loja.",
    keywords: ["notebook", "laptop", "monitor(?! (cardiac|de (pressao|bebe)))", "teclado", "keycaps?", "teclas", "mouse", "mouse ?pad", "ssd", "hd externo", "pen ?drive", "unidade flash", "cartao (de )?memoria", "micro ?sd", "computador", "pc gamer", "impressora", "roteador(?! bit)", "tablet", "ipad", "redmi pad\\w*", "xiaomi pad", "hub", "usb hub", "placa (mae|de video)", "processador (intel|amd|ryzen)", "memoria ram", "webcam", "ventoinha", "gabinete", "estabilizador", "nobreak"],
  },
  {
    slug: "eletronicos",
    name: "Eletrônicos",
    intro: "Ofertas de fones, caixas de som, smartwatches, power banks, câmeras e TVs, com preço e desconto de várias lojas.",
    keywords: ["fone", "headset", "headphone", "earphone", "earbuds?", "in ?ear", "smart ?tv", "televisao", "televisor", "tv \\d+", "tv box", "caixa de som", "caixinha de som", "alto falante", "soundbar", "subwoofer", "smart ?watch", "relogio inteligente", "pulseira inteligente", "galaxy watch", "carregador", "power ?bank", "camera", "filmadora", "drone", "microfone", "projetor", "radio", "gopro", "tripe", "ring light", "anel de luz", "gimbal", "cabo (usb|hdmi|tipo c|de dados|de carregamento|carregador|de audio)", "adaptador", "fonte de alimentacao", "amplificador", "walkie talkie", "controle remoto (compativel|universal|para|p/? )[^,]*\\b(tv|samsung|lg)", "interruptor inteligente", "tomada inteligente", "lente"],
  },
  {
    slug: "games",
    name: "Games",
    intro: "Ofertas de consoles, controles, jogos e acessórios para PlayStation, Xbox, Nintendo e PC. Veja a compatibilidade na loja.",
    keywords: ["playstation", "ps[2345]", "xbox", "nintendo", "video ?game", "game ?pad", "joystick", "controle (gamer|sem fio|bluetooth|de videogame|mancer|para (pc|jogos?|videogame))", "console(?! (central|de carro))", "game ?boy", "gamer", "jogos? para (pc|ps\\d)"],
  },
  {
    slug: "eletrodomesticos",
    name: "Eletrodomésticos",
    intro: "Ofertas de air fryers, aspiradores, ventiladores, cafeteiras e outros aparelhos. Confira a voltagem, 127 V ou 220 V, antes de comprar.",
    keywords: ["geladeira", "frigobar", "freezer(?! ,)", "fogao", "cooktop", "micro ?ondas", "forno", "lava ?(loucas?|roupas?|e seca)", "lavadora", "secadora de roupa", "air ?fryer", "fritadeira", "aspirador", "ventilador", "climatizador", "ar condicionado", "umidificador", "purificador", "liquidificador", "batedeira", "mixer", "mini processador", "processador de alimentos", "picador eletrico", "cafeteira", "espumador", "chaleira eletrica", "sanduicheira", "grill", "torradeira", "ferro de passar", "passadeira a vapor", "maquina de costura", "seladora", "aquecedor", "panela eletrica"],
  },
  {
    slug: "casa",
    name: "Casa e Cozinha",
    intro: "Ofertas de panelas, roupa de cama, organizadores, luminárias, móveis e utilidades. Veja as medidas na loja antes de comprar.",
    keywords: ["panela", "frigideira", "cozinha", "cama", "colcha", "edredom", "cobertor", "travesseiro", "fronha", "lencol", "toalha", "almofada", "decoracao", "decorativ[ao]", "organizador", "movel", "cadeira", "mesa", "banqueta", "sofa", "estante", "prateleira", "luminaria", "lampada", "abajur", "luz noturna", "fita (de )?led", "cortina", "pisca pisca", "tapete", "papel de parede", "casa", "garrafa termica", "garrafa", "copo", "caneca", "xicara", "talher", "faqueiro", "faca", "tabua", "pote", "marmita", "lancheira", "escorredor", "ralador", "espatula", "forma", "assadeira", "balanca de cozinha", "vaso", "planta", "jardim", "mangueira", "torneira", "chuveiro", "banheiro", "varal", "cabide", "espelho", "quadro", "relogio de parede", "vela", "adesivo de parede", "porta (guardanapo|tempero|papel|retrato|toalha|joias?)", "utensilio", "capa de sofa", "cesto", "lixeira", "rodo", "vassoura", "mop"],
  },
  {
    slug: "moda",
    name: "Moda",
    intro: "Ofertas de roupas, calçados, bolsas e mochilas. Confira a tabela de medidas do vendedor, porque os tamanhos variam.",
    keywords: ["camiseta", "camisa", "blusa", "moletom", "calca", "bermuda", "short", "saia", "vestido", "macacao", "jaqueta", "casaco", "sueter", "pijama", "lingerie", "sutia", "calcinha", "cueca", "meias?", "tenis", "sapatos?", "sapatenis", "sandalia", "chinelo", "bota", "chuteira", "salto alto", "cadarco", "bolsa", "mochila", "pochete", "carteira", "necessaire", "mala", "cinto", "bone", "chapeu", "gorro", "luva", "cachecol", "oculos( de sol)?", "relogio (masculino|feminino|de quartzo|de pulso|digital|esportivo|analogico|automatico)", "relogio", "brinco", "colar", "pulseira", "anel(?! de luz)", "alianca", "corrente (de )?(prata|ouro|aco)", "joia", "moda", "roupa", "biquini", "maio", "legging"],
  },
  {
    slug: "beleza",
    name: "Beleza e Saúde",
    intro: "Ofertas de perfumes, maquiagem, cabelo e cuidados com a pele. Verifique o vendedor e a validade antes de comprar.",
    keywords: ["perfume", "shampoo", "condicionador", "maquiagem", "batom", "gloss", "brilho labial", "base liquida", "corretivo", "blush", "rimel", "mascara de cilios", "cilios", "delineador", "sobrancelha", "sombra", "pincel (de )?(maquiagem|corretivo)", "pincel", "esmalte", "unhas?", "gel redutor", "creme", "serum", "hidratante", "skincare", "protetor solar", "barbeador", "aparador", "maquina de (cortar cabelo|barbear|acabamento)", "depilador", "secador( de cabelo)?", "chapinha", "escova (secadora|alisadora|modeladora|de cabelo|rotativa)", "modelador de cachos", "prancha", "cabelo", "peruca", "beleza", "saude", "vitamina", "suplemento", "massageador", "termometro", "nebulizador", "oximetro", "medidor de pressao", "lentes? de contato", "escova de dentes?", "joelheira ortopedica"],
  },
  {
    slug: "esportes",
    name: "Esportes",
    intro: "Ofertas para treino, corrida, bicicleta, futebol e academia em casa, com preço e desconto de várias lojas.",
    keywords: ["bicicleta", "bike", "ciclismo", "academia", "halter", "anilha", "kettlebell", "esportes?", "esportiv[ao]", "corrida", "futebol", "bola de", "basquete", "volei", "natacao", "yoga", "pilates", "fitness", "treino", "faixas? elasticas?", "elastico (de|para) exercicio", "corda de pular", "joelheira", "luva de (boxe|academia|goleiro)", "camping", "barraca", "pesca", "anzol", "molinete", "trilha", "skate", "patins", "creatina", "whey", "capacete"],
  },
  {
    slug: "bebes-brinquedos",
    name: "Bebês e Brinquedos",
    intro: "Ofertas de fraldas, brinquedos e itens para bebês. Confira a idade indicada e o selo do Inmetro nos brinquedos.",
    keywords: ["fralda", "bebe", "chupeta", "mamadeira", "carrinho de (bebe|controle remoto|brinquedo)", "carrinho drift", "carro de controle remoto", "brinquedo", "lego", "boneca", "boneco", "pelucia", "quebra ?cabeca", "blocos de montar", "jogo de (tabuleiro|cartas)", "baralho", "fidget", "slime", "massinha", "infantil", "helicoptero de controle"],
  },
  { slug: "outros", name: "Outros", intro: "Ofertas variadas que não entram nas outras categorias.", keywords: [] },
];

const MATCHERS = CATEGORIES.flatMap((c) =>
  c.keywords.map((k) => ({ slug: c.slug, regex: new RegExp(`(?<![a-z0-9])(?:${k})s?(?![a-z0-9])`) })),
);

/** Assuntos sem categoria própria: ficam em "outros" em vez de cair em uma errada. */
const NO_CATEGORY =
  /(?<![a-z0-9])(brocas?|serras?|parafusadeiras?|furadeiras?|chaves? (de fenda|combinadas?|soquetes?|catraca|allen|philips)|soquetes?|alicates?|multimetros?|retificas?|soldas?|ferramentas?|fita metrica|trenas?|caes|cao|cachorros?|gatos?|pets?|racao|aquarios?|automotiv[ao]s?|motocicletas?|motos?|carros?|veicular|para brisas?)(?![a-z0-9])/;

/**
 * Categoria pelo título. Em português o nome do produto vem primeiro, então vale a palavra que
 * aparece antes: "Mochila para notebook" é Moda e "Suporte para celular" é Celulares.
 * A categoria informada pela loja só decide quando o título não diz nada.
 */
export function categorize(title: string, storeCategory?: string | null): string {
  for (const raw of [title, storeCategory ?? ""]) {
    // "Jogo de panelas" é um conjunto, e "com controle remoto" é um detalhe: nenhum dos dois é de games.
    const text = fold(raw)
      .replace(/[^a-z0-9,/]+/g, " ")
      .replace(/(?<![a-z0-9])jogos? de (?!tabuleiro|cartas|videogame)/g, "")
      .replace(/ com controle remoto/g, "");
    let best: { slug: string; at: number; size: number } | null = null;
    for (const { slug, regex } of MATCHERS) {
      const m = regex.exec(text);
      if (m && (!best || m.index < best.at || (m.index === best.at && m[0].length > best.size))) {
        best = { slug, at: m.index, size: m[0].length };
      }
    }
    const none = NO_CATEGORY.exec(text);
    if (none && (!best || none.index < best.at)) return "outros";
    if (best) return best.slug;
  }
  return "outros";
}

export function getCategory(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export const STORE_NAMES: Record<Exclude<Source, "awin">, string> = {
  shopee: "Shopee",
  aliexpress: "AliExpress",
  amazon: "Amazon",
  mercadolivre: "Mercado Livre",
  magalu: "Magalu",
  shein: "Shein",
  temu: "Temu",
};

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Descobre a loja a partir do link colado no painel. */
export function detectSource(url: string): Exclude<Source, "awin"> | null {
  const host = (() => {
    try {
      return new URL(url).hostname.toLowerCase();
    } catch {
      return "";
    }
  })();
  if (/(^|\.)mercadoli(vre|bre)\.com(\.[a-z]{2})?$|(^|\.)meli\.la$/.test(host)) return "mercadolivre";
  if (/(^|\.)magazineluiza\.com\.br$|(^|\.)magazinevoce\.com\.br$|(^|\.)magalu\.com(\.br)?$/.test(host)) return "magalu";
  if (/(^|\.)amazon\.com\.br$|(^|\.)amzn\.to$|(^|\.)a\.co$/.test(host)) return "amazon";
  if (/(^|\.)shopee\.com\.br$|(^|\.)shp\.ee$|s\.shopee\.com\.br$/.test(host)) return "shopee";
  if (/(^|\.)aliexpress\.com$|(^|\.)s\.click\.aliexpress\.com$/.test(host)) return "aliexpress";
  if (/(^|\.)temu\.com$/.test(host)) return "temu";
  if (/(^|\.)shein\.com$/.test(host)) return "shein";
  return null;
}
