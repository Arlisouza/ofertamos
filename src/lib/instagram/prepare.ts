import { isBlaze } from "@/lib/highlight";
import { getAdminClient } from "@/lib/supabase";
import { tipOf } from "./art";
import { at, dayOf, weekday, weekNumber } from "./dates";
import { fits, IDEAS, THEMES, type Idea, type ThemeId } from "./ideas";
import { allowedPhoto, checkPhoto, MAX_SPECKS } from "./photo";
import { insertPost, listPosts, type NewPost } from "./store";
import { couponsCaption, dealCaption, listCaption, roundCap, titleLines, versusCaption } from "./text";
import { isStory, type InstagramPost, type PostOffer, type Slot, type Template } from "./types";

/** Horário de cada vaga do dia, em Brasília. */
const TIMES: Record<Slot, string> = { "story-1": "12:00", reel: "12:30", "story-2": "17:00", feed: "19:00" };
export const SLOTS = Object.keys(TIMES) as Slot[];
/** Uma frase só se repete antes disso se as outras ideias não tiverem oferta boa. */
const REPEAT_IDEA_DAYS = 14;
/** Uma oferta não volta ao perfil antes disso. */
const REPEAT_DAYS = 30;
/** Produto que sobe ou desce de preço toda hora não rende: posts com item muito barato ou caro ficam de fora. */
const MIN_PRICE = 10;
const MAX_PRICE = 400;

/** Post das 19h. O reel com voz sai todo dia, em outra vaga. */
function feedTemplate(day: string): Template {
  switch (weekday(day)) {
    case 1:
      return "achado";
    case 2:
      return "lista";
    case 3:
      return "dica";
    case 4:
      return "achado";
    case 5:
      return "queima";
    case 6:
      return "ab";
    default:
      return weekNumber(day) % 2 ? "brasil" : "cupons";
  }
}

interface Choice {
  idea: Idea;
  offer: PostOffer;
}

/** Embaralha sempre igual para a mesma semente: dias diferentes começam por ideias diferentes. */
function shuffle<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return items
    .map((item) => {
      h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9;
      return { item, key: h >>> 0 };
    })
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item);
}

type Row = Pick<PostOffer, "id" | "title" | "price" | "old_price" | "image_url">;

async function candidates(idea: Idea, used: Set<string>, madeInBrazil: boolean): Promise<Row[]> {
  let q = getAdminClient()
    .from("offers")
    .select("id, title, price, old_price, image_url")
    .eq("source", "shopee")
    .eq("active", true)
    .gte("price", MIN_PRICE)
    .lte("price", MAX_PRICE)
    .textSearch("title", idea.search, { type: "websearch", config: "portuguese" })
    .limit(80);
  if (madeInBrazil) q = q.eq("made_in_brazil", true);
  const { data, error } = await q;
  if (error) throw new Error(`Erro ao buscar ofertas: ${error.message}`);
  return (data ?? [])
    .map((o) => ({ ...o, price: Number(o.price), old_price: o.old_price == null ? null : Number(o.old_price) }) as Row)
    .filter((o) => !used.has(o.id) && fits(idea, o.title) && allowedPhoto(o.image_url));
}

/** Melhor oferta de uma ideia: a de foto mais limpa entre as de maior desconto. */
async function best(idea: Idea, used: Set<string>, opts: { blaze?: boolean; madeInBrazil?: boolean }): Promise<Choice | null> {
  const off = (o: Row) => (o.old_price && o.old_price > o.price ? 1 - o.price / o.old_price : 0);
  const rows = (await candidates(idea, used, Boolean(opts.madeInBrazil)))
    .filter((o) => !opts.blaze || isBlaze(o))
    .sort((a, b) => off(b) - off(a))
    .slice(0, 10);
  const checked = await Promise.all(rows.map(async (offer) => ({ offer, photo: await checkPhoto(offer.image_url).catch(() => null) })));
  const [top] = checked
    .flatMap(({ offer, photo }) => (photo && photo.specks <= MAX_SPECKS ? [{ offer, photo, rank: photo.specks - (photo.white ? 30 : 0) }] : []))
    .sort((a, b) => a.rank - b.rank);
  if (!top) return null;
  // Em fundo branco, a foto um pouco menor evita que a bolinha corte o produto.
  return { idea, offer: { ...top.offer, headline: idea.headline, say: idea.say, zoom: top.photo.white ? 0.88 : 1, x: 50, y: 50 } };
}

/** Percorre as ideias em grupos até juntar `count` ofertas, uma por ideia. */
async function pick(ideas: Idea[], count: number, used: Set<string>, opts: { blaze?: boolean; madeInBrazil?: boolean } = {}): Promise<Choice[]> {
  const found: Choice[] = [];
  for (let i = 0; i < ideas.length && found.length < count; i += 4) {
    const batch = await Promise.all(ideas.slice(i, i + 4).map((idea) => best(idea, used, opts)));
    for (const p of batch) if (p && !found.some((f) => f.offer.id === p.offer.id)) found.push(p);
  }
  return found.slice(0, count);
}

type Draft = Pick<NewPost, "template" | "headline" | "caption" | "offers" | "narration">;

/** Monta um post para a vaga. `seed` muda quando a pessoa pede para trocar a oferta. */
async function compose(template: Template, day: string, when: Date, used: Used, seed: string): Promise<Draft | null> {
  const shuffled = shuffle(IDEAS, seed);
  const ideas = [...shuffled.filter((i) => !used.headlines.has(i.headline)), ...shuffled.filter((i) => used.headlines.has(i.headline))];
  switch (template) {
    case "dica": {
      const tip = tipOf(day);
      return { template, headline: tip.title.join("\n"), caption: tip.caption, offers: [] };
    }
    case "cupons":
      return { template, headline: "Cupom antes\ndo carrinho", caption: couponsCaption(), offers: [] };
    case "reel":
    case "lista": {
      const size = template === "reel" ? 3 : 4;
      const themes = shuffle(Object.keys(THEMES) as ThemeId[], seed);
      const last = (theme: ThemeId) => used.themes.get(theme) ?? "";
      for (const theme of themes.sort((a, b) => last(a).localeCompare(last(b)))) {
        const picks = await pick(ideas.filter((i) => i.theme === theme), size, used.offers);
        if (picks.length < 3) continue;
        const offers = picks.map((p) => p.offer);
        const cap = roundCap(offers.map((o) => o.price));
        return {
          template,
          headline: `${THEMES[theme].cover}\naté R$ ${cap}`,
          caption: listCaption(theme, offers, cap, when),
          offers,
          narration: template === "reel" ? THEMES[theme].say : null,
        };
      }
      return null;
    }
    case "ab": {
      const picks = await pick(ideas, 2, used.offers);
      if (picks.length < 2) return null;
      const offers = picks.map((p) => p.offer);
      return { template, headline: "Só pode levar um", caption: versusCaption(offers[0], offers[1], when), offers };
    }
    default: {
      const opts = { blaze: template === "queima", madeInBrazil: template === "brasil" };
      const [found] = await pick(ideas, 1, used.offers, opts);
      if (!found) return null;
      const { idea, offer } = found;
      return { template, headline: offer.headline || titleLines(offer.title), caption: dealCaption(idea, offer, when, opts.blaze), offers: [offer] };
    }
  }
}

/** Se o modelo do dia não tem oferta boa (ex.: nenhuma queima geral), a vaga vira um achado. A do reel fica vazia. */
async function composeOrDeal(template: Template, day: string, when: Date, used: Used, seed: string) {
  return (await compose(template, day, when, used, seed)) ??
    (template === "story" || template === "achado" || template === "reel" ? null : compose("achado", day, when, used, seed));
}

interface Used {
  offers: Set<string>;
  headlines: Set<string>;
  /** Último dia de cada tema em lista ou reel: o que saiu há mais tempo vem primeiro. */
  themes: Map<ThemeId, string>;
}

function markTheme(themes: Used["themes"], post: Pick<InstagramPost, "template" | "offers">, day: string) {
  if (post.template !== "reel" && post.template !== "lista") return;
  const theme = IDEAS.find((i) => post.offers.some((o) => o.headline === i.headline))?.theme;
  if (theme && day > (themes.get(theme) ?? "")) themes.set(theme, day);
}

/** O que já apareceu até perto de `day`, incluindo o que está na fila para os dias seguintes. */
function usedIn(posts: InstagramPost[], day: string): Used {
  const recent = dayOf(at(day, "12:00"), -REPEAT_IDEA_DAYS);
  const themes: Used["themes"] = new Map();
  for (const p of posts) markTheme(themes, p, p.day);
  return {
    themes,
    offers: new Set(posts.flatMap((p) => [...p.offers.map((o) => o.id), ...p.rejected])),
    headlines: new Set(posts.filter((p) => p.day >= recent).flatMap((p) => p.offers.map((o) => o.headline))),
  };
}

/** Preenche as vagas vazias de um dia. Devolve quantos posts criou; repetir a chamada não duplica nada. */
export async function prepareDay(day: string): Promise<number> {
  const posts = await listPosts(dayOf(at(day, "12:00"), -REPEAT_DAYS));
  const today = posts.filter((p) => p.day === day);
  const taken = new Set(today.map((p) => p.slot));
  // Até 31/12/2026 o reel de quinta ocupava a vaga das 19h: um por dia basta.
  if (today.some((p) => p.template === "reel")) taken.add("reel");
  const used = usedIn(posts, day);
  let created = 0;
  for (const slot of SLOTS) {
    const when = at(day, TIMES[slot]);
    if (taken.has(slot) || when.getTime() < Date.now()) continue;
    const template = slot === "feed" ? feedTemplate(day) : slot === "reel" ? "reel" : "story";
    const draft = await composeOrDeal(template, day, when, used, `${day}-${slot}`);
    if (!draft) continue;
    for (const o of draft.offers) {
      used.offers.add(o.id);
      used.headlines.add(o.headline);
    }
    markTheme(used.themes, draft, day);
    // Story não tem legenda.
    await insertPost({ ...draft, caption: isStory({ slot }) ? "" : draft.caption, day, slot, scheduled_at: when.toISOString() });
    created++;
  }
  return created;
}

/** Outra sugestão para a mesma vaga, sem repetir as ofertas que já apareceram nela. */
export async function recompose(post: InstagramPost): Promise<Partial<InstagramPost> | null> {
  const rejected = [...new Set([...post.rejected, ...post.offers.map((o) => o.id)])];
  const used = usedIn(await listPosts(dayOf(at(post.day, "12:00"), -REPEAT_DAYS)), post.day);
  const when = new Date(post.scheduled_at);
  const draft = await composeOrDeal(post.template, post.day, when, used, `${post.id}-${rejected.length}`);
  return draft && { narration: null, ...draft, caption: isStory(post) ? "" : draft.caption, rejected };
}
