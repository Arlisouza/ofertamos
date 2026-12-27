import { Prose } from "@/components/Prose";

export const metadata = { title: "Política de privacidade", alternates: { canonical: "/privacidade" } };

export default function PrivacyPage() {
  return (
    <Prose title="Política de privacidade">
      <p>
        O Ofertamos não pede cadastro e não coleta dados pessoais como nome, e-mail ou CPF.
      </p>
      <p>
        Quando você clica em uma oferta, registramos apenas qual oferta foi clicada, a página de
        origem e o horário, para saber quais ofertas interessam mais. Não guardamos seu endereço IP.
      </p>
      <p>
        Usamos o Google Analytics para medir as visitas ao site: páginas vistas, buscas feitas, tipo
        de aparelho, cidade aproximada e cliques. Para isso, o Google usa cookies e recebe esses
        dados. Você pode bloquear os cookies no navegador ou instalar o{" "}
        <a href="https://tools.google.com/dlpage/gaoptout?hl=pt-BR" className="text-marca-escuro">
          complemento de desativação do Google Analytics
        </a>
        . Saiba mais em{" "}
        <a href="https://policies.google.com/technologies/partner-sites?hl=pt-BR" className="text-marca-escuro">
          como o Google usa os dados
        </a>
        .
      </p>
      <p>
        Ao chegar na loja, ela pode usar cookies próprios para identificar que a visita veio do
        Ofertamos. Esses cookies seguem a política de privacidade da loja.
      </p>
      {process.env.NEXT_PUBLIC_CONTACT_EMAIL ? (
        <p>
          Dúvidas sobre privacidade (LGPD): escreva para{" "}
          <a href={`mailto:${process.env.NEXT_PUBLIC_CONTACT_EMAIL}`} className="text-marca-escuro">
            {process.env.NEXT_PUBLIC_CONTACT_EMAIL}
          </a>
          .
        </p>
      ) : null}
    </Prose>
  );
}
