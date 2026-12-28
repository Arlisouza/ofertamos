import { fold } from "./terms";
import type { Source } from "./types";

export interface Category {
  slug: string;
  name: string;
  /** Texto da página da categoria e do resultado na busca do Google (até uns 155 caracteres). */
  intro: string;
  /** Palavras que levam a oferta para cá, sem acento, como expressão regular. O plural em "s" é aceito. */
  keywords: string[];
  /** Palavras gerais ("casa", "academia"): só decidem quando nenhum nome de produto aparece no título. */
  weak?: string[];
}

export const CATEGORIES: Category[] = [
  {
    slug: "celulares",
    name: "Celulares",
    intro: "Ofertas de celulares, capas, películas, carregadores e suportes. Confira o modelo exato do seu aparelho antes de comprar.",
    keywords: ["case (de|para|capinha)", "capa[^,]{0,60}(capinha|iphone|samsung)", "celular", "smartphone", "telefone", "iphone", "galaxy [asz]\\d+\\w*", "samsung galaxy", "redmi", "poco", "motorola", "moto [ge]\\d*", "realme", "pelicula", "capinha", "pau de selfie", "bastao de selfie", "magsafe", "vidro temperado", "chip de celular", "kit (camera|lente)[^,]*pelicula", "cell phone cooler", "(cooler|ventilador)[^,]{0,12} (celular|telefone)", "xiaomi (redmi|poco|mi|1\\d)( \\w+)?"],
  },
  {
    slug: "informatica",
    name: "Informática",
    intro: "Ofertas de notebooks, monitores, teclados, mouses, SSDs, tablets e roteadores. Compare as especificações e a voltagem na loja.",
    keywords: ["case para (ssd|hd)", "meia para mouse", "fita[^,]{0,25}mouse", "notebook", "laptop", "monitor(?! (cardiac|de (pressao|bebe)))", "teclado", "keycaps?", "teclas", "mouse", "mouse ?pad", "ssd", "hd externo", "cartao (de )?memoria", "micro ?sd", "computador", "pc gamer", "impressora", "roteador(?! bit)", "tablet", "ipad", "redmi pad\\w*", "xiaomi pad", "hub", "usb hub", "placa (mae|de video)", "processador (intel|amd|ryzen)", "memoria ram", "webcam", "ventoinha", "gabinete", "estabilizador", "nobreak", "pen ?drive", "unidade flash", "flash (drive|dirve)", "memory stick", "rato (sem fios?|gamer|optico)", "raspberry pi", "arduino", "esp32\\w*", "placa de (desenvolvimento|captura)", "filamento", "leitor de cartao"],
  },
  {
    slug: "eletronicos",
    name: "Eletrônicos",
    intro: "Ofertas de fones, caixas de som, smartwatches, power banks, câmeras e TVs, com preço e desconto de várias lojas.",
    keywords: ["banco de (energia|potencia)", "guitarra", "pedal de efeito", "processador (de )?(multi|efeitos)", "bateria 18650", "fone", "headset", "headphone", "earphone", "earbuds?", "in ?ear", "smart ?tv", "televisao", "televisor", "tv \\d+", "tv box", "caixa de som", "caixinha de som", "alto falante", "soundbar", "subwoofer", "smart ?watch", "relogio inteligente", "pulseira inteligente", "galaxy watch", "carregador", "power ?bank", "camera", "filmadora", "drone", "microfone", "projetor", "radio", "gopro", "tripe", "ring light", "anel de luz", "gimbal", "adaptador", "fonte de alimentacao", "amplificador", "walkie talkie", "controle remoto (compativel|universal|para|p/? )[^,]*\\b(tv|samsung|lg)", "interruptor inteligente", "tomada inteligente", "lente", "cabos? (\\w+ ){0,3}(usb|hdmi|tipo c|de dados|de carregamento|de carga|carregador|de audio|lightning|turbo)"],
  },
  {
    slug: "games",
    name: "Games",
    intro: "Ofertas de consoles, controles, jogos e acessórios para PlayStation, Xbox, Nintendo e PC. Veja a compatibilidade na loja.",
    keywords: ["playstation", "ps[2345]", "xbox", "nintendo", "video ?game", "game ?pad", "joystick", "controle (gamer|sem fio|bluetooth|de videogame|mancer|para (pc|jogos?|videogame))", "console(?! (central|de carro|de mixagem|de audio))", "game ?boy", "jogos? para (pc|ps\\d)", "8bitdo"],
    weak: ["gamer"],
  },
  {
    slug: "eletrodomesticos",
    name: "Eletrodomésticos",
    intro: "Ofertas de air fryers, aspiradores, ventiladores, cafeteiras e outros aparelhos. Confira a voltagem, 127 V ou 220 V, antes de comprar.",
    keywords: ["maquina (de )?selagem", "geladeira", "frigobar", "freezer(?! ,)", "fogao", "cooktop", "micro ?ondas", "forno", "lava ?(loucas?|roupas?|e seca)", "lavadora", "secadora de roupa", "air ?fryer", "fritadeira", "ventilador", "climatizador", "ar condicionado", "umidificador", "purificador", "liquidificador", "batedeira", "mixer", "processador de alimentos", "picador eletrico", "cafeteira", "espumador", "chaleira eletrica", "sanduicheira", "grill", "torradeira", "ferro de passar", "passadeira a vapor", "maquina de costura", "seladora", "aquecedor", "panela eletrica", "mini processador(?! (multi|de efeito))", "aspirador(?! nasal)", "moedor(es)? de cafe eletrico", "pipoqueira eletrica", "extrator de sucos?", "espremedor eletrico", "lavadora de alta pressao"],
  },
  {
    slug: "casa",
    name: "Casa e Cozinha",
    intro: "Ofertas de panelas, roupa de cama, organizadores, luminárias, móveis e utilidades. Veja as medidas na loja antes de comprar.",
    keywords: ["papel (para|de) (forno|fritadeira|air ?fryer)", "imas? de geladeira", "filtros?[^,]{0,10}umidificador", "borrifador", "dispenser", "pulverizador", "panos? de limpeza", "capa (para |de )?maquina de lavar", "extensao (eletrica|\\d+a)", "ganchos? magnetico", "batedor de ovos? (de aco|manual)", "colchao", "panela", "frigideira", "cama", "colcha", "edredom", "cobertor", "travesseiro", "fronha", "lencol", "toalha", "almofada", "organizador", "cadeira", "mesa", "banqueta", "sofa", "estante", "prateleira", "luminaria", "lampada", "abajur", "luz noturna", "fita (de )?led", "cortina", "pisca pisca", "tapete", "papel de parede", "garrafa termica", "garrafa", "copo", "caneca", "xicara", "talher", "faqueiro", "faca", "tabua", "pote", "marmita", "lancheira", "escorredor", "ralador", "espatula", "forma", "assadeira", "balanca de cozinha", "vaso", "mangueira", "torneira", "chuveiro", "banheiro", "varal", "cabide", "espelho", "quadro", "relogio de parede", "vela", "adesivo de parede", "porta (guardanapo|tempero|papel|retrato|toalha|joias?)", "utensilio", "capa de sofa", "cesto", "lixeira", "rodo", "vassoura", "mop", "papel (de cozimento|descartavel|vegetal|manteiga|antiaderente|forro)", "forros?", "espetos?", "grelhas?", "moldes? de silicone", "forminhas?", "sacos? a vacuo", "bandeja", "acendedor", "essencias?(?! (coreana|facial))", "oleos? essencia(l|is)", "difusor", "limpa (air ?fryer|forno)", "puxador", "cabo puxador", "suporte (para|de) (air ?fryer|micro ?ondas|cafeteira|forno)", "(folhas?|formas?|acessorios?|tapetes?|esteira|capa|fechos?)[^,]{0,45}(fritadeira|air ?fryer)", "fechos? de silicone", "moedor", "triturador", "pipoqueira", "cozedor", "filtro de cafe", "sabao", "detergente", "amaciante", "esponja", "balanca", "caixa organizadora", "cestas?", "interruptor", "luz(es)? (inteligente|de natal|para armario|de fadas?)", "fita cob", "mata mosquitos?", "repelente eletrico", "potes?", "ripado", "ganchos? adesivos?", "tacas?", "colher", "tigela", "pururuca", "suporte (de|para) (parede|planta)[^,]{0,10}planta", "capa[^,]{0,20}(filtro|aspirador)", "adubo", "terra vegetal", "fertilizante", "aparador de grama"],
    weak: ["cozinha", "casa", "decoracao", "decorativ[ao]", "jardim", "planta", "movel"],
  },
  {
    slug: "moda",
    name: "Moda",
    intro: "Ofertas de roupas e calçados. Confira a tabela de medidas do vendedor, porque os tamanhos variam.",
    keywords: ["camiseta", "camisa", "blusa", "moletom", "calca", "bermuda", "short", "saia", "vestido", "macacao", "jaqueta", "casaco", "sueter", "pijama", "lingerie", "sutia", "calcinha", "cueca", "tenis", "sapatos?", "sapatenis", "sandalia", "chinelo", "bota", "chuteira", "salto alto", "cadarco", "biquini", "maio", "legging", "meias?(?! (para mouse|bola|esfera|manga|cana|lua))", "cadarcos", "suspensorio", "regata", "top (fitness|academia)", "cardigan", "coturno", "sapatilha", "rasteirinha"],
    weak: ["roupa"],
  },
  {
    slug: "acessorios",
    name: "Acessórios",
    intro: "Ofertas de bolsas, mochilas, relógios, óculos, joias, bonés e carteiras. Veja as medidas e o material na loja.",
    keywords: ["leque", "bracelete", "viseira", "bolsinha", "pingente", "aneis", "colares", "aliancas", "bolsa", "mochila", "pochete", "carteira", "necessaire", "mala", "cinto", "bone", "chapeu", "gorro", "luva", "cachecol", "oculos( de sol)?", "relogio (masculino|feminino|de quartzo|de pulso|digital|esportivo|analogico|automatico)", "relogio", "brinco", "colar", "pulseira", "anel(?! de luz)", "alianca", "corrente (de )?(prata|ouro|aco)", "joia", "chaveiro", "guarda ?chuva", "alargador", "escapulario", "tornozeleira", "piercing", "broches?", "sacola", "porta (cin|cnh|documentos?|cartao|cartoes)"],
  },
  {
    slug: "beleza",
    name: "Beleza e Saúde",
    intro: "Ofertas de perfumes, maquiagem, cabelo e cuidados com a pele. Verifique o vendedor e a validade antes de comprar.",
    keywords: ["remendos? de acne", "acne", "espinhas?", "fio dental", "couro cabeludo", "escova massageadora", "drenagem", "booster", "retinal", "balanca[^,]{0,25}(corporal|bioimpedancia)", "brocas?[^,]{0,45}unhas?", "alicates? (de )?(unha|cuticula)", "essencia (coreana|facial)", "acupuntura", "perfume", "shampoo", "condicionador", "maquiagem", "batom", "gloss", "brilho labial", "base liquida", "corretivo", "blush", "rimel", "mascara de cilios", "cilios", "delineador", "sobrancelha", "sombra", "pincel (de )?(maquiagem|corretivo)", "pincel", "esmalte", "unhas?", "gel redutor", "creme", "serum", "hidratante", "skincare", "protetor solar", "barbeador", "aparador", "maquina de (cortar cabelo|barbear|acabamento)", "depilador", "secador( de cabelo)?", "chapinha", "escova (secadora|alisadora|modeladora|de cabelo|rotativa)", "modelador de cachos", "prancha", "cabelo", "peruca", "vitamina", "suplemento", "massageador", "termometro", "nebulizador", "oximetro", "medidor de pressao", "lentes? de contato", "escova de dentes?", "joelheira ortopedica", "clareador", "iluminador", "body splash", "pos barba", "cravos?", "(frasco|spray)[^,]{0,25}nasal", "esmalte em gel", "nail", "gua sha", "exercitador de mandibula", "mascara de olhos", "demaquilante", "delineadora", "eyeshadow", "pomada", "pedicure", "calos", "aparelho de barbear", "sabonete", "tonico", "acido (glicolico|hialuronico|salicilico)", "pinceis", "escova facia(l|is)", "sugador[^,]{0,25}unhas?", "(coletor|aspirador)[^,]{0,25}unhas?", "alisadora", "escova (eletrica|sonica|dental)", "maquina (de )?cortar cabelo", "modelador"],
    weak: ["beleza", "saude"],
  },
  {
    slug: "esportes",
    name: "Esportes",
    intro: "Ofertas para treino, corrida, bicicleta, futebol e academia em casa, com preço e desconto de várias lojas.",
    keywords: ["fogao[^,]{0,30}(acampamento|camping|ar livre)", "estacas de (tenda|barraca)", "placas fogao", "lanterna[^,]{0,30}(bicicleta|bike)", "alicate de pesca", "(pneu|remendo|reparo)[^,]{0,20}(bicicleta|bike)", "crossfit", "musculacao", "pedal (?!de efeito)", "acampamento", "bicicleta", "bike", "ciclismo", "halter", "anilha", "kettlebell", "futebol", "bola de", "basquete", "volei", "natacao", "yoga", "pilates", "faixas? elasticas?", "elastico (de|para) exercicio", "corda de pular", "joelheira", "luva de (boxe|academia|goleiro)", "camping", "barraca", "pesca", "anzol", "molinete", "trilha", "skate", "patins", "creatina", "whey", "capacete", "colchonete", "manopla", "selim", "guidao", "camera de ar"],
    weak: ["academia", "esportes?", "esportiv[ao]", "corrida", "fitness", "treino"],
  },
  {
    slug: "bebes-brinquedos",
    name: "Bebês e Brinquedos",
    intro: "Ofertas de fraldas, brinquedos e itens para bebês. Confira a idade indicada e o selo do Inmetro nos brinquedos.",
    keywords: ["cozinha infantil", "kit cozinha infantil", "panelinhas?", "bebe forno", "leite materno", "lousa magica", "bloco de montar", "monitor de bebe", "joelheiras? (de )?bebe", "fralda", "chupeta", "mamadeira", "carrinho de (bebe|controle remoto|brinquedo)", "carrinho drift", "carro de controle remoto", "brinquedo", "lego", "boneca", "boneco", "pelucia", "quebra ?cabeca", "blocos de montar", "jogo de (tabuleiro|cartas)", "baralho", "fidget", "slime", "massinha", "helicoptero de controle", "aspirador nasal", "baba eletronica", "berco", "mordedor", "chocalho", "needoh", "squishy", "anti ?estresse", "blocos? de (construcao|madeira)", "brinquedos? educativos?", "carr(o|inho)[^,]{0,40}(infantil|controle remoto|de brinquedo)", "carrinho (de )?controle remoto", "bebe (reborn|recem nascido)", "quadriciclo", "carro[^,]{0,30}eletrico[^,]{0,30}(infantil|passeio)", "puericultura", "acalanto", "trem de brinquedo", "jogo da memoria"],
    weak: ["infantil", "bebe"],
  },
  {
    slug: "pet",
    name: "Pet",
    intro: "Ofertas para cães, gatos e outros bichos: camas, coleiras, comedouros, brinquedos e higiene. Confira o tamanho na loja.",
    keywords: ["anti pulgas", "areia biodegradavel", "tapete higienico", "pets?", "racao", "aquario", "coleira", "comedouro", "bebedouro (automatico|pet)", "arranhador", "antipulgas", "caixa de transporte", "gaiola", "petisco", "peitoral (para|anti)", "areia (para|de|higienica)[^,]{0,10}gatos?", "(brinquedos?|cama|racao|tunel|coleira|escova|roupa|casinha|bolsa)[^,]{0,25}(gatos?|caes|cao|cachorros?|pet)", "(gatos?|cachorros?|cao|caes) (e|ou|interativo) ", "jabutis?", "repteis", "chocadeira"],
    weak: ["cao", "caes", "cachorro"],
  },
  {
    slug: "ferramentas-auto",
    name: "Ferramentas e Auto",
    intro: "Ofertas de ferramentas, parafusadeiras, peças e acessórios para carro e moto. Confira a voltagem e a compatibilidade na loja.",
    keywords: ["escova[^,]{0,20}detalhamento", "tinta acrilica", "cola quente", "misturador para tintas", "organizador[^,]{0,15}(assento|carro)", "para choques?", "ferramentas?", "caixa de ferramentas", "brocas?", "serras?", "serrote", "parafusadeira", "furadeira", "chaves? (de fenda|combinadas?|soquetes?|catraca|allen|philips|inglesa|de impacto)", "soquetes?(?! (e27|e14|gu10))", "alicate(?! de (unha|cuticula))", "multimetro", "retifica", "soldas?", "ferro de solda", "maquina de solda", "fita metrica", "trena", "martelo", "lixadeira", "esmerilhadeira", "nivel a laser", "compressor de ar", "macaco hidraulico", "para brisas?", "pneu", "capacete (de |para )?(moto|motociclista)", "limpador de para brisas?", "chaves? (biela|torx|estrela|fenda|combinada|tipo l|teste)", "jogo de chaves?", "tarracha", "lanterna", "retrovisor", "fita isolante", "tinta spray", "adaptador serra", "lavadora automotiva", "amortecedor", "escapamento", "farol", "camera de re"],
    weak: ["motos?", "carros?", "automotiv[ao]", "motocicleta", "veicular", "parafusos?"],
  },
  { slug: "outros", name: "Outros", intro: "Ofertas variadas que não entram nas outras categorias.", keywords: [] },
];

/** "caixa de som" também acha "caixas de som". */
const plural = (k: string) => k.trim().replace(/^[a-z]{3,}(?= )/, "$&(?:e?s)?");

const matchersOf = (words: (c: Category) => string[]) =>
  CATEGORIES.flatMap((c) => words(c).map((k) => ({ slug: c.slug, regex: new RegExp(`(?<![a-z0-9])(?:${plural(k)})(?:e?s)?(?![a-z0-9])`) })));

/** Primeiro os nomes de produto; se nenhum aparecer, as palavras gerais. */
const TIERS = [matchersOf((c) => c.keywords), matchersOf((c) => c.weak ?? [])];

/** "Cama para cachorro" é de Pet, embora "cama" apareça antes. Só no começo do título: no fim costuma ser enfeite. */
const FOR_PETS =
  /(?<![a-z0-9])((para|pra|p|de) (o seu |seu )?(caes|cao|cachorros?|pets|animais de estimacao)|(para|pra|p) (gatos?|pet)|(?<!(garrafas?|filme|plastico|material) )pets?)(?![a-z0-9])/;
const PETS_WITHIN = 60;

/**
 * Categoria pelo título. Em português o nome do produto vem primeiro, então vale a palavra que
 * aparece antes: "Mochila para notebook" é Acessórios e "Suporte para celular" é Celulares.
 * Título que não diz nada fica em "outros": a categoria que a loja informa erra demais.
 */
export function categorize(title: string): string {
  // "Jogo de panelas" é um conjunto, e "com controle remoto" é um detalhe: nenhum dos dois é de games.
  const text = fold(title)
    .replace(/[^a-z0-9,]+/g, " ")
    .replace(/(?<![a-z0-9])jogos? de (?!tabuleiro|cartas|videogame)/g, "")
    .replace(/ com controle remoto/g, "");
  if (FOR_PETS.test(text.slice(0, PETS_WITHIN))) return "pet";
  for (const matchers of TIERS) {
    let best: { slug: string; at: number; size: number } | null = null;
    for (const { slug, regex } of matchers) {
      const m = regex.exec(text);
      if (m && (!best || m.index < best.at || (m.index === best.at && m[0].length > best.size))) {
        best = { slug, at: m.index, size: m[0].length };
      }
    }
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
  tiktok: "TikTok Shop",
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
  if (/(^|\.)tiktok\.com$/.test(host)) return "tiktok";
  return null;
}
