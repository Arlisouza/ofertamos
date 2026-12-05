import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-bold">Página não encontrada</h1>
      <p className="mt-2 text-zinc-500">Essa oferta pode ter acabado.</p>
      <Link href="/" className="mt-4 inline-block text-marca-escuro hover:underline">
        Ver ofertas de hoje
      </Link>
    </div>
  );
}
