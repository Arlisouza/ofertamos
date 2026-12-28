import type { ReactNode } from "react";

/** Moldura para páginas de texto (institucionais). */
export function Prose({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl rounded-2xl border border-zinc-200 bg-white p-5 md:p-10">
      <h1 className="text-2xl font-extrabold md:text-3xl text-zinc-900">{title}</h1>
      {intro ? <p className="mt-2 text-lg text-zinc-600">{intro}</p> : null}
      <div className="mt-6 space-y-4 leading-relaxed text-zinc-700 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-zinc-900 [&_a]:font-medium [&_a]:text-marca-escuro [&_a]:underline [&_a]:underline-offset-2 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
    </article>
  );
}
