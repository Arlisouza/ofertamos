import { JsonLd } from "@/components/JsonLd";
import { InfiniteOffers } from "@/components/InfiniteOffers";
import { GridSkeleton } from "@/components/OfferCard";
import { CATEGORIES, getCategory } from "@/lib/catalog";
import { GUIDES } from "@/lib/guides";
import { breadcrumbData } from "@/lib/structured-data";
import { feedPage } from "@/lib/offers";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/categoria/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategory(slug);
  return category
    ? {
        title: `Ofertas de ${category.name} hoje`,
        description: category.intro,
        alternates: { canonical: `/categoria/${slug}` },
      }
    : {};
}

async function CategoryOffers({ slug }: { slug: string }) {
  return (
    <InfiniteOffers
      first={await feedPage({ category: slug })}
      params={{ categoria: slug }}
      empty="Nenhuma oferta nesta categoria agora."
    />
  );
}

export default async function CategoryPage({ params }: PageProps<"/categoria/[slug]">) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();
  const guides = GUIDES.filter((g) => g.category === slug);
  return (
    <>
      <JsonLd data={breadcrumbData([{ name: category.name, path: `/categoria/${slug}` }])} />
      <h1 className="text-2xl font-bold">Ofertas de {category.name}</h1>
      <p className="mt-1 max-w-3xl text-sm text-zinc-600">{category.intro}</p>
      {guides.length ? (
        <p className="mt-2 text-sm text-zinc-600">
          Guias:{" "}
          {guides.map((g, i) => (
            <span key={g.slug}>
              {i > 0 ? " · " : null}
              <Link href={`/guias/${g.slug}`} className="font-medium text-marca hover:underline">{g.title}</Link>
            </span>
          ))}
        </p>
      ) : null}
      <div className="mb-4" />
      <Suspense fallback={<GridSkeleton />}>
        <CategoryOffers slug={slug} />
      </Suspense>
    </>
  );
}
