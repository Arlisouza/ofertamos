"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { CATEGORIES } from "@/lib/catalog";
import { createOfferAction, previewAction, type FormState } from "./actions";

const input = "w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-orange-500";

export function OfferForm() {
  const [state, formAction, saving] = useActionState<FormState, FormData>(createOfferAction, {
    ok: false,
    message: "",
  });
  const [loading, startPreview] = useTransition();
  const [hint, setHint] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  function fill() {
    const form = formRef.current;
    if (!form) return;
    const url = (form.elements.namedItem("affiliate_url") as HTMLInputElement).value.trim();
    if (!url) return;
    startPreview(async () => {
      const p = await previewAction(url);
      if (!p.source) {
        setHint("Link não reconhecido. Use um link do Mercado Livre, Magalu, Amazon, Shopee ou AliExpress.");
        return;
      }
      const set = (name: string, value: string | number | null) => {
        const el = form.elements.namedItem(name) as HTMLInputElement;
        if (value != null && !el.value) el.value = String(value);
      };
      set("title", p.title);
      set("image_url", p.image);
      set("price", p.price);
      setHint(
        p.title
          ? "Dados preenchidos a partir do link. Confira o preço antes de publicar."
          : "A loja não deixou ler os dados automaticamente. Preencha à mão.",
      );
    });
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4">
      <h2 className="text-lg font-semibold">Nova oferta manual</h2>
      <div className="flex gap-2">
        <input name="affiliate_url" placeholder="Cole aqui o link de afiliado" className={input} required />
        <button
          type="button"
          onClick={fill}
          disabled={loading}
          className="shrink-0 rounded-lg border border-orange-500 px-3 text-sm font-medium text-orange-600 hover:bg-orange-50 disabled:opacity-50"
        >
          {loading ? "Lendo..." : "Preencher"}
        </button>
      </div>
      {hint ? <p className="text-xs text-zinc-500">{hint}</p> : null}
      <input name="title" placeholder="Título" className={input} required />
      <div className="grid grid-cols-2 gap-2">
        <input name="price" placeholder="Preço (ex: 199,90)" className={input} required inputMode="decimal" />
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
