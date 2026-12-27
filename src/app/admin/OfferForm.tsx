"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { CATEGORIES } from "@/lib/catalog";
import { createOfferAction, prefillMercadoLivreAction, type FormState } from "./actions";

const input = "w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-marca";

export function OfferForm() {
  const [state, formAction, saving] = useActionState<FormState, FormData>(createOfferAction, {
    ok: false,
    message: "",
  });
  const formRef = useRef<HTMLFormElement>(null);
  const [filling, startFill] = useTransition();
  const [fillMsg, setFillMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function fillFromMl() {
    const form = formRef.current;
    if (!form) return;
    const link = (form.elements.namedItem("affiliate_url") as HTMLInputElement).value;
    startFill(async () => {
      const r = await prefillMercadoLivreAction(link);
      setFillMsg({ ok: r.ok, text: r.message });
      if (!r.ok) return;
      const set = (name: string, v?: string) => {
        const el = form.elements.namedItem(name) as HTMLInputElement | null;
        if (el && v !== undefined) el.value = v;
      };
      set("title", r.title);
      set("price", r.price);
      set("old_price", r.oldPrice);
      set("image_url", r.imageUrl);
    });
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4">
      <h2 className="text-lg font-semibold">Nova oferta manual</h2>
      <input name="affiliate_url" placeholder="Cole aqui o link de afiliado" className={input} required />
      <button
        type="button"
        onClick={fillFromMl}
        disabled={filling}
        className="w-full rounded-lg border border-marca py-2 text-sm font-semibold text-marca hover:bg-marca/5 disabled:opacity-50"
      >
        {filling ? "Buscando no Mercado Livre..." : "Preencher pelo Mercado Livre"}
      </button>
      {fillMsg ? (
        <p className={`text-xs ${fillMsg.ok ? "text-emerald-700" : "text-red-600"}`}>{fillMsg.text}</p>
      ) : null}
      <p className="text-xs text-zinc-500">
        Links do Mercado Livre: clique no botão acima e confira os dados. Outras lojas: preencha à
        mão. Todo anúncio precisa ter foto, por isso a Amazon só entra quando a API dela for liberada.
      </p>
      <input name="title" placeholder="Título" className={input} required />
      <div className="grid grid-cols-2 gap-2">
        <input name="price" placeholder="Preço (ex: 199,90)" className={input} inputMode="decimal" />
        <input name="old_price" placeholder="Preço antigo (opcional)" className={input} inputMode="decimal" />
      </div>
      <input name="image_url" placeholder="URL da foto (obrigatória)" className={input} required />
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
        className="w-full rounded-lg bg-marca py-2 font-semibold text-white hover:bg-marca-escuro disabled:opacity-50"
      >
        {saving ? "Publicando..." : "Publicar oferta"}
      </button>
      {state.message ? (
        <p className={`text-sm ${state.ok ? "text-emerald-700" : "text-red-600"}`}>{state.message}</p>
      ) : null}
    </form>
  );
}
