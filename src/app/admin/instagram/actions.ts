"use server";

import { revalidatePath, updateTag } from "next/cache";
import { at, dayOf, isDay } from "@/lib/instagram/dates";
import { igStatus } from "@/lib/instagram/api";
import { prepareDay, recompose } from "@/lib/instagram/prepare";
import { publishPost, reschedule } from "@/lib/instagram/publish";
import { getPost, INSTAGRAM_TAG, updatePost } from "@/lib/instagram/store";
import type { InstagramPost, PostStatus } from "@/lib/instagram/types";
import { requireAdmin } from "@/lib/require-admin";

export interface ActionResult {
  ok: boolean;
  message: string;
}

const PATH = "/admin/instagram";
/** Limite de legenda do Instagram. */
const CAPTION_MAX = 2200;
const EDITABLE: PostStatus[] = ["rascunho", "erro"];
const MOVED: ActionResult = { ok: false, message: "Este post já mudou de situação. Atualize a página." };

const done = (message: string): ActionResult => {
  revalidatePath(PATH);
  return { ok: true, message };
};

async function guard(run: () => Promise<ActionResult>): Promise<ActionResult> {
  await requireAdmin();
  try {
    return await run();
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Algo deu errado. Tente de novo." };
  }
}

/** Prepara um dia por vez: o endereço do site corta pedidos com mais de 60 segundos. */
export async function prepareDayAction(plus: number): Promise<ActionResult & { created: number }> {
  let created = 0;
  const result = await guard(async () => {
    if (!Number.isInteger(plus) || plus < 0 || plus > 7) return { ok: false, message: "Dia inválido." };
    created = await prepareDay(dayOf(new Date(), plus));
    return done("");
  });
  return { ...result, created };
}

const percent = (value: FormDataEntryValue | null, fallback: number, min: number, max: number) => {
  const n = Number(value ?? fallback);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** Lê o formulário do cartão. Devolve uma frase quando algo impede de salvar. */
function readForm(post: InstagramPost, form: FormData): Partial<InstagramPost> | string {
  const text = (name: string) => String(form.get(name) ?? "").replace(/\r\n/g, "\n").trim();
  const headline = text("headline");
  const caption = post.slot === "feed" ? text("caption") : "";
  if (!headline) return "Escreva a frase da arte.";
  if (headline.split("\n").length > 3) return "A frase da arte cabe em até 3 linhas.";
  if (caption.length > CAPTION_MAX) return `A legenda passou de ${CAPTION_MAX} caracteres.`;
  // Link de afiliado é publicidade: o aviso não pode sair da legenda.
  if (post.slot === "feed" && post.template !== "dica" && !/^publicidade\b/i.test(caption)) {
    return "A legenda precisa começar com a palavra Publicidade.";
  }
  const day = text("day");
  const time = text("time");
  if (!isDay(day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return "Escolha o dia e o horário.";
  const offers = post.offers.map((o, i) => ({
    ...o,
    headline: post.template === "lista" ? text(`offer-${i}`) || o.headline : headline,
    zoom: percent(form.get(`zoom-${i}`), o.zoom, 0.7, 3),
    x: percent(form.get(`x-${i}`), o.x, 0, 100),
    y: percent(form.get(`y-${i}`), o.y, 0, 100),
  }));
  return { headline, offers, ...reschedule(caption, at(day, time)) };
}

export async function savePostAction(id: string, approve: boolean, form: FormData): Promise<ActionResult> {
  return guard(async () => {
    const post = await getPost(id);
    if (!post) return { ok: false, message: "Post não encontrado." };
    const values = readForm(post, form);
    if (typeof values === "string") return { ok: false, message: values };
    if (approve && Date.parse(values.scheduled_at!) < Date.now()) return { ok: false, message: "Esse horário já passou. Escolha outro." };
    const saved = await updatePost(id, EDITABLE, { ...values, note: null, status: approve ? "aprovado" : "rascunho" });
    return saved ? done(approve ? "Aprovado." : "Salvo.") : MOVED;
  });
}

export async function swapPostAction(id: string): Promise<ActionResult> {
  return guard(async () => {
    const post = await getPost(id);
    if (!post) return { ok: false, message: "Post não encontrado." };
    const values = await recompose(post);
    if (!values) return { ok: false, message: "Não achei outra oferta boa agora. Tente depois da próxima sincronização." };
    return (await updatePost(id, EDITABLE, { ...values, note: null, status: "rascunho" })) ? done("Oferta trocada.") : MOVED;
  });
}

/** Recusar, voltar para revisão ou recuperar um post que ficou parado no meio da publicação. */
export async function setStatusAction(id: string, to: "recusado" | "rascunho"): Promise<ActionResult> {
  return guard(async () => {
    const from: PostStatus[] = to === "recusado" ? EDITABLE : ["aprovado", "recusado", "publicando"];
    return (await updatePost(id, from, { status: to })) ? done(to === "recusado" ? "Recusado." : "De volta para revisão.") : MOVED;
  });
}

/** Publica na hora um post que já foi aprovado. */
export async function publishNowAction(id: string): Promise<ActionResult> {
  return guard(async () => {
    if ((await igStatus()) !== "conectado") return { ok: false, message: "Conecte o Instagram primeiro." };
    const post = await getPost(id);
    if (!post || post.status !== "aprovado") return MOVED;
    const moved = reschedule(post.caption, new Date());
    if (!(await updatePost(id, ["aprovado"], moved))) return MOVED;
    const outcome = await publishPost({ ...post, ...moved });
    updateTag(INSTAGRAM_TAG);
    switch (outcome) {
      case "publicado":
        return done("Publicado no Instagram.");
      case "voltou":
        revalidatePath(PATH);
        return { ok: false, message: "O preço mudou, então o post voltou para você conferir." };
      default:
        revalidatePath(PATH);
        return { ok: false, message: "Não foi publicado. Veja o aviso no post." };
    }
  });
}
