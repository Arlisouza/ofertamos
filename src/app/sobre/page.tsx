import { Prose } from "@/components/Prose";
import { SITE } from "@/lib/site";
import Link from "next/link";

export const metadata = {
  title: { absolute: "Sobre o Ofertamos: quem somos e como escolhemos as ofertas" },
  description: "O Ofertamos reúne ofertas de lojas online. Veja como as ofertas são escolhidas, como ganhamos dinheiro e o que conferir antes de comprar.",
  alternates: { canonical: "/sobre" },
};

export default function AboutPage() {
  return (
    <Prose title="Sobre o Ofertamos" intro="Ofertas de várias lojas em um só lugar.">
      <p>
        O Ofertamos reúne promoções de várias lojas online para você encontrar
        boas ofertas sem precisar visitar cada site.
      </p>
      <h2>Como escolhemos as ofertas</h2>
      <ul>
        <li>Buscamos produtos nos catálogos que as lojas parceiras liberam para afiliados.</li>
        <li>As listas misturam as lojas, para nenhuma ficar sempre na frente.</li>
        <li>Só publicamos anúncio com foto do produto.</li>
        <li>Oferta que deixa de aparecer no catálogo da loja sai do site.</li>
        <li>O valor da comissão não muda a ordem das listas.</li>
      </ul>
      <p>
        A seleção é automática e nós não testamos os produtos. O preço anterior riscado vem da loja, ou do desconto que ela informa. Veja{" "}
        <Link href="/guias/como-saber-se-o-desconto-e-real">como saber se o desconto é real</Link>.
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
      <h2>Quem vende</h2>
      <p>
        O Ofertamos não vende produtos. A responsabilidade pela venda, incluindo pagamento, entrega, troca e garantia,
        é totalmente da loja de destino.
      </p>
      <h2>Quem é responsável</h2>
      <p>
        Responsável pela produção do site: CNPJ {SITE.cnpj}. Contato:{" "}
        <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
      </p>
    </Prose>
  );
}
