"use client";

import { useRef, useState, useTransition } from "react";
import { formatPrice } from "@/lib/format";
import type { ReelState } from "@/lib/instagram/reel";
import { isStory, type InstagramPost, type PostStatus, type Template } from "@/lib/instagram/types";
import { asCarouselAction, publishNowAction, retakeAction, savePostAction, setStatusAction, swapPostAction, type ActionResult } from "./actions";

const TEMPLATE: Record<Template, string> = {
  achado: "Achado do dia",
  queima: "Queima geral",
  brasil: "Fabricado no Brasil",
  lista: "Lista por tema",
  reel: "Reel com voz",
  ab: "Escolha A ou B",
  dica: "Dica de compra",
  cupons: "Cupons",
  story: "Story",
};

const STATUS: Record<PostStatus, { label: string; look: string }> = {
  rascunho: { label: "Esperando você", look: "bg-destaque text-zinc-900" },
  aprovado: { label: "Aprovado", look: "bg-emerald-600 text-white" },
  publicando: { label: "Publicando", look: "bg-zinc-700 text-white" },
  publicado: { label: "Publicado", look: "bg-zinc-900 text-white" },
  recusado: { label: "Recusado", look: "bg-zinc-200 text-zinc-700" },
  erro: { label: "Não saiu", look: "bg-marca text-white" },
};

const FIELD = "w-full rounded-lg border border-zinc-300 px-2.5 py-2 text-sm";
const LABEL = "mb-1 block text-xs font-semibold text-zinc-600";
const BUTTON = "rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-60";
const PLAIN = `${BUTTON} border border-zinc-300 bg-white hover:bg-zinc-50`;

export function PostCard({ post, images, reel, day, time, clicks }: { post: InstagramPost; images: string[]; reel: ReelState | null; day: string; time: string; clicks: number }) {
  const form = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const [page, setPage] = useState(0);

  const run = (action: () => Promise<ActionResult>) =>
    start(async () => {
      try {
        setResult(await action());
      } catch {
        setResult({ ok: false, message: "A conexão caiu. Atualize a página para ver como ficou." });
      }
    });
  const save = (approve: boolean) => run(() => savePostAction(post.id, approve, new FormData(form.current!)));

  const editing = post.status === "rascunho" || post.status === "erro";
  const story = isStory(post);
  const video = reel && reel !== "gerando" && "url" in reel ? reel.url : null;

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-3" aria-busy={pending}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">
          {TEMPLATE[post.template]} <span className="font-normal text-zinc-500">às {time}</span>
        </h3>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS[post.status].look}`}>{STATUS[post.status].label}</span>
      </div>

      {post.note ? <p className="rounded-lg bg-amber-50 p-2.5 text-sm text-amber-900">{post.note}</p> : null}

      {reel && !video ? (
        <p className="rounded-lg bg-zinc-100 p-2.5 text-sm text-zinc-700">
          {reel === "gerando"
            ? "O vídeo está na fila e costuma chegar em algumas horas. Por enquanto, veja os produtos."
            : `O vídeo não ficou pronto: ${"error" in reel ? reel.error : ""} Mude a fala, grave outra vez ou troque a oferta.`}
        </p>
      ) : null}

      {video ? (
        <video src={video} controls playsInline preload="metadata" width={1080} height={1920} className="mx-auto w-2/3 rounded-lg border border-zinc-200 bg-zinc-100" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- arte gerada na hora
        <img
          src={images[page]}
          alt={`Arte: ${post.headline.replaceAll("\n", " ")}`}
          width={1080}
          height={story ? 1920 : 1350}
          loading="lazy"
          className={`mx-auto rounded-lg border border-zinc-200 bg-zinc-100 ${story ? "w-2/3" : "w-full"}`}
        />
      )}
      {images.length > 1 && !video ? (
        <div className="flex justify-center gap-2">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setPage(i)}
              aria-current={i === page}
              className={`h-9 w-9 rounded-full text-sm font-semibold ${i === page ? "bg-marca text-white" : "bg-zinc-100 hover:bg-zinc-200"}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      ) : null}

      {editing ? (
        <form ref={form} onSubmit={(e) => { e.preventDefault(); save(false); }} className="flex flex-1 flex-col gap-3">
          <label>
            <span className={LABEL}>Frase da arte (até 3 linhas)</span>
            <textarea name="headline" rows={post.headline.split("\n").length} defaultValue={post.headline} className={FIELD} />
          </label>
          {reel ? (
            <label>
              <span className={LABEL}>Fala de abertura ({"{teto}"} vira o preço máximo)</span>
              <textarea name="narration" rows={2} defaultValue={post.narration ?? ""} className={FIELD} />
            </label>
          ) : null}
          {story ? null : (
            <label>
              <span className={LABEL}>Legenda</span>
              <textarea name="caption" rows={9} maxLength={2200} defaultValue={post.caption} className={FIELD} />
            </label>
          )}
          {post.offers.length > 0 ? (
            <details className="rounded-lg border border-zinc-200 p-2.5 text-sm">
              <summary className="cursor-pointer font-semibold">{post.offers.length === 1 ? "Produto e foto" : `${post.offers.length} produtos e fotos`}</summary>
              <div className="mt-3 space-y-5">
                {post.offers.map((o, i) => (
                  <fieldset key={o.id} className="space-y-2">
                    <a href={`/oferta/${o.id}`} target="_blank" className="line-clamp-2 hover:underline">
                      {o.title}
                    </a>
                    <p className="font-semibold">{formatPrice(o.price)}</p>
                    {post.template === "lista" || reel ? (
                      <label className="block">
                        <span className={LABEL}>Frase desta página</span>
                        <textarea name={`offer-${i}`} rows={3} defaultValue={o.headline} className={FIELD} />
                      </label>
                    ) : null}
                    {reel ? (
                      <label className="block">
                        <span className={LABEL}>Fala deste produto ({"{preço}"} vira o preço)</span>
                        <textarea name={`say-${i}`} rows={3} defaultValue={o.say} className={FIELD} />
                      </label>
                    ) : null}
                    <Slider name={`zoom-${i}`} label="Aproximar a foto" min={0.7} max={3} step={0.01} value={o.zoom} />
                    <Slider name={`x-${i}`} label="Mais para a direita" value={o.x} />
                    <Slider name={`y-${i}`} label="Mais para baixo" value={o.y} />
                  </fieldset>
                ))}
              </div>
            </details>
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            <label>
              <span className={LABEL}>Dia</span>
              <input type="date" name="day" defaultValue={day} required className={FIELD} />
            </label>
            <label>
              <span className={LABEL}>Horário de Brasília</span>
              <input type="time" name="time" defaultValue={time} required className={FIELD} />
            </label>
          </div>
          <div className="mt-auto flex flex-wrap gap-2 pt-1">
            <button type="button" disabled={pending} onClick={() => save(true)} className={`${BUTTON} bg-emerald-600 text-white hover:bg-emerald-700`}>
              Aprovar
            </button>
            <button type="submit" disabled={pending} className={PLAIN}>Salvar e ver a arte</button>
            {post.offers.length > 0 ? (
              <button type="button" disabled={pending} onClick={() => run(() => swapPostAction(post.id))} className={PLAIN}>Trocar oferta</button>
            ) : null}
            {reel ? (
              <>
                {reel === "gerando" ? null : (
                  <button type="button" disabled={pending} onClick={() => run(() => retakeAction(post.id))} className={PLAIN}>Gravar outra vez</button>
                )}
                <button type="button" disabled={pending} onClick={() => run(() => asCarouselAction(post.id))} className={PLAIN}>Trocar por carrossel</button>
              </>
            ) : null}
            <button type="button" disabled={pending} onClick={() => run(() => setStatusAction(post.id, "recusado"))} className={PLAIN}>Recusar</button>
          </div>
        </form>
      ) : (
        <>
          {post.caption ? <p className="whitespace-pre-line text-sm text-zinc-700">{post.caption}</p> : null}
          {post.status === "publicado" ? (
            <p className="mt-auto text-sm font-semibold">
              {clicks === 1 ? "1 clique" : `${clicks} cliques`} nos produtos pela página do Instagram em 7 dias
            </p>
          ) : (
            <div className="mt-auto flex flex-wrap gap-2 pt-1">
              {post.status === "aprovado" ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => run(() => publishNowAction(post.id))}
                  className={`${BUTTON} bg-marca text-white hover:bg-marca-escuro`}
                >
                  Publicar agora
                </button>
              ) : null}
              <button type="button" disabled={pending} onClick={() => run(() => setStatusAction(post.id, "rascunho"))} className={PLAIN}>
                Voltar para revisão
              </button>
            </div>
          )}
        </>
      )}
      <p role="status" className={`text-sm empty:hidden ${result && !result.ok ? "text-marca-escuro" : "text-zinc-600"}`}>
        {pending ? "Um instante..." : result?.message}
      </p>
    </article>
  );
}

function Slider({ name, label, value, min = 0, max = 100, step = 1 }: { name: string; label: string; value: number; min?: number; max?: number; step?: number }) {
  return (
    <label className="block">
      <span className={LABEL}>{label}</span>
      <input type="range" name={name} min={min} max={max} step={step} defaultValue={value} className="w-full accent-marca" />
    </label>
  );
}
