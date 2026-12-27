import { Prose } from "@/components/Prose";
import Link from "next/link";

export const metadata = { title: "Como funciona", alternates: { canonical: "/como-funciona" } };

const steps = [
  { n: 1, title: "Encontramos as ofertas", text: "Todos os dias buscamos promoções nas lojas parceiras." },
  { n: 2, title: "Você escolhe", text: "Navegue por categoria ou use a busca. As ofertas de todas as lojas ficam juntas. Cada oferta mostra a loja, o preço e o desconto." },
  { n: 3, title: "Compra direto na loja", text: "Ao clicar no botão da oferta, você vai para o site oficial da loja e compra lá, com as garantias da própria loja." },
];

export default function HowItWorksPage() {
  return (
    <Prose title="Como funciona" intro="O Ofertamos reúne promoções para você. A compra é sempre feita na loja oficial.">
      <ol className="grid gap-4 md:grid-cols-3">
        {steps.map((s) => (
          <li key={s.n} className="rounded-xl bg-zinc-50 p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-marca font-bold text-white">{s.n}</span>
            <h2 className="!mt-3 !text-base">{s.title}</h2>
            <p className="text-sm">{s.text}</p>
          </li>
        ))}
      </ol>
      <h2>O Ofertamos vende produtos?</h2>
      <p>
        Não. Somos um site de divulgação de ofertas. Pagamento, entrega, troca e garantia são
        responsabilidade da loja onde você compra.
      </p>
      <h2>Como o site ganha dinheiro?</h2>
      <p>
        Participamos dos programas de afiliados das lojas. Quando você compra por um link nosso, a
        loja pode nos pagar uma comissão. O preço para você é o mesmo.
      </p>
      <h2>O preço pode mudar?</h2>
      <p>
        Sim. As lojas mudam preços e estoque o tempo todo. O preço que vale é sempre o que aparece
        na loja na hora da compra.
      </p>
      <p>
        <Link href="/">Ver as ofertas de hoje</Link>
      </p>
    </Prose>
  );
}
