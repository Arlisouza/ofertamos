import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { igStatus } from "@/lib/instagram/api";
import { pageCount } from "@/lib/instagram/art";
import { dayOf } from "@/lib/instagram/dates";
import { artPath } from "@/lib/instagram/publish";
import { canApprove, reelState } from "@/lib/instagram/reel";
import { clicksFromInstagram, listPosts } from "@/lib/instagram/store";
import { isDemoMode } from "@/lib/supabase";
import { ApproveAllButton } from "./ApproveAllButton";
import { PostCard } from "./PostCard";
import { PrepareButton } from "./PrepareButton";

export const metadata = { title: "Posts do Instagram", robots: { index: false, follow: false } };

const BOX = "rounded-xl border p-3 text-sm";

async function Connection({ searchParams }: { searchParams: Promise<{ conexao?: string }> }) {
  const [status, { conexao }] = await Promise.all([igStatus(), searchParams]);
  if (status === "conectado") {
    return <p className={`${BOX} border-emerald-200 bg-emerald-50 text-emerald-800`}>Instagram conectado. O que você aprovar sai no horário marcado.</p>;
  }
  if (status === "sem-chaves") {
    return (
      <p className={`${BOX} border-amber-200 bg-amber-50 text-amber-900`}>
        Instagram ainda não conectado: você já pode revisar e aprovar, mas nada é publicado. Para conectar, cadastre
        INSTAGRAM_APP_ID, INSTAGRAM_CONFIG_ID e INSTAGRAM_APP_SECRET no Cloud Run.
      </p>
    );
  }
  return (
    <p className={`${BOX} border-amber-200 bg-amber-50 text-amber-900`}>
      {conexao === "erro" ? "A conexão não deu certo. Tente de novo e marque a conta @ofertamos. " : ""}
      {status === "vencido" ? "A conexão com o Instagram venceu." : "Instagram ainda não conectado: nada é publicado."}{" "}
      {/* Endereço que redireciona para fora do site: precisa ser um link comum. */}
      <a href="/admin/instagram/conectar" className="font-semibold text-marca hover:underline">
        Conectar o @ofertamos
      </a>
    </p>
  );
}

const dayTitle = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

async function Queue({ searchParams }: { searchParams: Promise<{ conexao?: string }> }) {
  await connection();
  if (isDemoMode || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return <p className={`${BOX} border-amber-200 bg-amber-50 text-amber-900`}>Configure o Supabase para usar os posts do Instagram.</p>;
  }
  // Mostra também os últimos 7 dias, para ver o que saiu e quantos cliques trouxe.
  const [posts, clicks] = await Promise.all([listPosts(dayOf(new Date(), -7)), clicksFromInstagram()]);
  const today = dayOf(new Date());
  const upcoming = posts.filter((p) => p.day >= today || !["publicado", "recusado"].includes(p.status));
  const past = posts.filter((p) => !upcoming.includes(p)).filter((p) => p.status === "publicado").reverse();
  const days = [...new Set(upcoming.map((p) => p.day))].sort();
  const waiting = upcoming.filter((p) => p.status === "rascunho" || p.status === "erro").length;

  const card = (p: (typeof posts)[number]) => (
    <PostCard
      key={`${p.id}-${p.updated_at}`}
      post={p}
      images={Array.from({ length: pageCount(p) }, (_, i) => artPath(p, i))}
      reel={p.template === "reel" ? reelState(p) : null}
      day={dayOf(p.scheduled_at)}
      time={new Date(p.scheduled_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })}
      clicks={p.offers.reduce((sum, o) => sum + (clicks.get(o.id) ?? 0), 0)}
    />
  );

  return (
    <div className="space-y-8">
      <Connection searchParams={searchParams} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-600">
          {waiting === 0 ? "Nenhum post esperando você." : waiting === 1 ? "1 post esperando você." : `${waiting} posts esperando você.`}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <ApproveAllButton count={upcoming.filter(canApprove).length} />
          <PrepareButton />
        </div>
      </div>
      {days.map((day) => (
        <section key={day}>
          <h2 className="mb-3 text-lg font-bold first-letter:uppercase">{dayTitle(day)}</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{upcoming.filter((p) => p.day === day).map(card)}</div>
        </section>
      ))}
      {past.length > 0 ? (
        <section>
          <h2 className="mb-3 text-lg font-bold">Publicados nos últimos 7 dias</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{past.map(card)}</div>
        </section>
      ) : null}
    </div>
  );
}

export default function InstagramAdminPage({ searchParams }: PageProps<"/admin/instagram">) {
  return (
    <>
      <Link href="/admin" className="text-sm text-zinc-500 hover:underline">
        ← Painel
      </Link>
      <h1 className="mb-4 mt-1 text-2xl font-bold">Posts do Instagram</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-zinc-100" />}>
        <Queue searchParams={searchParams as Promise<{ conexao?: string }>} />
      </Suspense>
    </>
  );
}
