import { JsonLd } from "@/components/JsonLd";
import { OfferRow, RowSkeleton } from "@/components/OfferCard";
import { Prose } from "@/components/Prose";
import { Section } from "@/components/Section";
import { getCategory } from "@/lib/catalog";
import { getGuide, GUIDES, type Guide } from "@/lib/guides";
import { listForGuide, toCard } from "@/lib/offers";
import { articleData, breadcrumbData } from "@/lib/structured-data";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guias/[slug]">): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) return {};
  return { title: guide.title, description: guide.description, alternates: { canonical: `/guias/${guide.slug}` } };
}

/** Menos que isso, a vitrine fica vazia demais e não aparece. */
const MIN_OFFERS = 3;

async function GuideOffers({ filter }: { filter: NonNullable<Guide["offers"]> }) {
  // Só na visita: no build, estas buscas por texto passavam do tempo limite do banco e impediam a publicação.
  await connection();
  const offers = await listForGuide(filter).catch((err: Error) => {
    console.error("Ofertas do guia não carregaram:", err.message);
    return [];
  });
  if (offers.length < MIN_OFFERS) return null;
  return (
    <div className="mt-10">
      <Section title={filter.title}>
        <p className="-mt-2 mb-4 text-sm text-zinc-600">
          Seleção automática entre as ofertas das lojas parceiras, com links de afiliado. Não testamos estes produtos:
          use os critérios acima para decidir.
        </p>
        <OfferRow label={filter.title} offers={offers.map(toCard)} />
      </Section>
    </div>
  );
}

/** "2026-12-28" -> "28/12/2026", sem passar por fuso horário. */
const day = (iso: string) => iso.split("-").reverse().join("/");

export default async function GuidePage({ params }: PageProps<"/guias/[slug]">) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();
  const category = guide.category ? getCategory(guide.category) : undefined;
  const others = GUIDES.filter((g) => g.slug !== guide.slug);
  return (
    <>
      <JsonLd data={articleData(guide)} />
      <JsonLd data={breadcrumbData([{ name: "Guias de compra", path: "/guias" }, { name: guide.title, path: `/guias/${guide.slug}` }])} />
      <nav aria-label="Caminho" className="mx-auto mb-3 max-w-3xl text-sm text-zinc-500">
        <Link href="/" className="hover:underline">Início</Link> / <Link href="/guias" className="hover:underline">Guias de compra</Link>
      </nav>
      <Prose title={guide.title}>
        <p className="text-sm text-zinc-500">
          Por <Link href="/sobre">equipe do Ofertamos</Link>. Atualizado em <time dateTime={guide.updated}>{day(guide.updated)}</time>.
        </p>
        <p className="rounded-xl border-l-4 border-destaque bg-destaque/10 p-4 text-zinc-900">{guide.answer}</p>
        {guide.sections.map((s) => (
          <section key={s.title} className="space-y-3">
            <h2>{s.title}</h2>
            {s.list ? <ul>{s.list.map((item) => <li key={item}>{item}</li>)}</ul> : null}
            {s.text?.map((t) => <p key={t}>{t}</p>)}
          </section>
        ))}
        {guide.sources ? (
          <section className="space-y-3">
            <h2>Fontes</h2>
            <ul>
              {guide.sources.map((s) => (
                <li key={s.url}><a href={s.url} target="_blank" rel="noopener">{s.label}</a></li>
              ))}
            </ul>
          </section>
        ) : null}
        {category ? (
          <p><Link href={`/categoria/${category.slug}`}>Ver todas as ofertas de {category.name}</Link></p>
        ) : null}
      </Prose>
      {guide.offers ? (
        <Suspense fallback={<div className="mt-10"><RowSkeleton /></div>}>
          <GuideOffers filter={guide.offers} />
        </Suspense>
      ) : null}
      <div className="mx-auto mt-10 max-w-3xl">
        <h2 className="mb-3 text-lg font-bold">Outros guias</h2>
        <ul className="space-y-2 text-sm">
          {others.map((g) => (
            <li key={g.slug}><Link href={`/guias/${g.slug}`} className="font-medium text-marca hover:underline">{g.title}</Link></li>
          ))}
        </ul>
      </div>
    </>
  );
}
