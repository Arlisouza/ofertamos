export type Source =
  | "shopee"
  | "aliexpress"
  | "awin"
  | "amazon"
  | "mercadolivre"
  | "magalu"
  | "shein"
  | "temu";

export interface Offer {
  id: string;
  source: Source;
  external_id: string;
  title: string;
  /** null = loja que não permite mostrar preço sem API (Amazon). */
  price: number | null;
  old_price: number | null;
  /** Preço da opção mais cara, quando o anúncio tem opções com preços diferentes (Shopee). */
  price_max?: number | null;
  image_url: string | null;
  /** Vídeo do produto fornecido pela API da loja, quando existe. Aparece nos stories. */
  video_url?: string | null;
  store_name: string;
  store_slug: string;
  category_slug: string;
  affiliate_url: string;
  product_url: string | null;
  commission_rate: number | null;
  coupon_code: string | null;
  /** Fim da validade do cupom. A sincronização apaga o cupom depois desta data. */
  expires_at?: string | null;
  /** Campanha sazonal (ex.: "natal"), opcional. */
  campaign?: string | null;
  /** true = sai do Brasil; false = vem de fora; null = a loja não informa ou ainda não foi conferida. */
  ships_from_brazil?: boolean | null;
  /** Fabricado no Brasil, segundo o vendedor. Não diz de onde o produto é enviado. */
  made_in_brazil?: boolean | null;
  featured: boolean;
  active: boolean;
  manual: boolean;
  updated_at: string;
}

/** O que um cartão precisa para aparecer na tela. Sem `id` = produto da busca ao vivo, que não está no banco. */
export type CardOffer = Pick<
  Offer,
  "source" | "external_id" | "title" | "price" | "old_price" | "price_max" | "image_url" | "store_name" | "affiliate_url" | "coupon_code" | "expires_at"
> & { id?: string };

/** Produto com vídeo, para os stories da página inicial. */
export type StoryOffer = CardOffer & { id: string; image_url: string; video_url: string };

/** Ordem escolhida em uma categoria. Sem escolha, a lista vem misturada entre as lojas. */
export type OfferOrder = "menor-preco" | "maior-preco" | "maior-desconto";

/** Uma parte de uma lista sem fim. `next` é o que pedir em seguida; null = acabou. */
export interface OfferPage {
  offers: CardOffer[];
  next: string | null;
  /** Busca: estes produtos são parecidos, e não exatamente o que a pessoa procurou. */
  similar?: boolean;
}

/** O que um coletor devolve à sincronização. */
export interface Collected {
  offers: OfferInput[];
  /** Falhas parciais, para aparecer no registro da sincronização. */
  warning?: string;
}

/** Oferta como vem de um coletor, antes de ir para o banco. */
export type OfferInput = Omit<
  Offer,
  "id" | "featured" | "active" | "manual" | "updated_at" | "ships_from_brazil"
> & { featured?: boolean; manual?: boolean };
