"use client";

import { ChevronLeft, ChevronRight, Flame } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { discountPercent, formatPrice } from "@/lib/format";
import { soldAt } from "@/lib/store-label";
import type { CardOffer } from "@/lib/types";
import { OfferImage } from "./OfferCard";

export type Slide = {
  tag: string;
  title: string;
  highlight: string;
  text: string;
  cta: string;
  href: string;
  tone: keyof typeof TONES;
  /** Produtos do banner. Aparecem três (um no celular, para o banner ficar baixo); os outros cobrem foto que não abre. */
  offers?: CardOffer[];
};

const YELLOW_CTA = "bg-destaque text-zinc-900";

const TONES = {
  marca: { bg: "from-marca to-marca-escuro text-white", highlight: "text-destaque", cta: YELLOW_CTA },
  destaque: { bg: "from-destaque to-amber-400 text-zinc-900", highlight: "text-marca-escuro", cta: "bg-marca text-white" },
  escuro: { bg: "from-slate-800 to-blue-950 text-white", highlight: "text-destaque", cta: YELLOW_CTA },
  queima: { bg: "from-zinc-950 to-zinc-900 text-white", highlight: "text-destaque", cta: YELLOW_CTA },
  rosa: { bg: "from-rose-700 to-pink-900 text-white", highlight: "text-destaque", cta: YELLOW_CTA },
};

const TILES = 3;

function Tiles({ offers, load, priority }: { offers: CardOffer[]; load: boolean; priority: boolean }) {
  const [broken, setBroken] = useState<string[]>([]);
  const shown = offers.filter((o) => !broken.includes(o.id!)).slice(0, TILES);
  return (
    <ul className="grid gap-2 md:grid-cols-3 md:gap-3">
      {shown.map((o, k) => {
        const discount = discountPercent(o.price, o.old_price);
        return (
          <li key={o.id} className={k > 0 ? "hidden min-w-0 md:block" : "min-w-0"}>
            <Link
              href={`/oferta/${o.id}`}
              title={o.title}
              className="block rounded-xl bg-white p-1.5 text-zinc-900 shadow-lg transition hover:-translate-y-1 md:rounded-2xl md:p-2"
            >
              <span className="relative block aspect-square">
                {load ? (
                  <OfferImage
                    offer={o}
                    priority={priority && k === 0}
                    className="h-full w-full rounded-lg"
                    onBroken={() => setBroken((b) => (b.includes(o.id!) ? b : [...b, o.id!]))}
                  />
                ) : null}
                {discount ? (
                  <span className="absolute left-0 top-0 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white md:text-sm">
                    -{discount}%
                  </span>
                ) : null}
              </span>
              <span className="mt-1.5 hidden truncate text-xs text-zinc-600 md:block">{o.title}</span>
              {o.old_price ? (
                <span className="hidden text-[11px] text-zinc-500 line-through md:block">{formatPrice(o.old_price)}</span>
              ) : null}
              {o.price != null ? (
                <span className="mt-1 block text-sm font-extrabold leading-tight md:mt-0 md:text-xl">{formatPrice(o.price)}</span>
              ) : null}
              <span className="block truncate text-[10px] text-zinc-500">{soldAt(o)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function SlideView({ slide: s, active, load, priority }: { slide: Slide; active: boolean; load: boolean; priority: boolean }) {
  const tone = TONES[s.tone];
  const offers = s.offers ?? [];
  return (
    <div
      inert={!active}
      className={`relative col-start-1 row-start-1 overflow-hidden rounded-2xl bg-gradient-to-br transition-opacity duration-500 motion-reduce:transition-none ${tone.bg} ${
        active ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full bg-white/10" aria-hidden />
      {offers.length === 0 ? (
        <div className="pointer-events-none absolute right-8 top-1/2 hidden -translate-y-1/2 select-none text-[11rem] font-black leading-none opacity-15 md:block" aria-hidden>
          %
        </div>
      ) : null}
      <div
        className={`relative grid h-full content-center items-center gap-3 px-4 pb-7 pt-4 md:min-h-80 md:px-16 md:pb-20 md:pt-8 ${
          offers.length ? "grid-cols-[minmax(0,1fr)_7.25rem] md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:gap-8" : ""
        }`}
      >
        <div className="flex flex-col gap-2 md:gap-3">
          <span className="flex w-fit items-center gap-1 rounded-full bg-black/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider md:text-xs">
            {s.tone === "queima" ? <Flame className="h-4 w-4 fill-orange-500 text-orange-500" aria-hidden /> : null}
            {s.tag}
          </span>
          <h2 className="max-w-2xl text-xl font-extrabold leading-tight sm:text-3xl lg:text-4xl">
            {s.title} <span className={tone.highlight}>{s.highlight}</span>
          </h2>
          <p className="hidden max-w-xl opacity-90 md:block">{s.text}</p>
          <Link
            href={s.href}
            className={`w-fit rounded-lg px-3.5 py-2 text-sm font-bold shadow-sm transition hover:brightness-95 md:mt-1 md:px-5 md:py-2.5 md:text-base ${tone.cta}`}
          >
            {s.cta}
          </Link>
        </div>
        {offers.length ? <Tiles offers={offers} load={load} priority={priority} /> : null}
      </div>
    </div>
  );
}

/** Banner rotativo da página inicial: um destaque por vez, com setas e bolinhas. */
export function HeroBanner({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  /** Até qual banner as fotos já foram pedidas: o atual e o próximo, para não baixar todas de uma vez. */
  const [seen, setSeen] = useState<number[]>([0]);
  const [paused, setPaused] = useState(false);
  /** Quem mexeu no banner manda: ele para de trocar sozinho. */
  const [touched, setTouched] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const n = slides.length;

  const show = (k: number) => {
    const to = (k + n) % n;
    setTouched(true);
    setI(to);
    setSeen((v) => (v.includes(to) ? v : [...v, to]));
  };

  useEffect(() => {
    if (paused || touched || n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => {
      const to = (i + 1) % n;
      setI(to);
      setSeen((v) => (v.includes(to) ? v : [...v, to]));
    }, 6000);
    return () => clearTimeout(t);
  }, [paused, touched, n, i]);

  const btn =
    "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-zinc-800 shadow hover:bg-white md:flex";

  return (
    <section
      className="relative touch-pan-y"
      aria-roledescription="carrossel"
      aria-label="Destaques"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        const from = touchStart.current;
        touchStart.current = null;
        if (!from || n < 2) return;
        const dx = e.changedTouches[0].clientX - from.x;
        const dy = e.changedTouches[0].clientY - from.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) show(dx < 0 ? i + 1 : i - 1);
      }}
    >
      {/* Todos na mesma célula: a altura é a do maior e a página não pula na troca. */}
      <div className="grid">
        {slides.map((s, k) => (
          <SlideView
            key={s.href + k}
            slide={s}
            active={k === i}
            priority={k === 0}
            load={seen.includes(k) || k === (i + 1) % n}
          />
        ))}
      </div>
      {n > 1 ? (
        <>
          <button type="button" className={`${btn} left-3`} aria-label="Banner anterior" onClick={() => show(i - 1)}>
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </button>
          <button type="button" className={`${btn} right-3`} aria-label="Próximo banner" onClick={() => show(i + 1)}>
            <ChevronRight className="h-5 w-5" aria-hidden />
          </button>
          <div className="absolute bottom-0.5 left-1/2 flex -translate-x-1/2 md:bottom-11">
            {slides.map((sl, k) => (
              <button
                key={sl.href + k}
                type="button"
                aria-label={`Banner ${k + 1}`}
                aria-current={k === i}
                onClick={() => show(k)}
                className="flex h-6 min-w-6 items-center justify-center"
              >
                <span className={`h-2 rounded-full ring-1 ring-black/10 transition-all ${k === i ? "w-6 bg-white" : "w-2 bg-white/50"}`} />
              </button>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
