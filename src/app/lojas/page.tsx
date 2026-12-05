import { listStores } from "@/lib/offers";
import Link from "next/link";

export const metadata = { title: "Lojas" };

export default async function StoresPage() {
  const stores = await listStores();
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Lojas</h1>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stores.map((s) => (
          <li key={s.slug}>
            <Link
              href={`/loja/${s.slug}`}
              className="block rounded-xl border border-zinc-200 bg-white p-4 text-center font-semibold hover:border-orange-400"
            >
              {s.name}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
