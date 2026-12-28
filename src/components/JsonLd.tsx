/** Dados estruturados (schema.org) para os buscadores entenderem a página. Só pode repetir o que está visível nela. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // Título de produto vem das lojas: "<" escapado impede fechar a tag e injetar código.
      dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }}
    />
  );
}
