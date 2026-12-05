import { Prose } from "@/components/Prose";

export const metadata = { title: "Política de privacidade" };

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
