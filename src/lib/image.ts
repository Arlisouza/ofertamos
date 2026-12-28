/**
 * Foto reduzida para cartões e stories. A original das lojas tem centenas de KB e aparece com menos
 * de 200 px. Endereço que não reconhecemos volta como veio. Quem usa precisa cair para a original
 * se a reduzida não abrir.
 */
export function thumb(url: string, size: 220 | 480 = 480): string {
  if (/^https:\/\/[^/]*\.(alicdn|aliexpress-media)\.com\/.*\.(jpe?g|png|webp)$/i.test(url)) return `${url}_${size}x${size}.jpg`;
  if (/^https:\/\/(cf\.shopee\.com\.br|[^/]*\.susercontent\.com)\/file\/[\w-]+$/i.test(url) && !url.endsWith("_tn")) return `${url}_tn`;
  return url;
}
