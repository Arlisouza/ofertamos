"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export type Slide = {
  tag: string;
  title: string;
  highlight: string;
  text: string;
  cta: string;
  href: string;
  tone: "marca" | "destaque" | "escuro";
};

const TONES = {
  marca: "from-marca to-marca-escuro text-white",
  destaque: "from-destaque to-amber-400 text-zinc-900",
  escuro: "from-zinc-900 to-zinc-800 text-white",
};

/** Banner rotativo da página inicial: um destaque por vez, com setas e bolinhas. */
export function HeroBanner({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;

  useEffect(() => {
    if (paused || n < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 6000);
    return () => clearInterval(t);
  }, [paused, n]);

  const s = slides[i];
  const btn =
    "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-zinc-800 shadow hover:bg-white md:flex";

  return (
    <section
      className="relative"
      aria-roledescription="carrossel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${TONES[s.tone]}`}>
        <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full bg-white/10" aria-hidden />
        <div className="pointer-events-none absolute -bottom-20 right-40 h-48 w-48 rounded-full bg-white/10" aria-hidden />
        <div className="pointer-events-none absolute right-8 top-1/2 hidden -translate-y-1/2 select-none text-[11rem] font-black leading-none opacity-15 md:block" aria-hidden>
          %
        </div>
        <div className="relative flex min-h-56 flex-col justify-center gap-3 px-6 pb-24 pt-8 md:min-h-72 md:px-16 md:pb-20">
          <span className="w-fit rounded-full bg-black/15 px-3 py-1 text-xs font-bold uppercase tracking-wider">
            {s.tag}
          </span>
          <h2 className="max-w-2xl text-3xl font-extrabold leading-tight md:text-5xl">
            {s.title} <span className={s.tone === "destaque" ? "text-marca" : "text-destaque"}>{s.highlight}</span>
          </h2>
          <p className="max-w-xl opacity-90 md:text-lg">{s.text}</p>
          <Link
            href={s.href}
            className={`mt-1 w-fit rounded-lg px-5 py-2.5 font-bold shadow-sm transition hover:brightness-95 ${
              s.tone === "destaque" ? "bg-marca text-white" : "bg-destaque text-zinc-900"
            }`}
          >
            {s.cta}
          </Link>
        </div>
      </div>
      {n > 1 ? (
        <>
          <button type="button" className={`${btn} left-3`} aria-label="Banner anterior" onClick={() => setI((i - 1 + n) % n)}>
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </button>
          <button type="button" className={`${btn} right-3`} aria-label="Próximo banner" onClick={() => setI((i + 1) % n)}>
            <ChevronRight className="h-5 w-5" aria-hidden />
          </button>
          <div className="absolute bottom-14 left-1/2 flex -translate-x-1/2 gap-1.5 md:bottom-16">
            {slides.map((sl, k) => (
              <button
                key={sl.href + k}
                type="button"
                aria-label={`Banner ${k + 1}`}
                aria-current={k === i}
                onClick={() => setI(k)}
                className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-white" : "w-2 bg-white/50"}`}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
