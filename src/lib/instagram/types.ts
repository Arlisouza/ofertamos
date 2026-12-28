/** Modelo da arte. A semana está em prepare.ts. */
export type Template = "achado" | "queima" | "brasil" | "lista" | "reel" | "ab" | "dica" | "cupons" | "story";

export type PostStatus = "rascunho" | "aprovado" | "publicando" | "publicado" | "recusado" | "erro";

export type Slot = "feed" | "reel" | "story-1" | "story-2";

/** Story não tem legenda e some em 24 horas; o resto fica no perfil. */
export const isStory = (post: { slot: Slot }) => post.slot.startsWith("story");

/** Cópia da oferta no momento em que o post foi montado. */
export interface PostOffer {
  id: string;
  title: string;
  /** Texto curto, usado na arte do carrossel e na legenda. */
  headline: string;
  /** Fala da locutora no reel, com {preço} uma vez. */
  say?: string;
  price: number;
  old_price: number | null;
  image_url: string;
  /** Enquadramento da foto na bolinha: ampliação (1 = inteira, menos que 1 = com folga branca) e posição de 0 a 100. */
  zoom: number;
  x: number;
  y: number;
}

/** Vídeo do reel, gerado fora do site (pasta reels/). */
export interface ReelVideo {
  /** Versão do roteiro que virou este vídeo. Se o post mudou depois, o vídeo não vale mais. */
  key: string;
  /** Endereço público do MP4; vazio quando a geração falhou. */
  url?: string;
  error?: string;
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
  /** Só no reel: a fala de abertura, com {teto} no lugar do preço máximo. */
  narration: string | null;
  video: ReelVideo | null;
  /** Cada "gravar outra vez" soma um e muda a leitura da locutora. */
  take: number;
  rejected: string[];
  note: string | null;
  media_id: string | null;
  published_at: string | null;
  updated_at: string;
}
