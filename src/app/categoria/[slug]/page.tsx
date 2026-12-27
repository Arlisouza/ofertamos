import { InfiniteOffers } from "@/components/InfiniteOffers";
import { GridSkeleton } from "@/components/OfferCard";
import { CATEGORIES, getCategory } from "@/lib/catalog";
import { feedPage } from "@/lib/offers";
import type { Metadata } from "next";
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
        title: `Ofertas de ${category.name}`,
        description: `As melhores ofertas de ${category.name} hoje.`,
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
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Ofertas de {category.name}</h1>
      <Suspense fallback={<GridSkeleton />}>
        <CategoryOffers slug={slug} />
      </Suspense>
    </>
  );
}
