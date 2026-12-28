import { Exits } from "@/components/Exits";

export const metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <div className="py-10 text-center">
      <h1 className="text-2xl font-bold">Não encontramos esta página</h1>
      <p className="mt-2 text-zinc-600">A oferta pode ter acabado. Procure o produto na busca acima ou veja outras.</p>
      <Exits />
    </div>
  );
}
