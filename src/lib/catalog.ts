import type { Source } from "./types";

export interface Category {
  slug: string;
  name: string;
  /** Palavras que, no título ou na categoria da loja, levam a oferta para cá. */
  keywords: string[];
}

export const CATEGORIES: Category[] = [
  {
    slug: "celulares",
    name: "Celulares",
    keywords: ["celular", "smartphone", "iphone", "galaxy", "xiaomi", "redmi", "motorola", "moto g"],
  },
  {
    slug: "informatica",
    name: "Informática",
    keywords: ["notebook", "laptop", "monitor", "teclado", "mouse", "ssd", "pendrive", "computador", "impressora", "roteador", "tablet", "ipad"],
  },
  {
    slug: "eletronicos",
    name: "Eletrônicos",
    keywords: ["fone", "headset", "smart tv", "televis", " tv ", "caixa de som", "soundbar", "smartwatch", "relógio inteligente", "carregador", "power bank", "câmera", "eletrônic", "electronic"],
  },
  {
    slug: "games",
    name: "Games",
    keywords: ["playstation", "ps5", "xbox", "nintendo", "switch", "game", "controle", "jogo"],
  },
  {
    slug: "eletrodomesticos",
    name: "Eletrodomésticos",
    keywords: ["geladeira", "fogão", "micro-ondas", "microondas", "lava", "air fryer", "fritadeira", "aspirador", "ventilador", "ar condicionado", "liquidificador", "cafeteira", "eletrodom", "appliance"],
  },
  {
    slug: "casa",
    name: "Casa e Cozinha",
    keywords: ["panela", "cozinha", "cama", "travesseiro", "lençol", "toalha", "decora", "organizador", "móvel", "cadeira", "mesa", "luminária", "casa", "home", "kitchen"],
  },
  {
    slug: "moda",
    name: "Moda",
    keywords: ["camiseta", "camisa", "calça", "vestido", "tênis", "sapato", "bolsa", "mochila", "jaqueta", "moda", "roupa", "fashion", "clothing", "shoes"],
  },
  {
    slug: "beleza",
    name: "Beleza e Saúde",
    keywords: ["perfume", "shampoo", "maquiagem", "creme", "skincare", "protetor solar", "barbeador", "secador", "chapinha", "beleza", "beauty", "saúde", "vitamina", "whey"],
  },
  {
    slug: "esportes",
    name: "Esportes",
    keywords: ["bicicleta", "academia", "halter", "esporte", "corrida", "futebol", "bola", "sports", "fitness"],
  },
  {
    slug: "bebes-brinquedos",
    name: "Bebês e Brinquedos",
    keywords: ["fralda", "bebê", "bebe", "brinquedo", "lego", "boneca", "toy", "baby", "infantil"],
  },
  { slug: "outros", name: "Outros", keywords: [] },
];

export function categorize(title: string, storeCategory?: string | null): string {
  const text = ` ${title} ${storeCategory ?? ""} `.toLowerCase();
  for (const category of CATEGORIES) {
    if (category.keywords.some((k) => text.includes(k))) return category.slug;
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
  if (/(^|\.)mercadoli(vre|bre)\.com|(^|\.)meli\.la$/.test(host)) return "mercadolivre";
  if (/(^|\.)magazineluiza\.com\.br$|(^|\.)magazinevoce\.com\.br$|(^|\.)magalu\.com/.test(host)) return "magalu";
  if (/(^|\.)amazon\.com\.br$|(^|\.)amzn\.to$|(^|\.)a\.co$/.test(host)) return "amazon";
  if (/(^|\.)shopee\.com\.br$|(^|\.)shp\.ee$|s\.shopee\.com\.br$/.test(host)) return "shopee";
  if (/(^|\.)aliexpress\.com$|(^|\.)s\.click\.aliexpress\.com$/.test(host)) return "aliexpress";
  if (/(^|\.)shein\.com$/.test(host)) return "shein";
  return null;
}
