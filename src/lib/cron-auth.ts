import { createPublicKey, timingSafeEqual, verify, type JsonWebKey } from "node:crypto";

/** Chamadas agendadas mandam "Authorization: Bearer CRON_SECRET". */
export function isCronAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

const GOOGLE_KEYS = "https://www.googleapis.com/oauth2/v3/certs";
const json = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString("utf8"));

/**
 * O Google Cloud Scheduler se identifica com um token OIDC assinado pelo Google, sem chave nossa para guardar.
 * Só vale o da conta de serviço CRON_SERVICE_ACCOUNT, emitido para o endereço CRON_AUDIENCE.
 */
export async function isSchedulerAuthorized(request: Request): Promise<boolean> {
  const { CRON_SERVICE_ACCOUNT: account, CRON_AUDIENCE: audience } = process.env;
  const parts = request.headers.get("authorization")?.match(/^Bearer ([\w-]+)\.([\w-]+)\.([\w-]+)$/);
  if (!account || !audience || !parts) return false;
  const [, head, body, signature] = parts;
  try {
    const { alg, kid } = json(head);
    const claims = json(body);
    const now = Date.now() / 1000;
    const expected =
      alg === "RS256" &&
      ["https://accounts.google.com", "accounts.google.com"].includes(claims.iss) &&
      claims.aud === audience &&
      claims.email === account &&
      claims.email_verified === true &&
      claims.exp > now &&
      claims.iat < now + 60;
    if (!expected) return false;
    const res = await fetch(GOOGLE_KEYS, { signal: AbortSignal.timeout(10_000) });
    const { keys } = (await res.json()) as { keys: (JsonWebKey & { kid: string })[] };
    const key = keys.find((k) => k.kid === kid);
    return Boolean(key) && verify("RSA-SHA256", Buffer.from(`${head}.${body}`), createPublicKey({ key: key!, format: "jwk" }), Buffer.from(signature, "base64url"));
  } catch (err) {
    console.error("Token do agendador não conferido:", err);
    return false;
  }
}
