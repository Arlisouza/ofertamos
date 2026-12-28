import { revalidateTag } from "next/cache";
import { isCronAuthorized, isSchedulerAuthorized } from "@/lib/cron-auth";
import { dayOf } from "@/lib/instagram/dates";
import { prepareDay } from "@/lib/instagram/prepare";
import { publishDue } from "@/lib/instagram/publish";
import { INSTAGRAM_TAG } from "@/lib/instagram/store";

export const maxDuration = 300;

/** Dias preparados com antecedência, para dar tempo de aprovar. */
const AHEAD = 3;

/**
 * Rotina do Instagram: publica o que foi aprovado e está no horário, e prepara os próximos dias.
 * Chamada pelo Google Cloud Scheduler a cada 10 minutos, com token OIDC da conta de serviço.
 */
export async function POST(request: Request) {
  if (!isCronAuthorized(request) && !(await isSchedulerAuthorized(request))) return new Response("Não autorizado", { status: 401 });
  const published = await publishDue();
  if (Object.values(published).includes("publicado")) revalidateTag(INSTAGRAM_TAG, "max");
  let prepared = 0;
  for (let i = 1; i <= AHEAD; i++) prepared += await prepareDay(dayOf(new Date(), i));
  return Response.json({ published, prepared });
}
