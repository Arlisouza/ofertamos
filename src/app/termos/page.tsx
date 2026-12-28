import { Prose } from "@/components/Prose";
import { SITE } from "@/lib/site";

export const metadata = { title: "Termos de uso", alternates: { canonical: "/termos" } };

export default function TermsPage() {
  return (
    <Prose title="Termos de uso">
      <p>Ao usar o Ofertamos.com.br, você concorda com os termos abaixo.</p>
      <h2>1. O que é o Ofertamos</h2>
      <p>
        O Ofertamos é um site de divulgação de ofertas de lojas parceiras. Não vendemos produtos,
        não recebemos pagamentos e não fazemos entregas.
      </p>
      <h2>2. Preços e disponibilidade</h2>
      <p>
        As informações das ofertas vêm das lojas e podem mudar sem aviso. O preço, o estoque e as
        condições válidos são os mostrados no site da loja no momento da compra.
      </p>
      <h2>3. Compras</h2>
      <p>
        A compra é feita diretamente na loja escolhida e segue as regras dela, inclusive sobre
        pagamento, entrega, troca, garantia e direito de arrependimento (Código de Defesa do
        Consumidor). A responsabilidade pela venda é totalmente da loja de destino. O Ofertamos não
        participa da venda.
      </p>
      <h2>4. Links de afiliado</h2>
      <p>
        Os links para as lojas são links de afiliado. Podemos receber comissão pelas compras feitas
        por eles, sem custo adicional para você.
      </p>
      <h2>5. Privacidade</h2>
      <p>
        O tratamento de dados segue a nossa <a href="/privacidade">Política de privacidade</a> e a
        LGPD.
      </p>
      <h2>6. Responsável pelo site</h2>
      <p>
        Responsável pela produção do site: CNPJ {SITE.cnpj}. Contato:{" "}
        <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
      </p>
    </Prose>
  );
}
