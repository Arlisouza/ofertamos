export type Source =
  | "shopee"
  | "aliexpress"
  | "awin"
  | "amazon"
  | "mercadolivre"
  | "magalu"
  | "shein";

export interface Offer {
  id: string;
  source: Source;
  external_id: string;
  title: string;
  /** null = loja que não permite mostrar preço sem API (Amazon). */
  price: number | null;
  old_price: number | null;
  image_url: string | null;
  store_name: string;
  store_slug: string;
  category_slug: string;
  affiliate_url: string;
  product_url: string | null;
  commission_rate: number | null;
  coupon_code: string | null;
  /** Campanha sazonal (ex.: "natal"), opcional. */
  campaign?: string | null;
  featured: boolean;
  active: boolean;
  manual: boolean;
  updated_at: string;
}

/** Oferta como vem de um coletor, antes de ir para o banco. */
export type OfferInput = Omit<
  Offer,
  "id" | "featured" | "active" | "manual" | "updated_at"
> & { featured?: boolean; manual?: boolean };
