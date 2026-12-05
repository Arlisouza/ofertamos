export const metadata = { title: "Sobre e transparência" };

export default function AboutPage() {
  return (
    <article className="prose max-w-2xl space-y-4 text-zinc-700">
      <h1 className="text-2xl font-bold text-zinc-900">Sobre o Ofertamos</h1>
      <p>
        O Ofertamos reúne promoções de grandes lojas online, como Shopee, Mercado Livre, Amazon,
        Magalu e AliExpress, para você encontrar o melhor preço sem precisar visitar cada site.
      </p>
      <h2 className="text-lg font-semibold text-zinc-900">Como ganhamos dinheiro</h2>
      <p>
        Participamos dos programas de afiliados dessas lojas. Quando você clica em uma oferta e
        compra, a loja pode nos pagar uma comissão. Isso não muda o preço que você paga.
      </p>
      <h2 className="text-lg font-semibold text-zinc-900">Preços</h2>
      <p>
        Atualizamos as ofertas automaticamente várias vezes ao dia, mas as lojas podem mudar preço e
        estoque a qualquer momento. O preço válido é sempre o que aparece na loja.
      </p>
    </article>
  );
}
