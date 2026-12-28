/** Modelo da arte. A semana está em prepare.ts. */
export type Template = "achado" | "queima" | "brasil" | "lista" | "ab" | "dica" | "cupons" | "story";

export type PostStatus = "rascunho" | "aprovado" | "publicando" | "publicado" | "recusado" | "erro";

export type Slot = "feed" | "story-1" | "story-2";

/** Cópia da oferta no momento em que o post foi montado. */
export interface PostOffer {
  id: string;
  title: string;
  /** Texto curto, usado na arte do carrossel e na legenda. */
  headline: string;
  price: number;
  old_price: number | null;
  image_url: string;
  /** Enquadramento da foto na bolinha: ampliação (1 = inteira, menos que 1 = com folga branca) e posição de 0 a 100. */
  zoom: number;
  x: number;
  y: number;
}

export interface InstagramPost {
  id: string;
  day: string;
  slot: Slot;
  template: Template;
  status: PostStatus;
  scheduled_at: string;
  headline: string;
  caption: string;
  offers: PostOffer[];
  rejected: string[];
  note: string | null;
  media_id: string | null;
  published_at: string | null;
  updated_at: string;
}
