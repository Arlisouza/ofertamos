import { Prose } from "@/components/Prose";
import { SITE } from "@/lib/site";

export const metadata = { title: "Contato", alternates: { canonical: "/contato" } };

export default function ContactPage() {
  return (
    <Prose title="Contato" intro="Fale com a equipe do Ofertamos.">
      <p>
        E-mail: <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>
      </p>
      <p>Responsável pela produção do site: CNPJ {SITE.cnpj}.</p>
      <h2>Problema com um pedido?</h2>
      <p>
        A responsabilidade pela venda é totalmente da loja de destino. Pedidos, entregas, trocas e reembolsos são tratados pela loja onde a compra foi feita. Use o
        atendimento da própria loja, que é o único que tem acesso ao seu pedido.
      </p>
      <h2>Lojas e parcerias</h2>
      <p>Quer divulgar sua loja ou marca no Ofertamos? Escreva para o mesmo e-mail.</p>
    </Prose>
  );
}
