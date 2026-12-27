import { Prose } from "@/components/Prose";

export const metadata = { title: "Sobre o Ofertamos", alternates: { canonical: "/sobre" } };

export default function AboutPage() {
  return (
    <Prose title="Sobre o Ofertamos" intro="Sempre o melhor preço, sem perder tempo.">
      <p>
        O Ofertamos reúne promoções de lojas online, começando pelo AliExpress, para você encontrar
        o melhor preço sem precisar visitar cada site. Em breve, outras lojas.
      </p>
      <h2>Transparência</h2>
      <p>
        Participamos dos programas de afiliados dessas lojas. Quando você clica em uma oferta e
        compra, a loja pode nos pagar uma comissão. Isso não muda o preço que você paga.
      </p>
      <h2>Preços</h2>
      <p>
        Atualizamos as ofertas várias vezes ao dia, mas as lojas podem mudar preço e estoque a
        qualquer momento. O preço válido é sempre o que aparece na loja.
      </p>
    </Prose>
  );
}
