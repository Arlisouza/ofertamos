"use client";

import { useActionState } from "react";
import { CATEGORIES } from "@/lib/catalog";
import { createOfferAction, type FormState } from "./actions";

const input = "w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-orange-500";

export function OfferForm() {
  const [state, formAction, saving] = useActionState<FormState, FormData>(createOfferAction, {
    ok: false,
    message: "",
  });
  return (
    <form action={formAction} className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4">
      <h2 className="text-lg font-semibold">Nova oferta manual</h2>
      <input name="affiliate_url" placeholder="Cole aqui o link de afiliado" className={input} required />
      <p className="text-xs text-zinc-500">
        Preencha título, preço e foto à mão, copiando da página da loja. Para Amazon, deixe preço e
        foto em branco: o site mostra &ldquo;Ver preço na Amazon&rdquo;.
      </p>
      <input name="title" placeholder="Título" className={input} required />
      <div className="grid grid-cols-2 gap-2">
        <input name="price" placeholder="Preço (ex: 199,90)" className={input} inputMode="decimal" />
        <input name="old_price" placeholder="Preço antigo (opcional)" className={input} inputMode="decimal" />
      </div>
      <input name="image_url" placeholder="URL da imagem (opcional)" className={input} />
      <div className="grid grid-cols-2 gap-2">
        <select name="category" className={input} defaultValue="">
          <option value="">Categoria automática</option>
          {CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <input name="coupon_code" placeholder="Cupom (opcional)" className={input} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="featured" /> Destacar na página inicial
      </label>
      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-lg bg-orange-500 py-2 font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
      >
        {saving ? "Publicando..." : "Publicar oferta"}
      </button>
      {state.message ? (
        <p className={`text-sm ${state.ok ? "text-emerald-700" : "text-red-600"}`}>{state.message}</p>
      ) : null}
    </form>
  );
}
