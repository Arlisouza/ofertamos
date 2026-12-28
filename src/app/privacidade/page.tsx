import { ChangeCookies } from "@/components/Analytics";
import { Prose } from "@/components/Prose";
import { SITE } from "@/lib/site";

export const metadata = { title: "Política de privacidade", alternates: { canonical: "/privacidade" } };

export default function PrivacyPage() {
  return (
    <Prose title="Política de privacidade">
      <p>
        O Ofertamos não pede cadastro, nome, e-mail ou CPF. O site só usa cookies do Google Analytics
        {SITE.metaPixelId ? " e da Meta (Facebook e Instagram)" : null}, e só depois que você aceita.
      </p>
      <p>
        Quando você clica em uma oferta, registramos no nosso banco qual oferta foi clicada, a página do site em que
        ela estava e o horário, para saber quais ofertas interessam mais. Esse registro não tem o seu endereço IP.
        Como em qualquer site, os servidores de hospedagem do Google recebem o IP para entregar as páginas.
      </p>
      <p>
        O que você digita na busca é enviado à Shopee e ao AliExpress, sem nenhum dado sobre você, para trazer os
        produtos. As fotos e os vídeos vêm direto dos servidores das lojas, que recebem o IP do seu aparelho.
      </p>
      <p>
        Se você aceitar, usamos o Google Analytics para medir as visitas ao site: páginas vistas, buscas feitas, tipo
        de aparelho, cidade aproximada e cliques. Para isso, o Google usa cookies e recebe esses
        dados. Se recusar, nada disso é carregado e o site funciona igual. Você também pode instalar o{" "}
        <a href="https://tools.google.com/dlpage/gaoptout?hl=pt-BR" className="text-marca-escuro">
          complemento de desativação do Google Analytics
        </a>
        . Saiba mais em{" "}
        <a href="https://policies.google.com/technologies/partner-sites?hl=pt-BR" className="text-marca-escuro">
          como o Google usa os dados
        </a>
        .
      </p>
      {SITE.metaPixelId ? (
        <p>
          Também só se você aceitar, usamos o Pixel da Meta. Ele informa à Meta as páginas e os produtos que você abre,
          as buscas feitas no site e os cliques para as lojas, junto com o IP, o tipo de aparelho e os cookies do
          navegador. Serve para medir as visitas e mostrar anúncios do Ofertamos no Facebook e no Instagram. A Meta pode
          ligar esses dados à sua conta, e você controla isso em{" "}
          <a href="https://www.facebook.com/adpreferences" className="text-marca-escuro">
            preferências de anúncios
          </a>
          . Saiba mais na{" "}
          <a href="https://www.facebook.com/privacy/policy" className="text-marca-escuro">
            política de privacidade da Meta
          </a>
          .
        </p>
      ) : null}
      <p>
        <ChangeCookies />
      </p>
      <p>
        Ao chegar na loja, ela pode usar cookies próprios para identificar que a visita veio do
        Ofertamos. Esses cookies seguem a política de privacidade da loja.
      </p>
      {SITE.contactEmail ? (
        <p>
          Dúvidas sobre privacidade (LGPD): escreva para{" "}
          <a href={`mailto:${SITE.contactEmail}`} className="text-marca-escuro">
            {SITE.contactEmail}
          </a>
          .
        </p>
      ) : null}
      <p>Responsável pela produção do site: CNPJ {SITE.cnpj}. Atualizado em 28/12/2026.</p>
    </Prose>
  );
}
