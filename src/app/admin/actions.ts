"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { isAdminAuthorization } from "@/lib/admin-auth";
import { categorize, detectSource, getCategory, STORE_NAMES, slugify } from "@/lib/catalog";
import { parsePrice } from "@/lib/format";
import { OFFERS_TAG } from "@/lib/offers";
import { getAdminClient } from "@/lib/supabase";

async function requireAdmin() {
  const h = await headers();
  if (!isAdminAuthorization(h.get("authorization"))) throw new Error("Não autorizado");
}

export interface FormState {
  ok: boolean;
  message: string;
}

export async function createOfferAction(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();

  const affiliateUrl = String(form.get("affiliate_url") ?? "").trim();
  const title = String(form.get("title") ?? "").trim();
  const price = parsePrice(form.get("price"));
  const oldPrice = parsePrice(form.get("old_price"));
  const source = detectSource(affiliateUrl);

  if (!/^https:\/\//.test(affiliateUrl)) return { ok: false, message: "Cole o link de afiliado completo (https://...)." };
  if (!source) return { ok: false, message: "Esse link não é de uma loja conhecida (Mercado Livre, Magalu, Amazon, Shopee, AliExpress, Shein)." };
  if (!title) return { ok: false, message: "Informe o título da oferta." };
  const isAmazon = source === "amazon";
  if (!price) return { ok: false, message: "Informe o preço." };

  // Todo anúncio precisa ter foto (Arli, 27/12/2026). A Amazon não permite guardar foto sem a API.
  const imageUrl = String(form.get("image_url") ?? "").trim();
  if (isAmazon) return { ok: false, message: "A Amazon só libera foto pela API dela, e todo anúncio precisa ter foto." };
  if (!/^https?:\/\//.test(imageUrl)) return { ok: false, message: "Informe o endereço da foto (https://...)." };

  const categoryInput = String(form.get("category") ?? "");
  const category = getCategory(categoryInput)?.slug ?? categorize(title);
  const storeName = STORE_NAMES[source];

  const { error } = await getAdminClient()
    .from("offers")
    .upsert(
      {
        source,
        external_id: createHash("sha1").update(affiliateUrl).digest("hex").slice(0, 20),
        title,
        price,
        old_price: oldPrice && oldPrice > price ? oldPrice : null,
        image_url: imageUrl,
        store_name: storeName,
        store_slug: slugify(storeName),
        category_slug: category,
        affiliate_url: affiliateUrl,
        coupon_code: String(form.get("coupon_code") ?? "").trim() || null,
        featured: form.get("featured") === "on",
        manual: true,
        active: true,
        last_seen_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "source,external_id" },
    );
  if (error) return { ok: false, message: `Erro ao salvar: ${error.message}` };

  updateTag(OFFERS_TAG);
  return { ok: true, message: "Oferta publicada!" };
}

async function updateOffer(id: string, values: Record<string, unknown>) {
  await requireAdmin();
  const { error } = await getAdminClient().from("offers").update(values).eq("id", id);
  if (error) throw new Error(error.message);
  updateTag(OFFERS_TAG);
}

export async function setActiveAction(id: string, active: boolean) {
  await updateOffer(id, { active });
}

export async function setFeaturedAction(id: string, featured: boolean) {
  await updateOffer(id, { featured });
}

/** Origem conferida por uma pessoa na página da loja, para lojas cuja API não informa (ex.: Shopee, Shein). */
export async function setShipsFromBrazilAction(id: string, value: boolean) {
  await updateOffer(id, { ships_from_brazil: value, origin_checked_at: new Date().toISOString() });
}

export interface PrefillState {
  ok: boolean;
  message: string;
  title?: string;
  price?: string;
  oldPrice?: string;
  imageUrl?: string;
}

const brl = (n: number | null) => (n == null ? "" : n.toFixed(2).replace(".", ","));

/** Preenche título, preço e foto de um link do Mercado Livre pela API oficial. */
export async function prefillMercadoLivreAction(affiliateUrl: string): Promise<PrefillState> {
  await requireAdmin();
  const url = affiliateUrl.trim();
  if (detectSource(url) !== "mercadolivre") {
    return { ok: false, message: "O preenchimento automático funciona só com links do Mercado Livre." };
  }
  try {
    const { mlPrefill } = await import("@/lib/sources/mercadolivre");
    const d = await mlPrefill(url);
    return {
      ok: true,
      message: "Dados trazidos do Mercado Livre. Confira e publique.",
      title: d.title,
      price: brl(d.price),
      oldPrice: d.oldPrice && d.price && d.oldPrice > d.price ? brl(d.oldPrice) : "",
      imageUrl: d.imageUrl ?? "",
    };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Não foi possível buscar os dados." };
  }
}
