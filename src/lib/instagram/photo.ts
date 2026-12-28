import sharp from "sharp";
import type { PostOffer } from "./types";

const MAX_BYTES = 12 * 1024 * 1024;

/** Só as fotos da Shopee: é a única loja que entra no Instagram por enquanto. */
export function allowedPhoto(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && /(^|\.)(shopee\.com\.br|susercontent\.com)$/.test(u.hostname);
  } catch {
    return false;
  }
}

export async function downloadPhoto(url: string): Promise<Buffer> {
  if (!allowedPhoto(url)) throw new Error("Foto fora dos endereços aceitos.");
  const res = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`A foto do produto não abriu (${res.status}).`);
  const data = Buffer.from(await res.arrayBuffer());
  if (data.length > MAX_BYTES) throw new Error("A foto do produto é grande demais.");
  return data;
}

/** Recorta a foto conforme o enquadramento e devolve um JPEG quadrado pronto para a arte. */
export async function framePhoto(offer: Pick<PostOffer, "image_url" | "zoom" | "x" | "y">, size: number): Promise<string> {
  // Fundo branco: foto com transparência ficaria preta no JPEG.
  const image = sharp(await downloadPhoto(offer.image_url)).rotate().flatten({ background: "#fff" }).png();
  const { data, info } = await image.toBuffer({ resolveWithObject: true });
  if (offer.zoom < 1) {
    // Afastar: a foto inteira, menor, sobre branco.
    const inner = Math.round(size * offer.zoom);
    const small = await sharp(data).resize(inner, inner, { fit: "cover" }).toBuffer();
    const jpeg = await sharp({ create: { width: size, height: size, channels: 3, background: "#fff" } })
      .composite([{ input: small, left: Math.round(((size - inner) * offer.x) / 100), top: Math.round(((size - inner) * offer.y) / 100) }])
      .jpeg({ quality: 92 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  }
  const side = Math.round(Math.min(info.width, info.height) / offer.zoom);
  const jpeg = await sharp(data)
    .extract({
      left: Math.round(((info.width - side) * offer.x) / 100),
      top: Math.round(((info.height - side) * offer.y) / 100),
      width: side,
      height: side,
    })
    .resize(size, size)
    .jpeg({ quality: 92 })
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}

export interface PhotoCheck {
  /** 0 a 1: quanto da moldura da foto é um fundo liso. */
  flat: number;
  /** Fundo branco de ponta a ponta: dá para afastar a foto sem aparecer emenda. */
  white: boolean;
  /** Quantas manchinhas do tamanho de letras a foto tem. Selo e texto de vendedor têm muitas. */
  specks: number;
}

/** Mais manchinhas que isto quase sempre é texto do vendedor na foto. */
export const MAX_SPECKS = 100;

/** Triagem de "foto limpa". Quem decide é a pessoa que aprova o post. */
export async function checkPhoto(url: string): Promise<PhotoCheck | null> {
  const source = sharp(await downloadPhoto(url));
  const { width = 0, height = 0 } = await source.metadata();
  if (Math.min(width, height) < 500) return null;
  const n = 320;
  const ring = 32;
  const px = await source.flatten({ background: "#fff" }).resize(n, n, { fit: "cover" }).greyscale().raw().toBuffer();
  const border: number[] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (x < ring || x >= n - ring || y < ring || y >= n - ring) border.push(px[y * n + x]);
    }
  }
  const median = border.sort((a, b) => a - b)[border.length >> 1];
  const flat = border.filter((v) => Math.abs(v - median) < 18).length / border.length;
  return { flat, white: median >= 248 && flat > 0.7, specks: countSpecks(px, n) };
}

/** Conta regiões pequenas que contrastam com a vizinhança (letras), separando claras e escuras. */
function countSpecks(px: Buffer, n: number): number {
  // Média da vizinhança por soma acumulada, para comparar cada ponto com o que está em volta.
  const sum = new Float64Array((n + 1) * (n + 1));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      sum[(y + 1) * (n + 1) + x + 1] = px[y * n + x] + sum[y * (n + 1) + x + 1] + sum[(y + 1) * (n + 1) + x] - sum[y * (n + 1) + x];
    }
  }
  const mark = new Int8Array(n * n);
  const r = 8;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const [x0, x1, y0, y1] = [Math.max(0, x - r), Math.min(n, x + r + 1), Math.max(0, y - r), Math.min(n, y + r + 1)];
      const mean = (sum[y1 * (n + 1) + x1] - sum[y0 * (n + 1) + x1] - sum[y1 * (n + 1) + x0] + sum[y0 * (n + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      const d = px[y * n + x] - mean;
      mark[y * n + x] = d < -28 ? -1 : d > 28 ? 1 : 0;
    }
  }
  let count = 0;
  const stack: number[] = [];
  for (let start = 0; start < n * n; start++) {
    const kind = mark[start];
    if (kind === 0) continue;
    let [minX, maxX, minY, maxY, area] = [n, 0, n, 0, 0];
    mark[start] = 0;
    stack.push(start);
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % n;
      const y = (i - x) / n;
      area++;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [nx, ny] = [x + dx, y + dy];
        if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        const j = ny * n + nx;
        if (mark[j] === kind) {
          mark[j] = 0;
          stack.push(j);
        }
      }
    }
    const [w, h] = [maxX - minX + 1, maxY - minY + 1];
    if (h >= 4 && h <= 18 && w >= 2 && w <= 22 && area >= 6) count++;
  }
  return count;
}
