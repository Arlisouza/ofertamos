"use client";

import { Search } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";

/** Campo e botão de busca. Na página de resultados, mantém o que a pessoa procurou. */
export function SearchField() {
  const onSearch = usePathname() === "/busca";
  const term = useSearchParams().get("q") ?? "";
  const value = onSearch ? term : "";
  return <SearchInput key={value} value={value} />;
}

export function SearchInput({ value = "" }: { value?: string }) {
  return (
    <div className="flex gap-1.5 rounded-xl bg-white p-1.5 shadow-lg sm:gap-2 sm:p-2">
      <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-zinc-200 px-3 focus-within:border-marca focus-within:ring-2 focus-within:ring-marca/30">
        <Search className="h-5 w-5 shrink-0 text-zinc-500" aria-hidden />
        <span className="sr-only">O que você procura?</span>
        <input
          type="search"
          name="q"
          required
          maxLength={100}
          enterKeyHint="search"
          autoComplete="off"
          defaultValue={value}
          placeholder="O que você procura?"
          className="w-full min-w-0 py-2.5 text-base text-zinc-900 outline-none placeholder:text-zinc-500 sm:py-3"
        />
      </label>
      <button
        type="submit"
        className="rounded-lg bg-destaque px-4 font-bold text-zinc-900 transition hover:brightness-95 active:scale-[0.97] motion-reduce:active:scale-100 sm:px-8"
      >
        Buscar
      </button>
    </div>
  );
}
