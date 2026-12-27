import { Prose } from "@/components/Prose";
import { SITE } from "@/lib/site";

export const metadata = { title: "Contato", alternates: { canonical: "/contato" } };

export default function ContactPage() {
  return (
    <Prose title="Contato" intro="Fale com a equipe do Ofertamos.">
      {SITE.contactEmail ? (
        <p>
          E-mail: <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>
        </p>
      ) : (
        <p>Nosso canal de contato será divulgado em breve.</p>
      )}
      <h2>Problema com um pedido?</h2>
      <p>
        Pedidos, entregas, trocas e reembolsos são tratados pela loja onde a compra foi feita. Use o
        atendimento da própria loja, que é o único que tem acesso ao seu pedido.
      </p>
      <h2>Lojas e parcerias</h2>
      <p>Quer divulgar sua loja ou marca no Ofertamos? Escreva para o mesmo e-mail.</p>
    </Prose>
  );
}
