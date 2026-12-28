"use client";

import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { discountPercent, formatPrice } from "@/lib/format";
import { CTA_CLASS, hidesPrice, soldAt } from "@/lib/store-label";
import type { StoryOffer } from "@/lib/types";
import { StoreButton } from "./StoreButton";

/** Foto pequena do CDN do AliExpress: a original tem centenas de KB e aqui aparece com 72 px. */
function thumb(url: string): string {
  return /^https:\/\/[^/]*\.(alicdn|aliexpress-media)\.com\/.*\.(jpe?g|png)$/i.test(url) ? `${url}_220x220.jpg` : url;
}

/**
 * Linha de stories com vídeos de produtos (Arli, 27/12/2026).
 * A linha carrega só fotos pequenas. O vídeo só é baixado quando a pessoa abre o story, um de cada vez.
 */
export function Stories({ offers }: { offers: StoryOffer[] }) {
  const [open, setOpen] = useState<number | null>(null);
  /** Vídeo ou foto que não abriu: o produto sai da linha. */
  const [broken, setBroken] = useState<string[]>([]);
  const list = offers.filter((o) => !broken.includes(o.id));
  const drop = (id: string) => setBroken((b) => (b.includes(id) ? b : [...b, id]));

  if (list.length === 0) return null;
  const current = open === null ? null : Math.min(open, list.length - 1);

  return (
    <section className="mb-8" aria-label="Vídeos de produtos">
      <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:gap-5 md:px-1 [&::-webkit-scrollbar]:hidden">
        {list.map((o, i) => (
          <li key={o.id} className="shrink-0">
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`Ver vídeo: ${o.title}`}
              className="group flex w-20 flex-col items-center gap-1 md:w-24"
            >
              <span className="relative rounded-full bg-gradient-to-tr from-destaque to-marca p-[3px]">
                {/* eslint-disable-next-line @next/next/no-img-element -- imagens vêm de muitas lojas diferentes */}
                <img
                  ref={(img) => {
                    if (img?.complete && img.currentSrc && img.naturalWidth === 0) drop(o.id);
                  }}
                  onError={() => drop(o.id)}
                  src={thumb(o.image_url)}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-[72px] w-[72px] rounded-full border-2 border-white bg-white object-cover md:h-[86px] md:w-[86px]"
                />
                <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-marca text-white">
                  <Play className="h-3 w-3 fill-current" aria-hidden />
                </span>
              </span>
              <span className="text-xs font-semibold text-zinc-800 group-hover:text-marca">
                {hidesPrice(o) || o.price == null ? "Ver vídeo" : formatPrice(o.price)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {current === null ? null : (
        <Viewer
          offers={list}
          index={current}
          onGo={(i) => setOpen(i >= list.length ? null : Math.max(0, i))}
          onClose={() => setOpen(null)}
          onBroken={drop}
        />
      )}
    </section>
  );
}

function Viewer({
  offers,
  index,
  onGo,
  onClose,
  onBroken,
}: {
  offers: StoryOffer[];
  index: number;
  /** Ir para um story; depois do último, fecha. */
  onGo: (index: number) => void;
  onClose: () => void;
  onBroken: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    // Sem isto, o navegador põe o foco (e o contorno) no primeiro botão.
    el?.focus();
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
      el?.close();
    };
  }, []);

  const offer = offers[index];

  // A troca de story remove o botão que estava em foco; sem isto o teclado para de funcionar.
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.contains(document.activeElement)) el.focus();
  }, [offer.id]);

  const arrow =
    "absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-zinc-800 hover:bg-white disabled:opacity-30 md:flex";

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-label="Vídeos de produtos"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") onGo(index + 1);
        if (e.key === "ArrowLeft") onGo(index - 1);
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/90 p-0 text-white outline-none"
    >
      <div className="relative mx-auto flex h-full max-w-[calc(100dvh*9/16)] flex-col max-md:max-w-none md:py-4">
        <Player
          key={offer.id}
          offer={offer}
          index={index}
          total={offers.length}
          muted={muted}
          onMuted={setMuted}
          onGo={onGo}
          onClose={onClose}
          onBroken={() => onBroken(offer.id)}
        />
        <button type="button" aria-label="Vídeo anterior" disabled={index === 0} onClick={() => onGo(index - 1)} className={`${arrow} -left-16`}>
          <ChevronLeft className="h-6 w-6" aria-hidden />
        </button>
        <button type="button" aria-label="Próximo vídeo" onClick={() => onGo(index + 1)} className={`${arrow} -right-16`}>
          <ChevronRight className="h-6 w-6" aria-hidden />
        </button>
      </div>
    </dialog>
  );
}

function Player({
  offer,
  index,
  total,
  muted,
  onMuted,
  onGo,
  onClose,
  onBroken,
}: {
  offer: StoryOffer;
  index: number;
  total: number;
  muted: boolean;
  onMuted: (muted: boolean) => void;
  onGo: (index: number) => void;
  onClose: () => void;
  onBroken: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const noPrice = hidesPrice(offer);
  const discount = noPrice ? null : discountPercent(offer.price, offer.old_price);
  const control = "flex h-11 w-11 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70";

  // Ao sair do story, interrompe o download do vídeo.
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (!el.getAttribute("src")) el.src = offer.video_url;
    // Navegador que não deixa tocar sozinho (economia de bateria): fica o botão de tocar.
    el.play().catch((err: Error) => {
      if (err.name === "NotAllowedError") setPaused(true);
    });
    return () => {
      el.pause();
      el.removeAttribute("src");
      el.load();
    };
  }, [offer.video_url]);

  return (
    <>
      <div className="relative min-h-0 flex-1 overflow-hidden bg-black md:rounded-t-2xl">
        <video
          ref={video}
          poster={offer.image_url}
          muted={muted}
          playsInline
          onTimeUpdate={(e) => {
            const { currentTime, duration } = e.currentTarget;
            if (duration > 0) setProgress(currentTime / duration);
          }}
          onPlay={() => setPaused(false)}
          onPause={() => setPaused(true)}
          onEnded={() => onGo(index + 1)}
          onError={(e) => {
            // Sem endereço, o erro é só da limpeza ao sair do story.
            if (e.currentTarget.getAttribute("src")) onBroken();
          }}
          className="h-full w-full object-contain"
        />
        {/* Como nos stories: tocar à esquerda volta, à direita avança. */}
        {/* São div, e não button, para não receber foco: o iPhone desenhava o contorno azul no meio do vídeo. */}
        <div aria-hidden onClick={() => onGo(index - 1)} className="absolute inset-y-0 left-0 w-1/3 cursor-pointer [-webkit-tap-highlight-color:transparent]" />
        <div aria-hidden onClick={() => onGo(index + 1)} className="absolute inset-y-0 right-0 w-2/3 cursor-pointer [-webkit-tap-highlight-color:transparent]" />
        <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/60 to-transparent px-3 pb-6 pt-3">
          <div className="flex gap-1" aria-hidden>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/35">
                <span
                  className="block h-full bg-white"
                  style={{ width: `${i < index ? 100 : i === index ? progress * 100 : 0}%` }}
                />
              </span>
            ))}
          </div>
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              className={control}
              aria-label={paused ? "Tocar" : "Pausar"}
              onClick={() => {
                const el = video.current;
                if (el?.paused) el.play().catch(() => undefined);
                else el?.pause();
              }}
            >
              {paused ? <Play className="h-5 w-5" aria-hidden /> : <Pause className="h-5 w-5" aria-hidden />}
            </button>
            <button type="button" className={control} aria-label={muted ? "Ligar o som" : "Desligar o som"} onClick={() => onMuted(!muted)}>
              {muted ? <VolumeX className="h-5 w-5" aria-hidden /> : <Volume2 className="h-5 w-5" aria-hidden />}
            </button>
            <button type="button" className={control} aria-label="Fechar" onClick={onClose}>
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </div>
      </div>
      <div className="shrink-0 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-zinc-900 md:rounded-b-2xl">
        <p className="line-clamp-2 text-sm font-medium">{offer.title}</p>
        <div className="mt-2 flex items-center justify-between gap-3">
          {noPrice || offer.price == null ? null : (
            <p className="leading-tight">
              {discount && offer.old_price ? (
                <span className="block text-xs text-zinc-500">
                  <s>{formatPrice(offer.old_price)}</s> <strong className="text-red-600">-{discount}%</strong>
                </span>
              ) : null}
              <strong className="text-xl">{formatPrice(offer.price)}</strong>
            </p>
          )}
          <StoreButton offer={offer} className={`flex-1 rounded-lg px-4 py-3 text-center font-semibold ${CTA_CLASS}`} />
        </div>
        <p className="mt-1.5 text-center text-[11px] text-zinc-500">{soldAt(offer)}</p>
      </div>
    </>
  );
}
