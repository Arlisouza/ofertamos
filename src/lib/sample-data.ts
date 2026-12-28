import type { Offer } from "./types";

/**
 * Ofertas de EXEMPLO, usadas só enquanto o Supabase não está configurado.
 * Preços e produtos são fictícios. O site mostra um aviso de "modo demonstração".
 */
const base = {
  external_id: "",
  image_url: "https://ofertamos.com.br/marca/ofertamos-icone.png",
  product_url: null,
  commission_rate: null,
  coupon_code: null,
  active: true,
  manual: false,
  updated_at: "2026-12-05T12:00:00.000Z",
};

export const SAMPLE_OFFERS: Offer[] = [
  { ...base, id: "00000000-0000-4000-8000-000000000001", source: "shopee", title: "Fone Bluetooth sem fio com estojo de carga (exemplo)", price: 59.9, old_price: 129.9, store_name: "Shopee", store_slug: "shopee", category_slug: "eletronicos", affiliate_url: "https://shopee.com.br", featured: true, ships_from_brazil: true },
  { ...base, id: "00000000-0000-4000-8000-000000000002", source: "mercadolivre", title: "Air Fryer 4L antiaderente (exemplo)", price: 299.9, old_price: 449.9, store_name: "Mercado Livre", store_slug: "mercado-livre", category_slug: "eletrodomesticos", affiliate_url: "https://www.mercadolivre.com.br", featured: true, ships_from_brazil: true },
  { ...base, id: "00000000-0000-4000-8000-000000000003", source: "amazon", title: "Kindle 16 GB com luz embutida (exemplo)", price: 449, old_price: 549, store_name: "Amazon", store_slug: "amazon", category_slug: "eletronicos", affiliate_url: "https://www.amazon.com.br", featured: true },
  { ...base, id: "00000000-0000-4000-8000-000000000004", source: "magalu", title: "Smart TV 50 polegadas 4K (exemplo)", price: 1999, old_price: 2599, store_name: "Magalu", store_slug: "magalu", category_slug: "eletronicos", affiliate_url: "https://www.magazineluiza.com.br", featured: false, ships_from_brazil: true },
  { ...base, id: "00000000-0000-4000-8000-000000000005", source: "aliexpress", title: "Smartwatch com monitor cardíaco (exemplo)", price: 89.9, old_price: 199.9, store_name: "AliExpress", store_slug: "aliexpress", category_slug: "eletronicos", affiliate_url: "https://pt.aliexpress.com", featured: false },
  { ...base, id: "00000000-0000-4000-8000-000000000006", source: "shopee", title: "Jogo de panelas 5 peças antiaderente (exemplo)", price: 149.9, old_price: 239.9, store_name: "Shopee", store_slug: "shopee", category_slug: "casa", affiliate_url: "https://shopee.com.br", featured: false, made_in_brazil: true, ships_from_brazil: true },
  { ...base, id: "00000000-0000-4000-8000-000000000007", source: "mercadolivre", title: "Tênis de corrida masculino (exemplo)", price: 199.9, old_price: 349.9, store_name: "Mercado Livre", store_slug: "mercado-livre", category_slug: "moda", affiliate_url: "https://www.mercadolivre.com.br", featured: false },
  { ...base, id: "00000000-0000-4000-8000-000000000008", source: "amazon", title: "Perfume feminino 100 ml (exemplo)", price: 219, old_price: 299, store_name: "Amazon", store_slug: "amazon", category_slug: "beleza", affiliate_url: "https://www.amazon.com.br", featured: false },
  { ...base, id: "00000000-0000-4000-8000-000000000009", source: "shopee", title: "Kit organizadores de gaveta 6 peças (exemplo)", price: 39.9, old_price: 79.9, store_name: "Shopee", store_slug: "shopee", category_slug: "casa", affiliate_url: "https://shopee.com.br", featured: false, made_in_brazil: true, coupon_code: "CASA10" },
  { ...base, id: "00000000-0000-4000-8000-000000000010", source: "magalu", title: "Liquidificador 1200W 12 velocidades (exemplo)", price: 159.9, old_price: 249.9, store_name: "Magalu", store_slug: "magalu", category_slug: "eletrodomesticos", affiliate_url: "https://www.magazineluiza.com.br", featured: true, ships_from_brazil: true },
  { ...base, id: "00000000-0000-4000-8000-000000000011", source: "aliexpress", title: "Mochila notebook impermeável (exemplo)", price: 69.9, old_price: 159.9, store_name: "AliExpress", store_slug: "aliexpress", category_slug: "moda", affiliate_url: "https://pt.aliexpress.com", featured: false, coupon_code: "ALI15" },
  { ...base, id: "00000000-0000-4000-8000-000000000012", source: "mercadolivre", title: "Protetor solar facial FPS 60 (exemplo)", price: 49.9, old_price: 79.9, store_name: "Mercado Livre", store_slug: "mercado-livre", category_slug: "beleza", affiliate_url: "https://www.mercadolivre.com.br", featured: false },
  { ...base, id: "00000000-0000-4000-8000-000000000013", source: "shopee", title: "Aspirador de pó vertical 2 em 1 (exemplo)", price: 189.9, old_price: 299.9, store_name: "Shopee", store_slug: "shopee", category_slug: "eletrodomesticos", affiliate_url: "https://shopee.com.br", featured: false, made_in_brazil: true },
  { ...base, id: "00000000-0000-4000-8000-000000000014", source: "magalu", title: "Jogo de toalhas 4 peças algodão (exemplo)", price: 89.9, old_price: 139.9, store_name: "Magalu", store_slug: "magalu", category_slug: "casa", affiliate_url: "https://www.magazineluiza.com.br", featured: false, coupon_code: "MAGA20" },
].map((o, i) => ({ ...o, external_id: `exemplo-${i + 1}` })) as Offer[];
